import { BREAKPOINT_PRESETS, DeviceBreakpointWithFluid } from '@/types/canvas';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import StorefrontCanvasContext, {
  CanvasSidePanel,
  LayoutHistoryControls,
  StorefrontCanvasContextValue,
} from './StorefrontCanvasContext';

type StorefrontCanvasProviderProps = {
  children: React.ReactNode;
  initialZoom: number;
  initialBreakpoint: DeviceBreakpointWithFluid;
};

const StorefrontCanvasProvider = ({
  children,
  initialZoom,
  initialBreakpoint,
}: StorefrontCanvasProviderProps) => {
  const [zoom, setZoom] = useState(initialZoom);
  const [breakpoint, setBreakpoint] = useState(initialBreakpoint);
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [currentPageId, setCurrentPageId] = useState<string | null>(null);
  const currentPageIdRef = useRef<string | null>(currentPageId);
  const [selectedComponentId, setSelectedComponentId] = useState<string | null>(
    null,
  );
  const [openPanels, setOpenPanels] = useState<
    Record<CanvasSidePanel, boolean>
  >({ library: false, inspector: false, aiChat: false });
  const setPanelOpen = useCallback((panel: CanvasSidePanel, open: boolean) => {
    setOpenPanels((prev) =>
      prev[panel] === open ? prev : { ...prev, [panel]: open },
    );
  }, []);
  const [layoutHistory, setLayoutHistory] =
    useState<LayoutHistoryControls | null>(null);

  const updateZoom = useCallback((newZoom: number) => {
    setZoom(Math.min(Math.max(0.5, newZoom), 1.5));
  }, []);

  const noop = () => {};
  const noopAsync = async () => {};

  const selectPage = useCallback((pageId: string | null) => {
    if (currentPageIdRef.current !== pageId) {
      setSelectedComponentId(null);
    }
    currentPageIdRef.current = pageId;
    setCurrentPageId(pageId);
  }, []);

  useEffect(() => {
    const updateBreakpoint = (entries: ResizeObserverEntry[]) => {
      if (breakpoint === 'fluid') return;

      const currentWidth = entries[0]?.contentRect.width ?? window.innerWidth;
      const currentBpWidth = Number(BREAKPOINT_PRESETS[breakpoint].width);

      if (currentWidth <= Number(currentBpWidth) + 80) {
        const nextBp = (
          Object.keys(BREAKPOINT_PRESETS) as DeviceBreakpointWithFluid[]
        )
          .filter((bp): bp is 'mobile' | 'tablet' | 'desktop' => bp !== 'fluid')
          .sort(
            (a, b) =>
              Number(BREAKPOINT_PRESETS[b].width) -
              Number(BREAKPOINT_PRESETS[a].width),
          )
          .find(
            (bp) => currentWidth > Number(BREAKPOINT_PRESETS[bp].width + 80),
          );
        setBreakpoint(nextBp ?? 'fluid');
      }
    };

    const observer = new ResizeObserver(updateBreakpoint);
    observer.observe(document.body);

    return () => observer.disconnect();
  }, [breakpoint]);

  const contextValue: StorefrontCanvasContextValue = useMemo(
    () => ({
      zoom,
      setZoom: updateZoom,
      breakpoint,
      setBreakpoint,
      isDragging,
      setIsDragging,
      isResizing,
      setIsResizing,
      currentPageId,
      setCurrentPageId: selectPage,
      selectedComponentId,
      selectComponent: setSelectedComponentId,
      canUndo: layoutHistory?.canUndo ?? false,
      canRedo: layoutHistory?.canRedo ?? false,
      undo: layoutHistory?.undo ?? noop,
      redo: layoutHistory?.redo ?? noop,
      hasUnsavedChanges: layoutHistory?.hasUnsavedChanges ?? false,
      saveLayout: layoutHistory?.saveLayout ?? noopAsync,
      openPanels,
      setPanelOpen,
      registerLayoutHistory: setLayoutHistory,
    }),
    [
      breakpoint,
      currentPageId,
      isDragging,
      isResizing,
      layoutHistory?.canRedo,
      layoutHistory?.canUndo,
      layoutHistory?.hasUnsavedChanges,
      layoutHistory?.redo,
      layoutHistory?.saveLayout,
      layoutHistory?.undo,
      openPanels,
      setPanelOpen,
      selectPage,
      selectedComponentId,
      updateZoom,
      zoom,
    ],
  );

  return (
    <StorefrontCanvasContext.Provider value={contextValue}>
      {children}
    </StorefrontCanvasContext.Provider>
  );
};

export default StorefrontCanvasProvider;
