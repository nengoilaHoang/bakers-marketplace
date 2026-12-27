import type { Knex } from 'knex';

import db from '#/db/index.js';
import type { Image } from '#/models/files/images.model.js';
import { CollectionRow } from '#/models/products/collections.model.js';
import type {
	Product,
	ProductBrandSummary,
	ProductCollectionSummary,
	ProductCursor,
	ProductFilters,
	ProductNoteRow,
	ProductRow,
	ProductSort,
	ProductStock,
	ProductStockRow,
	ProductTagRow,
	PublicProductRow,
	StockAlertRow,
} from '#/models/products/products.model.js';
import { BrandRow } from '#/models/storefronts/brands.model.js';
import preOrdersDao from '../pre-orders/pre-orders.dao.js';

type ProductImageJoinRow = Image & { productId: string };
type StockRow = { id: string; stock: number; createdAt: Date };

/** Current stock of a product, read inside a transaction that locks it. */
export type LockedStock = {
  stock: number;
  vendorId: string | null;
  alerts: StockAlertRow[];
};
type CollectionJoinRow = ProductCollectionSummary & { productId: string };
export interface PaginatedProducts {
  items: Product[];
  nextCursor: ProductCursor | null;
  hasNextPage: boolean;
}

const PRODUCT_PUBLIC_COLUMNS: string[] = [
  'products.id',
  'products.brandId',
  'products.vendorId',
  'products.title',
  'products.description',
  'products.slug',
  'products.unitPrice',
  'products.unitCost',
  'products.currency',
  'products.unit',
  'products.expirationDate',
  'products.createdAt',
];

class ProductDAO {
  private readonly tableName = 'products';
  private readonly db = db;

  public async getAll(
    filters?: ProductFilters,
    sort?: ProductSort,
    pagination?: { cursor?: ProductCursor; page?: number; limit?: number },
  ): Promise<PaginatedProducts> {
    const limit = Math.min(Math.max(pagination?.limit ?? 20, 1), 100);
    const cursor = pagination?.cursor;
    const page = Math.max(pagination?.page ?? 1, 1);

    // Use limit + 1 to know whether next page does exist
    const applyFilters = (qr: Knex.QueryBuilder) => {
      if (filters?.brand) {
        qr.whereExists(function () {
          this.select(1)
            .from<BrandRow>('brands')
            .whereRaw('?? = ??', ['brands.id', 'products.brandId'])
            .where('domain', filters.brand);
        });
      }

      if (filters?.collection) {
        qr.whereExists(function () {
          this.select(1)
            .from<CollectionRow>('collections')
            .join(
              'product_collections',
              'collections.id',
              'product_collections.collection_id',
            )
            .whereRaw('?? = ??', [
              'product_collections.product_id',
              'products.id',
            ])
            // Slugs are unique per vendor: match the product's own vendor's collection
            .whereRaw('?? = ??', [
              'collections.vendor_id',
              'products.vendor_id',
            ])
            .where('collections.slug', filters.collection);
        });
      }

      if (filters?.tags?.length) {
        qr.whereExists(function () {
          this.select(1)
            .from<ProductTagRow>('product_tags')
            .whereRaw('?? = ??', ['product_tags.productId', 'products.id'])
            .whereIn('product_tags.name', filters.tags!);
        });
      }

      if (filters?.maxPrice !== undefined) {
        qr.where('unitPrice', '<=', filters.maxPrice);
      }

      if (filters?.minPrice !== undefined) {
        qr.where('unitPrice', '>=', filters.minPrice);
      }

      if (filters?.inStockOnly) {
        qr.whereExists(function () {
          this.select(1)
            .from<ProductStockRow>('product_stocks')
            .whereRaw('?? = ??', ['product_stocks.id', 'products.id'])
            .andWhereRaw('product_stocks.stock > 0');
        });
      }
    };

    const applySort = (qr: Knex.QueryBuilder) => {
      switch (sort) {
        case 'price_asc':
          qr.orderBy([
            { column: 'unitPrice', order: 'asc' },
            { column: 'id', order: 'asc' },
          ]);
          break;
        case 'price_desc':
          qr.orderBy([
            { column: 'unitPrice', order: 'desc' },
            { column: 'id', order: 'desc' },
          ]);
          break;
        case 'newest':
        case 'popular':
        default:
          qr.orderBy([
            { column: 'createdAt', order: 'desc' },
            { column: 'id', order: 'desc' },
          ]);
          break;
      }
    };

    let rows: PublicProductRow[];

    if (cursor) {
      rows = await this.db
        .instance<ProductRow>(this.tableName)
        .select(PRODUCT_PUBLIC_COLUMNS)
        .modify(applyFilters)
        .andWhereRaw(
          '(products.created_at, products.id) < (?::timestamptz, ?::uuid)',
          [cursor.createdAt, cursor.id],
        )
        .modify(applySort)
        .limit(limit + 1);
    } else if (page > 1) {
      const pageIdSubquery = this.db
        .instance<ProductRow>(this.tableName)
        .select('id')
        .modify(applyFilters)
        .modify(applySort)
        .offset((page - 1) * limit)
        .limit(limit + 1);

      rows = await this.db
        .instance<ProductRow>(this.tableName)
        .select(PRODUCT_PUBLIC_COLUMNS)
        .innerJoin(pageIdSubquery.as('page_ids'), 'page_ids.id', 'products.id')
        .modify(applySort);
    } else {
      rows = await this.db
        .instance<ProductRow>(this.tableName)
        .select(PRODUCT_PUBLIC_COLUMNS)
        .modify(applyFilters)
        .modify(applySort)
        .limit(limit + 1);
    }

    const hasNextPage = rows.length > limit;
    const pageRows = hasNextPage ? rows.slice(0, limit) : rows;
    const lastRow = pageRows.at(-1);

    const nextCursor: ProductCursor | null =
      hasNextPage && lastRow
        ? {
            id: lastRow.id,
            createdAt:
              lastRow.createdAt instanceof Date
                ? lastRow.createdAt
                : new Date(lastRow.createdAt),
          }
        : null;

    const items = await this.attachRelations(pageRows);
    return { items, nextCursor, hasNextPage };
  }

