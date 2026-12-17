// Bộ phận SVG của Kiến Thợ, chuyển từ docs/mascot/kien-tho.svg.
// Mọi màu là token của design system (var(--color-…)); toạ độ giữ nguyên hệ 400×400 của file gốc.
import type { MascotIdName } from './ids';
import type { MascotExpression } from './types';

export type Ids = Record<MascotIdName, string>;

// Token màu dùng trong SVG.
export const tk = (name: string) => `var(--color-${name})`;
export const url = (id: string) => `url(#${id})`;

export const INK = tk('neutral-900');
export const LINE = tk('neutral-700');
export const PLUM = tk('plum-500');
export const PEACH = tk('peach-500');
export const ROSE = tk('rose-500');
export const SHINE = tk('white');

// Nét viền dày của nhân vật.
export const OUTLINE = {
  stroke: LINE,
  strokeWidth: 6.5,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

// ---- Hình dạng gốc --------------------------------------------------------
export const PATH = {
  head: 'M 196,112 C 242,112 266,136 266,170 C 266,204 240,224 196,224 C 152,224 126,204 126,170 C 126,136 150,112 196,112 Z',
  hatPuff:
    'M 155,116 C 142,108 140,86 156,78 C 162,62 184,56 198,62 C 214,56 234,64 238,80 C 252,88 248,108 235,116 Z',
  hatBand: 'M 156,110 Q 196,104 234,110 L 232,126 Q 196,120 158,126 Z',
  antennaLeft: 'M 152,122 C 140,98 130,86 116,82',
  antennaRight: 'M 240,122 C 252,98 262,86 276,82',
  gaster: 'M 156,250 C 132,238 102,250 98,274 C 94,296 118,312 146,304 C 162,299 168,266 156,250 Z',
  torso: 'M 164,220 Q 196,226 228,220 C 242,244 252,276 248,300 Q 196,314 144,300 C 140,276 150,244 164,220 Z',
  footLeft: 'M 156,300 C 150,318 154,332 169,332 C 182,332 186,318 180,304',
  footRight: 'M 212,304 C 206,318 210,332 223,332 C 238,332 242,318 236,300',
  // Tay vẫy và tay đỡ bánh nguyên bản (dùng cho tư thế wave)
  waveArm: 'M 154,234 C 130,232 110,218 104,186 C 101,172 84,174 86,190 C 90,224 114,248 150,252',
  holdArm: 'M 238,236 C 258,242 276,242 294,238 C 306,238 308,249 296,254 C 280,259 258,258 240,250',
} as const;

// Vai trái / phải (toạ độ gốc)
export const SHOULDER = { left: { x: 152, y: 243 }, right: { x: 239, y: 243 } } as const;
// Khoảng cách vai → giữa bàn tay của tay chung, theo độ dài k
export const pawReach = (k = 1) => 52 * k + 5;

// Tay chung: vai ở (0,0), duỗi theo trục x dương, bàn tay ở khoảng x = 58·k.
// Kéo dài phần cánh tay, giữ nguyên hình bàn tay.
export function armPath(k = 1) {
  const f = (x: number) => (x <= 52 ? x * k : x + 52 * (k - 1));
  const p = (x: number, y: number) => `${f(x).toFixed(1)},${y}`;
  return `M ${p(-2, -9)} C ${p(18, -11)} ${p(38, -12)} ${p(52, -11)} C ${p(65, -11)} ${p(67, 10)} ${p(53, 11)} C ${p(38, 12)} ${p(18, 11)} ${p(-2, 9)}`;
}

// ---- Defs -----------------------------------------------------------------
export function MascotDefs({ ids }: { ids: Ids }) {
  const plumStops = (
    <>
      <stop offset='0%' stopColor={tk('plum-400')} />
      <stop offset='55%' stopColor={PLUM} />
      <stop offset='100%' stopColor={tk('plum-600')} />
    </>
  );
  const creamStops = (
    <>
      <stop offset='0%' stopColor={SHINE} />
      <stop offset='70%' stopColor={tk('neutral-50')} />
      <stop offset='100%' stopColor={tk('neutral-200')} />
    </>
  );
  return (
    <defs>
      <radialGradient id={ids.head} cx='40%' cy='28%' r='72%' fx='36%' fy='24%'>
        {plumStops}
      </radialGradient>
      <radialGradient id={ids.gaster} cx='38%' cy='30%' r='70%'>
        {plumStops}
      </radialGradient>
      <radialGradient id={ids.limb} cx='40%' cy='30%' r='72%'>
        {plumStops}
      </radialGradient>
      <linearGradient id={ids.hat} x1='25%' y1='0%' x2='75%' y2='100%'>
        {creamStops}
      </linearGradient>
      <linearGradient id={ids.frost} x1='0%' y1='0%' x2='0%' y2='100%'>
        {creamStops}
      </linearGradient>
      <linearGradient id={ids.apron} x1='30%' y1='0%' x2='70%' y2='100%'>
        <stop offset='0%' stopColor={tk('sage-300')} />
        <stop offset='55%' stopColor={tk('sage-500')} />
        <stop offset='100%' stopColor={tk('sage-600')} />
      </linearGradient>
      <linearGradient id={ids.peach} x1='0%' y1='0%' x2='0%' y2='100%'>
        <stop offset='0%' stopColor={tk('peach-300')} />
        <stop offset='60%' stopColor={PEACH} />
        <stop offset='100%' stopColor={tk('peach-600')} />
      </linearGradient>
      <radialGradient id={ids.cheek} cx='50%' cy='50%' r='50%'>
        <stop offset='0%' stopColor={ROSE} stopOpacity='0.92' />
        <stop offset='70%' stopColor={ROSE} stopOpacity='0.7' />
        <stop offset='100%' stopColor={ROSE} stopOpacity='0' />
      </radialGradient>
      <linearGradient id={ids.berry} x1='20%' y1='0%' x2='80%' y2='100%'>
        <stop offset='0%' stopColor={ROSE} />
        <stop offset='48%' stopColor={tk('danger-400')} />
        <stop offset='100%' stopColor={tk('danger-500')} />
      </linearGradient>
      <linearGradient id={ids.roseCream} x1='20%' y1='0%' x2='80%' y2='100%'>
        <stop offset='0%' stopColor={tk('rose-300')} />
        <stop offset='60%' stopColor={ROSE} />
        <stop offset='100%' stopColor={tk('rose-600')} />
      </linearGradient>
      <clipPath id={ids.headClip}>
        <path d={PATH.head} />
      </clipPath>
      <clipPath id={ids.gasterClip}>
        <path d={PATH.gaster} />
      </clipPath>
      <clipPath id={ids.apronClip}>
        <path d={PATH.torso} />
      </clipPath>
      <clipPath id={ids.bandClip}>
        <path d={PATH.hatBand} />
      </clipPath>
      <clipPath id={ids.spongeClip}>
        <path d='M 276,192 L 276,227 C 276,235 328,235 328,227 L 328,192 Z' />
      </clipPath>
    </defs>
  );
}

// ---- Thân ------------------------------------------------------------------
export function Gaster({ ids }: { ids: Ids }) {
  return (
    <g>
      <path d={PATH.gaster} fill={url(ids.gaster)} />
      <g clipPath={url(ids.gasterClip)}>
        <path d='M 118,242 Q 112,276 124,310' fill='none' stroke={PEACH} strokeWidth={7} strokeLinecap='round' opacity={0.52} />
        <path d='M 136,244 Q 130,278 140,310' fill='none' stroke={PEACH} strokeWidth={6} strokeLinecap='round' opacity={0.42} />
        <ellipse cx={122} cy={264} rx={14} ry={8} transform='rotate(-18 122 264)' fill={PEACH} opacity={0.28} />
      </g>
      <path d={PATH.gaster} fill='none' {...OUTLINE} />
    </g>
  );
}

export function Feet({ ids }: { ids: Ids }) {
  return (
    <g>
      <path d={PATH.footLeft} fill={url(ids.limb)} {...OUTLINE} />
      <path d={PATH.footRight} fill={url(ids.limb)} {...OUTLINE} />
      <ellipse cx={166} cy={319} rx={5} ry={3.5} fill={PEACH} opacity={0.35} />
      <ellipse cx={222} cy={319} rx={5} ry={3.5} fill={PEACH} opacity={0.35} />
    </g>
  );
}

export function Torso({ ids }: { ids: Ids }) {
  return (
    <g>
      <path d='M 164,224 L 154,214' fill='none' stroke={LINE} strokeWidth={6} strokeLinecap='round' />
      <path d='M 228,224 L 238,214' fill='none' stroke={LINE} strokeWidth={6} strokeLinecap='round' />
      <path d={PATH.torso} fill={url(ids.apron)} />
      <g clipPath={url(ids.apronClip)}>
        <ellipse cx={184} cy={236} rx={28} ry={11} fill={tk('neutral-50')} opacity={0.45} />
        <path d='M 140,288 Q 196,304 252,288 L 252,318 L 140,318 Z' fill={PLUM} opacity={0.14} />
      </g>
      <path d={PATH.torso} fill='none' {...OUTLINE} />
      <path
        d='M 171,254 L 221,254 L 221,274 C 221,289 208,294 196,294 C 184,294 171,289 171,274 Z'
        fill={url(ids.peach)}
        stroke={LINE}
        strokeWidth={5.5}
        strokeLinejoin='round'
      />
      <path d='M 177,261 L 215,261' fill='none' stroke={PLUM} strokeWidth={2.5} strokeDasharray='4 4' strokeLinecap='round' opacity={0.55} />
      <path
        d='M 196,282 C 196,282 187,276 187,271 C 187,268 190,266 193,267 C 194.5,267.5 195.5,269 196,270 C 196.5,269 197.5,267.5 199,267 C 202,266 205,268 205,271 C 205,276 196,282 196,282 Z'
        fill={ROSE}
        stroke={PLUM}
        strokeWidth={2.2}
        strokeLinejoin='round'
      />
    </g>
  );
}

// Râu: mỗi bên quay quanh gốc râu trên đầu (để rung).
export const ANTENNA_ROOT = { left: { x: 152, y: 122 }, right: { x: 240, y: 122 } } as const;

export function Antenna({ side }: { side: 'left' | 'right' }) {
  const left = side === 'left';
  const tip = left ? { x: 112, y: 82 } : { x: 280, y: 82 };
  return (
    <g>
      <path d={left ? PATH.antennaLeft : PATH.antennaRight} fill='none' stroke={LINE} strokeWidth={6} strokeLinecap='round' />
      <circle cx={tip.x} cy={tip.y} r={10} fill={ROSE} stroke={LINE} strokeWidth={5.5} />
      <circle cx={tip.x - 3} cy={tip.y - 4} r={3.2} fill={PEACH} />
    </g>
  );
}

export function Head({ ids }: { ids: Ids }) {
  return (
    <g>
      <path d={PATH.head} fill={url(ids.head)} />
      <g clipPath={url(ids.headClip)}>
        <ellipse cx={164} cy={138} rx={34} ry={15} transform='rotate(-16 164 138)' fill={PEACH} opacity={0.28} />
        <ellipse cx={144} cy={148} rx={14} ry={7} transform='rotate(-24 144 148)' fill={tk('neutral-50')} opacity={0.24} />
        <path d='M 126,196 Q 196,226 266,196 L 266,230 L 126,230 Z' fill={LINE} opacity={0.2} />
      </g>
      <path d={PATH.head} fill='none' {...OUTLINE} />
    </g>
  );
}

export function Hat({ ids }: { ids: Ids }) {
  return (
    <g>
      <path d={PATH.hatPuff} fill={url(ids.hat)} stroke={LINE} strokeWidth={6} strokeLinejoin='round' />
      <path d='M 176,105 Q 174,86 180,74' fill='none' stroke={PLUM} strokeWidth={3.5} strokeLinecap='round' opacity={0.45} />
      <path d='M 214,105 Q 216,86 210,74' fill='none' stroke={PLUM} strokeWidth={3.5} strokeLinecap='round' opacity={0.45} />
      <ellipse cx={174} cy={70} rx={10} ry={5} transform='rotate(-18 174 70)' fill={SHINE} opacity={0.85} />
      <path d={PATH.hatBand} fill={tk('neutral-50')} />
      <g clipPath={url(ids.bandClip)}>
        <path d='M 155,119 Q 196,113 236,119 L 236,127 L 155,127 Z' fill={ROSE} />
      </g>
      <path d={PATH.hatBand} fill='none' stroke={LINE} strokeWidth={6} strokeLinejoin='round' />
    </g>
  );
}

// ---- Tay -------------------------------------------------------------------
// Tay chung vẽ ở hệ toạ độ vai; `length` kéo dài theo trục x.
export function Arm({ ids, length = 1 }: { ids: Ids; length?: number }) {
  return (
    <g>
      <path d={armPath(length)} fill={url(ids.limb)} {...OUTLINE} />
      <ellipse cx={52 * length + 5} cy={0} rx={3.5} ry={5} fill={PEACH} opacity={0.4} />
    </g>
  );
}

export function WaveArm({ ids }: { ids: Ids }) {
  return (
    <g>
      <path d={PATH.waveArm} fill={url(ids.limb)} {...OUTLINE} />
      <ellipse cx={95} cy={186} rx={4.5} ry={7} transform='rotate(-14 95 186)' fill={PEACH} opacity={0.42} />
    </g>
  );
}

export function HoldArm({ ids }: { ids: Ids }) {
  return (
    <g>
      <path d={PATH.holdArm} fill={url(ids.limb)} {...OUTLINE} />
      <ellipse cx={294} cy={247} rx={5} ry={3.2} fill={PEACH} opacity={0.38} />
    </g>
  );
}

// ---- Mặt -------------------------------------------------------------------
export const EYE = { left: { x: 163, y: 168 }, right: { x: 229, y: 168 } } as const;

function OpenEye({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <ellipse cx={0} cy={0} rx={13.5} ry={15.5} fill={INK} />
      <path d='M -9,6 Q 0,14 9,6 Q 0,10 -9,6 Z' fill={tk('plum-400')} />
      <circle cx={-5} cy={-7} r={5} fill={SHINE} />
      <circle cx={5} cy={4} r={2.3} fill={SHINE} />
    </g>
  );
}

// Mắt nhắm: cong xuống (ngủ, chớp) hoặc cong lên (cười híp ^ ^)
function ArcEye({ x, y, up }: { x: number; y: number; up: boolean }) {
  const d = up ? `M ${x - 11},${y + 4} Q ${x},${y - 10} ${x + 11},${y + 4}` : `M ${x - 11},${y - 2} Q ${x},${y + 10} ${x + 11},${y - 2}`;
  return <path d={d} fill='none' stroke={INK} strokeWidth={5} strokeLinecap='round' />;
}

function StarEye({ x, y }: { x: number; y: number }) {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 === 0 ? 15 : 6.5;
    const a = (Math.PI / 5) * i - Math.PI / 2;
    return `${(x + r * Math.cos(a)).toFixed(1)},${(y + r * Math.sin(a)).toFixed(1)}`;
  }).join(' ');
  return (
    <g>
      <polygon points={pts} fill={ROSE} stroke={INK} strokeWidth={3} strokeLinejoin='round' />
      <circle cx={x - 3} cy={y - 4} r={2.4} fill={SHINE} />
    </g>
  );
}

