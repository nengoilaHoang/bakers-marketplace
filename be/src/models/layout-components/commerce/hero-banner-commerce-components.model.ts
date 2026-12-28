import { z } from 'zod';
import {
	AspectRatioValueSchema,
	MediaFitSchema,
	MediaFocalPointSchema,
} from '../aspect-ratio.model.js';
import {
	BackgroundColorSchema,
	BasePlacementConfigSchema,
	BoxStyleConfigSchema,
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

const HeroBannerMediaTypeSchema = z.enum(['image', 'video']);
const HeroBannerContentPositionTypeSchema = z.enum([
  'top-left',
  'top-center',
  'top-right',
  'middle-left',
  'middle-center',
  'middle-right',
  'bottom-left',
  'bottom-center',
  'bottom-right',
]);

export const HeroBannerOverlaySchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('none'),
  }),

  z.object({
    type: z.literal('solid'),
    color: BackgroundColorSchema,
    opacity: z.uint32().min(0).max(100).optional(),
  }),

  z.object({
    type: z.literal('gradient'),
    color: BackgroundColorSchema,
    opacity: z.uint32().min(0).max(100).optional(),
  }),
]);

export const HeroBannerContentSizeTypeSchema = z.enum([
  'compact',
  'medium',
  'large',
  'impact',
]);

export const HeroBannerContentSchema = z.object({
  eyebrow: z
    .object({
      value: z.string(),
      ...TextConfigSchema.omit({ variant: true }).shape,
    })
    .optional(),
  title: z.object({
    value: z.string(),
    ...TextConfigSchema.omit({ variant: true }).shape,
  }),
  subtitle: z.object({
    value: z.string(),
    ...TextConfigSchema.omit({ variant: true }).shape,
  }),
  contentPosition: ResponsiveProp(
    HeroBannerContentPositionTypeSchema.default('middle-center'),
  ),
  contentSize: HeroBannerContentSizeTypeSchema.default('large'),
});

export const HeroBannerCtaSchema = ButtonBaseConfigSchema;

const HeroBannerPrimaryCtaSchema = HeroBannerCtaSchema.omit({
  surfaceTheme: true,
}).extend({
  surfaceTheme: SurfaceThemeSchema.optional().default({
    backgroundColor: 'colorPrimary',
    foregroundColor: undefined,
  }),
});

const HeroBannerSecondaryCtaSchema = HeroBannerCtaSchema.omit({
  surfaceTheme: true,
}).extend({
  surfaceTheme: SurfaceThemeSchema.optional().default({
    backgroundColor: 'colorSecondary',
    foregroundColor: undefined,
  }),
});

export const BaseHeroBannerConfigSchema = BasePlacementConfigSchema.extend({
  ...BoxStyleConfigSchema.shape,
  aspect: ResponsiveProp(AspectRatioValueSchema.default('16:9')),
  fit: MediaFitSchema,
  focalPoint: MediaFocalPointSchema.nullable().optional().default(null),
  mediaType: HeroBannerMediaTypeSchema,
  desktopMediaUrl: z.url().nullable().optional().default(null),
  mobileMediaUrl: z.url().nullable().optional().default(null),
  altText: z.string(),

  overlay: HeroBannerOverlaySchema.default({ type: 'none' }),

  ...HeroBannerContentSchema.shape,

  primaryCta: HeroBannerPrimaryCtaSchema.optional(),
  secondaryCta: HeroBannerSecondaryCtaSchema.optional(),
  ctaPosition: ResponsiveProp(
    HeroBannerContentPositionTypeSchema.default('middle-center'),
  ).optional(),
});

export const ImageHeroBannerConfigSchema = BaseHeroBannerConfigSchema.extend({
  mediaType: z.literal(HeroBannerMediaTypeSchema.enum.image),
});

export const VideoHeroBannerConfigSchema = BaseHeroBannerConfigSchema.extend({
  mediaType: z.literal(HeroBannerMediaTypeSchema.enum.video),
  posterMediaUrl: z.url().optional(), // Fallback for video
  videoAutoplay: z.boolean().default(false),
});

export const HeroBannerConfigSchema = z.discriminatedUnion('mediaType', [
  ImageHeroBannerConfigSchema,
  VideoHeroBannerConfigSchema,
]);

export const HeroBannerCommerceComponent = BaseCommerceComponentSchema.extend({
  componentType: z
    .literal(CommerceComponentTypeSchema.enum.HERO_BANNER)
    .readonly(),
  config: HeroBannerConfigSchema,
});

const CreateImageHeroBannerConfigSchema = ImageHeroBannerConfigSchema.omit({
  desktopMediaUrl: true,
  mobileMediaUrl: true,
}).extend({
  desktopMediaUrl: z.url().optional(),
  mobileMediaUrl: z.url().nullable().optional(),
  desktopMedia: z.file().optional(),
  mobileMedia: z.file().optional(),
});

const CreateVideoHeroBannerConfigSchema = VideoHeroBannerConfigSchema.omit({
  posterMediaUrl: true,
  desktopMediaUrl: true,
  mobileMediaUrl: true,
}).extend({
  posterMediaUrl: z.url().optional(),
  desktopMediaUrl: z.url().optional(),
  mobileMediaUrl: z.url().nullable().optional(),
  poster: z.file().optional(),
  desktopMedia: z.file().optional(),
  mobileMedia: z.file().optional(),
});

const PutImageHeroBannerConfigSchema = z.union([
  CreateImageHeroBannerConfigSchema,
  ImageHeroBannerConfigSchema,
]);

const PutVideoHeroBannerConfigSchema = z.union([
  CreateVideoHeroBannerConfigSchema,
  VideoHeroBannerConfigSchema,
]);

export const PutHeroBannerConfigSchema = z.union([
  PutImageHeroBannerConfigSchema,
  PutVideoHeroBannerConfigSchema,
]);

export const UpdateHeroBannerCommerceComponent =
  UpdateBaseCommerceComponentSchema.extend({
    componentType: z
      .literal(CommerceComponentTypeSchema.enum.HERO_BANNER)
      .readonly(),
    config: PutHeroBannerConfigSchema.optional(),
  });

export const CreateHeroBannerCommerceComponent =
  CreateBaseCommerceComponentSchema.extend({
    componentType: z
      .literal(CommerceComponentTypeSchema.enum.HERO_BANNER)
      .readonly(),
    config: z.discriminatedUnion('mediaType', [
      CreateImageHeroBannerConfigSchema,
      CreateVideoHeroBannerConfigSchema,
    ]),
  });
