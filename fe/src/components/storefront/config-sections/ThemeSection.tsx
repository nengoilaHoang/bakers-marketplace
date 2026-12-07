import { SurfaceTheme } from '@/types/layout-component';
import { SectionId } from '../ComponentInspector';
import ConfigInput from './ConfigInput';
import ConfigLabel from './ConfigLabel';
import ConfigSectionWrapper from './ConfigSectionWrapper';

type ThemeSectionProps = {
  isOpen: boolean;
  toggleSection: () => void;
  surfaceTheme: SurfaceTheme;
  borderRadius?: number | string;
  onUpdate: (pathname: string, value: unknown) => void;
  onActiveSectionChange: (isActive: boolean) => void;
  zIndex: number;
};

const SURFACE_THEME_TOKENS = {
  default: 'Default',
  surface: 'Surface',
  primary: 'Primary',
  secondary: 'Secondary',
  accent: 'Accent',
} as const;

const ThemeSection = ({
  isOpen,
  toggleSection,
  surfaceTheme,
  borderRadius,
  onUpdate,
  onActiveSectionChange,
  zIndex,
}: ThemeSectionProps) => {
  const id: SectionId = 'theme';
  const title = 'Theme Surface';
  const description = 'Select a theme surface and corner radius.';
  const name = 'surfaceTheme';

  const numericBorderRadius =
    typeof borderRadius === 'number'
      ? borderRadius
      : Number.parseFloat(String(borderRadius ?? 0)) || 0;

  return (
    <ConfigSectionWrapper
      id={id}
      title={title}
      description={description}
      isOpen={isOpen}
      onToggle={toggleSection}
      zIndex={zIndex}
    >
      <div className='flex flex-col gap-3'>
        <div className='flex flex-row justify-between items-center gap-2'>
          <ConfigLabel label='Surface Theme' forId='surface-theme' />
          <ConfigInput
            id='surface-theme'
            name={name}
            inputType='select'
            selectOptions={SURFACE_THEME_TOKENS}
            currentValue={surfaceTheme ?? 'default'}
            onValueChange={(val) => onUpdate(name, val)}
            onOpenStateChange={onActiveSectionChange}
          />
        </div>

        <div className='flex flex-row justify-between items-center gap-2'>
          <ConfigLabel label='Border Radius' forId='box-border-radius' />
          <ConfigInput
            id='box-border-radius'
            name='borderRadius'
            inputType='number'
            min={0}
            max={128}
            step={1}
            suffix='px'
            currentValue={numericBorderRadius}
            onValueChange={(val) => onUpdate('borderRadius', val)}
            onOpenStateChange={onActiveSectionChange}
          />
        </div>
      </div>
    </ConfigSectionWrapper>
  );
};

export default ThemeSection;
