import { useOptionalStorefrontCanvasContext } from '@/hooks/storefront/useStorefrontCanvasContext';
import { useOptionalStorefrontLayoutContext } from '@/hooks/storefront/useStorefrontLayoutContext';
import { useOptionalStorefrontRenderContext } from '@/hooks/storefront/useStorefrontRenderContext';
import { cn } from '@/lib/cn';
import { DeviceBreakpoint } from '@/types/canvas';
import { RowHeightMode } from '@/types/layout-component/composite-component';
import {
  FlattenComponent,
  FlattenCompositeComponent,
} from '@/utils/flattenLayout';
import { CSSProperties, useEffect, useMemo, useState } from 'react';
import { NodeRendererMode } from '../../NodeRenderer';

export type GridModeProps = {
  component: FlattenCompositeComponent;
  sourceParentId?: string;
  sourceSlot?: number;
  mode: NodeRendererMode;
};

export function buildTemplateRows(
  rowCfg: RowHeightMode,
  rowCount?: number,
): string {
  const tracks = rowCount ?? 'auto-fill';
  if (rowCfg.mode === 'fixed') {
    return `repeat(${tracks}, ${rowCfg.baseHeightPx}px)`;
  }
  if (rowCfg.mode === 'auto') {
    return `repeat(${tracks}, minmax(${rowCfg.minHeightPx}px, auto))`;
  }
  return 'auto';
}

export function getSlotPlacement(
  slots: Record<string, string> | undefined,
  childId: string | undefined,
  colCount: number,
  fallbackSlot?: number,
): { rowStart: number | 'auto'; colStart: number | 'auto' } {
  const entry = childId
    ? Object.entries(slots ?? {}).find(([, id]) => id === childId)?.[0]
    : undefined;
  const slot = Number(entry ?? fallbackSlot);
  if (!slot || Number.isNaN(slot)) {
    return { rowStart: 'auto', colStart: 'auto' };
  }

  const cols = Math.max(1, colCount);
  return {
    rowStart: Math.floor((slot - 1) / cols) + 1,
    colStart: ((slot - 1) % cols) + 1,
  };
}

export function getGridContainerClassName(isRoot: boolean): string {
  return cn(
    'grid content-start',
    'grid-cols-(--grid-cols-mobile) md:grid-cols-(--grid-cols-tablet) lg:grid-cols-(--grid-cols-desktop)',
    'grid-rows-(--grid-rows-mobile) md:grid-rows-(--grid-rows-tablet) lg:grid-rows-(--grid-rows-desktop)',
    'grid-auto-rows-(--grid-auto-rows-mobile) md:grid-auto-rows-(--grid-auto-rows-tablet) lg:grid-auto-rows-(--grid-auto-rows-desktop)',
    'gap-(--grid-gap-mobile) md:gap-(--grid-gap-tablet) lg:gap-(--grid-gap-desktop)',
    isRoot ? 'w-full h-auto' : 'w-full h-full',
  );
}

