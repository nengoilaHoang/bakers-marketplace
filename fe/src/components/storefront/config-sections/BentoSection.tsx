import { DeviceBreakpoint } from '@/types/canvas';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { SectionId } from '../ComponentInspector';
import BreakpointContainer from './BreakpointContainer';
import ConfigInput from './ConfigInput';
import ConfigLabel from './ConfigLabel';
import ConfigSectionWrapper from './ConfigSectionWrapper';

type BentoSectionProps = {
  isOpen: boolean;
  toggleSection: () => void;
  span: {
    col: number;
    row: number;
  };
  onUpdate: (pathname: string, value: unknown) => void;
  onActiveSectionChange: (isActive: boolean) => void;
  zIndex: number;
  currentBp: DeviceBreakpoint;
};

const BentoSection = ({
  isOpen,
  toggleSection,
  span,
  onUpdate,
  onActiveSectionChange,
  zIndex,
  currentBp,
}: BentoSectionProps) => {
  const t = useTranslations('storefront.sections.bento');
  const id: SectionId = 'bento';
  const title = t('title');
  const description = t('description');
  const spans = useMemo<
    Array<{
      key: keyof BentoSectionProps['span'];
      id: string;
      name: string;
      label: string;
    }>
  >(
    () => [
      {
        key: 'col',
        id: 'col-span',
        name: 'colSpan',
        label: t('colSpan'),
      },
      {
        key: 'row',
        id: 'row-span',
        name: 'rowSpan',
        label: t('rowSpan'),
      },
    ],
    [t],
  );

  return (
    <ConfigSectionWrapper
      id={id}
      title={title}
      description={description}
      isOpen={isOpen}
      onToggle={toggleSection}
      zIndex={zIndex}
    >
      <BreakpointContainer label={t('span')} breakpoint={currentBp}>
        <div className='flex flex-row w-full gap-2'>
          {spans.map(({ key, name, id, label }) => (
            <div
              key={name}
              className='flex flex-col gap-1.5 justify-center items-start'
            >
              <ConfigLabel label={label} forId={id}></ConfigLabel>
              <ConfigInput
                id={id}
                name={name}
                min={1}
                max={50}
                step={1}
                inputType='number'
                currentValue={span[key]}
                onValueChange={(val) => {
                  const clamped = Math.min(
                    50,
                    Math.max(1, Math.round(Number(val) || 1)),
                  );
                  onUpdate(name, clamped);
                }}
                onOpenStateChange={onActiveSectionChange}
              />
            </div>
          ))}
        </div>
      </BreakpointContainer>
    </ConfigSectionWrapper>
  );
};

export default BentoSection;
