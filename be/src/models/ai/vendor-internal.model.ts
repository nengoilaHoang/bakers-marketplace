import { PreOrderStatusSchema } from '#/models/pre-orders/pre-orders.model.js';
import { StatisticsRangeSchema } from '#/models/statistics/statistics.model.js';
import { z } from 'zod';

export const VendorIdParamsSchema = z.object({ vendorId: z.uuidv4() });

export const VendorProductParamsSchema = z.object({
  vendorId: z.uuidv4(),
  productId: z.uuidv4(),
});

export const InternalProductsQuerySchema = z.object({
  q: z.string().trim().optional(),
  stockFilter: z.enum(['all', 'out_of_stock', 'low']).default('all'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  sortBy: z
    .enum(['created_at', 'price', 'cost', 'stock', 'title'])
    .default('created_at'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

export const InternalOrdersQuerySchema = StatisticsRangeSchema.extend({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  sortBy: z
    .enum([
      'recent',
      'oldest',
      'total_desc',
      'total_asc',
      'items_desc',
      'items_asc',
    ])
    .default('recent'),
});

export type InternalOrdersQuery = z.infer<typeof InternalOrdersQuerySchema>;

export const InternalPreOrdersQuerySchema = z.object({
  status: PreOrderStatusSchema.optional(),
  awaiting: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  sortBy: z
    .enum([
      'recent',
      'oldest',
      'total_desc',
      'total_asc',
      'items_desc',
      'items_asc',
      'cycles_desc',
      'cycles_asc',
    ])
    .default('recent'),
});

export type InternalPreOrdersQuery = z.infer<
  typeof InternalPreOrdersQuerySchema
>;

export const InternalProductCreateBodySchema = z.object({
  title: z.string().trim().min(1).max(255),
  description: z.string().nullable().optional(),
  slug: z.string().trim().min(1).max(255).optional(),
  unitPrice: z.coerce.number().nonnegative(),
  unitCost: z.coerce.number().nonnegative(),
  unit: z.string().trim().min(1).max(255),
  expirationDate: z.coerce.date().nullable().optional(),
  initialStock: z.coerce.number().int().nonnegative().optional(),
});

export const InternalBulkProductCreateBodySchema = z.object({
  items: z.array(InternalProductCreateBodySchema).min(1).max(200),
});

export const InternalProductUpdateBodySchema = z
  .object({
    title: z.string().trim().min(1).max(255).optional(),
    description: z.string().nullable().optional(),
    slug: z.string().trim().min(1).max(255).optional(),
    unitPrice: z.coerce.number().nonnegative().optional(),
    unitCost: z.coerce.number().nonnegative().optional(),
    unit: z.string().trim().min(1).max(255).optional(),
    expirationDate: z.coerce.date().nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided.',
  });

export const InternalStockUpdateBodySchema = z
  .object({
    stock: z.coerce.number().int().nonnegative().optional(),
    delta: z.coerce.number().int().optional(),
  })
  .refine((data) => (data.stock !== undefined) !== (data.delta !== undefined), {
    message: 'Provide exactly one of stock or delta.',
  });

export const BulkAdjustmentSchema = z.object({
  mode: z.enum(['percent', 'fixed']),
  value: z.coerce.number().finite(),
});

export const BulkProductItemUpdateSchema = z
  .object({
    productId: z.uuidv4(),
    title: z.string().trim().min(1).max(255).optional(),
    description: z.string().nullable().optional(),
    slug: z.string().trim().min(1).max(255).optional(),
    unitPrice: z.coerce.number().nonnegative().optional(),
    unitCost: z.coerce.number().nonnegative().optional(),
    unit: z.string().trim().min(1).max(255).optional(),
    expirationDate: z.coerce.date().nullable().optional(),
    setStock: z.coerce.number().int().nonnegative().optional(),
    stockDelta: z.coerce.number().int().optional(),
  })
  .refine((d) => !(d.setStock !== undefined && d.stockDelta !== undefined), {
    message: 'Provide at most one of setStock or stockDelta.',
  });

export const InternalBulkProductUpdateBodySchema = z
  .object({
    items: z.array(BulkProductItemUpdateSchema).min(1).max(200).optional(),
    query: z.string().trim().optional(),
    productIds: z.array(z.uuidv4()).min(1).max(200).optional(),
    priceAdjustment: BulkAdjustmentSchema.optional(),
    costAdjustment: BulkAdjustmentSchema.optional(),
    setUnitPrice: z.coerce.number().nonnegative().optional(),
    setUnitCost: z.coerce.number().nonnegative().optional(),
    setStock: z.coerce.number().int().nonnegative().optional(),
    stockDelta: z.coerce.number().int().optional(),
  })
  .refine(
    (d) =>
      d.items !== undefined ||
      d.priceAdjustment !== undefined ||
      d.costAdjustment !== undefined ||
      d.setUnitPrice !== undefined ||
      d.setUnitCost !== undefined ||
      d.setStock !== undefined ||
      d.stockDelta !== undefined,
    { message: 'Provide items or at least one price, cost, or stock change.' },
  )
  .refine((d) => !(d.setStock !== undefined && d.stockDelta !== undefined), {
    message: 'Provide at most one of setStock or stockDelta.',
  });

export const InternalBulkProductDeleteBodySchema = z
  .object({
    productIds: z.array(z.uuidv4()).min(1).max(200).optional(),
    query: z.string().trim().min(1).optional(),
  })
  .refine((d) => d.productIds !== undefined || d.query !== undefined, {
    message: 'Provide productIds or query to select products to delete.',
  });

export type InternalProductsQuery = z.infer<typeof InternalProductsQuerySchema>;
export type InternalProductCreateBody = z.infer<
  typeof InternalProductCreateBodySchema
>;
export type InternalProductUpdateBody = z.infer<
  typeof InternalProductUpdateBodySchema
>;
export type InternalStockUpdateBody = z.infer<
  typeof InternalStockUpdateBodySchema
>;
export type InternalBulkProductUpdateBody = z.infer<
  typeof InternalBulkProductUpdateBodySchema
>;
export type InternalBulkProductDeleteBody = z.infer<
  typeof InternalBulkProductDeleteBodySchema
>;
