import { DeviceBreakpoint } from '@/types/canvas';
import {
    FlattenComponent,
    FlattenCompositeComponent,
} from '@/utils/flattenLayout';

const getUnplacedComponents = (
  components: FlattenComponent[],
  currentBp: DeviceBreakpoint,
) => {
  const unplacedIds = new Set<string>();

  const extract = (component: FlattenComponent) => {
    if (component.componentCategory !== 'COMPOSITE') return;
    const composite = component as FlattenCompositeComponent;

    const activeSlotMap = composite.slots?.[currentBp] ?? {};
    const placedChildIds = new Set(Object.values(activeSlotMap));

    // Find children present in the composite tree but missing in the breakpoint's slots
    const allChildIds = composite.children ?? [];
    allChildIds
      .filter((id) => !placedChildIds.has(id))
      .filter(Boolean)
      .forEach((id) => unplacedIds.add(id));
  };

  components.forEach(extract);
  return unplacedIds;
};

export default getUnplacedComponents;
