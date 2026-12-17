import {
  MediaFit,
  STANDARD_ASPECT_RATIOS,
  StandardAspectRatio,
} from '@/types/layout-component/aspect-ratio';
import type { useTranslations } from 'next-intl';

type OptionsT = ReturnType<typeof useTranslations<'storefront.options'>>;

/** How an image fills its frame, with labels in the current language. */
export const getFitOptions = (t: OptionsT): Record<MediaFit, string> => ({
  cover: t('cover'),
  contain: t('contain'),
  fill: t('fill'),
  none: t('none'),
  'scale-down': t('scaleDown'),
});

/** Aspect ratio choices with labels in the current language. */
export const getRatioOptions = (
  t: OptionsT,
): Record<StandardAspectRatio, string> => {
  const labels: Record<StandardAspectRatio, string> = {
    auto: t('auto'),
    '1:1': t('ratioSquare'),
    '4:3': '4:3',
    '16:9': '16:9',
    '21:9': t('ratioUltrawide'),
    '9:16': t('ratioVertical'),
    '4:5': t('ratioPortrait'),
    '3:2': '3:2',
  };
  return Object.fromEntries(
    STANDARD_ASPECT_RATIOS.map((ratio) => [ratio, labels[ratio]]),
  ) as Record<StandardAspectRatio, string>;
};
