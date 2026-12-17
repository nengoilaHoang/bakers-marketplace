// types/layout-component/commerce-component/commerce-component.ts
import {
    BaseLayoutComponent,
    BaseLayoutComponentConfig,
    CreateBaseLayoutComponent,
    UpdateBaseLayoutComponent,
} from '..';
import {
    CreateHeroBannerCommerceComponent,
    HeroBannerCommerceComponent,
    UpdateHeroBannerCommerceComponent,
} from './hero-banner';
import {
    CreateProductCardCommerceComponent,
    ProductCardCommerceComponent,
    UpdateProductCardCommerceComponent,
} from './product-card';
import {
    CreateProductDetailsCommerceComponent,
    ProductDetailsCommerceComponent,
    UpdateProductDetailsCommerceComponent,
} from './product-details';

export type CommerceComponentType =
  | 'HERO_BANNER'
  | 'IMAGE_BANNER'
  | 'PRODUCT_CARD'
  | 'PRODUCT_DETAILS'
  | 'REVIEW_GRID'
  | 'CONTACT_FORM'
  | 'FAQ';

export interface BaseCommerceComponent<
  TConfig = unknown,
> extends BaseLayoutComponent<BaseLayoutComponentConfig<TConfig>> {
  componentCategory: 'COMMERCE';
  componentType: CommerceComponentType;
}

export interface UpdateBaseCommerceComponent<
  TConfig = unknown,
> extends UpdateBaseLayoutComponent<BaseLayoutComponentConfig<TConfig>> {
  componentCategory: 'COMMERCE';
  componentType: CommerceComponentType;
}

export interface CreateBaseCommerceComponent<
  TConfig = unknown,
> extends CreateBaseLayoutComponent<BaseLayoutComponentConfig<TConfig>> {
  componentCategory: 'COMMERCE';
  componentType: CommerceComponentType;
}

export type CommerceComponent =
  | ProductCardCommerceComponent
  | ProductDetailsCommerceComponent
  | HeroBannerCommerceComponent;

export type UpdateCommerceComponent =
  | UpdateProductCardCommerceComponent
  | UpdateProductDetailsCommerceComponent
  | UpdateHeroBannerCommerceComponent;

export type CreateCommerceComponent =
  | CreateProductCardCommerceComponent
  | CreateProductDetailsCommerceComponent
  | CreateHeroBannerCommerceComponent;
