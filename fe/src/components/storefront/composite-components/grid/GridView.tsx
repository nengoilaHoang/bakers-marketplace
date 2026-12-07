import {
  FlattenComponent,
  FlattenCompositeComponent,
} from '@/utils/flattenLayout';
import { cn } from '@/lib/cn';
import { useMemo } from 'react';
import DropZone from '../../DropZone';
import NodeRenderer, { NodeRendererMode } from '../../NodeRenderer';
import CanvasNodeWrapper from '../../canvas/CanvasNodeWrapper';
import {
  getGridContainerClassName,
  GridModeProps,
  useGridBase,
  useGridItemLayout,
} from './grid.utils';

type GridViewChildProps = {
  parentComponent: FlattenCompositeComponent;
  childComponent?: FlattenComponent;
  slot: number;
  childId: string;
  mode: NodeRendererMode;
};

const GridViewChild = ({
  parentComponent,
  childComponent,
  slot,
  childId,
  mode,
}: GridViewChildProps) => {
  const { itemStyle, containerClassName } = useGridItemLayout(
    parentComponent,
    childComponent,
    slot,
    childId,
  );

  if (mode === NodeRendererMode.Active) {
    if (!childComponent) return null;

    return (
      // A grid cell (as in the editor's DropZone) so the child's align self classes apply.
      <div
        style={itemStyle}
        className={cn(containerClassName, 'grid h-full w-full')}
      >
        <NodeRenderer
          component={childComponent}
          sourceParentId={parentComponent.id}
          sourceSlot={slot}
          mode={mode}
        />
      </div>
    );
  }

  return (
    <DropZone
      sourceParentId={parentComponent.id}
      sourceSlot={slot}
      disabled
      style={itemStyle}
      className={containerClassName}
    >
      {childComponent && (
        <NodeRenderer
          component={childComponent}
          sourceParentId={parentComponent.id}
          sourceSlot={slot}
          mode={mode}
        />
      )}
    </DropZone>
  );
};

const GridView = ({
  component,
  sourceParentId,
  sourceSlot,
  mode,
}: GridModeProps) => {
  const { components, currentBp, isRoot, activeStyle } = useGridBase(component);

  const slotEntries = useMemo(
    () =>
      Object.entries(component.slots?.[currentBp] ?? {})
        .map(([slotKey, childId]) => ({ slot: Number(slotKey), childId }))
        .filter(
          ({ slot, childId }) =>
            !Number.isNaN(slot) && Boolean(components[childId]),
        )
        .sort((a, b) => a.slot - b.slot),
    [component.slots, components, currentBp],
  );

  return (
    <CanvasNodeWrapper
      mode={mode}
      component={component}
      sourceParentId={sourceParentId}
      sourceSlot={sourceSlot}
      style={activeStyle}
      className={getGridContainerClassName(isRoot)}
    >
      {slotEntries.map(({ slot, childId }) => {
        const childComponent = components[childId];
        if (!childComponent) return null;

        return (
          <GridViewChild
            key={`${component.id}-item-${slot}-${childId}`}
            parentComponent={component}
            childComponent={childComponent}
            slot={slot}
            childId={childId}
            mode={mode}
          />
        );
      })}
    </CanvasNodeWrapper>
  );
};

export default GridView;
