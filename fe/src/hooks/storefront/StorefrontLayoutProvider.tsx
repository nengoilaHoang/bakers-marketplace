// hooks/storefront/StorefrontLayoutProvider.tsx
import { saveLayoutComponentsBatch } from '@/services/storefront';
import { DeviceBreakpoint } from '@/types/canvas';
import { FlattenComponent, NewFlattenComponent } from '@/utils/flattenLayout';
import { buildPageLayoutMutationWithUrls } from '@/utils/pageLayoutMutation';
import { useTranslations } from 'next-intl';
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { toastStore } from '../toastStore';
import StorefrontLayoutContext, {
  StorefrontLayoutContextValue,
} from './StorefrontLayoutContext';
import useLayoutReducer, { LayoutState } from './useLayoutReducer';
import { useOptionalStorefrontCanvasContext } from './useStorefrontCanvasContext';

const StorefrontLayoutProvider = ({
  children,
  initialState,
  onSaved,
}: {
  children:
    | React.ReactNode
    | React.ReactNode[]
    | ((props: { root: FlattenComponent }) => React.ReactNode);
  initialState: LayoutState;
  onSaved?: () => Promise<void> | void;
}) => {
  const t = useTranslations('storefront.layout');
  const baselineStateRef = useRef<LayoutState>(initialState);
  const { state, canUndo, canRedo, dispatch } = useLayoutReducer(initialState);
  const canvasCtx = useOptionalStorefrontCanvasContext();
  const [isSaving, setIsSaving] = useState(false);

  // Sync reducer state and baseline when initialState is replaced (e.g. after save/revalidation or page switch)
  useEffect(() => {
    if (baselineStateRef.current === initialState) return;
    baselineStateRef.current = initialState;
    dispatch({ type: 'RESET', payload: initialState });
  }, [initialState, dispatch]);

  // Clear selection if an undo/redo removes the currently selected component
  useEffect(() => {
    if (
      canvasCtx?.selectedComponentId &&
      !state.components[canvasCtx.selectedComponentId]
    ) {
      canvasCtx.selectComponent(null);
    }
  }, [canvasCtx, state.components]);

  const undo = useCallback(() => {
    dispatch({ type: 'UNDO' });
  }, [dispatch]);

  const redo = useCallback(() => {
    dispatch({ type: 'REDO' });
  }, [dispatch]);

  const hasUnsavedChanges = useMemo(
    () =>
      state.newComponents.size > 0 ||
      state.dirtyComponents.size > 0 ||
      state.removedComponents.size > 0,
    [state.newComponents, state.dirtyComponents, state.removedComponents],
  );

  const saveLayout = useCallback(async () => {
    if (isSaving || !hasUnsavedChanges) return;
    setIsSaving(true);
    try {
      const payload = await buildPageLayoutMutationWithUrls(
        state,
        baselineStateRef.current,
      );
      await saveLayoutComponentsBatch(payload);
      await onSaved?.();
    } finally {
      setIsSaving(false);
    }
  }, [hasUnsavedChanges, isSaving, onSaved, state]);

  // saveLayout changes on every edit: hand the canvas a stable function that calls the latest
  const saveLayoutRef = useRef(saveLayout);
  useEffect(() => {
    saveLayoutRef.current = saveLayout;
  }, [saveLayout]);
  const saveLatestLayout = useCallback(() => saveLayoutRef.current(), []);

  const registerLayoutHistory = canvasCtx?.registerLayoutHistory;
  useEffect(() => {
    registerLayoutHistory?.({
      canUndo,
      canRedo,
      undo,
      redo,
      hasUnsavedChanges,
      saveLayout: saveLatestLayout,
    });
    return () => registerLayoutHistory?.(null);
  }, [
    registerLayoutHistory,
    canUndo,
    canRedo,
    undo,
    redo,
    hasUnsavedChanges,
    saveLatestLayout,
  ]);

  const addNewComponent = useCallback(
    (
      targetParentId: string,
      newComponent: NewFlattenComponent,
      breakpoint: DeviceBreakpoint,
      slot: number,
      autoPlace?: boolean,
    ) => {
      const parent = state.components[targetParentId];
      const isOccupiedComposite =
        !autoPlace &&
        parent?.componentCategory === 'COMPOSITE' &&
        Boolean(parent.slots?.[breakpoint]?.[slot]);
      const isOccupiedRepeater =
        parent?.componentCategory === 'REPEATER' &&
        Boolean(parent.itemTemplate && state.components[parent.itemTemplate]);
      if (isOccupiedComposite || isOccupiedRepeater) {
        toastStore.addToast({
          type: 'warning',
          message: t('slotOccupied'),
        });
        return;
      }

      dispatch({
        type: 'NEW_COMPONENT',
        payload: { targetParentId, newComponent, breakpoint, slot, autoPlace },
      });
    },
    [dispatch, state.components, t],
  );

  const updateComponent = useCallback(
    (
      targetComponentId: string,
      pathname: string,
      value: unknown,
      bp?: string,
      recordHistory?: boolean,
    ) => {
      dispatch({
        type: 'UPDATE_COMPONENT',
        payload: {
          targetComponentId,
          pathname,
          value,
          bp,
          recordHistory,
          at: Date.now(),
        },
      });
    },
    [dispatch],
  );

  const moveComponent = useCallback(
    (
      breakpoint: DeviceBreakpoint,
      sourceParentId: string,
      sourceSlot: number,
      targetParentId: string,
      targetSlot: number,
    ) => {
      dispatch({
        type: 'MOVE_COMPONENT',
        payload: {
          breakpoint,
          sourceParentId,
          sourceSlot,
          targetParentId,
          targetSlot,
        },
      });
    },
    [dispatch],
  );

  const removeComponent = useCallback(
    (parentId: string, targetComponentId: string) => {
      dispatch({
        type: 'REMOVE_COMPONENT',
        payload: { parentId, targetComponentId },
      });
    },
    [dispatch],
  );

  const removeComponentInBreakpoint = useCallback(
    (parentId: string, breakpoint: DeviceBreakpoint, slot: number) => {
      dispatch({
        type: 'REMOVE_BREAKPOINT_COMPONENT',
        payload: { parentId, breakpoint, slot },
      });
    },
    [dispatch],
  );

  const switchGridLayout = useCallback(
    (
      targetComponentId: string,
      layout: 'UNIFORM' | 'BENTO',
      bp: DeviceBreakpoint,
      childSpans?: Record<string, { colSpan: number; rowSpan: number }>,
    ) => {
      dispatch({
        type: 'SWITCH_GRID_LAYOUT',
        payload: { targetComponentId, layout, bp, childSpans },
      });
    },
    [dispatch],
  );

  const value: StorefrontLayoutContextValue = useMemo(
    () => ({
      state,
      hasUnsavedChanges,
      saveLayout,
      addNewComponent,
      updateComponent,
      moveComponent,
      removeComponent,
      removeComponentInBreakpoint,
      switchGridLayout,
      canUndo,
      canRedo,
      undo,
      redo,
    }),
    [
      state,
      hasUnsavedChanges,
      saveLayout,
      addNewComponent,
      updateComponent,
      moveComponent,
      removeComponent,
      removeComponentInBreakpoint,
      switchGridLayout,
      canUndo,
      canRedo,
      undo,
      redo,
    ],
  );

  if (!state?.components) {
    return null;
  }

  const root = state.components[state.rootId];

  return (
    <StorefrontLayoutContext.Provider value={value}>
      {typeof children === 'function' ? children({ root }) : children}
    </StorefrontLayoutContext.Provider>
  );
};

export default StorefrontLayoutProvider;
