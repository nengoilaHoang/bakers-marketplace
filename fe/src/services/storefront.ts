import { StorefrontNavPage } from '@/hooks/storefront/StorefrontRenderContext';
import request from '@/lib/api';
import { BrandPublicView, VendorBrandSettings } from '@/types/brand';
import { LayoutComponent } from '@/types/layout-component';
import { CreateCompositeComponent } from '@/types/layout-component/composite-component';
import {
	PageLayout,
	PageLayoutSummary,
	PageLayoutType,
} from '@/types/page-layout';
import { Storefront, StorefrontRelease } from '@/types/storefront';
import {
	ColorPalette,
	ThemeSettings,
	Typography,
} from '@/types/theme-settings';
import { extractBlobs } from '@/utils/extractBlobs';
import { BatchLayoutComponentPayload } from '@/utils/pageLayoutMutation';

const normalizeComponent = (value: unknown): value is LayoutComponent => {
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    return false;
  const component = value as Record<string, unknown>;
  if (typeof component.id !== 'string') return false;
  if (typeof component.name !== 'string') return false;
  if (typeof component.type !== 'string') return false;
  if (typeof component.componentType !== 'string') return false;
  if (
    typeof component.config !== 'object' ||
    (component.config === null && Array.isArray(component.config))
  )
    return false;

  switch (component.type) {
    case 'COMPOSITE': {
      if (
        Array.isArray(component.children) &&
        component.children.every(
          (child) =>
            typeof child === 'object' &&
            child !== null &&
            normalizeComponent(child),
        )
      ) {
        component.children = component.children.map(
          (child) => child as LayoutComponent,
        );
      } else return false;
      break;
    }
    case 'REPEATER': {
      return normalizeComponent(component.itemTemplate);
    }
    case 'LEAF':
    case 'COMMERCE': {
      return true;
    }
    default: {
      return false;
    }
  }
  return true;
};

export async function getMyBrand(signal: AbortSignal) {
  const { data } = await request<{ data: VendorBrandSettings }>('/storefronts/mine/brand', { signal });
  return data;
}

// Chỉ gửi những gì đổi: name / domain undefined thì giữ nguyên.
export async function updateMyBrand(changes: { name?: string; domain?: string }, logoFile?: File) {
  let body: FormData | string;
  if (logoFile) {
    body = new FormData();
    body.append('logoFile', logoFile);
    if (changes.name !== undefined) body.append('name', JSON.stringify(changes.name));
    if (changes.domain !== undefined) body.append('domain', JSON.stringify(changes.domain));
  } else {
    body = JSON.stringify(changes);
  }
  const { data } = await request<{ data: VendorBrandSettings }>('/storefronts/mine/brand', {
    method: 'PATCH',
    body,
  });
  return data;
}

export async function getMyStorefront(abortSignal?: AbortSignal) {
  const { data: storefront } = await request<{ data: Storefront | null }>(
    '/storefronts/mine',
    {
      signal: abortSignal,
    },
  );
  return storefront;
}

export async function getStorefrontActiveRelease(
  storeId: string,
  abortSignal?: AbortSignal,
): Promise<StorefrontRelease> {
  const { data: release } = await request<{ data: StorefrontRelease }>(
    `/storefronts/${storeId}/releases/active`,
    { signal: abortSignal },
  );

  release.pages?.forEach((page) => normalizeComponent(page.root));
  return release;
}

export async function getStorefrontRelease(
  releaseId: string,
  abortSignal?: AbortSignal,
): Promise<StorefrontRelease> {
  const { data: release } = await request<{ data: StorefrontRelease }>(
    `/storefronts/releases/${releaseId}`,
    { signal: abortSignal },
  );

  release.pages?.forEach((page) => normalizeComponent(page.root));
  return release;
}

export type CopyReleasePayload = {
  displayName?: string;
};

export async function copyStorefrontRelease(
  releaseId: string,
  payload?: CopyReleasePayload,
): Promise<StorefrontRelease> {
  const { data: release } = await request<{ data: StorefrontRelease }>(
    `/storefronts/releases/${releaseId}/copy`,
    {
      method: 'POST',
      body: JSON.stringify(payload ?? {}),
    },
  );

  release.pages?.forEach((page) => normalizeComponent(page.root));
  return release;
}

export async function deleteStorefrontRelease(
  releaseId: string,
): Promise<StorefrontRelease> {
  const { data: release } = await request<{ data: StorefrontRelease }>(
    `/storefronts/releases/${releaseId}`,
    {
      method: 'DELETE',
    },
  );

  return release;
}