export function useGridItemLayout(
  parentComponent: FlattenCompositeComponent,
  childComponent: FlattenComponent | undefined,
  slot: number,
  childId: string | undefined,
) {
  const isBento = parentComponent.config.layout === 'BENTO';

  const desktopCols = parentComponent.config.cols?.desktop ?? 1;
  const tabletCols = parentComponent.config.cols?.tablet ?? desktopCols;
  const mobileCols = parentComponent.config.cols?.mobile ?? tabletCols;

  const desktopPos = getSlotPlacement(
    parentComponent.slots?.desktop,
    childId,
    desktopCols,
    slot,
  );
  const tabletPos = parentComponent.slots?.tablet
    ? getSlotPlacement(parentComponent.slots.tablet, childId, tabletCols, slot)
    : desktopPos;
  const mobilePos = parentComponent.slots?.mobile
    ? getSlotPlacement(parentComponent.slots.mobile, childId, mobileCols, slot)
    : tabletPos;

  const colSpanDesktop = Math.max(
    1,
    Number(childComponent?.config.colSpan?.desktop) || 1,
  );
  const colSpanTablet = Math.max(
    1,
    Number(childComponent?.config.colSpan?.tablet) || colSpanDesktop,
  );
  const colSpanMobile = Math.max(
    1,
    Number(childComponent?.config.colSpan?.mobile) || colSpanTablet,
  );

  const rowSpanDesktop = Math.max(
    1,
    Number(childComponent?.config.rowSpan?.desktop) || 1,
  );
  const rowSpanTablet = Math.max(
    1,
    Number(childComponent?.config.rowSpan?.tablet) || rowSpanDesktop,
  );
  const rowSpanMobile = Math.max(
    1,
    Number(childComponent?.config.rowSpan?.mobile) || rowSpanTablet,
  );

  const itemStyle: CSSProperties = useMemo(
    () =>
      isBento
        ? ({
            '--col-start-mobile': mobilePos.colStart,
            '--row-start-mobile': mobilePos.rowStart,
            '--col-start-tablet': tabletPos.colStart,
            '--row-start-tablet': tabletPos.rowStart,
            '--col-start-desktop': desktopPos.colStart,
            '--row-start-desktop': desktopPos.rowStart,
            '--col-span-mobile': `span ${colSpanMobile}`,
            '--col-span-tablet': `span ${colSpanTablet}`,
            '--col-span-desktop': `span ${colSpanDesktop}`,
            '--row-span-mobile': `span ${rowSpanMobile}`,
            '--row-span-tablet': `span ${rowSpanTablet}`,
            '--row-span-desktop': `span ${rowSpanDesktop}`,
          } as CSSProperties)
        : ({
            '--col-start-mobile': mobilePos.colStart,
            '--col-start-tablet': tabletPos.colStart,
            '--col-start-desktop': desktopPos.colStart,
            '--row-start-mobile': mobilePos.rowStart,
            '--row-start-tablet': tabletPos.rowStart,
            '--row-start-desktop': desktopPos.rowStart,
          } as CSSProperties),
    [
      colSpanDesktop,
      colSpanMobile,
      colSpanTablet,
      desktopPos.colStart,
      desktopPos.rowStart,
      isBento,
      mobilePos.colStart,
      mobilePos.rowStart,
      rowSpanDesktop,
      rowSpanMobile,
      rowSpanTablet,
      tabletPos.colStart,
      tabletPos.rowStart,
    ],
  );

  const hasFixedRow =
    parentComponent.config.rowHeight?.desktop?.mode === 'fixed' ||
    parentComponent.config.rowHeight?.tablet?.mode === 'fixed' ||
    parentComponent.config.rowHeight?.mobile?.mode === 'fixed';

  const containerClassName = cn(
    'min-w-0 min-h-0',
    hasFixedRow && 'overflow-hidden',
    'col-start-(--col-start-mobile) md:col-start-(--col-start-tablet) lg:col-start-(--col-start-desktop)',
    'row-start-(--row-start-mobile) md:row-start-(--row-start-tablet) lg:row-start-(--row-start-desktop)',
    isBento &&
      'col-end-(--col-span-mobile) md:col-end-(--col-span-tablet) lg:col-end-(--col-span-desktop) row-end-(--row-span-mobile) md:row-end-(--row-span-tablet) lg:row-end-(--row-span-desktop)',
  );

  return { itemStyle, containerClassName };
}

