// hooks/storefront/StorefrontLayoutContext.ts
import { DeviceBreakpoint } from '@/types/canvas';
import { NewFlattenComponent } from '@/utils/flattenLayout';
import { createContext } from 'react';
import { LayoutStateWithRevision } from './useLayoutReducer';

export interface StorefrontLayoutContextValue {
  state: LayoutStateWithRevision;
  hasUnsavedChanges: boolean;
  saveLayout: () => Promise<void>;
  addNewComponent: (
    targetParentId: string,
    newComponent: NewFlattenComponent,
    breakpoint: DeviceBreakpoint,
    slot: number,
    autoPlace?: boolean,
  ) => void;
  updateComponent: (
    targetComponentId: string,
    pathname: string,
    value: unknown,
    bp?: string,
    recordHistory?: boolean,
  ) => void;
  moveComponent: (
    breakpoint: DeviceBreakpoint,
    sourceParentId: string,
    sourceSlot: number,
    targetParentId: string,
    targetSlot: number,
  ) => void;
  removeComponent: (parentId: string, targetComponentId: string) => void;
  removeComponentInBreakpoint: (
    parentId: string,
    breakpoint: DeviceBreakpoint,
    slot: number,
  ) => void;
  switchGridLayout: (
    targetComponentId: string,
    layout: 'UNIFORM' | 'BENTO',
    bp: DeviceBreakpoint,
    childSpans?: Record<string, { colSpan: number; rowSpan: number }>,
  ) => void;
  canUndo: boolean;
  canRedo: boolean;
  undo: () => void;
  redo: () => void;
}

const StorefrontLayoutContext =
  createContext<StorefrontLayoutContextValue | null>(null);

export default StorefrontLayoutContext;
