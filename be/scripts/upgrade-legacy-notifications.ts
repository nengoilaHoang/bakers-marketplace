import knex from 'knex';
import config from '../src/knexfile.js';
import { addRatingTables } from '../src/db/migrations/20261024010000_add_social_and_recipe_ratings.js';
import { up as addNotifications } from '../src/db/migrations/20261128000000_notifications.js';

// Reconcile only the two historical migrations found on this branch's older DB.
// Dry-run executes all DDL, data checks and migration bookkeeping, then rolls back.
const db = knex(config);
const apply = process.argv.includes('--apply');
const undoDryRun = new Error('Dry run complete');
const oldSocial = '20261024010000_add_user_social.ts';
const oldRatings = '20261024020000_add_recipe_ratings.ts';
const combined = '20261024010000_add_social_and_recipe_ratings.ts';
const notifications = '20261128000000_notifications.ts';

try {
  await db.transaction(async (trx) => {
    await trx.raw("SET LOCAL lock_timeout = '8s'");
    const lock = await trx('knex_migrations_lock').forUpdate().first();
    if (!lock || lock.isLocked)
      throw new Error('Another migration is running.');
    const history = await trx('knex_migrations').select('name', 'batch');
    const names = history.map((row) => row.name);
    if (names.includes(combined) && names.includes(notifications)) {
      console.log('Notifications migration is already installed.');
      return;
    }
    if (
      !names.includes(oldSocial) ||
      !names.includes(oldRatings) ||
      names.includes(combined) ||
      names.includes(notifications) ||
      names.includes('20261109010000_align_social_rating_diagram.ts')
    ) {
      throw new Error(
        'Unexpected migration history. Use the standard migration path for a current database.',
      );
    }
    await trx.raw(`
      LOCK TABLE reports, recipe_ratings, images IN ACCESS EXCLUSIVE MODE;
      CREATE SCHEMA notification_upgrade_staging;
      ALTER TABLE recipe_ratings SET SCHEMA notification_upgrade_staging;
      ALTER TABLE reports DROP CONSTRAINT reports_status_check;
      UPDATE reports SET status = CASE status WHEN 'OPEN' THEN 'PENDING'
        WHEN 'REJECTED' THEN 'DISMISSED' ELSE status END;
      ALTER TABLE reports ALTER COLUMN status SET DEFAULT 'PENDING',
        ADD CONSTRAINT reports_status_check CHECK(status IN ('PENDING','RESOLVED','DISMISSED')),
        ADD COLUMN handled_by uuid REFERENCES users(id) ON DELETE SET NULL,
        ADD COLUMN handled_at timestamptz(3), ADD COLUMN note text;
    `);
    await addRatingTables(trx);
    await trx.raw(`
      INSERT INTO ratings(id,rater_id,rating,comment,rated_at,updated_at)
        SELECT id,user_id,rating,comment,created_at,updated_at FROM notification_upgrade_staging.recipe_ratings;
      INSERT INTO recipe_ratings(id,recipe_id,rater_id)
        SELECT id,recipe_id,user_id FROM notification_upgrade_staging.recipe_ratings;
      DO $$ BEGIN
        IF EXISTS (
          SELECT id,recipe_id,user_id,rating,comment,created_at,updated_at FROM notification_upgrade_staging.recipe_ratings
          EXCEPT
          SELECT rr.id,rr.recipe_id,r.rater_id,r.rating,r.comment,r.rated_at,r.updated_at
          FROM recipe_ratings rr JOIN ratings r USING(id)
        ) THEN RAISE EXCEPTION 'Legacy rating verification failed'; END IF;
      END $$;
      DROP TABLE notification_upgrade_staging.recipe_ratings;
      DROP SCHEMA notification_upgrade_staging;
    `);
    await addNotifications(trx);
    const batch = Math.max(...history.map((row) => row.batch)) + 1;
    await trx('knex_migrations')
      .whereIn('name', [oldSocial, oldRatings])
      .delete();
    await trx('knex_migrations').insert([
      { name: combined, batch, migrationTime: trx.fn.now() },
      { name: notifications, batch: batch + 1, migrationTime: trx.fn.now() },
    ]);
    if (!apply) throw undoDryRun;
  });
  console.log(
    apply ? 'Database upgrade committed.' : 'Schema already current.',
  );
} catch (error) {
  if (error === undoDryRun)
    console.log('Verified legacy upgrade. Dry run rolled back.');
  else {
    console.error(error);
    process.exitCode = 1;
  }
} finally {
  await db.destroy();
}
