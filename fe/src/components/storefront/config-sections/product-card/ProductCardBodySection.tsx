import { DeviceBreakpoint } from '@/types/canvas';
import { ProductCardBodyItem } from '@/types/layout-component/commerce-component';
import { useTranslations } from 'next-intl';
import Icon from '../../../ui/Icon';
import { SectionId } from '../../ComponentInspector';
import ConfigInput from '../ConfigInput';
import ConfigLabel from '../ConfigLabel';
import ConfigSectionWrapper from '../ConfigSectionWrapper';
import DataPlaceholderPicker from '../inputs/DataPlaceholderPicker';
import TextConfigGroup, { DEFAULT_TEXT_CONFIG } from '../TextConfigGroup';
import { useSampleProductSource } from './sampleProductSource';

const QUICK_PALETTE = ['#EAB308', '#F59E0B', '#18181B', '#52525B', '#B91C1C'];

const DEFAULT_BODY_ITEMS: Record<
  ProductCardBodyItem['type'],
  ProductCardBodyItem
> = {
  description: {
    type: 'description',
    value: '{{ product.description }}',
    style: {
      textColor: '#52525B',
      textAlign: { desktop: 'left', tablet: 'left', mobile: 'left' },
      fontWeight: 400,
      fontStyle: 'normal',
      decoration: 'none',
    },
  },
  ratings: {
    type: 'ratings',
    value: '4.9',
    ratingType: 'stars',
    color: '#EAB308',
  },
  priceTag: {
    type: 'priceTag',
    value: '{{ product.unitPrice }}',
    currency: '{{ product.currency }}',
    unit: '{{ product.unit }}',
    format: {
      showCurrency: true,
      showUnit: true,
      unitSeparator: '/',
    },
  },
};

type ProductCardBodySectionProps = {
  isOpen: boolean;
  toggleSection: () => void;
  body: ProductCardBodyItem[];
  currentBp: DeviceBreakpoint;
  onUpdate: (pathname: string, value: unknown, bp?: DeviceBreakpoint) => void;
  onActiveSectionChange: (isActive: boolean) => void;
  zIndex: number;
};

