// Ảnh bìa công thức và ảnh từng bước có thể là video (MP4, WEBM). BE chỉ trả đường dẫn tệp,
// nên FE nhận ra video qua đuôi tệp trong URL (tên tệp trên S3 giữ nguyên đuôi gốc).
const VIDEO_URL_PATTERN = /\.(mp4|webm)$/i;

export const VIDEO_ACCEPT = 'video/mp4,video/webm';
export const IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp,image/gif';
export const MEDIA_ACCEPT = `${IMAGE_ACCEPT},${VIDEO_ACCEPT}`;

// Khớp giới hạn tải lên của BE cho công thức (routes/recipes.route.ts)
export const MAX_VIDEO_BYTES = 100 * 1024 * 1024;

export function isVideoUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  const path = url.split(/[?#]/)[0];
  return VIDEO_URL_PATTERN.test(path);
}

export function isVideoFile(file: File | null | undefined): boolean {
  return Boolean(file?.type.startsWith('video/'));
}
