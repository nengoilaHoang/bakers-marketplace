// components/storefront/StorefrontConfigSidebar.tsx
import useStorefrontCanvasContext from '@/hooks/storefront/useStorefrontCanvasContext';
import { useCallback, useEffect, useState } from 'react';
import ComponentLibrary from './ComponentLibrary';

const ComponentLibraryContainer = () => {
  // Mở sẵn thư viện khối khi vào trình chỉnh trang; vendor tự thu gọn nếu cần chỗ
  const [openConfig, setOpenConfig] = useState(true);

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
