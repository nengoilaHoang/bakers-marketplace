import { DeviceBreakpoint } from '@/types/canvas';
import { ProductDetailsGallery } from '@/types/layout-component/commerce-component';
import { SectionId } from '../../ComponentInspector';
import { useTranslations } from 'next-intl';
import { getFitOptions, getRatioOptions } from '../aspectRatioOptions';
import BreakpointContainer from '../BreakpointContainer';
import ConfigInput from '../ConfigInput';
import ConfigLabel from '../ConfigLabel';
import ConfigSectionWrapper from '../ConfigSectionWrapper';

type ProductDetailsGallerySectionProps = {
  isOpen: boolean;
  toggleSection: () => void;
  gallery: ProductDetailsGallery;
  currentBp: DeviceBreakpoint;
  onUpdate: (pathname: string, value: unknown, bp?: DeviceBreakpoint) => void;
  onActiveSectionChange: (isActive: boolean) => void;
  zIndex?: number;
};

const ProductDetailsGallerySection = ({
  isOpen,
  toggleSection,
  gallery,
  currentBp,
  onUpdate,
  onActiveSectionChange,
  zIndex,
}: ProductDetailsGallerySectionProps) => {
  const t = useTranslations('storefront.sections.pdGallery');
  const tOptions = useTranslations('storefront.options');
  const thumbPosOptions = {
    bottom: tOptions('bottom'),
    left: tOptions('left'),
    none: tOptions('hidden'),
  };
  const currentRatio =
    gallery.aspectRatio[currentBp] ?? gallery.aspectRatio.desktop ?? '1:1';
  const currentThumbPos =
    gallery.thumbnailPosition[currentBp] ??
    gallery.thumbnailPosition.desktop ??
    'bottom';

  return (
    <ConfigSectionWrapper
      id={'product-details-gallery' as SectionId}
      title={t('title')}
      description={t('description')}
      isOpen={isOpen}
      onToggle={toggleSection}
      zIndex={zIndex}
    >
      <div className='flex flex-col gap-3'>
        <BreakpointContainer breakpoint={currentBp} label={t('gallery')}>
          <div className='flex flex-col gap-2'>
            <div className='flex flex-col gap-1.5'>
              <ConfigLabel label={t('aspectRatio')} forId='pd-gallery-ratio' />
              <ConfigInput
                id='pd-gallery-ratio'
                name='gallery.aspectRatio'
                inputType='select'
                currentValue={currentRatio}
                selectOptions={getRatioOptions(tOptions)}
                onValueChange={(val) =>
                  onUpdate('gallery.aspectRatio', val, currentBp)
                }
                onOpenStateChange={onActiveSectionChange}
              />
            </div>

            <div className='flex flex-col gap-1.5'>
              <ConfigLabel
                label={t('thumbnailPosition')}
                forId='pd-gallery-thumb'
              />
              <ConfigInput
                id='pd-gallery-thumb'
                name='gallery.thumbnailPosition'
                inputType='select'
                currentValue={currentThumbPos}
                selectOptions={thumbPosOptions}
                onValueChange={(val) =>
                  onUpdate('gallery.thumbnailPosition', val, currentBp)
                }
                onOpenStateChange={onActiveSectionChange}
              />
            </div>
          </div>
        </BreakpointContainer>

        <div className='flex flex-col gap-1.5'>
          <ConfigLabel label={t('imageFit')} forId='pd-gallery-fit' />
          <ConfigInput
            id='pd-gallery-fit'
            name='gallery.fit'
            inputType='select'
            currentValue={gallery.fit}
            selectOptions={getFitOptions(tOptions)}
            onValueChange={(val) => onUpdate('gallery.fit', val)}
            onOpenStateChange={onActiveSectionChange}
          />
        </div>

        <div className='flex flex-col gap-1.5'>
          <ConfigLabel label={t('borderRadius')} forId='pd-gallery-radius' />
          <ConfigInput
            id='pd-gallery-radius'
            name='gallery.borderRadius'
            inputType='number'
            min={0}
            max={64}
            step={1}
            suffix='px'
            currentValue={gallery.borderRadius ?? 0}
            onValueChange={(val) => onUpdate('gallery.borderRadius', val)}
            onOpenStateChange={onActiveSectionChange}
          />
        </div>
      </div>
    </ConfigSectionWrapper>
  );
};

export default ProductDetailsGallerySection;
