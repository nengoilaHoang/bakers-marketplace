// Đồ làm bánh vẽ bằng SVG màu token (nét mực plum, tô pastel), dùng để trang trí:
// mảng minh hoạ trang đăng nhập (authen/AuthArt) và hai lề trang khu người dùng (site/SideDecor).
// Toàn bộ là trang trí (aria-hidden).
import { tk } from '@/components/mascot/parts';

const STROKE = tk('plum-700');

type DoodleProps = { className?: string };

export function RollingPin({ className }: DoodleProps) {
  return (
    <svg viewBox='0 0 180 60' aria-hidden focusable='false' className={className}>
      <g transform='rotate(-14 90 30)' stroke={STROKE} strokeWidth={3} strokeLinejoin='round'>
        <rect x={6} y={23} width={34} height={14} rx={7} fill={tk('khaki-400')} />
        <rect x={140} y={23} width={34} height={14} rx={7} fill={tk('khaki-400')} />
        <rect x={34} y={12} width={112} height={36} rx={14} fill={tk('khaki-200')} />
        <path d='M 52,22 L 128,22' stroke={tk('white')} strokeWidth={4} strokeLinecap='round' opacity={0.8} />
      </g>
    </svg>
  );
}

export function Whisk({ className }: DoodleProps) {
  return (
    <svg viewBox='0 0 80 170' aria-hidden focusable='false' className={className}>
      <g transform='rotate(18 40 90)' fill='none' stroke={STROKE} strokeWidth={3} strokeLinecap='round'>
        <path d='M 40,104 C 8,74 12,18 40,8 C 68,18 72,74 40,104' />
        <path d='M 40,104 C 24,74 26,22 40,8 C 54,22 56,74 40,104' />
        <path d='M 40,104 L 40,8' />
        <rect x={33} y={100} width={14} height={62} rx={7} fill={tk('rose-300')} />
      </g>
    </svg>
  );
}

export function Wheat({ className }: DoodleProps) {
  const grains = [0, 1, 2, 3];
  return (
    <svg viewBox='0 0 70 160' aria-hidden focusable='false' className={className}>
      <g transform='rotate(-10 35 80)'>
        <path d='M 35,156 C 35,110 35,60 35,24' fill='none' stroke={STROKE} strokeWidth={3} strokeLinecap='round' />
        {grains.map((i) => (
          <g key={i} fill={tk('khaki-500')} stroke={STROKE} strokeWidth={2.5}>
            <ellipse cx={24} cy={44 + i * 22} rx={8} ry={14} transform={`rotate(-30 24 ${44 + i * 22})`} />
            <ellipse cx={46} cy={44 + i * 22} rx={8} ry={14} transform={`rotate(30 46 ${44 + i * 22})`} />
          </g>
        ))}
        <ellipse cx={35} cy={22} rx={8} ry={15} fill={tk('khaki-500')} stroke={STROKE} strokeWidth={2.5} />
      </g>
    </svg>
  );
}

// Cốm rắc bánh: vài vạch tròn đầu, màu pastel của bảng màu.
export function Sprinkles({ className }: DoodleProps) {
  const bits = [
    { x: 14, y: 20, r: -30, c: 'rose-400' },
    { x: 58, y: 10, r: 20, c: 'sage-500' },
    { x: 96, y: 34, r: -60, c: 'peach-500' },
    { x: 30, y: 62, r: 45, c: 'plum-300' },
    { x: 80, y: 76, r: -10, c: 'rose-300' },
    { x: 118, y: 64, r: 70, c: 'sage-400' },
  ];
  return (
    <svg viewBox='0 0 140 96' aria-hidden focusable='false' className={className}>
      {bits.map((bit) => (
        <rect
          key={`${bit.x}-${bit.y}`}
          x={bit.x - 9}
          y={bit.y - 3.5}
          width={18}
          height={7}
          rx={3.5}
          fill={tk(bit.c)}
          transform={`rotate(${bit.r} ${bit.x} ${bit.y})`}
        />
      ))}
    </svg>
  );
}

