import { ApiError } from '@/lib/api';
import {
  activateStorefrontRelease,
  copyStorefrontRelease,
  deleteStorefrontRelease,
  getMyStorefront,
  getStorefrontReleasePages,
  updateReleaseThemeSettings,
  updateStorefrontReleaseName,
} from '@/services/storefront';
import { Storefront, StorefrontRelease } from '@/types/storefront';
import { ColorPalette, Typography } from '@/types/theme-settings';
import { useRouter } from 'next/router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import useAuth from '../user/useAuthContext';
import VendorStorefrontContext, {
  VendorStorefrontContextValue,
} from './VendorStorefrontContext';

const VendorStorefrontContextProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const router = useRouter();
  const { account, isAuthenticating } = useAuth();
  const [storefront, setStorefront] = useState<Storefront | null>(null);
  const [currentReleaseId, setCurrentReleaseId] = useState<string | null>(null);
  const [currentRelease, setCurrentRelease] =
    useState<StorefrontRelease | null>(null);

  const [isSavingThemeSettings, setIsSavingThemeSettings] = useState(false);

  const isVendor = account?.role === 'VENDOR';
  const accountId = account?.id ?? null;

  useEffect(() => {
    if (!storefront || !currentReleaseId) {
      queueMicrotask(() => setCurrentRelease(null));
      return;
    }

    const matchedRelease =
      storefront.releases.find((r) => r.id === currentReleaseId) ?? null;

    queueMicrotask(() =>
      setCurrentRelease((prev) => {
        // Preserve in-progress themeSettings edits if still on the same release
        if (prev && prev.id === matchedRelease?.id) {
          return {
            ...prev,
            ...matchedRelease,
          };
        }
        return matchedRelease;
      }),
    );
  }, [storefront, currentReleaseId]);

  // Check if the current authenticated user is in /vendors
  useEffect(() => {
    if (isAuthenticating || !router.isReady) return;
    if (router.pathname.startsWith('/vendors') && !isVendor) {
      void router.replace('/');
    }
  }, [isAuthenticating, isVendor, router]);

  // Update the mutated version every time currentRelease is recalculated

  // Fetch vendor's storefront on first load
  useEffect(() => {
    if (!accountId || !router.isReady) return;
    const controller = new AbortController();

    const fetchMyStorefront = async () => {
      try {
        const fetchedStorefront = await getMyStorefront(controller.signal);
        if (!fetchedStorefront) return;
        setStorefront(fetchedStorefront);
        // current release is set initially by the router. so we need to check if it exists in the fetched store.
        // if not, we set it to the first active release.
        setCurrentReleaseId((prev) =>
          prev && fetchedStorefront.releases.some((r) => r.id === prev)
            ? prev
            : (fetchedStorefront.releases.find((r) => r.isActive)?.id ??
              fetchedStorefront.releases[0]?.id ??
              null),
        );
      } catch (err: unknown) {
        const isAbortError =
          err instanceof DOMException && err.name === 'AbortError';
        if (isAbortError || controller.signal.aborted) {
          // Do nothing
        }
        if (err instanceof ApiError) {
          console.error(
            'Error loading storefront:',
            err.message,
            'Status code:',
            err.status,
          );
        } else if (err instanceof Error) {
          console.error('Error loading storefront:', err.message);
        }
        setStorefront(null);
      }
    };

    const requestTimer = window.setTimeout(() => {
      void fetchMyStorefront();
    }, 0);

    return () => {
      controller.abort('cleanup');
      window.clearTimeout(requestTimer);
    };
  }, [router.isReady, router.pathname, accountId, router, currentReleaseId]);

  // Load and cache release pages
  useEffect(() => {
    if (!storefront || !currentReleaseId) {
      return;
    }

    const release = storefront.releases.find((r) => r.id === currentReleaseId);
    if (!release) {
      queueMicrotask(() => {
        setCurrentReleaseId(null);
      });
      throw new Error('Something went wrong');
    }

    // CACHE HIT: pages already present in state, exit early to prevent refetching
    if (release.pages.length !== 0) {
      return;
    }

    // CACHE MISS: fetch once and store into storefront state
    const controller = new AbortController();
    getStorefrontReleasePages(currentReleaseId, controller.signal)
      .then((pages) => {
        setStorefront((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            releases: prev.releases.map((r) => {
              return r.id === currentReleaseId ? { ...r, pages } : r;
            }),
          };
        });
      })
      .catch((err) => {
        throw err;
      });

    return () => {
      controller.abort('cleanup');
    };
  }, [currentReleaseId, storefront]);

  const updateTypography = useCallback(
    <K extends keyof Typography>(key: K, value: Typography[K]) => {
      setCurrentRelease((prev) => {
        if (!prev) return prev;
        const themeSettings = prev.themeSettings;
        const typography = themeSettings.typography;

        if (typography[key] === value) return prev;
        return {
          ...prev,
          themeSettings: {
            ...themeSettings,
            typography: {
              ...typography,
              [key]: value,
            },
          },
        };
      });
    },
    [],
  );

  const updateColorPalette = useCallback(
    <K extends keyof ColorPalette>(key: K, value: ColorPalette[K]) => {
      setCurrentRelease((prev) => {
        if (!prev) return prev;
        const themeSettings = prev.themeSettings;
        const colorPalette = themeSettings.colorPalette;
        if (colorPalette[key] === value) return prev;
        return {
          ...prev,
          themeSettings: {
            ...themeSettings,
            colorPalette: {
              ...colorPalette,
              [key]: value,
            },
          },
        };
      });
    },
    [],
  );

  const persistThemeSettings = useCallback(
    async (
      releaseId: string,
      typography: Omit<Typography, 'id'>,
      colorPalette: Omit<ColorPalette, 'id'>,
    ) => {
      setIsSavingThemeSettings(true);
      try {
        const savedThemeSettings = await updateReleaseThemeSettings(releaseId, {
          typography,
          colorPalette,
        });

        setStorefront((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            releases: prev.releases.map((r) =>
              r.id === releaseId
                ? { ...r, themeSettings: savedThemeSettings }
                : r,
            ),
          };
        });
        setCurrentRelease((prev) =>
          prev?.id === releaseId
            ? { ...prev, themeSettings: savedThemeSettings }
            : prev,
        );
      } finally {
        setIsSavingThemeSettings(false);
      }
    },
    [],
  );

  const saveThemeSettings = useCallback(async () => {
    if (!currentRelease || isSavingThemeSettings) return;
    const { id: _tId, ...typography } = currentRelease.themeSettings.typography;
    const { id: _cId, ...colorPalette } =
      currentRelease.themeSettings.colorPalette;
    await persistThemeSettings(currentRelease.id, typography, colorPalette);
  }, [currentRelease, isSavingThemeSettings, persistThemeSettings]);

  const applyThemeSettingsPatch = useCallback(
    async (patch: {
      colorPalette?: Partial<Omit<ColorPalette, 'id'>>;
      typography?: Partial<Omit<Typography, 'id'>>;
    }) => {
      if (!currentRelease) return;
      const { id: _tId, ...baseTypography } =
        currentRelease.themeSettings.typography;
      const { id: _cId, ...baseColorPalette } =
        currentRelease.themeSettings.colorPalette;

      await persistThemeSettings(
        currentRelease.id,
        { ...baseTypography, ...patch.typography },
        { ...baseColorPalette, ...patch.colorPalette },
      );
    },
    [currentRelease, persistThemeSettings],
  );

  const revalidatePages = useCallback(async () => {
    if (!currentReleaseId) return;
    const pages = await getStorefrontReleasePages(currentReleaseId);

    setStorefront((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        releases: prev.releases.map((r) =>
          r.id === currentReleaseId ? { ...r, pages: pages } : r,
        ),
      };
    });
  }, [currentReleaseId]);

  const hasUnsavedThemeChanges = useMemo(() => {
    if (!currentRelease || !storefront) return false;

    const originalRelease = storefront.releases.find(
      (r) => r.id === currentRelease.id,
    );
    if (!originalRelease) return false;
    return (
      JSON.stringify(currentRelease.themeSettings) !==
      JSON.stringify(originalRelease.themeSettings)
    );
  }, [currentRelease, storefront]);

  const resetThemeSettings = useCallback(() => {
    if (!currentRelease || !storefront) return;

    const originalRelease = storefront.releases.find(
      (r) => r.id === currentRelease.id,
    );
    setCurrentRelease(originalRelease ?? null);
  }, [currentRelease, storefront]);

  const copyRelease = useCallback(
    async (releaseId: string, displayName?: string) => {
      const copiedRelease = await copyStorefrontRelease(
        releaseId,
        displayName ? { displayName } : undefined,
      );

      setStorefront((prev) =>
        prev
          ? {
              ...prev,
              releases: [...prev.releases, copiedRelease],
            }
          : prev,
      );
      setCurrentReleaseId(copiedRelease.id);
      return copiedRelease;
    },
    [],
  );

  const deleteRelease = useCallback(
    async (releaseId: string) => {
      await deleteStorefrontRelease(releaseId);

      const remainingReleases = (storefront?.releases ?? []).filter(
        (r) => r.id !== releaseId,
      );
      if (currentReleaseId === releaseId) {
        setCurrentReleaseId(
          remainingReleases.find((r) => r.isActive)?.id ??
            remainingReleases[0]?.id ??
            null,
        );
      }

      setStorefront((prev) =>
        prev
          ? {
              ...prev,
              releases: prev.releases.filter((r) => r.id !== releaseId),
            }
          : prev,
      );
    },
    [storefront, currentReleaseId],
  );

  const updateReleaseName = useCallback(
    async (releaseId: string, displayName: string) => {
      const updatedRelease = await updateStorefrontReleaseName(
        releaseId,
        displayName,
      );

      setStorefront((prev) =>
        prev
          ? {
              ...prev,
              releases: prev.releases.map((r) =>
                r.id === releaseId
                  ? {
                      ...r,
                      displayName: updatedRelease.displayName,
                      updatedAt: updatedRelease.updatedAt,
                    }
                  : r,
              ),
            }
          : prev,
      );
      return updatedRelease;
    },
    [],
  );

  const activateRelease = useCallback(async (releaseId: string) => {
    const activatedRelease = await activateStorefrontRelease(releaseId);

    setStorefront((prev) =>
      prev
        ? {
            ...prev,
            releases: prev.releases.map((r) => ({
              ...r,
              isActive: r.id === releaseId,
              ...(r.id === releaseId
                ? { updatedAt: activatedRelease.updatedAt }
                : {}),
            })),
          }
        : prev,
    );
    return activatedRelease;
  }, []);

  const contextValue: VendorStorefrontContextValue = useMemo(
    () => ({
      storefront,
      setStorefront,
      currentRelease,
      setCurrentReleaseId,
      updateTypography,
      updateColorPalette,
      saveThemeSettings,
      applyThemeSettingsPatch,
      hasUnsavedThemeChanges,
      revalidatePages,
      resetThemeSettings,
      copyRelease,
      deleteRelease,
      updateReleaseName,
      activateRelease,
    }),
    [
      storefront,
      currentRelease,
      updateTypography,
      updateColorPalette,
      hasUnsavedThemeChanges,
      saveThemeSettings,
      revalidatePages,
      resetThemeSettings,
      copyRelease,
      deleteRelease,
      updateReleaseName,
      activateRelease,
    ],
  );

  return (
    <VendorStorefrontContext.Provider value={contextValue}>
      {children}
    </VendorStorefrontContext.Provider>
  );
};

export default VendorStorefrontContextProvider;
