import { randomUUID } from 'node:crypto';
import type { Knex } from 'knex';
import db from '#/db/index.js';
import redis from '#/redis.js';
import { lockPreferences, preferenceFor } from './inbox.js';
import { templates } from './templates.js';

const sql = db.instance;
export const channel = `datn:${process.env.NODE_ENV || 'development'}:notifications:v1`;
const batchSize = 100;
// Social types (Hoàng's triggers): "<actor> <phrase>". Every other type has a template.
const phrases: Record<string, string> = {
  'user.followed': 'đã theo dõi bạn.',
  'post.liked': 'đã thích bài viết của bạn.',
  'post.comment.created': 'đã bình luận bài viết của bạn.',
  'recipe.rated': 'đã đánh giá công thức của bạn.',
  'following.post.published': 'vừa đăng bài viết mới.',
  'following.recipe.published': 'vừa đăng công thức mới.',
};

type OutboxEvent = {
  id: string;
  typeKey: string;
  actorId: string | null;
  targetId: string;
  targetKind: string;
  version: number;
  occurredAt: Date;
  fanoutCursor: string | null;
  lockToken: string;
  attempts: number;
  payload: Record<string, unknown>;
  /** Set by the feature triggers: who gets it, or every user with this role. */
  recipientIds: string[] | null;
  recipientRole: string | null;
};
const release = { lockedUntil: null, lockToken: null };

async function claimEvent(): Promise<OutboxEvent | undefined> {
  return sql.transaction(async (trx) => {
    const row = await trx('notification_events')
      .whereRaw(
        "(status='PENDING' AND next_attempt_at <= now()) OR (status='PROCESSING' AND locked_until <= now())",
      )
      .orderBy('nextAttemptAt')
      .orderBy('id')
      .forUpdate()
      .skipLocked()
      .first('id');
    if (!row) return;
    const [event] = await trx('notification_events')
      .where({ id: row.id })
      .update({
        status: 'PROCESSING',
        attempts: trx.raw('attempts+1'),
        lockToken: randomUUID(),
        lockedUntil: trx.raw("now()+interval '45 seconds'"),
      })
      .returning('*');
    return event;
  });
}

async function distributeBatch(event: OutboxEvent): Promise<boolean> {
  return sql.transaction(async (trx) => {
    const active = await trx('notification_events')
      .where({ id: event.id, lockToken: event.lockToken })
      .where('lockedUntil', '>', trx.fn.now())
      .forUpdate()
      .first();
    if (!active) return true;
    const template = templates[event.typeKey];
    const actor =
      event.actorId &&
      (await trx('users').where({ id: event.actorId }).first('displayname'));
    let recipients: string[] = [];
    // Large audiences go out in batches; the cursor remembers the last recipient
    let batched = false;
    if (template) {
      if (event.recipientRole) {
        batched = true;
        const admins = trx('users')
          .where({ role: event.recipientRole })
          .whereNot({ status: 'BANNED' });
        if (active.fanoutCursor) admins.where('id', '>', active.fanoutCursor);
        const rows = await admins
          .orderBy('id')
          .limit(batchSize)
          .forShare()
          .select('id');
        recipients = rows.map((row) => row.id);
      } else {
        recipients = event.recipientIds ?? [];
      }
    } else {
      const owner = await targetOwner(trx, event);
      if (owner && actor && event.typeKey.startsWith('following.')) {
        batched = true;
        const followers = trx('user_follows')
          .where({ followingId: event.actorId })
          .where('createdAt', '<=', event.occurredAt);
        if (active.fanoutCursor)
          followers.where('followerId', '>', active.fanoutCursor);
        const rows = await followers
          .orderBy('followerId')
          .limit(batchSize)
          .forShare()
          .select('followerId');
        recipients = rows.map((row) => row.followerId);
      } else if (owner && actor) {
        recipients = [owner];
      }
    }
    const targetVisible =
      !!template &&
      event.targetKind === 'post' &&
      !!(await trx('posts')
        .where({ id: event.targetId, status: 'VISIBLE' })
        .first('id'));
    for (const userId of recipients) {
      if (userId === event.actorId) continue;
      await lockPreferences(trx, userId);
      const pref = await preferenceFor(trx, userId, event.typeKey);
      if (!pref?.effectiveEnabled) continue;
      let message: string;
      let url: string;
      if (template) {
        const context = {
          userId,
          actorName: actor ? actor.displayname : null,
          targetId: event.targetId,
          payload: event.payload ?? {},
          targetVisible,
        };
        message = template.text(context);
        url = template.url(context);
      } else {
        message = actor.displayname + ' ' + phrases[event.typeKey];
        url =
          event.targetKind === 'user'
            ? '/users/' + event.actorId
            : event.targetKind === 'post'
              ? '/posts/' + event.targetId
              : '/recipes/' +
                event.targetId +
                (event.typeKey === 'recipe.rated' ? '#ratings' : '');
      }
      await trx('notifications')
        .insert({
          userId,
          eventId: event.id,
          typeKey: event.typeKey,
          actorId: event.actorId,
          targetId: event.targetId,
          targetKind: event.targetKind,
          title: pref.label,
          message,
          url,
        })
        .onConflict(['eventId', 'userId', 'channel'])
        .ignore();
    }
    const done = !batched || recipients.length < batchSize;
    await trx('notification_events')
      .where({ id: event.id, lockToken: event.lockToken })
      .update({
        fanoutCursor: batched
          ? (recipients.at(-1) ?? active.fanoutCursor)
          : active.fanoutCursor,
        lastErrorCode: null,
        ...(done
          ? { status: 'DONE', ...release }
          : {
              lockedUntil: trx.raw("clock_timestamp()+interval '45 seconds'"),
            }),
      });
    return done;
  });
}

