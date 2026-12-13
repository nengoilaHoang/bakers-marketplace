import { errorMessage } from '@/lib/api';
import { getCollections } from '@/services/collections';
import type { Collection } from '@/types/collection';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';

const useVendorCollections = (onlyActive = false) => {
  const t = useTranslations('vendor.collections');
  const [collections, setCollections] = useState<Collection[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  // Giữ lỗi gốc, dịch câu dự phòng lúc render (đổi ngôn ngữ không phải tải lại)
  const [failure, setFailure] = useState<unknown>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    const loadCollections = async () => {
      try {
        setIsLoading(true);
        const { data } = await getCollections(onlyActive, controller.signal);
        if (!controller.signal.aborted) {
          setCollections(data);
          setFailure(null);
        }
      } catch (err) {
        const isAbortError =
          err instanceof DOMException && err.name === 'AbortError';
        if (isAbortError || controller.signal.aborted) return;

        setFailure(err);
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    const requestTimer = window.setTimeout(() => void loadCollections(), 0);

    return () => {
      window.clearTimeout(requestTimer);
      controller.abort('cleanup');
    };
  }, [onlyActive, attempt]);

  const reload = useCallback(() => setAttempt((current) => current + 1), []);

  const error = failure === null ? null : errorMessage(failure, t('loadError'));

  return { collections, setCollections, isLoading, error, reload };
};

export default useVendorCollections;
