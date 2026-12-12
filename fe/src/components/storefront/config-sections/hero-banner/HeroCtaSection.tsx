import { DeviceBreakpoint } from '@/types/canvas';
import { resolveResponsiveValue } from '@/utils/layoutClasses';
import { ResponsiveProp } from '@/types/layout-component';
import {
  HeroBannerContentPosition,
  HeroBannerCta,
} from '@/types/layout-component/commerce-component';
import { ButtonStyle } from '@/types/layout-component/leaf-component';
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
const NEW_PRIMARY_CTA: HeroBannerCta = { ...DEFAULT_CTA, label: 'Mua ngay' };
const NEW_SECONDARY_CTA: HeroBannerCta = { ...DEFAULT_CTA, label: 'Xem thêm' };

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
            aria-label={`Remove ${label}`}
            title={`Remove ${label}`}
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
  return (
    <button
      type='button'
      onClick={onClick}
      className='flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-border bg-highlight-soft/70 px-3 py-2 text-xs font-medium text-ink-muted transition-colors hover:border-border hover:bg-surface-soft hover:text-ink cursor-pointer'
    >
      + Add CTA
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
  const id: SectionId = 'hero-cta';
  const activePosition =
    resolveResponsiveValue(ctaPosition, currentBp) ?? 'middle-center'; // default to middle-center

  return (
    <ConfigSectionWrapper
      id={id}
      title='Call to Action'
      description='Configure primary and secondary action buttons and their placement.'
      isOpen={isOpen}
      onToggle={toggleSection}
      zIndex={zIndex}
    >
      {primaryCta || secondaryCta ? (
        <div className='flex flex-col gap-4'>
          {/* CTA Alignment 3x3 Matrix */}
          <PositionConfig
            label='CTA Alignment'
            forId='cta-position'
            ariaLabel='Align CTA'
            onClick={(pos) => onUpdate('ctaPosition', pos, currentBp)}
            position={activePosition}
            breakpoint={currentBp}
          />

          {primaryCta ? (
            <CtaConfigGroup
              label='Primary CTA'
              fieldPrefix='primaryCta'
              cta={primaryCta}
              defaultStyle='solid'
              onUpdate={onUpdate}
              onActiveSectionChange={onActiveSectionChange}
              currentBp={currentBp}
            />
          ) : (
            <AddCtaButton onClick={() => onUpdate('primaryCta', NEW_PRIMARY_CTA)} />
          )}

          {secondaryCta ? (
            <CtaConfigGroup
              label='Secondary CTA'
              fieldPrefix='secondaryCta'
              cta={secondaryCta}
              defaultStyle='outline'
              onUpdate={onUpdate}
              onActiveSectionChange={onActiveSectionChange}
              currentBp={currentBp}
            />
          ) : (
            <AddCtaButton
              onClick={() => onUpdate('secondaryCta', NEW_SECONDARY_CTA)}
            />
          )}
        </div>
      ) : (
        // A banner without buttons still needs a way to add the first one
        <AddCtaButton onClick={() => onUpdate('primaryCta', NEW_PRIMARY_CTA)} />
      )}
    </ConfigSectionWrapper>
  );
};

export default HeroCtaSection;
