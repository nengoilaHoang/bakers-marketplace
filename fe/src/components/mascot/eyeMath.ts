// Toán thuần cho mắt nhìn theo (test bằng vitest, không phụ thuộc DOM).
export type Point = { x: number; y: number };
export type DOMRectLike = { left: number; top: number; width: number; height: number };

// Độ lệch con ngươi hướng về `target`, độ dài tối đa `max`.
// Điểm càng gần tâm hộp thì lệch càng ít (đầy đủ khi xa hơn nửa cạnh lớn của hộp).
export function pupilOffset(target: Point, box: DOMRectLike, max: number): Point {
  const cx = box.left + box.width / 2;
  const cy = box.top + box.height / 2;
  const dx = target.x - cx;
  const dy = target.y - cy;
  const dist = Math.hypot(dx, dy);
  if (dist === 0) return { x: 0, y: 0 };
  const reach = Math.max(box.width, box.height) / 2;
  const len = max * Math.min(1, dist / reach);
  return { x: (dx / dist) * len, y: (dy / dist) * len };
}
