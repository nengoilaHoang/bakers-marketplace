import { TextConfig } from '@/types/layout-component';
import { ProductDetailsContent } from '@/types/layout-component/commerce-component';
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
}: {
  label: string;
  fieldPrefix: string;
  style: TextConfig;
  onUpdate: (pathname: string, value: unknown) => void;
  onActiveSectionChange: (isActive: boolean) => void;
}) {
  return (
    <div className='flex flex-col gap-2 rounded-md border border-zinc-200 bg-zinc-50/60 p-2.5'>
      <span className='text-[11px] font-semibold tracking-wide text-zinc-700 uppercase'>
        {label}
      </span>
      <div className='grid grid-cols-2 gap-2'>
        <div className='flex flex-col gap-1'>
          <ConfigLabel label='Color' forId={`${fieldPrefix}-color`} />
          <ConfigInput
            id={`${fieldPrefix}-color`}
            name={`${fieldPrefix}.textColor`}
            inputType='color'
            currentValue={style.textColor}
            onValueChange={(val) => onUpdate(`${fieldPrefix}.textColor`, val)}
          />
        </div>
        <div className='flex flex-col gap-1'>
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
      isOpen={isOpen}
      onToggle={toggleSection}
      zIndex={zIndex}
    >
      <div className='flex flex-col gap-4'>
        <TextStyleRow
          label='Title Style'
          fieldPrefix='content.title'
          style={content.title}
          onUpdate={onUpdate}
          onActiveSectionChange={onActiveSectionChange}
        />

        <div className='flex flex-col gap-2 rounded-md border border-zinc-200 bg-zinc-50/60 p-2.5'>
          <label className='flex items-center justify-between text-xs font-medium text-zinc-700'>
            <span>Show Brand</span>
            <ConfigInput
              id='pd-brand-show'
              name='content.brand.show'
              inputType='checkbox'
              currentValue={content.brand.show}
              onValueChange={(val) => onUpdate('content.brand.show', val)}
            />
          </label>
        </div>

        <div className='flex flex-col gap-2 rounded-md border border-zinc-200 bg-zinc-50/60 p-2.5'>
          <span className='text-[11px] font-semibold tracking-wide text-zinc-700 uppercase'>
            Price Format
          </span>
          <label className='flex items-center justify-between text-xs font-medium text-zinc-700'>
            <span>Show Currency</span>
            <ConfigInput
              id='pd-price-currency'
              name='content.price.format.showCurrency'
              inputType='checkbox'
              currentValue={content.price.format.showCurrency}
              onValueChange={(val) =>
                onUpdate('content.price.format.showCurrency', val)
              }
            />
          </label>
          <label className='flex items-center justify-between text-xs font-medium text-zinc-700'>
            <span>Show Unit</span>
            <ConfigInput
              id='pd-price-unit'
              name='content.price.format.showUnit'
              inputType='checkbox'
              currentValue={content.price.format.showUnit}
              onValueChange={(val) =>
                onUpdate('content.price.format.showUnit', val)
              }
            />
          </label>
          {content.price.format.showUnit && (
            <div className='flex flex-col gap-1'>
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

        <div className='flex flex-col gap-2 rounded-md border border-zinc-200 bg-zinc-50/60 p-2.5'>
          <label className='flex items-center justify-between text-xs font-medium text-zinc-700'>
            <span>Show Ratings</span>
            <ConfigInput
              id='pd-ratings-show'
              name='content.ratings.show'
              inputType='checkbox'
              currentValue={content.ratings.show}
              onValueChange={(val) => onUpdate('content.ratings.show', val)}
            />
          </label>
          {content.ratings.show && (
            <>
              <div className='flex flex-col gap-1'>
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
              <div className='flex flex-col gap-1'>
                <ConfigLabel label='Star Color' forId='pd-ratings-color' />
                <ConfigInput
                  id='pd-ratings-color'
                  name='content.ratings.color'
                  inputType='color'
                  currentValue={content.ratings.color}
                  onValueChange={(val) =>
                    onUpdate('content.ratings.color', val)
                  }
                />
              </div>
            </>
          )}
        </div>

        <div className='flex flex-col gap-2 rounded-md border border-zinc-200 bg-zinc-50/60 p-2.5'>
          <label className='flex items-center justify-between text-xs font-medium text-zinc-700'>
            <span>Show Stock</span>
            <ConfigInput
              id='pd-stock-show'
              name='content.stock.show'
              inputType='checkbox'
              currentValue={content.stock.show}
              onValueChange={(val) => onUpdate('content.stock.show', val)}
            />
          </label>
          {content.stock.show && (
            <label className='flex items-center justify-between text-xs font-medium text-zinc-700'>
              <span>Show Exact Count</span>
              <ConfigInput
                id='pd-stock-exact'
                name='content.stock.showExactCount'
                inputType='checkbox'
                currentValue={content.stock.showExactCount}
                onValueChange={(val) =>
                  onUpdate('content.stock.showExactCount', val)
                }
              />
            </label>
          )}
        </div>

        <div className='flex flex-col gap-2 rounded-md border border-zinc-200 bg-zinc-50/60 p-2.5'>
          <label className='flex items-center justify-between text-xs font-medium text-zinc-700'>
            <span>Show Expiration Date</span>
            <ConfigInput
              id='pd-exp-show'
              name='content.expirationDate.show'
              inputType='checkbox'
              currentValue={content.expirationDate.show}
              onValueChange={(val) =>
                onUpdate('content.expirationDate.show', val)
              }
            />
          </label>
          <label className='flex items-center justify-between text-xs font-medium text-zinc-700'>
            <span>Show Description</span>
            <ConfigInput
              id='pd-desc-show'
              name='content.description.show'
              inputType='checkbox'
              currentValue={content.description.show}
              onValueChange={(val) => onUpdate('content.description.show', val)}
            />
          </label>
          <label className='flex items-center justify-between text-xs font-medium text-zinc-700'>
            <span>Show Tags</span>
            <ConfigInput
              id='pd-tags-show'
              name='content.showTags'
              inputType='checkbox'
              currentValue={content.showTags}
              onValueChange={(val) => onUpdate('content.showTags', val)}
            />
          </label>
          <label className='flex items-center justify-between text-xs font-medium text-zinc-700'>
            <span>Show Collections</span>
            <ConfigInput
              id='pd-collections-show'
              name='content.showCollections'
              inputType='checkbox'
              currentValue={content.showCollections}
              onValueChange={(val) => onUpdate('content.showCollections', val)}
            />
          </label>
        </div>

        <div className='flex flex-col gap-2 rounded-md border border-zinc-200 bg-zinc-50/60 p-2.5'>
          <label className='flex items-center justify-between text-xs font-medium text-zinc-700'>
            <span>Show Notes</span>
            <ConfigInput
              id='pd-notes-show'
              name='content.notes.show'
              inputType='checkbox'
              currentValue={content.notes.show}
              onValueChange={(val) => onUpdate('content.notes.show', val)}
            />
          </label>
          {content.notes.show && (
            <>
              <div className='flex flex-col gap-1'>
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
              <div className='flex flex-col gap-1'>
                <ConfigLabel label='Notes Heading' forId='pd-notes-heading' />
                <ConfigInput
                  id='pd-notes-heading'
                  name='content.notes.heading'
                  inputType='text'
                  currentValue={content.notes.heading}
                  onValueChange={(val) =>
                    onUpdate('content.notes.heading', val)
                  }
                />
              </div>
            </>
          )}
        </div>
      </div>
    </ConfigSectionWrapper>
  );
};

export default ProductDetailsContentSection;
