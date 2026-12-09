import { z } from 'zod';

/**
 * A helper that takes a Zod schema and outputs a 3-breakpoint Zod schema to support responsive layout.
 * @param valueSchema The Zod schema to make responsive.
 * @returns A Zod schema that supports responsive values for desktop, tablet, and mobile breakpoints.
 */
export const ResponsiveProp = <T extends z.ZodType>(valueSchema: T) =>
  z.union([
    valueSchema.transform((val) => ({
      desktop: val,
      tablet: val,
      mobile: val,
    })),
    z
      .object({
        desktop: valueSchema,
        tablet: valueSchema.optional(),
        mobile: valueSchema.optional(),
      })
      .transform((val) => {
        const responsiveValue = val as {
          desktop: z.output<T>;
          tablet?: z.output<T>;
          mobile?: z.output<T>;
        };

        return {
          desktop: responsiveValue.desktop,
          tablet: responsiveValue.tablet ?? responsiveValue.desktop,
          mobile:
            responsiveValue.mobile ??
            responsiveValue.tablet ??
            responsiveValue.desktop,
        };
      }),
  ]);

export const HexColorSchema = z
  .string()
  .regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/);
export const PaletteColorTokenSchema = z.enum([
  'colorBackground',
  'colorSurface',
  'colorBorder',
  'colorTextPrimary',
  'colorTextSecondary',
  'colorPrimary',
  'colorPrimaryForeground',
  'colorSecondary',
  'colorSecondaryForeground',
  'colorAccent',
  'colorAccentForeground',
]);
export const ColorSchema = z.union([PaletteColorTokenSchema, HexColorSchema]);
const TextAlignmentTypeSchema = z.enum(['left', 'center', 'right', 'justify']);

export const BackgroundColorTokenSchema = PaletteColorTokenSchema.extract([
  'colorBackground',
  'colorSurface',
  'colorPrimary',
  'colorSecondary',
  'colorAccent',
]);
export type BackgroundColorToken = z.infer<typeof BackgroundColorTokenSchema>;

export const TextColorTokenSchema = PaletteColorTokenSchema.extract([
  'colorTextPrimary',
  'colorTextSecondary',
  'colorPrimary',
  'colorSecondary',
  'colorAccent',
  'colorPrimaryForeground',
  'colorSecondaryForeground',
  'colorAccentForeground',
]);
export type TextColorToken = z.infer<typeof TextColorTokenSchema>;

export const BackgroundColorSchema = z.union([
  BackgroundColorTokenSchema,
  HexColorSchema,
]);
export type BackgroundColor = z.infer<typeof BackgroundColorSchema>;

export const TextColorSchema = z.union([TextColorTokenSchema, HexColorSchema]);
export type TextColor = z.infer<typeof TextColorSchema>;

const FONT_WEIGHT_ALIASES = {
  normal: 400,
  medium: 500,
  semibold: 600,
  bold: 700,
  extrabold: 800,
} as const;

export const FontWeightSchema = z.union([
  z
    .enum(['normal', 'medium', 'semibold', 'bold', 'extrabold'])
    .transform((weight) => FONT_WEIGHT_ALIASES[weight]),
  z.int32().min(100).max(900),
]);

export const TextVariantSchema = z.enum([
  'h1',
  'h2',
  'h3',
  'h4',
  'body',
  'caption',
]);
export type TextVariant = z.infer<typeof TextVariantSchema>;

export const TextConfigSchema = z.object({
  variant: TextVariantSchema.default('body'),
  textAlign: ResponsiveProp(TextAlignmentTypeSchema.default('left')),
  decoration: z.enum(['none', 'underline', 'strikethrough']).default('none'),
  textColor: TextColorSchema.default('colorTextPrimary'),
  // Optional so it inherits theme headingWeight / bodyWeight unless overridden
  fontWeight: FontWeightSchema.optional(),
  fontStyle: z.enum(['normal', 'italic']).default('normal'),
});

const DimensionTypeSchema = z.union([
  z.enum(['auto', 'sm', 'md', 'lg', 'full']),
  z.uint32(),
]);
const PaddingTypeSchema = z.union([
  z.enum(['none', 'sm', 'md', 'lg']),
  z.uint32(),
]);
const HorizontalAlignTypeSchema = z.enum([
  'left',
  'center',
  'right',
  'stretch',
]);
const VerticalAlignTypeSchema = z.enum(['top', 'center', 'bottom', 'stretch']);

export const DeviceBreakpoint = z.enum(['desktop', 'tablet', 'mobile']);

