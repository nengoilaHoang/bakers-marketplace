import { DeviceBreakpoint } from '@/types/canvas';
import { resolveResponsiveValue } from '@/utils/layoutClasses';
import { HeroBannerContent } from '@/types/layout-component/commerce-component';
import { useTranslations } from 'next-intl';
import { SectionId } from '../../ComponentInspector';
import ConfigInput from '../ConfigInput';
import ConfigLabel from '../ConfigLabel';
import ConfigSectionWrapper from '../ConfigSectionWrapper';
import PositionConfig from '../PositionConfig';
import TextConfigGroup, { TextConfigItem } from '../TextConfigGroup';

const DEFAULT_TEXT_ITEM: TextConfigItem = {
  value: '',
  textAlign: { desktop: 'left' },
  decoration: 'none',
  textColor: '#71717A',
  fontWeight: 400,
  fontStyle: 'normal',
};

const AddSectionButton = ({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) => {
  return (
    <button
      type='button'
      onClick={onClick}
      className='self-start text-[11px] font-medium text-ink-muted hover:text-ink'
    >
      {label}
    </button>
  );
};

type HeroContentSectionProps = {
  isOpen: boolean;
  toggleSection: () => void;
  content: HeroBannerContent;
  onUpdate: (pathname: string, value: unknown, bp?: DeviceBreakpoint) => void;
  onActiveSectionChange: (isActive: boolean) => void;
  zIndex: number;
  currentBp: DeviceBreakpoint;
};

const HeroContentSection = ({
  isOpen,
  toggleSection,
  content,
  onUpdate,
  onActiveSectionChange,
  zIndex,
  currentBp,
}: HeroContentSectionProps) => {
  const t = useTranslations('storefront.sections.heroContent');
  const id: SectionId = 'hero-content';
  const title = t('title');
  const description = t('description');
  const contentSizeOptions = {
    compact: t('compact'),
    medium: t('medium'),
    large: t('large'),
    impact: t('impact'),
  };

  return (
    <ConfigSectionWrapper
      id={id}
      title={title}
      description={description}
      isOpen={isOpen}
      onToggle={toggleSection}
      zIndex={zIndex}
    >
      <div className='flex flex-col gap-4'>
        {/* Alignment 3x3 Matrix */}
        <PositionConfig
          label={t('alignment')}
          forId='content-position'
          ariaLabel={t('alignAria')}
          onClick={(position) =>
            onUpdate('contentPosition', position, currentBp)
          }
          position={
            resolveResponsiveValue(content.contentPosition, currentBp) ??
            'middle-center'
          }
          breakpoint={currentBp}
        />

        {/* Content Sizing */}
        <div className='flex flex-col gap-1.5'>
          <ConfigLabel label={t('sizing')} forId={`content-size`} />
          <ConfigInput
            id='banner-content-size'
            name='contentSize'
            inputType='select'
            selectOptions={contentSizeOptions}
            currentValue={content.contentSize}
            onValueChange={(val) => onUpdate('contentSize', val)}
          />
        </div>

        {/* Eyebrow Controls */}
        {content.eyebrow !== undefined ? (
          <TextConfigGroup
            label={t('eyebrow')}
            fieldPrefix='eyebrow'
            item={content.eyebrow}
            defaultColor='#71717A'
            currentBp={currentBp}
            onUpdate={onUpdate}
            onActiveSectionChange={onActiveSectionChange}
          />
        ) : (
          <AddSectionButton
            label={t('addEyebrow')}
            onClick={() => onUpdate('eyebrow', DEFAULT_TEXT_ITEM)}
          />
        )}

        {/* Title Controls */}
        {content.title !== undefined && (
          <TextConfigGroup
            label={t('titleField')}
            fieldPrefix='title'
            item={content.title}
            defaultColor='#000000'
            currentBp={currentBp}
            onUpdate={onUpdate}
            onActiveSectionChange={onActiveSectionChange}
          />
        )}

        {/* Subtitle Controls */}
        {content.subtitle !== undefined && (
          <TextConfigGroup
            label={t('subtitle')}
            fieldPrefix='subtitle'
            item={content.subtitle}
            defaultColor='#71717A'
            currentBp={currentBp}
            onUpdate={onUpdate}
            onActiveSectionChange={onActiveSectionChange}
          />
        )}
      </div>
    </ConfigSectionWrapper>
  );
};

export default HeroContentSection;
