import { DeviceBreakpoint } from '@/types/canvas';
import { SectionId } from '../../ComponentInspector';
import ConfigSectionWrapper from '../ConfigSectionWrapper';
import TextConfigGroup, {
  DEFAULT_TEXT_CONFIG,
  TextConfigItem,
} from '../TextConfigGroup';
import { useSampleProductSource } from './sampleProductSource';
import { useTranslations } from 'next-intl';

const AddConfigButton = ({
  onClick,
  text,
}: {
  onClick: () => void;
  text: string;
}) => {
  return (
    <button
      type='button'
      onClick={onClick}
      className='flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-border bg-highlight-soft/70 px-3 py-2 text-xs font-medium text-ink-muted transition-colors hover:border-border hover:bg-surface-soft hover:text-ink cursor-pointer'
    >
      {text}
    </button>
  );
};

type ProductCardHeaderSectionProps = {
  isOpen: boolean;
  toggleSection: () => void;
  title: TextConfigItem;
  subtitle?: TextConfigItem;
  currentBp: DeviceBreakpoint;
  onUpdate: (pathname: string, value: unknown, bp?: DeviceBreakpoint) => void;
  onActiveSectionChange: (isActive: boolean) => void;
  zIndex: number;
};

const ProductCardHeaderSection = ({
  isOpen,
  toggleSection,
  title,
  subtitle,
  currentBp,
  onUpdate,
  onActiveSectionChange,
  zIndex,
}: ProductCardHeaderSectionProps) => {
  const t = useTranslations('storefront.sections.cardHeader');
  const sampleSource = useSampleProductSource();
  const id: SectionId = 'product-card-header';
  const titleString = t('title');
  const description = t('description');

  const handleAddSubtitle = () => {
    onUpdate('content.header.subtitle', {
      ...DEFAULT_TEXT_CONFIG,
    });
  };

  return (
    <ConfigSectionWrapper
      id={id}
      title={titleString}
      description={description}
      isOpen={isOpen}
      onToggle={toggleSection}
      zIndex={zIndex}
    >
      <TextConfigGroup
        label={t('titleField')}
        fieldPrefix='content.header.title'
        item={title}
        defaultColor='#71717A'
        dataSource={sampleSource}
        currentBp={currentBp}
        onUpdate={onUpdate}
        onActiveSectionChange={onActiveSectionChange}
      />
      {subtitle ? (
        <TextConfigGroup
          label={t('subtitle')}
          fieldPrefix='content.header.subtitle'
          item={subtitle}
          dataSource={sampleSource}
          currentBp={currentBp}
          onUpdate={onUpdate}
          onActiveSectionChange={onActiveSectionChange}
          onRemove={() => onUpdate('content.header.subtitle', undefined)}
        />
      ) : (
        <AddConfigButton onClick={handleAddSubtitle} text={t('addSubtitle')} />
      )}
    </ConfigSectionWrapper>
  );
};

export default ProductCardHeaderSection;
