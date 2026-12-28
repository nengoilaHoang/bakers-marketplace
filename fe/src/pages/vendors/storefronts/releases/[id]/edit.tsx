import StorefrontEditLayout from '@/components/layout/StorefrontEditLayout';
import VendorScope from '@/components/layout/VendorScope';
import StorefrontEditor from '@/components/storefront/StorefrontEditor';
import { LayoutState } from '@/hooks/storefront/useLayoutReducer';
import useStorefrontCanvasContext from '@/hooks/storefront/useStorefrontCanvasContext';
import useVendorStorefrontContext from '@/hooks/storefront/useVendorStorefrontContext';
import { readString } from '@/hooks/useUrlFilters';
import { NextPageWithLayout } from '@/pages/_app';
import { PageLayout } from '@/types/page-layout';
import { StorefrontRelease } from '@/types/storefront';
import flattenLayout from '@/utils/flattenLayout';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

function buildLayoutState(page: PageLayout): LayoutState {
  const flatComponents = flattenLayout(page.root);

  return {
    id: page.id,
    type: page.type,
    rootId: page.root.id,
    components: Object.fromEntries(flatComponents.map((c) => [c.id, c])),
    newComponents: new Set(),
    dirtyComponents: new Set(),
    removedComponents: new Set(),
  };
}

function StorefrontReleaseEditorSession({
  release,
}: Readonly<{
  release: StorefrontRelease;
}>) {
  const { currentPageId, selectComponent } = useStorefrontCanvasContext();
  const { revalidatePages, currentRelease } = useVendorStorefrontContext();

  // Recalculate layoutStates on initial page load or right after saveLayout()
  const [layoutStates, setLayoutStates] = useState<Record<string, LayoutState>>(
    () => ({}),
  );
  const forceRebuildPageRef = useRef<string | null>(null);

  // Depend on the page itself, not the whole release: saving the theme replaces currentRelease
  // (same pages array) and rebuilding here would reset the layout, wiping unsaved edits such as
  // the layout patches the AI assistant applies right after its theme patch.
  const page = useMemo(
    () => currentRelease?.pages.find((p) => p.id === currentPageId) ?? null,
    [currentRelease?.pages, currentPageId],
  );

  useEffect(() => {
    if (!currentPageId || !page) return;

    queueMicrotask(() =>
      setLayoutStates((prev) => {
        const prevPageState = prev[currentPageId];
        if (prevPageState && forceRebuildPageRef.current !== currentPageId) {
          return prev;
        }
        if (forceRebuildPageRef.current === currentPageId) {
          forceRebuildPageRef.current = null;
        }
        const builtPageState = buildLayoutState(page);
        return {
          ...prev,
          [currentPageId]: builtPageState,
        };
      }),
    );
  }, [currentPageId, page]);

  const layoutState = useMemo<LayoutState | null>(() => {
    if (!currentPageId) return null;
    if (Object.keys(layoutStates).length === 0) return null;
    return (
      layoutStates[currentPageId] ??
      Object.values(layoutStates).find((item) => item.type === 'HOME') ??
      layoutStates[0]
    );
  }, [currentPageId, layoutStates]);

  const handleSaved = useCallback(async () => {
    selectComponent(null);
    forceRebuildPageRef.current = currentPageId;
    await revalidatePages();
  }, [currentPageId, revalidatePages, selectComponent]);

  return (
    <div className='size-full flex flex-col flex-1 min-h-0'>
      <div className='relative bg-page size-full flex-1 min-h-0 flex flex-col overflow-hidden'>
        <StorefrontEditor
          layoutState={layoutState}
          themeSettings={release.themeSettings}
          onSaved={handleSaved}
        />
      </div>
    </div>
  );
}

const StorefrontReleaseEditPage: NextPageWithLayout = () => {
  const t = useTranslations('storefront.editPage');
  const router = useRouter();
  const { storefront, currentRelease, setCurrentReleaseId } =
    useVendorStorefrontContext();
  const { setCurrentPageId } = useStorefrontCanvasContext();
  const { isReady, pathname, query, replace } = router;
  const releaseId = readString(query.id);
  const pageSlug = readString(query.page);

  useEffect(() => {
    if (releaseId) {
      setCurrentReleaseId(releaseId);
    }
  }, [releaseId, setCurrentReleaseId]);

  useEffect(() => {
    if (!currentRelease || currentRelease.pages.length === 0) return;

    if (!pageSlug) {
      const defaultLayout =
        currentRelease.pages.find((l) => l.type === 'HOME') ??
        currentRelease.pages[0];
      void replace(
        {
          pathname,
          query: { ...query, page: defaultLayout.slug },
        },
        undefined,
        { shallow: true },
      );
    } else {
      const pageId = currentRelease.pages.find(
        (item) => item.slug === pageSlug,
      )?.id;
      if (pageId) {
        setCurrentPageId(pageId);
      }
    }
  }, [currentRelease, pageSlug, pathname, query, replace, setCurrentPageId]);

  if (
    !isReady ||
    !releaseId ||
    !storefront ||
    currentRelease?.id !== releaseId
  ) {
    return (
      <div className='flex size-full flex-1 items-center justify-center text-body-sm text-ink-subtle'>
        {t('initializing')}
      </div>
    );
  }

  return (
    <StorefrontReleaseEditorSession
      key={currentRelease.id}
      release={currentRelease}
    />
  );
};

StorefrontReleaseEditPage.getLayout = function getLayout(
  page: React.ReactElement,
) {
  return (
    <VendorScope>
      <StorefrontEditLayout>{page}</StorefrontEditLayout>
    </VendorScope>
  );
};

export default StorefrontReleaseEditPage;
