import reportDAO from '#/daos/moderation/reports.dao.js';
import db from '#/db/index.js';
import {
	EReportStatus,
	reportDataFromRow,
} from '#/models/moderation/reports.model.js';
import { UserReport } from '#/models/users/user-reports.model.js';
import type {
	PublicUserProfile,
	UserFollowStatus,
	UserReportCreate,
	UserReportReceipt,
} from '#/models/users/user-social.model.js';
import { ConflictError, NotFoundError } from '#/utils/http-errors.js';
import type { Knex } from 'knex';

class UserSocialDAO {
  public async getProfile(
    userId: string,
    viewerId?: string,
  ): Promise<PublicUserProfile | null> {
    const query = db
      .instance('users as u')
      .leftJoin('files as avatar_file', 'avatar_file.id', 'u.avatarImgId')
      .select(
        'u.id',
        { displayName: 'u.displayname' },
        { avatarImgUrl: 'avatar_file.url' },
        'u.createdAt',
      )
      .select(
        db.instance.raw(
          '(SELECT COUNT(*)::int FROM user_follows WHERE following_id = u.id) AS follower_count',
        ),
      )
      .select(
        db.instance.raw(
          '(SELECT COUNT(*)::int FROM user_follows WHERE follower_id = u.id) AS following_count',
        ),
      )
      // A vendor's public storefront, if it has an active release.
      .select(
        db.instance.raw(
          `(SELECT b.domain FROM brands b WHERE b.vendor_id = u.id AND b.domain IS NOT NULL
             AND EXISTS (SELECT 1 FROM storefronts s JOIN storefront_releases r ON r.storefront_id = s.id AND r.is_active WHERE s.brand_id = b.id)
           ) AS storefront_domain`,
        ),
      );

    if (viewerId) {
      query.select(
        db.instance.raw(
          'EXISTS (SELECT 1 FROM user_follows WHERE follower_id = ? AND following_id = u.id) AS following',
          [viewerId],
        ),
      );
    } else {
      query.select(db.instance.raw('false AS following'));
    }

    return (await query.where('u.id', userId).first()) ?? null;
  }

  public async setFollow(
    actorId: string,
    userId: string,
    following: boolean,
  ): Promise<UserFollowStatus> {
    return db.instance.transaction(async (trx) => {
      // Serialize changes to this target so the returned count matches this action.
      await this.lockTarget(trx, userId);
      if (following) {
        await trx('user_follows')
          .insert({ followerId: actorId, followingId: userId })
          .onConflict(['followerId', 'followingId'])
          .ignore();
      } else {
        await trx('user_follows')
          .where({ followerId: actorId, followingId: userId })
          .delete();
      }
      const count = await trx('user_follows')
        .where({ followingId: userId })
        .count('* as count')
        .first();
      return { following, followerCount: Number(count?.count ?? 0) };
    });
  }

  public async createReport(
    actorId: string,
    userId: string,
    payload: UserReportCreate,
  ): Promise<UserReportReceipt> {
    return db.instance.transaction(async (trx) => {
      // A transaction alone cannot prevent two concurrent requests from both seeing no report.
      await trx.raw('SELECT pg_advisory_xact_lock(hashtextextended(?, 0))', [
        `user-report:${actorId}:${userId}`,
      ]);
      const target = await trx('users')
        .select('id')
        .where('id', userId)
        .forKeyShare()
        .first();
      if (!target) throw new NotFoundError('Không tìm thấy người dùng.');

      const duplicate = await trx('user_reports as ur')
        .join('reports as r', 'r.id', 'ur.id')
        .where({
          'ur.targetUserId': userId,
          'r.reporterId': actorId,
          'r.status': EReportStatus.PENDING,
        })
        .select('ur.id')
        .first();
      if (duplicate)
        throw new ConflictError(
          'Bạn đã có báo cáo đang chờ xử lý cho người dùng này.',
        );

      const report = await reportDAO.create(trx, actorId, payload.reason);
      await trx('user_reports').insert({
        id: report.id,
        targetUserId: userId,
      });
      const result = new UserReport({
        ...reportDataFromRow(report),
        targetUserId: userId,
      });
      return { id: result.id, status: result.status };
    });
  }

  private async lockTarget(
    trx: Knex.Transaction,
    userId: string,
  ): Promise<void> {
    await trx.raw('SELECT pg_advisory_xact_lock(hashtextextended(?, 0))', [
      `user-follow:${userId}`,
    ]);
    // Key-share permits reciprocal follows without deadlocking on FK checks.
    const target = await trx('users')
      .select('id')
      .where('id', userId)
      .forKeyShare()
      .first();
    if (!target) throw new NotFoundError('Không tìm thấy người dùng.');
  }
}

export default new UserSocialDAO();