export function Cupcake({ className }: DoodleProps) {
  return (
    <svg viewBox='0 0 100 120' aria-hidden focusable='false' className={className}>
      <g transform='rotate(8 50 60)' stroke={STROKE} strokeWidth={3} strokeLinejoin='round' strokeLinecap='round'>
        <path d='M 20,64 L 80,64 L 71,112 L 29,112 Z' fill={tk('rose-200')} />
        <path d='M 36,64 L 40,112 M 50,64 L 50,112 M 64,64 L 60,112' fill='none' strokeWidth={2.5} />
        <ellipse cx={50} cy={58} rx={34} ry={11} fill={tk('peach-100')} />
        <ellipse cx={50} cy={44} rx={26} ry={10} fill={tk('peach-100')} />
        <ellipse cx={50} cy={31} rx={16} ry={8} fill={tk('peach-100')} />
        <path d='M 50,13 C 52,7 56,4 61,3' fill='none' />
        <circle cx={50} cy={19} r={7} fill={tk('rose-400')} />
      </g>
    </svg>
  );
}

export function Cookie({ className }: DoodleProps) {
  const chips = [
    { x: 34, y: 36, r: 5 },
    { x: 62, y: 30, r: 4 },
    { x: 67, y: 58, r: 5 },
    { x: 40, y: 64, r: 4 },
    { x: 52, y: 47, r: 3.5 },
  ];
  return (
    <svg viewBox='0 0 100 100' aria-hidden focusable='false' className={className}>
      <circle cx={50} cy={50} r={42} fill={tk('peach-300')} stroke={STROKE} strokeWidth={3} />
      {chips.map((chip) => (
        <circle key={`${chip.x}-${chip.y}`} cx={chip.x} cy={chip.y} r={chip.r} fill={tk('plum-700')} />
      ))}
    </svg>
  );
}

export function Egg({ className }: DoodleProps) {
  return (
    <svg viewBox='0 0 80 100' aria-hidden focusable='false' className={className}>
      <g transform='rotate(-12 40 50)'>
        <path
          d='M 40,6 C 62,6 74,46 74,62 C 74,82 58,94 40,94 C 22,94 6,82 6,62 C 6,46 18,6 40,6 Z'
          fill={tk('white')}
          stroke={STROKE}
          strokeWidth={3}
        />
        <path d='M 22,44 C 24,34 28,26 33,21' fill='none' stroke={tk('peach-200')} strokeWidth={5} strokeLinecap='round' />
      </g>
    </svg>
  );
}

export function Strawberry({ className }: DoodleProps) {
  const seeds = [
    [28, 48],
    [40, 44],
    [52, 48],
    [34, 62],
    [48, 62],
    [40, 76],
  ];
  return (
    <svg viewBox='0 0 80 100' aria-hidden focusable='false' className={className}>
      <g transform='rotate(14 40 50)' stroke={STROKE} strokeWidth={3} strokeLinejoin='round' strokeLinecap='round'>
        <path d='M 40,94 C 18,80 8,56 12,40 C 16,28 30,26 40,30 C 50,26 64,28 68,40 C 72,56 62,80 40,94 Z' fill={tk('rose-400')} />
        {seeds.map(([x, y]) => (
          <ellipse key={`${x}-${y}`} cx={x} cy={y} rx={2} ry={3} fill={tk('peach-100')} stroke='none' />
        ))}
        <path d='M 22,30 L 31,20 L 40,28 L 49,20 L 58,30 L 40,35 Z' fill={tk('sage-400')} />
        <path d='M 40,24 L 42,10' fill='none' />
      </g>
    </svg>
  );
}

// Khung (viewBox) rộng hơn cái muỗng: xoay nghiêng thì đầu muỗng không bị cắt mất.
export function WoodenSpoon({ className }: DoodleProps) {
  return (
    <svg viewBox='-16 -4 92 178' aria-hidden focusable='false' className={className}>
      <g transform='rotate(-20 30 85)' stroke={STROKE} strokeWidth={3} strokeLinejoin='round'>
        <rect x={25} y={56} width={10} height={108} rx={5} fill={tk('khaki-300')} />
        <ellipse cx={30} cy={34} rx={20} ry={28} fill={tk('khaki-300')} />
        <ellipse cx={30} cy={34} rx={11} ry={17} fill={tk('khaki-200')} stroke='none' />
      </g>
    </svg>
  );
}

