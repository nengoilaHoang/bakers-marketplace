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
import {
  getAspectRatio,
  getImageScaleClass,
  getTextStyle,
} from '@/utils/layoutClasses';
import Image from 'next/image';
import Link from 'next/link';
import { CSSProperties, useCallback } from 'react';
import CanvasNodeWrapper from '../canvas/CanvasNodeWrapper';
import { NodeRendererMode } from '../NodeRenderer';
import ImagePlaceholder from '@/components/ui/ImagePlaceholder';
import StarRating from './StarRating';
import { formatMoney, formatUnitSeparator } from '@/utils/format';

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
  const repeaterCtx = useOptionalRepeaterItem();
  const renderCtx = useOptionalStorefrontRenderContext();
  const product = repeaterCtx?.item;
  // On the live store a card opens the product's page in this storefront.
  const productHref =
    mode === NodeRendererMode.Active && renderCtx && product?.slug
      ? `${renderCtx.basePath}/products/${encodeURIComponent(product.slug)}`
      : undefined;
  const { config } = component;
  const { thumbnail } = config;


  const dynamicPlaceholderResolver = useCallback(
    (value: string) => {
      if (!product) return value;
      const source = { product };
      return value.replace(DYNAMIC_PLACEHOLDER_REGEX, (raw, path: string) => {
        if (!TOKEN_ALLOW_LIST.test(path)) return raw;
        let current: unknown = source;
        for (const segment of path.split('.')) {
          if (typeof current !== 'object' || current === null) {
            current = undefined;
            break;
          }
          current = (current as Record<string, unknown>)[segment];
        }
        // Missing or empty data (no tags, no description…) renders as nothing.
        if (current === null || current === undefined) return '';
        if (typeof current === 'object') return '';
        return String(current);
      });
    },
    [product],
  );

  const aspectRatio = getAspectRatio(thumbnail.ratio);
  const isAutoRatio = !aspectRatio || aspectRatio === 'auto';
  const resolvedThumbnailUrl = dynamicPlaceholderResolver(thumbnail.url);
  // Sản phẩm chưa có ảnh (hoặc token chưa thay được) thì hiện khung giữ chỗ thay vì ảnh hỏng.
  const hasThumbnail = /^(https?:\/\/|\/)/.test(resolvedThumbnailUrl);

  return (
    <CanvasNodeWrapper
      mode={mode}
      component={component}
      sourceParentId={sourceParentId}
      sourceSlot={sourceSlot}
      // Clip the thumbnail to the card's border radius.
      className='overflow-hidden'
    >
      <ProductCardBody href={productHref} label={product?.title}>
        {!hasThumbnail ? (
          <div
            style={isAutoRatio ? undefined : { aspectRatio }}
            className={cn('w-full shrink-0', isAutoRatio && 'aspect-square')}
          >
            <ImagePlaceholder label='Ảnh sản phẩm' className='size-full' />
          </div>
        ) : isAutoRatio ? (
          <Image
            unoptimized={true}
            src={resolvedThumbnailUrl}
            alt='Thumbnail Image'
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
              alt='Thumbnail Image'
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
      </ProductCardBody>
    </CanvasNodeWrapper>
  );
};

const ProductCardBody = ({
  href,
  label,
  children,
}: {
  href?: string;
  label?: string;
  children: React.ReactNode;
}) =>
  href ? (
    <Link
      href={href}
      aria-label={label}
      className='flex flex-col w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--color-primary)'
    >
      {children}
    </Link>
  ) : (
    <div className='flex flex-col w-full'>{children}</div>
  );

const ProductCardSimpleLayout = ({
  config,
  resolver,
}: {
  config: ProductCardCommerceComponent['config'];
  resolver: (value: string) => unknown;
}) => {
  const { content } = config;
  const { header, body } = content;
  const { title, subtitle } = header;

  const renderBodyItem = (item: ProductCardBodyItem, index: number) => {
    switch (item.type) {
      case 'description': {
        return (
          <p key={index} className='w-full' style={getTextStyle(item.style)}>
            {String(resolver(item.value))}
          </p>
        );
      }

      case 'ratings': {
        const resolvedValue = resolver(item.value);

        return (
          <div key={index} className='w-full'>
            {item.ratingType === 'stars' ? (
              <StarRating rating={Number(resolvedValue)} color={item.color} />
            ) : (
              <span style={getTextStyle(item.style)}>
                {String(resolvedValue)}
              </span>
            )}
          </div>
        );
      }

      case 'priceTag': {
        const priceConfig = item.style?.color;
        const unitConfig = item.style?.unitColor;
        const priceStyle: CSSProperties | undefined = priceConfig
          ? getTextStyle(priceConfig)
          : undefined;
        const unitStyle: CSSProperties | undefined = unitConfig
          ? getTextStyle(unitConfig)
          : undefined;

        const separator = formatUnitSeparator(item.format.unitSeparator);
        const rawPrice = resolver(item.value);
        const priceNumber = Number(rawPrice);
        const currency = String(resolver(item.currency) ?? '');
        let priceText = String(rawPrice ?? '');
        if (priceText.trim() !== '' && Number.isFinite(priceNumber)) {
          priceText = item.format.showCurrency
            ? formatMoney(priceNumber, currency)
            : priceNumber.toLocaleString('vi-VN');
        } else if (item.format.showCurrency && currency) {
          priceText = `${priceText} ${currency}`;
        }

        return (
          <div key={index} className='w-full' style={priceStyle}>
            <span>{priceText}</span>
            {item.format.showUnit && item.unit && (
              <span style={unitStyle}>
                {separator}
                {String(resolver(item.unit))}
              </span>
            )}
          </div>
        );
      }

      default:
        return null;
    }
  };

  return (
    <>
      <div className='flex flex-col w-full'>
        <h2 style={getTextStyle(title)}>{String(resolver(title.value))}</h2>
        {subtitle && (
          <h3 style={getTextStyle(subtitle)}>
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