  public async search(keyword: string): Promise<Product[]> {
    const rows = await this.db
      .instance<ProductRow>(this.tableName)
      .select<PublicProductRow[]>(PRODUCT_PUBLIC_COLUMNS)
      .whereILike('title', `%${keyword}%`)
      .orderBy('createdAt', 'desc');

    return this.attachRelations(rows);
  }

  public async getByBrandId(brandId: string): Promise<Product[]> {
    const rows = await this.db
      .instance<ProductRow>(this.tableName)
      .select<PublicProductRow[]>(PRODUCT_PUBLIC_COLUMNS)
      .where('brandId', brandId)
      .orderBy('createdAt', 'desc');

    return this.attachRelations(rows);
  }

  public async getByVendorId(vendorId: string): Promise<Product[]> {
    const rows = await this.db
      .instance<ProductRow>(this.tableName)
      .select<PublicProductRow[]>(PRODUCT_PUBLIC_COLUMNS)
      .where('vendorId', vendorId)
      .orderBy('createdAt', 'desc');

    return this.attachRelations(rows);
  }

  /** undefined when the product does not exist, null when it has no vendor. */
  public async getVendorId(
    productId: string,
  ): Promise<string | null | undefined> {
    const row = await this.db
      .instance<ProductRow>(this.tableName)
      .select('vendorId')
      .where('id', productId)
      .first();

    return row ? row.vendorId : undefined;
  }

  public async getByCollectionId(collectionId: string): Promise<Product[]> {
    const rows = await this.db
      .instance<ProductRow>(this.tableName)
      .select(PRODUCT_PUBLIC_COLUMNS)
      .join(
        'product_collections',
        'products.id',
        'product_collections.product_id',
      )
      .where('product_collections.collection_id', collectionId)
      .orderBy('products.created_at', 'desc');

    return this.attachRelations(rows);
  }

  public async getById(
    id: string,
    attachRelations: boolean = true,
  ): Promise<Product | PublicProductRow | null> {
    const row = await this.db
      .instance<ProductRow>(this.tableName)
      .select<PublicProductRow>(PRODUCT_PUBLIC_COLUMNS)
      .where('id', id)
      .first();

    if (!row) {
      return null;
    }

    const [product] = attachRelations
      ? await this.attachRelations([row])
      : [row];

    return product;
  }

