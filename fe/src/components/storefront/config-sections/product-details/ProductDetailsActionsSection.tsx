import { DeviceBreakpoint } from '@/types/canvas';
import {
  HeroBannerCtaColorScheme,
  HeroBannerCtaSize,
  HeroBannerCtaStyle,
  ProductDetailsActionButtonConfig,
  ProductDetailsConfig,
} from '@/types/layout-component/commerce-component';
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
}: {
  title: string;
  fieldPrefix: 'actions.addToCartCta' | 'actions.preOrderCta';
  button: ProductDetailsActionButtonConfig;
  currentBp: DeviceBreakpoint;
  onUpdate: (pathname: string, value: unknown, bp?: DeviceBreakpoint) => void;
  onActiveSectionChange: (isActive: boolean) => void;
}) {
  const currentSize = button.size[currentBp] ?? button.size.desktop ?? 'md';

  return (
    <div className='flex flex-col gap-2.5 rounded-md border border-zinc-200 bg-zinc-50/60 p-3'>
      <span className='text-[11px] font-semibold tracking-wide text-zinc-700 uppercase'>
        {title}
      </span>

      <div className='flex flex-col gap-1'>
        <ConfigLabel label='Label' forId={`${fieldPrefix}-label`} />
        <ConfigInput
          id={`${fieldPrefix}-label`}
          name={`${fieldPrefix}.label`}
          inputType='text'
          currentValue={button.label}
          onValueChange={(val) => onUpdate(`${fieldPrefix}.label`, val)}
        />
      </div>

      <div className='grid grid-cols-2 gap-2'>
        <div className='flex flex-col gap-1'>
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
        <div className='flex flex-col gap-1'>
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

      <div className='flex flex-col gap-1'>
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
      isOpen={isOpen}
      onToggle={toggleSection}
      zIndex={zIndex}
    >
      <div className='flex flex-col gap-4'>
        <label className='flex items-center justify-between gap-2 text-xs font-medium text-zinc-700'>
          <span>Show Quantity Selector</span>
          <ConfigInput
            id='pd-actions-qty'
            name='actions.showQuantitySelector'
            inputType='checkbox'
            currentValue={actions.showQuantitySelector}
            onValueChange={(val) =>
              onUpdate('actions.showQuantitySelector', val)
            }
          />
        </label>

        <div className='flex flex-col gap-2 rounded-md border border-zinc-200 bg-zinc-50/60 p-3'>
          <label className='flex items-center justify-between gap-2 text-xs font-medium text-zinc-700'>
            <span>Show Item Note</span>
            <ConfigInput
              id='pd-actions-note-show'
              name='actions.itemNote.show'
              inputType='checkbox'
              currentValue={actions.itemNote.show}
              onValueChange={(val) => onUpdate('actions.itemNote.show', val)}
            />
          </label>
          {actions.itemNote.show && (
            <div className='flex flex-col gap-1'>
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
              />
            </div>
          )}
        </div>

        <ActionButtonGroup
          title='Add to Cart Button'
          fieldPrefix='actions.addToCartCta'
          button={actions.addToCartCta}
          currentBp={currentBp}
          onUpdate={onUpdate}
          onActiveSectionChange={onActiveSectionChange}
        />

        <div className='flex flex-col gap-2'>
          <label className='flex items-center justify-between gap-2 text-xs font-medium text-zinc-700'>
            <span>Show Pre-order Button</span>
            <ConfigInput
              id='pd-actions-preorder-show'
              name='actions.preOrderCta.show'
              inputType='checkbox'
              currentValue={preOrder.show}
              onValueChange={(val) =>
                onUpdate('actions.preOrderCta', { ...preOrder, show: val })
              }
            />
          </label>
          {preOrder.show && (
            <ActionButtonGroup
              title='Pre-order Button'
              fieldPrefix='actions.preOrderCta'
              button={preOrder}
              currentBp={currentBp}
              onUpdate={onUpdate}
              onActiveSectionChange={onActiveSectionChange}
            />
          )}
        </div>
      </div>
    </ConfigSectionWrapper>
  );
};

export default ProductDetailsActionsSection;
