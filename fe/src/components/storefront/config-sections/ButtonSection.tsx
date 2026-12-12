import { DeviceBreakpoint } from '@/types/canvas';
import {
  BACKGROUND_COLOR_TOKENS,
  BoxBorderType,
  TEXT_COLOR_TOKENS,
} from '@/types/layout-component';
import {
  ButtonBaseConfig,
  ButtonSize,
  ButtonStyle,
  ButtonTarget,
} from '@/types/layout-component/leaf-component';
import { resolveResponsiveValue } from '@/utils/layoutClasses';
import { useMemo } from 'react';
import ConfigInput from './ConfigInput';
import ConfigLabel from './ConfigLabel';
import UrlPicker from './inputs/UrlPicker';

type ButtonSectionProps = (
  | ButtonBaseConfig
  | Omit<ButtonBaseConfig, 'url' | 'target'>
) & {
  fieldPrefix?: string;
  breakpoint: DeviceBreakpoint;
  onUpdate: (pathname: string, value: unknown, bp?: DeviceBreakpoint) => void;
  onActiveSectionChange: (isActive: boolean) => void;
};

const PADDING_OPTIONS = {
  none: 'None',
  sm: 'Small',
  md: 'Medium',
  lg: 'Large',
} as const;

const BUTTON_STYLE_OPTIONS: Record<ButtonStyle, string> = {
  solid: 'Solid',
  outline: 'Outline',
  ghost: 'Ghost',
};

const BUTTON_SIZE_OPTIONS: Record<ButtonSize, string> = {
  sm: 'Small',
  md: 'Medium',
  lg: 'Large',
};

const BUTTON_TARGET_OPTIONS: Record<ButtonTarget, string> = {
  _self: 'Same Tab',
  _blank: 'New Tab',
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

const ButtonSection = ({
  padding,
  surfaceTheme,
  border,
  borderRadius,
  label,
  style,
  size,
  breakpoint,
  onUpdate,
  onActiveSectionChange,
  fieldPrefix,
  ...rest
}: ButtonSectionProps) => {
  const url = 'url' in rest ? rest.url : undefined;
  const target = 'target' in rest ? rest.target : undefined;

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
  // No radius set renders with the default rounded-md, so show that
  const selectedPreset: BorderRadiusPresetKey =
    borderRadius === undefined
      ? 'md'
      : isPreset
        ? (borderRadius as BorderRadiusPresetKey)
        : 'custom';

  const numericBorderRadius =
    typeof borderRadius === 'number'
      ? borderRadius
      : Number.parseFloat(String(borderRadius ?? 0)) || 0;
  return (
    <div className='flex flex-col gap-3'>
      <div className='flex flex-col gap-1.5'>
        <ConfigLabel label='Label' forId={`${idPrefix}label`} />
        <ConfigInput
          id={`${idPrefix}label`}
          name={`${namePrefix}label`}
          inputType='text'
          currentValue={label}
          onValueChange={(val) => onUpdate(`${namePrefix}label`, val)}
          onOpenStateChange={onActiveSectionChange}
        />
      </div>

      <div className='flex flex-col gap-1.5'>
        <ConfigLabel label='Style' forId={`${idPrefix}style`} />
        <ConfigInput
          id={`${idPrefix}style`}
          name={`${namePrefix}style`}
          inputType='select'
          currentValue={style}
          selectOptions={BUTTON_STYLE_OPTIONS}
          onValueChange={(val) => onUpdate(`${namePrefix}style`, val)}
          onOpenStateChange={onActiveSectionChange}
        />
      </div>

      <div className='flex flex-col gap-1.5'>
        <ConfigLabel
          label='Size'
          breakpoint={breakpoint}
          forId={`${idPrefix}size`}
        />
        <ConfigInput
          id={`${idPrefix}size`}
          name={`${namePrefix}size`}
          inputType='select'
          currentValue={resolveResponsiveValue(size, breakpoint) ?? 'md'}
          selectOptions={BUTTON_SIZE_OPTIONS}
          onValueChange={(val) =>
            onUpdate(`${namePrefix}size`, val, breakpoint)
          }
          onOpenStateChange={onActiveSectionChange}
        />
      </div>

      {/* URL */}
      {url !== undefined && (
        <div className='flex flex-col gap-1.5'>
          <ConfigLabel label='URL' forId={`${idPrefix}url`} />
          <UrlPicker
            id={`${idPrefix}url`}
            name={`${namePrefix}url`}
            currentValue={url}
            onValueChange={(val) => onUpdate(`${namePrefix}url`, val)}
          />
        </div>
      )}

      {/* Target */}
      {target && (
        <div className='flex flex-col gap-1.5'>
          <ConfigLabel label='Open In' forId={`${idPrefix}target`} />
          <ConfigInput
            id={`${idPrefix}target`}
            name={`${namePrefix}target`}
            inputType='select'
            selectOptions={BUTTON_TARGET_OPTIONS}
            currentValue={target}
            onValueChange={(val) => onUpdate(`${namePrefix}target`, val)}
            onOpenStateChange={onActiveSectionChange}
          />
        </div>
      )}

      <div className='grid grid-cols-2 gap-2'>
        {paddingSides.map(({ name, key, label, id }) => {
          return (
            <div
              key={name}
              className='flex flex-col gap-1.5 justify-start items-start'
            >
              <ConfigLabel
                label={label}
                forId={`${idPrefix}${id}`}
              ></ConfigLabel>
              <ConfigInput
                id={`${idPrefix}${id}`}
                name={`${namePrefix}${name}`}
                inputType='select'
                selectOptions={PADDING_OPTIONS}
                currentValue={padding[key as keyof typeof padding]}
                onValueChange={(val) => onUpdate(`${namePrefix}${name}`, val)}
                onOpenStateChange={onActiveSectionChange}
              />
            </div>
          );
        })}
      </div>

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
            currentValue={surfaceTheme?.backgroundColor ?? 'transparent'}
            onValueChange={(val) =>
              onUpdate(`${namePrefix}surfaceTheme.backgroundColor`, val)
            }
            onOpenStateChange={onActiveSectionChange}
          />
        </div>
        <div className='flex flex-col gap-1.5'>
          <ConfigLabel
            label='Text Color'
            forId={`${idPrefix}foreground-color`}
          />
          <ConfigInput
            id={`${idPrefix}foreground-color`}
            name={`${namePrefix}surfaceTheme.foregroundColor`}
            inputType='color'
            presets={TEXT_COLOR_TOKENS}
            currentValue={surfaceTheme?.foregroundColor ?? 'colorTextPrimary'}
            onValueChange={(val) =>
              onUpdate(`${namePrefix}surfaceTheme.foregroundColor`, val)
            }
            onOpenStateChange={onActiveSectionChange}
          />
        </div>
      </div>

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
  );
};

export default ButtonSection;
