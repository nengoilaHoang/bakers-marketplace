import type { Knex } from 'knex';

/** Collections used by the seed products; each vendor gets its own copy of the ones its products use. */
export const COLLECTION_TEMPLATES = {
  'banh-trung-thu': {
    name: 'Nguyên Liệu Bánh Trung Thu',
    description: 'Bột bánh dẻo, nhân, nước đường và khuôn cho mùa trung thu.',
  },
  'hang-moi-ve': {
    name: 'Hàng Mới Về',
    description: 'Nguyên liệu và dụng cụ mới về trong tuần.',
  },
} as const;

export type CollectionSlug = keyof typeof COLLECTION_TEMPLATES;

/**
 * Returns `collectionIdFor(vendorId, slug)`: the id of that vendor's collection, created on first use.
 * Collections belong to a vendor (slug unique per vendor), see migration 20261213000000_collection_owner.
 */
export function vendorCollections(trx: Knex.Transaction) {
  const ids = new Map<string, string>();

  return async function collectionIdFor(vendorId: string, slug: string): Promise<string | null> {
    const template = COLLECTION_TEMPLATES[slug as CollectionSlug];
    if (!template) return null;

    const key = `${vendorId}:${slug}`;
    const known = ids.get(key);
    if (known) return known;

    const [row] = await trx('collections')
      .insert({ vendor_id: vendorId, slug, name: template.name, description: template.description, is_active: true })
      .returning(['id']);
    ids.set(key, row.id);
    return row.id;
  };
}
