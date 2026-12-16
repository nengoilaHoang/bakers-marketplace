import { DeviceBreakpoint } from '@/types/canvas';
import { ProductDetailsConfig } from '@/types/layout-component/commerce-component';
import { useTranslations } from 'next-intl';
import { SectionId } from '../../ComponentInspector';
import BreakpointContainer from '../BreakpointContainer';
import ConfigInput from '../ConfigInput';
import ConfigLabel from '../ConfigLabel';
import ConfigSectionWrapper from '../ConfigSectionWrapper';

type ProductDetailsLayoutSectionProps = {
  isOpen: boolean;
  toggleSection: () => void;
  layout: ProductDetailsConfig['layout'];
  mediaPosition: ProductDetailsConfig['mediaPosition'];
  splitRatio: ProductDetailsConfig['splitRatio'];
  gap: ProductDetailsConfig['gap'];
  stickyDetails: ProductDetailsConfig['stickyDetails'];
  currentBp: DeviceBreakpoint;
  onUpdate: (pathname: string, value: unknown, bp?: DeviceBreakpoint) => void;
  onActiveSectionChange: (isActive: boolean) => void;
  zIndex?: number;
};

const SPLIT_RATIO_OPTIONS = {
  '40:60': '40 : 60',
  '50:50': '50 : 50',
  '60:40': '60 : 40',
} as const;

const ProductDetailsLayoutSection = ({
  isOpen,
  toggleSection,
  layout,
  mediaPosition,
  splitRatio,
  gap,
  stickyDetails,
  currentBp,
  onUpdate,
  onActiveSectionChange,
  zIndex,
}: ProductDetailsLayoutSectionProps) => {
  const t = useTranslations('storefront.sections.pdLayout');
  const tOptions = useTranslations('storefront.options');
  const layoutOptions = { split: t('split'), stacked: t('stacked') };
  const mediaPosOptions = {
    left: tOptions('left'),
    right: tOptions('right'),
  };
  const currentLayout = layout[currentBp] ?? layout.desktop ?? 'split';
  const currentSplitRatio =
    splitRatio[currentBp] ?? splitRatio.desktop ?? '50:50';
  const currentGap = gap[currentBp] ?? gap.desktop ?? 32;

  return (
    <ConfigSectionWrapper
      id={'product-details-layout' as SectionId}
      title={t('title')}
      description={t('description')}
      isOpen={isOpen}
      onToggle={toggleSection}
      zIndex={zIndex}
    >
      <div className='flex flex-col gap-3'>
        <BreakpointContainer breakpoint={currentBp} label={t('layout')}>
          <div className='flex flex-col gap-2'>
            <div className='flex flex-col gap-1.5'>
              <ConfigLabel label={t('mode')} forId='pd-layout' />
              <ConfigInput
                id='pd-layout'
                name='layout'
                inputType='select'
                currentValue={currentLayout}
                selectOptions={layoutOptions}
                onValueChange={(val) => onUpdate('layout', val, currentBp)}
                onOpenStateChange={onActiveSectionChange}
              />
            </div>

            {currentLayout === 'split' && (
              <div className='flex flex-col gap-1.5'>
                <ConfigLabel label={t('splitRatio')} forId='pd-split-ratio' />
                <ConfigInput
                  id='pd-split-ratio'
                  name='splitRatio'
                  inputType='select'
                  currentValue={currentSplitRatio}
                  selectOptions={SPLIT_RATIO_OPTIONS}
                  onValueChange={(val) =>
                    onUpdate('splitRatio', val, currentBp)
                  }
                  onOpenStateChange={onActiveSectionChange}
                />
              </div>
            )}

            <div className='flex flex-col gap-1.5'>
              <ConfigLabel label={t('gap')} forId='pd-gap' />
              <ConfigInput
                id='pd-gap'
                name='gap'
                inputType='number'
                min={0}
                max={128}
                step={1}
                currentValue={currentGap}
                suffix='px'
                onValueChange={(val) => onUpdate('gap', val, currentBp)}
                onOpenStateChange={onActiveSectionChange}
              />
            </div>

            {currentLayout === 'split' && (
              <>
                <div className='flex items-center gap-2'>
                  <ConfigLabel
                    label={t('mediaPosition')}
                    forId='pd-media-pos'
                  />
                  <ConfigInput
                    id='pd-media-pos'
                    name='mediaPosition'
                    inputType='select'
                    className='flex-1'
                    currentValue={mediaPosition}
                    selectOptions={mediaPosOptions}
                    onValueChange={(val) => onUpdate('mediaPosition', val)}
                    onOpenStateChange={onActiveSectionChange}
                  />
                </div>

                <div className='flex items-center justify-between'>
                  <ConfigLabel label={t('stickyDetails')} forId='pd-sticky' />
                  <ConfigInput
                    id='pd-sticky'
                    name='stickyDetails'
                    inputType='switch'
                    currentValue={stickyDetails}
                    onValueChange={(val) => onUpdate('stickyDetails', val)}
                    onOpenStateChange={onActiveSectionChange}
                  />
                </div>
              </>
            )}
          </div>
        </BreakpointContainer>
      </div>
    </ConfigSectionWrapper>
  );
};

export default ProductDetailsLayoutSection;
