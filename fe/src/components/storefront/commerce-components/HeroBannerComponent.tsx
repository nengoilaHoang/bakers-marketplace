import { cn } from '@/lib/cn';
import { PaddingType, ResponsiveProp } from '@/types/layout-component';
import {
  HeroBannerCommerceComponent,
  HeroBannerContentPosition,
} from '@/types/layout-component/commerce-component';
import {
  getAspectRatio,
  getDimensionStyle,
  getImageScaleClass,
  getTextStyle,
  HERO_POSITION_CLASSES,
  HERO_TYPOGRAPHY_PRESETS,
  resolveColorValue,
} from '@/utils/layoutClasses';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { CSSProperties, useMemo } from 'react';
import { NodeRendererMode } from '../NodeRenderer';
import CanvasNodeWrapper from '../canvas/CanvasNodeWrapper';
import { ButtonBase } from '../leaf-components/button/ButtonComponent';

const getFocalPointStyle = (focalPoint: {
  x: number;
  y: number;
}): CSSProperties => {
  const { x, y } = focalPoint;
  return {
    objectPosition: `${x * 100}% ${y * 100}%`,
  };
};

// Same lengths as PADDING_MAP's pt-0 / pt-2 / pt-4 / pt-8
const paddingLength = (padding?: PaddingType): string => {
  if (padding === undefined || padding === 'none') return '0px';
  if (typeof padding === 'number') return `${padding}px`;
  return { sm: '0.5rem', md: '1rem', lg: '2rem' }[padding];
};

type HeroBannerProps = {
  component: HeroBannerCommerceComponent;
  sourceParentId?: string;
  sourceSlot?: number;
  mode: NodeRendererMode;
};

