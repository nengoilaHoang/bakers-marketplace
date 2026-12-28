import {
  buildOccupiedSet,
  clampSlotToCols,
  type CoveredEntry,
  ensureGridRows,
  findFreeSlot,
  getCellsForItem,
  getCoveredEntries,
  getSpan,
  isReferencedInOtherBreakpoint,
  normalizeMovedConfig,
} from './layoutGridHelpers';
import { DeviceBreakpoint } from '@/types/canvas';
import { PageLayoutType } from '@/types/page-layout';
import {
  FlattenComponent,
  FlattenCompositeComponent,
  NewFlattenComponent,
} from '@/utils/flattenLayout';
import { useReducer } from 'react';

type LayoutAction =
  | {
      type: 'MOVE_COMPONENT';
      payload: {
        breakpoint: 'mobile' | 'desktop' | 'tablet';
        sourceParentId: string;
        sourceSlot: number;
        targetParentId: string;
        targetSlot: number;
      };
    }
  | {
      type: 'UPDATE_COMPONENT';
      payload: {
        targetComponentId: string;
        pathname: string;
        value: unknown;
        bp?: string;
        recordHistory?: boolean;
        /** When the edit happened (ms), to merge rapid edits of one field into one undo step */
        at?: number;
      };
    }
  | {
      type: 'NEW_COMPONENT';
      payload: {
        targetParentId: string;
        newComponent: NewFlattenComponent;
        breakpoint: DeviceBreakpoint;
        slot: number;
        autoPlace?: boolean;
      };
    }
  | {
      type: 'REMOVE_COMPONENT';
      payload: {
        parentId: string;
        targetComponentId: string;
      };
    }
  | {
      type: 'REMOVE_BREAKPOINT_COMPONENT';
      payload: {
        parentId: string;
        breakpoint: DeviceBreakpoint;
        slot: number;
      };
    }
  | {
      type: 'SWITCH_GRID_LAYOUT';
      payload: {
        targetComponentId: string;
        layout: 'UNIFORM' | 'BENTO';
        bp: DeviceBreakpoint;
        childSpans?: Record<string, { colSpan: number; rowSpan: number }>;
      };
    }
  | { type: 'UNDO' }
  | { type: 'REDO' }
  | { type: 'RESET'; payload: LayoutState };

type LayoutHistoryState = {
  past: LayoutStateWithRevision[];
  present: LayoutStateWithRevision;
  future: LayoutStateWithRevision[];
  /** The last field edit, so typing in one input becomes a single undo step */
  lastEdit?: { key: string; at: number };
};

const MAX_HISTORY_STEPS = 50;
// Edits of the same field closer together than this are merged into one undo step
const MERGE_EDITS_WITHIN_MS = 1000;

export type LayoutState = {
  id: string;
  type: PageLayoutType;
  rootId: string;
  components: Record<string, FlattenComponent>;
  newComponents: Set<string>; // Created in FE, not yet in DB
  dirtyComponents: Set<string>; // Existing DB components modified in FE
  removedComponents: Set<string>; // Existing DB components deleted in FE
};

export type LayoutStateWithRevision = LayoutState & {
  revision: number;
};

