import redis from '#/redis.js';
import jwtService from '#/services/authen/jwt.service.js';
import { getFrontendUrl } from '#/utils/fe-url.js';
import jwt from 'jsonwebtoken';
import type { Server } from 'node:http';
import { WebSocket, WebSocketServer } from 'ws';
import { z } from 'zod';
import { channel } from './delivery.js';
import { findItem, inboxSnapshot, unreadCount } from './inbox.js';

const signalSchema = z.discriminatedUnion('event', [
  z.object({
    v: z.literal(1),
    event: z.literal('notifications.created'),
    userId: z.uuid(),
    notificationId: z.uuid(),
  }),
  z.object({
    v: z.literal(1),
    event: z.literal('notifications.changed'),
    userId: z.uuid(),
  }),
]);
type Signal = z.infer<typeof signalSchema>;
type Client = {
  socket: WebSocket;
  ready: boolean;
  alive: boolean;
  pending: Signal[];
};

function send(socket: WebSocket, data: unknown) {
  if (socket.readyState !== WebSocket.OPEN) return;
  if (socket.bufferedAmount > 256 * 1024) {
    socket.close(1013, 'Slow connection');
    return;
  }
  socket.send(JSON.stringify(data));
}

export function startGateway(server: Server) {
  const origins = new Set(
    (process.env.NOTIFICATION_WS_ORIGINS || getFrontendUrl())
      .split(',')
      .map((x) => x.trim()),
  );
  const gateway = new WebSocketServer({
    noServer: true,
    maxPayload: 1024,
    perMessageDeflate: false,
  });
  const clients = new Map<string, Set<Client>>();
  const addresses = new Map<string, number>();
  const upgrades = new Map<string, { until: number; count: number }>();
  const subscriber = redis.duplicate();

  async function deliver(signal: Signal, group: Client[]) {
    if (!group.length) return;
    if (signal.event === 'notifications.changed') {
      for (const client of group)
        send(client.socket, { v: 1, event: signal.event });
      return;
    }
    const item = await findItem(signal.userId, signal.notificationId);
    if (!item) return;
    const count = await unreadCount(signal.userId);
    for (const client of group)
      send(client.socket, {
        v: 1,
        event: signal.event,
        item,
        unreadCount: count,
      });
  }

  function onSignal(raw: string) {
    let signal: Signal;
    try {
      signal = signalSchema.parse(JSON.parse(raw));
    } catch {
      return;
    }
    const local = clients.get(signal.userId);
    if (!local) return;
    const ready: Client[] = [];
    for (const client of local) {
      if (client.ready) ready.push(client);
      else if (client.pending.length < 100) client.pending.push(signal);
      else client.socket.close(1013, 'Reconnect for a fresh snapshot');
    }
    void deliver(signal, ready).catch(() => {
      for (const client of ready)
        send(client.socket, { v: 1, event: 'notifications.changed' });
    });
  }

  subscriber.on('error', () =>
    console.warn('Notifications subscriber disconnected'),
  );
  subscriber.on('ready', () => {
    for (const group of clients.values())
      for (const client of group)
        if (client.ready)
          send(client.socket, { v: 1, event: 'notifications.changed' });
  });
  void subscriber
    .connect()
    .then(() => subscriber.subscribe(channel, onSignal))
    .catch(() => console.warn('Notifications subscription unavailable'));

  server.on('upgrade', (req, stream, head) => {
    function reject(status: string) {
      stream.end('HTTP/1.1 ' + status + '\r\nConnection: close\r\n\r\n');
    }
    if (req.url !== '/ws/notifications') return reject('404 Not Found');
    if (!origins.has(req.headers.origin || '')) return reject('403 Forbidden');
    const ip = req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    let window = upgrades.get(ip);
    if (!window || window.until <= now) {
      window = { until: now + 60000, count: 0 };
      upgrades.set(ip, window);
    }
    if (++window.count > 120) return reject('429 Too Many Requests');
    const token = req.headers.cookie
      ?.split(';')
      .map((c) => c.trim())
      .find((c) => c.startsWith('accessToken='))
      ?.slice(12);
    if (!token) return reject('401 Unauthorized');
    let userId: string;
    let expires: number;
    try {
      userId = jwtService.getUserIdAndRoleFromAccessToken(token).id;
      const payload = jwt.decode(token);
      if (!payload || typeof payload === 'string' || !payload.exp)
        return reject('401 Unauthorized');
      expires = payload.exp * 1000;
    } catch {
      return reject('401 Unauthorized');
    }
    const group = clients.get(userId) ?? new Set<Client>();
    if (group.size >= 16 || (addresses.get(ip) ?? 0) >= 100)
      return reject('429 Too Many Requests');
    gateway.handleUpgrade(req, stream, head, (socket) => {
      const client: Client = {
        socket,
        ready: false,
        alive: true,
        pending: [],
      };
      group.add(client);
      clients.set(userId, group);
      addresses.set(ip, (addresses.get(ip) ?? 0) + 1);
      const expiry = setTimeout(
        () => socket.close(4001, 'Session expired'),
        Math.max(1, expires - Date.now()),
      );
      socket.on('pong', () => {
        client.alive = true;
      });
      socket.on('error', () => socket.terminate());
      socket.on('message', () => socket.close(1008, 'Receive-only connection'));
      socket.once('close', () => {
        clearTimeout(expiry);
        group.delete(client);
        if (!group.size) clients.delete(userId);
        const count = (addresses.get(ip) ?? 1) - 1;
        if (count) addresses.set(ip, count);
        else addresses.delete(ip);
      });
      void (async () => {
        const snapshot = await inboxSnapshot(userId);
        send(socket, { v: 1, event: 'notifications.ready', ...snapshot });
        while (client.pending.length && socket.readyState === WebSocket.OPEN)
          await deliver(client.pending.shift()!, [client]);
        client.ready = true;
      })().catch(() => socket.close(1011, 'Inbox unavailable'));
    });
  });
  const heartbeat = setInterval(() => {
    for (const [ip, window] of upgrades) {
      if (window.until <= Date.now()) upgrades.delete(ip);
    }
    for (const group of clients.values())
      for (const client of group) {
        if (!client.alive) client.socket.terminate();
        else {
          client.alive = false;
          client.socket.ping();
        }
      }
  }, 30000);
  return async () => {
    clearInterval(heartbeat);
    for (const socket of gateway.clients) socket.terminate();
    gateway.close();
    if (subscriber.isOpen) await subscriber.close();
  };
}
