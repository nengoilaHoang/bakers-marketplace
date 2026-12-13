import StorefrontCanvasProvider from '@/hooks/storefront/StorefrontCanvasProvider';
import React from 'react';
import CanvasTopBar from '../storefront/canvas/CanvasTopBar';

type StorefrontEditLayoutProps = Readonly<{
  children: React.ReactNode;
}>;

const StorefrontEditLayout = ({ children }: StorefrontEditLayoutProps) => {
  return (
    <StorefrontCanvasProvider initialBreakpoint={'desktop'} initialZoom={1}>
      <div
        data-theme='dashboard'
        className='flex flex-col relative h-screen w-screen overflow-hidden bg-page text-ink'
      >
        <CanvasTopBar />
        <div className='relative flex flex-col flex-1 min-h-0 overflow-y-auto overflow-x-hidden'>
          <main className='size-full flex-1 flex flex-col min-w-0 min-h-0 z-0'>
            {children}
          </main>
        </div>
      </div>
    </StorefrontCanvasProvider>
  );
};

export default StorefrontEditLayout;