const ProductCardBodySection = ({
  isOpen,
  toggleSection,
  body,
  currentBp,
  onUpdate,
  onActiveSectionChange,
  zIndex,
}: ProductCardBodySectionProps) => {
  const t = useTranslations('storefront.sections.cardBody');
  const sampleSource = useSampleProductSource();
  const ratingTypeOptions = { stars: t('stars'), numeral: t('numeral') };
  const unitSeparatorOptions = {
    '/': t('separatorSlash'),
    '.': t('separatorDot'),
    per: t('separatorPer'),
  };
  const id: SectionId = 'product-card-body';

  const existingTypes = new Set(body.map((item) => item.type));

  const handleAddItem = (type: ProductCardBodyItem['type']) => {
    if (existingTypes.has(type)) return;
    onUpdate('content.body', [...body, DEFAULT_BODY_ITEMS[type]]);
  };

  const handleRemoveItem = (index: number) => {
    onUpdate(
      'content.body',
      body.filter((_, idx) => idx !== index),
    );
  };

  const makeStyleProxyUpdate =
    (index: number) =>
    (pathname: string, value: unknown, bp?: DeviceBreakpoint) => {
      const key = pathname.split('.').pop();
      if (!key) return;
      if (key === 'value') {
        onUpdate(`content.body.${index}.value`, value);
        return;
      }
      const styleKey = key === 'txtColor' ? 'textColor' : key;
      onUpdate(`content.body.${index}.style.${styleKey}`, value, bp);
    };

  return (
    <ConfigSectionWrapper
      id={id}
      title={t('title')}
      description={t('description')}
      isOpen={isOpen}
      onToggle={toggleSection}
      zIndex={zIndex}
    >
      <div className='flex flex-col gap-3'>
        {body.map((item, index) => {
          if (item.type === 'description') {
            return (
              <TextConfigGroup
                key={item.type}
                label={t('descriptionField')}
                fieldPrefix={`body-desc-${index}`}
                item={{ value: item.value, ...item.style }}
                defaultColor='#52525B'
                dataSource={sampleSource}
                currentBp={currentBp}
                onUpdate={makeStyleProxyUpdate(index)}
                onActiveSectionChange={onActiveSectionChange}
                onRemove={() => handleRemoveItem(index)}
              />
            );
          }

          if (item.type === 'ratings') {
            return (
              <div
                key={item.type}
                className='flex flex-col gap-3 rounded-lg border border-line bg-highlight-soft/60 p-3'
              >
                <div className='flex items-center justify-between'>
                  <span className='text-xs font-semibold uppercase tracking-wide text-ink'>
                    {t('ratings')}
                  </span>
                  <button
                    type='button'
                    onClick={() => handleRemoveItem(index)}
                    aria-label={t('removeRatings')}
                    title={t('removeRatings')}
                    className='rounded p-0.5 text-ink-subtle transition-colors hover:bg-line/60 hover:text-ink'
                  >
                    <Icon name='trash' className='size-3.5' />
                  </button>
                </div>

                <div className='flex flex-col gap-1.5'>
                  <ConfigLabel
                    label={t('value')}
                    forId={`pc-ratings-value-${index}`}
                  />
                  <DataPlaceholderPicker
                    id={`pc-ratings-value-${index}`}
                    name={`content.body.${index}.value`}
                    currentValue={item.value}
                    source={sampleSource}
                    onValueChange={(val) =>
                      onUpdate(`content.body.${index}.value`, val)
                    }
                    onOpenStateChange={onActiveSectionChange}
                  />
                </div>

                <div className='flex flex-col gap-1.5'>
                  <ConfigLabel
                    label={t('displayType')}
                    forId={`pc-ratings-type-${index}`}
                  />
                  <ConfigInput
                    id={`pc-ratings-type-${index}`}
                    name={`content.body.${index}.ratingType`}
                    inputType='select'
                    selectOptions={ratingTypeOptions}
                    currentValue={item.ratingType}
                    onValueChange={(val) => {
                      if (val === 'stars') {
                        onUpdate(`content.body.${index}`, {
                          type: 'ratings',
                          value: item.value,
                          ratingType: 'stars',
                          color: '#EAB308',
                        });
                      } else if (val === 'numeral') {
                        const { value: _v, ...defaultStyle } =
                          DEFAULT_TEXT_CONFIG;
                        onUpdate(`content.body.${index}`, {
                          type: 'ratings',
                          value: item.value,
                          ratingType: 'numeral',
                          style: defaultStyle,
                        });
                      }
                    }}
                    onOpenStateChange={onActiveSectionChange}
                  />
                </div>

                {item.ratingType === 'stars' ? (
                  <div className='flex flex-col gap-1.5'>
                    <ConfigLabel
                      label={t('starColor')}
                      forId={`pc-ratings-color-${index}`}
                    />
                    <ConfigInput
                      id={`pc-ratings-color-${index}`}
                      name={`content.body.${index}.color`}
                      inputType='color'
                      presets={QUICK_PALETTE}
                      currentValue={item.color}
                      onValueChange={(val) =>
                        onUpdate(`content.body.${index}.color`, val)
                      }
                      onOpenStateChange={onActiveSectionChange}
                    />
                  </div>
                ) : (
                  <TextConfigGroup
                    label={t('numeralStyle')}
                    fieldPrefix={`body-ratings-${index}`}
                    item={{ value: item.value, ...item.style }}
                    dataSource={sampleSource}
                    onUpdate={makeStyleProxyUpdate(index)}
                    onActiveSectionChange={onActiveSectionChange}
                  />
                )}
              </div>
            );
          }

          if (item.type === 'priceTag') {
            return (
              <div
                key={item.type}
                className='flex flex-col gap-3 rounded-lg border border-line bg-highlight-soft/60 p-3'
              >
                <div className='flex items-center justify-between'>
                  <span className='text-xs font-semibold uppercase tracking-wide text-ink'>
                    {t('priceTag')}
                  </span>
                  <button
                    type='button'
                    onClick={() => handleRemoveItem(index)}
                    aria-label={t('removePriceTag')}
                    title={t('removePriceTag')}
                    className='rounded p-0.5 text-ink-subtle transition-colors hover:bg-line/60 hover:text-ink'
                  >
                    <Icon name='trash' className='size-3.5' />
                  </button>
                </div>

                <div className='flex flex-col gap-1.5'>
                  <ConfigLabel
                    label={t('priceValue')}
                    forId={`pc-price-value-${index}`}
                  />
                  <DataPlaceholderPicker
                    id={`pc-price-value-${index}`}
                    name={`content.body.${index}.value`}
                    currentValue={item.value}
                    source={sampleSource}
                    onValueChange={(val) =>
                      onUpdate(`content.body.${index}.value`, val)
                    }
                    onOpenStateChange={onActiveSectionChange}
                  />
                </div>

                <div className='grid grid-cols-2 gap-2'>
                  <div className='flex flex-col gap-1.5'>
                    <ConfigLabel
                      label={t('currency')}
                      forId={`pc-price-currency-${index}`}
                    />
                    <DataPlaceholderPicker
                      id={`pc-price-currency-${index}`}
                      name={`content.body.${index}.currency`}
                      currentValue={item.currency}
                      source={sampleSource}
                      onValueChange={(val) =>
                        onUpdate(`content.body.${index}.currency`, val)
                      }
                      onOpenStateChange={onActiveSectionChange}
                    />
                  </div>

                  <div className='flex flex-col gap-1.5'>
                    <ConfigLabel
                      label={t('unit')}
                      forId={`pc-price-unit-${index}`}
                    />
                    <DataPlaceholderPicker
                      id={`pc-price-unit-${index}`}
                      name={`content.body.${index}.unit`}
                      currentValue={item.unit}
                      source={sampleSource}
                      onValueChange={(val) =>
                        onUpdate(`content.body.${index}.unit`, val)
                      }
                      onOpenStateChange={onActiveSectionChange}
                    />
                  </div>
                </div>

                <div className='flex flex-col gap-1.5'>
                  <ConfigLabel
                    label={t('unitSeparator')}
                    forId={`pc-price-sep-${index}`}
                  />
                  <ConfigInput
                    id={`pc-price-sep-${index}`}
                    name={`content.body.${index}.format.unitSeparator`}
                    inputType='select'
                    selectOptions={unitSeparatorOptions}
                    currentValue={item.format.unitSeparator}
                    onValueChange={(val) =>
                      onUpdate(
                        `content.body.${index}.format.unitSeparator`,
                        val,
                      )
                    }
                    onOpenStateChange={onActiveSectionChange}
                  />
                </div>

                <div className='flex items-center justify-between'>
                  <ConfigLabel
                    label={t('showCurrency')}
                    forId={`pc-price-show-currency-${index}`}
                  />
                  <ConfigInput
                    id={`pc-price-show-currency-${index}`}
                    name={`content.body.${index}.format.showCurrency`}
                    inputType='switch'
                    currentValue={item.format.showCurrency}
                    onValueChange={(checked) =>
                      onUpdate(
                        `content.body.${index}.format.showCurrency`,
                        checked,
                      )
                    }
                  />
                </div>

                <div className='flex items-center justify-between'>
                  <ConfigLabel
                    label={t('showUnit')}
                    forId={`pc-price-show-unit-${index}`}
                  />
                  <ConfigInput
                    id={`pc-price-show-unit-${index}`}
                    name={`content.body.${index}.format.showUnit`}
                    inputType='switch'
                    currentValue={item.format.showUnit}
                    onValueChange={(checked) =>
                      onUpdate(`content.body.${index}.format.showUnit`, checked)
                    }
                  />
                </div>
              </div>
            );
          }

          return null;
        })}

        <div className='flex flex-wrap gap-3 pt-1'>
          {!existingTypes.has('description') && (
            <button
              type='button'
              onClick={() => handleAddItem('description')}
              className='text-[11px] font-medium text-ink-muted hover:text-ink'
            >
              {t('addDescription')}
            </button>
          )}
          {!existingTypes.has('ratings') && (
            <button
              type='button'
              onClick={() => handleAddItem('ratings')}
              className='text-[11px] font-medium text-ink-muted hover:text-ink'
            >
              {t('addRatings')}
            </button>
          )}
          {!existingTypes.has('priceTag') && (
            <button
              type='button'
              onClick={() => handleAddItem('priceTag')}
              className='text-[11px] font-medium text-ink-muted hover:text-ink'
            >
              {t('addPriceTag')}
            </button>
          )}
        </div>
      </div>
    </ConfigSectionWrapper>
  );
};

export default ProductCardBodySection;
