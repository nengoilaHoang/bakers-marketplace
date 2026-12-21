const { Client } = require('pg');
const { WebSocket } = require('ws');
const { randomUUID } = require('node:crypto');
const { spawn, execFileSync } = require('node:child_process');
const { once } = require('node:events');
const net = require('node:net');
const jwt = require('jsonwebtoken');
require('dotenv').config({ quiet: true });

jest.setTimeout(90000);
const database = 'notification_test_' + randomUUID().replaceAll('-', '');
const connection = {
  host: process.env.NOTIFICATION_TEST_DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 5432),
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
};
const admin = new Client({ ...connection, database: 'postgres' });
const db = new Client({ ...connection, database });
const secret = randomUUID();
const origin = 'http://localhost:3000';
let backend,
  base,
  createdDatabase = false,
  socket;
const sessions = {};
const frames = [];
let output = '';

async function waitFor(get, tries = 120) {
  for (let n = 0; n < tries; n++) {
    const result = await get();
    if (result) return result;
    if (backend?.exitCode != null)
      throw new Error('Backend exited: ' + output.slice(-1500));
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error('Timed out: ' + output.slice(-1500));
}
async function api(user, path, method = 'GET', body) {
  const res = await fetch(base + '/api' + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(user ? { Cookie: 'accessToken=' + sessions[user].token } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, ...(await res.json()) };
}
beforeAll(async () => {
  await admin.connect();
  await admin.query('CREATE DATABASE ' + database);
  createdDatabase = true;
  await db.connect();
  const probe = net.createServer();
  probe.listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const port = probe.address().port;
  await new Promise((r) => probe.close(r));
  base = 'http://127.0.0.1:' + port;
  const env = {
    ...process.env,
    DB_NAME: database,
    DB_HOST: connection.host,
    REDIS_HOST: '127.0.0.1',
    PORT: String(port),
    NODE_ENV: 'test',
    ACCESS_TOKEN_SECRET: secret,
    NOTIFICATION_WS_ORIGINS: origin,
  };
  execFileSync(
    process.execPath,
    [
      '--import',
      'tsx',
      'node_modules/knex/bin/cli.js',
      'migrate:latest',
      '--knexfile',
      'src/knexfile.ts',
    ],
    { env, stdio: 'pipe' },
  );
  for (const name of ['An', 'Binh', 'Chi']) {
    const id = randomUUID(),
      email = name + '@example.test';
    await db.query('INSERT INTO users(id,email,displayname) VALUES($1,$2,$3)', [
      id,
      email,
      name,
    ]);
    sessions[name] = {
      id,
      token: jwt.sign(
        { id, email, displayName: name, role: 'CUSTOMER' },
        secret,
        { expiresIn: '5m' },
      ),
    };
  }
  backend = spawn(
    process.execPath,
    ['--conditions=development', '--import', 'tsx', 'src/index.ts'],
    { env, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true },
  );
  for (const pipe of [backend.stdout, backend.stderr])
    pipe.on('data', (chunk) => {
      output = (output + chunk).slice(-12000);
    });
  await waitFor(async () => {
    try {
      return (await fetch(base + '/health')).ok;
    } catch {
      return false;
    }
  }, 600);
});
afterAll(async () => {
  socket?.terminate();
  if (backend && backend.exitCode === null) {
    const exit = once(backend, 'exit');
    backend.kill();
    await exit;
  }
  await db.end().catch(() => {});
  // Only the randomly named database created above belongs to this test.
  if (createdDatabase)
    await admin.query('DROP DATABASE ' + database + ' WITH (FORCE)');
  await admin.end();
});

test('authenticated follow, preferences, WebSocket delivery, read state and idempotency', async () => {
  const target = sessions.Binh.id;
  expect((await api(null, '/notifications')).status).toBe(401);
  const prefs = '/users/me/notification-preferences';
  const config = (await api('Binh', prefs)).data.items;
  // The social types, plus the buyer / moderation ones of a customer (never vendor or admin types)
  expect(
    config.filter((x) =>
      ['Nội dung của tôi', 'Người tôi theo dõi'].includes(x.group),
    ),
  ).toHaveLength(7);
  expect(
    config.some(
      (x) => x.type.startsWith('vendor.') || x.type.startsWith('admin.'),
    ),
  ).toBe(false);
  expect(
    config.find((x) => x.type === 'recipe.comment.created').available,
  ).toBe(false);
  const patch = (type, enabled) => ({
    items: [{ type, channel: 'in_app', enabled }],
  });
  expect(
    (await api('Binh', prefs, 'PATCH', patch('recipe.comment.created', true)))
      .status,
  ).toBe(400);
  expect(
    (await api('Binh', prefs, 'PATCH', patch('user.followed', false))).status,
  ).toBe(200);
  const path = '/users/' + target + '/follow';
  expect((await api('An', path, 'POST', {})).status).toBe(200);
  await waitFor(
    async () =>
      (await db.query("SELECT 1 FROM notification_events WHERE status='DONE'"))
        .rowCount,
  );
  expect((await api('Binh', '/notifications')).data.items).toHaveLength(0);
  await api('An', path, 'DELETE', {});
  await api('Binh', prefs, 'PATCH', patch('user.followed', true));
  socket = new WebSocket(base.replace('http', 'ws') + '/ws/notifications', {
    origin,
    headers: { cookie: 'accessToken=' + sessions.Binh.token },
  });
  socket.on('message', (data) => frames.push(JSON.parse(data.toString())));
  await waitFor(() => frames.find((f) => f.event === 'notifications.ready'));
  await api('An', path, 'POST', {});
  await api('An', path, 'POST', {});
  const frame = await waitFor(() =>
    frames.find((f) => f.event === 'notifications.created'),
  );
  expect(frame.item.href).toBe('/users/' + sessions.An.id);
  expect(frame.unreadCount).toBe(1);
  expect(
    (await api('Chi', '/notifications/' + frame.item.id + '/read', 'PATCH', {}))
      .status,
  ).toBe(404);
  expect(
    (
      await api(
        'Binh',
        '/notifications/' + frame.item.id + '/read',
        'PATCH',
        {},
      )
    ).status,
  ).toBe(200);
  await waitFor(() => frames.find((f) => f.event === 'notifications.changed'));
  expect((await api('Binh', '/notifications/unread-count')).data.count).toBe(0);
  expect(
    (
      await db.query(
        "SELECT 1 FROM notification_events WHERE type_key='user.followed'",
      )
    ).rowCount,
  ).toBe(2);
});

test('post, likes, replies, recipe first publication, rating, visibility and cursors', async () => {
  const a = sessions.An.id,
    b = sessions.Binh.id;
  await api('Binh', '/users/' + a + '/follow', 'POST', {});
  const post = await api('An', '/posts', 'POST', {
    title: 'Bài mới',
    content: 'Nội dung bài',
  });
  expect(post.status).toBe(201);
  const p = post.data.id;
  await api('Binh', '/posts/' + p + '/like', 'POST', {});
  await api('Binh', '/posts/' + p + '/like', 'POST', {});
  const comment = await api('Binh', '/posts/' + p + '/comments', 'POST', {
    content: 'Xin chào',
  });
  expect(comment.status).toBe(201);
  await api('Binh', '/posts/' + p + '/comments', 'POST', {
    content: 'Trả lời',
    parentCommentId: comment.data.id,
  });
  const r = randomUUID(),
    v = randomUUID();
  await db.query(
    'INSERT INTO recipes(id,user_id,title,is_public) VALUES($1,$2,$3,false)',
    [r, a, 'Công thức'],
  );
  await db.query('UPDATE recipes SET is_public=true WHERE id=$1', [r]);
  await db.query('UPDATE recipes SET is_public=false WHERE id=$1', [r]);
  await db.query('UPDATE recipes SET is_public=true WHERE id=$1', [r]);
  await db.query('INSERT INTO ratings(id,rater_id,rating) VALUES($1,$2,4.5)', [
    v,
    b,
  ]);
  await db.query(
    'INSERT INTO recipe_ratings(id,recipe_id,rater_id) VALUES($1,$2,$3)',
    [v, r, b],
  );
  await waitFor(
    async () =>
      (
        await db.query(
          "SELECT count(*)::int AS n FROM notifications WHERE type_key IN ('post.liked','post.comment.created','following.post.published','following.recipe.published','recipe.rated')",
        )
      ).rows[0].n === 6,
  );
  const counts = (
    await db.query(
      'SELECT type_key,count(*)::int AS n FROM notification_events GROUP BY type_key',
    )
  ).rows;
  expect(
    counts.find((x) => x.type_key === 'following.recipe.published').n,
  ).toBe(1);
  expect(counts.find((x) => x.type_key === 'post.liked').n).toBe(1);
  const page = (await api('An', '/notifications?limit=1')).data;
  const next = (
    await api('An', '/notifications?limit=1&cursor=' + page.nextCursor)
  ).data;
  expect(next.items[0].id).not.toBe(page.items[0].id);
  expect((await api('An', '/notifications?cursor=bad')).status).toBe(400);
  await db.query('UPDATE recipes SET is_public=false WHERE id=$1', [r]);
  expect(
    (await api('An', '/notifications')).data.items.some(
      (x) => x.type === 'recipe.rated',
    ),
  ).toBe(false);
  await api('An', '/notifications/read-all', 'PATCH', {});
  expect((await api('An', '/notifications/unread-count')).data.count).toBe(0);
});

test('fanout advances past an entirely opted-out batch and excludes late followers', async () => {
  const author = randomUUID(),
    post = randomUUID();
  const followers = Array.from({ length: 102 }, () => randomUUID()).sort();
  await db.query('BEGIN');
  try {
    await db.query(
      `INSERT INTO users(id,email,displayname)
      SELECT id,id::text||'@example.test','Test' FROM unnest($1::uuid[]) AS id`,
      [[author, ...followers]],
    );
    await db.query(
      `INSERT INTO user_follows(follower_id,following_id,created_at)
      SELECT id,$2,now()-interval '1 day' FROM unnest($1::uuid[]) AS id`,
      [followers, author],
    );
    await db.query(
      "UPDATE user_follows SET created_at=now()+interval '1 day' WHERE follower_id=$1",
      [followers[101]],
    );
    await db.query(
      `INSERT INTO notification_preferences(user_id,type_key,channel,enabled)
      SELECT id,'following.post.published','in_app',false FROM unnest($1::uuid[]) AS id`,
      [followers.slice(0, 100)],
    );
    // Fixture setup: the follow notifications themselves have already been processed.
    await db.query(
      "UPDATE notification_events SET status='DONE' WHERE target_id=$1 AND type_key='user.followed'",
      [author],
    );
    await db.query(
      "INSERT INTO posts(id,author_id,title,content) VALUES($1,$2,'Fanout','Test')",
      [post, author],
    );
    await db.query('COMMIT');
  } catch (error) {
    await db.query('ROLLBACK');
    throw error;
  }
  await waitFor(
    async () =>
      (
        await db.query(
          "SELECT id FROM notification_events WHERE target_id=$1 AND status='DONE'",
          [post],
        )
      ).rowCount,
  );
  expect(
    (
      await db.query('SELECT user_id FROM notifications WHERE target_id=$1', [
        post,
      ])
    ).rows,
  ).toEqual([{ user_id: followers[100] }]);
});

test('transaction rollback, first-publication snapshot, direct inbox rows and worker replay', async () => {
  const a = sessions.An.id,
    b = sessions.Binh.id;
  await api('Binh', '/users/' + a + '/follow', 'POST', {});
  if (socket) socket.terminate();
  socket = new WebSocket(base.replace('http', 'ws') + '/ws/notifications', {
    origin,
    headers: { cookie: 'accessToken=' + sessions.Binh.token },
  });
  socket.on('message', (data) => frames.push(JSON.parse(data.toString())));
  await once(socket, 'open');
  await db.query('BEGIN');
  const rollbackId = randomUUID();
  await db.query(
    'INSERT INTO posts(id,author_id,title,content) VALUES($1,$2,$3,$4)',
    [rollbackId, a, 'Rollback', 'Test'],
  );
  await db.query('ROLLBACK');
  expect(
    (
      await db.query('SELECT id FROM notification_events WHERE target_id=$1', [
        rollbackId,
      ])
    ).rowCount,
  ).toBe(0);
  const attached = await api('An', '/posts', 'POST', {
    title: 'Bài có công thức',
    content: 'Đính kèm',
    recipe: { title: 'Bánh thử' },
  });
  expect(attached.status).toBe(201);
  const snapshot = attached.data.recipe.id;
  expect(
    (
      await db.query('SELECT id FROM notification_events WHERE target_id=$1', [
        snapshot,
      ])
    ).rowCount,
  ).toBe(0);

  const inserted = await db.query(
    `INSERT INTO notifications(user_id,type_key,target_kind,target_id,title,message,url)
    VALUES($1,'following.post.published','post',$2,'Bài mới','Thông báo trực tiếp',$3) RETURNING id`,
    [b, attached.data.id, '/posts/' + attached.data.id],
  );
  await waitFor(() =>
    frames.find(
      (f) =>
        f.event === 'notifications.created' &&
        f.item.id === inserted.rows[0].id,
    ),
  );
  const event = await waitFor(
    async () =>
      (
        await db.query(
          "SELECT id FROM notification_events WHERE target_id=$1 AND status='DONE'",
          [attached.data.id],
        )
      ).rows[0],
  );
  const eligibility = await db.query(
    `SELECT e.type_key,e.actor_id,e.fanout_cursor,
    f.follower_id, f.created_at <= e.occurred_at AS eligible_time,
    (SELECT count(*)::int FROM notifications n WHERE n.event_id=e.id) AS copies
    FROM notification_events e LEFT JOIN user_follows f ON e.actor_id=f.following_id WHERE e.id=$1`,
    [event.id],
  );
  expect(eligibility.rows).toContainEqual(
    expect.objectContaining({
      type_key: 'following.post.published',
      actor_id: a,
      follower_id: b,
      eligible_time: true,
      copies: 1,
    }),
  );
  await db.query(
    "UPDATE notification_events SET status='PROCESSING',locked_until=now()-interval '1 minute',lock_token=gen_random_uuid(),fanout_cursor=NULL WHERE id=$1",
    [event.id],
  );
  await waitFor(
    async () =>
      (
        await db.query(
          "SELECT id FROM notification_events WHERE id=$1 AND status='DONE'",
          [event.id],
        )
      ).rowCount,
  );
  expect(
    (
      await db.query(
        'SELECT id FROM notifications WHERE event_id=$1 AND user_id=$2',
        [event.id, b],
      )
    ).rowCount,
  ).toBe(1);
});
