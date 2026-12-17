// "Hàng Mới Về" → "hang-moi-ve": slug cho đường dẫn (sản phẩm, bộ sưu tập), chỉ chữ thường, số và gạch ngang.
export function toSlug(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/gi, 'd') // i18n-ignore: bỏ dấu khi làm slug
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
