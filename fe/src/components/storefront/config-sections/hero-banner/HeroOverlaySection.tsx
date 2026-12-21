import { BACKGROUND_COLOR_TOKENS } from '@/types/layout-component';
import { HeroBannerOverlay } from '@/types/layout-component/commerce-component';
import { blockNonNumericKeys } from '@/utils/numericInput';
import { useTranslations } from 'next-intl';
import { SectionId } from '../../ComponentInspector';
import ConfigInput from '../ConfigInput';
import ConfigLabel from '../ConfigLabel';
import ConfigSectionWrapper from '../ConfigSectionWrapper';

type HeroOverlaySectionProps = {
  isOpen: boolean;
  toggleSection: () => void;
  overlay: HeroBannerOverlay;
  onUpdate: (pathname: string, value: unknown) => void;
  onActiveSectionChange: (isActive: boolean) => void;
  zIndex: number;
};

const HeroOverlaySection = ({
  isOpen,
  toggleSection,
  overlay,
  onUpdate,
  onActiveSectionChange,
  zIndex,
}: HeroOverlaySectionProps) => {
  const t = useTranslations('storefront');
  const id: SectionId = 'hero-overlay';
  const title = t('sections.heroOverlay.title');
  const description = t('sections.heroOverlay.description');
  const overlayOptions = {
    none: t('options.none'),
    solid: t('sections.heroOverlay.solid'),
    gradient: t('sections.heroOverlay.gradient'),
  };

  const opacityValue = overlay.type !== 'none' ? (overlay.opacity ?? 50) : 50;
  const colorValue =
    overlay.type !== 'none' ? (overlay.color ?? '#000000') : '#ffffff00';

  const handleOpacityChange = (val: number) => {
    const clamped = Math.min(100, Math.max(0, Number.isNaN(val) ? 0 : val));
    onUpdate('overlay.opacity', clamped);
  };

  return (
    <ConfigSectionWrapper
      id={id}
      title={title}
      description={description}
      isOpen={isOpen}
      onToggle={toggleSection}
      zIndex={zIndex}
    >
      <div className='flex flex-col gap-4'>
        {/* 1. Overlay Type Selector */}
        <div className='flex items-center gap-1.5'>
          <ConfigLabel
            label={t('sections.heroOverlay.type')}
            forId='overlay-type'
          />
          <ConfigInput
            id='overlay-type'
            name='overlay.type'
            inputType='select'
            selectOptions={overlayOptions}
            currentValue={overlay.type}
            onValueChange={(val) => onUpdate('overlay.type', val)}
            onOpenStateChange={onActiveSectionChange}
          />
        </div>

        {overlay.type !== 'none' && (
          <div className='flex flex-col gap-3 rounded-lg border border-line bg-highlight-soft/50 p-3'>
            {/* 2. Overlay Color Picker */}
            <div className='flex flex-col gap-1.5'>
              <ConfigInput
                id='overlay-color'
                name='overlay.color'
                inputType='color'
                presets={BACKGROUND_COLOR_TOKENS}
                currentValue={colorValue}
                onValueChange={(val) => onUpdate('overlay.color', val)}
                onOpenStateChange={onActiveSectionChange}
              />
            </div>

            <div className='flex flex-col gap-2 pt-1'>
              <div className='flex items-center justify-between'>
                <ConfigLabel
                  label={t('sections.heroOverlay.opacity')}
                  forId='overlay-opacity'
                />

                {/* Compact Number Input with % suffix */}
                <div className='relative flex items-center'>
                  <input
                    id='overlay-opacity'
                    type='number'
                    min={0}
                    max={100}
                    onKeyDown={blockNonNumericKeys}
                    value={opacityValue}
                    onChange={(e) =>
                      handleOpacityChange(Number(e.target.value))
                    }
                    className='w-14 rounded-md border border-line bg-surface py-1 pr-5 pl-2 text-right text-xs font-mono text-ink transition hover:bg-highlight-soft focus:border-ink focus:bg-surface focus:outline-none focus:ring-1 focus:ring-ink [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none'
                  />
                  <span className='pointer-events-none absolute right-2 text-[11px] text-ink-subtle'>
                    %
                  </span>
                </div>
              </div>

              {/* Slider */}
              <input
                id='overlay-opacity-range'
                type='range'
                min={0}
                max={100}
                step={1}
                value={opacityValue}
                onChange={(e) => handleOpacityChange(Number(e.target.value))}
                className='h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-line accent-ink transition hover:bg-border'
              />
            </div>
          </div>
        )}
      </div>
    </ConfigSectionWrapper>
  );
};

export default HeroOverlaySection;
