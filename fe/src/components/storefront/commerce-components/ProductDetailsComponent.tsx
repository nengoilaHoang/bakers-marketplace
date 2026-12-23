import Icon from '@/components/ui/Icon';
import { useOptionalProductDetails } from '@/hooks/storefront/ProductDetailsContextProvider';
import { addToCart, useCart } from '@/hooks/useCart';
import { cn } from '@/lib/cn';
import {
  ProductDetailsCommerceComponent,
  ProductDetailsConfig,
  ProductDetailsContent,
  ProductDetailsGallery as ProductDetailsGalleryConfig,
  ThumbPos,
} from '@/types/layout-component/commerce-component';
import type { Product } from '@/types/product';
import { useFormat } from '@/utils/format';
import {
  formatUnitSuffix,
  getAspectRatio,
  getBorderRadiusStyle,
  getImageScaleClass,
  getTextStyle,
} from '@/utils/layoutClasses';
import { toCartItem } from '@/utils/shop';
import { useFormatter, useTranslations } from 'next-intl';
import Image from 'next/image';
import React, {
  CSSProperties,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import CanvasNodeWrapper from '../canvas/CanvasNodeWrapper';
import { useSampleProductSource } from '../config-sections/product-card/sampleProductSource';
import { ButtonBase } from '../leaf-components/button/ButtonComponent';
import { NodeRendererMode } from '../NodeRenderer';
import StarRating from './StarRating';

type ProductDetailsComponentProps = {
  component: ProductDetailsCommerceComponent;
  sourceParentId?: string;
  sourceSlot?: number;
  mode: NodeRendererMode;
};

const TRACKS: Record<'40:60' | '50:50' | '60:40', string> = {
  '40:60': 'minmax(0, 2fr) minmax(0, 3fr)',
  '50:50': 'minmax(0, 1fr) minmax(0, 1fr)',
  '60:40': 'minmax(0, 60%) minmax(0, 40%)',
};

const ProductDetailsComponent = ({
  component,
  sourceParentId,
  sourceSlot,
  mode,
}: ProductDetailsComponentProps) => {
  const isEditMode = mode === NodeRendererMode.Editor;
  const productCtx = useOptionalProductDetails();
  const sampleSource = useSampleProductSource();
  const product =
    mode === NodeRendererMode.Editor
      ? sampleSource.product
      : (productCtx?.product ?? sampleSource.product);
  const { config } = component;
  const {
    gallery: galleryConfig,
    content,
    actions,
    layout,
    mediaPosition,
    splitRatio,
    gap,
    stickyDetails,
  } = config;

  const layoutDesktop = layout.desktop ?? 'split';
  const layoutTablet = layout.tablet ?? layoutDesktop;
  const layoutMobile = layout.mobile ?? layoutTablet;

  const ratioDesktop = splitRatio.desktop ?? '50:50';
  const ratioTablet = splitRatio.tablet ?? ratioDesktop;
  const ratioMobile = splitRatio.mobile ?? ratioTablet;

  const gridStyle = {
    '--cols-desktop':
      layoutDesktop === 'stacked' ? 'minmax(0, 1fr)' : TRACKS[ratioDesktop],
    '--cols-tablet':
      layoutTablet === 'stacked' ? 'minmax(0, 1fr)' : TRACKS[ratioTablet],
    '--cols-mobile':
      layoutMobile === 'stacked' ? 'minmax(0, 1fr)' : TRACKS[ratioMobile],
    '--gap-desktop': `${gap.desktop ?? 32}px`,
    '--gap-tablet': `${gap.tablet ?? gap.desktop ?? 24}px`,
    '--gap-mobile': `${gap.mobile ?? gap.tablet ?? gap.desktop ?? 16}px`,
  } as CSSProperties;

  const mediaClass = cn(
    layoutMobile === 'split' && mediaPosition === 'right'
      ? 'col-start-2 row-start-1'
      : 'col-start-1 row-start-auto',
    layoutTablet === 'split' && mediaPosition === 'right'
      ? 'md:col-start-2 md:row-start-1'
      : 'md:col-start-1 md:row-start-auto',
    layoutDesktop === 'split' && mediaPosition === 'right'
      ? 'lg:col-start-2 lg:row-start-1'
      : 'lg:col-start-1 lg:row-start-auto',
  );

  const detailsClass = cn(
    layoutMobile === 'split' && mediaPosition === 'right'
      ? 'col-start-1 row-start-1'
      : 'col-start-auto row-start-auto',
    layoutTablet === 'split' && mediaPosition === 'right'
      ? 'md:col-start-1 md:row-start-1'
      : 'md:col-start-auto md:row-start-auto',
    layoutDesktop === 'split' && mediaPosition === 'right'
      ? 'lg:col-start-1 lg:row-start-1'
      : 'lg:col-start-auto lg:row-start-auto',
    stickyDetails && layoutMobile === 'split' && 'sticky top-6 self-start',
    stickyDetails &&
      layoutTablet === 'split' &&
      'md:sticky md:top-6 md:self-start',
    stickyDetails &&
      layoutDesktop === 'split' &&
      'lg:sticky lg:top-6 lg:self-start',
  );

  return (
    <CanvasNodeWrapper
      mode={mode}
      component={component}
      sourceParentId={sourceParentId}
      sourceSlot={sourceSlot}
    >
      <div
        className={cn(
          'grid w-full',
          'grid-cols-(--cols-mobile) md:grid-cols-(--cols-tablet) lg:grid-cols-(--cols-desktop)',
          'gap-(--gap-mobile) md:gap-(--gap-tablet) lg:gap-(--gap-desktop)',
        )}
        style={gridStyle}
      >
        {!isEditMode && productCtx?.isLoading ? (
          <>
            <div className='aspect-square w-full animate-pulse rounded-control bg-surface-soft' />
            <div className='flex flex-col gap-3'>
              <div className='h-8 w-2/3 animate-pulse rounded bg-surface-soft' />
              <div className='h-6 w-1/3 animate-pulse rounded bg-surface-soft' />
              <div className='h-24 w-full animate-pulse rounded bg-surface-soft' />
            </div>
          </>
        ) : !isEditMode && productCtx?.error ? (
          <p className='col-span-full text-caption text-danger'>
            {productCtx.error}
          </p>
        ) : (
          <>
            <div className={mediaClass}>
              <ProductDetailsGallery
                gallery={product.media.map((item) => item.url).filter(Boolean)}
                config={galleryConfig}
              />
            </div>
            <div className={cn('flex flex-col gap-5', detailsClass)}>
              <ProductDetailsContentBlock product={product} content={content} />
              <ProductDetailsActions
                product={product}
                actions={actions}
                mode={mode}
              />
            </div>
          </>
        )}
      </div>
    </CanvasNodeWrapper>
  );
};

const WRAPPER_CLASSES: Record<
  'mobile' | 'tablet' | 'desktop',
  Record<ThumbPos, string>
> = {
  mobile: {
    bottom: 'flex flex-col gap-3',
    left: 'flex flex-row-reverse items-start gap-3',
    none: 'flex flex-col',
  },
  tablet: {
    bottom: 'md:flex-col',
    left: 'md:flex-row-reverse md:items-start',
    none: 'md:flex-col',
  },
  desktop: {
    bottom: 'lg:flex-col',
    left: 'lg:flex-row-reverse lg:items-start',
    none: 'lg:flex-col',
  },
};

const THUMB_CLASSES: Record<
  'mobile' | 'tablet' | 'desktop',
  Record<ThumbPos, string>
> = {
  mobile: {
    bottom: 'flex flex-row gap-2 overflow-x-auto w-full',
    left: 'flex flex-col gap-2 overflow-y-auto w-16 shrink-0',
    none: 'hidden',
  },
  tablet: {
    bottom:
      'md:flex md:flex-row md:overflow-x-auto md:overflow-y-visible md:w-full',
    left: 'md:flex md:flex-col md:overflow-y-auto md:overflow-x-visible md:w-16 md:shrink-0',
    none: 'md:hidden',
  },
  desktop: {
    bottom:
      'lg:flex lg:flex-row lg:overflow-x-auto lg:overflow-y-visible lg:w-full',
    left: 'lg:flex lg:flex-col lg:overflow-y-auto lg:overflow-x-visible lg:w-16 lg:shrink-0',
    none: 'lg:hidden',
  },
};

const LENS_SIZE = 140;
const ZOOM_LEVEL = 2.5;

const ProductDetailsGallery = ({
  gallery,
  config,
}: {
  gallery: string[];
  config: ProductDetailsGalleryConfig;
}) => {
  const { aspectRatio, fit, thumbnailPosition, enableZoom, borderRadius } =
    config;

  const containerRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [zoomState, setZoomState] = useState<{
    x: number;
    y: number;
    width: number;
    height: number;
  } | null>(null);

  const aspectRatioDesktop = getAspectRatio(aspectRatio.desktop);
  const aspectRatioTablet = getAspectRatio(
    aspectRatio.tablet ?? aspectRatio.desktop,
  );
  const aspectRatioMobile = getAspectRatio(
    aspectRatio.mobile ?? aspectRatio.tablet ?? aspectRatio.desktop,
  );

  const style = {
    '--aspect-ratio-mobile': aspectRatioMobile,
    '--aspect-ratio-tablet': aspectRatioTablet,
    '--aspect-ratio-desktop': aspectRatioDesktop,
  } as CSSProperties;

  const imageScaleClassName = getImageScaleClass(fit);
  const borderRadiusStyle = getBorderRadiusStyle(borderRadius);

  const posDesktop = thumbnailPosition.desktop ?? 'bottom';
  const posTablet = thumbnailPosition.tablet ?? posDesktop;
  const posMobile = thumbnailPosition.mobile ?? posTablet;

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!enableZoom) return;
      const rect = e.currentTarget.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const x = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
      const y = Math.max(0, Math.min(e.clientY - rect.top, rect.height));

      setZoomState({
        x,
        y,
        width: rect.width,
        height: rect.height,
      });
    },
    [enableZoom],
  );

  const handlePointerLeave = useCallback(() => {
    setZoomState(null);
  }, []);

  const isZooming = Boolean(zoomState);

  useEffect(() => {
    if (!isZooming) return;

    const ownerDoc = containerRef.current?.ownerDocument ?? document;
    const ownerWin = ownerDoc.defaultView ?? window;

    const clearIfOutside = (e: PointerEvent) => {
      const rect = containerRef.current?.getBoundingClientRect();
      if (
        !rect ||
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      ) {
        setZoomState(null);
      }
    };

    const clearZoom = () => setZoomState(null);

    ownerWin.addEventListener('pointermove', clearIfOutside, { passive: true });
    ownerWin.addEventListener('blur', clearZoom);
    ownerDoc.addEventListener('mouseleave', clearZoom);

    if (ownerWin !== window) {
      window.addEventListener('pointermove', clearZoom, { passive: true });
      window.addEventListener('blur', clearZoom);
    }

    return () => {
      ownerWin.removeEventListener('pointermove', clearIfOutside);
      ownerWin.removeEventListener('blur', clearZoom);
      ownerDoc.removeEventListener('mouseleave', clearZoom);

      if (ownerWin !== window) {
        window.removeEventListener('pointermove', clearZoom);
        window.removeEventListener('blur', clearZoom);
      }
    };
  }, [isZooming]);

  const activeImage = gallery[activeIndex];

  return (
    <div
      className={cn(
        'w-full h-full',
        WRAPPER_CLASSES.mobile[posMobile],
        WRAPPER_CLASSES.tablet[posTablet],
        WRAPPER_CLASSES.desktop[posDesktop],
      )}
      style={style}
    >
      <div
        ref={containerRef}
        onPointerEnter={handlePointerMove}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onPointerCancel={handlePointerLeave}
        className={cn(
          'relative min-w-0 flex-1 overflow-hidden',
          'aspect-(--aspect-ratio-mobile) md:aspect-(--aspect-ratio-tablet) lg:aspect-(--aspect-ratio-desktop)',
        )}
        style={borderRadiusStyle}
      >
        {activeImage ? (
          <>
            <Image
              unoptimized
              fill
              src={activeImage}
              alt={activeImage}
              sizes='(max-width: 768px) 100vw, 50vw'
              className={cn(
                'size-full transition-transform duration-300',
                imageScaleClassName,
              )}
            />
            {enableZoom && zoomState && (
              <div
                aria-hidden='true'
                className='pointer-events-none absolute top-0 left-0 z-10 overflow-hidden rounded-full border-2 border-ink bg-page shadow-raised'
                style={{
                  width: `${LENS_SIZE}px`,
                  height: `${LENS_SIZE}px`,
                  transform: `translate3d(${zoomState.x - LENS_SIZE / 2}px, ${zoomState.y - LENS_SIZE / 2}px, 0)`,
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={activeImage}
                  alt=''
                  className={cn('max-w-none', imageScaleClassName)}
                  style={{
                    width: `${zoomState.width * ZOOM_LEVEL}px`,
                    height: `${zoomState.height * ZOOM_LEVEL}px`,
                    transform: `translate3d(${-(zoomState.x * ZOOM_LEVEL - LENS_SIZE / 2)}px, ${-(zoomState.y * ZOOM_LEVEL - LENS_SIZE / 2)}px, 0)`,
                  }}
                />
              </div>
            )}
          </>
        ) : (
          <div className='grid size-full place-items-center bg-surface-soft text-ink-subtle'>
            <Icon name='image' className='size-10' />
          </div>
        )}
      </div>
      <div
        className={cn(
          THUMB_CLASSES.mobile[posMobile],
          THUMB_CLASSES.tablet[posTablet],
          THUMB_CLASSES.desktop[posDesktop],
        )}
      >
        {gallery.map((item, idx) => (
          <button
            key={item}
            type='button'
            onClick={() => setActiveIndex(idx)}
            style={borderRadiusStyle}
            className={cn(
              'relative size-16 shrink-0 overflow-hidden border',
              idx === activeIndex ? 'border-ink' : 'border-transparent',
            )}
          >
            <Image
              unoptimized
              fill
              src={item}
              alt={item}
              sizes='64px'
              className={cn('size-full', imageScaleClassName)}
            />
          </button>
        ))}
      </div>
    </div>
  );
};

const ProductDetailsContentBlock = ({
  product,
  content,
}: {
  product: Product;
  content: ProductDetailsContent;
}) => {
  const t = useTranslations('storefront.product');
  const { formatDate, formatMoney } = useFormat();
  const formatter = useFormatter();
  const stockCount = product.stock?.stock ?? 0;
  const ratingValue = (product as Product & { rating?: number }).rating ?? 5;
  const formattedPrice = content.price.format.showCurrency
    ? formatMoney(product.unitPrice, product.currency)
    : formatter.number(Number(product.unitPrice));
  const expirationLabel = formatDate(product.expirationDate);
  const [brandAlignClass, brandStyle] = getTextStyle(content.brand.style);
  const [titleAlignClass, titleStyle] = getTextStyle(content.title);
  const [, ratingsStyle] = content.ratings.style
    ? getTextStyle(content.ratings.style)
    : ['', { color: content.ratings.color }];
  const [, priceStyle] = content.price.style?.color
    ? getTextStyle(content.price.style.color)
    : ['', undefined];
  const [, unitStyle] = content.price.style?.unitColor
    ? getTextStyle(content.price.style.unitColor)
    : ['', undefined];
  const [expirationAlignClass, expirationStyle] = getTextStyle(
    content.expirationDate.style,
  );
  const [descriptionAlignClass, descriptionStyle] = getTextStyle(
    content.description.style,
  );
  const [notesAlignClass, notesStyle] = getTextStyle(content.notes.style);

  return (
    <div className='flex flex-col gap-3'>
      {content.brand.show && product.brand && (
        <p className={brandAlignClass} style={brandStyle}>
          {product.brand.name}
        </p>
      )}

      <h1 className={titleAlignClass} style={titleStyle}>
        {product.title}
      </h1>

      {content.ratings.show && (
        <div className='flex items-center gap-2'>
          {content.ratings.ratingType === 'stars' ? (
            <StarRating rating={ratingValue} color={content.ratings.color} />
          ) : (
            <span style={ratingsStyle}>
              {t('ratingOutOfFive', { rating: ratingValue.toFixed(1) })}
            </span>
          )}
        </div>
      )}

      <div
        className={cn(
          'flex flex-wrap items-baseline gap-y-1',
          // "/kg" sits right after the price; "per kg" and "· kg" need a space
          content.price.format.unitSeparator === '/' ? 'gap-x-0' : 'gap-x-1',
        )}
      >
        <span style={priceStyle} className='text-h5 font-semibold'>
          {formattedPrice}
        </span>
        {content.price.format.showUnit && product.unit && (
          <span style={unitStyle} className='text-caption text-ink-muted'>
            {formatUnitSuffix(
              content.price.format.unitSeparator,
              product.unit,
              (unit) => t('perUnit', { unit }),
            )}
          </span>
        )}
      </div>

      {content.stock.show &&
        (stockCount > 0 ? (
          <p className='inline-flex items-center gap-1.5 text-caption font-medium text-success-strong'>
            <Icon name='circle-check' className='size-4 shrink-0' />
            {t('inStock')}
            {content.stock.showExactCount
              ? ` (${stockCount} ${product.unit})`
              : ''}
          </p>
        ) : (
          <p className='inline-flex w-fit items-center gap-1.5 rounded-full border border-danger-border bg-danger-soft px-3 py-1 text-caption font-semibold text-danger-strong'>
            <Icon name='circle-alert' className='size-4 shrink-0' />
            {t('outOfStock')}
          </p>
        ))}

      {content.expirationDate.show && expirationLabel && (
        <p className={expirationAlignClass} style={expirationStyle}>
          {t('expiration', { date: expirationLabel })}
        </p>
      )}

      {content.description.show && product.description && (
        <p className={descriptionAlignClass} style={descriptionStyle}>
          {product.description}
        </p>
      )}

      {content.notes.show && product.notes.length > 0 && (
        <div className='border-t border-line pt-3'>
          {content.notes.layout === 'accordion' ? (
            <details open className='group'>
              <summary
                style={notesStyle}
                className={`cursor-pointer font-medium ${notesAlignClass}`.trim()}
              >
                {content.notes.heading}
              </summary>
              <ul className='mt-2 flex list-disc flex-col gap-1 pl-5 text-caption text-ink-muted'>
                {product.notes.map((note) => (
                  <li key={note.id}>{note.content}</li>
                ))}
              </ul>
            </details>
          ) : (
            <div>
              <p
                style={notesStyle}
                className={`font-medium ${notesAlignClass}`.trim()}
              >
                {content.notes.heading}
              </p>
              <ul className='mt-2 flex list-disc flex-col gap-1 pl-5 text-caption text-ink-muted'>
                {product.notes.map((note) => (
                  <li key={note.id}>{note.content}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {content.showTags && product.tags.length > 0 && (
        <div className='flex flex-wrap gap-1.5'>
          {product.tags.map((tag) => (
            <span
              key={tag.id}
              className='rounded-full border border-line px-2.5 py-0.5 text-meta text-ink-muted'
            >
              {tag.name}
            </span>
          ))}
        </div>
      )}

      {content.showCollections && product.collections.length > 0 && (
        <div className='flex flex-wrap gap-1.5'>
          {product.collections.map((collection) => (
            <span
              key={collection.id}
              className='rounded-media bg-surface-soft px-2.5 py-0.5 text-meta text-ink-muted'
            >
              {collection.name}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

const ProductDetailsActions = ({
  product,
  actions,
  mode,
}: {
  product: Product;
  actions: ProductDetailsConfig['actions'];
  mode: NodeRendererMode;
}) => {
  const t = useTranslations('storefront.product');
  const { items } = useCart();
  const stockCount = product.stock?.stock ?? 0;
  const inCart =
    items.find((item) => item.productId === product.id)?.quantity ?? 0;
  const canAdd = Math.max(stockCount - inCart, 0);
  const maxQty = Math.max(1, canAdd);
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState('');
  const [added, setAdded] = useState(false);
  const isActiveMode = mode === NodeRendererMode.Active;
  const isEditMode = mode === NodeRendererMode.Editor;
  // Trang thật: hết hàng, hoặc khách đã cho hết số còn lại vào giỏ -> không cho chọn số lượng nữa.
  const isSoldOut = isActiveMode && stockCount <= 0;
  const isAllInCart = isActiveMode && !isSoldOut && canAdd <= 0;
  const cannotAdd = isSoldOut || isAllInCart;

  useEffect(() => {
    if (!added) return;
    const timer = window.setTimeout(() => setAdded(false), 2500);
    return () => window.clearTimeout(timer);
  }, [added]);

  const handleAddToCart = () => {
    if (!isActiveMode || canAdd <= 0) return;

    const trimmedNote = note.trim();
    addToCart({
      ...toCartItem(product, Math.min(quantity, canAdd)),
      ...(trimmedNote ? { note: trimmedNote } : {}),
    });
    setQuantity(1);
    setAdded(true);
  };

  return (
    <div className='flex flex-col gap-3 border-t border-line pt-4'>
      {cannotAdd && (
        <p
          role='status'
          className={cn(
            'flex items-start gap-2 rounded-media border px-3 py-2.5 text-caption',
            isSoldOut
              ? 'border-danger-border bg-danger-soft text-danger-strong'
              : 'border-warning-border bg-warning-soft text-warning-strong',
          )}
        >
          <Icon name='circle-alert' className='mt-0.5 size-4 shrink-0' />
          {isSoldOut ? t('outOfStockNotice') : t('allInCartNotice')}
        </p>
      )}

      {actions.showQuantitySelector && !cannotAdd && (
        <div className='flex items-center gap-3'>
          <span className='text-caption text-ink-muted'>{t('quantity')}</span>
          <div className='inline-flex items-center rounded-media border border-line'>
            <button
              type='button'
              aria-label={t('decrease')}
              disabled={isEditMode || quantity <= 1}
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className='px-2.5 py-1 text-caption disabled:opacity-40 max-lg:size-10'
            >
              -
            </button>
            <span className='min-w-8 text-center text-caption'>{quantity}</span>
            <button
              type='button'
              aria-label={t('increase')}
              disabled={isEditMode || quantity >= maxQty}
              onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
              className='px-2.5 py-1 text-caption disabled:opacity-40 max-lg:size-10'
            >
              +
            </button>
          </div>
        </div>
      )}

      {actions.itemNote.show && !cannotAdd && (
        <input
          type='text'
          value={note}
          disabled={isEditMode}
          onChange={(event) => setNote(event.target.value)}
          placeholder={actions.itemNote.placeholder ?? t('notePlaceholder')}
          className='w-full rounded-media border border-line bg-page px-3 py-2 text-caption text-ink outline-none focus:border-ink disabled:opacity-60'
        />
      )}

      <div className='flex flex-wrap gap-3'>
        <ButtonBase
          config={
            isSoldOut
              ? { ...actions.addToCartButton, label: t('outOfStock') }
              : actions.addToCartButton
          }
          mode={mode}
          disabled={isEditMode || cannotAdd}
          onClick={handleAddToCart}
        />

        {actions.preOrderButton && (
          <ButtonBase
            config={actions.preOrderButton}
            mode={mode}
            disabled={isEditMode}
          />
        )}
      </div>

      {added && (
        <p className='text-meta font-medium text-success-strong'>{t('added')}</p>
      )}
    </div>
  );
};

export default ProductDetailsComponent;
