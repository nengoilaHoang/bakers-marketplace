// Đồ tự vẽ cho Kiến cầm (prop `holding` của <Mascot>). Gốc toạ độ = bàn tay, vẽ hướng lên trên;
// viền neutral-700 dày như thân Kiến, chỉ dùng màu token.
const LINE = 'var(--color-neutral-700)';

// Tờ ghi chú có dòng chữ và trái tim: tab "Bài viết" trống.
export const KIEN_NOTE = (
  <g transform='rotate(-8)'>
    <rect x={-26} y={-82} width={52} height={66} rx={7} fill='var(--color-neutral-50)' stroke={LINE} strokeWidth={5} />
    <path d='M -15,-66 H 15 M -15,-54 H 15 M -15,-42 H 4' stroke='var(--color-khaki-500)' strokeWidth={4} strokeLinecap='round' />
    <path
      d='M 8,-30 C 8,-35 14,-36 15,-31 C 16,-36 22,-35 22,-30 C 22,-25 15,-22 15,-21 C 15,-22 8,-25 8,-30 Z'
      fill='var(--color-rose-500)'
      stroke={LINE}
      strokeWidth={2.5}
      strokeLinejoin='round'
    />
  </g>
);

// Dải đánh dấu trang (bookmark): tab "Đã lưu" trống.
export const KIEN_BOOKMARK = (
  <g transform='rotate(-6)'>
    <path
      d='M -18,-84 H 18 V -8 L 0,-24 L -18,-8 Z'
      fill='var(--color-rose-500)'
      stroke={LINE}
      strokeWidth={5}
      strokeLinejoin='round'
    />
    <path d='M -9,-72 V -30' stroke='var(--color-rose-200)' strokeWidth={4} strokeLinecap='round' />
  </g>
);

// Phong thư: trang thông báo trống.
export const KIEN_ENVELOPE = (
  <g transform='rotate(-10)'>
    <rect x={-30} y={-58} width={60} height={42} rx={6} fill='var(--color-neutral-50)' stroke={LINE} strokeWidth={5} />
    <path d='M -27,-55 L 0,-35 L 27,-55' fill='none' stroke={LINE} strokeWidth={4.5} strokeLinejoin='round' strokeLinecap='round' />
    <circle cx={0} cy={-35} r={5} fill='var(--color-rose-500)' stroke={LINE} strokeWidth={2.5} />
  </g>
);
