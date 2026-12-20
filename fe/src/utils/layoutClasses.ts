import {
	BoxBorderType,
	ColorType,
	DimensionType,
	HorizontalAlignType,
	PaddingType,
	PaletteColorTokenType,
	SurfaceTheme,
	TextConfig,
	TextVariant,
	VerticalAlignType,
} from '@/types/layout-component';
import {
	ASPECT_RATIO_REGEX,
	AspectRatioValue,
	MediaFit,
	STANDARD_ASPECT_RATIOS,
} from '@/types/layout-component/aspect-ratio';
import {
	HeroBannerContentPosition,
	HeroBannerContentSize,
} from '@/types/layout-component/commerce-component';
import { DeviceBreakpoint } from '@/types/canvas';
import { CSSProperties } from 'react';
import { FlattenComponent } from './flattenLayout';

// Cỡ chữ hero theo bề rộng khung hero (container query). Bậc lớn nhất chỉ dùng từ @4xl (56rem):
// ở tablet (~768px) chữ to bằng desktop làm tiêu đề/phụ đề đè lên nhóm nút CTA.
export const HERO_TYPOGRAPHY_PRESETS: Record<
  HeroBannerContentSize,
  { eyebrow: string; title: string; subtitle: string }
> = {
  compact: {
    eyebrow: 'text-[10px] @sm:text-xs tracking-wider uppercase',
    title: 'text-lg @sm:text-2xl @md:text-3xl @4xl:text-4xl leading-tight',
    subtitle: 'text-xs @sm:text-sm @md:text-base text-ink-muted',
  },
  medium: {
    eyebrow: 'text-[10px] @sm:text-xs @md:text-sm tracking-wider uppercase',
    title: 'text-xl @sm:text-3xl @md:text-4xl @4xl:text-5xl leading-tight',
    subtitle: 'text-xs @sm:text-sm @md:text-base @4xl:text-lg text-ink-muted',
  },
  large: {
    eyebrow: 'text-xs @sm:text-sm tracking-widest uppercase',
    title: 'text-2xl @sm:text-4xl @md:text-5xl @4xl:text-6xl leading-tight',
    subtitle: 'text-sm @sm:text-base @md:text-lg @4xl:text-xl text-ink-muted',
  },
  impact: {
    eyebrow: 'text-xs @sm:text-sm @md:text-base tracking-widest uppercase',
    title:
      'text-3xl @sm:text-5xl @md:text-6xl @4xl:text-7xl leading-none tracking-tight',
    subtitle: 'text-sm @sm:text-lg @md:text-xl @4xl:text-2xl text-ink-muted',
  },
};

/**
 * The value a responsive prop renders with at a breakpoint: smaller breakpoints fall back to
 * the next larger one that is set (mobile → tablet → desktop), like the renderers do.
 */
export function resolveResponsiveValue<T>(
  prop: Partial<Record<DeviceBreakpoint, T>> | undefined,
  breakpoint: DeviceBreakpoint,
): T | undefined {
  if (!prop || typeof prop !== 'object') return undefined;
  const desktop = prop.desktop;
  const tablet = prop.tablet ?? desktop;
  if (breakpoint === 'desktop') return desktop;
  if (breakpoint === 'tablet') return tablet;
  return prop.mobile ?? tablet;
}

/** Text after a price for its unit, e.g. "/kg", "per kg" or "· kg". */
export function formatUnitSuffix(
  separator: '/' | '.' | 'per' | undefined,
  unit: string,
  // Chữ "per kg" theo ngôn ngữ giao diện (mặc định tiếng Anh như trước)
  perUnit: (unit: string) => string = (value) => `per ${value}`,
): string {
  switch (separator) {
    case 'per':
      return perUnit(unit);
    case '.':
      return `· ${unit}`;
    default:
      return `/${unit}`;
  }
}

const DIMENSION_MAP: Record<'h' | 'w', Record<DimensionType, string>> = {
  w: { full: '100%', auto: 'auto', sm: '25%', md: '50%', lg: '75%' },
  h: { full: '100%', auto: 'auto', sm: '25%', md: '50%', lg: '75%' },
};

export const HERO_POSITION_CLASSES: Record<
  'mobile' | 'tablet' | 'desktop',
  Record<HeroBannerContentPosition, string>
