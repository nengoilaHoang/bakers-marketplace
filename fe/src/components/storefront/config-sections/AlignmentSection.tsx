import { BaseLayoutComponentConfig } from '@/types/layout-component';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { SectionId } from '../ComponentInspector';
import ConfigInput from './ConfigInput';
import ConfigLabel from './ConfigLabel';
import ConfigSectionWrapper from './ConfigSectionWrapper';

type AlignmentSectionProps = {
  isOpen: boolean;
  toggleSection: () => void;
  alignment: {
    horizontal: BaseLayoutComponentConfig['alignSelfX'];
    vertical: BaseLayoutComponentConfig['alignSelfY'];
  };
  onUpdate: (pathname: string, value: unknown) => void;
  onActiveSectionChange: (isActive: boolean) => void;
  zIndex: number;
};

const AlignmentSection = ({
  isOpen,
  toggleSection,
  alignment,
  onUpdate,
  onActiveSectionChange,
  zIndex,
}: AlignmentSectionProps) => {
  const t = useTranslations('storefront');
  const id: SectionId = 'alignment';
  const title = t('sections.alignment.title');
  const description = t('sections.alignment.description');

  const configs = useMemo<
    Array<{
      id: string;
      name: string;
      label: string;
      options: Record<string, string>;
      value: string;
    }>
  >(
    () => [
      {
        id: 'alignment-horizontal',
        name: 'alignSelfX',
        label: t('sections.alignment.horizontal'),
        options: {
          left: t('options.left'),
          center: t('options.center'),
          right: t('options.right'),
          stretch: t('options.stretch'),
        } as Record<string, string>,
        value: alignment.horizontal ?? 'left',
      },
      {
        id: 'alignment-vertical',
        name: 'alignSelfY',
        label: t('sections.alignment.vertical'),
        options: {
          top: t('options.top'),
          center: t('options.center'),
          bottom: t('options.bottom'),
          stretch: t('options.stretch'),
        } as Record<string, string>,
        value: alignment.vertical ?? 'top',
      },
    ],
    [alignment, t],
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
      <div className='grid grid-cols-2 w-full gap-2'>
        {configs.map(({ name, id, label, options, value }) => {
          return (
            <div
              key={name}
              className='flex flex-col gap-2 justify-start items-start'
            >
              <ConfigLabel label={label} forId={id}></ConfigLabel>
              <ConfigInput
                id={id}
                name={name}
                inputType='select'
                selectOptions={options}
                currentValue={value}
                onValueChange={(val) => onUpdate(name, val)}
                onOpenStateChange={onActiveSectionChange}
              />
            </div>
          );
        })}
      </div>
    </ConfigSectionWrapper>
  );
};
export default AlignmentSection;
