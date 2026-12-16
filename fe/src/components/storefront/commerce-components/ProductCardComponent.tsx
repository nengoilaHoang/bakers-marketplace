import ImagePlaceholder from '@/components/ui/ImagePlaceholder';
import { useOptionalRepeaterItem } from '@/hooks/storefront/RepeaterItemContextProvider';
import { useOptionalStorefrontRenderContext } from '@/hooks/storefront/useStorefrontRenderContext';
import { cn } from '@/lib/cn';
import {
  DYNAMIC_PLACEHOLDER_REGEX,
  TOKEN_ALLOW_LIST,
} from '@/types/layout-component';
import {
  ProductCardBodyItem,
  ProductCardCommerceComponent,
} from '@/types/layout-component/commerce-component';
import { useFormat } from '@/utils/format';
import {
  formatUnitSuffix,
  getAspectRatio,
  getImageScaleClass,
  getTextStyle,
} from '@/utils/layoutClasses';
import { useFormatter, useTranslations } from 'next-intl';
import Image from 'next/image';
import Link from 'next/link';
import { useCallback } from 'react';
import CanvasNodeWrapper from '../canvas/CanvasNodeWrapper';
import { NodeRendererMode } from '../NodeRenderer';
import StarRating from './StarRating';

type ProductCardComponentProps = {
  component: ProductCardCommerceComponent;
  sourceParentId?: string;
  sourceSlot?: number;
  mode: NodeRendererMode;
};

const ProductCardComponent = ({
  component,
  sourceParentId,
  sourceSlot,
  mode,
}: ProductCardComponentProps) => {
  const t = useTranslations('storefront.product');
  const repeaterCtx = useOptionalRepeaterItem();
  const renderCtx = useOptionalStorefrontRenderContext();
  const product = repeaterCtx?.item;
  const { config } = component;
  const { thumbnail } = config;
  const isActive = mode === NodeRendererMode.Active;
  const productHref =
    isActive && renderCtx?.basePath && product?.slug
      ? `${renderCtx.basePath}/products/${encodeURIComponent(product.slug)}`
      : null;

  const dynamicPlaceholderResolver = useCallback(
    (value: string) => {
      if (!product) return value;

      let newValue = value;
      const matches = Array.from(value.matchAll(DYNAMIC_PLACEHOLDER_REGEX));
      for (const match of matches) {
        const extracted = match[1];
        if (!TOKEN_ALLOW_LIST.test(extracted)) {
          return value;
        }
        const segments = extracted.split('.').filter(Boolean);
        let current: unknown = { product };
        for (const segment of segments) {
          if (typeof current !== 'object' || current === null) {
            break;
          }
          current = (current as Record<string, unknown>)[segment];
        }
        newValue = newValue.replace(match[0], String(current));
      }

      return newValue;
    },
    [product],
  );

  const aspectRatio = getAspectRatio(thumbnail.ratio);
  const isAutoRatio = !aspectRatio || aspectRatio === 'auto';
  const resolvedThumbnailUrl = dynamicPlaceholderResolver(thumbnail.url);
  // Sản phẩm chưa có ảnh (hoặc token chưa thay được) thì hiện khung giữ chỗ thay vì ảnh hỏng.
  const hasThumbnail = /^(https?:\/\/|\/)/.test(resolvedThumbnailUrl);

  const cardBody = (
    <div className='flex flex-col w-full'>
      {!hasThumbnail ? (
        <div
          style={isAutoRatio ? undefined : { aspectRatio }}
          className={cn('w-full shrink-0', isAutoRatio && 'aspect-square')}
        >
          <ImagePlaceholder
            label={t('imagePlaceholder')}
            className='size-full'
          />
        </div>
      ) : isAutoRatio ? (
        <Image
          unoptimized={true}
          src={resolvedThumbnailUrl}
          alt={t('thumbnailAlt')}
          width={600}
          height={400}
          preload
          sizes='100vw'
          className={cn(
            'w-full h-auto shrink-0',
            getImageScaleClass(thumbnail.fit),
          )}
        />
      ) : (
        <div
          style={{ aspectRatio }}
          className='relative w-full shrink-0 overflow-hidden'
        >
          <Image
            unoptimized={true}
            src={resolvedThumbnailUrl}
            alt={t('thumbnailAlt')}
            fill
            preload
            sizes='100vw'
            className={cn('size-full', getImageScaleClass(thumbnail.fit))}
          />
        </div>
      )}
      <ProductCardSimpleLayout
        config={config}
        resolver={dynamicPlaceholderResolver}
      />
    </div>
  );

  return (
    <CanvasNodeWrapper
      mode={mode}
      component={component}
      sourceParentId={sourceParentId}
      sourceSlot={sourceSlot}
    >
      {productHref ? (
        <Link
          href={productHref}
          className='block w-full cursor-pointer transition-opacity hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink'
        >
          {cardBody}
        </Link>
      ) : (
        cardBody
      )}
    </CanvasNodeWrapper>
  );
};