const HeroBannerComponent = ({
  component,
  sourceParentId,
  sourceSlot,
  mode,
}: HeroBannerProps) => {
  const t = useTranslations('storefront.render');
  const isEditor = mode === NodeRendererMode.Editor;
  const { config } = component;
  const {
    aspect,
    fit,
    focalPoint,
    mediaType,
    mobileMediaUrl,
    desktopMediaUrl,
    altText,
    eyebrow,
    title,
    subtitle,
    contentPosition,
    contentSize,
    overlay,
    primaryCta,
    secondaryCta,
    ctaPosition,
  } = config;

  const contentPositionClasses = useMemo(() => {
    const getHeroBannerPositionClasses = (
      contentPosition?: ResponsiveProp<HeroBannerContentPosition>,
    ): string => {
      const desktopPos = contentPosition?.desktop ?? 'middle-center';
      const tabletPos = contentPosition?.tablet ?? desktopPos;
      const mobilePos = contentPosition?.mobile ?? tabletPos;

      return [
        HERO_POSITION_CLASSES.desktop[desktopPos],
        HERO_POSITION_CLASSES.tablet[tabletPos],
        HERO_POSITION_CLASSES.mobile[mobilePos],
      ].join(' ');
    };

    return getHeroBannerPositionClasses(contentPosition);
  }, [contentPosition]);

  const contentSizeClasses = useMemo(
    () => HERO_TYPOGRAPHY_PRESETS[contentSize ?? 'large'],
    [contentSize],
  );

  const ctaPositionClasses = useMemo(() => {
    const getHeroBannerCtaPositionClasses = (
      ctaPosition?: ResponsiveProp<HeroBannerContentPosition>,
    ): string => {
      const desktopPos = ctaPosition?.desktop ?? 'middle-center';
      const tabletPos = ctaPosition?.tablet ?? desktopPos;
      const mobilePos = ctaPosition?.mobile ?? tabletPos;

      return [
        HERO_POSITION_CLASSES.desktop[desktopPos],
        HERO_POSITION_CLASSES.tablet[tabletPos],
        HERO_POSITION_CLASSES.mobile[mobilePos],
      ].join(' ');
    };
    return getHeroBannerCtaPositionClasses(ctaPosition);
  }, [ctaPosition]);

  const { mobileRatio, tabletRatio, desktopRatio } = useMemo(() => {
    const desktop = aspect ? getAspectRatio(aspect.desktop) || 'auto' : 'auto';
    const tablet = aspect?.tablet
      ? getAspectRatio(aspect.tablet) || desktop
      : desktop;
    const mobile = aspect?.mobile
      ? getAspectRatio(aspect.mobile) || tablet
      : tablet;

    return {
      mobileRatio: mobile,
      tabletRatio: tablet,
      desktopRatio: desktop,
    };
  }, [aspect]);

  const isMobileAuto = mobileRatio === 'auto';
  const isTabletAuto = tabletRatio === 'auto';
  const isDesktopAuto = desktopRatio === 'auto';
  const configHeight = 'h' in config ? config.h : undefined;
  // No height set renders as auto (see resolvedHeight below), so treat it the same here:
  // otherwise an Auto aspect lays the image out absolutely and the banner collapses.
  const isHeightAuto = configHeight === undefined || configHeight === 'auto';
  const isAnyAutoWithAutoHeight =
    isHeightAuto && (isMobileAuto || isTabletAuto || isDesktopAuto);
  const hasMedia =
    mediaType === 'image' && Boolean(mobileMediaUrl || desktopMediaUrl);

  const containerClassName = useMemo(
    () =>
      cn(
        '@container relative grid grid-cols-1 grid-rows-1 overflow-hidden',
        'aspect-(--aspect-ratio-mobile) md:aspect-(--aspect-ratio-tablet) lg:aspect-(--aspect-ratio-desktop)',
        'h-(--hero-h-mobile) md:h-(--hero-h-tablet) lg:h-(--hero-h-desktop)',
        !hasMedia && isHeightAuto && isMobileAuto && 'min-h-48',
        !hasMedia && isHeightAuto && !isMobileAuto && 'min-h-0',
        !hasMedia && isHeightAuto && isTabletAuto && 'md:min-h-48',
        !hasMedia && isHeightAuto && !isTabletAuto && 'md:min-h-0',
        !hasMedia && isHeightAuto && isDesktopAuto && 'lg:min-h-48',
        !hasMedia && isHeightAuto && !isDesktopAuto && 'lg:min-h-0',
      ),
    [hasMedia, isDesktopAuto, isHeightAuto, isMobileAuto, isTabletAuto],
  );

  // With an auto height the image sits in the grid to give the banner its height. Pull it
  // out through the banner's padding so it still fills the banner edge to edge.
  const padding = 'padding' in config ? config.padding : undefined;
  const mediaBleed = useMemo(() => {
    const sides = [
      padding?.top,
      padding?.right,
      padding?.bottom,
      padding?.left,
    ];
    return sides.map((side) => `calc(-1 * ${paddingLength(side)})`).join(' ');
  }, [padding]);

  const containerStyle = useMemo(() => {
    const focalPointStyle = focalPoint ? getFocalPointStyle(focalPoint) : {};
    const heightStyle = getDimensionStyle('h', configHeight);
    const resolvedHeight = heightStyle.height
      ? String(heightStyle.height)
      : 'auto';

    const aspectStyles = {
      // Clear inline height from baseStyle so responsive CSS vars control height per breakpoint
      height: undefined,
      '--aspect-ratio-mobile': `${mobileRatio}`,
      '--aspect-ratio-tablet': `${tabletRatio}`,
      '--aspect-ratio-desktop': `${desktopRatio}`,
      // Ignore height constraint when aspect ratio is fixed; resolve to config.h when auto
      '--hero-h-mobile': isMobileAuto ? resolvedHeight : 'auto',
      '--hero-h-tablet': isTabletAuto ? resolvedHeight : 'auto',
      '--hero-h-desktop': isDesktopAuto ? resolvedHeight : 'auto',
      '--hero-media-bleed': mediaBleed,
    } as CSSProperties;

    return {
      ...focalPointStyle,
      ...aspectStyles,
    };
  }, [
    configHeight,
    desktopRatio,
    focalPoint,
    isDesktopAuto,
    isMobileAuto,
    isTabletAuto,
    mediaBleed,
    mobileRatio,
    tabletRatio,
  ]);

  const mediaWrapperClassName = useMemo(
    () =>
      cn(
        isMobileAuto && isHeightAuto
          ? 'relative col-start-1 row-start-1 w-auto h-auto m-(--hero-media-bleed)'
          : 'absolute inset-0 min-h-0 min-w-0 m-0',
        isTabletAuto && isHeightAuto
          ? 'md:relative md:inset-auto md:col-start-1 md:row-start-1 md:w-auto md:h-auto md:m-(--hero-media-bleed)'
          : 'md:absolute md:inset-0 md:min-h-0 md:min-w-0 md:m-0',
        isDesktopAuto && isHeightAuto
          ? 'lg:relative lg:inset-auto lg:col-start-1 lg:row-start-1 lg:w-auto lg:h-auto lg:m-(--hero-media-bleed)'
          : 'lg:absolute lg:inset-0 lg:min-h-0 lg:min-w-0 lg:m-0',
      ),
    [isDesktopAuto, isHeightAuto, isMobileAuto, isTabletAuto],
  );

  const autoImageHeightClassName = useMemo(
    () =>
      cn(
        'w-full',
        isMobileAuto && isHeightAuto ? 'h-auto' : 'h-full',
        isTabletAuto && isHeightAuto ? 'md:h-auto' : 'md:h-full',
        isDesktopAuto && isHeightAuto ? 'lg:h-auto' : 'lg:h-full',
      ),
    [isDesktopAuto, isHeightAuto, isMobileAuto, isTabletAuto],
  );

  const editorProps = {
    'aria-label': t('heroBannerAria'),
  };

  return (
    <CanvasNodeWrapper
      mode={mode}
      component={component}
      sourceParentId={sourceParentId}
      sourceSlot={sourceSlot}
      className={containerClassName}
      style={containerStyle}
      {...(isEditor ? editorProps : {})}
    >
      {/* Background Media */}
      {mediaType === 'image' && (
        <div className={mediaWrapperClassName}>
          {/* If you have distinct mobile & desktop URLs, render both and toggle visibility with CSS */}
          {mobileMediaUrl &&
            (isAnyAutoWithAutoHeight ? (
              <Image
                src={mobileMediaUrl}
                draggable={false}
                alt={altText || t('heroBannerAlt')}
                width={1600}
                height={900}
                preload
                sizes='100vw'
                className={cn(
                  autoImageHeightClassName,
                  getImageScaleClass(fit),
                  // Show on mobile, hide on md/desktop
                  desktopMediaUrl ? 'block md:hidden' : 'block',
                )}
              />
            ) : (
              <Image
                src={mobileMediaUrl}
                draggable={false}
                alt={altText || t('heroBannerAlt')}
                fill
                preload
                sizes='100vw'
                className={cn(
                  getImageScaleClass(fit),
                  // Show on mobile, hide on md/desktop
                  desktopMediaUrl ? 'block md:hidden' : 'block',
                )}
              />
            ))}

          {desktopMediaUrl &&
            (isAnyAutoWithAutoHeight ? (
              <Image
                src={desktopMediaUrl}
                draggable={false}
                alt={altText || t('heroBannerAlt')}
                width={1600}
                height={900}
                preload
                sizes='100vw'
                className={cn(
                  autoImageHeightClassName,
                  getImageScaleClass(fit),
                  // Hide on mobile, show on md/desktop
                  mobileMediaUrl ? 'hidden md:block' : 'block',
                )}
              />
            ) : (
              <Image
                src={desktopMediaUrl}
                draggable={false}
                alt={altText || t('heroBannerAlt')}
                fill
                preload
                sizes='100vw'
                className={cn(
                  getImageScaleClass(fit),
                  // Hide on mobile, show on md/desktop
                  mobileMediaUrl ? 'hidden md:block' : 'block',
                )}
              />
            ))}
        </div>
      )}
      {/* Overlay */}
      {overlay.type !== 'none' && (
        <div
          className='pointer-events-none absolute inset-0 z-10'
          style={{
            backgroundColor:
              overlay.type === 'solid'
                ? resolveColorValue(overlay.color)
                : undefined,
            backgroundImage:
              overlay.type === 'gradient'
                ? `linear-gradient(to bottom, transparent, ${resolveColorValue(overlay.color)})`
                : undefined,
            opacity: (overlay.opacity ?? 50) / 100,
          }}
        ></div>
      )}

      <div className='relative col-start-1 row-start-1 w-full h-full z-20'>
        {/* Content Layer */}
        <div
          className={cn(
            'pointer-events-none absolute z-0 flex flex-col w-full max-w-full sm:max-w-lg md:max-w-xl lg:max-w-2xl',
            contentPositionClasses,
          )}
        >
          <div className='w-full pointer-events-auto space-y-2'>
            {eyebrow?.value &&
              (() => {
                const [alignClass, style] = getTextStyle({
                  ...eyebrow,
                  variant: undefined,
                });
                return (
                  <p
                    className={cn(contentSizeClasses['eyebrow'], alignClass)}
                    style={style}
                  >
                    {eyebrow.value}
                  </p>
                );
              })()}

            {title?.value &&
              (() => {
                const [alignClass, style] = getTextStyle({
                  ...title,
                  variant: undefined,
                });
                return (
                  <h1
                    className={cn(contentSizeClasses['title'], alignClass)}
                    style={style}
                  >
                    {title.value}
                  </h1>
                );
              })()}

            {subtitle?.value &&
              (() => {
                const [alignClass, style] = getTextStyle({
                  ...subtitle,
                  variant: undefined,
                });
                return (
                  <p
                    className={cn(contentSizeClasses['subtitle'], alignClass)}
                    style={style}
                  >
                    {subtitle.value}
                  </p>
                );
              })()}
          </div>
        </div>
        {/* CTAs */}
        {(primaryCta?.label || secondaryCta?.label) && (
          <div
            className={cn(
              'pointer-events-none absolute w-max max-w-full transition-all duration-300 ease-in-out',
              ctaPositionClasses,
            )}
          >
            <div className='pointer-events-auto flex flex-wrap items-center gap-3'>
              {primaryCta?.label && (
                <ButtonBase key='primary' config={primaryCta} mode={mode} />
              )}
              {secondaryCta?.label && (
                <ButtonBase key='secondary' config={secondaryCta} mode={mode} />
              )}
            </div>
          </div>
        )}
      </div>
    </CanvasNodeWrapper>
  );
};

export default HeroBannerComponent;
