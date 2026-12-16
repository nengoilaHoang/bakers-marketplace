import { DeviceBreakpoint } from '@/types/canvas';
import {
  ProductDetailsActionButtonConfig,
  ProductDetailsConfig,
} from '@/types/layout-component/commerce-component';
import { useTranslations } from 'next-intl';
import Icon from '../../../ui/Icon';
import { SectionId } from '../../ComponentInspector';
import ButtonSection from '../ButtonSection';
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
  fieldPrefix: 'actions.addToCartButton' | 'actions.preOrderButton';
  button: ProductDetailsActionButtonConfig;
  currentBp: DeviceBreakpoint;
  onUpdate: (pathname: string, value: unknown, bp?: DeviceBreakpoint) => void;
  onActiveSectionChange: (isActive: boolean) => void;
  onRemove?: () => void;
}>) {
  const t = useTranslations('storefront.sections');
  return (
    <div className='flex flex-col gap-3 rounded-lg border border-line bg-highlight-soft/60 p-3'>
      <div className='flex items-center justify-between'>
        <span className='text-xs font-semibold tracking-wide text-ink uppercase'>
          {title}
        </span>
        {onRemove && (
          <button
            type='button'
            onClick={onRemove}
            aria-label={t('removeItem', { label: title })}
            title={t('removeItem', { label: title })}
            className='rounded p-0.5 text-ink-subtle transition-colors hover:bg-line/60 hover:text-ink'
          >
            <Icon name='trash' className='size-3.5' />
          </button>
        )}
      </div>

      <ButtonSection
        {...button}
        fieldPrefix={fieldPrefix}
        breakpoint={currentBp}
        onUpdate={onUpdate}
        onActiveSectionChange={onActiveSectionChange}
      />
    </div>
  );
}

// label is set when the button is added (initial data, in the vendor's current language)
const DEFAULT_PRE_ORDER_BUTTON: Omit<
  ProductDetailsActionButtonConfig,
  'label'
> = {
  style: 'outline',
  size: { desktop: 'md' },
  padding: { top: 'sm', bottom: 'sm', left: 'md', right: 'md' },
  surfaceTheme: {
    backgroundColor: 'transparent',
    foregroundColor: '#18181B',
  },
};

const ProductDetailsActionsSection = ({
  isOpen,
  toggleSection,
  actions,
  currentBp,
  onUpdate,
  onActiveSectionChange,
  zIndex,
}: ProductDetailsActionsSectionProps) => {
  const t = useTranslations('storefront.sections.pdActions');
  const preOrder = actions.preOrderButton;

  return (
    <ConfigSectionWrapper
      id={'product-details-actions' as SectionId}
      title={t('title')}
      description={t('description')}
      isOpen={isOpen}
      onToggle={toggleSection}
      zIndex={zIndex}
    >
      <div className='flex flex-col gap-3'>
        <div className='flex items-center justify-between'>
          <ConfigLabel label={t('showQuantity')} forId='pd-actions-qty' />
          <ConfigInput
            id='pd-actions-qty'
            name='actions.showQuantitySelector'
            inputType='switch'
            currentValue={actions.showQuantitySelector}
            onValueChange={(val) =>
              onUpdate('actions.showQuantitySelector', val)
            }
            onOpenStateChange={onActiveSectionChange}
          />
        </div>

        {actions.itemNote.show && (
          <div className='flex flex-col gap-3 rounded-lg border border-line bg-highlight-soft/60 p-3'>
            <div className='flex items-center justify-between'>
              <span className='text-xs font-semibold tracking-wide text-ink uppercase'>
                {t('itemNote')}
              </span>
              <button
                type='button'
                onClick={() => onUpdate('actions.itemNote.show', false)}
                aria-label={t('removeItemNote')}
                title={t('removeItemNote')}
                className='rounded p-0.5 text-ink-subtle transition-colors hover:bg-line/60 hover:text-ink'
              >
                <Icon name='trash' className='size-3.5' />
              </button>
            </div>
            <div className='flex flex-col gap-1.5'>
              <ConfigLabel
                label={t('placeholder')}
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
          title={t('addToCartButton')}
          fieldPrefix='actions.addToCartButton'
          button={actions.addToCartButton}
          currentBp={currentBp}
          onUpdate={onUpdate}
          onActiveSectionChange={onActiveSectionChange}
        />

        {preOrder && (
          <ActionButtonGroup
            title={t('preOrderButton')}
            fieldPrefix='actions.preOrderButton'
            button={preOrder}
            currentBp={currentBp}
            onUpdate={onUpdate}
            onActiveSectionChange={onActiveSectionChange}
            onRemove={() => onUpdate('actions.preOrderButton', undefined)}
          />
        )}

        {(!actions.itemNote.show || !preOrder) && (
          <div className='flex flex-wrap gap-3 pt-1'>
            {!actions.itemNote.show && (
              <button
                type='button'
                onClick={() => onUpdate('actions.itemNote.show', true)}
                className='text-[11px] font-medium text-ink-muted hover:text-ink'
              >
                {t('addItemNote')}
              </button>
            )}
            {!preOrder && (
              <button
                type='button'
                onClick={() =>
                  onUpdate('actions.preOrderButton', {
                    ...DEFAULT_PRE_ORDER_BUTTON,
                    label: t('preOrderDefaultLabel'),
                  })
                }
                className='text-[11px] font-medium text-ink-muted hover:text-ink'
              >
                {t('addPreOrderButton')}
              </button>
            )}
          </div>
        )}
      </div>
    </ConfigSectionWrapper>
  );
};

export default ProductDetailsActionsSection;
