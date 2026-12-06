import { DeviceBreakpoint } from '@/types/canvas';
import {
  HeroBannerCtaColorScheme,
  HeroBannerCtaSize,
  HeroBannerCtaStyle,
  ProductDetailsActionButtonConfig,
  ProductDetailsConfig,
} from '@/types/layout-component/commerce-component';
import Icon from '../../../ui/Icon';
import { SectionId } from '../../ComponentInspector';
import ConfigInput from '../ConfigInput';
import ConfigLabel from '../ConfigLabel';
import ConfigSectionWrapper from '../ConfigSectionWrapper';

type ProductDetailsActionsSectionProps = {
  isOpen: boolean;
  toggleSection: () => void;
  actions: ProductDetailsConfig['actions'];
  currentBp: DeviceBreakpoint;
  onUpdate: (pathname: string, value: unknown, bp?: DeviceBreakpoint) => void;
  onActiveSectionChange: (isActive: boolean) => void;
  zIndex?: number;
};

const CTA_STYLE_OPTIONS: Record<HeroBannerCtaStyle, string> = {
  solid: 'Solid',
  outline: 'Outline',
  ghost: 'Ghost',
};

const CTA_COLOR_SCHEME_OPTIONS: Record<HeroBannerCtaColorScheme, string> = {
  primary: 'Primary',
  secondary: 'Secondary',
  accent: 'Accent',
  neutral: 'Neutral',
};

const CTA_SIZE_OPTIONS: Record<HeroBannerCtaSize, string> = {
  sm: 'Small',
  md: 'Medium',
  lg: 'Large',
};

function ActionButtonGroup({
  title,
  fieldPrefix,
  button,
  currentBp,
  onUpdate,
  onActiveSectionChange,
  onRemove,
}: Readonly<{
  title: string;
  fieldPrefix: 'actions.addToCartCta' | 'actions.preOrderCta';
  button: ProductDetailsActionButtonConfig;
  currentBp: DeviceBreakpoint;
  onUpdate: (pathname: string, value: unknown, bp?: DeviceBreakpoint) => void;
  onActiveSectionChange: (isActive: boolean) => void;
  onRemove?: () => void;
}>) {
  const currentSize = button.size[currentBp] ?? button.size.desktop ?? 'md';

  return (
    <div className='flex flex-col gap-3 rounded-lg border border-zinc-200 bg-zinc-50/60 p-3'>
      <div className='flex items-center justify-between'>
        <span className='text-xs font-semibold tracking-wide text-zinc-800 uppercase'>
          {title}
        </span>
        {onRemove && (
          <button
            type='button'
            onClick={onRemove}
            aria-label={`Remove ${title}`}
            title={`Remove ${title}`}
            className='rounded p-0.5 text-zinc-400 transition-colors hover:bg-zinc-200/60 hover:text-zinc-900'
          >
            <Icon name='trash' className='size-3.5' />
          </button>
        )}
      </div>

      <div className='flex flex-col gap-1.5'>
        <ConfigLabel label='Label' forId={`${fieldPrefix}-label`} />
        <ConfigInput
          id={`${fieldPrefix}-label`}
          name={`${fieldPrefix}.label`}
          inputType='text'
          currentValue={button.label}
          onValueChange={(val) => onUpdate(`${fieldPrefix}.label`, val)}
          onOpenStateChange={onActiveSectionChange}
        />
      </div>

      <div className='grid grid-cols-2 gap-2'>
        <div className='flex flex-col gap-1.5'>
          <ConfigLabel label='Style' forId={`${fieldPrefix}-style`} />
          <ConfigInput
            id={`${fieldPrefix}-style`}
            name={`${fieldPrefix}.style`}
            inputType='select'
            currentValue={button.style}
            selectOptions={CTA_STYLE_OPTIONS}
            onValueChange={(val) => onUpdate(`${fieldPrefix}.style`, val)}
            onOpenStateChange={onActiveSectionChange}
          />
        </div>
        <div className='flex flex-col gap-1.5'>
          <ConfigLabel label='Color' forId={`${fieldPrefix}-color`} />
          <ConfigInput
            id={`${fieldPrefix}-color`}
            name={`${fieldPrefix}.colorScheme`}
            inputType='select'
            currentValue={button.colorScheme}
            selectOptions={CTA_COLOR_SCHEME_OPTIONS}
            onValueChange={(val) => onUpdate(`${fieldPrefix}.colorScheme`, val)}
            onOpenStateChange={onActiveSectionChange}
          />
        </div>
      </div>

      <div className='flex flex-col gap-1.5'>
        <ConfigLabel label='Size' forId={`${fieldPrefix}-size`} />
        <ConfigInput
          id={`${fieldPrefix}-size`}
          name={`${fieldPrefix}.size`}
          inputType='select'
          currentValue={currentSize}
          selectOptions={CTA_SIZE_OPTIONS}
          onValueChange={(val) =>
            onUpdate(`${fieldPrefix}.size`, val, currentBp)
          }
          onOpenStateChange={onActiveSectionChange}
        />
      </div>
    </div>
  );
}

