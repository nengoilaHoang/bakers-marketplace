import { VENDOR_FAQ } from './vendorFaq';

export type FaqItem = Readonly<{
  id: string;
  question: string;
  answer: string;
  // Các bước làm (hiện dạng danh sách đánh số).
  steps?: readonly string[];
  // Link tới đúng trang để làm luôn.
  links?: readonly { label: string; href: string }[];
}>;

export type FaqSection = Readonly<{
  id: string;
  title: string;
  // Các trang thuộc nhóm này (khớp cả trang con), dùng cho link "?" trên tiêu đề trang.
  paths: readonly string[];
  items: readonly FaqItem[];
}>;

export const HELP_PATH = '/vendors/help';

// Chữ thường, bỏ dấu tiếng Việt (đ → d), gộp khoảng trắng: gõ "ton kho" vẫn ra "Tồn kho".
export function normalizeVi(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd') // i18n-ignore: bỏ dấu khi tìm
    .replace(/Đ/g, 'D') // i18n-ignore
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function haystack(item: FaqItem): string {
  return normalizeVi([item.question, item.answer, ...(item.steps ?? [])].join(' '));
}

// Mọi từ trong ô tìm phải có trong câu hỏi, câu trả lời hoặc các bước. Nhóm không còn câu nào thì bỏ.
export function searchFaq(sections: readonly FaqSection[], query: string): FaqSection[] {
  const words = normalizeVi(query).split(' ').filter(Boolean);
  if (words.length === 0) return [...sections];
  return sections
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => {
        const text = haystack(item);
        return words.every((word) => text.includes(word));
      }),
    }))
    .filter((section) => section.items.length > 0);
}

// Nhóm hỏi đáp của trang đang mở (khớp trọn đoạn đường dẫn, dài nhất thắng); null nếu không có.
export function faqSectionFor(pathname: string, sections: readonly FaqSection[] = VENDOR_FAQ): string | null {
  const path = pathname.split(/[?#]/)[0];
  if (path === HELP_PATH || path.startsWith(`${HELP_PATH}/`)) return null;
  let best: { id: string; length: number } | null = null;
  for (const section of sections) {
    for (const base of section.paths) {
      const hit = path === base || path.startsWith(`${base}/`);
      if (hit && (!best || base.length > best.length)) best = { id: section.id, length: base.length };
    }
  }
  return best?.id ?? null;
}
