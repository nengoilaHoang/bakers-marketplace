import { useEffect, useState, type RefObject } from 'react';

import { pupilOffset, type Point } from './eyeMath';

export { pupilOffset } from './eyeMath';

// Tâm hai mắt trong khung hình kiến (viewBox 70 50 280 300 → mắt ở x 196, y 168).
const EYE_ANCHOR = { x: (196 - 70) / 280, y: (168 - 50) / 300 };
const ZERO: Point = { x: 0, y: 0 };

let measureCanvas: HTMLCanvasElement | null = null;

// Vị trí con trỏ chữ trong ô nhập (xấp xỉ theo bề rộng chữ trước con trỏ).
function caretPoint(el: HTMLElement): Point {
  const rect = el.getBoundingClientRect();
  if (!(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)) {
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  }
  const style = getComputedStyle(el);
  measureCanvas ??= document.createElement('canvas');
  const ctx = measureCanvas.getContext('2d');
  let textWidth = 0;
  if (ctx) {
    ctx.font = style.font;
    const before = el.type === 'password' ? '•'.repeat(el.selectionStart ?? el.value.length) : el.value.slice(0, el.selectionStart ?? el.value.length);
    textWidth = ctx.measureText(before).width;
  }
  const padLeft = parseFloat(style.paddingLeft) || 0;
  const x = Math.min(rect.left + padLeft + textWidth - el.scrollLeft, rect.right - 4);
  return { x, y: rect.top + rect.height / 2 };
}

// Kiến nhìn theo chuột ('pointer') hoặc theo một phần tử (ô nhập: theo con trỏ chữ).
// Trả về vector độ dài ≤ 1, đưa thẳng vào prop `lookAt` của <Mascot>.
export function useEyeTarget(ref: RefObject<Element | null>, mode: 'pointer' | HTMLElement | null): Point {
  const [look, setLook] = useState<Point>(ZERO);

  useEffect(() => {
    if (!mode) return;
    let frame = 0;
    let target: Point | null = null;

    const flush = () => {
      frame = 0;
      const host = ref.current;
      if (!host || !target) return;
      const r = host.getBoundingClientRect();
      const cx = r.left + r.width * EYE_ANCHOR.x;
      const cy = r.top + r.height * EYE_ANCHOR.y;
      const box = { left: cx - r.width / 2, top: cy - r.height / 2, width: r.width, height: r.height };
      setLook(pupilOffset(target, box, 1));
    };
    const queue = (p: Point) => {
      target = p;
      if (!frame) frame = requestAnimationFrame(flush);
    };

    if (mode === 'pointer') {
      const onMove = (e: PointerEvent) => queue({ x: e.clientX, y: e.clientY });
      window.addEventListener('pointermove', onMove, { passive: true });
      return () => {
        window.removeEventListener('pointermove', onMove);
        if (frame) cancelAnimationFrame(frame);
      };
    }

    const el = mode;
    const onChange = () => queue(caretPoint(el));
    const events = ['input', 'keyup', 'click', 'focus', 'select'] as const;
    events.forEach((name) => el.addEventListener(name, onChange));
    window.addEventListener('scroll', onChange, { passive: true });
    window.addEventListener('resize', onChange);
    onChange();
    return () => {
      events.forEach((name) => el.removeEventListener(name, onChange));
      window.removeEventListener('scroll', onChange);
      window.removeEventListener('resize', onChange);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [ref, mode]);

  return mode ? look : ZERO;
}
