import StorefrontCanvasProvider from '@/hooks/storefront/StorefrontCanvasProvider';
import { useTranslations } from 'next-intl';
import React from 'react';
import CanvasTopBar from '../storefront/canvas/CanvasTopBar';
import Icon from '../ui/Icon';

type StorefrontEditLayoutProps = Readonly<{
  children: React.ReactNode;
}>;

const StorefrontEditLayout = ({ children }: StorefrontEditLayoutProps) => {
  const t = useTranslations('storefront.editPage');
  return (
    <StorefrontCanvasProvider initialBreakpoint={'desktop'} initialZoom={1}>
      <div
        data-theme='dashboard'
        className='flex flex-col relative h-screen w-screen overflow-hidden bg-page text-ink'
      >
        <CanvasTopBar />
        {/* Phones: a quiet note that the editor is roomier on a bigger screen; nothing is blocked. */}
        <p className='flex shrink-0 items-start gap-2 border-b border-line bg-highlight-soft px-3 py-2 text-meta text-ink-muted md:hidden'>
          <Icon name='info' className='mt-px size-3.5 shrink-0' />
          <span>{t('smallScreenHint')}</span>
        </p>
        <div className='relative flex flex-col flex-1 min-h-0 overflow-y-auto overflow-x-clip'>
          <main className='size-full flex-1 flex flex-col min-w-0 min-h-0 z-0'>
            {children}
          </main>
        </div>
      </div>
    </StorefrontCanvasProvider>
  );
};

export default StorefrontEditLayout;
