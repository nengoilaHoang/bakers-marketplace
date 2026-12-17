// hooks/storefront/StorefrontCanvasContext.ts
import { DeviceBreakpointWithFluid } from '@/types/canvas';
import { createContext } from 'react';

export type LayoutHistoryControls = {
  canUndo: boolean;
  canRedo: boolean;
  undo: () => void;
  redo: () => void;
  hasUnsavedChanges: boolean;
  saveLayout: () => Promise<void>;
};

export type CanvasSidePanel = 'library' | 'inspector' | 'aiChat';

export type StorefrontCanvasContextValue = {
  zoom: number;
  setZoom: (zoom: number) => void;
  breakpoint: DeviceBreakpointWithFluid;
  setBreakpoint: (breakpoint: DeviceBreakpointWithFluid) => void;
  isDragging: boolean;
  setIsDragging: (isDragging: boolean) => void;
  isResizing: boolean;
  setIsResizing: (isResizing: boolean) => void;
  currentPageId: string | null;
  setCurrentPageId: (pageId: string | null) => void;
  selectedComponentId: string | null;
  selectComponent: (id: string | null) => void;
  canUndo: boolean;
  canRedo: boolean;
  undo: () => void;
  redo: () => void;
  /** The open page has edits that are not saved yet */
  hasUnsavedChanges: boolean;
  saveLayout: () => Promise<void>;
  /** Side panels that are open over the canvas (the Fluid frame keeps clear of them) */
  openPanels: Record<CanvasSidePanel, boolean>;
  setPanelOpen: (panel: CanvasSidePanel, open: boolean) => void;
  registerLayoutHistory: (controls: LayoutHistoryControls | null) => void;
};

const StorefrontCanvasContext =
  createContext<StorefrontCanvasContextValue | null>(null);

export default StorefrontCanvasContext;
