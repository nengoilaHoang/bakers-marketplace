import {
  BACKGROUND_COLOR_TOKENS,
  BoxBorderType,
  BoxStyleConfig,
  TEXT_COLOR_TOKENS,
} from '@/types/layout-component';
import { useTranslations } from 'next-intl';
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

type BorderRadiusPresetKey = 'none' | 'sm' | 'md' | 'lg' | 'full' | 'custom';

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
  const t = useTranslations('storefront');
  const id: SectionId = 'box-style';
  const paddingOptions = {
    none: t('options.none'),
    sm: t('options.small'),
    md: t('options.medium'),
    lg: t('options.large'),
  };
  const borderOptions: Record<BoxBorderType, string> = {
    none: t('options.none'),
    default: t('options.defaultBorder'),
  };
  const borderRadiusPresetOptions: Record<BorderRadiusPresetKey, string> = {
    none: t('options.none'),
    sm: t('options.small'),
    md: t('options.medium'),
    lg: t('options.large'),
    full: t('options.full'),
    custom: t('options.customPx'),
  };
  const idPrefix = fieldPrefix ? `${fieldPrefix}-` : '';
  const namePrefix = fieldPrefix ? `${fieldPrefix}.` : '';

  const paddingSides = useMemo(
    () => [
      {
        id: 'padding-top',
        key: 'top',
        name: 'padding.top',
        label: t('sections.boxStyle.paddingTop'),
      },
      {
        id: 'padding-bottom',
        key: 'bottom',
        name: 'padding.bottom',
        label: t('sections.boxStyle.paddingBottom'),
      },
      {
        id: 'padding-left',
        key: 'left',
        name: 'padding.left',
        label: t('sections.boxStyle.paddingLeft'),
      },
      {
        id: 'padding-right',
        key: 'right',
        name: 'padding.right',
        label: t('sections.boxStyle.paddingRight'),
      },
    ],
    [t],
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
      title={t('sections.boxStyle.title')}
      description={t('sections.boxStyle.description')}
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
                  selectOptions={paddingOptions}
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
                {t('sections.boxStyle.surfaceTheme')}
              </span>
            </div>
            <div className='flex flex-col gap-1.5'>
              <ConfigLabel
                label={t('sections.boxStyle.backgroundColor')}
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
                label={t('sections.boxStyle.foregroundColor')}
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
              {t('sections.boxStyle.border')}
            </span>
          </div>

          <div className='flex flex-col gap-2'>
            <div className='flex flex-row justify-between items-center gap-1.5'>
              <ConfigLabel
                label={t('sections.boxStyle.border')}
                forId={`${idPrefix}border`}
              />
              <ConfigInput
                id={`${idPrefix}border`}
                name={`${namePrefix}border`}
                inputType='select'
                selectOptions={borderOptions}
                currentValue={border ?? 'none'}
                onValueChange={(val) => onUpdate(`${namePrefix}border`, val)}
                onOpenStateChange={onActiveSectionChange}
              />
            </div>

            <div className='flex flex-row justify-between items-center gap-1.5'>
              <ConfigLabel
                label={t('sections.boxStyle.radius')}
                forId={`${idPrefix}border-radius-preset`}
              />
              <ConfigInput
                id={`${idPrefix}border-radius-preset`}
                name={`${namePrefix}borderRadiusPreset`}
                inputType='select'
                selectOptions={borderRadiusPresetOptions}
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
                  label={t('sections.boxStyle.customRadius')}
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
