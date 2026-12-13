import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

import DashboardPage from '@/components/dashboard/DashboardPage';
import VendorLayout from '@/components/layout/VendorLayout';
import VendorScope from '@/components/layout/VendorScope';
import EmptyState from '@/components/ui/EmptyState';
import Input from '@/components/ui/Input';
import FaqList from '@/components/vendor/help/FaqList';
import { searchFaq } from '@/components/vendor/help/faqSearch';
import { vendorFaqFor } from '@/components/vendor/help/vendorFaq';
import type { NextPageWithLayout } from '@/pages/_app';

// Hỏi đáp cách dùng các mục trong khu vendor (nội dung tĩnh theo ngôn ngữ, xem vendorFaq.vi.ts / vendorFaq.en.ts).
const VendorHelpPage: NextPageWithLayout = () => {
  const t = useTranslations('vendorHelp.help');
  const faq = vendorFaqFor(useLocale());
  const [query, setQuery] = useState('');
  const sections = searchFaq(faq, query);
  const searching = query.trim().length > 0;

  // Link "?" từ trang khác mở kèm #nhóm: khung nội dung cuộn riêng và vẽ sau khi tải quyền,
  // nên trình duyệt không tự cuộn tới neo — tự cuộn sau khi trang hiện.
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (id) document.getElementById(id)?.scrollIntoView({ block: 'start' });
  }, []);

  return (
    <DashboardPage
      title={t('title')}
      description={t('description')}
      size='narrow'
    >
      <div className='flex flex-col gap-4'>
        <Input
          type='search'
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t('searchPlaceholder')}
          aria-label={t('searchLabel')}
        />
        {!searching && (
          <nav aria-label={t('sectionsNav')} className='flex flex-wrap gap-2'>
            {faq.map((section) => (
              <a
                key={section.id}
                href={`#${section.id}`}
                className='rounded-full border border-line bg-surface px-3 py-1 text-body-sm text-ink transition-colors outline-none hover:bg-ink/5 focus-visible:ring-2 focus-visible:ring-accent'
              >
                {section.title}
              </a>
            ))}
          </nav>
        )}
        {searching && sections.length > 0 && (
          <p className='text-body-sm text-ink-muted' aria-live='polite'>
            {t('found', { count: sections.reduce((n, s) => n + s.items.length, 0) })}
          </p>
        )}
      </div>

      {sections.length === 0 ? (
        <EmptyState
          icon='search'
          title={t('empty.title')}
          description={t('empty.description')}
        />
      ) : (
        <FaqList sections={sections} expanded={searching} />
      )}
    </DashboardPage>
  );
};

VendorHelpPage.getLayout = function getLayout(page: React.ReactElement) {
  return (
    <VendorScope>
      <VendorLayout>{page}</VendorLayout>
    </VendorScope>
  );
};

export default VendorHelpPage;