export async function updateStorefrontReleaseName(
  releaseId: string,
  displayName: string,
): Promise<StorefrontRelease> {
  const { data: release } = await request<{ data: StorefrontRelease }>(
    `/storefronts/releases/${releaseId}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ displayName }),
    },
  );

  return release;
}

export async function activateStorefrontRelease(
  releaseId: string,
): Promise<StorefrontRelease> {
  const { data: release } = await request<{ data: StorefrontRelease }>(
    `/storefronts/releases/${releaseId}/activate`,
    {
      method: 'POST',
    },
  );

  release.pages?.forEach((page) => normalizeComponent(page.root));
  return release;
}

export async function getStorefrontReleasePages(
  releaseId: string,
  abortSignal?: AbortSignal,
) {
  const { data: pages } = await request<{ data: PageLayout[] }>(
    `/storefronts/releases/${releaseId}/pages`,
    { signal: abortSignal },
  );

  pages.forEach((page) => normalizeComponent(page.root));
  return pages;
}

export async function getStorefrontReleaseSummaryPages(
  releaseId: string,
  abortSignal?: AbortSignal,
): Promise<PageLayoutSummary[]> {
  const { data } = await request<{ data: PageLayoutSummary[] }>(
    `/storefronts/releases/${releaseId}/pages/summary`,
    { signal: abortSignal },
  );
  return data;
}

export type CreatePagePayload = {
  name: string;
  slug: string;
  type: PageLayoutType;
  root?: CreateCompositeComponent | null;
};

export async function createStorefrontReleasePage(
  releaseId: string,
  payload: CreatePagePayload,
): Promise<PageLayout> {
  const { data } = await request<{ data: PageLayout }>(
    `/storefronts/releases/${releaseId}/pages`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
  if (data?.root) {
    normalizeComponent(data.root);
  }
  return data;
}

export type UpdatePageMetadataPayload = {
  name?: string;
  slug?: string;
};

export async function updateStorefrontPageMetadata(
  pageId: string,
  payload: UpdatePageMetadataPayload,
): Promise<PageLayoutSummary> {
  const { data } = await request<{ data: PageLayoutSummary }>(
    `/pages/${pageId}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  );
  return data;
}

function buildLayoutBatchFormData(
  payload: BatchLayoutComponentPayload,
): FormData {
  const formData = new FormData();

  const serialized = extractBlobs(payload, formData) as Record<string, unknown>;
  for (const [key, value] of Object.entries(serialized)) {
    if (value === undefined) continue;
    formData.append(key, JSON.stringify(value));
  }

  return formData;
}

export async function saveLayoutComponentsBatch(
  payload: BatchLayoutComponentPayload,
): Promise<void> {
  const formData = buildLayoutBatchFormData(payload);
  await request<void>('/layout-components/batch', {
    method: 'PUT',
    body: formData,
  });
}

export type PublicStorefrontPageResponse = {
  brand: BrandPublicView;
  themeSettings: ThemeSettings;
  page: PageLayout;
  routeParams?: Record<string, string>;
  navPages?: StorefrontNavPage[];
};

export async function getPublicStorefrontPage(
  domain: string,
  slug?: string,
  abortSignal?: AbortSignal,
): Promise<PublicStorefrontPageResponse> {
  const targetSlug = slug?.replace(/^\/+|\/+$/g, '') || 'home';
  const { data } = await request<{ data: PublicStorefrontPageResponse }>(
    `/storefronts/domain/${encodeURIComponent(domain)}/pages/${encodeURIComponent(targetSlug)}`,
    { signal: abortSignal },
  );

  if (data.page?.root) {
    normalizeComponent(data.page.root);
  }
  return data;
}

export async function getPublicStorefrontNavPages(
  domain: string,
  abortSignal?: AbortSignal,
): Promise<StorefrontNavPage[]> {
  const { data } = await request<{ data: StorefrontNavPage[] }>(
    `/storefronts/domain/${encodeURIComponent(domain)}/pages`,
    { signal: abortSignal },
  );
  return data;
}

export type UpdateThemeSettingsPayload = {
  typography?: Partial<Omit<Typography, 'id'>>;
  colorPalette?: Partial<Omit<ColorPalette, 'id'>>;
};

export async function updateReleaseThemeSettings(
  releaseId: string,
  payload: UpdateThemeSettingsPayload,
): Promise<ThemeSettings> {
  const { data } = await request<{ data: ThemeSettings }>(
    `/storefronts/releases/${releaseId}/theme-settings`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    },
  );
  return data;
}

export async function deleteStorefrontPage(pageId: string): Promise<void> {
  await request<void>(`/pages/${pageId}`, {
    method: 'DELETE',
  });
}
