// Thu nhỏ ảnh ngay trên trình duyệt trước khi gửi lên máy chủ: ảnh chụp điện thoại hay PNG
// vài MB làm việc tải lên rất chậm (và dễ quá hạn chờ). Ảnh nhỏ sẵn thì giữ nguyên.

const MAX_SIDE = 1920;
const QUALITY = 0.85;
const SKIP_BELOW_BYTES = 400 * 1024;
const SHRINKABLE = /^image\/(jpeg|png|webp)$/;

export async function shrinkImage(file: File): Promise<File> {
  if (!SHRINKABLE.test(file.type) || file.size < SKIP_BELOW_BYTES) return file;
  if (typeof createImageBitmap !== 'function') return file;

  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) return file;
    context.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();

    // WebP giữ được nền trong suốt của PNG và nhẹ hơn JPEG
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/webp', QUALITY),
    );
    if (blob?.type !== 'image/webp' || blob.size >= file.size) return file;

    const name = file.name.replace(/\.[^.]+$/, '') + '.webp';
    return new File([blob], name, {
      type: 'image/webp',
      lastModified: file.lastModified,
    });
  } catch {
    // Ảnh không đọc được trên trình duyệt này: gửi nguyên bản, để máy chủ tự kiểm tra
    return file;
  }
}

/** Thu nhỏ mọi ảnh nằm trong một object lồng nhau (payload công thức), giữ nguyên phần còn lại. */
export async function shrinkImagesDeep<T>(value: T): Promise<T> {
  if (value instanceof File) return (await shrinkImage(value)) as T;
  if (Array.isArray(value)) {
    return (await Promise.all(
      value.map((item) => shrinkImagesDeep(item)),
    )) as T;
  }
  if (value !== null && typeof value === 'object' && !(value instanceof Blob)) {
    const entries = await Promise.all(
      Object.entries(value).map(async ([key, item]) => [
        key,
        await shrinkImagesDeep(item),
      ]),
    );
    return Object.fromEntries(entries) as T;
  }
  return value;
}
