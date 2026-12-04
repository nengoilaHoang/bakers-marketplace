import type { Knex } from 'knex';

/**
 * Notifications for orders, pre-orders, vendor applications, moderation, stock and payments.
 *
 * Same design as 20261128000000_notifications: triggers on the feature tables write a row to
 * `notification_events` (outbox) in the same transaction, and delivery.ts turns it into inbox rows.
 * These events name their recipients themselves (`recipient_ids`, or `recipient_role` for every
 * admin), because who must hear about them (the vendors of an order, the reporter of a report...)
 * is only known at the moment of the change.
 *
 * `SET LOCAL notifications.muted = 'on'` turns these triggers off for a transaction (the seed uses
 * it for the bulk sales history).
 */

type NotificationType = {
  key: string;
  label: string;
  group: string;
  roles: string[];
};

const BUYERS = ['CUSTOMER', 'BAKER'];
const MEMBERS = ['CUSTOMER', 'BAKER', 'VENDOR'];

// Order within a group follows the life of the thing it is about
const TYPES: NotificationType[] = [
  // Buyer: own orders
  { key: 'order.answered', label: 'Tiệm duyệt hoặc từ chối món trong đơn của tôi', group: 'Đơn hàng của tôi', roles: BUYERS },
  { key: 'order.expired', label: 'Tiệm không phản hồi đơn của tôi kịp hạn', group: 'Đơn hàng của tôi', roles: BUYERS },
  { key: 'order.shipment', label: 'Đơn của tôi chuyển sang bước giao hàng mới', group: 'Đơn hàng của tôi', roles: BUYERS },
  { key: 'order.completed', label: 'Đơn của tôi đã giao thành công', group: 'Đơn hàng của tôi', roles: BUYERS },
  { key: 'payment.failed', label: 'Thanh toán không thành công', group: 'Đơn hàng của tôi', roles: BUYERS },
  { key: 'payment.refunded', label: 'Tiền được hoàn lại hoặc huỷ giữ', group: 'Đơn hàng của tôi', roles: BUYERS },
  // Baker: own pre-orders
  { key: 'pre_order.answered', label: 'Tiệm duyệt hoặc từ chối yêu cầu đặt định kỳ của tôi', group: 'Đặt định kỳ', roles: ['BAKER'] },
  { key: 'pre_order.expired', label: 'Tiệm không phản hồi yêu cầu đặt định kỳ kịp hạn', group: 'Đặt định kỳ', roles: ['BAKER'] },
  { key: 'pre_order.cycle_ordered', label: 'Đơn của kỳ giao mới đã được tạo', group: 'Đặt định kỳ', roles: ['BAKER'] },
  // Applicant
  { key: 'vendor_application.reviewed', label: 'Kết quả duyệt đơn đăng ký bán hàng', group: 'Đơn đăng ký bán hàng', roles: ['CUSTOMER'] },
  // Anyone who posts or reports
  { key: 'moderation.post', label: 'Bài viết của tôi bị gỡ hoặc được khôi phục', group: 'Kiểm duyệt', roles: MEMBERS },
  { key: 'moderation.warning', label: 'Tôi bị cảnh cáo', group: 'Kiểm duyệt', roles: MEMBERS },
  { key: 'moderation.unbanned', label: 'Tài khoản của tôi được mở khoá', group: 'Kiểm duyệt', roles: MEMBERS },
  { key: 'report.handled', label: 'Báo cáo của tôi đã được xử lý', group: 'Kiểm duyệt', roles: MEMBERS },
  // Vendor: orders
  { key: 'vendor.order.placed', label: 'Có đơn mới cần tiệm duyệt', group: 'Đơn hàng của tiệm', roles: ['VENDOR'] },
  { key: 'vendor.order.cancelled', label: 'Khách huỷ đơn có món của tiệm', group: 'Đơn hàng của tiệm', roles: ['VENDOR'] },
  { key: 'vendor.order.expired', label: 'Đơn quá hạn duyệt mà tiệm chưa trả lời', group: 'Đơn hàng của tiệm', roles: ['VENDOR'] },
  { key: 'vendor.order.completed', label: 'Đơn có món của tiệm đã giao thành công', group: 'Đơn hàng của tiệm', roles: ['VENDOR'] },
  { key: 'vendor.order.rated', label: 'Khách đánh giá sản phẩm của tiệm', group: 'Đơn hàng của tiệm', roles: ['VENDOR'] },
  // Vendor: pre-orders
  { key: 'vendor.pre_order.requested', label: 'Có yêu cầu đặt định kỳ mới cần tiệm duyệt', group: 'Đặt định kỳ của tiệm', roles: ['VENDOR'] },
  { key: 'vendor.pre_order.cancelled', label: 'Khách huỷ yêu cầu hoặc bỏ qua một kỳ', group: 'Đặt định kỳ của tiệm', roles: ['VENDOR'] },
  { key: 'vendor.pre_order.expired', label: 'Yêu cầu quá hạn duyệt mà tiệm chưa trả lời', group: 'Đặt định kỳ của tiệm', roles: ['VENDOR'] },
  { key: 'vendor.pre_order.cycle_ordered', label: 'Đơn của kỳ giao mới cần tiệm chuẩn bị', group: 'Đặt định kỳ của tiệm', roles: ['VENDOR'] },
  // Vendor: stock
  { key: 'vendor.stock.alert', label: 'Tồn kho chạm mốc cảnh báo hoặc hết hàng', group: 'Kho hàng', roles: ['VENDOR'] },
  // Admin
  { key: 'admin.report.created', label: 'Có báo cáo vi phạm mới', group: 'Quản trị', roles: ['ADMIN'] },
  { key: 'admin.vendor_application', label: 'Đơn đăng ký bán hàng mới, vừa sửa hoặc bị huỷ', group: 'Quản trị', roles: ['ADMIN'] },
];