const ProductDetailsActionsSection = ({
  isOpen,
  toggleSection,
  actions,
  currentBp,
  onUpdate,
  onActiveSectionChange,
  zIndex,
}: ProductDetailsActionsSectionProps) => {
  const preOrder = actions.preOrderCta ?? {
    show: false,
    label: 'Đặt trước',
    style: 'outline' as const,
    colorScheme: 'secondary' as const,
    size: { desktop: 'md' as const },
  };

  return (
    <ConfigSectionWrapper
      id={'product-details-actions' as SectionId}
      title='Actions'
      description='Configure quantity selector, item note input, and action buttons.'
      isOpen={isOpen}
      onToggle={toggleSection}
      zIndex={zIndex}
    >
      <div className='flex flex-col gap-3'>
        <div className='flex items-center justify-between'>
          <ConfigLabel label='Show Quantity Selector' forId='pd-actions-qty' />
          <ConfigInput
            id='pd-actions-qty'
            name='actions.showQuantitySelector'
            inputType='checkbox'
            value={true}
            currentValue={actions.showQuantitySelector}
            onValueChange={(val) =>
              onUpdate('actions.showQuantitySelector', val)
            }
            onOpenStateChange={onActiveSectionChange}
          />
        </div>

        {actions.itemNote.show && (
          <div className='flex flex-col gap-3 rounded-lg border border-zinc-200 bg-zinc-50/60 p-3'>
            <div className='flex items-center justify-between'>
              <span className='text-xs font-semibold tracking-wide text-zinc-800 uppercase'>
                Item Note
              </span>
              <button
                type='button'
                onClick={() => onUpdate('actions.itemNote.show', false)}
                aria-label='Remove Item Note'
                title='Remove Item Note'
                className='rounded p-0.5 text-zinc-400 transition-colors hover:bg-zinc-200/60 hover:text-zinc-900'
              >
                <Icon name='trash' className='size-3.5' />
              </button>
            </div>
            <div className='flex flex-col gap-1.5'>
              <ConfigLabel
                label='Placeholder'
                forId='pd-actions-note-placeholder'
              />
              <ConfigInput
                id='pd-actions-note-placeholder'
                name='actions.itemNote.placeholder'
                inputType='text'
                currentValue={actions.itemNote.placeholder ?? ''}
                onValueChange={(val) =>
                  onUpdate('actions.itemNote.placeholder', val)
                }
                onOpenStateChange={onActiveSectionChange}
              />
            </div>
          </div>
        )}

        <ActionButtonGroup
          title='Add to Cart Button'
          fieldPrefix='actions.addToCartCta'
          button={actions.addToCartCta}
          currentBp={currentBp}
          onUpdate={onUpdate}
          onActiveSectionChange={onActiveSectionChange}
        />

        {preOrder.show && (
          <ActionButtonGroup
            title='Pre-order Button'
            fieldPrefix='actions.preOrderCta'
            button={preOrder}
            currentBp={currentBp}
            onUpdate={onUpdate}
            onActiveSectionChange={onActiveSectionChange}
            onRemove={() =>
              onUpdate('actions.preOrderCta', { ...preOrder, show: false })
            }
          />
        )}

        {(!actions.itemNote.show || !preOrder.show) && (
          <div className='flex flex-wrap gap-3 pt-1'>
            {!actions.itemNote.show && (
              <button
                type='button'
                onClick={() => onUpdate('actions.itemNote.show', true)}
                className='text-[11px] font-medium text-zinc-500 hover:text-zinc-900'
              >
                Add Item Note
              </button>
            )}
            {!preOrder.show && (
              <button
                type='button'
                onClick={() =>
                  onUpdate('actions.preOrderCta', { ...preOrder, show: true })
                }
                className='text-[11px] font-medium text-zinc-500 hover:text-zinc-900'
              >
                Add Pre-order Button
              </button>
            )}
          </div>
        )}
      </div>
    </ConfigSectionWrapper>
  );
};

export default ProductDetailsActionsSection;