const layoutReducer = (
  state: LayoutStateWithRevision,
  action: LayoutAction,
): LayoutStateWithRevision => {
  switch (action.type) {
    case 'NEW_COMPONENT': {
      const { targetParentId, newComponent, breakpoint, slot, autoPlace } =
        action.payload;
      const { components } = state;
      const parent = components[targetParentId];
      if (!parent) return state;

      if (parent.componentCategory === 'REPEATER') {
        if (parent.itemTemplate && components[parent.itemTemplate]) {
          return state;
        }

        const nextComponents = { ...state.components };
        const nextNewComponents = new Set(state.newComponents);

        const newComponentWithId = {
          ...newComponent,
          id:
            (newComponent as { id?: string }).id ?? window.crypto.randomUUID(),
        } as FlattenComponent;

        nextComponents[newComponentWithId.id] = newComponentWithId;
        nextNewComponents.add(newComponentWithId.id);

        nextComponents[targetParentId] = {
          ...parent,
          itemTemplate: newComponentWithId.id,
        };

        const nextDirtyComponents = new Set(state.dirtyComponents);
        if (!nextNewComponents.has(targetParentId)) {
          nextDirtyComponents.add(targetParentId);
        }

        return {
          ...state,
          components: nextComponents,
          newComponents: nextNewComponents,
          dirtyComponents: nextDirtyComponents,
        };
      }

      if (parent.componentCategory !== 'COMPOSITE') return state;
      if (!autoPlace && parent.slots?.[breakpoint]?.[slot]) return state;

      const nextComponents = { ...state.components };
      const nextNewComponents = new Set(state.newComponents);

      const isGridParent = parent.componentType === 'GRID';
      const isBentoParent = isGridParent && parent.config.layout === 'BENTO';

      const newComponentWithId = {
        ...newComponent,
        id: (newComponent as { id?: string }).id ?? window.crypto.randomUUID(), // Preserve AI-assigned ID when present
        config: isBentoParent
          ? {
              ...newComponent.config,
              w:
                newComponent.config.w === 'auto'
                  ? 'full'
                  : newComponent.config.w,
              colSpan: { desktop: 1, tablet: 1, mobile: 1 },
              rowSpan: { desktop: 1, tablet: 1, mobile: 1 },
            }
          : newComponent.config,
      } as FlattenComponent;

      nextComponents[newComponentWithId.id] = newComponentWithId;
      nextNewComponents.add(newComponentWithId.id);

      const nextChildren = Array.from(
        new Set([...(parent.children ?? []), newComponentWithId.id]),
      );

      const existingSlots = parent.slots ?? {
        desktop: {},
        mobile: {},
        tablet: {},
      };

      const getSpan = (
        cfg: unknown,
        key: 'colSpan' | 'rowSpan',
        bp: DeviceBreakpoint,
      ): number => {
        const raw = (cfg as Record<string, unknown> | undefined)?.[key];
        if (typeof raw === 'number' && raw > 0) return raw;
        if (raw && typeof raw === 'object') {
          const bpVal = (raw as Record<string, unknown>)[bp];
          if (typeof bpVal === 'number' && bpVal > 0) return bpVal;
        }
        return 1;
      };

      const getOccupiedCells = (bp: DeviceBreakpoint): Set<number> => {
        const bpSlots = existingSlots[bp] ?? {};
        const occupied = new Set<number>();
        if (!isGridParent) {
          for (const key of Object.keys(bpSlots)) {
            const idx = Number(key);
            if (!Number.isNaN(idx) && idx >= 1) occupied.add(idx);
          }
          return occupied;
        }
        const cols = parent.config.cols?.[bp] ?? 1;
        for (const [slotKey, cid] of Object.entries(bpSlots)) {
          const start = Number(slotKey);
          if (Number.isNaN(start) || start < 1) continue;
          const child = state.components[cid];
          const cs = getSpan(child?.config, 'colSpan', bp);
          const rs = getSpan(child?.config, 'rowSpan', bp);
          const startIdx = start - 1;
          const startRow = Math.floor(startIdx / cols);
          const startCol = startIdx % cols;
          for (let r = startRow; r < startRow + rs; r++) {
            for (let c = startCol; c < Math.min(startCol + cs, cols); c++) {
              occupied.add(r * cols + c + 1);
            }
          }
        }
        return occupied;
      };

      // Get the first visually unoccupied 1-indexed slot (accounting for colSpan/rowSpan)
      const getUnoccupiedSlot = (
        bp: DeviceBreakpoint,
        targetSlot: number,
      ): number => {
        const occupied = getOccupiedCells(bp);
        let candidate = Math.max(1, targetSlot);
        while (occupied.has(candidate)) {
          candidate++;
        }
        return candidate;
      };

      const desktopSlot = getUnoccupiedSlot('desktop', slot);
      const tabletSlot = getUnoccupiedSlot('tablet', slot);
      const mobileSlot = getUnoccupiedSlot('mobile', slot);

      const nextSlots = {
        desktop: {
          ...existingSlots.desktop,
          [desktopSlot]: newComponentWithId.id,
        },
        tablet: {
          ...existingSlots.tablet,
          [tabletSlot]: newComponentWithId.id,
        },
        mobile: {
          ...existingSlots.mobile,
          [mobileSlot]: newComponentWithId.id,
        },
      };

      let nextParentConfig = parent.config;
      if (isGridParent && parent.config.rows) {
        const nextRows = { ...parent.config.rows };
        let rowsChanged = false;
        const placedByBp: Record<DeviceBreakpoint, number> = {
          desktop: desktopSlot,
          tablet: tabletSlot,
          mobile: mobileSlot,
        };
        for (const bp of ['desktop', 'tablet', 'mobile'] as const) {
          const currentRows = nextRows[bp];
          const cols = parent.config.cols?.[bp] ?? 1;
          if (currentRows !== undefined && cols > 0) {
            const neededRows =
              Math.floor((placedByBp[bp] - 1) / cols) +
              getSpan(newComponentWithId.config, 'rowSpan', bp);
            if (neededRows > currentRows) {
              nextRows[bp] = neededRows;
              rowsChanged = true;
            }
          }
        }
        if (rowsChanged) {
          nextParentConfig = { ...parent.config, rows: nextRows };
        }
      }

      nextComponents[targetParentId] = {
        ...parent,
        config: nextParentConfig,
        children: nextChildren,
        slots: nextSlots,
      } as FlattenCompositeComponent;

      // Mark the parent as dirty
      const nextDirtyComponents = new Set(state.dirtyComponents);
      if (!nextNewComponents.has(targetParentId)) {
        nextDirtyComponents.add(targetParentId);
      }

      return {
        ...state,
        components: nextComponents,
        newComponents: nextNewComponents,
        dirtyComponents: nextDirtyComponents,
      };
    }
    case 'UPDATE_COMPONENT': {
      const { targetComponentId, pathname, value, bp } = action.payload;
      const { components, newComponents } = state;

      const keys = pathname.split('.');

      const update = <T>(current: T, index: number): unknown => {
        if (index === keys.length) {
          // If a breakpoint is specified, we want to update the value for that specific breakpoint.
          if (bp) {
            const currentObj =
              typeof current === 'object' && current !== null
                ? (current as Record<string, unknown>)
                : {};
            return {
              ...currentObj,
              [bp]: value,
            };
          }
          return value;
        }

        const key = keys[index];
        if (Array.isArray(current)) {
          const itemIndex = Number(key);
          const nextCurrent = current[itemIndex] ?? {};
          const nextArr = [...current];
          nextArr[itemIndex] = update(nextCurrent, index + 1);
          return nextArr;
        }

        const currentObj =
          current && typeof current === 'object'
            ? (current as Record<string, unknown>)
            : {};
        const nextCurrent = currentObj[key] ?? {};
        return {
          ...currentObj,
          [key]: update(nextCurrent, index + 1),
        };
      };

      const targetComponent = components[targetComponentId];
      const nextComponents: Record<string, FlattenComponent> = {
        ...state.components,
        [targetComponentId]: {
          ...targetComponent,
          ...(update(targetComponent, 0) as typeof targetComponent),
        } as FlattenComponent,
      };

      const nextDirtyComponents = new Set(state.dirtyComponents);
      if (!newComponents.has(targetComponentId)) {
        nextDirtyComponents.add(targetComponentId);
      }

      // Update children config if layout is BENTO and vice versa
      if (targetComponent.componentType === 'GRID' && pathname === 'layout') {
        const childIds = targetComponent.children ?? [];
        const defaultSpan = { desktop: 1, tablet: 1, mobile: 1 };

        for (const childId of childIds) {
          const child = nextComponents[childId];
          if (!child) continue;

          if (value === 'BENTO') {
            nextComponents[childId] = {
              ...child,
              config: {
                ...child.config,
                colSpan: { ...defaultSpan, ...child.config.colSpan },
                rowSpan: { ...defaultSpan, ...child.config.rowSpan },
              },
            } as FlattenComponent;
          } else {
            const restConfig = { ...child.config };
            Reflect.deleteProperty(restConfig, 'colSpan');
            Reflect.deleteProperty(restConfig, 'rowSpan');
            nextComponents[childId] = {
              ...child,
              config: restConfig,
            } as FlattenComponent;
          }

          // Mark the child as dirty
          if (!newComponents.has(childId)) {
            nextDirtyComponents.add(childId);
          }
        }
      }

      return {
        ...state,
        components: nextComponents,
        dirtyComponents: nextDirtyComponents,
      };
    }
    case 'SWITCH_GRID_LAYOUT': {
      const { targetComponentId, layout, bp, childSpans } = action.payload;
      const targetComponent = state.components[targetComponentId];
      if (targetComponent?.componentType !== 'GRID') {
        return state;
      }

      const nextComponents: Record<string, FlattenComponent> = {
        ...state.components,
        [targetComponentId]: {
          ...targetComponent,
          config: {
            ...targetComponent.config,
            layout,
          },
        } as FlattenComponent,
      };

      const nextDirtyComponents = new Set(state.dirtyComponents);
      if (!state.newComponents.has(targetComponentId)) {
        nextDirtyComponents.add(targetComponentId);
      }

      const childIds = targetComponent.children ?? [];
      const defaultSpan = { desktop: 1, tablet: 1, mobile: 1 };

      for (const childId of childIds) {
        const child = nextComponents[childId];
        if (!child) continue;

        if (layout === 'BENTO') {
          const measured = childSpans?.[childId];
          const colVal = measured
            ? Math.min(50, Math.max(1, measured.colSpan))
            : undefined;
          const rowVal = measured
            ? Math.min(50, Math.max(1, measured.rowSpan))
            : undefined;

          nextComponents[childId] = {
            ...child,
            config: {
              ...child.config,
              colSpan: {
                ...defaultSpan,
                ...child.config.colSpan,
                ...(colVal !== undefined ? { [bp]: colVal } : {}),
              },
              rowSpan: {
                ...defaultSpan,
                ...child.config.rowSpan,
                ...(rowVal !== undefined ? { [bp]: rowVal } : {}),
              },
            },
          } as FlattenComponent;
        } else {
          const restConfig = { ...child.config };
          Reflect.deleteProperty(restConfig, 'colSpan');
          Reflect.deleteProperty(restConfig, 'rowSpan');
          nextComponents[childId] = {
            ...child,
            config: restConfig,
          } as FlattenComponent;
        }

        if (!state.newComponents.has(childId)) {
          nextDirtyComponents.add(childId);
        }
      }

      return {
        ...state,
        components: nextComponents,
        dirtyComponents: nextDirtyComponents,
      };
    }
    case 'MOVE_COMPONENT': {
      const {
        breakpoint,
        sourceParentId,
        sourceSlot,
        targetParentId,
        targetSlot,
      } = action.payload;
      const { components, newComponents, dirtyComponents } = state;

      if (sourceParentId === targetParentId && sourceSlot === targetSlot)
        return state;
      const sourceParent = components[sourceParentId];
      const targetParent = components[targetParentId];

      if (
        sourceParent?.componentCategory !== 'COMPOSITE' ||
        targetParent?.componentCategory !== 'COMPOSITE'
      ) {
        return state;
      }

      // If the source parent doesn't have a slot map for the specified breakpoint, we can't move anything.
      // This is just to satisfy TS, since you can't trigger this action if the slot map doesn't exist.
      if (!sourceParent.slots?.[breakpoint] || !sourceParent.children) {
        return state;
      }

      const draggedComponentId = sourceParent.slots[breakpoint][sourceSlot];
      if (!draggedComponentId) {
        return state;
      }

      const isSourceGrid = sourceParent.componentType === 'GRID';
      const isBentoSourceParent =
        isSourceGrid && sourceParent.config.layout === 'BENTO';
      const isTargetGrid = targetParent.componentType === 'GRID';
      const isBentoTargetParent =
        isTargetGrid && targetParent.config.layout === 'BENTO';

      const sourceCols = isSourceGrid
        ? (sourceParent.config.cols?.[breakpoint] ?? 1)
        : 1;
      const targetCols = isTargetGrid
        ? (targetParent.config.cols?.[breakpoint] ?? 1)
        : 1;

      const draggedComponent = components[draggedComponentId];
      const draggedColSpan = isBentoTargetParent
        ? Math.min(
            getSpan(draggedComponent.config, 'colSpan', breakpoint),
            targetCols,
          )
        : 1;
      const draggedRowSpan = isBentoTargetParent
        ? getSpan(draggedComponent.config, 'rowSpan', breakpoint)
        : 1;

      const effectiveTargetSlot = isBentoTargetParent
        ? clampSlotToCols(targetSlot, draggedColSpan, targetCols)
        : targetSlot;

      // Clamping a drop at the right edge could collapse back onto sourceSlot
      if (
        sourceParentId === targetParentId &&
        effectiveTargetSlot === sourceSlot
      ) {
        return state;
      }

      const targetBpSlots = targetParent.slots?.[breakpoint] ?? {};

      // Find every item overlapping the dragged footprint (ignore self)
      const coveredItems: CoveredEntry[] = isBentoTargetParent
        ? getCoveredEntries(
            targetBpSlots,
            new Set(
              getCellsForItem(
                effectiveTargetSlot,
                draggedColSpan,
                draggedRowSpan,
                targetCols,
              ),
            ),
            targetCols,
            components,
            breakpoint,
            draggedComponentId,
          )
        : targetBpSlots[effectiveTargetSlot] &&
            targetBpSlots[effectiveTargetSlot] !== draggedComponentId
          ? [
              {
                id: targetBpSlots[effectiveTargetSlot],
                slot: effectiveTargetSlot,
                colSpan: 1,
                rowSpan: 1,
              },
            ]
          : [];

      const isSelfOrDescendant = (
        rootId: string,
        candidateId: string,
        breakpoint: 'mobile' | 'tablet' | 'desktop',
      ) => {
        const stack = [rootId];
        const seen = new Set<string>();
        while (stack.length > 0) {
          const currentId = stack.pop() as string;
          if (currentId === candidateId) return true;
          if (seen.has(currentId)) continue;
          seen.add(currentId);
          const node = state.components[currentId];
          if (node?.componentCategory === 'COMPOSITE') {
            // Add all children of the composite to the stack for further exploration.
            if (node.slots?.[breakpoint]) {
              stack.push(...Object.values(node.slots[breakpoint]));
            }
          } else if (
            node?.componentCategory === 'REPEATER' &&
            node.itemTemplate
          ) {
            stack.push(node.itemTemplate);
          }
        }
        return false;
      };

      // Dropping a container into itself / one of its own descendants would
      // create a cycle and detach that whole subtree from the root.
      if (isSelfOrDescendant(draggedComponentId, targetParentId, breakpoint)) {
        return state;
      }

      // Must cycle-check every covered item when moving them back to sourceParent
      if (
        targetParentId !== sourceParentId &&
        coveredItems.some((item) =>
          isSelfOrDescendant(item.id, sourceParentId, breakpoint),
        )
      ) {
        return state;
      }

      // Mark component as dirty
      const nextDirtyComponents = new Set(dirtyComponents);
      const markDirty = (id: string) => {
        if (!newComponents.has(id)) nextDirtyComponents.add(id);
      };

      // 1. Moving within the SAME container (swap single item or reflow all covered items)
      if (targetParentId === sourceParentId) {
        const nextBreakpointSlots: Record<number, string> = {
          ...sourceParent.slots[breakpoint],
        };

        delete nextBreakpointSlots[sourceSlot];
        for (const covered of coveredItems) {
          delete nextBreakpointSlots[covered.slot];
        }
        nextBreakpointSlots[effectiveTargetSlot] = draggedComponentId;

        // Build occupied set AFTER placing draggedComponentId at its new footprint
        const occupied = buildOccupiedSet(
          nextBreakpointSlots,
          targetCols,
          components,
          breakpoint,
          isBentoTargetParent,
          new Set(),
        );

        for (const covered of coveredItems) {
          const destSlot = findFreeSlot(
            occupied,
            covered.colSpan,
            covered.rowSpan,
            targetCols,
            isBentoTargetParent,
            sourceSlot, // Prefer sourceSlot first so 1-for-1 drops behave like swaps
          );
          nextBreakpointSlots[destSlot] = covered.id;
          if (isBentoTargetParent) {
            for (const cell of getCellsForItem(
              destSlot,
              covered.colSpan,
              covered.rowSpan,
              targetCols,
            )) {
              occupied.add(cell);
            }
          } else {
            occupied.add(destSlot);
          }
        }

        markDirty(sourceParentId);

        const nextParentConfig = isBentoTargetParent
          ? ensureGridRows(
              sourceParent,
              nextBreakpointSlots,
              components,
              breakpoint,
            )
          : sourceParent.config;

        return {
          ...state,
          components: {
            ...components,
            [sourceParentId]: {
              ...sourceParent,
              config: nextParentConfig,
              slots: {
                desktop: sourceParent.slots.desktop ?? {},
                mobile: sourceParent.slots.mobile ?? {},
                tablet: sourceParent.slots.tablet ?? {},
                [breakpoint]: nextBreakpointSlots,
              },
            },
          },
          dirtyComponents: nextDirtyComponents,
        };
      }

      // 2. Moving to ANOTHER container (move all covered items back to sourceParent)
      const newSourceSlots: Record<number, string> = {
        ...sourceParent.slots[breakpoint],
      };
      const newTargetSlots: Record<number, string> = { ...targetBpSlots };

      delete newSourceSlots[sourceSlot];
      for (const covered of coveredItems) {
        delete newTargetSlots[covered.slot];
      }
      newTargetSlots[effectiveTargetSlot] = draggedComponentId;

      const sourceOccupied = buildOccupiedSet(
        newSourceSlots,
        sourceCols,
        components,
        breakpoint,
        isSourceGrid,
        new Set(),
      );

      const nextComponents: Record<string, FlattenComponent> = {
        ...components,
        [draggedComponentId]: normalizeMovedConfig(
          draggedComponent,
          isBentoTargetParent,
        ),
      };

      markDirty(sourceParentId);
      markDirty(targetParentId);
      markDirty(draggedComponentId);

      const movedBackIds: string[] = [];
      for (const covered of coveredItems) {
        const item = components[covered.id];
        const cs = isSourceGrid
          ? Math.min(getSpan(item?.config, 'colSpan', breakpoint), sourceCols)
          : 1;
        const rs = isSourceGrid
          ? getSpan(item?.config, 'rowSpan', breakpoint)
          : 1;

        const destSlot = findFreeSlot(
          sourceOccupied,
          cs,
          rs,
          sourceCols,
          isSourceGrid,
          sourceSlot,
        );
        newSourceSlots[destSlot] = covered.id;
        movedBackIds.push(covered.id);

        if (isSourceGrid) {
          for (const cell of getCellsForItem(destSlot, cs, rs, sourceCols)) {
            sourceOccupied.add(cell);
          }
        } else {
          sourceOccupied.add(destSlot);
        }

        if (item) {
          nextComponents[covered.id] = normalizeMovedConfig(
            item,
            isBentoSourceParent,
          );
          markDirty(covered.id);
        }
      }

      // Keep parent.children accurate (only remove if absent on all other breakpoints)
      const coveredIdSet = new Set(movedBackIds);
      const newSourceChildren = Array.from(
        new Set([
          ...sourceParent.children.filter(
            (cid) =>
              cid !== draggedComponentId ||
              isReferencedInOtherBreakpoint(
                sourceParent.slots,
                cid,
                breakpoint,
              ),
          ),
          ...movedBackIds,
        ]),
      );
      const newTargetChildren = Array.from(
        new Set([
          ...(targetParent.children ?? []).filter(
            (cid) =>
              !coveredIdSet.has(cid) ||
              isReferencedInOtherBreakpoint(
                targetParent.slots,
                cid,
                breakpoint,
              ),
          ),
          draggedComponentId,
        ]),
      );

      nextComponents[sourceParentId] = {
        ...sourceParent,
        config: ensureGridRows(
          sourceParent,
          newSourceSlots,
          nextComponents,
          breakpoint,
        ),
        children: newSourceChildren,
        slots: {
          desktop: sourceParent.slots.desktop,
          mobile: sourceParent.slots.mobile,
          tablet: sourceParent.slots.tablet,
          [breakpoint]: newSourceSlots,
        },
      };

      nextComponents[targetParentId] = {
        ...targetParent,
        config: ensureGridRows(
          targetParent,
          newTargetSlots,
          nextComponents,
          breakpoint,
        ),
        children: newTargetChildren,
        slots: targetParent.slots
          ? {
              desktop: targetParent.slots.desktop,
              mobile: targetParent.slots.mobile,
              tablet: targetParent.slots.tablet,
              [breakpoint]: newTargetSlots,
            }
          : {
              desktop: newTargetSlots,
              mobile: undefined,
              tablet: undefined,
              [breakpoint]: newTargetSlots,
            },
      };

      return {
        ...state,
        components: nextComponents,
        dirtyComponents: nextDirtyComponents,
      };
    }
    case 'REMOVE_COMPONENT': {
      const { parentId, targetComponentId } = action.payload;
      const { components, dirtyComponents, newComponents } = state;
      const parent = components[parentId];
      const targetComponent = components[targetComponentId];
      if (!parent || !targetComponent) return state;

      const componentsToRemove = new Set<string>();

      // Delete every child in a composite/repeater.
      // Delete on any bp means delete on every bp.
      const traverseDeleteChildren = (
        parent: FlattenComponent,
        components: Record<string, FlattenComponent>,
      ) => {
        if (parent.componentCategory === 'COMPOSITE') {
          const composite = components[parent.id] as FlattenCompositeComponent;
          const childIds = composite.children;
          if (!childIds || childIds.length === 0) return;

          for (const childId of childIds) {
            traverseDeleteChildren(components[childId], components);
            delete components[childId];
            componentsToRemove.add(childId);
          }
        } else if (parent.componentCategory === 'REPEATER') {
          const itemTemplateId = parent.itemTemplate;
          if (itemTemplateId) {
            const component = components[itemTemplateId];
            traverseDeleteChildren(component, components);
            delete components[component.id];
            componentsToRemove.add(component.id);
            parent.itemTemplate = null;
          }
        }
      };

      // Mark parent component as dirty
      const nextDirtyComponents = new Set(dirtyComponents);
      if (!newComponents.has(parentId)) {
        nextDirtyComponents.add(parentId);
      }

      switch (parent.componentCategory) {
        case 'COMPOSITE': {
          const newComponents = { ...state.components };
          const newChildren = parent.children?.filter(
            (id) => id !== targetComponentId,
          );
          const newSlots = parent.slots
            ? {
                desktop: Object.fromEntries(
                  Object.entries(parent.slots.desktop ?? {}).filter(
                    ([, id]) => id !== targetComponentId,
                  ),
                ),
                mobile: parent.slots.mobile
                  ? Object.fromEntries(
                      Object.entries(parent.slots.mobile).filter(
                        ([, id]) => id !== targetComponentId,
                      ),
                    )
                  : undefined,
                tablet: parent.slots.tablet
                  ? Object.fromEntries(
                      Object.entries(parent.slots.tablet).filter(
                        ([, id]) => id !== targetComponentId,
                      ),
                    )
                  : undefined,
              }
            : undefined;
          traverseDeleteChildren(targetComponent, newComponents);

          return {
            ...state,
            removedComponents: new Set([
              ...state.removedComponents,
              ...componentsToRemove,
              targetComponentId,
            ]),
            components: {
              ...newComponents,
              [parentId]: {
                ...parent,
                children: newChildren,
                slots: newSlots,
              },
            },
            dirtyComponents: nextDirtyComponents,
          };
        }
        case 'REPEATER': {
          const newComponents = { ...state.components };
          traverseDeleteChildren(targetComponent, newComponents);
          return {
            ...state,
            removedComponents: new Set([
              ...state.removedComponents,
              ...componentsToRemove,
              targetComponentId,
            ]),
            components: {
              ...newComponents,
              [parentId]: {
                ...parent,
                itemTemplate: null,
              },
            },
            dirtyComponents: nextDirtyComponents,
          };
        }
        default:
          return state;
      }
    }
    case 'REMOVE_BREAKPOINT_COMPONENT': {
      const { slot, parentId, breakpoint } = action.payload;
      const { components, dirtyComponents, newComponents } = state;
      const parent = components[parentId];
      if (!parent) return state;

      if (parent.componentCategory !== 'COMPOSITE') return state;

      const breakpointSlots = { ...parent.slots?.[breakpoint] };
      delete breakpointSlots[slot];

      // Mark parent component as dirty
      const nextDirtyComponents = new Set(dirtyComponents);
      if (!newComponents.has(parentId)) {
        nextDirtyComponents.add(parentId);
      }

      return {
        ...state,
        components: {
          ...state.components,
          [parentId]: {
            ...parent,
            slots: parent.slots
              ? {
                  ...parent.slots,
                  [breakpoint]: breakpointSlots,
                }
              : undefined,
          },
        },
        dirtyComponents: nextDirtyComponents,
      };
    }
    default:
      return state;
  }
};

