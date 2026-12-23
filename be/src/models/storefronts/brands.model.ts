import { z } from 'zod';
import { ImageSchema } from '../files/images.model.js';

export const BrandTableSchema = z.object({
  id: z.uuidv4().readonly(),
  name: z.string().min(3).max(100).nullable(),
  vendorId: z.uuidv4().nullable(),
  domain: z.string().max(253).nullable(),
  logo: z.uuidv4().nullable(),
  favicon: z.uuidv4().nullable(),
  createdAt: z.coerce.date().readonly(),
  updatedAt: z.coerce.date(),
});

export const BrandSchema = BrandTableSchema.omit({
  logo: true,
  favicon: true,
}).extend({
  logo: ImageSchema,
  favicon: ImageSchema,
});

export const BrandPublicViewSchema = BrandTableSchema.omit({
  logo: true,
  favicon: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  logoUrl: z.url().nullable(),
  faviconUrl: z.url().nullable(),
});

export type BrandRow = z.infer<typeof BrandTableSchema>;
export type Brand = z.infer<typeof BrandPublicViewSchema>;
export type BrandPublicView = z.infer<typeof BrandPublicViewSchema>;

export const MAX_BRAND_LOGO_BYTES = 5 * 1024 * 1024;

export const UpdateBrandSchema = z.strictObject({
  name: z.string().trim()
    .min(3, 'Tên thương hiệu cần ít nhất 3 ký tự.')
    .max(100, 'Tên thương hiệu tối đa 100 ký tự.')
    .optional(),
  domain: z.string().trim().toLowerCase()
    .pipe(z.hostname('Tên miền không hợp lệ. Ví dụ: tiem-banh.vn.'))
    .transform((domain) => domain.replace(/\.$/, ''))
    .optional(),
  logoFile: z.file().min(1).max(MAX_BRAND_LOGO_BYTES)
    .mime(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']).optional(),
}).refine((data) => data.name !== undefined || data.domain !== undefined || data.logoFile !== undefined, {
  message: 'Hãy nhập tên thương hiệu, tên miền hoặc chọn logo cần cập nhật.',
});
