import { DeviceBreakpoint } from '@/types/canvas';
import {
  FlattenComponent,
  FlattenCompositeComponent,
} from '@/utils/flattenLayout';

export type CoveredEntry = {
  id: string;
  slot: number;
  colSpan: number;
  rowSpan: number;
};

const DEFAULT_SPAN = { desktop: 1, tablet: 1, mobile: 1 };

export const getSpan = (
  cfg: FlattenComponent['config'],
  key: 'colSpan' | 'rowSpan',
  bp: DeviceBreakpoint,
): number => {
  const raw = cfg[key];
  if (typeof raw === 'number' && raw > 0) return raw;
  if (raw && typeof raw === 'object') {
    const bpVal = raw[bp];
    if (typeof bpVal === 'number' && bpVal > 0) return bpVal;
  }
  return 1;
};

export const getCellsForItem = (
  startSlot: number,
  colSpan: number,
  rowSpan: number,
  cols: number, // Number of columns in the grid
): number[] => {
  if (!Number.isFinite(startSlot) || startSlot < 1 || cols < 1) return [];
  const startIndex = startSlot - 1;
  const startRow = Math.floor(startIndex / cols);
  const startCol = startIndex % cols;
  const clampedColSpan = Math.min(colSpan, cols);
  const cells: number[] = [];

  for (let r = startRow; r < startRow + rowSpan; r++) {
    for (let c = startCol; c < startCol + clampedColSpan; c++) {
      cells.push(r * cols + c + 1); // +1 to make it 1-indexed
    }
  }
  return cells;
};

export const clampSlotToCols = (
  targetSlot: number,
  colSpan: number,
  cols: number, // Number of columns in the grid
): number => {
  const safeSlot = Math.max(1, targetSlot);
  const startIdx = safeSlot - 1;
  const row = Math.floor(startIdx / cols);
  const col = startIdx % cols;
  const maxColSpan = Math.max(0, cols - Math.min(colSpan, cols));
  return row * cols + Math.min(col, maxColSpan) + 1; // +1 to make it 1-indexed
};

export const getCoveredEntries = (
  bpSlots: Record<number, string>,
  targetCells: Set<number>,
  cols: number, // Number of columns in the grid
  components: Record<string, FlattenComponent>,
  bp: DeviceBreakpoint,
  ignoreId?: string,
): CoveredEntry[] => {
  const covered: CoveredEntry[] = [];

  for (const [slotKey, cid] of Object.entries(bpSlots)) {
    if (cid === ignoreId) continue;
    const startSlot = Number(slotKey);
    if (Number.isNaN(startSlot) || startSlot < 1) continue;

    const child = components[cid];
    const colSpan = Math.min(child.config.colSpan?.[bp] || 1, cols);
    const rowSpan = child.config.rowSpan?.[bp] || 1;
    const cells = getCellsForItem(startSlot, colSpan, rowSpan, cols);

    if (cells.some((cell) => targetCells.has(cell))) {
      covered.push({
        id: cid,
        slot: startSlot,
        colSpan,
        rowSpan,
      });
    }
  }

  return covered.sort((a, b) => a.slot - b.slot);
};

// Find all occupied slots
export const buildOccupiedSet = (
  bpSlots: Record<number, string>,
  cols: number,
  components: Record<string, FlattenComponent>,
  bp: DeviceBreakpoint,
  isGrid: boolean,
  excludedIds: Set<string>,
): Set<number> => {
  const occupied = new Set<number>();

  for (const [slotKey, cid] of Object.entries(bpSlots)) {
    if (excludedIds.has(cid)) continue;
    const startSlot = Number(slotKey);
    if (Number.isNaN(startSlot) || startSlot < 1) continue;

    if (!isGrid) {
      occupied.add(startSlot);
      continue;
    }

    const child = components[cid];
    const colSpan = Math.min(getSpan(child?.config, 'colSpan', bp), cols);
    const rowSpan = getSpan(child?.config, 'rowSpan', bp);
    for (const cell of getCellsForItem(startSlot, colSpan, rowSpan, cols)) {
      occupied.add(cell);
    }
  }

  return occupied;
};

