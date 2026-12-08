import { BorderRadiusType, BoxBorderType } from '@/types/layout-component';
import { SectionId } from '../ComponentInspector';
import ConfigInput from './ConfigInput';
import ConfigLabel from './ConfigLabel';
import ConfigSectionWrapper from './ConfigSectionWrapper';

type BorderSectionProps = {
  isOpen: boolean;
  toggleSection: () => void;
  border?: BoxBorderType;
  borderRadius?: BorderRadiusType;
  onUpdate: (pathname: string, value: unknown) => void;
  onActiveSectionChange: (isActive: boolean) => void;
  zIndex: number;
};

const BORDER_OPTIONS: Record<BoxBorderType, string> = {
  none: 'None',
  default: 'Default (1px)',
};

const BORDER_RADIUS_PRESET_OPTIONS = {
  none: 'None',
  sm: 'Small',
  md: 'Medium',
  lg: 'Large',
  full: 'Full',
  custom: 'Custom (px)',
} as const;

type BorderRadiusPresetKey = keyof typeof BORDER_RADIUS_PRESET_OPTIONS;

const NAMED_RADIUS_PRESETS = new Set<string>([
  'none',
  'sm',
  'md',
  'lg',
  'full',
]);

const BorderSection = ({
  isOpen,
  toggleSection,
  border,
  borderRadius,
  onUpdate,
  onActiveSectionChange,
  zIndex,
}: BorderSectionProps) => {
  const id: SectionId = 'border';
  const title = 'Border';
  const description = 'Configure container border and corner radius.';

  const isPreset =
    typeof borderRadius === 'string' && NAMED_RADIUS_PRESETS.has(borderRadius);
  const selectedPreset: BorderRadiusPresetKey =
    borderRadius === undefined
      ? 'none'
      : isPreset
        ? (borderRadius as BorderRadiusPresetKey)
        : 'custom';

  const numericBorderRadius =
    typeof borderRadius === 'number'
      ? borderRadius
      : Number.parseFloat(String(borderRadius ?? 0)) || 0;

  return (
    <ConfigSectionWrapper
      id={id}
      title={title}
      description={description}
      isOpen={isOpen}
      onToggle={toggleSection}
      zIndex={zIndex}
    >
      <div className='flex flex-col gap-3'>
        <div className='flex flex-row justify-between items-center gap-2'>
          <ConfigLabel label='Border' forId='box-border' />
          <ConfigInput
            id='box-border'
            name='border'
            inputType='select'
            selectOptions={BORDER_OPTIONS}
            currentValue={border ?? 'none'}
            onValueChange={(val) => onUpdate('border', val)}
            onOpenStateChange={onActiveSectionChange}
          />
        </div>

        <div className='flex flex-row justify-between items-center gap-2'>
          <ConfigLabel label='Radius' forId='box-border-radius-preset' />
          <ConfigInput
            id='box-border-radius-preset'
            name='borderRadiusPreset'
            inputType='select'
            selectOptions={BORDER_RADIUS_PRESET_OPTIONS}
            currentValue={selectedPreset}
            onValueChange={(val) => {
              if (val === 'custom') {
                onUpdate(
                  'borderRadius',
                  typeof borderRadius === 'number' ? borderRadius : 8,
                );
              } else {
                onUpdate('borderRadius', val);
              }
            }}
            onOpenStateChange={onActiveSectionChange}
          />
        </div>

        {selectedPreset === 'custom' && (
          <div className='flex flex-row justify-between items-center gap-2'>
            <ConfigLabel label='Custom Radius' forId='box-border-radius' />
            <ConfigInput
              id='box-border-radius'
              name='borderRadius'
              inputType='number'
              min={0}
              max={128}
              step={1}
              suffix='px'
              currentValue={numericBorderRadius}
              onValueChange={(val) => onUpdate('borderRadius', val)}
              onOpenStateChange={onActiveSectionChange}
            />
          </div>
        )}
      </div>
    </ConfigSectionWrapper>
  );
};

export default BorderSection;