const TRIGGERS: { table: string; fn: string; timing: string }[] = [
  { table: 'order_status_histories', fn: 'notification_order_history', timing: 'AFTER INSERT' },
  { table: 'tracking_events', fn: 'notification_tracking_event', timing: 'AFTER INSERT' },
  { table: 'order_ratings', fn: 'notification_order_rating', timing: 'AFTER INSERT' },
  { table: 'pre_order_status_histories', fn: 'notification_pre_order_history', timing: 'AFTER INSERT' },
  { table: 'pre_order_cycles', fn: 'notification_pre_order_cycle', timing: 'AFTER UPDATE OF current_status' },
  { table: 'vendor_applications', fn: 'notification_vendor_application', timing: 'AFTER INSERT OR UPDATE' },
  { table: 'post_reports', fn: 'notification_report_created', timing: 'AFTER INSERT' },
  { table: 'user_reports', fn: 'notification_report_created', timing: 'AFTER INSERT' },
  { table: 'reports', fn: 'notification_report_handled', timing: 'AFTER UPDATE OF status' },
  { table: 'post_removals', fn: 'notification_post_removed', timing: 'AFTER INSERT' },
  { table: 'takedowns', fn: 'notification_takedown_revoked', timing: 'AFTER UPDATE OF revoked_at' },
  { table: 'product_stocks', fn: 'notification_stock_level', timing: 'AFTER UPDATE OF stock' },
  { table: 'payments', fn: 'notification_payment', timing: 'AFTER UPDATE OF payment_status' },
];

const OLD_URL_CHECK = "url ~ '^/(posts|recipes|users)/[a-fA-F0-9-]+(#ratings){0,1}$'";
// Any path inside the site (never another host): /orders/<id>, /vendors/statistics?tab=ratings, /
// (`\\?` is a literal ? for knex.raw, where a bare ? is a binding)
const URL_CHECK = "url ~ '^/([A-Za-z0-9_-]+(/[A-Za-z0-9_-]+)*)\\?([\\?#][A-Za-z0-9=&_#-]*)\\?$'";
const TARGET_KINDS = ['post', 'recipe', 'user', 'order', 'pre_order', 'vendor_application', 'product'];