// Thẻ công thức nhỏ: vài dòng chữ và một trái tim.
export function RecipeCard({ className }: DoodleProps) {
  return (
    <svg viewBox='-4 -4 118 98' aria-hidden focusable='false' className={className}>
      <g transform='rotate(-6 55 45)' strokeLinecap='round'>
        <rect x={6} y={8} width={98} height={74} rx={8} fill={tk('white')} stroke={STROKE} strokeWidth={3} />
        <path d='M 6,26 L 104,26' stroke={tk('rose-300')} strokeWidth={3} />
        <path d='M 18,42 L 80,42 M 18,54 L 92,54 M 18,66 L 64,66' stroke={tk('plum-200')} strokeWidth={3} />
        <path
          d='M 88,74 C 80,68 79,62 83,60.5 C 85.5,59.5 87.5,61 88,62.5 C 88.5,61 90.5,59.5 93,60.5 C 97,62 96,68 88,74 Z'
          fill={tk('rose-400')}
        />
      </g>
    </svg>
  );
}

// Bánh sừng bò: các múi tròn xếp chồng, múi giữa to nhất.
export function Croissant({ className }: DoodleProps) {
  const segments = [
    { cx: 18, cy: 58, rx: 9, ry: 13, r: -62, c: 'peach-500' },
    { cx: 102, cy: 58, rx: 9, ry: 13, r: 62, c: 'peach-500' },
    { cx: 37, cy: 47, rx: 14, ry: 19, r: -38, c: 'peach-600' },
    { cx: 83, cy: 47, rx: 14, ry: 19, r: 38, c: 'peach-600' },
    { cx: 60, cy: 40, rx: 18, ry: 24, r: 0, c: 'peach-500' },
  ];
  return (
    <svg viewBox='0 0 120 84' aria-hidden focusable='false' className={className}>
      <g transform='rotate(-8 60 42)' stroke={STROKE} strokeWidth={3}>
        {segments.map((seg) => (
          <ellipse
            key={seg.cx}
            cx={seg.cx}
            cy={seg.cy}
            rx={seg.rx}
            ry={seg.ry}
            fill={tk(seg.c)}
            transform={`rotate(${seg.r} ${seg.cx} ${seg.cy})`}
          />
        ))}
        <path d='M 54,26 C 58,24 64,24 67,27' fill='none' stroke={tk('white')} strokeWidth={3} strokeLinecap='round' opacity={0.7} />
      </g>
    </svg>
  );
}

// Tô trộn bột có muỗng gỗ cắm trong bột.
export function MixingBowl({ className }: DoodleProps) {
  return (
    <svg viewBox='0 0 140 110' aria-hidden focusable='false' className={className}>
      <g stroke={STROKE} strokeWidth={3} strokeLinejoin='round' strokeLinecap='round'>
        <rect x={88} y={2} width={10} height={50} rx={5} fill={tk('khaki-300')} transform='rotate(24 93 27)' />
        <path d='M 18,48 C 28,34 48,40 60,33 C 74,27 92,38 106,31 C 116,28 124,40 122,48 Z' fill={tk('peach-100')} />
        <path d='M 10,52 L 130,52 C 130,86 104,104 70,104 C 36,104 10,86 10,52 Z' fill={tk('sage-300')} />
        <path d='M 32,76 L 108,76' stroke={tk('white')} strokeWidth={4} opacity={0.7} />
        <rect x={4} y={46} width={132} height={12} rx={6} fill={tk('sage-400')} />
      </g>
    </svg>
  );
}

// Miếng bánh kem: lớp bông lan, lớp kem giữa, mặt kem hồng chảy giọt, dâu trên đỉnh.
export function CakeSlice({ className }: DoodleProps) {
  return (
    <svg viewBox='0 0 124 104' aria-hidden focusable='false' className={className}>
      <g stroke={STROKE} strokeWidth={3} strokeLinejoin='round' strokeLinecap='round'>
        <path d='M 10,46 L 112,34 L 112,90 L 10,96 Z' fill={tk('peach-300')} />
        <path d='M 10,68 L 112,60 L 112,68 L 10,76 Z' fill={tk('white')} strokeWidth={2.5} />
        <path d='M 10,46 L 112,34 C 114,28 108,24 102,24 L 20,32 C 12,34 8,40 10,46 Z' fill={tk('rose-300')} />
        <path d='M 24,44 C 24,52 31,52 31,43 M 56,40 C 56,49 63,49 63,39 M 88,37 C 88,44 94,44 94,36' fill={tk('rose-300')} strokeWidth={2.5} />
        <path d='M 94,22 C 84,18 82,8 94,4 C 106,8 104,18 94,22 Z' fill={tk('rose-400')} />
        <path d='M 89,6 L 94,1 L 99,6' fill={tk('sage-400')} strokeWidth={2.5} />
      </g>
    </svg>
  );
}