// Check if the cells wanting to fill are occupied
export const canPlaceAt = (
  startSlot: number,
  colSpan: number,
  rowSpan: number,
  cols: number,
  occupied: Set<number>,
  isGrid: boolean,
): boolean => {
  if (startSlot < 1) return false;
  if (!isGrid) return !occupied.has(startSlot);

  const clampedColSpan = Math.min(colSpan, cols);
  if (((startSlot - 1) % cols) + clampedColSpan > cols) return false;

  const cells = getCellsForItem(startSlot, clampedColSpan, rowSpan, cols);
  return cells.every((cell) => !occupied.has(cell));
};

// Find the next 'capable' slot that can fit the item
export const findFreeSlot = (
  occupied: Set<number>,
  colSpan: number,
  rowSpan: number,
  cols: number,
  isGrid: boolean,
  preferredSlot?: number,
): number => {
  if (
    preferredSlot !== undefined &&
    canPlaceAt(preferredSlot, colSpan, rowSpan, cols, occupied, isGrid)
  ) {
    return preferredSlot;
  }

  let candidate = 1;
  while (!canPlaceAt(candidate, colSpan, rowSpan, cols, occupied, isGrid)) {
    candidate++;
  }
  return candidate;
};

// Expand the grid with rows as needed
export const ensureGridRows = (
  parent: FlattenCompositeComponent,
  bpSlots: Record<number, string>,
  components: Record<string, FlattenComponent>,
  bp: DeviceBreakpoint,
): FlattenCompositeComponent['config'] => {
  if (parent.componentType !== 'GRID' || !parent.config.rows) {
    return parent.config;
  }
  const currentRows = parent.config.rows[bp];
  const cols = parent.config.cols?.[bp] ?? 1;
  if (currentRows === undefined || cols < 1) return parent.config;

  let maxNeededRow = currentRows;
  for (const [slotKey, cid] of Object.entries(bpSlots)) {
    const startSlot = Number(slotKey);
    if (Number.isNaN(startSlot) || startSlot < 1) continue;
    const rowSpan = getSpan(components[cid]?.config, 'rowSpan', bp);
    const needed = Math.floor((startSlot - 1) / cols) + rowSpan;
    if (needed > maxNeededRow) maxNeededRow = needed;
  }

  if (maxNeededRow === currentRows) return parent.config;
  return {
    ...parent.config,
    rows: { ...parent.config.rows, [bp]: maxNeededRow },
  };
};

export const isReferencedInOtherBreakpoint = (
  slots: FlattenCompositeComponent['slots'],
  componentId: string,
  excludeBp: DeviceBreakpoint,
): boolean => {
  if (!slots) return false;
  for (const bp of ['desktop', 'tablet', 'mobile'] as const) {
    if (bp === excludeBp) continue;
    if (slots[bp] && Object.values(slots[bp]).includes(componentId)) {
      return true;
    }
  }
  return false;
};

export const normalizeMovedConfig = (
  component: FlattenComponent,
  intoBento: boolean,
): FlattenComponent => {
  if (intoBento) {
    const rawColSpan = component.config.colSpan;
    const rawRowSpan = component.config.rowSpan;
    const nextHeight =
      'h' in component.config
        ? { h: component.config.h === 'auto' ? 'full' : component.config.h }
        : {};

    return {
      ...component,
      config: {
        ...component.config,
        ...nextHeight,
        w: component.config.w === 'auto' ? 'full' : component.config.w,
        colSpan: {
          ...DEFAULT_SPAN,
          ...(rawColSpan && typeof rawColSpan === 'object' ? rawColSpan : {}),
        },
        rowSpan: {
          ...DEFAULT_SPAN,
          ...(rawRowSpan && typeof rawRowSpan === 'object' ? rawRowSpan : {}),
        },
      },
    } as FlattenComponent;
  }

  const restConfig = { ...component.config };
  Reflect.deleteProperty(restConfig, 'colSpan');
  Reflect.deleteProperty(restConfig, 'rowSpan');
  return { ...component, config: restConfig } as FlattenComponent;
};
