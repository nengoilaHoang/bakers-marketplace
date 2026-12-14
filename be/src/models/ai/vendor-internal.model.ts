import { z } from 'zod';

export const VendorIdParamsSchema = z.object({ vendorId: z.uuidv4() });

export const VendorProductParamsSchema = z.object({
  vendorId: z.uuidv4(),
  productId: z.uuidv4(),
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

export type InternalProductUpdateBody = z.infer<
  typeof InternalProductUpdateBodySchema
>;
export type InternalStockUpdateBody = z.infer<
  typeof InternalStockUpdateBodySchema
>;
