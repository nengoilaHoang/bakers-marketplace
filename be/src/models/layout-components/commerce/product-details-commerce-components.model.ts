import { z } from 'zod';
import {
	AspectRatioValueSchema,
	MediaFitSchema,
} from '../aspect-ratio.model.js';
import {
	BaseLayoutComponentConfigSchema,
	BoxStyleConfigSchema,
	ColorSchema,
	ResponsiveProp,
	SurfaceThemeSchema,
	TextConfigSchema,
} from '../base-layout-components.model.js';
import { ButtonBaseConfigSchema } from '../leaf/button-leaf-components.model.js';
import {
	BaseCommerceComponentSchema,
	CommerceComponentTypeSchema,
	CreateBaseCommerceComponentSchema,
	UpdateBaseCommerceComponentSchema,
} from './base-commerce-components.model.js';

const ActionButtonConfigSchema = ButtonBaseConfigSchema.omit({
  url: true,
  target: true,
});

const AddToCartButtonConfigSchema = ActionButtonConfigSchema.omit({
  surfaceTheme: true,
}).extend({
  surfaceTheme: SurfaceThemeSchema.optional().default({
    backgroundColor: 'colorPrimary',
    foregroundColor: undefined,
  }),
});

const BuyNowButtonConfigSchema = ActionButtonConfigSchema.omit({
  surfaceTheme: true,
}).extend({
  surfaceTheme: SurfaceThemeSchema.optional().default({
    backgroundColor: 'colorSecondary',
    foregroundColor: undefined,
  }),
});

const ProductDetailsContentSchema = z.object({
  title: TextConfigSchema,
  brand: z.object({
    show: z.boolean().default(true),
    style: TextConfigSchema,
  }),
  price: z.object({
    format: z.object({
      showUnit: z.boolean().default(true),
      showCurrency: z.boolean().default(true),
      unitSeparator: z.enum(['/', 'per', '.']).default('/'),
    }),
    style: z
      .object({
        color: TextConfigSchema,
        unitColor: TextConfigSchema,
      })
      .optional(),
  }),
  ratings: z.object({
    show: z.boolean().default(true),
    ratingType: z.enum(['stars', 'numeral']).default('stars'),
    color: ColorSchema.default('colorAccent'),
    style: TextConfigSchema.optional(),
  }),
  stock: z.object({
    show: z.boolean().default(true),
    showExactCount: z.boolean().default(false),
  }),
  expirationDate: z.object({
    show: z.boolean().default(true),
    style: TextConfigSchema,
  }),
  description: z.object({
    show: z.boolean().default(true),
    style: TextConfigSchema,
  }),
  notes: z.object({
    show: z.boolean().default(true),
    layout: z.enum(['list', 'accordion']).default('accordion'),
    heading: z.string().default('Notes'),
    style: TextConfigSchema,
  }),
  showTags: z.boolean().default(true),
  showCollections: z.boolean().default(false),
});

export const ProductDetailsConfigSchema =
  BaseLayoutComponentConfigSchema.extend({
    ...BoxStyleConfigSchema.shape,

    layout: ResponsiveProp(z.enum(['split', 'stacked'])).default({
      desktop: 'split',
      tablet: 'split',
      mobile: 'stacked',
    }),
    mediaPosition: z.enum(['left', 'right']).default('left'),
    splitRatio: ResponsiveProp(z.enum(['40:60', '50:50', '60:40'])).default({
      desktop: '50:50',
      tablet: '50:50',
      mobile: '50:50',
    }),
    gap: ResponsiveProp(z.uint32().min(0)).default({
      desktop: 32,
      tablet: 24,
      mobile: 16,
    }),
    stickyDetails: z.boolean().default(true),

    gallery: z.object({
      aspectRatio: ResponsiveProp(AspectRatioValueSchema.default('1:1')),
      fit: MediaFitSchema,
      thumbnailPosition: ResponsiveProp(
        z.enum(['bottom', 'left', 'none']).default('bottom'),
      ),
      enableZoom: z.boolean().default(true),
      borderRadius: z.uint32().optional(),
    }),

    content: ProductDetailsContentSchema,

    actions: z.object({
      showQuantitySelector: z.boolean().default(true),
      itemNote: z.object({
        show: z.boolean().default(true),
        placeholder: z.string().optional(),
      }),
      addToCartButton: AddToCartButtonConfigSchema,
      buyNowButton: BuyNowButtonConfigSchema.optional(),
      preOrderButton: ActionButtonConfigSchema.optional(),
    }),
  });

export const ProductDetailsCommerceComponentSchema =
  BaseCommerceComponentSchema.extend({
    componentType: z
      .literal(CommerceComponentTypeSchema.enum.PRODUCT_DETAILS)
      .readonly(),
    config: ProductDetailsConfigSchema,
  });

export const CreateProductDetailsCommerceComponentSchema =
  CreateBaseCommerceComponentSchema.extend({
    componentType: z
      .literal(CommerceComponentTypeSchema.enum.PRODUCT_DETAILS)
      .readonly(),
    config: ProductDetailsConfigSchema,
  });

export const UpdateProductDetailsCommerceComponentSchema =
  UpdateBaseCommerceComponentSchema.extend({
    componentType: z
      .literal(CommerceComponentTypeSchema.enum.PRODUCT_DETAILS)
      .readonly(),
    config: ProductDetailsConfigSchema.optional(),
  });
