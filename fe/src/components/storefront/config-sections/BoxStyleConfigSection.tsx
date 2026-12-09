import {
  BACKGROUND_COLOR_TOKENS,
  BoxBorderType,
  BoxStyleConfig,
  TEXT_COLOR_TOKENS,
} from '@/types/layout-component';
import { useMemo } from 'react';
import { SectionId } from '../ComponentInspector';
import ConfigInput from './ConfigInput';
import ConfigLabel from './ConfigLabel';
import ConfigSectionWrapper from './ConfigSectionWrapper';

type BoxStyleConfigSectionProps = Partial<BoxStyleConfig> & {
  isOpen: boolean;
  toggleSection: () => void;
  zIndex: number;
  fieldPrefix?: string;
  onUpdate: (pathname: string, value: unknown) => void;
  onActiveSectionChange: (isActive: boolean) => void;
};

const PADDING_OPTIONS = {
  none: 'None',
  sm: 'Small',
  md: 'Medium',
  lg: 'Large',
} as const;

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

const BoxStyleConfigSection = ({
  isOpen,
  toggleSection,
  zIndex,
  padding,
  surfaceTheme,
  border,
  borderRadius,
  fieldPrefix,
  onUpdate,
  onActiveSectionChange,
}: BoxStyleConfigSectionProps) => {
  const id: SectionId = 'box-style';
  const idPrefix = fieldPrefix ? `${fieldPrefix}-` : '';
  const namePrefix = fieldPrefix ? `${fieldPrefix}.` : '';

  const paddingSides = useMemo(
    () => [
      { id: 'padding-top', key: 'top', name: 'padding.top', label: 'Top' },
      {
        id: 'padding-bottom',
        key: 'bottom',
        name: 'padding.bottom',
        label: 'Bottom',
      },
      { id: 'padding-left', key: 'left', name: 'padding.left', label: 'Left' },
      {
        id: 'padding-right',
        key: 'right',
        name: 'padding.right',
        label: 'Right',
      },
    ],
    [],
  );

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
      title='Box Style'
      description='Configure padding, surface colors, border, and corner radius.'
      isOpen={isOpen}
      onToggle={toggleSection}
      zIndex={zIndex}
    >
      <div className='flex flex-col gap-3'>
        {padding && (
          <div className='grid grid-cols-2 gap-2'>
            {paddingSides.map(({ name, key, label, id: sideId }) => (
              <div
                key={name}
                className='flex flex-col gap-1.5 justify-start items-start'
              >
                <ConfigLabel label={label} forId={`${idPrefix}${sideId}`} />
                <ConfigInput
                  id={`${idPrefix}${sideId}`}
                  name={`${namePrefix}${name}`}
                  inputType='select'
                  selectOptions={PADDING_OPTIONS}
                  currentValue={padding[key as keyof typeof padding]}
                  onValueChange={(val) => onUpdate(`${namePrefix}${name}`, val)}
                  onOpenStateChange={onActiveSectionChange}
                />
              </div>
            ))}
          </div>
        )}

        {surfaceTheme && (
          <div className='flex flex-col gap-3 rounded-lg border border-line bg-highlight-soft/60 p-3'>
            <div className='flex items-center justify-between'>
              <span className='text-xs font-semibold text-ink uppercase tracking-wide'>
                Surface Theme
              </span>
            </div>
            <div className='flex flex-col gap-1.5'>
              <ConfigLabel
                label='Background Color'
                forId={`${idPrefix}background-color`}
              />
              <ConfigInput
                id={`${idPrefix}background-color`}
                name={`${namePrefix}surfaceTheme.backgroundColor`}
                inputType='color'
                presets={BACKGROUND_COLOR_TOKENS}
                currentValue={surfaceTheme.backgroundColor ?? 'transparent'}
                onValueChange={(val) =>
                  onUpdate(`${namePrefix}surfaceTheme.backgroundColor`, val)
                }
                onOpenStateChange={onActiveSectionChange}
              />
            </div>
            <div className='flex flex-col gap-1.5'>
              <ConfigLabel
                label='Foreground Color'
                forId={`${idPrefix}foreground-color`}
              />
              <ConfigInput
                id={`${idPrefix}foreground-color`}
                name={`${namePrefix}surfaceTheme.foregroundColor`}
                inputType='color'
                presets={TEXT_COLOR_TOKENS}
                currentValue={surfaceTheme.foregroundColor ?? '#18181B'}
                onValueChange={(val) =>
                  onUpdate(`${namePrefix}surfaceTheme.foregroundColor`, val)
                }
                onOpenStateChange={onActiveSectionChange}
              />
            </div>
          </div>
        )}

        <div className='flex flex-col gap-3 rounded-lg border border-line bg-highlight-soft/60 p-3'>
          <div className='flex items-center justify-between'>
            <span className='text-xs font-semibold text-ink uppercase tracking-wide'>
              Border
            </span>
          </div>

          <div className='flex flex-col gap-2'>
            <div className='flex flex-row justify-between items-center gap-1.5'>
              <ConfigLabel label='Border' forId={`${idPrefix}border`} />
              <ConfigInput
                id={`${idPrefix}border`}
                name={`${namePrefix}border`}
                inputType='select'
                selectOptions={BORDER_OPTIONS}
                currentValue={border ?? 'none'}
                onValueChange={(val) => onUpdate(`${namePrefix}border`, val)}
                onOpenStateChange={onActiveSectionChange}
              />
            </div>

            <div className='flex flex-row justify-between items-center gap-1.5'>
              <ConfigLabel
                label='Radius'
                forId={`${idPrefix}border-radius-preset`}
              />
              <ConfigInput
                id={`${idPrefix}border-radius-preset`}
                name={`${namePrefix}borderRadiusPreset`}
                inputType='select'
                selectOptions={BORDER_RADIUS_PRESET_OPTIONS}
                currentValue={selectedPreset}
                onValueChange={(val) => {
                  if (val === 'custom') {
                    onUpdate(
                      `${namePrefix}borderRadius`,
                      typeof borderRadius === 'number' ? borderRadius : 8,
                    );
                  } else {
                    onUpdate(`${namePrefix}borderRadius`, val);
                  }
                }}
                onOpenStateChange={onActiveSectionChange}
              />
            </div>

            {selectedPreset === 'custom' && (
              <div className='flex flex-row justify-between items-center gap-1.5'>
                <ConfigLabel
                  label='Custom Radius'
                  forId={`${idPrefix}border-radius`}
                />
                <ConfigInput
                  id={`${idPrefix}border-radius`}
                  name={`${namePrefix}borderRadius`}
                  inputType='number'
                  min={0}
                  max={128}
                  step={1}
                  suffix='px'
                  currentValue={numericBorderRadius}
                  onValueChange={(val) =>
                    onUpdate(`${namePrefix}borderRadius`, val)
                  }
                  onOpenStateChange={onActiveSectionChange}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </ConfigSectionWrapper>
  );
};

export default BoxStyleConfigSection;
