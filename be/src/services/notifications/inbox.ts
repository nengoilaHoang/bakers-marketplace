import type { Knex } from 'knex';
import { z } from 'zod';
import db from '#/db/index.js';
import { BadRequestError, NotFoundError } from '#/utils/http-errors.js';

const sql = db.instance;
type Connection = Knex | Knex.Transaction;

// Types that point at a post on purpose even when it is no longer shown (removed by an admin)
const MODERATION_POST_TYPES = ['moderation.post', 'moderation.warning', 'report.handled', 'admin.report.created'];

/** Inbox rows whose target still exists; a row about something deleted disappears. */
function visible(userId: string, conn: Connection = sql) {
  return conn('notifications as n')
    .where('n.userId', userId)
    .whereRaw(
      `(
    (n.target_kind='post' AND EXISTS (SELECT 1 FROM posts p WHERE p.id=n.target_id
      AND (p.status='VISIBLE' OR n.type_key = ANY(?)))) OR
    (n.target_kind='recipe' AND EXISTS (SELECT 1 FROM recipes r WHERE r.id=n.target_id AND r.is_public)) OR
    (n.target_kind='user' AND EXISTS (SELECT 1 FROM users u WHERE u.id=n.target_id)
      AND (n.type_key <> 'user.followed' OR n.actor_id IS NOT NULL)) OR
    (n.target_kind='order' AND EXISTS (SELECT 1 FROM orders o WHERE o.id=n.target_id)) OR
    (n.target_kind='pre_order' AND EXISTS (SELECT 1 FROM pre_order_requests q WHERE q.id=n.target_id)) OR
    (n.target_kind='vendor_application' AND EXISTS (SELECT 1 FROM vendor_applications a WHERE a.id=n.target_id)) OR
    (n.target_kind='product' AND EXISTS (SELECT 1 FROM products pr WHERE pr.id=n.target_id))
  )`,
      [MODERATION_POST_TYPES],
    );
}

function items(userId: string, conn: Connection) {
  return visible(userId, conn)
    .leftJoin('users as a', 'a.id', 'n.actorId')
    .select(
      'n.id',
      'n.typeKey as type',
      'n.title',
      'n.message as text',
      'n.url as href',
      'n.createdAt',
      'n.readAt',
      conn.raw('n.read_at IS NOT NULL AS is_read'),
      conn.raw(
        "CASE WHEN a.id IS NULL THEN NULL ELSE json_build_object('id',a.id,'displayName',a.displayname) END AS actor",
      ),
    );
}

const cursorSchema = z
  .object({ createdAt: z.iso.datetime(), id: z.uuid() })
  .strict();

export async function listInbox(
  userId: string,
  limit = 10,
  cursor?: string,
  conn: Connection = sql,
) {
  const query = items(userId, conn);
  if (cursor !== undefined) {
    try {
      const { createdAt, id } = cursorSchema.parse(
        JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8')),
      );
      query.whereRaw('(n.created_at,n.id) < (?::timestamptz,?::uuid)', [
        createdAt,
        id,
      ]);
    } catch {
      throw new BadRequestError('Con trỏ thông báo không hợp lệ.');
    }
  }
  const rows = await query
    .orderBy('n.createdAt', 'desc')
    .orderBy('n.id', 'desc')
    .limit(limit + 1);
  const page = rows.slice(0, limit);
  const last = page.at(-1);
  return {
    items: page,
    nextCursor:
      rows.length > limit && last
        ? Buffer.from(
            JSON.stringify({ createdAt: last.createdAt, id: last.id }),
          ).toString('base64url')
        : null,
  };
}

export async function unreadCount(userId: string, conn: Connection = sql) {
  const row = await visible(userId, conn)
    .whereNull('n.readAt')
    .count('* as total')
    .first();
  return Number(row?.total ?? 0);
}

export function inboxSnapshot(userId: string) {
  return sql.transaction(
    async (trx) => ({
      ...(await listInbox(userId, 10, undefined, trx)),
      unreadCount: await unreadCount(userId, trx),
    }),
    { isolationLevel: 'repeatable read', readOnly: true },
  );
}

export function findItem(userId: string, id: string) {
  return items(userId, sql).where('n.id', id).first();
}

export async function markRead(userId: string, id?: string) {
  const target = visible(userId).select('n.id');
  const readAt = new Date();
  const update = sql('notifications').whereIn('id', target);
  if (id) {
    const [row] = await update
      .where({ id })
      .update({ readAt: sql.raw('COALESCE(read_at, ?)', [readAt]) })
      .returning(['id', 'readAt']);
    if (!row) throw new NotFoundError('Thông báo không còn hiển thị.');
    return row;
  }
  await update.whereNull('readAt').update({ readAt });
  return { readAt };
}

export function lockPreferences(trx: Knex.Transaction, userId: string) {
  return trx.raw(
    "SELECT pg_advisory_xact_lock(hashtextextended('notification-pref:' || ?::text,0))",
    [userId],
  );
}

/** Roles that see a type in their settings, as an SQL condition on `t` (notification_types). */
function forRoleOf(userId: string, conn: Connection) {
  return conn.raw('t.roles @> ARRAY[(SELECT u.role::text FROM users u WHERE u.id = ?)]', [userId]);
}

function preferenceRows(userId: string, conn: Connection) {
  return conn('notification_types as t')
    .leftJoin('notification_preferences as p', function () {
      this.on('p.typeKey', '=', 't.key')
        .andOnVal('p.userId', '=', userId)
        .andOnVal('p.channel', '=', 'in_app');
    })
    .select(
      't.key as type',
      't.label',
      't.groupKey as group',
      't.sortOrder',
      't.active as available',
      't.defaultEnabled',
      conn.raw(
        "'in_app' AS channel, COALESCE(p.enabled,t.default_enabled) AS enabled, (t.active AND COALESCE(p.enabled,t.default_enabled)) AS effective_enabled",
      ),
    );
}

/** The types a user can turn on or off: only those meant for their role. */
export function preferences(userId: string, conn: Connection = sql) {
  return preferenceRows(userId, conn)
    .whereRaw(forRoleOf(userId, conn))
    .orderBy('t.sortOrder');
}

/**
 * One type's setting, whatever the user's role is now (a customer approved as a vendor still
 * gets the review result).
 */
export function preferenceFor(conn: Connection, userId: string, type: string) {
  return preferenceRows(userId, conn).where('t.key', type).first();
}

export const changeSchema = z
  .object({
    items: z
      .array(
        z
          .object({
            type: z.string().min(1).max(100),
            channel: z.literal('in_app'),
            enabled: z.boolean(),
          })
          .strict(),
      )
      .min(1)
      .max(50),
  })
  .strict();

export function setPreferences(
  userId: string,
  changes: z.infer<typeof changeSchema>['items'],
) {
  return sql.transaction(async (trx) => {
    await lockPreferences(trx, userId);
    const keys = changes.map((item) => item.type);
    const active = await trx('notification_types as t')
      .whereIn('t.key', keys)
      .where('t.active', true)
      .whereRaw(forRoleOf(userId, trx))
      .select('t.key');
    if (active.length !== keys.length)
      throw new BadRequestError(
        'Loại thông báo bị lặp, chưa khả dụng hoặc không tồn tại.',
      );
    await trx('notification_preferences')
      .insert(
        changes.map((item) => ({
          userId,
          typeKey: item.type,
          enabled: item.enabled,
          channel: item.channel,
          updatedAt: trx.fn.now(),
        })),
      )
      .onConflict(['userId', 'typeKey', 'channel'])
      .merge(['enabled', 'updatedAt']);
    return preferences(userId, trx);
  });
}
