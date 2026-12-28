import request from '@/lib/api';

// Một tiệm trong danh sách cửa hàng của sàn (GET /storefronts).
export type Shop = {
  id: string;
  name: string;
  logoUrl: string | null;
  // Tên miền trang cửa hàng (/store/<domain>), null khi tiệm chưa mở trang.
  storefrontDomain: string | null;
  city: string | null;
  productCount: number;
  // Ảnh của tối đa 3 sản phẩm mới nhất.
  previewImageUrls: string[];
  // Ngày tiệm mở trên sàn (ISO), và tiệm có mở trong 45 ngày gần đây không (BE tính).
  openedAt: string | null;
  isNew: boolean;
};

// q: tìm theo tên tiệm, không phân biệt dấu. Bỏ trống thì lấy mọi tiệm.
export async function getShops(query: string, signal?: AbortSignal) {
  const params = new URLSearchParams();
  if (query) params.set('q', query);
  const search = params.toString();
  const { data } = await request<{ data: Shop[] }>(`/storefronts${search ? `?${search}` : ''}`, { signal });
  return data;
}
