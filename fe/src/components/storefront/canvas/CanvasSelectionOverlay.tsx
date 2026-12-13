import Icon from '@/components/ui/Icon';
import { useTranslations } from 'next-intl';
import useStorefrontCanvasContext from '@/hooks/storefront/useStorefrontCanvasContext';
import useStorefrontLayoutContext from '@/hooks/storefront/useStorefrontLayoutContext';
import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

type OverlayRect = {
  top: number;
  left: number;
  width: number;
  height: number;
};

type ResizeHandle = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw' | null;

type ResizeState = {
  startX: number;
  startY: number;
  initialRect: OverlayRect;
  currentRect: OverlayRect;
  handle: ResizeHandle;
};

type CanvasSelectionOverlayProps = {
  artboardRef: React.RefObject<HTMLElement | null>; // Ref to the board
  defaultView?: string;
  onEnsureVisible?: (target: HTMLElement) => void;
};

type LayoutMode =
  | {
      type: 'bento_grid';
      colSpan: number;
      rowSpan: number;
      snappedWidth: number;
      snappedHeight: number;
      slotOffsetX: number;
      slotOffsetY: number;
    }
  | { type: 'freeform' };

const CanvasSelectionOverlay = ({
  artboardRef,
  defaultView,
  onEnsureVisible,
}: CanvasSelectionOverlayProps) => {
  const t = useTranslations('storefront.canvas');
  const { state, updateComponent: updateConfig } = useStorefrontLayoutContext();
  const { selectComponent, breakpoint } = useStorefrontCanvasContext();
  const { selectedComponentId, isDragging, isResizing, setIsResizing } =
    useStorefrontCanvasContext();
  const { components } = state;
  const [overlayRect, setOverlayRect] = useState<OverlayRect | null>(null);
  const [artboardHeight, setArtboardHeight] = useState(0);
  const badgeRef = useRef<HTMLDivElement>(null);

  const [isWindowResizing, setIsWindowResizing] = useState(false);
  const windowResizeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

  const parentRef = useRef<HTMLDivElement>(null);

  const resizeStateRef = useRef<ResizeState | null>(null); // Track the resize state during resizing for the final update after releasing
  const [resizeRect, setResizeRect] = useState<OverlayRect | null>(null); // Show the future size while holding

  const [layoutMode, setLayoutMode] = useState<LayoutMode>({
    type: 'freeform',
  });
  const layoutModeRef = useRef<LayoutMode>({ type: 'freeform' });

  useEffect(() => {
    if (defaultView) {
      selectComponent(defaultView);
    }
  }, [defaultView, selectComponent]);

  useEffect(() => {
    if (!selectedComponentId) return;

    const target = artboardRef.current?.querySelector<HTMLElement>(
      `#${CSS.escape(selectedComponentId)}`,
    );

    if (target) {
      const parentId = target.dataset.sourceParentId;
      if (parentId) {
        parentRef.current =
          artboardRef.current?.querySelector<HTMLDivElement>(
            `#${CSS.escape(parentId)}`,
          ) || null;
      }
      onEnsureVisible?.(target);
    }
  }, [selectedComponentId, artboardRef, onEnsureVisible]);

  useEffect(() => {
    const handleWindowResize = () => {
      setIsWindowResizing(true);
      if (windowResizeTimerRef.current) {
        clearTimeout(windowResizeTimerRef.current);
      }
      windowResizeTimerRef.current = setTimeout(() => {
        setIsWindowResizing(false);
      }, 100);
    };

    window.addEventListener('resize', handleWindowResize);
    return () => {
      window.removeEventListener('resize', handleWindowResize);
      if (windowResizeTimerRef.current) {
        clearTimeout(windowResizeTimerRef.current);
      }
    };
  }, []);

  const updateBounds = useCallback(() => {
    if (!selectedComponentId) {
      setOverlayRect(null);
      return;
    }

    const artboard = artboardRef.current;
    const target = artboard?.querySelector(
      `#${CSS.escape(selectedComponentId)}`,
    );

    if (!artboard || !target) {
      setOverlayRect(null);
      return;
    }

    setArtboardHeight((previousHeight) =>
      previousHeight === artboard.clientHeight
        ? previousHeight
        : artboard.clientHeight,
    );

    const artboardBounds = artboard.getBoundingClientRect();
    const elementBounds = target.getBoundingClientRect();

    const next: OverlayRect = {
      top: elementBounds.top - artboardBounds.top + artboard.scrollTop,
      left: elementBounds.left - artboardBounds.left + artboard.scrollLeft,
      width: elementBounds.width,
      height: elementBounds.height,
    };

    // Only update when the position has significant change
    setOverlayRect((prev) =>
      prev &&
      Math.abs(prev.top - next.top) < 0.5 &&
      Math.abs(prev.left - next.left) < 0.5 &&
      Math.abs(prev.width - next.width) < 0.5 &&
      Math.abs(prev.height - next.height) < 0.5
        ? prev
        : next,
    );
  }, [selectedComponentId, artboardRef]);

  // Update overlay bounds when selected component changes or when the artboard is resized or scrolled
  useLayoutEffect(() => {
    if (!selectedComponentId) return;

    const frameId = requestAnimationFrame(updateBounds);
    const artboard = artboardRef.current;
    const target = artboard?.querySelector(
      `#${CSS.escape(selectedComponentId)}`,
    );

    const resizeObserver = new ResizeObserver(updateBounds);
    if (artboard) resizeObserver.observe(artboard);
    if (target) resizeObserver.observe(target);

    const mutationObserver = new MutationObserver(updateBounds);
    if (artboard) {
      mutationObserver.observe(artboard, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['class', 'style'],
      });
    }

    artboard?.addEventListener('scroll', updateBounds, { passive: true });
    window.addEventListener('resize', updateBounds);

    return () => {
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      mutationObserver.disconnect();
      if (artboard) artboard.removeEventListener('scroll', updateBounds);
      window.removeEventListener('resize', updateBounds);
    };
  }, [updateBounds, selectedComponentId, artboardRef]);

  // Override width of badge if it is almost the same width as the overlay
  useLayoutEffect(() => {
    const badge = badgeRef.current;
    if (!badge || !overlayRect) return;

    if (isResizing) return;

    // Reset first to read the natural/intrinsic width
    badge.style.width = '100%';
    badge.style.maxWidth = '220px';

    const badgeRect = badge.getBoundingClientRect();
    if (badgeRect.width / overlayRect.width >= 0.95) {
      badge.style.width = `${overlayRect.width}px`;
      badge.style.maxWidth = `${overlayRect.width}px`;
    }
  }, [overlayRect, isResizing]);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>, handle: ResizeHandle) => {
      if (!handle || !overlayRect) return;

      e.stopPropagation();
      e.currentTarget.setPointerCapture(e.pointerId);
      setIsResizing(true);
      resizeStateRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        initialRect: { ...overlayRect },
        currentRect: { ...overlayRect },
        handle,
      };
      setResizeRect({ ...overlayRect });
    },
    [overlayRect, setIsResizing],
  );

  // This is for resizing and resize tracking
  useEffect(() => {
    if (!isResizing || !selectedComponentId) return;

    const MIN_SIZE = 20;

    const targetWindow = window;

    const handlePointerMove = (e: PointerEvent) => {
      const state = resizeStateRef.current;
      if (!state) return;

      const deltaX = e.clientX - state.startX;
      const deltaY = e.clientY - state.startY;
      if (Math.abs(deltaX) < 0.5 && Math.abs(deltaY) < 0.5) return;

      const { initialRect, handle } = state;
      const {
        top: initialTop,
        left: initialLeft,
        width: initialWidth,
        height: initialHeight,
      } = initialRect;
      const { currentRect } = state;
      let { top, left, width, height } = currentRect;

      if (handle?.includes('e')) {
        width = Math.max(MIN_SIZE, initialWidth + deltaX);
      } else if (handle?.includes('w')) {
        const potentialWidth = initialWidth - deltaX;
        if (potentialWidth >= MIN_SIZE) {
          left = initialLeft + deltaX;
          width = potentialWidth;
        } else {
          left = initialLeft + (initialWidth - MIN_SIZE);
          width = MIN_SIZE;
        }
      }

      if (handle?.includes('s')) {
        height = Math.max(MIN_SIZE, initialHeight + deltaY);
      } else if (handle?.includes('n')) {
        const potentialHeight = initialHeight - deltaY;
        if (potentialHeight >= MIN_SIZE) {
          top = initialTop + deltaY;
          height = potentialHeight;
        } else {
          top = initialTop + (initialHeight - MIN_SIZE);
          height = MIN_SIZE;
        }
      }

      state.currentRect = { top, left, width, height };
      setResizeRect(state.currentRect);
    };

    const handlePointerUp = () => {
      const finalRect = resizeStateRef.current?.currentRect;
      const activeMode = layoutModeRef.current;

      setIsResizing(false);

      const bp = breakpoint === 'fluid' ? 'desktop' : breakpoint;
      if (activeMode.type === 'bento_grid') {
        updateConfig(
          selectedComponentId,
          'config.colSpan',
          activeMode.colSpan,
          bp,
        );
        updateConfig(
          selectedComponentId,
          'config.rowSpan',
          activeMode.rowSpan,
          bp,
        );
      }
      // Update the size (always executes)
      if (finalRect) {
        updateConfig(
          selectedComponentId,
          'config.w',
          Math.round(finalRect.width),
        );
        updateConfig(
          selectedComponentId,
          'config.h',
          Math.round(finalRect.height),
        );
        setOverlayRect(finalRect);
      }

      setResizeRect(null);
      layoutModeRef.current = { type: 'freeform' };
      setLayoutMode({ type: 'freeform' });
      resizeStateRef.current = null;
    };

    targetWindow.addEventListener('pointermove', handlePointerMove);
    targetWindow.addEventListener('pointerup', handlePointerUp);

    return () => {
      targetWindow.removeEventListener('pointermove', handlePointerMove);
      targetWindow.removeEventListener('pointerup', handlePointerUp);
    };
  }, [
    artboardRef,
    breakpoint,
    components,
    isResizing,
    selectedComponentId,
    setIsResizing,
    updateConfig,
  ]);

  // This is to track resizing of items within a bento grid
  // It previews the spans (col & row) of the item, how many cells the item
  // would occupy when shrinking/growing
  useEffect(() => {
    const resetToFreeForm = () => {
      const mode: LayoutMode = { type: 'freeform' };
      layoutModeRef.current = mode;
      setLayoutMode(mode);
    };

    const artboard = artboardRef.current;
    const resizeState = resizeStateRef.current;
    if (!artboard || !resizeState || !selectedComponentId || !overlayRect) {
      resetToFreeForm();
      return;
    }

    const componentEl = artboard.querySelector<HTMLElement>(
      `#${CSS.escape(selectedComponentId)}`,
    );
    if (!componentEl) {
      resetToFreeForm();
      return;
    }

    const parentId = componentEl.dataset.sourceParentId;
    if (!parentId) {
      resetToFreeForm();
      return;
    }

    const parentEl = artboard.querySelector<HTMLElement>(
      `#${CSS.escape(parentId)}`,
    );
    if (!parentEl) {
      resetToFreeForm();
      return;
    }

    const parentComponent = components[parentId];
    if (!parentComponent) {
      resetToFreeForm();
      return;
    }

    if (
      parentComponent.componentType !== 'GRID' ||
      parentComponent.config.layout !== 'BENTO'
    ) {
      resetToFreeForm();
      return;
    }

    const gridBounds = parentEl.getBoundingClientRect();
    const computedStyle =
      parentEl.ownerDocument.defaultView?.getComputedStyle(parentEl) ??
      window.getComputedStyle(parentEl);

    const paddingTop = Number.parseFloat(computedStyle.paddingTop) || 0;
    const paddingLeft = Number.parseFloat(computedStyle.paddingLeft) || 0;
    const borderTop = Number.parseFloat(computedStyle.borderTopWidth) || 0;
    const borderLeft = Number.parseFloat(computedStyle.borderLeftWidth) || 0;

    const colTracks = computedStyle.gridTemplateColumns
      .split(/\s+/)
      .map(Number.parseFloat)
      .filter((n) => Number.isFinite(n) && n > 0);
    const rowTracks = computedStyle.gridTemplateRows
      .split(/\s+/)
      .map(Number.parseFloat)
      .filter((n) => Number.isFinite(n) && n > 0);

    const colCount = colTracks.length;
    if (colCount === 0) {
      resetToFreeForm();
      return;
    }

    const colGap = Number.parseFloat(computedStyle.columnGap) || 0;
    const rowGap = Number.parseFloat(computedStyle.rowGap) || 0;

    const artboardBounds = artboard.getBoundingClientRect();
    const gridContentLeft =
      gridBounds.left -
      artboardBounds.left +
      artboard.scrollLeft +
      paddingLeft +
      borderLeft;
    const gridContentTop =
      gridBounds.top -
      artboardBounds.top +
      artboard.scrollTop +
      paddingTop +
      borderTop;

    const defaultColWidth = colTracks[0];
    const defaultRowHeight = rowTracks.at(-1) || overlayRect.height;

    // Infer actual start column/row from the item's rendered position (Bento auto-flows)
    let actualColIndex = 0;
    let cursorX = gridContentLeft;
    for (let i = 0; i < colTracks.length; i++) {
      if (overlayRect.left <= cursorX + colTracks[i] / 2) {
        actualColIndex = i;
        break;
      }
      cursorX += colTracks[i] + colGap;
      actualColIndex = Math.min(colCount - 1, i + 1);
    }

    let actualRowIndex = 0;
    let cursorY = gridContentTop;
    for (let i = 0; i < rowTracks.length; i++) {
      if (overlayRect.top <= cursorY + rowTracks[i] / 2) {
        actualRowIndex = i;
        break;
      }
      cursorY += rowTracks[i] + rowGap;
      actualRowIndex = i + 1;
    }

    const calculateSpanAndSize = (
      targetSize: number,
      tracksFromStart: number[],
      fallbackTrackSize: number,
      gap: number,
      maxSpan: number,
    ): { span: number; snappedSize: number } => {
      let span = 0;
      let total = 0;

      while (span < maxSpan) {
        const track = tracksFromStart[span] ?? fallbackTrackSize;
        const nextTotal = total + track + (span > 0 ? gap : 0);
        span += 1;
        total = nextTotal;
        if (total >= targetSize - 1) break;
      }

      return { span: Math.max(1, span), snappedSize: total };
    };

    const maxColSpan = Math.max(1, colCount - actualColIndex);
    const { span: nextColSpan, snappedSize: snappedWidth } =
      calculateSpanAndSize(
        resizeState.currentRect.width,
        colTracks.slice(actualColIndex),
        defaultColWidth,
        colGap,
        maxColSpan,
      );

    const { span: nextRowSpan, snappedSize: snappedHeight } =
      calculateSpanAndSize(
        resizeState.currentRect.height,
        rowTracks.slice(actualRowIndex),
        defaultRowHeight,
        rowGap,
        50,
      );

    const mode: LayoutMode = {
      type: 'bento_grid',
      colSpan: nextColSpan,
      rowSpan: nextRowSpan,
      snappedWidth,
      snappedHeight,
      slotOffsetX: 0,
      slotOffsetY: 0,
    };
    layoutModeRef.current = mode;
    setLayoutMode(mode);
  }, [
    artboardRef,
    breakpoint,
    components,
    overlayRect,
    resizeRect,
    selectedComponentId,
  ]);

  const isBentoItem = useMemo(() => {
    if (!selectedComponentId) return null;
    const component = components[selectedComponentId];
    // The selected block can vanish before the selection is cleared (undo/redo, delete, page or
    // release switch): StorefrontLayoutProvider resets the selection in an effect after this render
    if (!component) return null;
    const { config } = component;
    if ('colSpan' in config && 'rowSpan' in config) return true;
    else return false;
  }, [components, selectedComponentId]);

  if (!overlayRect || !selectedComponentId || isBentoItem === null) return null;
  const activeComponent = components[selectedComponentId];
  const disableAnimation = isDragging || isResizing || isWindowResizing;

  const isRoot = selectedComponentId === state.rootId;
  const isNearTop = overlayRect.top < 24;
  const isNearBottom =
    artboardHeight > 0 &&
    overlayRect.top + overlayRect.height > artboardHeight - 24;

  let badgePositionClass = '-top-5 rounded-t-md';
  if (isRoot || (isNearTop && isNearBottom)) {
    badgePositionClass = 'top-0 rounded-br-md';
  } else if (isNearTop) {
    badgePositionClass = '-bottom-5 rounded-b-md';
  }

  return (
    <div
      className={`pointer-events-none bg-transparent absolute left-0 top-0 z-40 will-change-transform ${disableAnimation ? '' : 'transition-all duration-75'}`.trim()}
      style={{
        width: `${overlayRect.width}px`,
        height: `${overlayRect.height}px`,
        transform: `translate3d(${overlayRect.left}px, ${overlayRect.top}px, 0)`,
      }}
    >
      <div className='pointer-events-none size-full border-2 border-blue-500 bg-blue-500/5 ring-1 ring-blue-500/20 box-decoration-clone'></div>

      {!isDragging &&
        !isWindowResizing &&
        selectedComponentId !== state.rootId && (
          <div className={isResizing ? 'pointer-events-none' : ''}>
            {!isBentoItem && (
              <>
                {/* N */}
                <div
                  onPointerDown={(e) => handlePointerDown(e, 'n')}
                  className='pointer-events-auto absolute -top-1.5 left-2 right-2 h-3 cursor-n-resize'
                />
                {/* W */}
                <div
                  onPointerDown={(e) => handlePointerDown(e, 'w')}
                  className='pointer-events-auto absolute top-2 bottom-2 -left-1.5 w-3 cursor-w-resize'
                />
                {/* NW */}
                <div
                  onPointerDown={(e) => handlePointerDown(e, 'nw')}
                  className='pointer-events-auto absolute -top-1.5 -left-1.5 size-3.5 cursor-nw-resize bg-surface border-2 border-blue-500 rounded-sm z-20'
                />
                {/* NE */}
                <div
                  onPointerDown={(e) => handlePointerDown(e, 'ne')}
                  className='pointer-events-auto absolute -top-1.5 -right-1.5 size-3.5 cursor-ne-resize bg-surface border-2 border-blue-500 rounded-sm z-20'
                />
                {/* SW */}
                <div
                  onPointerDown={(e) => handlePointerDown(e, 'sw')}
                  className='pointer-events-auto absolute -bottom-1.5 -left-1.5 size-3.5 cursor-sw-resize bg-surface border-2 border-blue-500 rounded-sm z-20'
                />
              </>
            )}
            {/* S */}
            <div
              onPointerDown={(e) => handlePointerDown(e, 's')}
              className='pointer-events-auto absolute -bottom-1.5 left-2 right-2 h-3 cursor-s-resize'
            />
            {/* E */}
            <div
              onPointerDown={(e) => handlePointerDown(e, 'e')}
              className='pointer-events-auto absolute top-2 bottom-2 -right-1.5 w-3 cursor-e-resize'
            />
            {/* SE */}
            <div
              onPointerDown={(e) => handlePointerDown(e, 'se')}
              className='pointer-events-auto absolute -bottom-1.5 -right-1.5 size-3.5 cursor-se-resize bg-surface border-2 border-blue-500 rounded-sm z-20'
            />
          </div>
        )}

      {/* Rectangle Overlay */}
      {resizeRect && (
        <div
          className={`${
            isResizing ? 'z-20' : 'hidden z-0'
          } pointer-events-none absolute top-0 left-0 border-2 border-blue-500 bg-blue-500/50 ring-1 ring-blue-500/20 box-decoration-clone`}
          style={{
            width: `${resizeRect.width}px`,
            height: `${resizeRect.height}px`,
            transform: `translate3d(${resizeRect.left - overlayRect.left}px, ${resizeRect.top - overlayRect.top}px, 0)`,
          }}
        ></div>
      )}

      {layoutMode.type === 'bento_grid' && isResizing && resizeRect && (
        <div
          className='z-10 pointer-events-none absolute top-0 left-0  border-orange-500 bg-orange-500/50 ring-1 ring-orange-500/20 box-decoration-clone transition-all'
          style={{
            width: `${layoutMode.snappedWidth}px`,
            height: `${layoutMode.snappedHeight}px`,
            transform: `translate3d(${layoutMode.slotOffsetX}px, ${layoutMode.slotOffsetY}px, 0)`,
          }}
        ></div>
      )}

      {/* Badge Info */}
      <div
        ref={badgeRef}
        style={{
          width: '100%',
          maxWidth: '220px',
        }}
        className={`pointer-events-auto absolute left-0 ${badgePositionClass} flex h-5 items-center justify-between gap-2 bg-blue-600 px-2 py-0.5 text-[11px] font-medium text-white shadow-md`}
      >
        <div className='flex min-w-0 items-center justify-center gap-2 leading-none'>
          <span className='min-w-0 truncate text-ellipsis text-[11px] leading-none'>
            {activeComponent?.name || t('componentFallback')}
          </span>
          <span className='shrink-0 mt-0.5 font-mono text-[9px] leading-none text-blue-200'>
            {Math.round(overlayRect.width)} &#215;{' '}
            {Math.round(overlayRect.height)}
          </span>
        </div>
        <button
          type='button'
          onClick={(e) => {
            e.stopPropagation();
            selectComponent(null);
          }}
          className='ml-1 text-white/80 hover:text-white'
        >
          <Icon className='size-3' name='close'></Icon>
        </button>
      </div>
    </div>
  );
};

export default CanvasSelectionOverlay;