export type EyeState = 'open' | 'closed' | 'happy' | 'star';

export function eyeStateFor(expression: MascotExpression, blinking: boolean): EyeState {
  if (expression === 'closed') return 'closed';
  if (expression === 'happy') return 'happy';
  if (expression === 'star') return 'star';
  return blinking ? 'closed' : 'open';
}

export function Eyes({
  state,
  pupil,
  wide = false,
}: {
  state: EyeState;
  pupil: { x: number; y: number };
  wide?: boolean;
}) {
  return (
    <g>
      {(['left', 'right'] as const).map((side) => {
        const { x, y } = EYE[side];
        if (state === 'closed') return <ArcEye key={side} x={x} y={y} up={false} />;
        if (state === 'happy') return <ArcEye key={side} x={x} y={y} up />;
        if (state === 'star') return <StarEye key={side} x={x} y={y} />;
        return <OpenEye key={side} x={x + pupil.x} y={y + pupil.y} scale={wide ? 1.1 : 1} />;
      })}
    </g>
  );
}

// Lông mày (màu peach như bản gốc). Mỗi biểu cảm một kiểu.
const BROWS: Record<MascotExpression, [string, string]> = {
  smile: ['M 154,145 Q 163,139 172,144', 'M 220,144 Q 229,139 238,145'],
  happy: ['M 154,143 Q 163,136 172,142', 'M 220,142 Q 229,136 238,143'],
  closed: ['M 154,147 Q 163,143 172,147', 'M 220,147 Q 229,143 238,147'],
  star: ['M 154,141 Q 163,134 172,140', 'M 220,140 Q 229,134 238,141'],
  surprised: ['M 154,137 Q 163,129 172,135', 'M 220,135 Q 229,129 238,137'],
  sad: ['M 154,146 Q 164,143 173,138', 'M 219,138 Q 228,143 238,146'],
  worried: ['M 154,144 Q 164,142 173,136', 'M 219,136 Q 228,142 238,144'],
};