  public async getByIds(
    ids: string[],
    attachRelations: boolean = true,
  ): Promise<PublicProductRow[] | Product[]> {
    const rows = await this.db
      .instance<ProductRow>(this.tableName)
      .select<PublicProductRow[]>(PRODUCT_PUBLIC_COLUMNS)
      .whereIn('id', ids);

    return attachRelations ? await this.attachRelations(rows) : rows;
  }

  public async getBySlug(slug: string): Promise<Product | null> {
    const row = await this.db
      .instance<ProductRow>(this.tableName)
      .select<PublicProductRow>(PRODUCT_PUBLIC_COLUMNS)
      .where('slug', slug)
      .first();

    if (!row) {
      return null;
    }

    const [product] = await this.attachRelations([row]);

    return product;
  }

  /** Creates the product with its stock row (initialStock, default 0). */
  public async create(
    product: Partial<ProductRow>,
    trx?: Knex.Transaction,
    initialStock = 0,
  ): Promise<Product> {
    const data = this.removeUndefined(product);

    const run = async (t: Knex.Transaction) => {
      const [created] = await t<ProductRow>(this.tableName)
        .insert(data)
        .returning('id');

      await t('product_stocks').insert({
        id: created.id,
        stock: initialStock,
      });

      return created.id;
    };

    if (trx) {
      // Inside the caller's transaction the row is not committed yet, so a
      // getById on the shared connection would miss it: hand back the id and
      // let the caller fetch the full product after commit.
      const createdId = await run(trx);
      return { id: createdId } as Product;
    }

    const createdId = await this.db.instance.transaction(run);
    const product_ = await this.getById(createdId);

    return product_ as Product;
  }

  public async update(
    id: string,
    product: Partial<ProductRow>,
    trx?: Knex.Transaction,
  ): Promise<PublicProductRow | Product | null> {
    const knex = trx ?? this.db.instance;
    const data = this.removeUndefined(product);
    delete data.id;
    delete data.createdAt;

    if (Object.keys(data).length > 0) {
      const updated = await knex<ProductRow>(this.tableName)
        .where('id', id)
        .update(data);

      if (!updated) {
        return null;
      }
    }

    return this.getById(id);
  }

  public async delete(id: string): Promise<PublicProductRow | Product | null> {
    const product = await this.getById(id);

    if (!product) {
      return null;
    }

    await this.db.instance(this.tableName).where('id', id).del();

    return product;
  }

  /** Count unfinished orders and pre-orders that still depend on this product. */
  public async countActiveOrders(productId: string): Promise<number> {
    const row = await this.db
      .instance('order_items as oi')
      .join('orders as o', 'o.id', 'oi.orderId')
      .where('oi.productId', productId)
      .whereIn('oi.status', ['PENDING', 'APPROVED'])
      .whereIn('o.currentStatus', ['PENDING', 'APPROVED'])
      .countDistinct({ total: 'o.id' })
      .first();

    const preOrderRow = await this.db
      .instance('pre_order_items as i')
      .join('pre_order_requests as r', 'r.id', 'i.preOrderRequestId')
      .where('i.productId', productId)
      .whereIn('i.status', ['PENDING', 'APPROVED'])
      .whereIn('r.currentStatus', ['PENDING', 'APPROVED', 'ACTIVE'])
      .countDistinct({ total: 'r.id' })
      .first();

    return Number(row?.total ?? 0) + Number(preOrderRow?.total ?? 0);
  }