> = {
  mobile: {
    'top-left':
      'top-0 bottom-auto left-0 right-auto translate-x-0 translate-y-0 text-left',
    'top-center':
      'top-0 bottom-auto left-1/2 right-auto -translate-x-1/2 translate-y-0 text-center',
    'top-right':
      'top-0 bottom-auto left-auto right-0 translate-x-0 translate-y-0 text-right',
    'middle-left':
      'top-1/2 bottom-auto left-0 right-auto translate-x-0 -translate-y-1/2 text-left',
    'middle-center':
      'top-1/2 bottom-auto left-1/2 right-auto -translate-x-1/2 -translate-y-1/2 text-center',
    'middle-right':
      'top-1/2 bottom-auto left-auto right-0 translate-x-0 -translate-y-1/2 text-right',
    'bottom-left':
      'top-auto bottom-0 left-0 right-auto translate-x-0 translate-y-0 text-left',
    'bottom-center':
      'top-auto bottom-0 left-1/2 right-auto -translate-x-1/2 translate-y-0 text-center',
    'bottom-right':
      'top-auto bottom-0 left-auto right-0 translate-x-0 translate-y-0 text-right',
  },
  tablet: {
    'top-left':
      'md:top-0 md:bottom-auto md:left-0 md:right-auto md:translate-x-0 md:translate-y-0 md:text-left',
    'top-center':
      'md:top-0 md:bottom-auto md:left-1/2 md:right-auto md:-translate-x-1/2 md:translate-y-0 md:text-center',
    'top-right':
      'md:top-0 md:bottom-auto md:left-auto md:right-0 md:translate-x-0 md:translate-y-0 md:text-right',
    'middle-left':
      'md:top-1/2 md:bottom-auto md:left-0 md:right-auto md:translate-x-0 md:-translate-y-1/2 md:text-left',
    'middle-center':
      'md:top-1/2 md:bottom-auto md:left-1/2 md:right-auto md:-translate-x-1/2 md:-translate-y-1/2 md:text-center',
    'middle-right':
      'md:top-1/2 md:bottom-auto md:left-auto md:right-0 md:translate-x-0 md:-translate-y-1/2 md:text-right',
    'bottom-left':
      'md:top-auto md:bottom-0 md:left-0 md:right-auto md:translate-x-0 md:translate-y-0 md:text-left',
    'bottom-center':
      'md:top-auto md:bottom-0 md:left-1/2 md:right-auto md:-translate-x-1/2 md:translate-y-0 md:text-center',
    'bottom-right':
      'md:top-auto md:bottom-0 md:left-auto md:right-0 md:translate-x-0 md:translate-y-0 md:text-right',
  },
  desktop: {
    'top-left':
      'lg:top-0 lg:bottom-auto lg:left-0 lg:right-auto lg:translate-x-0 lg:translate-y-0 lg:text-left',
    'top-center':
      'lg:top-0 lg:bottom-auto lg:left-1/2 lg:right-auto lg:-translate-x-1/2 lg:translate-y-0 lg:text-center',
    'top-right':
      'lg:top-0 lg:bottom-auto lg:left-auto lg:right-0 lg:translate-x-0 lg:translate-y-0 lg:text-right',
    'middle-left':
      'lg:top-1/2 lg:bottom-auto lg:left-0 lg:right-auto lg:translate-x-0 lg:-translate-y-1/2 lg:text-left',
    'middle-center':
      'lg:top-1/2 lg:bottom-auto lg:left-1/2 lg:right-auto lg:-translate-x-1/2 lg:-translate-y-1/2 lg:text-center',
    'middle-right':
      'lg:top-1/2 lg:bottom-auto lg:left-auto lg:right-0 lg:translate-x-0 lg:-translate-y-1/2 lg:text-right',
    'bottom-left':
      'lg:top-auto lg:bottom-0 lg:left-0 lg:right-auto lg:translate-x-0 lg:translate-y-0 lg:text-left',
    'bottom-center':
      'lg:top-auto lg:bottom-0 lg:left-1/2 lg:right-auto lg:-translate-x-1/2 lg:translate-y-0 lg:text-center',
    'bottom-right':
      'lg:top-auto lg:bottom-0 lg:left-auto lg:right-0 lg:translate-x-0 lg:translate-y-0 lg:text-right',
  },
};