export function Brows({ expression }: { expression: MascotExpression }) {
  const [l, r] = BROWS[expression];
  return (
    <g fill='none' stroke={PEACH} strokeWidth={4.2} strokeLinecap='round' opacity={0.88}>
      <path d={l} />
      <path d={r} />
    </g>
  );
}

export function Cheeks({ ids, strong }: { ids: Ids; strong: boolean }) {
  return (
    <g opacity={strong ? 1 : 0.85}>
      <ellipse cx={144} cy={190} rx={16} ry={10} fill={url(ids.cheek)} />
      <ellipse cx={248} cy={190} rx={16} ry={10} fill={url(ids.cheek)} />
    </g>
  );
}

export function Mouth({ expression }: { expression: MascotExpression }) {
  switch (expression) {
    case 'smile':
    case 'happy':
    case 'star':
      // Miệng cười há, lưỡi hồng (bản gốc)
      return (
        <g>
          <path
            d='M 182,182 Q 196,185 210,182 C 210,199 203,204 196,204 C 189,204 182,199 182,182 Z'
            fill={LINE}
            stroke={INK}
            strokeWidth={4.5}
            strokeLinecap='round'
            strokeLinejoin='round'
          />
          <path d='M 186,195 Q 196,190 206,195 C 203,201 199,202 196,202 C 193,202 189,201 186,195 Z' fill={ROSE} />
        </g>
      );
    case 'closed':
      return <path d='M 186,188 Q 196,196 206,188' fill='none' stroke={INK} strokeWidth={4.5} strokeLinecap='round' />;
    case 'surprised':
      return <ellipse cx={196} cy={193} rx={7} ry={9} fill={LINE} stroke={INK} strokeWidth={4.5} />;
    case 'sad':
      return <path d='M 185,198 Q 196,188 207,198' fill='none' stroke={INK} strokeWidth={4.5} strokeLinecap='round' />;
    case 'worried':
      return (
        <path d='M 184,195 Q 189,190 194,195 Q 199,200 204,195 Q 207,192 209,194' fill='none' stroke={INK} strokeWidth={4.5} strokeLinecap='round' />
      );
  }
}

// Giọt mồ hôi (lo lắng)
export function Sweat() {
  return (
    <path
      d='M 256,132 C 252,140 250,146 254,150 C 258,154 264,150 263,144 C 262,140 259,136 256,132 Z'
      fill={tk('info-200')}
      stroke={LINE}
      strokeWidth={3}
      strokeLinejoin='round'
    />
  );
}
