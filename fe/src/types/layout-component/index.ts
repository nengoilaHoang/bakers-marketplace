import { WithBase } from '@/utils/tsHelper';
import {
	CommerceComponent,
	CreateCommerceComponent,
	UpdateCommerceComponent,
} from './commerce-component/commerce-component';
import {
	CompositeComponent,
	CreateCompositeComponent,
	UpdateCompositeComponent,
} from './composite-component';
import {
	CreateLeafComponent,
	LeafComponent,
	UpdateLeafComponent,
} from './leaf-component';
import {
	CreateRepeaterComponent,
	RepeaterComponent,
	UpdateRepeaterComponent,
} from './repeater-component';

export const DYNAMIC_PLACEHOLDER_REGEX = /\{\{\s*([a-zA-Z0-9_.]+)\s*\}\}/g;
export const TOKEN_ALLOW_LIST = /^[a-zA-Z0-9]+(\.[a-zA-Z0-9]+)*$/;
export const PALETTE_COLOR_TOKENS = [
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
];
export const BACKGROUND_COLOR_TOKENS = [
  'colorBackground',
  'colorSurface',
  'colorPrimary',
  'colorSecondary',
  'colorAccent',
];
export const TEXT_COLOR_TOKENS = [
  'colorTextPrimary',
  'colorTextSecondary',
  'colorPrimary',
  'colorSecondary',
  'colorAccent',
  'colorPrimaryForeground',
  'colorSecondaryForeground',
  'colorAccentForeground',
];

export type ResponsiveProp<T> = {
  desktop: T;
  mobile?: T | undefined;
  tablet?: T | undefined;
};
export type PaletteColorTokenType =
  | 'colorBackground'
  | 'colorSurface'
  | 'colorBorder'
  | 'colorTextPrimary'
  | 'colorTextSecondary'
  | 'colorPrimary'
  | 'colorPrimaryForeground'
  | 'colorSecondary'
  | 'colorSecondaryForeground'
  | 'colorAccent'
  | 'colorAccentForeground';
export type ColorType = PaletteColorTokenType | (string & {});
export type BackgroundColorTokenType =
  | 'colorBackground'
  | 'colorSurface'
  | 'colorPrimary'
  | 'colorSecondary'
  | 'colorAccent';
export type TextColorTokenType =
  | 'colorTextPrimary'
  | 'colorTextSecondary'
  | 'colorPrimary'
  | 'colorSecondary'
  | 'colorAccent'
  | 'colorPrimaryForeground'
  | 'colorSecondaryForeground'
  | 'colorAccentForeground';
export type BackgroundColorType = BackgroundColorTokenType | (string & {});
export type TextColorType = TextColorTokenType | (string & {});
export type ImageScaleType = 'none' | 'fill' | 'contain' | 'cover';
export type TextAlignmentType = 'center' | 'justify' | 'left' | 'right';
export type DimensionType = number | 'auto' | 'full' | 'lg' | 'md' | 'sm';
export type PaddingType = number | 'lg' | 'md' | 'none' | 'sm';
export type HorizontalAlignType = 'center' | 'left' | 'right' | 'stretch';
export type VerticalAlignType = 'bottom' | 'center' | 'stretch' | 'top';
export type SurfaceTheme =
  | 'default'
  | 'surface'
  | 'primary'
  | 'secondary'
  | 'accent';
export type FontWeightType =
  | number
  | 'normal'
  | 'medium'
  | 'semibold'
  | 'semi-bold'
  | 'bold'
  | 'extrabold'
  | 'extra-bold';

export type TextVariant = 'h1' | 'h2' | 'h3' | 'h4' | 'body' | 'caption';
export type TextConfig = {
  variant?: TextVariant;
  textAlign: ResponsiveProp<TextAlignmentType>;
  decoration: 'strikethrough' | 'underline' | 'none';
  textColor: TextColorType;
  fontWeight?: FontWeightType;
  fontStyle: 'italic' | 'normal' | 'oblique';
};

export type BentoItemConfig = {
  colSpan: ResponsiveProp<number>;
  rowSpan: ResponsiveProp<number>;
};

export type BasePlacementConfig = {
  w: DimensionType;
  alignSelfX: HorizontalAlignType;
  alignSelfY: VerticalAlignType;
};

export type SlotPlacementConfig = BasePlacementConfig & { h: DimensionType };

export type PaddingConfig = {
  top: PaddingType;
  bottom: PaddingType;
  left: PaddingType;
  right: PaddingType;
};

export type BoxBorderType = 'none' | 'default';
export type BorderRadiusType =
  | 'none'
  | 'sm'
  | 'md'
  | 'lg'
  | 'full'
  | number
  | `${number}%`;

export type BoxStyleConfig = {
  padding: PaddingConfig;
  surfaceTheme: SurfaceTheme;
  border?: BoxBorderType;
  borderRadius?: BorderRadiusType;
};

export type BaseLayoutComponentConfig<TConfig = unknown> = WithBase<
  BasePlacementConfig | SlotPlacementConfig,
  BoxStyleConfig
> &
  Partial<BentoItemConfig> & {
    [K in keyof TConfig]: TConfig[K];
  };

export type UpdateBaseLayoutComponentConfig<TConfig = unknown> =
  BaseLayoutComponentConfig<TConfig>;

export type ComponentType = 'COMPOSITE' | 'LEAF' | 'REPEATER' | 'COMMERCE';

export type BaseLayoutComponent<TConfig = BaseLayoutComponentConfig<unknown>> =
  {
    id: string;
    name: string;
    type: ComponentType;
    componentType: string;
    config: TConfig;
  };

export type UpdateBaseLayoutComponent<
  TConfig = BaseLayoutComponentConfig<unknown>,
> = {
  id: string;
  name?: string;
  type: ComponentType;
  componentType: string;
  config?: TConfig;
};

export type CreateBaseLayoutComponent<
  TConfig = BaseLayoutComponentConfig<unknown>,
> = {
  name: string;
  type: ComponentType;
  componentType: string;
  config: TConfig;
};

export type LayoutComponent =
  | CompositeComponent
  | LeafComponent
  | RepeaterComponent
  | CommerceComponent;

export type UpdateLayoutComponent =
  | UpdateCompositeComponent
  | UpdateLeafComponent
  | UpdateRepeaterComponent
  | UpdateCommerceComponent;

export type CreateLayoutComponent =
  | CreateCompositeComponent
  | CreateLeafComponent
  | CreateRepeaterComponent
  | CreateCommerceComponent;

export type PutLayoutComponent = CreateLayoutComponent | UpdateLayoutComponent;
