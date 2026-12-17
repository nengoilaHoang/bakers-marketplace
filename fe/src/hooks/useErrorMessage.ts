import { useTranslations } from 'next-intl';

import { errorMessage } from '@/lib/api';

// Như errorMessage() nhưng câu FE tự đặt (mất mạng, BE không gửi message, fallback mặc định) theo
// ngôn ngữ đang chọn. Câu do BE gửi vẫn giữ nguyên.
export function useErrorMessage(): (error: unknown, fallback?: string) => string {
  const t = useTranslations('common.apiErrors');
  return (error, fallback) => errorMessage(error, fallback, (key) => t(key));
}
