import { DeviceBreakpoint } from '@/types/canvas';
import {
  TEXT_COLOR_TOKENS,
  TextAlignmentType,
  TextConfig,
  TextVariant,
} from '@/types/layout-component';
import { useTranslations } from 'next-intl';
import Icon from '../../ui/Icon';
import ConfigInput from './ConfigInput';
import ConfigLabel from './ConfigLabel';
import DataPlaceholderPicker from './inputs/DataPlaceholderPicker';

export type TextConfigItem = {
  value?: string;
} & TextConfig;

export const DEFAULT_TEXT_CONFIG: TextConfigItem = {
  value: '',
  variant: 'body',
  textColor: '#000000',
  textAlign: { desktop: 'left', tablet: 'left', mobile: 'left' },
  fontWeight: 400,
  fontStyle: 'normal',
  decoration: 'none',
};

const FONT_WEIGHT_ALIASES = {
  400: 'normal',
  500: 'medium',
  600: 'semibold',
  700: 'bold',
  800: 'extrabold',
} as const;

export interface TextConfigGroupProps {
  label: string;
  fieldPrefix: string;
  item: TextConfigItem;
  defaultColor?: string;
  dataSource?: unknown;
  currentBp?: DeviceBreakpoint;
  onUpdate: (pathname: string, value: unknown, bp?: DeviceBreakpoint) => void;
  onActiveSectionChange: (isActive: boolean) => void;
  onRemove?: () => void;
}

