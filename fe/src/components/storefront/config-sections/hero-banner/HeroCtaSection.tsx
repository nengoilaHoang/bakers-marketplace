import { DeviceBreakpoint } from '@/types/canvas';
import { resolveResponsiveValue } from '@/utils/layoutClasses';
import { ResponsiveProp } from '@/types/layout-component';
import {
  HeroBannerContentPosition,
  HeroBannerCta,
} from '@/types/layout-component/commerce-component';
import { ButtonStyle } from '@/types/layout-component/leaf-component';
import { useTranslations } from 'next-intl';
import Icon from '../../../ui/Icon';
import { SectionId } from '../../ComponentInspector';
import ButtonSection from '../ButtonSection';
import ConfigSectionWrapper from '../ConfigSectionWrapper';
import PositionConfig from '../PositionConfig';

const DEFAULT_CTA: HeroBannerCta = {
  label: '',
  url: '#',
  style: 'solid',
  size: { desktop: 'md' },
  target: '_self',
  padding: { top: 'sm', bottom: 'sm', left: 'md', right: 'md' },
  surfaceTheme: {
    backgroundColor: 'colorPrimary',
    foregroundColor: 'colorPrimaryForeground',
  },
};

// Nút mới thêm có sẵn chữ để hiện ngay trên banner (banner chỉ vẽ nút có chữ); vendor sửa lại sau.
// Chữ đó là dữ liệu khởi tạo: lấy theo ngôn ngữ vendor đang dùng lúc thêm nút.

type CtaConfigGroupProps = {
  label: string;
  fieldPrefix: 'primaryCta' | 'secondaryCta';
  cta?: HeroBannerCta;
  defaultStyle: ButtonStyle;
  onUpdate: (pathname: string, value: unknown, bp?: DeviceBreakpoint) => void;
  onActiveSectionChange: (isActive: boolean) => void;
  currentBp: DeviceBreakpoint;
};

const CtaConfigGroup = ({
  label,
  fieldPrefix,
  cta,
  defaultStyle,
  onUpdate,
  onActiveSectionChange,
  currentBp,
}: CtaConfigGroupProps) => {
  const t = useTranslations('storefront.sections');
  const current = cta ?? {
    ...DEFAULT_CTA,
    style: defaultStyle,
  };

  return (
    <div className='flex flex-col gap-3 rounded-lg border border-line bg-highlight-soft/60 p-3'>
      <div className='flex items-center justify-between'>
        <span className='text-xs font-semibold tracking-wide text-ink uppercase'>
          {label}
        </span>
        {cta && (
          <button
            type='button'
            onClick={() => onUpdate(fieldPrefix, undefined)}
            aria-label={t('removeItem', { label })}
            title={t('removeItem', { label })}
            className='rounded p-0.5 text-ink-subtle transition-colors hover:bg-line/60 hover:text-ink'
          >
            <Icon name='trash' className='size-3.5' />
          </button>
        )}
      </div>

      <ButtonSection
        {...current}
        fieldPrefix={fieldPrefix}
        breakpoint={currentBp}
        onUpdate={onUpdate}
        onActiveSectionChange={onActiveSectionChange}
      />
    </div>
  );
};

const AddCtaButton = ({ onClick }: { onClick: () => void }) => {
  const t = useTranslations('storefront.sections.heroCta');
  return (
    <button
      type='button'
      onClick={onClick}
      className='flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-border bg-highlight-soft/70 px-3 py-2 text-xs font-medium text-ink-muted transition-colors hover:border-border hover:bg-surface-soft hover:text-ink cursor-pointer'
    >
      {t('add')}
    </button>
  );
};

type HeroCtaSectionProps = {
  isOpen: boolean;
  toggleSection: () => void;
  ctaPosition?: ResponsiveProp<HeroBannerContentPosition>;
  primaryCta?: HeroBannerCta;
  secondaryCta?: HeroBannerCta;
  onUpdate: (pathname: string, value: unknown, bp?: DeviceBreakpoint) => void;
  onActiveSectionChange: (isActive: boolean) => void;
  zIndex: number;
  currentBp: DeviceBreakpoint;
};

const HeroCtaSection = ({
  isOpen,
  toggleSection,
  ctaPosition,
  primaryCta,
  secondaryCta,
  onUpdate,
  onActiveSectionChange,
  zIndex,
  currentBp,
}: HeroCtaSectionProps) => {
  const t = useTranslations('storefront.sections.heroCta');
  const id: SectionId = 'hero-cta';
  const newPrimaryCta: HeroBannerCta = {
    ...DEFAULT_CTA,
    label: t('newPrimaryLabel'),
  };
  const newSecondaryCta: HeroBannerCta = {
    ...DEFAULT_CTA,
    label: t('newSecondaryLabel'),
  };
  const activePosition =
    resolveResponsiveValue(ctaPosition, currentBp) ?? 'middle-center'; // default to middle-center

  return (
    <ConfigSectionWrapper
      id={id}
      title={t('title')}
      description={t('description')}
      isOpen={isOpen}
      onToggle={toggleSection}
      zIndex={zIndex}
    >
      {primaryCta || secondaryCta ? (
        <div className='flex flex-col gap-4'>
          {/* CTA Alignment 3x3 Matrix */}
          <PositionConfig
            label={t('alignment')}
            forId='cta-position'
            ariaLabel={t('alignAria')}
            onClick={(pos) => onUpdate('ctaPosition', pos, currentBp)}
            position={activePosition}
            breakpoint={currentBp}
          />

          {primaryCta ? (
            <CtaConfigGroup
              label={t('primary')}
              fieldPrefix='primaryCta'
              cta={primaryCta}
              defaultStyle='solid'
              onUpdate={onUpdate}
              onActiveSectionChange={onActiveSectionChange}
              currentBp={currentBp}
            />
          ) : (
            <AddCtaButton onClick={() => onUpdate('primaryCta', newPrimaryCta)} />
          )}

          {secondaryCta ? (
            <CtaConfigGroup
              label={t('secondary')}
              fieldPrefix='secondaryCta'
              cta={secondaryCta}
              defaultStyle='outline'
              onUpdate={onUpdate}
              onActiveSectionChange={onActiveSectionChange}
              currentBp={currentBp}
            />
          ) : (
            <AddCtaButton
              onClick={() => onUpdate('secondaryCta', newSecondaryCta)}
            />
          )}
        </div>
      ) : (
        // A banner without buttons still needs a way to add the first one
        <AddCtaButton onClick={() => onUpdate('primaryCta', newPrimaryCta)} />
      )}
    </ConfigSectionWrapper>
  );
};

export default HeroCtaSection;
