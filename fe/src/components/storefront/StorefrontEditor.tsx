// components/storefront/StorefrontEditor.tsx
import { aiChatStore } from '@/hooks/storefront/aiChatStore';
import StorefrontLayoutProvider from '@/hooks/storefront/StorefrontLayoutProvider';
import { LayoutState } from '@/hooks/storefront/useLayoutReducer';
import useStorefrontCanvasContext from '@/hooks/storefront/useStorefrontCanvasContext';
import useStorefrontLayoutContext from '@/hooks/storefront/useStorefrontLayoutContext';
import { StorefrontRelease } from '@/types/storefront';
import { buildThemeStyle } from '@/utils/buildThemeStyle';
import { NewFlattenComponent } from '@/utils/flattenLayout';
import { PointerActivationConstraints } from '@dnd-kit/dom';
import { DragDropProvider, DragOverlay, PointerSensor } from '@dnd-kit/react';
import { useTranslations } from 'next-intl';
import { useMemo, useState, useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import Icon from '../ui/Icon';
import AiChatSidebar from './AiChatSidebar';
import CanvasStage from './canvas/CanvasStage';
import ComponentInspectorContainer from './ComponentInspectorContainer';
import {
  getComponentBlueprint,
  getComponentPreviews,
} from './ComponentLibrary';
import ComponentLibraryContainer from './ComponentLibraryContainer';
import NodeRenderer, { NodeRendererMode } from './NodeRenderer';
import SaveButton from './SaveButton';
import ThemeFonts from './ThemeFonts';

type StorefrontEditorProps = {
  layoutState: LayoutState | null;
  themeSettings: StorefrontRelease['themeSettings'];
  onSaved?: () => Promise<void> | void;
};

// components/storefront/StorefrontEditor.tsx
const DndContainer = ({ children }: { children: React.ReactNode }) => {
  const tLibrary = useTranslations('storefront.library');
  const { moveComponent, addNewComponent: addComponent } =
    useStorefrontLayoutContext();
  const { breakpoint, setIsDragging, selectComponent, selectedComponentId } =
    useStorefrontCanvasContext();
  const [isDraggingPreview, setIsDraggingPreview] = useState(false);

  return (
    <DragDropProvider
      // This fixes the flickering caused by brief miscalculation of measurements of the preview component instead of the pill
      // by setting the state way before the dragging starts
      onBeforeDragStart={({ operation }) => {
        const { source } = operation;
        const isPreview =
          source?.data?.isPreview === true ||
          (source?.element as HTMLElement | undefined)?.dataset.preview ===
            'true';

        // Commit before @dnd-kit initializes Feedback/GrabOffsetModifier
        // This is to make sure that the DragOverlay is rendered before the dragging starts
        flushSync(() => {
          setIsDraggingPreview(isPreview);
        });
      }}
      onDragStart={({ operation }) => {
        setIsDragging(true);
        const { source } = operation;
        if (operation.canceled || !source) return;

        const isPreview =
          source.data?.isPreview === true ||
          (source.element as HTMLElement | undefined)?.dataset.preview ===
            'true';

        if (isPreview) {
          setIsDraggingPreview(true);
          if (selectedComponentId !== null) {
            selectComponent(null);
          }
          return;
        }

        setIsDraggingPreview(false);
        const { componentId, sourceParentId, sourceSlot } = source.data as {
          componentId: string;
          sourceParentId?: string;
          sourceSlot?: number;
        };
        console.log(componentId, sourceParentId, sourceSlot);

        if (selectedComponentId !== componentId) {
          selectComponent(componentId);
        }
      }}
      onDragEnd={({ operation }) => {
        setIsDragging(false);
        setIsDraggingPreview(false);

        const { source, target } = operation;
        if (operation.canceled || !source || !target) return;

        const { parentId: targetParentId, slot: targetSlot } = target.data as {
          parentId: string;
          slot: number;
        };

        const isPreview =
          source.data?.isPreview === true ||
          (source.element as HTMLElement | undefined)?.dataset.preview ===
            'true';

        if (isPreview) {
          const { componentId: blueprintId } = source.data as {
            componentId: string;
          };
          // Sample text of the new component: in the vendor's current language
          const blueprint = getComponentBlueprint(blueprintId, tLibrary);
          if (!blueprint) return;

          addComponent(
            targetParentId,
            blueprint as NewFlattenComponent,
            breakpoint === 'fluid' ? 'desktop' : breakpoint,
            targetSlot,
          );
          return;
        }

        const { sourceParentId, sourceSlot } = source.data as {
          componentId: string;
          sourceParentId?: string;
          sourceSlot?: number;
        };
        if (sourceParentId && sourceSlot) {
          moveComponent(
            breakpoint === 'fluid' ? 'desktop' : breakpoint,
            sourceParentId,
            sourceSlot,
            targetParentId,
            targetSlot,
          );
        }
      }}
      sensors={(defaults) => [
        ...defaults.filter((sensor) => sensor !== PointerSensor),
        PointerSensor.configure({
          activationConstraints: [
            new PointerActivationConstraints.Distance({ value: 8 }),
          ],
        }),
      ]}
    >
      {children}
      {/* This is just a hacky way to allow an overlay to appear when dragging a new component from the library.
					This also causes a temporary delay allowing the default view to be dragged for a brief moment, and then
					to be replaced by the below decoration.	But this can be fixed by the above onBeforeDragStart
			 */}
      {isDraggingPreview && (
        <DragOverlay dropAnimation={null}>
          {(source) => {
            if (!source) return null;
            const preview = getComponentPreviews(tLibrary).find(
              (c) => c.id === source.data?.componentId,
            );
            if (!preview) return null;

            return (
              <div className='pointer-events-none inline-flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2 text-xs font-medium text-ink shadow-lg'>
                <Icon
                  name='file'
                  width={16}
                  height={16}
                  className='shrink-0 text-ink-muted'
                />
                <span>{preview.name}</span>
              </div>
            );
          }}
        </DragOverlay>
      )}
    </DragDropProvider>
  );
};

const StorefrontEditorContent = ({
  root,
  themeStyle,
}: {
  root: React.ComponentProps<typeof NodeRenderer>['component'];
  themeStyle: React.CSSProperties;
}) => {
  const { hasUnsavedChanges, saveLayout } = useStorefrontLayoutContext();
  const isAiChatOpen = useSyncExternalStore(
    aiChatStore.subscribe,
    aiChatStore.getSnapshot,
    () => false,
  );

  return (
    <DndContainer>
      {typeof document !== 'undefined' && (
        <div
          data-theme='dashboard'
          className='fixed bottom-5 right-6 z-50 rounded-full border border-line bg-surface/95 px-3 py-1.5 shadow-md backdrop-blur'
        >
          <SaveButton onSave={saveLayout} disabled={!hasUnsavedChanges} />
        </div>
      )}
      <ComponentLibraryContainer />
      <CanvasStage>
        <div
          style={themeStyle}
          data-storefront-theme
          className='min-h-screen w-full bg-(--color-background,var(--color-page)) text-(--color-text-primary,var(--color-ink))'
        >
          <NodeRenderer component={root} mode={NodeRendererMode.Editor} />
        </div>
      </CanvasStage>
      <ComponentInspectorContainer />
      <AiChatSidebar
        open={isAiChatOpen}
        onClose={() => aiChatStore.setOpen(false)}
      />
    </DndContainer>
  );
};

const StorefrontEditor = ({
  layoutState,
  themeSettings,
  onSaved,
}: StorefrontEditorProps) => {
  const themeStyle = useMemo(
    () => buildThemeStyle(themeSettings),
    [themeSettings],
  );

  if (!layoutState) return null;

  return (
    <StorefrontLayoutProvider initialState={layoutState} onSaved={onSaved}>
      {({ root }) => (
        <>
          <ThemeFonts themeSettings={themeSettings} />
          <StorefrontEditorContent root={root} themeStyle={themeStyle} />
        </>
      )}
    </StorefrontLayoutProvider>
  );
};

export default StorefrontEditor;
