// Đổi màu CSS sang hex cho thư viện chỉ nhận hex (canvas-confetti).
const toHex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');

export function cssColorToHex(value: string): string | null {
  const v = value.trim().toLowerCase();
  const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/.exec(v);
  if (short) return `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}`;
  if (/^#[0-9a-f]{6}$/.test(v)) return v;
  const rgb = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)\s*(?:[,/]\s*[\d.%]+\s*)?\)$/.exec(v);
  if (rgb) return `#${toHex(+rgb[1])}${toHex(+rgb[2])}${toHex(+rgb[3])}`;
  return null;
}

// Đọc giá trị token màu (vd '--color-rose-500') ra hex; token không đọc được thì bỏ qua.
export function readTokenHex(names: string[], el?: Element): string[] {
  if (typeof document === 'undefined') return [];
  const target = el ?? document.documentElement;
  const style = getComputedStyle(target);
  const out: string[] = [];
  for (const name of names) {
    let hex = cssColorToHex(style.getPropertyValue(name));
    if (!hex) {
      // Token trỏ sang token khác (var(...)): để trình duyệt tự giải rồi đọc màu đã tính.
      const probe = document.createElement('span');
      probe.style.color = `var(${name})`;
      target.appendChild(probe);
      hex = cssColorToHex(getComputedStyle(probe).color);
      probe.remove();
    }
    if (hex) out.push(hex);
  }
  return out;
}
