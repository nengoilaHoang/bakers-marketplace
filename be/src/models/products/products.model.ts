import { z } from 'zod';

import { ImageSchema } from '../files/images.model.js';

export const StockAlertEnum = z.enum(['MAXIMUM', 'REORDER', 'MINIMUM']);

export const ProductTableSchema = z.object({
  id: z.uuidv4(),
  brandId: z.uuidv4(),
  vendorId: z.uuidv4().nullable(),
  title: z.string().max(255),
  description: z.string().nullable(),
  slug: z.string().max(255),
  unitPrice: z.coerce.number().nonnegative(),
  unitCost: z.coerce.number().nonnegative(),
  currency: z.string().length(3).default('VND'),
  unit: z.string().max(255),
  expirationDate: z.coerce.date().nullable(),
  embedding: z.array(z.number()).length(768).nullable(),
  createdAt: z.date().default(() => new Date()),
});

export const ProductImageTableSchema = z.object({
  productId: z.uuidv4(),
  imageId: z.uuidv4(),
  sortOrder: z.number().int().positive(),
});

export const ProductNoteTableSchema = z.object({
  id: z.uuidv4(),
  productId: z.uuidv4(),
  content: z.string(),
  createdAt: z.date().default(() => new Date()),
});

export const ProductTagTableSchema = z.object({
  id: z.uuidv4(),
  productId: z.uuidv4(),
  name: z.string().max(100),
  createdAt: z.date().default(() => new Date()),
});

export const ProductStockTableSchema = z.object({
  id: z.uuidv4(),
  stock: z.number().int().nonnegative().default(0),
  createdAt: z.date().default(() => new Date()),
});

export const StockAlertTableSchema = z.object({
  id: z.uuidv4(),
  productStockId: z.uuidv4(),
  alertType: StockAlertEnum,
  threshold: z.number().int().nonnegative(),
  createdAt: z.date().default(() => new Date()),
});

export const ProductStockSchema = ProductStockTableSchema.extend({
  alerts: z.array(StockAlertTableSchema).max(3).default([]),
  reservedPreOrderStock: z.number().optional(),
  reservedPreOrderCount: z.number().optional(),
});

export const ProductCollectionSummarySchema = z.object({
  id: z.uuidv4(),
  name: z.string().max(255),
  slug: z.string().max(255),
  isActive: z.boolean(),
});

/** The brand (shop) selling the product, shown to buyers. */
export const ProductBrandSummarySchema = z.object({
  id: z.uuidv4(),
  name: z.string().max(100),
  /** Domain of the shop's public storefront (/store/<domain>); null when it has no active storefront. */
  storefrontDomain: z.string().max(253).nullable().default(null),
});

export const PublicProductRowSchema = ProductTableSchema.omit({
  embedding: true,
});

export const ProductSchema = PublicProductRowSchema.extend({
  brand: ProductBrandSummarySchema.nullable().default(null),
  media: z.array(ImageSchema).default([]),
  notes: z.array(ProductNoteTableSchema).default([]),
  tags: z.array(ProductTagTableSchema).default([]),
  stock: ProductStockSchema.nullable().default(null),
  collections: z.array(ProductCollectionSummarySchema).default([]),
});

/** Dữ liệu client gửi lên khi tạo sản phẩm. */
export const ProductCreateSchema = ProductTableSchema.omit({
  id: true,
  createdAt: true,
}).extend({
  imageFiles: z.array(z.file()).optional(),
  /** Tồn kho lúc tạo (không gửi là 0); sau đó đổi ở trang tồn kho. */
  initialStock: z.coerce.number().int().nonnegative().optional(),
});

/** Khi cập nhật, mọi trường đều không bắt buộc (tồn kho đổi qua API tồn kho, không qua đây). */
export const ProductUpdateSchema = ProductCreateSchema.omit({
  initialStock: true,
})
  .partial()
  .extend({
    retainImageIds: z.array(z.uuidv4()).optional(),
  });

export type ProductCreateInput = z.infer<typeof ProductCreateSchema>;
export type ProductUpdateInput = z.infer<typeof ProductUpdateSchema>;

export type ProductRow = z.infer<typeof ProductTableSchema>;
export type PublicProductRow = z.infer<typeof PublicProductRowSchema>;
export type ProductImageRow = z.infer<typeof ProductImageTableSchema>;
export type ProductNoteRow = z.infer<typeof ProductNoteTableSchema>;
export type ProductTagRow = z.infer<typeof ProductTagTableSchema>;
export type ProductStockRow = z.infer<typeof ProductStockTableSchema>;
export type StockAlertRow = z.infer<typeof StockAlertTableSchema>;

export type Product = z.infer<typeof ProductSchema>;
export type ProductStock = z.infer<typeof ProductStockSchema>;
export type StockAlert = z.infer<typeof StockAlertTableSchema>;
export type ProductBrandSummary = z.infer<typeof ProductBrandSummarySchema>;
export type ProductCollectionSummary = z.infer<
  typeof ProductCollectionSummarySchema
>;

export const ProductSortSchema = z.enum([
  'newest',
  'price_asc',
  'price_desc',
  'popular',
]);

export const ProductFiltersSchema = z.object({
  tags: z
    .union([
      z
        .string()
        .trim()
        .min(1)
        .transform((val) => [val]),
      z.array(z.string().trim().min(1)),
    ])
    .optional(),
  minPrice: z.coerce.number().nonnegative().optional(),
  maxPrice: z.coerce.number().nonnegative().optional(),
  inStockOnly: z
    .union([
      z.boolean(),
      z.enum(['true', 'false']).transform((val) => val === 'true'),
    ])
    .optional(),
  collection: z.string().trim().min(1).optional(),
  brand: z.string().trim().min(1).optional(),
});

export type ProductSort = z.infer<typeof ProductSortSchema>;
export type ProductFilters = z.infer<typeof ProductFiltersSchema>;

export const ProductCursorSchema = z.object({
  id: z.uuidv4(),
  createdAt: z.coerce.date(),
});

export type ProductCursor = z.infer<typeof ProductCursorSchema>;
