// components/storefront/config-sections/DimensionSection.tsx
import { DimensionType } from '@/types/layout-component';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo } from 'react';
import { SectionId } from '../ComponentInspector';
import ConfigInput from './ConfigInput';
import ConfigLabel from './ConfigLabel';
import ConfigSectionWrapper from './ConfigSectionWrapper';

type DimensionSectionProps = {
  isOpen: boolean;
  toggleSection: () => void;
  dimensions: {
    h?: DimensionType;
    w: DimensionType;
  };
  onUpdate: (pathname: string, value: unknown) => void;
  onActiveSectionChange: (isActive: boolean) => void;
  zIndex: number;
  isBento?: boolean;
  hideHeight?: boolean;
  /** Shown under the Height input, e.g. when another setting overrides it. */
  heightNote?: string;
};

const formatDimensionValue = (value?: DimensionType): string => {
  if (typeof value === 'number') return value.toFixed(2);
  return value ?? 'auto';
};

const DimensionSection = ({
  isOpen,
  toggleSection,
  dimensions,
  onUpdate,
  onActiveSectionChange,
  zIndex,
  isBento = false,
  hideHeight = false,
  heightNote,
}: DimensionSectionProps) => {
  const t = useTranslations('storefront');
  const id: SectionId = 'dimensions';
  const title = t('sections.dimensions.title');
  const description = t('sections.dimensions.description');
  const dimensionOptions = useMemo(
    () => ({
      auto: t('options.auto'),
      full: t('options.full'),
      lg: t('options.large'),
      md: t('options.medium'),
      sm: t('options.small'),
    }),
    [t],
  );

  // A bento cell can't pick Auto, but a value that is still Auto keeps its label
  const optionsFor = useCallback(
    (value?: DimensionType): Record<string, string> => {
      if (!isBento || formatDimensionValue(value) === 'auto') {
        return dimensionOptions;
      }
      return Object.fromEntries(
        Object.entries(dimensionOptions).filter(([key]) => key !== 'auto'),
      );
    },
    [dimensionOptions, isBento],
  );
  const widthOptions = useMemo(
    () => optionsFor(dimensions.w),
    [dimensions.w, optionsFor],
  );
  const heightOptions = useMemo(
    () => optionsFor(dimensions.h),
    [dimensions.h, optionsFor],
  );

  return (
    <ConfigSectionWrapper
      id={id}
      title={title}
      description={description}
      isOpen={isOpen}
      onToggle={toggleSection}
      zIndex={zIndex}
    >
      {!hideHeight ? (
        <div className='grid grid-cols-2 w-full gap-2'>
          {/* Width */}
          <div className='flex flex-col gap-2 justify-start items-start'>
            <ConfigLabel label={t('sections.dimensions.width')} forId='w' />
            <ConfigInput
              id='w'
              name='w'
              inputType='select'
              selectOptions={widthOptions}
              currentValue={formatDimensionValue(dimensions.w)}
              onValueChange={(val) => onUpdate('w', val)}
              onOpenStateChange={onActiveSectionChange}
            />
          </div>

          {/* Height */}
          <div className='flex flex-col gap-2 justify-start items-start'>
            <ConfigLabel label={t('sections.dimensions.height')} forId='h' />
            <ConfigInput
              id='h'
              name='h'
              inputType='select'
              selectOptions={heightOptions}
              currentValue={formatDimensionValue(dimensions.h)}
              onValueChange={(val) => onUpdate('h', val)}
              onOpenStateChange={onActiveSectionChange}
            />
          </div>
          {heightNote && (
            <p className='col-span-2 text-[11px] leading-snug text-ink-subtle'>
              {heightNote}
            </p>
          )}
        </div>
      ) : (
        <div className='flex gap-2 justify-between items-center'>
          <ConfigLabel label={t('sections.dimensions.width')} forId='w' />
          <ConfigInput
            id='w'
            name='w'
            inputType='select'
            selectOptions={widthOptions}
            currentValue={formatDimensionValue(dimensions.w)}
            onValueChange={(val) => onUpdate('w', val)}
            onOpenStateChange={onActiveSectionChange}
          />
        </div>
      )}
    </ConfigSectionWrapper>
  );
};

export default DimensionSection;
