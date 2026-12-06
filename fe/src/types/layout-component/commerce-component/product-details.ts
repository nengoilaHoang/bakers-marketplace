import { BoxStyleConfig, ColorType, ResponsiveProp, TextConfig } from '..';
import { AspectRatioValue, MediaFit } from '../aspect-ratio';
import {
	BaseCommerceComponent,
	CreateBaseCommerceComponent,
	UpdateBaseCommerceComponent,
} from './commerce-component';
import {
	HeroBannerCtaColorScheme,
	HeroBannerCtaSize,
	HeroBannerCtaStyle,
} from './hero-banner';

export type ProductDetailsActionButtonConfig = {
  label: string;
  style: HeroBannerCtaStyle;
  colorScheme: HeroBannerCtaColorScheme;
  size: ResponsiveProp<HeroBannerCtaSize>;
};

export type ProductDetailsContent = {
  title: TextConfig;
  brand: {
    show: boolean;
    style: TextConfig;
  };
  price: {
    format: {
      showUnit: boolean;
      showCurrency: boolean;
      unitSeparator: '/' | 'per' | '.';
    };
    style?: {
      color: TextConfig;
      unitColor: TextConfig;
    };
  };
  ratings: {
    show: boolean;
    ratingType: 'stars' | 'numeral';
    color: ColorType;
    style?: TextConfig;
  };
  stock: {
    show: boolean;
    showExactCount: boolean;
  };
  expirationDate: {
    show: boolean;
    style: TextConfig;
  };
  description: {
    show: boolean;
    style: TextConfig;
  };
  notes: {
    show: boolean;
    layout: 'list' | 'accordion';
    heading: string;
    style: TextConfig;
  };
  showTags: boolean;
  showCollections: boolean;
};

export type ThumbPos = 'bottom' | 'left' | 'none';

export type ProductDetailsGallery = {
  aspectRatio: ResponsiveProp<AspectRatioValue>;
  fit: MediaFit;
  thumbnailPosition: ResponsiveProp<ThumbPos>;
  enableZoom: boolean;
  borderRadius?: number;
};

export type ProductDetailsConfig = {
  layout: ResponsiveProp<'split' | 'stacked'>;
  mediaPosition: 'left' | 'right';
  splitRatio: ResponsiveProp<'40:60' | '50:50' | '60:40'>;
  gap: ResponsiveProp<number>;
  stickyDetails: boolean;

  gallery: ProductDetailsGallery;

  content: ProductDetailsContent;

  actions: {
    showQuantitySelector: boolean;
    itemNote: {
      show: boolean;
      placeholder?: string;
    };
    addToCartCta: ProductDetailsActionButtonConfig;
    preOrderCta?: ProductDetailsActionButtonConfig & {
      show: boolean;
    };
  };
} & BoxStyleConfig;

export interface ProductDetailsCommerceComponent extends BaseCommerceComponent<ProductDetailsConfig> {
  componentType: 'PRODUCT_DETAILS';
}

export interface UpdateProductDetailsCommerceComponent extends UpdateBaseCommerceComponent<ProductDetailsConfig> {
  componentType: 'PRODUCT_DETAILS';
}

export interface CreateProductDetailsCommerceComponent extends CreateBaseCommerceComponent<ProductDetailsConfig> {
  componentType: 'PRODUCT_DETAILS';
}
