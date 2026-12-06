import { TextConfig } from '@/types/layout-component';
import { ProductDetailsContent } from '@/types/layout-component/commerce-component';
import Icon from '../../../ui/Icon';
import { SectionId } from '../../ComponentInspector';
import ConfigInput from '../ConfigInput';
import ConfigLabel from '../ConfigLabel';
import ConfigSectionWrapper from '../ConfigSectionWrapper';

type ProductDetailsContentSectionProps = {
  isOpen: boolean;
  toggleSection: () => void;
  content: ProductDetailsContent;
  onUpdate: (pathname: string, value: unknown) => void;
  onActiveSectionChange: (isActive: boolean) => void;
  zIndex?: number;
};

const UNIT_SEPARATOR_OPTIONS = {
  '/': '/ (slash)',
  per: 'per',
  '.': '. (dot)',
} as const;

const RATING_TYPE_OPTIONS = {
  stars: 'Stars',
  numeral: 'Numeral',
} as const;

const NOTES_LAYOUT_OPTIONS = {
  accordion: 'Accordion',
  list: 'List',
} as const;

const FONT_WEIGHT_OPTIONS = {
  400: 'Normal (400)',
  500: 'Medium (500)',
  600: 'Semi Bold (600)',
  700: 'Bold (700)',
} as const;

function TextStyleRow({
  label,
  fieldPrefix,
  style,
  onUpdate,
  onActiveSectionChange,
}: Readonly<{
  label: string;
  fieldPrefix: string;
  style: TextConfig;
  onUpdate: (pathname: string, value: unknown) => void;
  onActiveSectionChange: (isActive: boolean) => void;
}>) {
  return (
    <div className='flex flex-col gap-3 rounded-lg border border-zinc-200 bg-zinc-50/60 p-3'>
      <span className='text-xs font-semibold tracking-wide text-zinc-800 uppercase'>
        {label}
      </span>
      <div className='flex flex-col gap-1.5'>
        <ConfigLabel label='Color' forId={`${fieldPrefix}-color`} />
        <ConfigInput
          id={`${fieldPrefix}-color`}
          name={`${fieldPrefix}.textColor`}
          inputType='color'
          currentValue={style.textColor}
          onValueChange={(val) => onUpdate(`${fieldPrefix}.textColor`, val)}
        />
      </div>
      <div className='flex flex-col gap-1.5'>
        <ConfigLabel label='Weight' forId={`${fieldPrefix}-weight`} />
        <ConfigInput
          id={`${fieldPrefix}-weight`}
          name={`${fieldPrefix}.fontWeight`}
          inputType='select'
          currentValue={style.fontWeight}
          selectOptions={FONT_WEIGHT_OPTIONS}
          onValueChange={(val) => onUpdate(`${fieldPrefix}.fontWeight`, val)}
          onOpenStateChange={onActiveSectionChange}
        />
      </div>
    </div>
  );
}