const ProductCardSimpleLayout = ({
  config,
  resolver,
}: {
  config: ProductCardCommerceComponent['config'];
  resolver: (value: string) => unknown;
}) => {
  const t = useTranslations('storefront.product');
  const { formatMoney } = useFormat();
  const formatter = useFormatter();
  const { content } = config;
  const { header, body } = content;
  const { title, subtitle } = header;

  const renderBodyItem = (item: ProductCardBodyItem, index: number) => {
    switch (item.type) {
      case 'description': {
        const [alignClass, style] = getTextStyle(item.style);
        return (
          <p
            key={index}
            className={`w-full ${alignClass}`.trim()}
            style={style}
          >
            {String(resolver(item.value))}
          </p>
        );
      }

      case 'ratings': {
        const resolvedValue = resolver(item.value);

        if (item.ratingType === 'stars') {
          return (
            <div key={index} className='w-full'>
              <StarRating rating={Number(resolvedValue)} color={item.color} />
            </div>
          );
        }

        const [alignClass, style] = getTextStyle(item.style);
        return (
          <div key={index} className={`w-full ${alignClass}`.trim()}>
            <span style={style}>{String(resolvedValue)}</span>
          </div>
        );
      }

      case 'priceTag': {
        const priceConfig = item.style?.color;
        const unitConfig = item.style?.unitColor;
        const [priceAlignClass, priceStyle] = priceConfig
          ? getTextStyle(priceConfig)
          : ['', undefined];
        const [, unitStyle] = unitConfig
          ? getTextStyle(unitConfig)
          : ['', undefined];

        const rawPrice = resolver(item.value);
        const numericPrice = Number(rawPrice);
        const resolvedCurrency = String(resolver(item.currency) || 'VND');
        const formattedPrice = Number.isFinite(numericPrice)
          ? item.format.showCurrency
            ? formatMoney(numericPrice, resolvedCurrency)
            : formatter.number(numericPrice)
          : `${item.format.showCurrency ? `${resolvedCurrency} ` : ''}${String(rawPrice)}`;

        // "/kg" sits right after the price; "per kg" and "· kg" need a space
        const unitGapClass =
          item.format.unitSeparator === '/' ? 'gap-x-0' : 'gap-x-1';

        return (
          <div
            key={index}
            className={`flex w-full flex-wrap items-baseline gap-y-1 ${unitGapClass} ${priceAlignClass}`.trim()}
            style={priceStyle}
          >
            <span>{formattedPrice}</span>
            {item.format.showUnit && item.unit && (
              <span style={unitStyle}>
                {formatUnitSuffix(
                  item.format.unitSeparator,
                  String(resolver(item.unit)),
                  (unit) => t('perUnit', { unit }),
                )}
              </span>
            )}
          </div>
        );
      }

      default:
        return null;
    }
  };

  const [titleAlignClass, titleStyle] = getTextStyle(title);
  const [subtitleAlignClass, subtitleStyle] = subtitle
    ? getTextStyle(subtitle)
    : ['', undefined];

  return (
    <>
      <div className='flex flex-col w-full'>
        <h2 className={titleAlignClass} style={titleStyle}>
          {String(resolver(title.value))}
        </h2>
        {subtitle && (
          <h3 className={subtitleAlignClass} style={subtitleStyle}>
            {String(resolver(subtitle.value))}
          </h3>
        )}
      </div>
      <div className='flex flex-col w-full'>
        {body.map((item, index) => renderBodyItem(item, index))}
      </div>
    </>
  );
};

export default ProductCardComponent;
