import type { Knex } from 'knex';

export async function up(db: Knex): Promise<void> {
  await db.raw(`
    CREATE TABLE notification_types (
      key text PRIMARY KEY, label text NOT NULL, group_key text NOT NULL,
      sort_order integer NOT NULL, default_enabled boolean NOT NULL DEFAULT false,
      active boolean NOT NULL DEFAULT false, created_at timestamptz DEFAULT now(), updated_at timestamptz DEFAULT now()
    );
    INSERT INTO notification_types(key,label,group_key,sort_order,default_enabled,active) VALUES
      ('recipe.comment.created','Có người bình luận công thức của tôi','Nội dung của tôi',10,false,false),
      ('post.comment.created','Có người bình luận bài viết của tôi','Nội dung của tôi',20,true,true),
      ('post.liked','Có người tim bài viết của tôi','Nội dung của tôi',30,true,true),
      ('user.followed','Có người theo dõi tôi','Nội dung của tôi',40,true,true),
      ('recipe.rated','Có người đánh giá công thức của tôi','Nội dung của tôi',50,true,true),
      ('following.post.published','Người tôi theo dõi đăng bài mới','Người tôi theo dõi',60,true,true),
      ('following.recipe.published','Người tôi theo dõi đăng công thức công khai mới','Người tôi theo dõi',70,true,true);
    CREATE TABLE notification_preferences (
      user_id uuid REFERENCES users ON DELETE CASCADE, type_key text REFERENCES notification_types(key),
      channel text CHECK(channel='in_app') DEFAULT 'in_app', enabled boolean NOT NULL, updated_at timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY(user_id,type_key,channel)
    );
    CREATE TABLE notification_events (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), type_key text NOT NULL REFERENCES notification_types(key),
      version smallint NOT NULL DEFAULT 1 CHECK(version > 0), actor_id uuid REFERENCES users ON DELETE SET NULL,
      target_kind text NOT NULL, target_id uuid NOT NULL, source_kind text NOT NULL, source_id uuid,
      payload jsonb NOT NULL DEFAULT '{}' CHECK(jsonb_typeof(payload) = 'object'), occurred_at timestamptz(3) NOT NULL DEFAULT clock_timestamp(),
      status text NOT NULL DEFAULT 'PENDING' CHECK(status IN ('PENDING','PROCESSING','DONE','FAILED')),
      fanout_cursor uuid, attempts integer NOT NULL DEFAULT 0 CHECK(attempts >= 0), next_attempt_at timestamptz NOT NULL DEFAULT now(),
      lock_token uuid, locked_until timestamptz, last_error_code text
    );
    CREATE INDEX notification_events_pending ON notification_events(next_attempt_at,occurred_at,id) WHERE status='PENDING';
    CREATE INDEX notification_events_lease ON notification_events(locked_until) WHERE status='PROCESSING';
    CREATE INDEX notification_followers_page ON user_follows(following_id,follower_id);
    CREATE TABLE notifications (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), event_id uuid REFERENCES notification_events ON DELETE RESTRICT,
      user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE, type_key text NOT NULL REFERENCES notification_types(key),
      channel text NOT NULL DEFAULT 'in_app' CHECK(channel='in_app'), actor_id uuid REFERENCES users ON DELETE SET NULL,
      target_kind text NOT NULL CHECK(target_kind IN ('post','recipe','user')), target_id uuid NOT NULL,
      title text NOT NULL, message text NOT NULL, url text NOT NULL CHECK(url ~ '^/(posts|recipes|users)/[a-fA-F0-9-]+(#ratings){0,1}$'),
      created_at timestamptz(3) NOT NULL DEFAULT clock_timestamp(), read_at timestamptz(3),
      published_at timestamptz, publish_attempts integer NOT NULL DEFAULT 0,
      next_attempt_at timestamptz NOT NULL DEFAULT now(), lock_token uuid, locked_until timestamptz,
      UNIQUE(event_id,user_id,channel)
    );
    CREATE INDEX notifications_inbox ON notifications(user_id,created_at DESC,id DESC);
    CREATE INDEX notifications_unread ON notifications(user_id) WHERE read_at IS NULL;
    CREATE INDEX notifications_publish ON notifications(next_attempt_at,id) WHERE published_at IS NULL;

    ALTER TABLE recipes ADD COLUMN first_published_at timestamptz(3);
    UPDATE recipes SET first_published_at=created_at WHERE is_public AND NOT is_snapshot;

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
    ALTER TABLE recipes DROP COLUMN first_published_at;
    DROP INDEX notification_followers_page;
    DROP TABLE notifications,notification_events,notification_preferences,notification_types;
  `);
}
