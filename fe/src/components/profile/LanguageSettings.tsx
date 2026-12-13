import { useTranslations } from 'next-intl';

import LanguageSwitch from '@/components/ui/LanguageSwitch';

import SettingsHeading from './SettingsHeading';

// Khối "Ngôn ngữ" trong trang Cài đặt: chọn ngôn ngữ giao diện (lưu trên trình duyệt này).
export default function LanguageSettings() {
  const t = useTranslations('common.language');

  return (
    <section
      aria-labelledby='language-title'
      className='flex flex-col items-start gap-4 rounded-card bg-card px-5 py-6 shadow-rest sm:px-8 sm:py-8'
    >
      <SettingsHeading id='language-title' icon='globe'>
        {t('label')}
      </SettingsHeading>
      <p className='text-body-sm text-ink-muted'>{t('settingsHint')}</p>
      <LanguageSwitch />
    </section>
  );
}
