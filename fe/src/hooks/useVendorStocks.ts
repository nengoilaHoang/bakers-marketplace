import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';

import { getMyProducts } from '@/services/products';
import type { Product } from '@/types/product';
import { errorMessage } from '@/lib/api';

// Sản phẩm (kèm tồn kho + mốc cảnh báo) của vendor đang đăng nhập.
export function useVendorStocks() {
  const t = useTranslations('vendor.stock');
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  // Giữ lỗi gốc, dịch câu dự phòng lúc render (đổi ngôn ngữ không phải tải lại)
  const [failure, setFailure] = useState<unknown>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadProducts() {
      try {
        const response = await getMyProducts({ signal: controller.signal });

        if (!controller.signal.aborted) {
          setProducts(response.data);
          setFailure(null);
        }
      } catch (requestError) {
        if (!controller.signal.aborted) setFailure(requestError);
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }

    // Để StrictMode chạy xong vòng effect của môi trường dev trước khi gọi API.
    const requestTimer = window.setTimeout(() => void loadProducts(), 0);

    return () => {
      window.clearTimeout(requestTimer);
      controller.abort('cleanup');
    };
  }, [attempt]);

  // Tải lại ngầm (không hiện trạng thái đang tải), dùng sau khi điều chỉnh tồn kho.
  const reload = useCallback(() => setAttempt((current) => current + 1), []);

  const error = failure === null ? null : errorMessage(failure, t('loadError'));

  return { products, isLoading, error, reload };
}
