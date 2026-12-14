import Link from 'next/link';

import Icon from '@/components/ui/Icon';

import type { FaqSection } from './faqSearch';

type FaqListProps = Readonly<{
  sections: readonly FaqSection[];
  // Đang tìm kiếm: mở sẵn mọi câu trả lời khớp.
  expanded: boolean;
}>;

// Danh sách hỏi đáp theo nhóm. Mỗi nhóm có neo #id để link "?" trên các trang vendor nhảy tới.
export default function FaqList({ sections, expanded }: FaqListProps) {
  return (
    <div className='flex flex-col gap-10'>
      {sections.map((section) => (
        <section key={section.id} id={section.id} aria-labelledby={`${section.id}-title`} className='scroll-mt-6'>
          <h2 id={`${section.id}-title`} className='text-h4 font-semibold text-ink'>
            {section.title}
          </h2>
          <div className='mt-4 flex flex-col divide-y divide-line rounded-box border border-line bg-surface'>
            {section.items.map((item) => (
              <details
                // Đổi key khi bật/tắt tìm kiếm để thuộc tính open được áp lại.
                key={`${item.id}-${expanded ? 'open' : 'closed'}`}
                open={expanded || undefined}
                className='group px-5 py-4 sm:px-6'
              >
                <summary className='flex cursor-pointer list-none items-start gap-3 rounded-control text-body font-medium text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent [&::-webkit-details-marker]:hidden'>
                  <span className='flex-1'>{item.question}</span>
                  <Icon
                    name='chevron-down'
                    className='mt-1 size-4 shrink-0 text-ink-muted transition-transform group-open:rotate-180 motion-reduce:transition-none'
                  />
                </summary>
                <div className='mt-3 flex flex-col gap-3 text-body-sm text-ink-muted'>
                  <p className='whitespace-pre-line'>{item.answer}</p>
                  {item.steps && item.steps.length > 0 && (
                    <ol className='flex list-decimal flex-col gap-1.5 pl-5'>
                      {item.steps.map((step) => (
                        <li key={step}>{step}</li>
                      ))}
                    </ol>
                  )}
                  {item.links && item.links.length > 0 && (
                    <p className='flex flex-wrap gap-x-4 gap-y-1'>
                      {item.links.map((link) => (
                        <Link
                          key={link.href}
                          href={link.href}
                          className='inline-flex items-center gap-1 font-medium text-primary-deep underline-offset-4 hover:underline'
                        >
                          {link.label}
                          <Icon name='chevron-right' className='size-3.5' />
                        </Link>
                      ))}
                    </p>
                  )}
                </div>
              </details>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
