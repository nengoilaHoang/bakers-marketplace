import { DeviceBreakpoint } from '@/types/canvas';
import { resolveResponsiveValue } from '@/utils/layoutClasses';
import { ResponsiveProp } from '@/types/layout-component';
import {
  AspectRatioValue,
  MediaFit,
  MediaFocalPoint,
} from '@/types/layout-component/aspect-ratio';
import { SectionId } from '../../ComponentInspector';
import { useTranslations } from 'next-intl';
import { getFitOptions, getRatioOptions } from '../aspectRatioOptions';
import ConfigInput from '../ConfigInput';
import ConfigLabel from '../ConfigLabel';
import ConfigSectionWrapper from '../ConfigSectionWrapper';

type HeroBannerImageSectionProps = {
  isOpen: boolean;
  toggleSection: () => void;
  banner: {
    desktopMediaUrl?: string | null | undefined;
    mobileMediaUrl?: string | null | undefined;
    aspect: ResponsiveProp<AspectRatioValue>;
    fit: MediaFit;
    focalPoint?: MediaFocalPoint | null | undefined;
  };
  onUpdate: (pathname: string, value: unknown, bp?: DeviceBreakpoint) => void;
  onActiveSectionChange: (isActive: boolean) => void;
  zIndex: number;
  currentBp: DeviceBreakpoint;
};

const HeroBannerImageSection = ({
  isOpen,
  toggleSection,
  banner,
  onUpdate,
  onActiveSectionChange,
  zIndex,
  currentBp,
}: HeroBannerImageSectionProps) => {
  const t = useTranslations('storefront.sections.heroImage');
  const tOptions = useTranslations('storefront.options');
  const id: SectionId = 'hero-banner-image';
  const title = t('title');
  const description = t('description');
  const activeAspect =
    resolveResponsiveValue(banner.aspect, currentBp) ?? '16:9';

  // const handleOpacityChange = (val: number) => {
  //   const clamped = Math.min(100, Math.max(0, Number.isNaN(val) ? 0 : val));
  //   onUpdate('overlay.opacity', clamped);
  // };

  return (
    <ConfigSectionWrapper
      id={id}
      title={title}
      description={description}
      isOpen={isOpen}
      onToggle={toggleSection}
      zIndex={zIndex}
    >
      {/* 1. Desktop Image */}
      <div className='flex flex-col justify-center items-start gap-2'>
        <ConfigLabel label={t('desktopImage')} forId='desktop-image' />
        <ConfigInput
          id='desktop-image'
          name='desktopMediaUrl'
          inputType='file'
          currentValue={banner.desktopMediaUrl ?? null}
          onValueChange={(val) => onUpdate('desktopMediaUrl', val)}
          onOpenStateChange={onActiveSectionChange}
        />
      </div>

      {/* 2. Mobile Image */}
      <div className='flex flex-col justify-center items-start gap-2'>
        <ConfigLabel label={t('mobileImage')} forId='mobile-image' />
        <ConfigInput
          id='mobile-image'
          name='mobileMediaUrl'
          inputType='file'
          currentValue={banner.mobileMediaUrl ?? null}
          onValueChange={(val) => onUpdate('mobileMediaUrl', val)}
          onOpenStateChange={onActiveSectionChange}
        />
      </div>

      {/* 3. Aspect Ratio */}
      <div className='flex flex-col gap-2'>
        <ConfigLabel
          label={t('aspectRatio')}
          forId='banner-aspect'
          breakpoint={currentBp}
        />
        <ConfigInput
          id='banner-aspect'
          name='aspect'
          inputType='select'
          selectOptions={getRatioOptions(tOptions)}
          currentValue={String(activeAspect)}
          onValueChange={(val) => onUpdate('aspect', val, currentBp)}
          onOpenStateChange={onActiveSectionChange}
        />
      </div>

      {/* 4. Image Scale */}
      <div className='flex flex-col gap-2'>
        <ConfigLabel label={t('imageScale')} forId='hero-banner-fit' />
        <ConfigInput
          id='hero-banner-fit'
          name='fit'
          inputType='select'
          selectOptions={getFitOptions(tOptions)}
          currentValue={banner.fit}
          onValueChange={(val) => onUpdate('fit', val)}
          onOpenStateChange={onActiveSectionChange}
        />
      </div>
    </ConfigSectionWrapper>
  );
};

export default HeroBannerImageSection;
