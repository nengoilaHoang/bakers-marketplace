// components/storefront/canvas/CanvasStage.tsx
import useStorefrontCanvasContext from '@/hooks/storefront/useStorefrontCanvasContext';
import { BREAKPOINT_PRESETS } from '@/types/canvas';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import ComponentSearchProvider from './CanvasComponentSearch';
import { CanvasIframe } from './CanvasIframe';
import CanvasSelectionOverlay from './CanvasSelectionOverlay';

const useDevicePixelRatio = () => {
  const [ratio, setRatio] = useState(1);

  useEffect(() => {
    let query: MediaQueryList | null = null;

    const update = () => {
      const next = window.devicePixelRatio || 1;
      setRatio(next);
      // A resolution query only fires once, so re-subscribe for the new ratio
      query?.removeEventListener('change', update);
      query = window.matchMedia(`(resolution: ${next}dppx)`);
      query.addEventListener('change', update);
    };

    update();
    return () => query?.removeEventListener('change', update);
  }, []);

  return ratio;
};

type CanvasStageProps = {
  children: React.ReactNode;
};

const CanvasStage = ({ children }: CanvasStageProps) => {
  const artboardContainerRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const [isIframeReady, setIsIframeReady] = useState(false);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);

  const panStartRef = useRef({ x: 0, y: 0 });
  const hasDraggedRef = useRef(false);

  const { selectComponent, zoom, setZoom, breakpoint, isResizing, openPanels } =
    useStorefrontCanvasContext();
  const zoomRef = useRef(zoom);

  useEffect(() => {
    zoomRef.current = zoom;
  }, [zoom]);

  const widthStyle = BREAKPOINT_PRESETS[breakpoint].width;

  // The side panels (w-90) float over the stage: keep the frame in the space between them, so a
  // Fluid frame fills it and a fixed-width frame is centred in it instead of sliding under a panel
  // (the component library starts open)
  // Below lg the panels are drawers over the stage instead (there is no room beside them).
  const panelInsetClassName = `${openPanels.library ? 'lg:pl-100' : ''} ${openPanels.inspector || openPanels.aiChat ? 'lg:pr-100' : ''}`;

  // With browser zoom (e.g. 90%) the iframe's width is snapped to device pixels and can end up
  // a hair under the preset (1023.99px instead of 1024px). Its media queries then miss the
  // breakpoint and Desktop renders Tablet styles. Round the frame up to whole device pixels
  // (plus one) so the iframe viewport is never narrower than the preset.
  const devicePixelRatio = useDevicePixelRatio();
  const frameWidth =
    typeof widthStyle === 'number'
      ? `${(Math.ceil(widthStyle * devicePixelRatio) + 1) / devicePixelRatio}px`
      : widthStyle;

  // Get the root of the iframe document when mounted
  const handleArtboardMount = useCallback((root: HTMLElement) => {
    artboardContainerRef.current = root;
    setIsIframeReady(true);
  }, []);

  const ensureElementVisible = useCallback((target: HTMLElement) => {
    const stage = stageRef.current;
    const iframe = target.ownerDocument.defaultView?.frameElement;
    if (!stage || !(iframe instanceof HTMLElement)) return;

    const stageRect = stage.getBoundingClientRect();
    const iframeRect = iframe.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    const z = zoomRef.current;

    const left = iframeRect.left + targetRect.left * z;
    const right = iframeRect.left + targetRect.right * z;
    const top = iframeRect.top + targetRect.top * z;
    const bottom = iframeRect.top + targetRect.bottom * z;

    const pad = 24;
    let dx = 0;
    let dy = 0;

    if (left < stageRect.left + pad) {
      dx = stageRect.left + pad - left;
    } else if (right > stageRect.right - pad) {
      dx = stageRect.right - pad - right;
    }

    if (top < stageRect.top + pad) {
      dy = stageRect.top + pad - top;
    } else if (bottom > stageRect.bottom - pad) {
      dy = stageRect.bottom - pad - bottom;
    }

    if (dx !== 0 || dy !== 0) {
      setPan((prev) => ({ x: prev.x + dx, y: prev.y + dy }));
    }
  }, []);

  useEffect(() => {
    const iframeWindow = isIframeReady
      ? artboardContainerRef.current?.ownerDocument.defaultView
      : null;
    const targets = Array.from(
      new Set([window, ...(iframeWindow ? [iframeWindow] : [])]),
    );

    const interceptScroll = (e: WheelEvent) => {
      const isMod = e.ctrlKey || e.metaKey;

      const fromIframe = iframeWindow && e.currentTarget === iframeWindow;
      const fromStage =
        e.target instanceof Node && stageRef.current?.contains(e.target);
      if (!fromIframe && !fromStage) return;

      e.preventDefault();

      // Normalize line/page wheel units to pixels
      const unitMultiplier =
        e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? window.innerHeight : 1;

      const rawX = e.deltaX * unitMultiplier;
      const rawY = e.deltaY * unitMultiplier;

      if (isMod) {
        if (rawY > 0) setZoom(zoomRef.current - 0.05);
        else if (rawY < 0) setZoom(zoomRef.current + 0.05);
        return;
      }

      // Support Shift + vertical wheel for horizontal panning when deltaX is 0
      const dx = e.shiftKey && rawX === 0 ? rawY : rawX;
      const dy = e.shiftKey && rawX === 0 ? 0 : rawY;

      setPan((prev) => ({
        x: prev.x - dx,
        y: prev.y - dy,
      }));
    };

    const zoomShortcuts = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      if (!['+', '-', '=', '0'].includes(e.key)) return;

      e.preventDefault();
      switch (e.key) {
        case '+':
        case '=':
          setZoom(zoomRef.current + 0.05);
          break;
        case '-':
          setZoom(zoomRef.current - 0.05);
          break;
        case '0':
          setZoom(1);
          break;
      }
    };

    for (const target of targets) {
      target.addEventListener('wheel', interceptScroll, { passive: false });
      target.addEventListener('keydown', zoomShortcuts);
    }

    return () => {
      for (const target of targets) {
        target.removeEventListener('wheel', interceptScroll);
        target.removeEventListener('keydown', zoomShortcuts);
      }
    };
  }, [isIframeReady, pan.x, pan.y, setZoom]);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const isBgClick = e.target === e.currentTarget && e.button === 0;
      const isMiddleClick = e.button === 1;

      if (!isBgClick && !isMiddleClick) return;

      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);

      setIsPanning(true);
      hasDraggedRef.current = false;
      panStartRef.current = {
        x: e.clientX - pan.x,
        y: e.clientY - pan.y,
      };
    },
    [pan.x, pan.y],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!isPanning) return;

      const nextX = e.clientX - panStartRef.current.x;
      const nextY = e.clientY - panStartRef.current.y;

      if (Math.abs(nextX - pan.x) > 4 || Math.abs(nextY - pan.y) > 4) {
        hasDraggedRef.current = true;
      }

      setPan({ x: nextX, y: nextY });
    },
    [isPanning, pan.x, pan.y],
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!isPanning) return;

      e.currentTarget.releasePointerCapture(e.pointerId);
      setIsPanning(false);

      // Only deselect if the user clicked the bg without dragging
      if (
        !hasDraggedRef.current &&
        e.target === e.currentTarget &&
        e.button === 0
      ) {
        selectComponent(null);
      }
    },
    [isPanning, selectComponent],
  );

  return (
    <div
      ref={stageRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className={`flex-1 overflow-hidden bg-line/70 bg-[radial-gradient(var(--color-neutral-300)_1px,transparent_1px)] p-4 sm:p-6 lg:p-10 flex items-start justify-center relative select-none transition-[padding] duration-200 ease-out ${
        isPanning ? 'cursor-grabbing' : 'cursor-grab'
      } ${panelInsetClassName}`}
      style={{
        backgroundSize: '16px 16px',
        backgroundPosition: `${pan.x}px ${pan.y}px`,
      }}
    >
      <div
        style={{
          transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
          transformOrigin: 'top center',
          width: frameWidth,
          transition: isPanning
            ? 'none'
            : 'width 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
        }}
        className={`relative max-w-full shrink-0 ${
          isPanning ? 'pointer-events-none' : ''
        }`}
      >
        <ComponentSearchProvider>
          {({ currentComponentId }) => (
            <>
              <CanvasIframe
                onArtboardMount={handleArtboardMount}
                className={`w-full min-h-200 border-0 rounded-media bg-surface shadow-lift ring-1 ring-border transition-shadow duration-150 ${
                  isResizing ? 'pointer-events-none select-none' : ''
                }`}
              >
                {() => children}
              </CanvasIframe>
              {isIframeReady && (
                <CanvasSelectionOverlay
                  defaultView={currentComponentId || undefined}
                  artboardRef={artboardContainerRef}
                  onEnsureVisible={ensureElementVisible}
                />
              )}
            </>
          )}
        </ComponentSearchProvider>
      </div>
    </div>
  );
};

export default CanvasStage;
