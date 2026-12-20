import { useRouter } from 'next/router';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

// Trạng thái ngăn kéo điều hướng của khu quản lý trên màn hình hẹp (dưới lg):
// nút menu ở DashboardHeader mở, DashboardSidebar hiện thành ngăn kéo trượt từ trái.
type DashboardNavState = {
  open: boolean;
  setOpen: (open: boolean) => void;
  // id của ngăn kéo, gắn vào aria-controls của nút menu (đóng ngăn kéo thì focus trả về nút này).
  drawerId: string;
};

const DashboardNavContext = createContext<DashboardNavState | null>(null);

// null khi component nằm ngoài DashboardLayout (ví dụ trang /mockup): khi đó không có ngăn kéo.
export function useDashboardNav() {
  return useContext(DashboardNavContext);
}

export function DashboardNavProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [open, setOpenState] = useState(false);
  const drawerId = useId();
  const router = useRouter();

  const setOpen = useCallback((next: boolean) => setOpenState(next), []);

  // Chuyển trang hoặc màn hình rộng ra tới lg (cột trái hiện lại) thì đóng ngăn kéo.
  useEffect(() => {
    const close = () => setOpenState(false);
    router.events.on('routeChangeStart', close);
    const wide = window.matchMedia('(min-width: 64rem)');
    const onWide = (event: MediaQueryListEvent) => {
      if (event.matches) close();
    };
    wide.addEventListener('change', onWide);
    return () => {
      router.events.off('routeChangeStart', close);
      wide.removeEventListener('change', onWide);
    };
  }, [router.events]);

  const value = useMemo(() => ({ open, setOpen, drawerId }), [open, setOpen, drawerId]);

  return <DashboardNavContext.Provider value={value}>{children}</DashboardNavContext.Provider>;
}