const DYNAMIC_PLACEHOLDER_REGEX = /\{\{\s*([a-zA-Z0-9_.]+)\s*\}\}/g;
const TOKEN_ALLOWLIST_REGEX = /^[a-zA-Z0-9]+(\.[a-zA-Z0-9]+)*$/; // Allow only alphanumeric characters and dots
const CONTAINS_URL_REGEX =
  /https?:\/\/(www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_\+.~#?&//=]*)/;
const FORBIDDEN_WORDS = new Set(['__proto__', 'constructor', 'prototype']);

export const InterpolatedStringSchema = z
  .string()
  .min(1)
  .max(500)
  .superRefine((value, ctx) => {
    if (CONTAINS_URL_REGEX.test(value)) {
      ctx.addIssue({
        code: 'custom',
        message: 'Interpolated strings cannot contain any URls.',
      });
    }

    const matches = Array.from(value.matchAll(DYNAMIC_PLACEHOLDER_REGEX));
    if (matches) {
      for (const match of matches) {
        const extracted = match[1]; // take group 1
        if (!TOKEN_ALLOWLIST_REGEX.test(extracted)) {
          ctx.addIssue({
            code: 'custom',
            message:
              'Interpolated strings can only contain alphanumeric characters and dots.',
          });
        }

        if ([...FORBIDDEN_WORDS].some((word) => extracted.includes(word))) {
          ctx.addIssue({
            code: 'custom',
            message: `Interpolated strings cannot contain the word '${extracted}'.`,
          });
        }
      }
    }
  });

export const ComponentTypeSchema = z.enum([
  'COMPOSITE',
  'LEAF',
  'REPEATER',
  'COMMERCE',
]);
export type ComponentType = z.infer<typeof ComponentTypeSchema>;

export const SurfaceThemeSchema = z
  .object({
    backgroundColor: z
      .union([BackgroundColorSchema, z.literal('transparent')])
      .default('transparent'),
    foregroundColor: TextColorSchema.optional(),
  })
  .default({
    backgroundColor: 'transparent',
  })
  .transform(({ backgroundColor, foregroundColor }) => {
    if (!foregroundColor) {
      switch (backgroundColor) {
        case 'colorPrimary':
          return {
            backgroundColor,
            foregroundColor: 'colorPrimaryForeground',
          };
        case 'colorSecondary':
          return {
            backgroundColor,
            foregroundColor: 'colorSecondaryForeground',
          };
        case 'colorAccent':
          return {
            backgroundColor,
            foregroundColor: 'colorAccentForeground',
          };
        default:
          return {
            backgroundColor,
            foregroundColor,
          };
      }
    }
    return {
      backgroundColor,
      foregroundColor,
    };
  });

export type SurfaceTheme = z.infer<typeof SurfaceThemeSchema>;

export const BentoCellConfig = z.object({
  colSpan: ResponsiveProp(z.uint32().min(1).max(50)),
  rowSpan: ResponsiveProp(z.uint32().min(1).max(50)),
});

/**
 * Base placement config for all components
 */
export const BasePlacementConfigSchema = z.object({
  w: DimensionTypeSchema.default('full'),
  alignSelfX: HorizontalAlignTypeSchema.default('left'),
  alignSelfY: VerticalAlignTypeSchema.default('top'),
  ...BentoCellConfig.partial().shape,
});

/**
 * A placement config for components with height control (e.g., grids, dividers)
 */
export const SlotPlacementConfigSchema = BasePlacementConfigSchema.extend({
  h: DimensionTypeSchema.default('auto'),
});

export const PaddingSchema = z
  .object({
    top: PaddingTypeSchema.default('none'),
    bottom: PaddingTypeSchema.default('none'),
    left: PaddingTypeSchema.default('none'),
    right: PaddingTypeSchema.default('none'),
  })
  .default({
    top: 'none',
    bottom: 'none',
    left: 'none',
    right: 'none',
  });

export const BorderRadiusSchema = z.union([
  z.enum(['none', 'sm', 'md', 'lg', 'full']),
  z.uint32(), // in px
  z.string().regex(/^\d+(\.\d+)?%$/), // in %
]);
export type BorderRadius = z.infer<typeof BorderRadiusSchema>;

export const BoxBorderSchema = z.enum(['none', 'default']);
export type BoxBorder = z.infer<typeof BoxBorderSchema>;

/**
 * A box style config for components with containers settings
 */
export const BoxStyleConfigSchema = z.object({
  padding: PaddingSchema,
  surfaceTheme: SurfaceThemeSchema,
  border: BoxBorderSchema.default('none'), // automatically set to border: 1px solid var(--color-border) when 'default'
  borderRadius: BorderRadiusSchema.default('none'),
});
export type BoxStyleConfig = z.infer<typeof BoxStyleConfigSchema>;

export const BaseLayoutComponentConfigSchema = SlotPlacementConfigSchema;

export type SlotPlacementConfig = z.infer<typeof SlotPlacementConfigSchema>;
export type BaseLayoutComponentConfig = z.infer<
  typeof BaseLayoutComponentConfigSchema
>;

export const BaseLayoutComponentSchema = z.object({
  id: z.uuidv4().readonly(),
  name: z.string().min(1).max(255),
  description: z.string().nullable(),
  type: ComponentTypeSchema.readonly(),
  config: BaseLayoutComponentConfigSchema.readonly(),
});

export type BaseLayoutComponent = z.infer<typeof BaseLayoutComponentSchema>;

export const UpdateBaseLayoutComponentSchema = BaseLayoutComponentSchema.extend(
  {
    id: z.uuidv4().optional(),
    name: z.string().min(1).max(255).optional(),
    description: z.string().nullable().optional(),
  },
);

export const CreateBaseLayoutComponentSchema = BaseLayoutComponentSchema.extend(
  {
    id: z.uuidv4().optional(),
    name: z.string().min(1).max(255).optional(),
    description: z.string().nullable().optional(),
  },
);
