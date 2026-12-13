import {
  AspectRatioValue,
  MediaFit,
} from '@/types/layout-component/aspect-ratio';
import { SectionId } from '../../ComponentInspector';
import { useTranslations } from 'next-intl';
import { getFitOptions, getRatioOptions } from '../aspectRatioOptions';
import ConfigInput from '../ConfigInput';
import ConfigLabel from '../ConfigLabel';
import ConfigSectionWrapper from '../ConfigSectionWrapper';
import DataPlaceholderPicker from '../inputs/DataPlaceholderPicker';
import { useSampleProductSource } from './sampleProductSource';

type ProductCardThumbnailSectionProps = {
  isOpen: boolean;
  toggleSection: () => void;
  thumbnail: {
    url: string;
    fit: MediaFit;
    ratio: AspectRatioValue;
  };
  onUpdate: (pathname: string, value: unknown) => void;
  onActiveSectionChange: (isActive: boolean) => void;
  zIndex: number;
};

const ProductCardThumbnailSection = ({
  isOpen,
  toggleSection,
  thumbnail,
  onUpdate,
  onActiveSectionChange,
  zIndex,
}: ProductCardThumbnailSectionProps) => {
  const t = useTranslations('storefront.sections.cardThumbnail');
  const tOptions = useTranslations('storefront.options');
  const sampleSource = useSampleProductSource();
  const id: SectionId = 'product-card-thumbnail';
  const title = t('title');
  const description = t('description');

  return (
    <ConfigSectionWrapper
      id={id}
      title={title}
      description={description}
      isOpen={isOpen}
      onToggle={toggleSection}
      zIndex={zIndex}
    >
      {/* 1. Thumbnail URL */}
      <div className='flex flex-col gap-2'>
        <ConfigLabel label={t('url')} forId='thumbnail-url' />
        <DataPlaceholderPicker
          id='thumbnail-url'
          name='thumbnail.url'
          currentValue={thumbnail.url}
          source={sampleSource}
          onValueChange={(val) => onUpdate('thumbnail.url', val)}
          onOpenStateChange={onActiveSectionChange}
        />
      </div>

      {/* 2. Thumbnail Image Ratio */}
      <div className='flex flex-col gap-2'>
        <ConfigLabel label={t('ratio')} forId='thumbnail-ratio' />
        <ConfigInput
          id='thumbnail-ratio'
          name='thumbnail.ratio'
          inputType='select'
          selectOptions={getRatioOptions(tOptions)}
          currentValue={String(thumbnail.ratio)}
          onValueChange={(val) => onUpdate('thumbnail.ratio', val)}
          onOpenStateChange={onActiveSectionChange}
        />
      </div>

      {/* 3. Thumbnail Image Scale */}
      <div className='flex flex-col gap-2'>
        <ConfigLabel label={t('imageScale')} forId='thumbnail-fit' />
        <ConfigInput
          id='thumbnail-fit'
          name='fit'
          inputType='select'
          selectOptions={getFitOptions(tOptions)}
          currentValue={thumbnail.fit}
          onValueChange={(val) => onUpdate('thumbnail.fit', val)}
          onOpenStateChange={onActiveSectionChange}
        />
      </div>
    </ConfigSectionWrapper>
  );
};

export default ProductCardThumbnailSection;