export function useGridBase(component: FlattenCompositeComponent) {
  const layoutCtx = useOptionalStorefrontLayoutContext();
  const renderCtx = useOptionalStorefrontRenderContext();
  const canvasCtx = useOptionalStorefrontCanvasContext();

  const rootId = layoutCtx?.state.rootId ?? renderCtx?.rootId;
  const components = layoutCtx?.state.components ?? renderCtx?.components ?? {};

  const [viewportBp, setViewportBp] = useState<DeviceBreakpoint>('desktop');

  useEffect(() => {
    if (canvasCtx?.breakpoint) return;

    const updateBreakpoint = () => {
      const width = window.innerWidth;
      if (width >= 1024) {
        setViewportBp('desktop');
      } else if (width >= 768) {
        setViewportBp('tablet');
      } else {
        setViewportBp('mobile');
      }
    };

    updateBreakpoint();
    window.addEventListener('resize', updateBreakpoint);
    return () => window.removeEventListener('resize', updateBreakpoint);
  }, [canvasCtx?.breakpoint]);

  const breakpoint = canvasCtx?.breakpoint ?? viewportBp;
  const currentBp = breakpoint === 'fluid' ? 'desktop' : breakpoint;
  const isRoot = component.id === rootId;

  const { rows, cols, gap, rowHeight, densePacking } = component.config;

  const desktopCols = cols.desktop ?? 1;
  const tabletCols = cols.tablet ?? desktopCols;
  const mobileCols = cols.mobile ?? tabletCols;

  const desktopGap = gap.desktop ?? 0;
  const tabletGap = gap.tablet ?? desktopGap;
  const mobileGap = gap.mobile ?? tabletGap;

  const desktopRowCfg = rowHeight.desktop;
  const tabletRowCfg = rowHeight.tablet ?? desktopRowCfg;
  const mobileRowCfg = rowHeight.mobile ?? tabletRowCfg;

  const activeStyle = useMemo(
    () =>
      ({
        '--grid-cols-mobile': `repeat(${mobileCols}, minmax(0, 1fr))`,
        '--grid-cols-tablet': `repeat(${tabletCols}, minmax(0, 1fr))`,
        '--grid-cols-desktop': `repeat(${desktopCols}, minmax(0, 1fr))`,
        '--grid-rows-mobile': buildTemplateRows(
          mobileRowCfg,
          rows?.mobile ?? rows?.tablet ?? rows?.desktop,
        ),
        '--grid-rows-tablet': buildTemplateRows(
          tabletRowCfg,
          rows?.tablet ?? rows?.desktop,
        ),
        '--grid-rows-desktop': buildTemplateRows(desktopRowCfg, rows?.desktop),
        '--grid-auto-rows-mobile':
          mobileRowCfg.mode === 'fixed'
            ? `${mobileRowCfg.baseHeightPx}px`
            : mobileRowCfg.mode === 'auto'
              ? `minmax(${mobileRowCfg.minHeightPx}px, auto)`
              : 'auto',
        '--grid-auto-rows-tablet':
          tabletRowCfg.mode === 'fixed'
            ? `${tabletRowCfg.baseHeightPx}px`
            : tabletRowCfg.mode === 'auto'
              ? `minmax(${tabletRowCfg.minHeightPx}px, auto)`
              : 'auto',
        '--grid-auto-rows-desktop':
          desktopRowCfg.mode === 'fixed'
            ? `${desktopRowCfg.baseHeightPx}px`
            : desktopRowCfg.mode === 'auto'
              ? `minmax(${desktopRowCfg.minHeightPx}px, auto)`
              : 'auto',
        '--grid-gap-mobile': `${mobileGap}px`,
        '--grid-gap-tablet': `${tabletGap}px`,
        '--grid-gap-desktop': `${desktopGap}px`,
        gridAutoFlow: densePacking ? 'row dense' : 'row',
      }) as CSSProperties,
    [
      densePacking,
      desktopCols,
      desktopGap,
      desktopRowCfg,
      mobileCols,
      mobileGap,
      mobileRowCfg,
      rows?.desktop,
      rows?.mobile,
      rows?.tablet,
      tabletCols,
      tabletGap,
      tabletRowCfg,
    ],
  );

  const currentCols =
    currentBp === 'mobile'
      ? mobileCols
      : currentBp === 'tablet'
        ? tabletCols
        : desktopCols;

  const currentRows =
    currentBp === 'mobile'
      ? (rows?.mobile ?? rows?.tablet ?? rows?.desktop)
      : currentBp === 'tablet'
        ? (rows?.tablet ?? rows?.desktop)
        : rows?.desktop;

  return {
    layoutCtx,
    canvasCtx,
    components,
    currentBp,
    currentCols,
    currentRows,
    isRoot,
    activeStyle,
  };
}