const TextConfigGroup = ({
  label,
  fieldPrefix,
  item,
  defaultColor = '#000000',
  dataSource,
  currentBp = 'desktop',
  onUpdate,
  onActiveSectionChange,
  onRemove,
}: TextConfigGroupProps) => {
  const t = useTranslations('storefront');
  const textVariantOptions: Record<TextVariant, string> = {
    h1: t('sections.text.h1'),
    h2: t('sections.text.h2'),
    h3: t('sections.text.h3'),
    h4: t('sections.text.h4'),
    body: t('sections.text.body'),
    caption: t('sections.text.caption'),
  };
  const textAlignOptions: Record<TextAlignmentType, string> = {
    left: t('options.left'),
    center: t('options.center'),
    right: t('options.right'),
    justify: t('options.justify'),
  };
  const fontWeightOptions = {
    normal: t('sections.text.normal'),
    medium: t('sections.text.medium'),
    semibold: t('sections.text.semibold'),
    bold: t('sections.text.bold'),
    extrabold: t('sections.text.extrabold'),
  };
  const fontStyleOptions = {
    normal: t('sections.text.normal'),
    italic: t('sections.text.italic'),
    oblique: t('sections.text.oblique'),
  };
  const decorationOptions = {
    none: t('options.none'),
    underline: t('sections.text.underline'),
    strikethrough: t('sections.text.strikethrough'),
  };
  const resolvedTextAlign =
    item.textAlign?.[currentBp] ?? item.textAlign?.desktop ?? 'left';

  return (
    <div className='flex flex-col gap-3 rounded-lg border border-line bg-highlight-soft/60 p-3'>
      <div className='flex items-center justify-between'>
        <span className='text-xs font-semibold text-ink uppercase tracking-wide'>
          {label}
        </span>
        {onRemove && (
          <button
            type='button'
            onClick={onRemove}
            aria-label={t('sections.removeItem', { label })}
            title={t('sections.removeItem', { label })}
            className='rounded p-0.5 text-ink-subtle transition-colors hover:bg-line/60 hover:text-ink'
          >
            <Icon name='trash' className='size-3.5' />
          </button>
        )}
      </div>

      {/* 1. Text Content Value */}
      {item.value !== undefined && (
        <div className='flex flex-col gap-1.5'>
          <ConfigLabel
            label={t('sections.text.text')}
            forId={`${fieldPrefix}-text`}
          />
          {dataSource !== undefined ? (
            <DataPlaceholderPicker
              id={`${fieldPrefix}-text`}
              name={`${fieldPrefix}.value`}
              currentValue={item.value}
              source={dataSource}
              onValueChange={(val) => onUpdate(`${fieldPrefix}.value`, val)}
              onOpenStateChange={onActiveSectionChange}
            />
          ) : (
            <ConfigInput
              id={`${fieldPrefix}-text`}
              name={`${fieldPrefix}.value`}
              inputType='text'
              currentValue={item.value}
              onValueChange={(val) => onUpdate(`${fieldPrefix}.value`, val)}
              onOpenStateChange={onActiveSectionChange}
            />
          )}
        </div>
      )}

      {/* 2. Text Variant */}
      {item.variant && (
        <div className='flex flex-col gap-1.5'>
          <ConfigLabel
            label={t('sections.text.variant')}
            forId={`${fieldPrefix}-variant`}
          />
          <ConfigInput
            id={`${fieldPrefix}-variant`}
            name={`${fieldPrefix}.variant`}
            inputType='select'
            selectOptions={textVariantOptions}
            currentValue={item.variant ?? 'body'}
            onValueChange={(val) => onUpdate(`${fieldPrefix}.variant`, val)}
            onOpenStateChange={onActiveSectionChange}
          />
        </div>
      )}

      {/* 3. Text Color */}
      <div className='flex flex-col gap-1.5'>
        <ConfigLabel
          label={t('sections.text.color')}
          forId={`${fieldPrefix}-color`}
        />
        <ConfigInput
          id={`${fieldPrefix}-color`}
          name={`${fieldPrefix}.textColor`}
          inputType='color'
          presets={TEXT_COLOR_TOKENS}
          currentValue={item.textColor ?? defaultColor}
          onValueChange={(val) => onUpdate(`${fieldPrefix}.textColor`, val)}
          onOpenStateChange={onActiveSectionChange}
        />
      </div>

      {/* 3. Align & Style */}
      <div className='grid grid-cols-2 gap-2'>
        <div className='flex flex-col gap-1.5'>
          <ConfigLabel
            label={t('sections.text.align')}
            forId={`${fieldPrefix}-align`}
            breakpoint={currentBp}
          />
          <ConfigInput
            id={`${fieldPrefix}-align`}
            name={`${fieldPrefix}.textAlign`}
            inputType='select'
            selectOptions={textAlignOptions}
            currentValue={resolvedTextAlign}
            onValueChange={(val) =>
              onUpdate(`${fieldPrefix}.textAlign`, val, currentBp)
            }
            onOpenStateChange={onActiveSectionChange}
          />
        </div>

        <div className='flex flex-col gap-1.5'>
          <ConfigLabel
            label={t('sections.text.style')}
            forId={`${fieldPrefix}-style`}
          />
          <ConfigInput
            id={`${fieldPrefix}-style`}
            name={`${fieldPrefix}.fontStyle`}
            inputType='select'
            selectOptions={fontStyleOptions}
            currentValue={item.fontStyle ?? 'normal'}
            onValueChange={(val) => onUpdate(`${fieldPrefix}.fontStyle`, val)}
            onOpenStateChange={onActiveSectionChange}
          />
        </div>
      </div>

      {/* 4. Text Decoration */}
      <div className='flex flex-col gap-1.5'>
        <ConfigLabel
          label={t('sections.text.decoration')}
          forId={`${fieldPrefix}-decoration`}
        />
        <ConfigInput
          id={`${fieldPrefix}-decoration`}
          name={`${fieldPrefix}.decoration`}
          inputType='select'
          selectOptions={decorationOptions}
          currentValue={item.decoration ?? 'none'}
          onValueChange={(val) =>
            onUpdate(
              `${fieldPrefix}.decoration`,
              val === 'none' ? undefined : val,
            )
          }
          onOpenStateChange={onActiveSectionChange}
        />
      </div>

      {/* 5. Font Weight */}
      <div className='flex flex-col gap-1.5'>
        <ConfigLabel
          label={t('sections.text.weight')}
          forId={`${fieldPrefix}-weight`}
        />
        <ConfigInput
          id={`${fieldPrefix}-weight`}
          name={`${fieldPrefix}.fontWeight`}
          inputType='select'
          selectOptions={fontWeightOptions}
          currentValue={
            (item.fontWeight && typeof item.fontWeight === 'number'
              ? item.fontWeight in FONT_WEIGHT_ALIASES
                ? FONT_WEIGHT_ALIASES[
                    item.fontWeight as keyof typeof FONT_WEIGHT_ALIASES
                  ]
                : item.fontWeight
              : item.fontWeight) ?? 'normal'
          }
          onValueChange={(val) => onUpdate(`${fieldPrefix}.fontWeight`, val)}
          onOpenStateChange={onActiveSectionChange}
        />
      </div>
    </div>
  );
};

export default TextConfigGroup;
