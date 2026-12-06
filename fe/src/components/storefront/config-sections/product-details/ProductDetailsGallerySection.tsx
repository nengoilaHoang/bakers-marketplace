import { DeviceBreakpoint } from '@/types/canvas';
import { ProductDetailsGallery } from '@/types/layout-component/commerce-component';
import { MediaFit } from '@/types/layout-component/aspect-ratio';
import { SectionId } from '../../ComponentInspector';
import { RATIO_OPTIONS } from '../aspectRatioOptions';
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

const FIT_OPTIONS: Record<MediaFit, string> = {
  cover: 'Cover',
  contain: 'Contain',
  fill: 'Fill',
  none: 'None',
  'scale-down': 'Scale Down',
};

const THUMB_POS_OPTIONS = {
  bottom: 'Bottom',
  left: 'Left',
  none: 'Hidden',
} as const;

const ProductDetailsGallerySection = ({
  isOpen,
  toggleSection,
  gallery,
  currentBp,
  onUpdate,
  onActiveSectionChange,
  zIndex,
}: ProductDetailsGallerySectionProps) => {
  const currentRatio =
    gallery.aspectRatio[currentBp] ?? gallery.aspectRatio.desktop ?? '1:1';
  const currentThumbPos =
    gallery.thumbnailPosition[currentBp] ??
    gallery.thumbnailPosition.desktop ??
    'bottom';

  return (
    <ConfigSectionWrapper
      id={'product-details-gallery' as SectionId}
      title='Gallery'
      isOpen={isOpen}
      onToggle={toggleSection}
      zIndex={zIndex}
    >
      <div className='flex flex-col gap-4'>
        <BreakpointContainer currentBp={currentBp}>
          <div className='flex flex-col gap-3'>
            <div className='flex flex-col gap-1.5'>
              <ConfigLabel label='Aspect Ratio' forId='pd-gallery-ratio' />
              <ConfigInput
                id='pd-gallery-ratio'
                name='gallery.aspectRatio'
                inputType='select'
                currentValue={currentRatio}
                selectOptions={RATIO_OPTIONS}
                onValueChange={(val) =>
                  onUpdate('gallery.aspectRatio', val, currentBp)
                }
                onOpenStateChange={onActiveSectionChange}
              />
            </div>

            <div className='flex flex-col gap-1.5'>
              <ConfigLabel
                label='Thumbnail Position'
                forId='pd-gallery-thumb'
              />
              <ConfigInput
                id='pd-gallery-thumb'
                name='gallery.thumbnailPosition'
                inputType='select'
                currentValue={currentThumbPos}
                selectOptions={THUMB_POS_OPTIONS}
                onValueChange={(val) =>
                  onUpdate('gallery.thumbnailPosition', val, currentBp)
                }
                onOpenStateChange={onActiveSectionChange}
              />
            </div>
          </div>
        </BreakpointContainer>

        <div className='flex flex-col gap-1.5'>
          <ConfigLabel label='Image Fit' forId='pd-gallery-fit' />
          <ConfigInput
            id='pd-gallery-fit'
            name='gallery.fit'
            inputType='select'
            currentValue={gallery.fit}
            selectOptions={FIT_OPTIONS}
            onValueChange={(val) => onUpdate('gallery.fit', val)}
            onOpenStateChange={onActiveSectionChange}
          />
        </div>

        <div className='flex flex-col gap-1.5'>
          <ConfigLabel label='Border Radius (px)' forId='pd-gallery-radius' />
          <ConfigInput
            id='pd-gallery-radius'
            name='gallery.borderRadius'
            inputType='number'
            min={0}
            max={64}
            currentValue={gallery.borderRadius ?? 0}
            onValueChange={(val) => onUpdate('gallery.borderRadius', val)}
          />
        </div>

        <label className='flex items-center justify-between gap-2 text-xs font-medium text-zinc-700'>
          <span>Enable Hover Zoom</span>
          <ConfigInput
            id='pd-gallery-zoom'
            name='gallery.enableZoom'
            inputType='checkbox'
            currentValue={gallery.enableZoom}
            onValueChange={(val) => onUpdate('gallery.enableZoom', val)}
          />
        </label>
      </div>
    </ConfigSectionWrapper>
  );
};

export default ProductDetailsGallerySection;
