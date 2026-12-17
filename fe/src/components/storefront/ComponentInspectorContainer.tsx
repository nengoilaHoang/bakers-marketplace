// components/storefront/StorefrontConfigSidebar.tsx
import useStorefrontCanvasContext from '@/hooks/storefront/useStorefrontCanvasContext';
import useStorefrontLayoutContext from '@/hooks/storefront/useStorefrontLayoutContext';
import { DeviceBreakpoint } from '@/types/canvas';
import { useCallback, useEffect, useState } from 'react';
import ComponentInspector from './ComponentInspector';

const ComponentInspectorContainer = () => {
  const { state, updateComponent: updateConfig } = useStorefrontLayoutContext();
  const { selectedComponentId, setPanelOpen } = useStorefrontCanvasContext();
  const [openConfig, setOpenConfig] = useState(true);

  const selectedComponent = selectedComponentId
    ? state.components[selectedComponentId]
    : null;

  const isPanelOpen = Boolean(selectedComponent) && openConfig;
  useEffect(() => {
    setPanelOpen('inspector', isPanelOpen);
    return () => setPanelOpen('inspector', false);
  }, [isPanelOpen, setPanelOpen]);

  const handleUpdate = useCallback(
    (pathname: string, value: unknown, bp?: DeviceBreakpoint) => {
      if (selectedComponentId === null) return;
      updateConfig(selectedComponentId, pathname, value, bp);
    },
    [selectedComponentId, updateConfig],
  );

  const handleToggleConfig = useCallback(
    () => setOpenConfig((prev) => !prev),
    [],
  );

  if (!selectedComponent) return null;

  return (
    <ComponentInspector
      key={selectedComponent.id}
      isOpen={openConfig}
      toggleConfig={handleToggleConfig}
      component={selectedComponent}
      onUpdate={handleUpdate}
    />
  );
};

export default ComponentInspectorContainer;
