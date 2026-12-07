import type { Knex } from 'knex';

/**
 * Register As Vendor becomes a sign-up: someone without an account sends one form (login + shop +
 * papers) from the sign-in page. The account is created only when an admin approves it.
 *
 *   - `applicant_id` is empty until approval, then points at the VENDOR account it created.
 *   - `email` is the login email asked for; `password_hash` (bcrypt) or `google_provider_user_id`
 *     says how the future account signs in.
 *   - `email_verified_at`: an email + password application waits for its email link before admins
 *     see it; a Google one is verified by Google.
 *   - One pending application per email (instead of per account).
 *
 * Admins hear about an application once its email is verified; the reviewed notification goes to the
 * created account (an approval). A declined applicant has no account and is told by email.
 */
export async function up(knex: Knex): Promise<void> {
  await knex.raw(`
    ALTER TABLE vendor_applications
      ALTER COLUMN applicant_id DROP NOT NULL,
      ADD COLUMN email text,
      ADD COLUMN password_hash text,
      ADD COLUMN google_provider_user_id text,
      ADD COLUMN email_verified_at timestamptz;

    UPDATE vendor_applications a
      SET email = u.email, email_verified_at = a.created_at
      FROM users u
      WHERE u.id = a.applicant_id;

    ALTER TABLE vendor_applications ALTER COLUMN email SET NOT NULL;

    -- The future account must have a way to sign in
    ALTER TABLE vendor_applications ADD CONSTRAINT chk_vendor_applications_sign_in
      CHECK (applicant_id IS NOT NULL OR password_hash IS NOT NULL OR google_provider_user_id IS NOT NULL);

    -- Deleting the vendor account keeps the application as history
    ALTER TABLE vendor_applications DROP CONSTRAINT vendor_applications_applicant_id_foreign;
    ALTER TABLE vendor_applications ADD CONSTRAINT vendor_applications_applicant_id_foreign
      FOREIGN KEY (applicant_id) REFERENCES users(id) ON DELETE SET NULL;

    DROP INDEX uq_vendor_applications_single_pending;
    CREATE UNIQUE INDEX uq_vendor_applications_pending_email
      ON vendor_applications (lower(email)) WHERE status = 'PENDING';

    CREATE OR REPLACE FUNCTION notification_vendor_application() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      IF NEW.status = 'PENDING' AND NEW.email_verified_at IS NOT NULL
         AND (TG_OP = 'INSERT' OR OLD.email_verified_at IS NULL) THEN
        PERFORM queue_notification('admin.vendor_application', NULL, 'vendor_application', NEW.id,
          'vendor_application', NEW.id, NULL, 'ADMIN',
          jsonb_build_object('brandName', NEW.brand_name, 'email', NEW.email, 'action', 'SUBMITTED'));
      ELSIF TG_OP = 'UPDATE' AND OLD.status = 'PENDING' AND NEW.status = 'APPROVED'
            AND NEW.applicant_id IS NOT NULL THEN
        PERFORM queue_notification('vendor_application.reviewed', NEW.reviewed_by, 'vendor_application', NEW.id,
          'vendor_application', NEW.id, ARRAY[NEW.applicant_id], NULL, jsonb_build_object(
            'brandName', NEW.brand_name, 'decision', NEW.status, 'reason', NEW.decline_reason));
      END IF;
      RETURN NULL;
    END $$;

    UPDATE notification_types SET roles = ARRAY['VENDOR']::text[], label = 'Đơn đăng ký bán hàng được duyệt'
      WHERE key = 'vendor_application.reviewed';
    UPDATE notification_types SET label = 'Đơn đăng ký bán hàng mới'
      WHERE key = 'admin.vendor_application';
  `);
}

export async function down(knex: Knex): Promise<void> {
  await knex.raw(`
    DELETE FROM vendor_applications WHERE applicant_id IS NULL;

    UPDATE notification_types SET roles = ARRAY['CUSTOMER']::text[], label = 'Kết quả duyệt đơn đăng ký bán hàng'
      WHERE key = 'vendor_application.reviewed';
    UPDATE notification_types SET label = 'Đơn đăng ký bán hàng mới, vừa sửa hoặc bị huỷ'
      WHERE key = 'admin.vendor_application';

    CREATE OR REPLACE FUNCTION notification_vendor_application() RETURNS trigger LANGUAGE plpgsql AS $$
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

    DROP INDEX uq_vendor_applications_pending_email;
    CREATE UNIQUE INDEX uq_vendor_applications_single_pending
      ON vendor_applications (applicant_id) WHERE status = 'PENDING';

    ALTER TABLE vendor_applications DROP CONSTRAINT vendor_applications_applicant_id_foreign;
    ALTER TABLE vendor_applications ADD CONSTRAINT vendor_applications_applicant_id_foreign
      FOREIGN KEY (applicant_id) REFERENCES users(id) ON DELETE CASCADE;

    ALTER TABLE vendor_applications
      DROP CONSTRAINT chk_vendor_applications_sign_in,
      DROP COLUMN email,
      DROP COLUMN password_hash,
      DROP COLUMN google_provider_user_id,
      DROP COLUMN email_verified_at,
      ALTER COLUMN applicant_id SET NOT NULL;
  `);
}