async function targetOwner(
  trx: Knex.Transaction,
  event: OutboxEvent,
): Promise<string | undefined> {
  // Lock the target while verifying eligibility and inserting its inbox rows.
  if (event.targetKind === 'recipe') {
    const row = await trx('recipes')
      .where({ id: event.targetId, isPublic: true })
      .first('userId')
      .forShare();
    return row?.userId;
  }
  if (event.targetKind === 'post') {
    const row = await trx('posts')
      .where({ id: event.targetId })
      .first('authorId')
      .forShare();
    return row?.authorId;
  }
  return (
    await trx('users').where({ id: event.targetId }).first('id').forShare()
  )?.id;
}

function retryAt(attempt: number) {
  return new Date(
    Date.now() + Math.min(60000, 1000 * 2 ** Math.min(attempt, 6)),
  );
}

async function workEvent() {
  const event = await claimEvent();
  if (!event) return false;
  const supported =
    event.version === 1 &&
    (Object.hasOwn(phrases, event.typeKey) ||
      Object.hasOwn(templates, event.typeKey));
  try {
    if (!supported) throw new Error('Unsupported notification event');
    while (!(await distributeBatch(event))) {
      /* each committed batch renews the lease */
    }
  } catch (error) {
    await sql('notification_events')
      .where({ id: event.id, lockToken: event.lockToken })
      .update({
        ...release,
        status: !supported || event.attempts >= 10 ? 'FAILED' : 'PENDING',
        nextAttemptAt: retryAt(event.attempts),
        lastErrorCode: supported ? 'FANOUT_ERROR' : 'UNSUPPORTED_EVENT',
      });
    console.error(
      'Notification event failed',
      event.id,
      process.env.NODE_ENV === 'test' && error instanceof Error
        ? error.message
        : ((error as { code?: string }).code ?? 'FANOUT_ERROR'),
    );
  }
  return true;
}

async function dispatch() {
  if (!redis.isReady) return false;
  const row = await sql.transaction(async (trx) => {
    const next = await trx('notifications')
      .whereNull('publishedAt')
      .where('nextAttemptAt', '<=', trx.fn.now())
      .whereRaw('(locked_until IS NULL OR locked_until <= now())')
      .orderBy('nextAttemptAt')
      .orderBy('id')
      .forUpdate()
      .skipLocked()
      .first('id');
    if (!next) return;
    const [claimed] = await trx('notifications')
      .where({ id: next.id })
      .update({
        lockToken: randomUUID(),
        lockedUntil: trx.raw("now()+interval '30 seconds'"),
        publishAttempts: trx.raw('publish_attempts+1'),
      })
      .returning('*');
    return claimed;
  });
  if (!row) return false;
  const owned = () =>
    sql('notifications').where({ id: row.id, lockToken: row.lockToken });
  try {
    await redis.publish(
      channel,
      JSON.stringify({
        v: 1,
        event: 'notifications.created',
        userId: row.userId,
        notificationId: row.id,
      }),
    );
    await owned().update({ ...release, publishedAt: sql.fn.now() });
  } catch {
    await owned().update({
      ...release,
      nextAttemptAt: retryAt(row.publishAttempts),
    });
  }
  return true;
}

export function publishReadChange(userId: string) {
  if (redis.isReady)
    void redis
      .publish(
        channel,
        JSON.stringify({ v: 1, event: 'notifications.changed', userId }),
      )
      .catch(() => {
        /* Clients also reconcile on focus, reopen and reconnect. */
      });
}

export function startDelivery() {
  let stopped = false;
  const timers = new Set<NodeJS.Timeout>();
  async function run(job: () => Promise<boolean>) {
    let busy = false;
    try {
      busy = await job();
    } catch (error) {
      console.error(
        'Notification delivery unavailable',
        error instanceof Error ? error.name : 'Error',
      );
    }
    if (!stopped) {
      const timer = setTimeout(
        () => {
          timers.delete(timer);
          void run(job);
        },
        busy ? 0 : 1000,
      );
      timers.add(timer);
    }
  }
  void run(workEvent);
  void run(dispatch);
  return () => {
    stopped = true;
    for (const timer of timers) clearTimeout(timer);
  };
}