// Mũ đầu bếp (cùng kiểu mũ của Kiến).
export function ChefHat({ className }: DoodleProps) {
  return (
    <svg viewBox='0 0 100 96' aria-hidden focusable='false' className={className}>
      <g transform='rotate(-10 50 48)' stroke={STROKE} strokeWidth={3} strokeLinejoin='round' strokeLinecap='round'>
        <path d='M 24,62 C 8,58 6,34 23,31 C 22,14 42,8 50,19 C 58,8 78,14 77,31 C 94,34 92,58 76,62 Z' fill={tk('white')} />
        <rect x={24} y={58} width={52} height={24} rx={4} fill={tk('white')} />
        <path d='M 24,70 L 76,70' stroke={tk('rose-400')} strokeWidth={4} />
        <path d='M 40,58 L 38,44 M 60,58 L 62,44' fill='none' strokeWidth={2.5} />
      </g>
    </svg>
  );
}

// Bánh donut phủ kem hồng, rắc cốm.
export function Donut({ className }: DoodleProps) {
  const bits = [
    { x: 30, y: 36, r: -30, c: 'sage-500' },
    { x: 58, y: 24, r: 40, c: 'white' },
    { x: 74, y: 44, r: -70, c: 'peach-600' },
    { x: 66, y: 72, r: 20, c: 'sage-500' },
    { x: 34, y: 66, r: 60, c: 'white' },
  ];
  return (
    <svg viewBox='0 0 100 100' aria-hidden focusable='false' className={className}>
      <circle cx={50} cy={50} r={44} fill={tk('peach-500')} stroke={STROKE} strokeWidth={3} />
      <path
        d='M 50,12 C 62,10 70,18 78,22 C 88,30 88,40 86,48 C 90,60 84,72 74,78 C 64,88 50,86 42,86 C 30,86 18,78 14,66 C 10,54 12,40 18,30 C 26,18 38,12 50,12 Z'
        fill={tk('rose-300')}
        stroke={STROKE}
        strokeWidth={2.5}
      />
      {bits.map((bit) => (
        <rect
          key={`${bit.x}-${bit.y}`}
          x={bit.x - 6}
          y={bit.y - 2.5}
          width={12}
          height={5}
          rx={2.5}
          fill={tk(bit.c)}
          transform={`rotate(${bit.r} ${bit.x} ${bit.y})`}
        />
      ))}
      <circle cx={50} cy={50} r={12} fill={tk('page')} stroke={STROKE} strokeWidth={3} />
    </svg>
  );
}

export function Cherries({ className }: DoodleProps) {
  return (
    <svg viewBox='0 0 80 90' aria-hidden focusable='false' className={className}>
      <g stroke={STROKE} strokeWidth={3} strokeLinecap='round' strokeLinejoin='round'>
        <path d='M 24,58 C 28,36 40,18 54,8 M 54,8 C 54,28 56,44 54,58' fill='none' />
        <ellipse cx={64} cy={10} rx={10} ry={5} fill={tk('sage-400')} transform='rotate(-20 64 10)' />
        <circle cx={24} cy={68} r={14} fill={tk('rose-500')} />
        <circle cx={54} cy={70} r={14} fill={tk('rose-400')} />
        <path d='M 17,64 C 18,60 21,58 24,58 M 47,66 C 48,62 51,60 54,60' fill='none' stroke={tk('white')} strokeWidth={3} />
      </g>
    </svg>
  );
}

// Ngôi sao lấp lánh bốn cánh — hình nhỏ lấp chỗ trống giữa các hình lớn.
export function Sparkle({ className }: DoodleProps) {
  return (
    <svg viewBox='0 0 40 40' aria-hidden focusable='false' className={className}>
      <path
        d='M 20,3 C 22,14 26,18 37,20 C 26,22 22,26 20,37 C 18,26 14,22 3,20 C 14,18 18,14 20,3 Z'
        fill={tk('peach-500')}
        stroke={STROKE}
        strokeWidth={2.5}
        strokeLinejoin='round'
      />
    </svg>
  );
}

export function Heart({ className }: DoodleProps) {
  return (
    <svg viewBox='0 0 40 38' aria-hidden focusable='false' className={className}>
      <path
        d='M 20,34 C 4,23 2,13 8,7 C 13,3 18,5 20,10 C 22,5 27,3 32,7 C 38,13 36,23 20,34 Z'
        fill={tk('rose-300')}
        stroke={STROKE}
        strokeWidth={2.5}
        strokeLinejoin='round'
        transform='rotate(12 20 19)'
      />
    </svg>
  );
}
