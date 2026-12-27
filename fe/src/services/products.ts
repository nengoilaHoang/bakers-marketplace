import request from '@/lib/api';
import type {
	PaginatedProducts,
	Product,
	ProductFilters,
	ProductInput,
	ProductNote,
	ProductSort,
	ProductStock,
	ProductTag,
	StockAlert,
} from '@/types/product';
import { extractBlobs } from '@/utils/extractBlobs';
import { shrinkImagesDeep } from '@/utils/shrinkImage';

export type * from '@/types/product';

export async function getProducts(
  filters?: ProductFilters,
  sort?: ProductSort,
  limit = 0,
  page = 1,
  cursor?: string,
  signal?: AbortSignal,
): Promise<{ data: PaginatedProducts }> {
  return request<{ data: PaginatedProducts }>(
    '/products',
    { signal },
    {
      ...filters,
      sort,
      limit,
      page,
      cursor,
    },
  );
}

/** Sản phẩm của vendor đang đăng nhập, kèm tồn kho và các mốc cảnh báo. */
export async function getMyProducts({
  signal,
}: { signal?: AbortSignal } = {}): Promise<{ data: Product[] }> {
  return request<{ data: Product[] }>('/products/mine', { signal });
}

export async function searchProducts(
  keyword: string,
): Promise<{ data: Product[] }> {
  return request<{ data: Product[] }>(
    `/products/search?q=${encodeURIComponent(keyword)}`,
  );
}

export async function getProductById(id: string): Promise<{ data: Product }> {
  return request<{ data: Product }>(`/products/${id}`);
}

export async function getProductBySlug(
  slug: string,
): Promise<{ data: Product }> {
  return request<{ data: Product }>(`/products/slug/${slug}`);
}

async function buildProductBody(
  input: Partial<ProductInput>,
): Promise<BodyInit> {
  if (!input.imageFiles?.length && input.retainImageIds === undefined) {
    return JSON.stringify(input);
  }
  const formData = new FormData();
  const shrunk = await shrinkImagesDeep(input);
  const serialized = extractBlobs(shrunk, formData) as Record<string, unknown>;
  delete serialized.imageFiles;
  for (const [key, value] of Object.entries(serialized)) {
    if (value === undefined) continue;
    formData.append(key, JSON.stringify(value));
  }
  return formData;
}

export async function createProduct(
  input: ProductInput,
): Promise<{ data: Product }> {
  return request<{ data: Product }>('/products', {
    method: 'POST',
    body: await buildProductBody(input),
  });
}

export async function updateProduct(
  id: string,
  input: Partial<ProductInput>,
): Promise<{ data: Product }> {
  return request<{ data: Product }>(`/products/${id}`, {
    method: 'PATCH',
    body: await buildProductBody(input),
  });
}

export async function deleteProduct(id: string): Promise<{ data: Product }> {
  return request<{ data: Product }>(`/products/${id}`, {
    method: 'DELETE',
  });
}

export async function addProductTag(
  id: string,
  name: string,
): Promise<{ data: ProductTag }> {
  return request<{ data: ProductTag }>(`/products/${id}/tags`, {
    method: 'POST',
    body: JSON.stringify({ name }),
  });
}

export async function removeProductTag(
  id: string,
  name: string,
): Promise<void> {
  return request<void>(`/products/${id}/tags/${encodeURIComponent(name)}`, {
    method: 'DELETE',
  });
}

export async function addProductNote(
  id: string,
  content: string,
): Promise<{ data: ProductNote }> {
  return request<{ data: ProductNote }>(`/products/${id}/notes`, {
    method: 'POST',
    body: JSON.stringify({ content }),
  });
}

export async function removeProductNote(
  id: string,
  noteId: string,
): Promise<void> {
  return request<void>(`/products/${id}/notes/${noteId}`, {
    method: 'DELETE',
  });
}

export type StockHistoryPoint = {
  id: string;
  stock: number;
  reservedStock: number;
  availableStock: number;
  delta: number;
  recordedAt: string;
};

export async function getProductStockHistory(
  id: string,
  days = 45,
): Promise<{ data: StockHistoryPoint[] }> {
  return request<{ data: StockHistoryPoint[] }>(
    `/products/${id}/stock/history?days=${days}`,
  );
}

export async function updateProductStock(
  id: string,
  stock: number,
): Promise<{ data: ProductStock }> {
  return request<{ data: ProductStock }>(`/products/${id}/stock`, {
    method: 'PATCH',
    body: JSON.stringify({ stock }),
  });
}

/** Cộng (delta > 0) hoặc trừ (delta < 0) tồn kho. */
export async function adjustProductStock(
  id: string,
  delta: number,
): Promise<{ data: ProductStock }> {
  return request<{ data: ProductStock }>(`/products/${id}/stock/adjust`, {
    method: 'POST',
    body: JSON.stringify({ delta }),
  });
}

export async function setProductStockAlert(
  id: string,
  alertType: StockAlert['alertType'],
  threshold: number,
): Promise<{ data: StockAlert }> {
  return request<{ data: StockAlert }>(`/products/${id}/stock/alerts`, {
    method: 'PUT',
    body: JSON.stringify({ alertType, threshold }),
  });
}

export async function removeProductStockAlert(
  id: string,
  alertType: StockAlert['alertType'],
): Promise<void> {
  return request<void>(`/products/${id}/stock/alerts/${alertType}`, {
    method: 'DELETE',
  });
}

export async function assignProductToCollection(
  id: string,
  collectionId: string,
): Promise<{ data: Product }> {
  return request<{ data: Product }>(`/products/${id}/collections`, {
    method: 'POST',
    body: JSON.stringify({ collectionId }),
  });
}

export async function removeProductFromCollection(
  id: string,
  collectionId: string,
): Promise<{ data: Product }> {
  return request<{ data: Product }>(
    `/products/${id}/collections/${collectionId}`,
    {
      method: 'DELETE',
    },
  );
}

export const productApi = {
  getAll: getProducts,
  getMine: getMyProducts,
  search: searchProducts,
  getById: getProductById,
  getBySlug: getProductBySlug,
  create: createProduct,
  update: updateProduct,
  remove: deleteProduct,
  addTag: addProductTag,
  removeTag: removeProductTag,
  addNote: addProductNote,
  removeNote: removeProductNote,
  getStockHistory: getProductStockHistory,
  updateStock: updateProductStock,
  adjustStock: adjustProductStock,
  setAlert: setProductStockAlert,
  removeAlert: removeProductStockAlert,
  assignToCollection: assignProductToCollection,
  removeFromCollection: removeProductFromCollection,
};

export default productApi;