const SURFACE_THEME_MAP: Record<SurfaceTheme['backgroundColor'], string> = {
  transparent: 'bg-transparent text-(--color-text-primary,var(--color-ink))',
  colorBackground:
    'bg-(--color-background,var(--color-page)) text-(--color-text-primary,var(--color-ink))',
  colorSurface:
    'bg-(--color-surface,var(--color-page)) text-(--color-text-primary,var(--color-ink))',
  colorPrimary: 'bg-(--color-primary) text-(--color-primary-foreground)',
  colorSecondary: 'bg-(--color-secondary) text-(--color-secondary-foreground)',
  colorAccent: 'bg-(--color-accent) text-(--color-accent-foreground)',
};

const SURFACE_THEME_BG_MAP: Record<SurfaceTheme['backgroundColor'], string> = {
  transparent: 'bg-transparent',
  colorBackground: 'bg-(--color-background,var(--color-page))',
  colorSurface: 'bg-(--color-surface,var(--color-page))',
  colorPrimary: 'bg-(--color-primary)',
  colorSecondary: 'bg-(--color-secondary)',
  colorAccent: 'bg-(--color-accent)',
};

export const PADDING_MAP: Record<
  't' | 'l' | 'r' | 'b',
  Record<'none' | 'sm' | 'md' | 'lg', string>
> = {
  t: { none: 'pt-0', sm: 'pt-2', md: 'pt-4', lg: 'pt-8' },
  l: { none: 'pl-0', sm: 'pl-2', md: 'pl-4', lg: 'pl-8' },
  r: { none: 'pr-0', sm: 'pr-2', md: 'pr-4', lg: 'pr-8' },
  b: { none: 'pb-0', sm: 'pb-2', md: 'pb-4', lg: 'pb-8' },
};

export const getAspectRatio = (aspect: AspectRatioValue): string => {
  let aspectRatio = '';
  if (typeof aspect === 'number') {
    aspectRatio = `${aspect}`;
  }

  if (typeof aspect === 'string') {
    if (
      (STANDARD_ASPECT_RATIOS as readonly string[]).includes(aspect) ||
      ASPECT_RATIO_REGEX.test(aspect)
    ) {
      // Convert "16:9" -> "16 / 9" for valid CSS syntax
      aspectRatio = aspect.replace(':', ' / ');
    }
  }

  return aspectRatio;
};

function getPaddingClass(
  side: 't' | 'b' | 'l' | 'r',
  padding?: PaddingType,
): string | CSSProperties {
  if (padding === undefined) return '';

  if (typeof padding === 'number') {
    switch (side) {
      case 't':
        return {
          paddingTop: `${padding}px`,
        };
      case 'b':
        return {
          paddingBottom: `${padding}px`,
        };
      case 'l':
        return {
          paddingLeft: `${padding}px`,
        };
      case 'r':
        return {
          paddingRight: `${padding}px`,
        };
      default:
        return '';
    }
  }

  return PADDING_MAP[side][padding] ?? '';
}

export const getDimensionStyle = (
  prefix: 'h' | 'w',
  value?: DimensionType,
): CSSProperties => {
  if (!value) return {};

  if (prefix === 'h') {
    if (typeof value === 'number') {
      return { height: `${value}px` };
    }
    return DIMENSION_MAP.h[value] ? { height: DIMENSION_MAP.h[value] } : {};
  }

  if (typeof value === 'number') {
    return { width: `${value}px` };
  }

  return { width: DIMENSION_MAP[prefix][value] };
};

export function getSurfaceThemeClass(
  theme?: SurfaceTheme,
): [string, CSSProperties] {
  if (!theme) return ['', {}];
  if (!theme.foregroundColor) {
    const bgClass = SURFACE_THEME_MAP[theme.backgroundColor];
    return bgClass
      ? [bgClass, {}]
      : ['', { backgroundColor: resolveColorValue(theme.backgroundColor) }];
  }
  const bgClass = SURFACE_THEME_BG_MAP[theme.backgroundColor];

  return [
    bgClass ?? '',
    {
      ...(!bgClass && {
        backgroundColor: resolveColorValue(theme.backgroundColor),
      }),
      color: resolveColorValue(theme.foregroundColor),
    },
  ];
}

