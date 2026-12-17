import { FlattenComponent } from '@/utils/flattenLayout';
import HeroBannerComponent from './commerce-components/HeroBannerComponent';
import ProductCardComponent from './commerce-components/ProductCardComponent';
import ProductDetailsComponent from './commerce-components/ProductDetailsComponent';
import GridComponent from './composite-components/grid/GridComponent';
import ButtonComponent from './leaf-components/button/ButtonComponent';
import RichTextComponent from './leaf-components/rich-text/RichTextComponent';
import CollectionGridComponent from './repeater-components/CollectionGridComponent';

export const NodeRendererMode = {
  Preview: 'PREVIEW',
  Editor: 'EDIT',
  Active: 'ACTIVE',
} as const;
export type NodeRendererMode =
  (typeof NodeRendererMode)[keyof typeof NodeRendererMode];

type ComponentRendererProps = {
  component: FlattenComponent;
  sourceParentId?: string;
  sourceSlot?: number;
  mode: NodeRendererMode;
};

const NodeRenderer = ({
  component,
  sourceParentId,
  sourceSlot,
  mode,
}: ComponentRendererProps) => {
  const resolvedSourceParentId = sourceParentId ?? '';
  const resolvedSourceSlot = sourceSlot ?? 0;

  if (
    component.componentCategory === 'COMPOSITE' &&
    component.componentType === 'GRID'
  ) {
    return (
      <GridComponent
        component={component}
        sourceParentId={resolvedSourceParentId}
        sourceSlot={resolvedSourceSlot}
        mode={mode}
      />
    );
  }

  if (
    component.componentCategory === 'COMMERCE' &&
    component.componentType === 'HERO_BANNER'
  ) {
    return (
      <HeroBannerComponent
        component={component}
        sourceParentId={resolvedSourceParentId}
        sourceSlot={resolvedSourceSlot}
        mode={mode}
      />
    );
  }

  if (
    component.componentCategory === 'COMMERCE' &&
    component.componentType === 'PRODUCT_CARD'
  ) {
    return (
      <ProductCardComponent
        component={component}
        sourceParentId={resolvedSourceParentId}
        sourceSlot={resolvedSourceSlot}
        mode={mode}
      />
    );
  }

  if (
    component.componentCategory === 'COMMERCE' &&
    component.componentType === 'PRODUCT_DETAILS'
  ) {
    return (
      <ProductDetailsComponent
        component={component}
        sourceParentId={resolvedSourceParentId}
        sourceSlot={resolvedSourceSlot}
        mode={mode}
      />
    );
  }

  if (
    component.componentCategory === 'REPEATER' &&
    component.componentType === 'COLLECTION_GRID'
  ) {
    return (
      <CollectionGridComponent
        component={component}
        sourceParentId={resolvedSourceParentId}
        sourceSlot={resolvedSourceSlot}
        mode={mode}
      />
    );
  }

  if (
    component.componentCategory === 'LEAF' &&
    component.componentType === 'RICH_TEXT'
  ) {
    return (
      <RichTextComponent
        component={component}
        sourceParentId={resolvedSourceParentId}
        sourceSlot={resolvedSourceSlot}
        mode={mode}
      />
    );
  }

  if (
    component.componentCategory === 'LEAF' &&
    component.componentType === 'BUTTON'
  ) {
    return (
      <ButtonComponent
        component={component}
        sourceParentId={resolvedSourceParentId}
        sourceSlot={resolvedSourceSlot}
        mode={mode}
      />
    );
  }

  return null;
};

export default NodeRenderer;
