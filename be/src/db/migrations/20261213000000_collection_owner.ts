import type { Knex } from 'knex';

/**
 * Collections belong to one vendor (until now they were shared by the whole marketplace).
 * - `vendor_id`: the owner; deleting the vendor deletes its collections.
 * - The slug is unique per vendor (two shops may both have "hang-moi-ve"), no longer site-wide.
 *
 * Existing collections are split per vendor: each vendor whose products are in a collection gets
 * its own copy (same name, slug, description, status) holding only its products. A collection with
 * no product has no known owner and is dropped.
 */
export async function up(knex: Knex): Promise<void> {
  await knex.raw(`
    ALTER TABLE collections ADD COLUMN vendor_id uuid REFERENCES vendors (id) ON DELETE CASCADE;
    ALTER TABLE collections DROP CONSTRAINT IF EXISTS collections_slug_unique;

    -- The vendor with the most products in the collection keeps the original row
    UPDATE collections c
    SET vendor_id = (
      SELECT p.vendor_id
      FROM product_collections pc
      JOIN products p ON p.id = pc.product_id
      WHERE pc.collection_id = c.id AND p.vendor_id IS NOT NULL
      GROUP BY p.vendor_id
      ORDER BY count(*) DESC, p.vendor_id
      LIMIT 1
    );

    -- Every other vendor in the collection gets a copy
    INSERT INTO collections (name, slug, description, is_active, created_at, vendor_id)
    SELECT DISTINCT c.name, c.slug, c.description, c.is_active, c.created_at, p.vendor_id
    FROM collections c
    JOIN product_collections pc ON pc.collection_id = c.id
    JOIN products p ON p.id = pc.product_id
    WHERE p.vendor_id IS NOT NULL AND p.vendor_id <> c.vendor_id;

    -- ... and its products move to that copy
    UPDATE product_collections pc
    SET collection_id = copy.id
    FROM collections c, products p, collections copy
    WHERE pc.collection_id = c.id
      AND p.id = pc.product_id
      AND p.vendor_id <> c.vendor_id
      AND copy.vendor_id = p.vendor_id
      AND copy.slug = c.slug
      AND copy.id <> c.id;

    -- Links to products without a vendor cannot be kept
    DELETE FROM product_collections pc
    USING collections c, products p
    WHERE pc.collection_id = c.id AND p.id = pc.product_id AND p.vendor_id IS DISTINCT FROM c.vendor_id;

    DELETE FROM collections WHERE vendor_id IS NULL;

    ALTER TABLE collections ALTER COLUMN vendor_id SET NOT NULL;
    ALTER TABLE collections ADD CONSTRAINT collections_vendor_slug_unique UNIQUE (vendor_id, slug);
  `);
}

export async function down(knex: Knex): Promise<void> {
  // Copies sharing a slug cannot all stay once the slug is site-wide again: keep the oldest
  await knex.raw(`
    DELETE FROM collections c
    USING collections older
    WHERE older.slug = c.slug AND (older.created_at, older.id) < (c.created_at, c.id);

    ALTER TABLE collections DROP CONSTRAINT IF EXISTS collections_vendor_slug_unique;
    ALTER TABLE collections DROP COLUMN vendor_id;
    ALTER TABLE collections ADD CONSTRAINT collections_slug_unique UNIQUE (slug);
  `);
}