function getAlignXClass(alignX?: HorizontalAlignType): string {
  switch (alignX) {
    case 'left':
      return 'justify-self-start';
    case 'center':
      return 'justify-self-center';
    case 'right':
      return 'justify-self-end';
    case 'stretch':
      return 'justify-self-stretch';
    default:
      return '';
  }
}

function getAlignYClass(alignY?: VerticalAlignType): string {
  switch (alignY) {
    case 'top':
      return 'self-start';
    case 'center':
      return 'self-center';
    case 'bottom':
      return 'self-end';
    case 'stretch':
      return 'self-stretch';
    default:
      return '';
  }
}

const PALETTE_COLOR_VARS: Record<PaletteColorTokenType, string> = {
  colorBackground: 'var(--color-background)',
  colorSurface: 'var(--color-surface)',
  colorBorder: 'var(--color-border)',
  colorTextPrimary: 'var(--color-text-primary)',
  colorTextSecondary: 'var(--color-text-secondary)',
  colorPrimary: 'var(--color-primary)',
  colorPrimaryForeground: 'var(--color-primary-foreground)',
  colorSecondary: 'var(--color-secondary)',
  colorSecondaryForeground: 'var(--color-secondary-foreground)',
  colorAccent: 'var(--color-accent)',
  colorAccentForeground: 'var(--color-accent-foreground)',
};

export function resolveColorValue(color?: ColorType): string | undefined {
  if (!color) return undefined;
  return color in PALETTE_COLOR_VARS
    ? PALETTE_COLOR_VARS[color as PaletteColorTokenType]
    : color;
}

const FONT_WEIGHT_MAP: Record<string, number> = {
  normal: 400,
  medium: 500,
  semibold: 600,
  bold: 700,
  extrabold: 800,
  'extra-bold': 800,
};

const createTypographyVariant = (
  kind: 'heading' | 'body',
  fontSizeVar: string,
): CSSProperties => ({
  fontFamily: `var(--font-${kind})`,
  fontSize: `var(${fontSizeVar})`,
  lineHeight: `var(--font-${kind}-line-height)`,
  letterSpacing: `var(--font-${kind}-letter-spacing)`,
  fontWeight: `var(--font-${kind}-weight)` as CSSProperties['fontWeight'],
});

const TEXT_VARIANT_STYLES: Record<TextVariant, CSSProperties> = {
  h1: createTypographyVariant('heading', '--text-h1'),
  h2: createTypographyVariant('heading', '--text-h2'),
  h3: createTypographyVariant('heading', '--text-h3'),
  h4: createTypographyVariant('heading', '--text-h4'),
  body: createTypographyVariant('body', '--text-body'),
  caption: createTypographyVariant('body', '--text-caption'),
};

const TEXT_ALIGN_CLASSES = {
  mobile: {
    left: 'text-left',
    center: 'text-center',
    right: 'text-right',
    justify: 'text-justify',
  },
  tablet: {
    left: 'md:text-left',
    center: 'md:text-center',
    right: 'md:text-right',
    justify: 'md:text-justify',
  },
  desktop: {
    left: 'lg:text-left',
    center: 'lg:text-center',
    right: 'lg:text-right',
    justify: 'lg:text-justify',
  },
} as const;

export function getTextAlignClasses(
  textAlign?: TextConfig['textAlign'],
): string {
  if (!textAlign) return '';
  const desktop = textAlign.desktop;
  const tablet = textAlign.tablet ?? desktop;
  const mobile = textAlign.mobile ?? tablet;

  return [
    mobile ? TEXT_ALIGN_CLASSES.mobile[mobile] : '',
    tablet ? TEXT_ALIGN_CLASSES.tablet[tablet] : '',
    desktop ? TEXT_ALIGN_CLASSES.desktop[desktop] : '',
  ]
    .filter(Boolean)
    .join(' ');
}

