import {
  FlattenComponent,
  FlattenCompositeComponent,
} from '@/utils/flattenLayout';
import { useDragDropMonitor } from '@dnd-kit/react';
import { useCallback, useEffect, useMemo, useRef } from 'react';

import CanvasNodeWrapper from '../../canvas/CanvasNodeWrapper';
import DropZone from '../../DropZone';
import NodeRenderer, { NodeRendererMode } from '../../NodeRenderer';
import {
  getGridContainerClassName,
  GridModeProps,
  useGridBase,
  useGridItemLayout,
} from './grid.utils';

type GridEditorChildProps = {
  parentComponent: FlattenCompositeComponent;
  childComponent?: FlattenComponent;
  slot: number;
  childId?: string;
};

const GridEditorChild = ({
  parentComponent,
  childComponent,
  slot,
  childId,
}: GridEditorChildProps) => {
  const { itemStyle, containerClassName } = useGridItemLayout(
    parentComponent,
    childComponent,
    slot,
    childId,
  );

  return (
    <DropZone
      sourceParentId={parentComponent.id}
      sourceSlot={slot}
      disabled={false}
      style={itemStyle}
      className={containerClassName}
    >
      {childComponent && (
        <NodeRenderer
          component={childComponent}
          sourceParentId={parentComponent.id}
          sourceSlot={slot}
          mode={NodeRendererMode.Editor}
        />
      )}
    </DropZone>
  );
};

