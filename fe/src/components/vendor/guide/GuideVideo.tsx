import { useTranslations } from 'next-intl';
import { useRef } from 'react';

import Panel from '@/components/dashboard/Panel';
import Icon from '@/components/ui/Icon';

import { formatTime, type VendorGuide } from './vendorGuides';

// Một video hướng dẫn: khung phát + danh sách bước, bấm vào bước để tua tới đó.
export default function GuideVideo({ guide }: Readonly<{ guide: VendorGuide }>) {
  const t = useTranslations('vendorHelp.video');
  const videoRef = useRef<HTMLVideoElement>(null);

  const seek = (at: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = at;
    void video.play().catch(() => {});
    video.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  return (
    <div id={guide.id} className='scroll-mt-6'>
      <Panel title={guide.title} description={guide.description} actions={<GuideDuration value={guide.duration} />}>
        <div className='flex flex-col gap-6'>
          <video
            ref={videoRef}
            controls
            preload='metadata'
            playsInline
            poster={guide.poster}
            className='aspect-video w-full rounded-box border border-line bg-surface'
          >
            <source src={guide.src} type='video/mp4' />
          </video>

          {guide.chapters.length > 0 && (
            <div>
              <h3 className='text-body-sm font-semibold text-ink'>{t('chaptersTitle')}</h3>
              <ol className='mt-3 grid gap-2 sm:grid-cols-2'>
                {guide.chapters.map((chapter, index) => (
                  <li key={chapter.at}>
                    <button
                      type='button'
                      onClick={() => seek(chapter.at)}
                      className='flex w-full items-center gap-3 rounded-control border border-line px-3 py-2 text-left text-body-sm text-ink transition-colors outline-none hover:bg-ink/5 focus-visible:ring-2 focus-visible:ring-accent'
                    >
                      <span className='w-10 shrink-0 font-medium text-ink-muted tabular-nums'>
                        {formatTime(chapter.at)}
                      </span>
                      <span className='flex-1'>
                        {t('chapter', { number: index + 1, title: chapter.title })}
                      </span>
                      <Icon name='play' className='size-4 shrink-0 text-ink-muted' />
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      </Panel>
    </div>
  );
}

function GuideDuration({ value }: Readonly<{ value: string }>) {
  return (
    <span className='inline-flex items-center gap-1.5 text-body-sm text-ink-muted'>
      <Icon name='clock' className='size-4' />
      {value}
    </span>
  );
}