const ProductDetailsContentSection = ({
  isOpen,
  toggleSection,
  content,
  onUpdate,
  onActiveSectionChange,
  zIndex,
}: ProductDetailsContentSectionProps) => {
  return (
    <ConfigSectionWrapper
      id={'product-details-content' as SectionId}
      title='Content'
      description='Customize product title, price, rating, description, and baker notes.'
      isOpen={isOpen}
      onToggle={toggleSection}
      zIndex={zIndex}
    >
      <div className='flex flex-col gap-3'>
        <TextStyleRow
          label='Title Style'
          fieldPrefix='content.title'
          style={content.title}
          onUpdate={onUpdate}
          onActiveSectionChange={onActiveSectionChange}
        />

        <div className='flex items-center justify-between'>
          <ConfigLabel label='Show Brand' forId='pd-brand-show' />
          <ConfigInput
            id='pd-brand-show'
            name='content.brand.show'
            inputType='checkbox'
            value={true}
            currentValue={content.brand.show}
            onValueChange={(val) => onUpdate('content.brand.show', val)}
            onOpenStateChange={onActiveSectionChange}
          />
        </div>

        <div className='flex flex-col gap-3 rounded-lg border border-zinc-200 bg-zinc-50/60 p-3'>
          <span className='text-xs font-semibold tracking-wide text-zinc-800 uppercase'>
            Price Format
          </span>
          <div className='flex items-center justify-between'>
            <ConfigLabel label='Show Currency' forId='pd-price-currency' />
            <ConfigInput
              id='pd-price-currency'
              name='content.price.format.showCurrency'
              inputType='checkbox'
              value={true}
              currentValue={content.price.format.showCurrency}
              onValueChange={(val) =>
                onUpdate('content.price.format.showCurrency', val)
              }
              onOpenStateChange={onActiveSectionChange}
            />
          </div>
          <div className='flex items-center justify-between'>
            <ConfigLabel label='Show Unit' forId='pd-price-unit' />
            <ConfigInput
              id='pd-price-unit'
              name='content.price.format.showUnit'
              inputType='checkbox'
              value={true}
              currentValue={content.price.format.showUnit}
              onValueChange={(val) =>
                onUpdate('content.price.format.showUnit', val)
              }
              onOpenStateChange={onActiveSectionChange}
            />
          </div>
          {content.price.format.showUnit && (
            <div className='flex flex-col gap-1.5'>
              <ConfigLabel label='Unit Separator' forId='pd-price-sep' />
              <ConfigInput
                id='pd-price-sep'
                name='content.price.format.unitSeparator'
                inputType='select'
                currentValue={content.price.format.unitSeparator}
                selectOptions={UNIT_SEPARATOR_OPTIONS}
                onValueChange={(val) =>
                  onUpdate('content.price.format.unitSeparator', val)
                }
                onOpenStateChange={onActiveSectionChange}
              />
            </div>
          )}
        </div>

        {content.ratings.show && (
          <div className='flex flex-col gap-3 rounded-lg border border-zinc-200 bg-zinc-50/60 p-3'>
            <div className='flex items-center justify-between'>
              <span className='text-xs font-semibold tracking-wide text-zinc-800 uppercase'>
                Ratings
              </span>
              <button
                type='button'
                onClick={() => onUpdate('content.ratings.show', false)}
                aria-label='Remove Ratings'
                title='Remove Ratings'
                className='rounded p-0.5 text-zinc-400 transition-colors hover:bg-zinc-200/60 hover:text-zinc-900'
              >
                <Icon name='trash' className='size-3.5' />
              </button>
            </div>
            <div className='flex flex-col gap-1.5'>
              <ConfigLabel label='Rating Type' forId='pd-ratings-type' />
              <ConfigInput
                id='pd-ratings-type'
                name='content.ratings.ratingType'
                inputType='select'
                currentValue={content.ratings.ratingType}
                selectOptions={RATING_TYPE_OPTIONS}
                onValueChange={(val) =>
                  onUpdate('content.ratings.ratingType', val)
                }
                onOpenStateChange={onActiveSectionChange}
              />
            </div>
            <div className='flex flex-col gap-1.5'>
              <ConfigLabel label='Star Color' forId='pd-ratings-color' />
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
          <div className='flex flex-col gap-3 rounded-lg border border-zinc-200 bg-zinc-50/60 p-3'>
            <div className='flex items-center justify-between'>
              <span className='text-xs font-semibold tracking-wide text-zinc-800 uppercase'>
                Stock
              </span>
              <button
                type='button'
                onClick={() => onUpdate('content.stock.show', false)}
                aria-label='Remove Stock'
                title='Remove Stock'
                className='rounded p-0.5 text-zinc-400 transition-colors hover:bg-zinc-200/60 hover:text-zinc-900'
              >
                <Icon name='trash' className='size-3.5' />
              </button>
            </div>
            <div className='flex items-center justify-between'>
              <ConfigLabel label='Show Exact Count' forId='pd-stock-exact' />
              <ConfigInput
                id='pd-stock-exact'
                name='content.stock.showExactCount'
                inputType='checkbox'
                value={true}
                currentValue={content.stock.showExactCount}
                onValueChange={(val) =>
                  onUpdate('content.stock.showExactCount', val)
                }
              />
            </div>
          </div>
        )}

        <div className='flex flex-col gap-3 rounded-lg border border-zinc-200 bg-zinc-50/60 p-3'>
          <span className='text-xs font-semibold tracking-wide text-zinc-800 uppercase'>
            Details
          </span>
          <div className='flex items-center justify-between'>
            <ConfigLabel label='Show Expiration Date' forId='pd-exp-show' />
            <ConfigInput
              id='pd-exp-show'
              name='content.expirationDate.show'
              inputType='checkbox'
              value={true}
              currentValue={content.expirationDate.show}
              onValueChange={(val) =>
                onUpdate('content.expirationDate.show', val)
              }
            />
          </div>
          <div className='flex items-center justify-between'>
            <ConfigLabel label='Show Description' forId='pd-desc-show' />
            <ConfigInput
              id='pd-desc-show'
              name='content.description.show'
              inputType='checkbox'
              value={true}
              currentValue={content.description.show}
              onValueChange={(val) => onUpdate('content.description.show', val)}
            />
          </div>
          <div className='flex items-center justify-between'>
            <ConfigLabel label='Show Tags' forId='pd-tags-show' />
            <ConfigInput
              id='pd-tags-show'
              name='content.showTags'
              inputType='checkbox'
              value={true}
              currentValue={content.showTags}
              onValueChange={(val) => onUpdate('content.showTags', val)}
            />
          </div>
          <div className='flex items-center justify-between'>
            <ConfigLabel label='Show Collections' forId='pd-collections-show' />
            <ConfigInput
              id='pd-collections-show'
              name='content.showCollections'
              inputType='checkbox'
              value={true}
              currentValue={content.showCollections}
              onValueChange={(val) => onUpdate('content.showCollections', val)}
            />
          </div>
        </div>

        {content.notes.show && (
          <div className='flex flex-col gap-3 rounded-lg border border-zinc-200 bg-zinc-50/60 p-3'>
            <div className='flex items-center justify-between'>
              <span className='text-xs font-semibold tracking-wide text-zinc-800 uppercase'>
                Notes
              </span>
              <button
                type='button'
                onClick={() => onUpdate('content.notes.show', false)}
                aria-label='Remove Notes'
                title='Remove Notes'
                className='rounded p-0.5 text-zinc-400 transition-colors hover:bg-zinc-200/60 hover:text-zinc-900'
              >
                <Icon name='trash' className='size-3.5' />
              </button>
            </div>
            <div className='flex flex-col gap-1.5'>
              <ConfigLabel label='Notes Layout' forId='pd-notes-layout' />
              <ConfigInput
                id='pd-notes-layout'
                name='content.notes.layout'
                inputType='select'
                currentValue={content.notes.layout}
                selectOptions={NOTES_LAYOUT_OPTIONS}
                onValueChange={(val) => onUpdate('content.notes.layout', val)}
                onOpenStateChange={onActiveSectionChange}
              />
            </div>
            <div className='flex flex-col gap-1.5'>
              <ConfigLabel label='Notes Heading' forId='pd-notes-heading' />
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

        {(!content.ratings.show || !content.stock.show || !content.notes.show) && (
          <div className='flex flex-wrap gap-3 pt-1'>
            {!content.ratings.show && (
              <button
                type='button'
                onClick={() => onUpdate('content.ratings.show', true)}
                className='text-[11px] font-medium text-zinc-500 hover:text-zinc-900'
              >
                Add Ratings
              </button>
            )}
            {!content.stock.show && (
              <button
                type='button'
                onClick={() => onUpdate('content.stock.show', true)}
                className='text-[11px] font-medium text-zinc-500 hover:text-zinc-900'
              >
                Add Stock
              </button>
            )}
            {!content.notes.show && (
              <button
                type='button'
                onClick={() => onUpdate('content.notes.show', true)}
                className='text-[11px] font-medium text-zinc-500 hover:text-zinc-900'
              >
                Add Notes
              </button>
            )}
          </div>
        )}
      </div>
    </ConfigSectionWrapper>
  );
};

export default ProductDetailsContentSection;