const GridEditor = ({
  component,
  sourceParentId,
  sourceSlot,
}: GridModeProps) => {
  const {
    layoutCtx,
    canvasCtx,
    components,
    currentBp,
    currentCols,
    currentRows,
    isRoot,
    activeStyle,
  } = useGridBase(component);

  const isDragging = canvasCtx?.isDragging;
  const updateComponent = layoutCtx?.updateComponent;
  const containerRef = useRef<HTMLDivElement>(null);

  const slotEntries = useMemo(() => {
    const occupiedEntries = Object.entries(component.slots?.[currentBp] ?? {})
      .map(([slotKey, childId]) => ({ slot: Number(slotKey), childId }))
      .filter(
        ({ slot, childId }) =>
          !Number.isNaN(slot) && slot >= 1 && Boolean(components[childId]),
      );

    const occupiedBySlot = new Map(
      occupiedEntries.map((entry) => [entry.slot, entry.childId]),
    );

    const isBento = component.config.layout === 'BENTO';
    const coveredSlots = new Set<number>();
    let maxRow = Math.max(1, currentRows ?? 1);

    for (const { slot, childId } of occupiedEntries) {
      const rowStart = Math.floor((slot - 1) / currentCols) + 1;
      const colStart = ((slot - 1) % currentCols) + 1;

      const child = components[childId];
      const cSpan = isBento
        ? Math.max(
            1,
            Number(
              child?.config.colSpan?.[currentBp] ??
                child?.config.colSpan?.desktop,
            ) || 1,
          )
        : 1;
      const rSpan = isBento
        ? Math.max(
            1,
            Number(
              child?.config.rowSpan?.[currentBp] ??
                child?.config.rowSpan?.desktop,
            ) || 1,
          )
        : 1;

      maxRow = Math.max(maxRow, rowStart + rSpan - 1);

      const endCol = Math.min(currentCols, colStart + cSpan - 1);
      for (let r = rowStart; r <= rowStart + rSpan - 1; r += 1) {
        for (let c = colStart; c <= endCol; c += 1) {
          const cellSlot = (r - 1) * currentCols + c;
          if (cellSlot !== slot) {
            coveredSlots.add(cellSlot);
          }
        }
      }
    }

    const totalCells = maxRow * currentCols;
    const entries: Array<{ slot: number; childId?: string }> = [];

    for (let slot = 1; slot <= totalCells; slot += 1) {
      const childId = occupiedBySlot.get(slot);
      if (!childId && coveredSlots.has(slot)) continue;
      entries.push({ slot, childId });
    }

    return entries;
  }, [
    component.config.layout,
    component.slots,
    components,
    currentBp,
    currentCols,
    currentRows,
  ]);

  const hoverExpandRef = useRef<{
    baselineRows: number | undefined;
    baselineCols: number;
    expandedRows: boolean;
    expandedCols: boolean;
  } | null>(null);

  const resetHoverExpansion = useCallback(
    (clearBaseline = true) => {
      const pending = hoverExpandRef.current;
      if (!pending) return;

      if (pending.expandedRows) {
        updateComponent?.(
          component.id,
          'config.rows',
          pending.baselineRows,
          currentBp,
          false,
        );
        pending.expandedRows = false;
      }
      if (pending.expandedCols) {
        updateComponent?.(
          component.id,
          'config.cols',
          pending.baselineCols,
          currentBp,
          false,
        );
        pending.expandedCols = false;
      }
      if (clearBaseline) {
        hoverExpandRef.current = null;
      }
    },
    [component.id, currentBp, updateComponent],
  );

  useEffect(() => {
    if (isDragging || !hoverExpandRef.current) return;

    const pending = hoverExpandRef.current;
    const occupiedSlots = Object.entries(component.slots?.[currentBp] ?? {})
      .filter(([, childId]) => Boolean(components[childId]))
      .map(([slotKey]) => Number(slotKey))
      .filter((slot) => !Number.isNaN(slot));

    const highestSlot = occupiedSlots.reduce(
      (max, slot) => Math.max(max, slot),
      0,
    );

    const effectiveBaselineRows =
      pending.baselineRows ??
      Math.max(1, Math.ceil(slotEntries.length / pending.baselineCols));

    const usedAddedCol =
      pending.expandedCols &&
      occupiedSlots.some(
        (slot) =>
          (slot - 1) % (pending.baselineCols + 1) >= pending.baselineCols,
      );

    const usedAddedRow =
      pending.expandedRows &&
      Math.ceil(highestSlot / currentCols) > effectiveBaselineRows;

    if (pending.expandedRows && !usedAddedRow) {
      updateComponent?.(
        component.id,
        'config.rows',
        pending.baselineRows,
        currentBp,
        false,
      );
    }
    if (pending.expandedCols && !usedAddedCol) {
      updateComponent?.(
        component.id,
        'config.cols',
        pending.baselineCols,
        currentBp,
        false,
      );
    }
    hoverExpandRef.current = null;
  }, [
    component.id,
    component.slots,
    components,
    currentBp,
    currentCols,
    isDragging,
    slotEntries.length,
    updateComponent,
  ]);

  const handleContainerMouseMove = useCallback(
    (clientX: number, clientY: number) => {
      const container = containerRef.current;
      if (!isDragging || !container) return;

      const doc = container.ownerDocument;
      const hitEl = doc.elementFromPoint(clientX, clientY);
      const closestGrid = hitEl?.closest('[data-grid-id]');
      if (closestGrid !== container) {
        resetHoverExpansion(false);
        return;
      }

      const rect = container.getBoundingClientRect();
      const { width, height, left, top } = rect;

      /** Mouse position relative to the canvas board */
      const mouseX = clientX - left;
      /** Mouse position relative to the canvas board */
      const mouseY = clientY - top;

      if (mouseX < 0 || mouseX > width || mouseY < 0 || mouseY > height) {
        resetHoverExpansion(false);
        return;
      }

      const deltaX = width - mouseX;
      const deltaY = height - mouseY;
      const edgeThreshold = 20;

      const nearLeft = mouseX < edgeThreshold;
      const nearRight = deltaX < edgeThreshold;
      const nearTop = mouseY < edgeThreshold;
      const nearBottom = deltaY < edgeThreshold;

      // Revert an axis once the cursor moves clearly back into the original tracks
      const existing = hoverExpandRef.current;
      if (existing) {
        const inAddedCol =
          existing.expandedCols &&
          mouseX >
            (width * existing.baselineCols) / (existing.baselineCols + 1) -
              edgeThreshold;

        const totalRows = Math.max(
          existing.baselineRows ?? 1,
          Math.ceil(slotEntries.length / currentCols),
        );
        const inAddedRow =
          existing.expandedRows &&
          mouseY > (height * (totalRows - 1)) / totalRows - edgeThreshold;

        if (existing.expandedCols && !nearRight && !inAddedCol) {
          updateComponent?.(
            component.id,
            'config.cols',
            existing.baselineCols,
            currentBp,
            false,
          );
          existing.expandedCols = false;
        }
        if (existing.expandedRows && !nearBottom && !inAddedRow) {
          updateComponent?.(
            component.id,
            'config.rows',
            existing.baselineRows,
            currentBp,
            false,
          );
          existing.expandedRows = false;
        }
      }

      // Ignore the 4 corners
      if ((nearLeft || nearRight) && (nearTop || nearBottom)) return;
      if (!nearRight && !nearBottom) return;

      hoverExpandRef.current ??= {
        // A grid without a row count yet gets its effective one, so undoing the expansion leaves a
        // number (an undefined breakpoint value would be saved as `rows: {}`, which the API rejects)
        baselineRows:
          currentRows ??
          Math.max(1, Math.ceil(slotEntries.length / currentCols)),
        baselineCols: currentCols,
        expandedRows: false,
        expandedCols: false,
      };

      const state = hoverExpandRef.current;

      // Bottom edge -> add 1 row once
      if (nearBottom && !state.expandedRows) {
        const effectiveRows = Math.max(
          state.baselineRows ?? 1,
          Math.ceil(slotEntries.length / state.baselineCols),
        );
        state.expandedRows = true;
        updateComponent?.(
          component.id,
          'config.rows',
          effectiveRows + 1,
          currentBp,
          false,
        );
      }

      // Right edge -> add 1 column once
      if (nearRight && !state.expandedCols) {
        state.expandedCols = true;
        updateComponent?.(
          component.id,
          'config.cols',
          state.baselineCols + 1,
          currentBp,
          false,
        );
      }
    },
    [
      component.id,
      currentBp,
      currentCols,
      currentRows,
      isDragging,
      resetHoverExpansion,
      slotEntries.length,
      updateComponent,
    ],
  );

  const zoom = canvasCtx?.zoom ?? 1;

  const monitorHandlers = useMemo<Parameters<typeof useDragDropMonitor>[0]>(
    () => ({
      onDragMove: ({ operation, to }) => {
        if (!containerRef.current) return;

        const pos = to ?? operation.position.current;
        const iframe = document.getElementById('canvas-iframe');
        const iframeRect = iframe?.getBoundingClientRect();

        const clientX = (pos.x - (iframeRect?.left ?? 0)) / zoom;
        const clientY = (pos.y - (iframeRect?.top ?? 0)) / zoom;

        handleContainerMouseMove(clientX, clientY);
      },
      onDragEnd: ({ operation }) => {
        if (operation.canceled || !operation.target) {
          resetHoverExpansion();
        }
      },
    }),
    [handleContainerMouseMove, resetHoverExpansion, zoom],
  );

  useDragDropMonitor(monitorHandlers);

  return (
    <CanvasNodeWrapper
      ref={containerRef}
      mode={NodeRendererMode.Editor}
      component={component}
      sourceParentId={sourceParentId}
      sourceSlot={sourceSlot}
      style={activeStyle}
      data-grid-id={component.id}
      className={getGridContainerClassName(isRoot)}
    >
      {slotEntries.map(({ slot, childId }) => (
        <GridEditorChild
          key={`${component.id}-item-${slot}`}
          parentComponent={component}
          childComponent={childId ? components[childId] : undefined}
          slot={slot}
          childId={childId}
        />
      ))}
    </CanvasNodeWrapper>
  );
};

export default GridEditor;
