import { DeviceBreakpoint } from '@/types/canvas';
import { ProductDetailsContent } from '@/types/layout-component/commerce-component';
import { useTranslations } from 'next-intl';
import Icon from '../../../ui/Icon';
import { SectionId } from '../../ComponentInspector';
import ConfigInput from '../ConfigInput';
import ConfigLabel from '../ConfigLabel';
import ConfigSectionWrapper from '../ConfigSectionWrapper';
import TextConfigGroup from '../TextConfigGroup';

type ProductDetailsContentSectionProps = {
  isOpen: boolean;
  toggleSection: () => void;
  content: ProductDetailsContent;
  currentBp: DeviceBreakpoint;
  onUpdate: (pathname: string, value: unknown, bp?: DeviceBreakpoint) => void;
  onActiveSectionChange: (isActive: boolean) => void;
  zIndex?: number;
};

const ProductDetailsContentSection = ({
  isOpen,
  toggleSection,
  content,
  currentBp,
  onUpdate,
  onActiveSectionChange,
  zIndex,
}: ProductDetailsContentSectionProps) => {
  const t = useTranslations('storefront.sections.pdContent');
  const tCard = useTranslations('storefront.sections.cardBody');
  const unitSeparatorOptions = {
    '/': tCard('separatorSlash'),
    per: tCard('separatorPer'),
    '.': tCard('separatorDot'),
  };
  const ratingTypeOptions = {
    stars: tCard('stars'),
    numeral: tCard('numeral'),
  };
  const notesLayoutOptions = { accordion: t('accordion'), list: t('list') };
  return (
    <ConfigSectionWrapper
      id={'product-details-content' as SectionId}
      title={t('title')}
      description={t('description')}
      isOpen={isOpen}
      onToggle={toggleSection}
      zIndex={zIndex}
    >
      <div className='flex flex-col gap-3'>
        <TextConfigGroup
          label={t('titleStyle')}
          fieldPrefix='content.title'
          item={content.title}
          defaultColor='colorTextPrimary'
          currentBp={currentBp}
          onUpdate={onUpdate}
          onActiveSectionChange={onActiveSectionChange}
        />

        <div className='flex items-center justify-between'>
          <ConfigLabel label={t('showBrand')} forId='pd-brand-show' />
          <ConfigInput
            id='pd-brand-show'
            name='content.brand.show'
            inputType='switch'
            currentValue={content.brand.show}
            onValueChange={(val) => onUpdate('content.brand.show', val)}
            onOpenStateChange={onActiveSectionChange}
          />
        </div>

        <div className='flex flex-col gap-3 rounded-lg border border-line bg-highlight-soft/60 p-3'>
          <span className='text-xs font-semibold tracking-wide text-ink uppercase'>
            {t('priceFormat')}
          </span>
          <div className='flex items-center justify-between'>
            <ConfigLabel
              label={tCard('showCurrency')}
              forId='pd-price-currency'
            />
            <ConfigInput
              id='pd-price-currency'
              name='content.price.format.showCurrency'
              inputType='switch'
              currentValue={content.price.format.showCurrency}
              onValueChange={(val) =>
                onUpdate('content.price.format.showCurrency', val)
              }
              onOpenStateChange={onActiveSectionChange}
            />
          </div>
          <div className='flex items-center justify-between'>
            <ConfigLabel label={tCard('showUnit')} forId='pd-price-unit' />
            <ConfigInput
              id='pd-price-unit'
              name='content.price.format.showUnit'
              inputType='switch'
              currentValue={content.price.format.showUnit}
              onValueChange={(val) =>
                onUpdate('content.price.format.showUnit', val)
              }
              onOpenStateChange={onActiveSectionChange}
            />
          </div>
          {content.price.format.showUnit && (
            <div className='flex flex-col gap-1.5'>
              <ConfigLabel
                label={tCard('unitSeparator')}
                forId='pd-price-sep'
              />
              <ConfigInput
                id='pd-price-sep'
                name='content.price.format.unitSeparator'
                inputType='select'
                currentValue={content.price.format.unitSeparator}
                selectOptions={unitSeparatorOptions}
                onValueChange={(val) =>
                  onUpdate('content.price.format.unitSeparator', val)
                }
                onOpenStateChange={onActiveSectionChange}
              />
            </div>
          )}
        </div>

        {content.ratings.show && (
          <div className='flex flex-col gap-3 rounded-lg border border-line bg-highlight-soft/60 p-3'>
            <div className='flex items-center justify-between'>
              <span className='text-xs font-semibold tracking-wide text-ink uppercase'>
                {tCard('ratings')}
              </span>
              <button
                type='button'
                onClick={() => onUpdate('content.ratings.show', false)}
                aria-label={tCard('removeRatings')}
                title={tCard('removeRatings')}
                className='rounded p-0.5 text-ink-subtle transition-colors hover:bg-line/60 hover:text-ink'
              >
                <Icon name='trash' className='size-3.5' />
              </button>
            </div>
            <div className='flex flex-col gap-1.5'>
              <ConfigLabel label={t('ratingType')} forId='pd-ratings-type' />
              <ConfigInput
                id='pd-ratings-type'
                name='content.ratings.ratingType'
                inputType='select'
                currentValue={content.ratings.ratingType}
                selectOptions={ratingTypeOptions}
                onValueChange={(val) =>
                  onUpdate('content.ratings.ratingType', val)
                }
                onOpenStateChange={onActiveSectionChange}
              />
            </div>
            <div className='flex flex-col gap-1.5'>
              <ConfigLabel
                label={tCard('starColor')}
                forId='pd-ratings-color'
              />
              <ConfigInput
                id='pd-ratings-color'
                name='content.ratings.color'
                inputType='color'
                currentValue={content.ratings.color}
                onValueChange={(val) => onUpdate('content.ratings.color', val)}
                onOpenStateChange={onActiveSectionChange}
              />
            </div>
          </div>
        )}

        {content.stock.show && (
          <div className='flex flex-col gap-3 rounded-lg border border-line bg-highlight-soft/60 p-3'>
            <div className='flex items-center justify-between'>
              <span className='text-xs font-semibold tracking-wide text-ink uppercase'>
                {t('stock')}
              </span>
              <button
                type='button'
                onClick={() => onUpdate('content.stock.show', false)}
                aria-label={t('removeStock')}
                title={t('removeStock')}
                className='rounded p-0.5 text-ink-subtle transition-colors hover:bg-line/60 hover:text-ink'
              >
                <Icon name='trash' className='size-3.5' />
              </button>
            </div>
            <div className='flex items-center justify-between'>
              <ConfigLabel label={t('showExactCount')} forId='pd-stock-exact' />
              <ConfigInput
                id='pd-stock-exact'
                name='content.stock.showExactCount'
                inputType='switch'
                currentValue={content.stock.showExactCount}
                onValueChange={(val) =>
                  onUpdate('content.stock.showExactCount', val)
                }
              />
            </div>
          </div>
        )}

        <div className='flex flex-col gap-3 rounded-lg border border-line bg-highlight-soft/60 p-3'>
          <span className='text-xs font-semibold tracking-wide text-ink uppercase'>
            {t('details')}
          </span>
          <div className='flex items-center justify-between'>
            <ConfigLabel label={t('showExpiration')} forId='pd-exp-show' />
            <ConfigInput
              id='pd-exp-show'
              name='content.expirationDate.show'
              inputType='switch'
              currentValue={content.expirationDate.show}
              onValueChange={(val) =>
                onUpdate('content.expirationDate.show', val)
              }
            />
          </div>
          <div className='flex items-center justify-between'>
            <ConfigLabel label={t('showDescription')} forId='pd-desc-show' />
            <ConfigInput
              id='pd-desc-show'
              name='content.description.show'
              inputType='switch'
              currentValue={content.description.show}
              onValueChange={(val) => onUpdate('content.description.show', val)}
            />
          </div>
          <div className='flex items-center justify-between'>
            <ConfigLabel label={t('showTags')} forId='pd-tags-show' />
            <ConfigInput
              id='pd-tags-show'
              name='content.showTags'
              inputType='switch'
              currentValue={content.showTags}
              onValueChange={(val) => onUpdate('content.showTags', val)}
            />
          </div>
          <div className='flex items-center justify-between'>
            <ConfigLabel
              label={t('showCollections')}
              forId='pd-collections-show'
            />
            <ConfigInput
              id='pd-collections-show'
              name='content.showCollections'
              inputType='switch'
              currentValue={content.showCollections}
              onValueChange={(val) => onUpdate('content.showCollections', val)}
            />
          </div>
        </div>

        {content.notes.show && (
          <div className='flex flex-col gap-3 rounded-lg border border-line bg-highlight-soft/60 p-3'>
            <div className='flex items-center justify-between'>
              <span className='text-xs font-semibold tracking-wide text-ink uppercase'>
                {t('notes')}
              </span>
              <button
                type='button'
                onClick={() => onUpdate('content.notes.show', false)}
                aria-label={t('removeNotes')}
                title={t('removeNotes')}
                className='rounded p-0.5 text-ink-subtle transition-colors hover:bg-line/60 hover:text-ink'
              >
                <Icon name='trash' className='size-3.5' />
              </button>
            </div>
            <div className='flex flex-col gap-1.5'>
              <ConfigLabel label={t('notesLayout')} forId='pd-notes-layout' />
              <ConfigInput
                id='pd-notes-layout'
                name='content.notes.layout'
                inputType='select'
                currentValue={content.notes.layout}
                selectOptions={notesLayoutOptions}
                onValueChange={(val) => onUpdate('content.notes.layout', val)}
                onOpenStateChange={onActiveSectionChange}
              />
            </div>
            <div className='flex flex-col gap-1.5'>
              <ConfigLabel label={t('notesHeading')} forId='pd-notes-heading' />
              <ConfigInput
                id='pd-notes-heading'
                name='content.notes.heading'
                inputType='text'
                currentValue={content.notes.heading}
                onValueChange={(val) => onUpdate('content.notes.heading', val)}
              />
            </div>
          </div>
        )}

        {(!content.ratings.show ||
          !content.stock.show ||
          !content.notes.show) && (
          <div className='flex flex-wrap gap-3 pt-1'>
            {!content.ratings.show && (
              <button
                type='button'
                onClick={() => onUpdate('content.ratings.show', true)}
                className='text-[11px] font-medium text-ink-muted hover:text-ink'
              >
                {tCard('addRatings')}
              </button>
            )}
            {!content.stock.show && (
              <button
                type='button'
                onClick={() => onUpdate('content.stock.show', true)}
                className='text-[11px] font-medium text-ink-muted hover:text-ink'
              >
                {t('addStock')}
              </button>
            )}
            {!content.notes.show && (
              <button
                type='button'
                onClick={() => onUpdate('content.notes.show', true)}
                className='text-[11px] font-medium text-ink-muted hover:text-ink'
              >
                {t('addNotes')}
              </button>
            )}
          </div>
        )}
      </div>
    </ConfigSectionWrapper>
  );
};

export default ProductDetailsContentSection;