const historyLayoutReducer = (
  history: LayoutHistoryState,
  action: LayoutAction,
): LayoutHistoryState => {
  switch (action.type) {
    case 'UNDO': {
      if (history.past.length === 0) return history;
      const previous = history.past.at(-1) ?? history.present;
      return {
        past: history.past.slice(0, -1),
        present: previous,
        future: [history.present, ...history.future],
        lastEdit: undefined,
      };
    }
    case 'REDO': {
      if (history.future.length === 0) return history;
      const [next, ...remainingFuture] = history.future;
      return {
        past: [...history.past, history.present],
        present: next,
        future: remainingFuture,
        lastEdit: undefined,
      };
    }
    case 'RESET': {
      return {
        past: [],
        present: {
          ...action.payload,
          revision: history.present.revision + 1,
        },
        future: [],
      };
    }
    default: {
      const rawNext = layoutReducer(history.present, action);
      if (rawNext === history.present) return history;
      const nextPresent: LayoutStateWithRevision = {
        ...rawNext,
        revision: history.present.revision + 1,
      };
      if (
        action.type === 'UPDATE_COMPONENT' &&
        action.payload.recordHistory === false
      ) {
        return {
          ...history,
          present: nextPresent,
        };
      }

      const lastEdit =
        action.type === 'UPDATE_COMPONENT' && action.payload.at !== undefined
          ? {
              key: [
                action.payload.targetComponentId,
                action.payload.pathname,
                action.payload.bp ?? '',
              ].join('|'),
              at: action.payload.at,
            }
          : undefined;

      // Another edit of the same field right after the last one: keep the undo step it made
      if (
        lastEdit &&
        history.lastEdit?.key === lastEdit.key &&
        lastEdit.at - history.lastEdit.at < MERGE_EDITS_WITHIN_MS &&
        history.future.length === 0
      ) {
        return {
          ...history,
          present: nextPresent,
          lastEdit,
        };
      }

      return {
        past: [
          ...history.past.slice(-(MAX_HISTORY_STEPS - 1)),
          history.present,
        ],
        present: nextPresent,
        future: [],
        lastEdit,
      };
    }
  }
};

const useLayoutReducer = (initialState: LayoutState) => {
  const [history, dispatch] = useReducer(historyLayoutReducer, {
    past: [],
    present: {
      ...initialState,
      revision: 0,
    },
    future: [],
  });

  return {
    state: history.present,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    dispatch,
  };
};
export default useLayoutReducer;