  public async countActiveOrdersByProductIds(
    productIds: string[],
  ): Promise<Map<string, number>> {
    const counts = new Map<string, number>();
    if (productIds.length === 0) return counts;

    const orderRows = (await this.db
      .instance('order_items as oi')
      .join('orders as o', 'o.id', 'oi.orderId')
      .whereIn('oi.productId', productIds)
      .whereIn('oi.status', ['PENDING', 'APPROVED'])
      .whereIn('o.currentStatus', ['PENDING', 'APPROVED'])
      .groupBy('oi.productId')
      .select('oi.productId')
      .countDistinct({ total: 'o.id' })) as Array<{
      productId: string;
      total: string | number;
    }>;

    for (const r of orderRows) {
      counts.set(r.productId, (counts.get(r.productId) ?? 0) + Number(r.total));
    }

    const preOrderRows = (await this.db
      .instance('pre_order_items as i')
      .join('pre_order_requests as r', 'r.id', 'i.preOrderRequestId')
      .whereIn('i.productId', productIds)
      .whereIn('i.status', ['PENDING', 'APPROVED'])
      .whereIn('r.currentStatus', ['PENDING', 'APPROVED', 'ACTIVE'])
      .groupBy('i.productId')
      .select('i.productId')
      .countDistinct({ total: 'r.id' })) as Array<{
      productId: string;
      total: string | number;
    }>;

    for (const r of preOrderRows) {
      counts.set(r.productId, (counts.get(r.productId) ?? 0) + Number(r.total));
    }

    return counts;
  }

  public async bulkCreate(
    entries: Array<{ product: Partial<ProductRow>; initialStock?: number }>,
    trx?: Knex.Transaction,
  ): Promise<
    Array<{
      id: string;
      title: string;
      slug: string;
      unitPrice: number;
      unitCost: number;
      stockQuantity: number;
    }>
  > {
    if (entries.length === 0) return [];

    const run = async (t: Knex.Transaction) => {
      const rowsToInsert = entries.map((e) => this.removeUndefined(e.product));
      const inserted = await t<ProductRow>(this.tableName)
        .insert(rowsToInsert)
        .returning('*');

      const stockRows = inserted.map((row, idx) => ({
        id: row.id,
        stock: entries[idx].initialStock ?? 0,
      }));
      await t('product_stocks').insert(stockRows);

      return inserted.map((row, idx) => ({
        id: row.id,
        title: row.title,
        slug: row.slug,
        unitPrice: row.unitPrice,
        unitCost: row.unitCost,
        stockQuantity: stockRows[idx].stock,
      }));
    };

    return trx ? run(trx) : this.db.instance.transaction(run);
  }

  public async bulkUpdate(
    updates: Array<{
      id: string;
      productPatch?: Partial<ProductRow>;
      nextStock?: number;
    }>,
    trx?: Knex.Transaction,
  ): Promise<void> {
    if (updates.length === 0) return;

    const run = async (t: Knex.Transaction) => {
      await Promise.all(
        updates.map(async (item) => {
          if (item.productPatch) {
            const data = this.removeUndefined(item.productPatch);
            delete data.id;
            delete data.createdAt;
            if (Object.keys(data).length > 0) {
              await t<ProductRow>(this.tableName)
                .where('id', item.id)
                .update(data);
            }
          }
          if (item.nextStock !== undefined) {
            await t('product_stocks')
              .where('id', item.id)
              .update({ stock: item.nextStock });
          }
        }),
      );
    };

    if (trx) {
      await run(trx);
    } else {
      await this.db.instance.transaction(run);
    }
  }

  public async bulkDelete(
    ids: string[],
    vendorId?: string,
    trx?: Knex.Transaction,
  ): Promise<number> {
    if (ids.length === 0) return 0;

    const query = (trx ?? this.db.instance)(this.tableName).whereIn('id', ids);
    if (vendorId !== undefined) {
      query.where('vendorId', vendorId);
    }
    return query.del();
  }

  public async existsById(id: string): Promise<boolean> {
    const row = await this.db
      .instance(this.tableName)
      .select('id')
      .where('id', id)
      .first();

    return Boolean(row);
  }

  // ---------- media ----------

  public async getImageIds(productId: string): Promise<string[]> {
    const rows = await this.db
      .instance('product_images')
      .select('imageId')
      .where('productId', productId);
    return rows.map((row) => row.imageId as string);
  }

  public async addImage(
    productId: string,
    imageId: string,
    sortOrder?: number,
  ): Promise<void> {
    const order = sortOrder ?? (await this.nextImageOrder(productId));

    await this.db.instance('product_images').insert({
      productId,
      imageId,
      sortOrder: order,
    });
  }

