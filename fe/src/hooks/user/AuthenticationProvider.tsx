import request, { ApiError } from '@/lib/api';
import { AUTH_ROUTES, isPublicRoute } from '@/proxy';
import { getSession } from '@/services/users';
import { User } from '@/types/user';
import { clearSavedShippingAddresses } from '@/utils/shippingAddressStorage';
import { useRouter } from 'next/router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import AuthenticationContext from './AuthenticationContext';

const AuthenticationProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const router = useRouter();
  const [account, setAccount] = useState<User | null>(null);
  const [isAuthenticating, setIsAuthenticating] = useState(true);

  const fetchSession = useCallback(async () => {
    try {
      const userData = await getSession();
      setAccount(userData);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setAccount(null);
        return null;
      }
    }
  }, []);

  useEffect(() => {
    let isActive = true;

    const initAuth = async () => {
      try {
        setIsAuthenticating(true);
        await fetchSession();
      } finally {
        if (isActive) {
          setIsAuthenticating(false);
        }
      }
    };

    void initAuth();

    return () => {
      isActive = false;
    };
  }, [fetchSession]);

  useEffect(() => {
    let refreshing = false;
    const refreshOnReturn = () => {
      if (document.visibilityState !== 'visible' || refreshing) return;
      refreshing = true;
      void fetchSession().finally(() => {
        refreshing = false;
      });
    };
    // Email confirmation commonly happens in a different tab.
    window.addEventListener('focus', refreshOnReturn);
    document.addEventListener('visibilitychange', refreshOnReturn);
    return () => {
      window.removeEventListener('focus', refreshOnReturn);
      document.removeEventListener('visibilitychange', refreshOnReturn);
    };
  }, [fetchSession]);

  useEffect(() => {
    if (!router.isReady || isAuthenticating || account) return;

    const pathname = router.asPath.split('?')[0];
    if (
      [...AUTH_ROUTES.values()].some((route) => pathname.startsWith(route)) ||
      isPublicRoute(pathname)
    )
      return;

    void router.replace({
      pathname: '/authen/login',
      query: {
        ...router.query,
        // router tự mã hoá query; mã hoá thêm lần nữa thì trang đăng nhập đọc ra "%2F…" và bỏ mất trang cần quay lại
        next: router.asPath,
      },
    });
  }, [account, isAuthenticating, router]);

  const logout = useCallback(async () => {
    try {
      await request('/authen/logout', { method: 'POST' });
    } catch (err) {
      console.error('Logout request failed:', err);
    } finally {
      clearSavedShippingAddresses();
      setAccount(null);
      void router.replace({
        pathname: '/authen/login',
      });
    }
  }, [router]);

  const value = useMemo(
    () => ({
      account,
      setAccount,
      isAuthenticating,
      isAuthenticated: Boolean(account),
      logout,
    }),
    [isAuthenticating, logout, account],
  );

  return (
    <AuthenticationContext.Provider value={value}>
      {children}
    </AuthenticationContext.Provider>
  );
};

export default AuthenticationProvider;
