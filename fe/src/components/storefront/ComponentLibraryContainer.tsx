// components/storefront/StorefrontConfigSidebar.tsx
import useStorefrontCanvasContext from '@/hooks/storefront/useStorefrontCanvasContext';
import { useCallback, useEffect, useState } from 'react';
import ComponentLibrary from './ComponentLibrary';

const ComponentLibraryContainer = () => {
  const [openConfig, setOpenConfig] = useState(false);

  const { setPanelOpen } = useStorefrontCanvasContext();

  useEffect(() => {
    setPanelOpen('library', openConfig);
    return () => setPanelOpen('library', false);
  }, [openConfig, setPanelOpen]);

  const handleToggleConfig = useCallback(
    () => setOpenConfig((prev) => !prev),
    [],
  );

  return (
    <ComponentLibrary isOpen={openConfig} toggleConfig={handleToggleConfig} />
  );
};

export default ComponentLibraryContainer;