  public async removeImage(
    productId: string,
    imageId: string,
  ): Promise<boolean> {
    const deleted = await this.db
      .instance('product_images')
      .where({ productId, imageId })
      .del();

    return deleted > 0;
  }

  public async ensureImagesExist(
    imageIds: string[],
    trx: Knex.Transaction,
  ): Promise<void> {
    if (imageIds.length === 0) return;

    await trx('images')
      .insert(imageIds.map((id) => ({ id })))
      .onConflict('id')
      .ignore();
  }

  public async addImages(
    productId: string,
    imageIds: string[],
    trx?: Knex.Transaction,
  ): Promise<void> {
    if (imageIds.length === 0) return;
    const knex = trx ?? this.db.instance;
    const startOrder = await this.nextImageOrder(productId, trx);

    await knex('product_images').insert(
      imageIds.map((imageId, index) => ({
        productId,
        imageId,
        sortOrder: startOrder + index,
      })),
    );
  }

  public async reorderImages(
    productId: string,
    imageIds: string[],
    trx?: Knex.Transaction,
  ): Promise<void> {
    const run = async (t: Knex.Transaction) => {
      await t('product_images').where('productId', productId).del();

      if (imageIds.length === 0) {
        return;
      }

      await t('product_images').insert(
        imageIds.map((imageId, index) => ({
          productId,
          imageId,
          sortOrder: index + 1,
        })),
      );
    };

    if (trx) {
      await run(trx);
    } else {
      await this.db.instance.transaction(run);
    }
  }

  private async nextImageOrder(
    productId: string,
    trx?: Knex.Transaction,
  ): Promise<number> {
    const knex = trx ?? this.db.instance;
    const row = await knex('product_images')
      .max('sortOrder as maxOrder')
      .where('productId', productId)
      .first<{ maxOrder: number | null }>();

    return (row?.maxOrder ?? 0) + 1;
  }

  // ---------- notes ----------

  public async addNote(
    productId: string,
    content: string,
  ): Promise<ProductNoteRow> {
    const [note] = await this.db
      .instance<ProductNoteRow>('product_notes')
      .insert({ productId, content })
      .returning('*');

    return note;
  }

  public async updateNote(
    noteId: string,
    content: string,
  ): Promise<ProductNoteRow | null> {
    const [note] = await this.db
      .instance<ProductNoteRow>('product_notes')
      .where('id', noteId)
      .update({ content })
      .returning('*');

    return note ?? null;
  }

  public async removeNote(noteId: string): Promise<boolean> {
    const deleted = await this.db
      .instance('product_notes')
      .where('id', noteId)
      .del();

    return deleted > 0;
  }

  // ---------- tags ----------

  public async addTag(productId: string, name: string): Promise<ProductTagRow> {
    const [tag] = await this.db
      .instance<ProductTagRow>('product_tags')
      .insert({ productId, name })
      .returning('*');

    return tag;
  }

  public async updateTag(
    tagId: string,
    name: string,
  ): Promise<ProductTagRow | null> {
    const [tag] = await this.db
      .instance<ProductTagRow>('product_tags')
      .where('id', tagId)
      .update({ name })
      .returning('*');

    return tag ?? null;
  }

  public async removeTag(productId: string, name: string): Promise<boolean> {
    const deleted = await this.db
      .instance('product_tags')
      .where({ productId, name })
      .del();

    return deleted > 0;
  }

  // ---------- stock ----------

  public async getStock(productId: string): Promise<ProductStock | null> {
    const stocks = await this.loadStocks([productId]);

    return stocks.get(productId) ?? null;
  }

  /** Locks the product's stock row until the transaction ends. */
  public async lockStock(
    productId: string,
    trx: Knex.Transaction,
  ): Promise<LockedStock | null> {
    const row: { stock: number; vendorId: string | null } | undefined =
      await trx('product_stocks as s')
        .join('products as p', 'p.id', 's.id')
        .select('s.stock', 'p.vendorId')
        .where('s.id', productId)
        .forUpdate('s')
        .first();

    if (!row) {
      return null;
    }

    const alerts = await trx<StockAlertRow>('stock_alerts')
      .select('*')
      .where('productStockId', productId);

    return { ...row, alerts };
  }