export function getTextStyle(style: TextConfig): [string, CSSProperties] {
  let textDecoration = 'none';

  if (style.decoration === 'strikethrough') {
    textDecoration = 'line-through';
  } else if (style.decoration === 'underline') {
    textDecoration = 'underline';
  }

  const resolvedFontWeight =
    typeof style.fontWeight === 'string'
      ? (FONT_WEIGHT_MAP[style.fontWeight] ?? 400)
      : style.fontWeight;

  const variantStyle = style.variant ? TEXT_VARIANT_STYLES[style.variant] : {};
  const alignClasses = getTextAlignClasses(style.textAlign);

  return [
    alignClasses,
    {
      ...variantStyle,
      color: resolveColorValue(style.textColor),
      textDecoration,
      ...(style.fontStyle ? { fontStyle: style.fontStyle } : {}),
      ...(resolvedFontWeight !== undefined
        ? { fontWeight: resolvedFontWeight }
        : {}),
    },
  ];
}

export function getBaseLayoutClassesAndStyle(
  config: FlattenComponent['config'],
): [string, CSSProperties] | null {
  if (!config) return null;

  let style: CSSProperties = {};
  const classes: (string | undefined)[] = [];

  const widthConfig = 'w' in config ? config.w : undefined;
  const heightConfig = 'h' in config ? config.h : undefined;
  const paddingConfig = 'padding' in config ? config.padding : undefined;
  const surfaceThemeConfig =
    'surfaceTheme' in config ? config.surfaceTheme : undefined;
  const borderConfig = 'border' in config ? config.border : undefined;

  const borderRadiusConfig =
    'borderRadius' in config ? config.borderRadius : undefined;
  const alignXConfig = 'alignSelfX' in config ? config.alignSelfX : undefined;
  const alignYConfig = 'alignSelfY' in config ? config.alignSelfY : undefined;

  const objects = [
    // Dimensions
    widthConfig && getDimensionStyle('w', widthConfig),
    heightConfig && getDimensionStyle('h', heightConfig),

    // Alignments
    alignXConfig && getAlignXClass(alignXConfig),
    alignYConfig && getAlignYClass(alignYConfig),

    // Paddings
    paddingConfig && getPaddingClass('t', paddingConfig.top),
    paddingConfig && getPaddingClass('b', paddingConfig.bottom),
    paddingConfig && getPaddingClass('l', paddingConfig.left),
    paddingConfig && getPaddingClass('r', paddingConfig.right),

    // Theme token mapping
    ...(surfaceThemeConfig ? getSurfaceThemeClass(surfaceThemeConfig) : []),

    // Border radius
    borderRadiusConfig && getBorderRadiusStyle(borderRadiusConfig),
    // Border
    borderConfig && getBorderStyle(borderConfig),
    Boolean(borderRadiusConfig) &&
      borderRadiusConfig !== 0 &&
      borderRadiusConfig !== '0%' &&
      borderRadiusConfig !== 'none' &&
      'overflow-hidden',
  ];

  objects.forEach((element) => {
    if (typeof element === 'string') classes.push(element);
    else
      style = {
        ...style,
        ...element,
      };
  });

  return [classes.filter(Boolean).join(' ').trim(), style];
}

const IMAGE_SCALE_CLASSES: Record<MediaFit, string> = {
  cover: 'object-cover',
  contain: 'object-contain',
  fill: 'object-fill',
  none: 'object-none',
  'scale-down': 'object-scale-down',
};

export function getImageScaleClass(scale: MediaFit): string {
  return IMAGE_SCALE_CLASSES[scale] ?? '';
}

const BORDER_RADIUS_PRESETS: Record<string, string> = {
  none: '0px',
  sm: '0.25rem',
  md: '0.375rem',
  lg: '0.5rem',
  full: '9999px',
};

export function getBorderRadiusStyle(
  borderRadius?: number | string,
): CSSProperties {
  if (typeof borderRadius === 'string') {
    const trimmed = borderRadius.trim();
    if (!trimmed) return {};
    return {
      borderRadius: BORDER_RADIUS_PRESETS[trimmed] ?? trimmed,
    };
  }
  if (borderRadius === undefined || !Number.isFinite(borderRadius)) {
    return {};
  }
  return { borderRadius: `${Math.max(0, borderRadius)}px` };
}

export function getBorderStyle(border?: BoxBorderType): CSSProperties {
  if (border === 'none' || border === undefined) {
    return { border: 'none' };
  }
  return { border: `1px solid ${resolveColorValue('colorBorder')}` };
}
