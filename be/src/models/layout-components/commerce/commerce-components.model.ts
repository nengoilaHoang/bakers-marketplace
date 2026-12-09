import { z } from 'zod';
import {
	CreateHeroBannerCommerceComponent,
	HeroBannerCommerceComponent,
	UpdateHeroBannerCommerceComponent,
} from './hero-banner-commerce-components.model.js';
import {
	CreateProductCardRepeaterComponentSchema,
	ProductCardRepeaterComponentSchema,
	UpdateProductCardRepeaterComponentSchema,
} from './product-card-commerce-components.model.js';
import {
	CreateProductDetailsCommerceComponentSchema,
	ProductDetailsCommerceComponentSchema,
	UpdateProductDetailsCommerceComponentSchema,
} from './product-details-commerce-components.model.js';

export const CommerceComponentSchema = z.discriminatedUnion('componentType', [
  ProductCardRepeaterComponentSchema,
  ProductDetailsCommerceComponentSchema,
  HeroBannerCommerceComponent,
]);

export const UpdateCommerceComponentSchema = z.discriminatedUnion(
  'componentType',
  [
    UpdateProductCardRepeaterComponentSchema,
    UpdateProductDetailsCommerceComponentSchema,
    UpdateHeroBannerCommerceComponent,
  ],
);
export type UpdateCommerceComponent = z.infer<
  typeof UpdateCommerceComponentSchema
>;

export const CreateCommerceComponentSchema = z.discriminatedUnion(
  'componentType',
  [
    CreateProductCardRepeaterComponentSchema,
    CreateProductDetailsCommerceComponentSchema,
    CreateHeroBannerCommerceComponent,
  ],
);
export type CreateCommerceComponent = z.infer<
  typeof CreateCommerceComponentSchema
>;