  public async updateStock(
    productId: string,
    stock: number,
    trx?: Knex.Transaction,
  ): Promise<boolean> {
    const updated = await (trx ?? this.db.instance)('product_stocks')
      .where('id', productId)
      .update({ stock });

    return updated > 0;
  }

  public async getStockHistory(
    productId: string,
    days = 45,
  ): Promise<
    Array<{
      id: string;
      stock: number;
      reservedStock: number;
      availableStock: number;
      delta: number;
      recordedAt: Date;
    }>
  > {
    const rows = await this.db
      .instance('product_stock_histories')
      .select(
        'id',
        'stock',
        'reservedStock',
        'availableStock',
        'delta',
        'recordedAt',
      )
      .where('productId', productId)
      .andWhereRaw("recorded_date >= CURRENT_DATE - (? * INTERVAL '1 day')", [
        days - 1,
      ])
      .orderBy('recordedDate', 'asc');

    return rows;
  }

  public async setAlert(
    productId: string,
    alertType: StockAlertRow['alertType'],
    threshold: number,
    trx?: Knex.Transaction,
  ): Promise<StockAlertRow> {
    const [alert] = await (trx ?? this.db.instance)<StockAlertRow>(
      'stock_alerts',
    )
      .insert({
        productStockId: productId,
        alertType,
        threshold,
      })
      .onConflict(['product_stock_id', 'alert_type'])
      .merge(['threshold'])
      .returning('*');

    return alert;
  }

  public async removeAlert(
    productId: string,
    alertType: StockAlertRow['alertType'],
  ): Promise<boolean> {
    const deleted = await this.db
      .instance('stock_alerts')
      .where({ productStockId: productId, alertType })
      .del();

    return deleted > 0;
  }

  // ---------- collections ----------

  public async assignToCollection(
    productId: string,
    collectionId: string,
  ): Promise<void> {
    await this.db
      .instance('product_collections')
      .insert({ productId, collectionId })
      .onConflict(['product_id', 'collection_id'])
      .ignore();
  }

  public async removeFromCollection(
    productId: string,
    collectionId: string,
  ): Promise<boolean> {
    const deleted = await this.db
      .instance('product_collections')
      .where({ productId, collectionId })
      .del();

    return deleted > 0;
  }

  public async isSlugTaken(slug: string, exceptId?: string): Promise<boolean> {
    const query = this.db
      .instance(this.tableName)
      .select('id')
      .where('slug', slug);

    if (exceptId) {
      query.whereNot('id', exceptId);
    }

    return Boolean(await query.first());
  }

  private async attachRelations(rows: PublicProductRow[]): Promise<Product[]> {
    if (rows.length === 0) {
      return [];
    }

    const ids = rows.map((row) => row.id);
    const brandIds = [...new Set(rows.map((row) => row.brandId))];

    const [brands, media, notes, tags, stocks, collections] = await Promise.all(
      [
        this.loadBrands(brandIds),
        this.loadMedia(ids),
        this.loadNotes(ids),
        this.loadTags(ids),
        this.loadStocks(ids),
        this.loadCollections(ids),
      ],
    );

    return rows.map((row) => ({
      ...row,
      // The brand (shop) selling the product, shown to buyers
      brand: brands.get(row.brandId) ?? null,
      media: media.get(row.id) ?? [],
      notes: notes.get(row.id) ?? [],
      tags: tags.get(row.id) ?? [],
      stock: stocks.get(row.id) ?? null,
      collections: collections.get(row.id) ?? [],
    }));
  }

  private async loadBrands(
    brandIds: string[],
  ): Promise<Map<string, ProductBrandSummary>> {
    if (brandIds.length === 0) {
      return new Map();
    }

    const rows: ProductBrandSummary[] = await this.db
      .instance<ProductBrandSummary>('brands')
      .select('brands.id', 'brands.name')
      // Only link to a storefront that buyers can actually open (one with an active release).
      .select(
        this.db.instance.raw(
          'CASE WHEN EXISTS (SELECT 1 FROM storefronts s JOIN storefront_releases r ON r.storefront_id = s.id AND r.is_active WHERE s.brand_id = brands.id) THEN brands.domain END AS storefront_domain',
        ),
      )
      .whereIn('brands.id', brandIds);

    return new Map(rows.map((brand) => [brand.id, brand]));
  }

