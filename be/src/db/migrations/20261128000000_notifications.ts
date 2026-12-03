import type { Knex } from 'knex';

export async function up(db: Knex): Promise<void> {
  await db.schema.createTable('notification_types', (table) => {
    table.text('key').primary();
    table.text('label').notNullable();
    table.text('group_key').notNullable();
    table.integer('sort_order').notNullable();
    table.boolean('default_enabled').notNullable().defaultTo(false);
    table.boolean('active').notNullable().defaultTo(false);
    table.timestamp('created_at', { useTz: true }).defaultTo(db.fn.now());
    table.timestamp('updated_at', { useTz: true }).defaultTo(db.fn.now());
  });

  await db('notification_types').insert([
    {
      key: 'recipe.comment.created',
      label: 'Có người bình luận công thức của tôi',
      group_key: 'Nội dung của tôi',
      sort_order: 10,
      default_enabled: false,
      active: false,
    },
    {
      key: 'post.comment.created',
      label: 'Có người bình luận bài viết của tôi',
      group_key: 'Nội dung của tôi',
      sort_order: 20,
      default_enabled: true,
      active: true,
    },
    {
      key: 'post.liked',
      label: 'Có người tim bài viết của tôi',
      group_key: 'Nội dung của tôi',
      sort_order: 30,
      default_enabled: true,
      active: true,
    },
    {
      key: 'user.followed',
      label: 'Có người theo dõi tôi',
      group_key: 'Nội dung của tôi',
      sort_order: 40,
      default_enabled: true,
      active: true,
    },
    {
      key: 'recipe.rated',
      label: 'Có người đánh giá công thức của tôi',
      group_key: 'Nội dung của tôi',
      sort_order: 50,
      default_enabled: true,
      active: true,
    },
    {
      key: 'following.post.published',
      label: 'Người tôi theo dõi đăng bài mới',
      group_key: 'Người tôi theo dõi',
      sort_order: 60,
      default_enabled: true,
      active: true,
    },
    {
      key: 'following.recipe.published',
      label: 'Người tôi theo dõi đăng công thức công khai mới',
      group_key: 'Người tôi theo dõi',
      sort_order: 70,
      default_enabled: true,
      active: true,
    },
  ]);

  await db.schema.createTable('notification_preferences', (table) => {
    table.uuid('user_id').references('id').inTable('users').onDelete('CASCADE')
      .withKeyName('notification_preferences_user_id_fkey');
    table.text('type_key').references('key').inTable('notification_types')
      .withKeyName('notification_preferences_type_key_fkey');
    table.text('channel').defaultTo('in_app');
    table.boolean('enabled').notNullable();
    table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(db.fn.now());
    table.primary(['user_id', 'type_key', 'channel']);
    table.check("channel = 'in_app'", [], 'notification_preferences_channel_check');
  });

  await db.schema.createTable('notification_events', (table) => {
    table.uuid('id').primary().defaultTo(db.raw('gen_random_uuid()'));
    table.text('type_key').notNullable().references('key').inTable('notification_types')
      .withKeyName('notification_events_type_key_fkey');
    table.smallint('version').notNullable().defaultTo(1);
    table.uuid('actor_id').nullable().references('id').inTable('users').onDelete('SET NULL')
      .withKeyName('notification_events_actor_id_fkey');
    table.text('target_kind').notNullable();
    table.uuid('target_id').notNullable();
    table.text('source_kind').notNullable();
    table.uuid('source_id').nullable();
    table.jsonb('payload').notNullable().defaultTo('{}');
    table.timestamp('occurred_at', { useTz: true, precision: 3 }).notNullable()
      .defaultTo(db.raw('clock_timestamp()'));
    table.text('status').notNullable().defaultTo('PENDING');
    table.uuid('fanout_cursor').nullable();
    table.integer('attempts').notNullable().defaultTo(0);
    table.timestamp('next_attempt_at', { useTz: true }).notNullable().defaultTo(db.fn.now());
    table.uuid('lock_token').nullable();
    table.timestamp('locked_until', { useTz: true }).nullable();
    table.text('last_error_code').nullable();

    table.check('version > 0', [], 'notification_events_version_check');
    table.check("jsonb_typeof(payload) = 'object'", [], 'notification_events_payload_check');
    table.check(
      "status IN ('PENDING', 'PROCESSING', 'DONE', 'FAILED')",
      [],
      'notification_events_status_check',
    );
    table.check('attempts >= 0', [], 'notification_events_attempts_check');
    table.index(['next_attempt_at', 'occurred_at', 'id'], 'notification_events_pending', {
      predicate: db.queryBuilder().whereRaw("status = 'PENDING'"),
    });
    table.index(['locked_until'], 'notification_events_lease', {
      predicate: db.queryBuilder().whereRaw("status = 'PROCESSING'"),
    });
  });

  await db.schema.alterTable('user_follows', (table) => {
    table.index(['following_id', 'follower_id'], 'notification_followers_page');
  });

  await db.schema.createTable('notifications', (table) => {
    table.uuid('id').primary().defaultTo(db.raw('gen_random_uuid()'));
    table.uuid('event_id').nullable().references('id').inTable('notification_events')
      .onDelete('RESTRICT').withKeyName('notifications_event_id_fkey');
    table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE')
      .withKeyName('notifications_user_id_fkey');
    table.text('type_key').notNullable().references('key').inTable('notification_types')
      .withKeyName('notifications_type_key_fkey');
    table.text('channel').notNullable().defaultTo('in_app');
    table.uuid('actor_id').nullable().references('id').inTable('users').onDelete('SET NULL')
      .withKeyName('notifications_actor_id_fkey');
    table.text('target_kind').notNullable();
    table.uuid('target_id').notNullable();
    table.text('title').notNullable();
    table.text('message').notNullable();
    table.text('url').notNullable();
    table.timestamp('created_at', { useTz: true, precision: 3 }).notNullable()
      .defaultTo(db.raw('clock_timestamp()'));
    table.timestamp('read_at', { useTz: true, precision: 3 }).nullable();
    table.timestamp('published_at', { useTz: true }).nullable();
    table.integer('publish_attempts').notNullable().defaultTo(0);
    table.timestamp('next_attempt_at', { useTz: true }).notNullable().defaultTo(db.fn.now());
    table.uuid('lock_token').nullable();
    table.timestamp('locked_until', { useTz: true }).nullable();

    table.check("channel = 'in_app'", [], 'notifications_channel_check');
    table.check("target_kind IN ('post', 'recipe', 'user')", [], 'notifications_target_kind_check');
    table.check(
      "url ~ '^/(posts|recipes|users)/[a-fA-F0-9-]+(#ratings){0,1}$'",
      [],
      'notifications_url_check',
    );
    table.unique(['event_id', 'user_id', 'channel'], {
      indexName: 'notifications_event_id_user_id_channel_key',
    });
    table.index(
      ['user_id', db.raw('?? DESC', ['created_at']), db.raw('?? DESC', ['id'])],
      'notifications_inbox',
    );
    table.index(['user_id'], 'notifications_unread', {
      predicate: db.queryBuilder().whereNull('read_at'),
    });
    table.index(['next_attempt_at', 'id'], 'notifications_publish', {
      predicate: db.queryBuilder().whereNull('published_at'),
    });
  });

  await db.schema.alterTable('recipes', (table) => {
    table.timestamp('first_published_at', { useTz: true, precision: 3 }).nullable();
  });
  await db('recipes')
    .where({ is_public: true, is_snapshot: false })
    .update({ first_published_at: db.ref('created_at') });

  await db.raw(`
    CREATE FUNCTION notification_first_publication() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      IF TG_OP='UPDATE' THEN NEW.first_published_at := OLD.first_published_at; END IF;
      IF NEW.is_public AND NOT NEW.is_snapshot AND NEW.first_published_at IS NULL THEN
        NEW.first_published_at := clock_timestamp();
      END IF;
      RETURN NEW;
    END $$;
    CREATE TRIGGER notification_recipe_stamp BEFORE INSERT OR UPDATE ON recipes FOR EACH ROW EXECUTE FUNCTION notification_first_publication();

    -- AFTER INSERT fires only for interactions actually inserted (including ON CONFLICT DO NOTHING).
    CREATE FUNCTION record_notification_event() RETURNS trigger LANGUAGE plpgsql AS $$
    DECLARE
      kind text; actor uuid; target uuid; target_type text; source uuid; source_type text;
      extra jsonb := '{}'; owner_id uuid;
    BEGIN
      CASE TG_TABLE_NAME
        WHEN 'user_follows' THEN
          kind := 'user.followed'; actor := NEW.follower_id; target := NEW.following_id; target_type := 'user'; source_type := 'user_follow'; owner_id := target;
          extra := jsonb_build_object('sourceKey',jsonb_build_object('followerId',actor,'followingId',target));
        WHEN 'post_likes','post_comments' THEN
          actor := NEW.user_id; target := NEW.post_id; target_type := 'post';
          SELECT author_id INTO owner_id FROM posts WHERE id=target;
          IF TG_TABLE_NAME='post_likes' THEN
            kind := 'post.liked'; source_type := 'post_like';
            extra := jsonb_build_object('sourceKey',jsonb_build_object('postId',target,'userId',actor));
          ELSE
            kind := 'post.comment.created'; source_type := 'post_comment'; source := NEW.id;
            extra := jsonb_build_object('parentCommentId',NEW.parent_comment_id);
          END IF;
        WHEN 'recipe_ratings' THEN
          kind := 'recipe.rated'; actor := NEW.rater_id; target := NEW.recipe_id; target_type := 'recipe'; source_type := 'recipe_rating'; source := NEW.id;
          SELECT user_id INTO owner_id FROM recipes WHERE id=target;
          SELECT jsonb_build_object('rating',rating) INTO extra FROM ratings WHERE id=source;
        WHEN 'posts' THEN
          kind := 'following.post.published'; actor := NEW.author_id; target := NEW.id; target_type := 'post'; source_type := 'post'; source := target;
        WHEN 'recipes' THEN
          IF NEW.first_published_at IS NULL THEN RETURN NEW; END IF;
          IF TG_OP='UPDATE' THEN
            IF OLD.first_published_at IS NOT NULL THEN RETURN NEW; END IF;
          END IF;
          kind := 'following.recipe.published'; actor := NEW.user_id; target := NEW.id; target_type := 'recipe'; source_type := 'recipe'; source := target;
      END CASE;
      IF actor IS NOT NULL AND actor IS DISTINCT FROM owner_id THEN
        INSERT INTO notification_events(type_key,actor_id,target_kind,target_id,source_kind,source_id,payload)
          VALUES(kind,actor,target_type,target,source_type,source,extra);
      END IF;
      RETURN NEW;
    END $$;
  `);
  for (const table of [
    'user_follows',
    'post_likes',
    'post_comments',
    'recipe_ratings',
    'posts',
    'recipes',
  ]) {
    const action = table === 'recipes' ? 'INSERT OR UPDATE' : 'INSERT';
    await db.raw(
      `CREATE TRIGGER notification_outbox AFTER ${action} ON ?? FOR EACH ROW EXECUTE FUNCTION record_notification_event()`,
      [table],
    );
  }
}

export async function down(db: Knex): Promise<void> {
  await db.raw(`
    DROP FUNCTION record_notification_event() CASCADE;
    DROP FUNCTION notification_first_publication() CASCADE;
  `);
  await db.schema.alterTable('recipes', (table) => {
    table.dropColumn('first_published_at');
  });
  await db.schema.alterTable('user_follows', (table) => {
    table.dropIndex(['following_id', 'follower_id'], 'notification_followers_page');
  });
  await db.schema.dropTable('notifications');
  await db.schema.dropTable('notification_events');
  await db.schema.dropTable('notification_preferences');
  await db.schema.dropTable('notification_types');
}