export async function up(knex: Knex): Promise<void> {
  // Which roles see a type in their settings (BAKER is a CUSTOMER that can also pre-order)
  await knex.schema.alterTable('notification_types', (table) => {
    table.specificType('roles', 'text[]').notNullable().defaultTo(knex.raw(`'{${MEMBERS.join(',')}}'::text[]`));
  });

  await knex.schema.alterTable('notification_events', (table) => {
    table.specificType('recipient_ids', 'uuid[]').nullable();
    table.text('recipient_role').nullable();
    table.check(
      "recipient_role IS NULL OR recipient_role = 'ADMIN'",
      [],
      'notification_events_recipient_role_check',
    );
  });

  await knex.raw(`
    ALTER TABLE notifications DROP CONSTRAINT notifications_target_kind_check;
    ALTER TABLE notifications ADD CONSTRAINT notifications_target_kind_check
      CHECK (target_kind IN (${TARGET_KINDS.map((kind) => `'${kind}'`).join(', ')}));
    ALTER TABLE notifications DROP CONSTRAINT notifications_url_check;
    ALTER TABLE notifications ADD CONSTRAINT notifications_url_check CHECK (${URL_CHECK});
  `);

  await knex('notification_types').insert(
    TYPES.map((type, index) => ({
      key: type.key,
      label: type.label,
      group_key: type.group,
      sort_order: 100 + index * 10,
      default_enabled: true,
      active: true,
      roles: knex.raw('?::text[]', [`{${type.roles.join(',')}}`]),
    })),
  );

  await knex.raw(`
    -- Writes one outbox row. Recipients drop out when they are the actor; nobody left, no row.
    CREATE FUNCTION queue_notification(
      kind text, actor uuid, target_type text, target uuid, source_type text, source uuid,
      recipients uuid[], recipient_group text, extra jsonb
    ) RETURNS void LANGUAGE plpgsql AS $$
    BEGIN
      IF current_setting('notifications.muted', true) = 'on' THEN RETURN; END IF;
      IF recipient_group IS NULL THEN
        recipients := ARRAY(
          SELECT DISTINCT r FROM unnest(recipients) AS r WHERE r IS NOT NULL AND r IS DISTINCT FROM actor
        );
        IF cardinality(recipients) = 0 THEN RETURN; END IF;
      ELSE
        recipients := NULL;
      END IF;
      INSERT INTO notification_events(
        type_key, actor_id, target_kind, target_id, source_kind, source_id, payload, recipient_ids, recipient_role
      ) VALUES (
        kind, actor, target_type, target, source_type, source, COALESCE(extra, '{}'), recipients, recipient_group
      );
    END $$;

    CREATE FUNCTION notification_pre_order_code(id uuid) RETURNS text LANGUAGE sql IMMUTABLE AS $$
      SELECT 'DK-' || upper(left(id::text, 8))
    $$;

    -- ORDERS: one history row per change (placed, a vendor's answer, expiry, cancel, delivered)
    CREATE FUNCTION notification_order_history() RETURNS trigger LANGUAGE plpgsql AS $$
    DECLARE
      o orders%ROWTYPE; v record; answer record; expired record;
    BEGIN
      SELECT * INTO o FROM orders WHERE id = NEW.order_id;
      IF NOT FOUND THEN RETURN NULL; END IF;

      IF NEW.status = 'PENDING' AND NEW.actor_id = o.ordered_by AND NOT EXISTS (
        SELECT 1 FROM order_status_histories h WHERE h.order_id = o.id AND h.id <> NEW.id
      ) THEN
        -- Placed: every vendor with items in it has to answer
        FOR v IN
          SELECT p.vendor_id, count(*) AS items FROM order_items i JOIN products p ON p.id = i.product_id
          WHERE i.order_id = o.id GROUP BY p.vendor_id
        LOOP
          PERFORM queue_notification('vendor.order.placed', NEW.actor_id, 'order', o.id, 'order_status_history', NEW.id,
            ARRAY[v.vendor_id], NULL, jsonb_build_object('orderNumber', o.order_number, 'count', v.items));
        END LOOP;

      ELSIF NEW.status = 'CANCELLED' AND NEW.actor_id = o.ordered_by THEN
        -- Cancelled by the buyer: vendors that still had items in it
        FOR v IN
          SELECT DISTINCT p.vendor_id FROM order_items i JOIN products p ON p.id = i.product_id
          WHERE i.order_id = o.id AND i.status IN ('PENDING', 'APPROVED')
        LOOP
          PERFORM queue_notification('vendor.order.cancelled', NEW.actor_id, 'order', o.id, 'order_status_history', NEW.id,
            ARRAY[v.vendor_id], NULL, jsonb_build_object('orderNumber', o.order_number, 'reason', NEW.note));
        END LOOP;

      ELSIF NEW.status = 'COMPLETED' THEN
        PERFORM queue_notification('order.completed', NEW.actor_id, 'order', o.id, 'order_status_history', NEW.id,
          ARRAY[o.ordered_by], NULL, jsonb_build_object('orderNumber', o.order_number));
        FOR v IN
          SELECT p.vendor_id, count(*) AS items FROM order_items i JOIN products p ON p.id = i.product_id
          WHERE i.order_id = o.id AND i.status = 'APPROVED' GROUP BY p.vendor_id
        LOOP
          PERFORM queue_notification('vendor.order.completed', NEW.actor_id, 'order', o.id, 'order_status_history', NEW.id,
            ARRAY[v.vendor_id], NULL, jsonb_build_object('orderNumber', o.order_number, 'count', v.items));
        END LOOP;

      ELSIF NEW.actor_id IS NOT NULL THEN
        -- A vendor answered its own items (they all got the same answer in one go)
        SELECT i.status, count(*) AS items, max(i.decline_reason) AS reason,
               string_agg(DISTINCT b.name, ', ') AS brands
          INTO answer
          FROM order_items i JOIN products p ON p.id = i.product_id LEFT JOIN brands b ON b.id = p.brand_id
          WHERE i.order_id = o.id AND p.vendor_id = NEW.actor_id AND i.status IN ('APPROVED', 'DECLINED')
          GROUP BY i.status
          ORDER BY i.status = 'DECLINED' DESC
          LIMIT 1;
        IF FOUND THEN
          PERFORM queue_notification('order.answered', NEW.actor_id, 'order', o.id, 'order_status_history', NEW.id,
            ARRAY[o.ordered_by], NULL, jsonb_build_object(
              'orderNumber', o.order_number, 'decision', answer.status, 'count', answer.items,
              'brandName', answer.brands, 'reason', answer.reason));
        END IF;

      ELSIF NEW.status IN ('APPROVED', 'EXPIRED') THEN
        -- The approval deadline passed (cycle orders written by the system have no expired items)
        SELECT count(*) AS items, string_agg(DISTINCT b.name, ', ') AS brands
          INTO expired
          FROM order_items i LEFT JOIN products p ON p.id = i.product_id LEFT JOIN brands b ON b.id = p.brand_id
          WHERE i.order_id = o.id AND i.status = 'EXPIRED';
        IF expired.items > 0 THEN
          PERFORM queue_notification('order.expired', NULL, 'order', o.id, 'order_status_history', NEW.id,
            ARRAY[o.ordered_by], NULL, jsonb_build_object(
              'orderNumber', o.order_number, 'count', expired.items, 'brandName', expired.brands,
              'orderStatus', NEW.status));
          FOR v IN
            SELECT p.vendor_id, count(*) AS items FROM order_items i JOIN products p ON p.id = i.product_id
            WHERE i.order_id = o.id AND i.status = 'EXPIRED' GROUP BY p.vendor_id
          LOOP
            PERFORM queue_notification('vendor.order.expired', NULL, 'order', o.id, 'order_status_history', NEW.id,
              ARRAY[v.vendor_id], NULL, jsonb_build_object('orderNumber', o.order_number, 'count', v.items));
          END LOOP;
        END IF;
      END IF;
      RETURN NULL;
    END $$;

    -- Shipment steps before delivery (delivery itself is the COMPLETED history row)
    CREATE FUNCTION notification_tracking_event() RETURNS trigger LANGUAGE plpgsql AS $$
    DECLARE o record;
    BEGIN
      IF NEW.status NOT IN ('PICKED_UP', 'IN_TRANSIT', 'OUT_FOR_DELIVERY') THEN RETURN NULL; END IF;
      SELECT ord.id, ord.order_number, ord.ordered_by INTO o
        FROM shipments s JOIN orders ord ON ord.id = s.order_id WHERE s.id = NEW.shipment_id;
      IF FOUND THEN
        PERFORM queue_notification('order.shipment', NULL, 'order', o.id, 'tracking_event', NEW.id,
          ARRAY[o.ordered_by], NULL, jsonb_build_object(
            'orderNumber', o.order_number, 'status', NEW.status, 'location', NEW.location_name));
      END IF;
      RETURN NULL;
    END $$;

    CREATE FUNCTION notification_order_rating() RETURNS trigger LANGUAGE plpgsql AS $$
    DECLARE r record;
    BEGIN
      SELECT p.id AS product_id, p.vendor_id, i.product_title, rt.rater_id, rt.rating, o.order_number INTO r
        FROM order_items i
        JOIN products p ON p.id = i.product_id
        JOIN orders o ON o.id = i.order_id
        JOIN ratings rt ON rt.id = NEW.id
        WHERE i.id = NEW.order_item_id;
      IF FOUND THEN
        PERFORM queue_notification('vendor.order.rated', r.rater_id, 'product', r.product_id, 'order_rating', NEW.id,
          ARRAY[r.vendor_id], NULL, jsonb_build_object(
            'productTitle', r.product_title, 'rating', r.rating, 'orderNumber', r.order_number));
      END IF;
      RETURN NULL;
    END $$;

    -- PRE-ORDERS: same shape as orders (placed, a vendor's answer, expiry, cancel)
    CREATE FUNCTION notification_pre_order_history() RETURNS trigger LANGUAGE plpgsql AS $$
    DECLARE
      req pre_order_requests%ROWTYPE; v record; answer record; expired record; code text;
    BEGIN
      SELECT * INTO req FROM pre_order_requests WHERE id = NEW.pre_order_request_id;
      IF NOT FOUND THEN RETURN NULL; END IF;
      code := notification_pre_order_code(req.id);

      IF NEW.status = 'PENDING' AND NEW.actor_id = req.issuer_id AND NOT EXISTS (
        SELECT 1 FROM pre_order_status_histories h WHERE h.pre_order_request_id = req.id AND h.id <> NEW.id
      ) THEN
        FOR v IN
          SELECT p.vendor_id, count(*) AS items FROM pre_order_items i JOIN products p ON p.id = i.product_id
          WHERE i.pre_order_request_id = req.id GROUP BY p.vendor_id
        LOOP
          PERFORM queue_notification('vendor.pre_order.requested', NEW.actor_id, 'pre_order', req.id,
            'pre_order_status_history', NEW.id, ARRAY[v.vendor_id], NULL,
            jsonb_build_object('code', code, 'count', v.items));
        END LOOP;

      ELSIF NEW.status = 'CANCELLED' AND NEW.actor_id = req.issuer_id THEN
        FOR v IN
          SELECT DISTINCT p.vendor_id FROM pre_order_items i JOIN products p ON p.id = i.product_id
          WHERE i.pre_order_request_id = req.id AND i.status IN ('PENDING', 'APPROVED')
        LOOP
          PERFORM queue_notification('vendor.pre_order.cancelled', NEW.actor_id, 'pre_order', req.id,
            'pre_order_status_history', NEW.id, ARRAY[v.vendor_id], NULL,
            jsonb_build_object('code', code, 'action', 'CANCELLED'));
        END LOOP;

      ELSIF NEW.actor_id IS NOT NULL AND NEW.actor_id <> req.issuer_id THEN
        SELECT i.status, count(*) AS items, max(i.decline_reason) AS reason,
               string_agg(DISTINCT b.name, ', ') AS brands
          INTO answer
          FROM pre_order_items i JOIN products p ON p.id = i.product_id LEFT JOIN brands b ON b.id = p.brand_id
          WHERE i.pre_order_request_id = req.id AND p.vendor_id = NEW.actor_id
            AND i.status IN ('APPROVED', 'DECLINED')
          GROUP BY i.status
          ORDER BY i.status = 'DECLINED' DESC
          LIMIT 1;
        IF FOUND THEN
          PERFORM queue_notification('pre_order.answered', NEW.actor_id, 'pre_order', req.id,
            'pre_order_status_history', NEW.id, ARRAY[req.issuer_id], NULL, jsonb_build_object(
              'code', code, 'decision', answer.status, 'count', answer.items,
              'brandName', answer.brands, 'reason', answer.reason));
        END IF;

      ELSIF NEW.actor_id IS NULL AND NEW.status IN ('APPROVED', 'EXPIRED') THEN
        SELECT count(*) AS items, string_agg(DISTINCT b.name, ', ') AS brands
          INTO expired
          FROM pre_order_items i LEFT JOIN products p ON p.id = i.product_id LEFT JOIN brands b ON b.id = p.brand_id
          WHERE i.pre_order_request_id = req.id AND i.status = 'EXPIRED';
        IF expired.items > 0 THEN
          PERFORM queue_notification('pre_order.expired', NULL, 'pre_order', req.id, 'pre_order_status_history', NEW.id,
            ARRAY[req.issuer_id], NULL, jsonb_build_object(
              'code', code, 'count', expired.items, 'brandName', expired.brands, 'requestStatus', NEW.status));
          FOR v IN
            SELECT p.vendor_id, count(*) AS items FROM pre_order_items i JOIN products p ON p.id = i.product_id
            WHERE i.pre_order_request_id = req.id AND i.status = 'EXPIRED' GROUP BY p.vendor_id
          LOOP
            PERFORM queue_notification('vendor.pre_order.expired', NULL, 'pre_order', req.id,
              'pre_order_status_history', NEW.id, ARRAY[v.vendor_id], NULL,
              jsonb_build_object('code', code, 'count', v.items));
          END LOOP;
        END IF;
      END IF;
      RETURN NULL;
    END $$;

    -- A cycle skipped by the baker, or its order created by the scheduler
    CREATE FUNCTION notification_pre_order_cycle() RETURNS trigger LANGUAGE plpgsql AS $$
    DECLARE
      req pre_order_requests%ROWTYPE; v record; o record; code text;
    BEGIN
      IF OLD.current_status IS NOT DISTINCT FROM NEW.current_status THEN RETURN NULL; END IF;
      SELECT * INTO req FROM pre_order_requests WHERE id = NEW.pre_order_request_id;
      IF NOT FOUND THEN RETURN NULL; END IF;
      code := notification_pre_order_code(req.id);

      IF NEW.current_status = 'SKIPPED' THEN
        FOR v IN
          SELECT DISTINCT p.vendor_id FROM pre_order_items i JOIN products p ON p.id = i.product_id
          WHERE i.pre_order_request_id = req.id AND i.status = 'APPROVED'
        LOOP
          PERFORM queue_notification('vendor.pre_order.cancelled', req.issuer_id, 'pre_order', req.id,
            'pre_order_cycle', NEW.id, ARRAY[v.vendor_id], NULL,
            jsonb_build_object('code', code, 'action', 'SKIPPED', 'cycleNumber', NEW.cycle_number));
        END LOOP;

      ELSIF NEW.current_status = 'ORDER_CREATED' AND NEW.generated_order_id IS NOT NULL THEN
        SELECT ord.id, ord.order_number,
               count(*) FILTER (WHERE i.status = 'DECLINED') AS missing
          INTO o
          FROM orders ord LEFT JOIN order_items i ON i.order_id = ord.id
          WHERE ord.id = NEW.generated_order_id
          GROUP BY ord.id, ord.order_number;
        IF o.id IS NULL THEN RETURN NULL; END IF;
        PERFORM queue_notification('pre_order.cycle_ordered', NULL, 'order', o.id, 'pre_order_cycle', NEW.id,
          ARRAY[req.issuer_id], NULL, jsonb_build_object(
            'code', code, 'cycleNumber', NEW.cycle_number, 'orderNumber', o.order_number, 'missing', o.missing));
        FOR v IN
          SELECT p.vendor_id,
                 count(*) FILTER (WHERE i.status = 'APPROVED') AS items,
                 count(*) FILTER (WHERE i.status = 'DECLINED') AS missing
            FROM order_items i JOIN products p ON p.id = i.product_id
            WHERE i.order_id = o.id GROUP BY p.vendor_id
        LOOP
          PERFORM queue_notification('vendor.pre_order.cycle_ordered', NULL, 'order', o.id, 'pre_order_cycle', NEW.id,
            ARRAY[v.vendor_id], NULL, jsonb_build_object(
              'code', code, 'cycleNumber', NEW.cycle_number, 'orderNumber', o.order_number,
              'count', v.items, 'missing', v.missing));
        END LOOP;
      END IF;
      RETURN NULL;
    END $$;

    -- VENDOR APPLICATIONS: admins hear about new / edited / cancelled ones, the applicant about the review
    CREATE FUNCTION notification_vendor_application() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      IF TG_OP = 'INSERT' THEN
        IF NEW.status = 'PENDING' THEN
          PERFORM queue_notification('admin.vendor_application', NEW.applicant_id, 'vendor_application', NEW.id,
            'vendor_application', NEW.id, NULL, 'ADMIN',
            jsonb_build_object('brandName', NEW.brand_name, 'action', 'SUBMITTED'));
        END IF;
      ELSIF OLD.status = 'PENDING' AND NEW.status IN ('PENDING', 'CANCELLED') THEN
        PERFORM queue_notification('admin.vendor_application', NEW.applicant_id, 'vendor_application', NEW.id,
          'vendor_application', NEW.id, NULL, 'ADMIN', jsonb_build_object(
            'brandName', NEW.brand_name,
            'action', CASE WHEN NEW.status = 'CANCELLED' THEN 'CANCELLED' ELSE 'UPDATED' END));
      ELSIF OLD.status = 'PENDING' AND NEW.status IN ('APPROVED', 'DECLINED') THEN
        PERFORM queue_notification('vendor_application.reviewed', NEW.reviewed_by, 'vendor_application', NEW.id,
          'vendor_application', NEW.id, ARRAY[NEW.applicant_id], NULL, jsonb_build_object(
            'brandName', NEW.brand_name, 'decision', NEW.status, 'reason', NEW.decline_reason));
      END IF;
      RETURN NULL;
    END $$;

    -- MODERATION
    CREATE FUNCTION notification_report_created() RETURNS trigger LANGUAGE plpgsql AS $$
    DECLARE r reports%ROWTYPE; label text;
    BEGIN
      SELECT * INTO r FROM reports WHERE id = NEW.id;
      IF NOT FOUND THEN RETURN NULL; END IF;
      IF TG_TABLE_NAME = 'post_reports' THEN
        SELECT title INTO label FROM posts WHERE id = NEW.target_post_id;
        PERFORM queue_notification('admin.report.created', r.reporter_id, 'post', NEW.target_post_id, 'report', r.id,
          NULL, 'ADMIN', jsonb_build_object('targetType', 'post', 'targetLabel', label, 'reason', r.reason));
      ELSE
        SELECT displayname INTO label FROM users WHERE id = NEW.target_user_id;
        PERFORM queue_notification('admin.report.created', r.reporter_id, 'user', NEW.target_user_id, 'report', r.id,
          NULL, 'ADMIN', jsonb_build_object('targetType', 'user', 'targetLabel', label, 'reason', r.reason));
      END IF;
      RETURN NULL;
    END $$;

    CREATE FUNCTION notification_report_handled() RETURNS trigger LANGUAGE plpgsql AS $$
    DECLARE target_post uuid; target_user uuid; label text;
    BEGIN
      IF OLD.status <> 'PENDING' OR NEW.status = 'PENDING' THEN RETURN NULL; END IF;
      SELECT target_post_id INTO target_post FROM post_reports WHERE id = NEW.id;
      IF target_post IS NOT NULL THEN
        SELECT title INTO label FROM posts WHERE id = target_post;
        PERFORM queue_notification('report.handled', NEW.handled_by, 'post', target_post, 'report', NEW.id,
          ARRAY[NEW.reporter_id], NULL, jsonb_build_object(
            'targetType', 'post', 'targetLabel', label, 'decision', NEW.status));
        RETURN NULL;
      END IF;
      SELECT target_user_id INTO target_user FROM user_reports WHERE id = NEW.id;
      IF target_user IS NOT NULL THEN
        SELECT displayname INTO label FROM users WHERE id = target_user;
        PERFORM queue_notification('report.handled', NEW.handled_by, 'user', target_user, 'report', NEW.id,
          ARRAY[NEW.reporter_id], NULL, jsonb_build_object(
            'targetType', 'user', 'targetLabel', label, 'decision', NEW.status));
      END IF;
      RETURN NULL;
    END $$;

    CREATE FUNCTION notification_post_removed() RETURNS trigger LANGUAGE plpgsql AS $$
    DECLARE t takedowns%ROWTYPE; p record;
    BEGIN
      SELECT * INTO t FROM takedowns WHERE id = NEW.id;
      SELECT id, title, author_id INTO p FROM posts WHERE id = NEW.post_id;
      IF FOUND THEN
        PERFORM queue_notification('moderation.post', t.issued_by, 'post', p.id, 'takedown', NEW.id,
          ARRAY[p.author_id], NULL, jsonb_build_object('action', 'REMOVED', 'postTitle', p.title, 'reason', t.reason));
      END IF;
      RETURN NULL;
    END $$;

    CREATE FUNCTION notification_takedown_revoked() RETURNS trigger LANGUAGE plpgsql AS $$
    DECLARE p record; banned uuid;
    BEGIN
      IF OLD.revoked_at IS NOT NULL OR NEW.revoked_at IS NULL THEN RETURN NULL; END IF;
      SELECT po.id, po.title, po.author_id INTO p
        FROM post_removals pr JOIN posts po ON po.id = pr.post_id WHERE pr.id = NEW.id;
      IF FOUND THEN
        PERFORM queue_notification('moderation.post', NEW.revoked_by, 'post', p.id, 'takedown', NEW.id,
          ARRAY[p.author_id], NULL, jsonb_build_object('action', 'RESTORED', 'postTitle', p.title));
        RETURN NULL;
      END IF;
      SELECT user_id INTO banned FROM user_bans WHERE id = NEW.id;
      IF banned IS NOT NULL THEN
        PERFORM queue_notification('moderation.unbanned', NEW.revoked_by, 'user', banned, 'takedown', NEW.id,
          ARRAY[banned], NULL, '{}'::jsonb);
      END IF;
      RETURN NULL;
    END $$;

    -- Runs at commit (deferred): the warning's reports are linked right after the warning row
    CREATE FUNCTION notification_warning() RETURNS trigger LANGUAGE plpgsql AS $$
    DECLARE p record;
    BEGIN
      SELECT po.id, po.title INTO p
        FROM warning_reports wr
        JOIN post_reports pr ON pr.id = wr.report_id
        JOIN posts po ON po.id = pr.target_post_id
        WHERE wr.warning_id = NEW.id
        LIMIT 1;
      IF p.id IS NOT NULL THEN
        PERFORM queue_notification('moderation.warning', NEW.issued_by, 'post', p.id, 'warning', NEW.id,
          ARRAY[NEW.user_id], NULL, jsonb_build_object('reason', NEW.reason, 'postTitle', p.title));
      ELSE
        PERFORM queue_notification('moderation.warning', NEW.issued_by, 'user', NEW.user_id, 'warning', NEW.id,
          ARRAY[NEW.user_id], NULL, jsonb_build_object('reason', NEW.reason));
      END IF;
      RETURN NULL;
    END $$;

    -- STOCK: same levels as the vendor's stock page (fe/src/utils/stockStatus.ts)
    CREATE FUNCTION notification_stock_level_of(stock_id uuid, amount integer) RETURNS text LANGUAGE sql STABLE AS $$
      SELECT CASE
        WHEN amount <= 0 THEN 'OUT'
        WHEN amount <= (SELECT threshold FROM stock_alerts WHERE product_stock_id = stock_id AND alert_type = 'MINIMUM') THEN 'MINIMUM'
        WHEN amount <= (SELECT threshold FROM stock_alerts WHERE product_stock_id = stock_id AND alert_type = 'REORDER') THEN 'REORDER'
        WHEN amount >= (SELECT threshold FROM stock_alerts WHERE product_stock_id = stock_id AND alert_type = 'MAXIMUM') THEN 'MAXIMUM'
        ELSE 'NORMAL'
      END
    $$;

    -- Only a change for the worse: running low, out of stock, or over the maximum
    CREATE FUNCTION notification_stock_level() RETURNS trigger LANGUAGE plpgsql AS $$
    DECLARE
      before_level text; after_level text; p record;
      ranks constant jsonb := '{"OUT":0,"MINIMUM":1,"REORDER":2,"MAXIMUM":3,"NORMAL":4}';
    BEGIN
      IF OLD.stock IS NOT DISTINCT FROM NEW.stock THEN RETURN NULL; END IF;
      before_level := notification_stock_level_of(NEW.id, OLD.stock);
      after_level := notification_stock_level_of(NEW.id, NEW.stock);
      IF after_level = before_level OR after_level = 'NORMAL' THEN RETURN NULL; END IF;
      IF after_level <> 'MAXIMUM' AND (ranks ->> after_level)::int > (ranks ->> before_level)::int THEN RETURN NULL; END IF;
      SELECT id, title, vendor_id INTO p FROM products WHERE id = NEW.id;
      IF FOUND THEN
        PERFORM queue_notification('vendor.stock.alert', NULL, 'product', p.id, 'product_stock', NEW.id,
          ARRAY[p.vendor_id], NULL, jsonb_build_object(
            'productTitle', p.title, 'stock', NEW.stock, 'level', after_level,
            'threshold', (SELECT threshold FROM stock_alerts WHERE product_stock_id = NEW.id AND alert_type::text = after_level)));
      END IF;
      RETURN NULL;
    END $$;

    -- PAYMENTS: a failed charge, or money given back (refund, or a card hold released)
    CREATE FUNCTION notification_payment() RETURNS trigger LANGUAGE plpgsql AS $$
    DECLARE o orders%ROWTYPE; kind text; released boolean := false;
    BEGIN
      IF OLD.payment_status IS NOT DISTINCT FROM NEW.payment_status OR NEW.payment_method = 'CASH' THEN
        RETURN NULL;
      END IF;
      SELECT * INTO o FROM orders WHERE id = NEW.order_id;
      IF NOT FOUND THEN RETURN NULL; END IF;
      IF NEW.payment_status = 'REFUNDED' THEN
        kind := 'payment.refunded';
      ELSIF NEW.payment_status = 'FAILED' AND OLD.payment_status = 'PROCESSING'
        AND o.current_status IN ('CANCELLED', 'DECLINED', 'EXPIRED') THEN
        -- The order ended before the money was taken: the hold on the card is let go
        kind := 'payment.refunded';
        released := true;
      ELSIF NEW.payment_status = 'FAILED' THEN
        kind := 'payment.failed';
      ELSE
        RETURN NULL;
      END IF;
      PERFORM queue_notification(kind, NULL, 'order', o.id, 'payment', NEW.id, ARRAY[o.ordered_by], NULL,
        jsonb_build_object('orderNumber', o.order_number, 'amount', o.total_amount, 'currency', o.currency,
          'released', released));
      RETURN NULL;
    END $$;
  `);

  for (const { table, fn, timing } of TRIGGERS) {
    await knex.raw(`CREATE TRIGGER notification_outbox ${timing} ON ?? FOR EACH ROW EXECUTE FUNCTION ${fn}()`, [
      table,
    ]);
  }
  await knex.raw(`
    CREATE CONSTRAINT TRIGGER notification_outbox AFTER INSERT ON warnings
      DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION notification_warning()
  `);
}