  private async loadCollections(
    productIds: string[],
  ): Promise<Map<string, ProductCollectionSummary[]>> {
    const rows = await this.db
      .instance<CollectionJoinRow>('collections')
      .select(
        'collections.id',
        'collections.name',
        'collections.slug',
        'collections.is_active as isActive',
        'product_collections.product_id as productId',
      )
      .join(
        'product_collections',
        'collections.id',
        'product_collections.collection_id',
      )
      .whereIn('product_collections.product_id', productIds)
      .orderBy('collections.name', 'asc');

    return this.groupBy(rows, 'productId');
  }

  private async loadMedia(productIds: string[]): Promise<Map<string, Image[]>> {
    const rows = await this.db
      .instance<ProductImageJoinRow>('images')
      .select(
        'files.*',
        'images.width',
        'images.height',
        'product_images.product_id',
      )
      .join('product_images', 'images.id', 'product_images.image_id')
      .join('files', 'images.id', 'files.id')
      .whereIn('product_images.product_id', productIds)
      .orderBy('product_images.sort_order', 'asc');

    // Rows come back camelCased, so the column is productId here
    return this.groupBy(rows, 'productId');
  }

  private async loadNotes(
    productIds: string[],
  ): Promise<Map<string, ProductNoteRow[]>> {
    const rows = await this.db
      .instance<ProductNoteRow>('product_notes')
      .select('*')
      .whereIn('productId', productIds)
      .orderBy('createdAt', 'asc');

    return this.groupBy(rows, 'productId');
  }

  private async loadTags(
    productIds: string[],
  ): Promise<Map<string, ProductTagRow[]>> {
    const rows = await this.db
      .instance<ProductTagRow>('product_tags')
      .select('*')
      .whereIn('productId', productIds)
      .orderBy('name', 'asc');

    return this.groupBy(rows, 'productId');
  }

  public async loadStocks(
    productIds: string[],
  ): Promise<Map<string, ProductStock>> {
    const [stocks, alerts, reservedStocks] = await Promise.all([
      this.db
        .instance<StockRow>('product_stocks')
        .select('*')
        .whereIn('id', productIds),

      this.db
        .instance<StockAlertRow>('stock_alerts')
        .select('*')
        .whereIn('productStockId', productIds),

      preOrdersDao.getReservedPreOrderStock(productIds),
    ]);

    const alertsByStock = this.groupBy(alerts, 'productStockId');
    const reservedMap = reservedStocks.reduce<
      Record<string, { stock: number; count: number }>
    >((acc, cur) => {
      acc[cur.productId] = {
        stock: cur.reservedStock,
        count: cur.reservedOrderCount,
      };
      return acc;
    }, {});

    return new Map(
      stocks.map((stock) => [
        stock.id,
        {
          ...stock,
          alerts: alertsByStock.get(stock.id) ?? [],
          reservedPreOrderStock: reservedMap[stock.id]?.stock ?? 0,
          reservedPreOrderCount: reservedMap[stock.id]?.count ?? 0,
        },
      ]),
    );
  }

  private groupBy<T, K extends keyof T>(rows: T[], key: K): Map<string, T[]> {
    const grouped = new Map<string, T[]>();

    for (const row of rows) {
      const groupKey = String(row[key]);
      const bucket = grouped.get(groupKey);

      if (bucket) {
        bucket.push(row);
      } else {
        grouped.set(groupKey, [row]);
      }
    }

    return grouped;
  }

  private removeUndefined(
    product: Partial<ProductRow>,
  ): Record<string, unknown> {
    return Object.fromEntries(
      Object.entries(product)
        .filter(([, value]) => value !== undefined)
        .map(([key, value]) => [
          key,
          key === 'embedding' && Array.isArray(value)
            ? this.db.instance.raw('?::vector', [JSON.stringify(value)])
            : value,
        ]),
    );
  }
}

export default new ProductDAO();