export async function down(knex: Knex): Promise<void> {
  await knex.raw('DROP TRIGGER IF EXISTS notification_outbox ON warnings');
  for (const { table } of TRIGGERS) {
    await knex.raw('DROP TRIGGER IF EXISTS notification_outbox ON ??', [table]);
  }
  await knex.raw(`
    DROP FUNCTION IF EXISTS notification_order_history();
    DROP FUNCTION IF EXISTS notification_tracking_event();
    DROP FUNCTION IF EXISTS notification_order_rating();
    DROP FUNCTION IF EXISTS notification_pre_order_history();
    DROP FUNCTION IF EXISTS notification_pre_order_cycle();
    DROP FUNCTION IF EXISTS notification_vendor_application();
    DROP FUNCTION IF EXISTS notification_report_created();
    DROP FUNCTION IF EXISTS notification_report_handled();
    DROP FUNCTION IF EXISTS notification_post_removed();
    DROP FUNCTION IF EXISTS notification_takedown_revoked();
    DROP FUNCTION IF EXISTS notification_warning();
    DROP FUNCTION IF EXISTS notification_stock_level();
    DROP FUNCTION IF EXISTS notification_stock_level_of(uuid, integer);
    DROP FUNCTION IF EXISTS notification_payment();
    DROP FUNCTION IF EXISTS notification_pre_order_code(uuid);
    DROP FUNCTION IF EXISTS queue_notification(text, uuid, text, uuid, text, uuid, uuid[], text, jsonb);
  `);

  const keys = TYPES.map((type) => type.key);
  await knex('notifications').whereIn('type_key', keys).delete();
  await knex('notification_events').whereIn('type_key', keys).delete();
  await knex('notification_preferences').whereIn('type_key', keys).delete();
  await knex('notification_types').whereIn('key', keys).delete();

  await knex.raw(`
    ALTER TABLE notifications DROP CONSTRAINT notifications_url_check;
    ALTER TABLE notifications ADD CONSTRAINT notifications_url_check CHECK (${OLD_URL_CHECK});
    ALTER TABLE notifications DROP CONSTRAINT notifications_target_kind_check;
    ALTER TABLE notifications ADD CONSTRAINT notifications_target_kind_check
      CHECK (target_kind IN ('post', 'recipe', 'user'));
  `);
  await knex.schema.alterTable('notification_events', (table) => {
    table.dropChecks(['notification_events_recipient_role_check']);
    table.dropColumns('recipient_ids', 'recipient_role');
  });
  await knex.schema.alterTable('notification_types', (table) => {
    table.dropColumn('roles');
  });
}
