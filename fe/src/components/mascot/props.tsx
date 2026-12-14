// Đồ Kiến cầm theo. Gốc toạ độ (0,0) là chỗ bàn tay nắm; vẽ cùng phong cách với thân
// (viền neutral-700 dày, màu token).
import type { ReactNode } from 'react';

import { INK, LINE, PEACH, PLUM, ROSE, SHINE, tk, url, type Ids } from './parts';
import type { MascotProp } from './types';

// Bánh kem trên đĩa: dời nguyên khối bánh của file gốc sao cho bàn tay (300,246) về (0,0).
function Cake({ ids }: { ids: Ids }) {
  return (
    <g transform='translate(-300 -246)'>
      <ellipse cx={302} cy={234} rx={33} ry={8.5} fill={tk('neutral-50')} stroke={LINE} strokeWidth={5.5} />
      <ellipse cx={302} cy={234} rx={25} ry={5} fill={tk('khaki-500')} opacity={0.88} />
      <path d='M 276,192 L 276,227 C 276,235 328,235 328,227 L 328,192 Z' fill={url(ids.peach)} />
      <g clipPath={url(ids.spongeClip)}>
        <path d='M 274,212 Q 302,218 330,212 L 330,218 Q 302,224 274,218 Z' fill={ROSE} />
        <rect x={315} y={190} width={16} height={48} fill={PLUM} opacity={0.1} />
      </g>
      <path d='M 276,192 L 276,227 C 276,235 328,235 328,227 L 328,192 Z' fill='none' stroke={LINE} strokeWidth={5.5} strokeLinejoin='round' />
      <path
        d='M 275,193 C 275,183 329,183 329,193 L 329,201 C 329,206 322,207 321,201 C 320,197 315,197 314,205 C 313,212 303,212 302,204 C 301,197 294,197 293,206 C 292,211 284,211 283,202 C 282,198 275,204 275,199 Z'
        fill={url(ids.frost)}
        stroke={LINE}
        strokeWidth={5.2}
        strokeLinejoin='round'
      />
      <ellipse cx={290} cy={190} rx={9} ry={2.8} fill={SHINE} opacity={0.9} />
      <path
        d='M 288,187 C 286,178 295,175 302,176 C 309,175 318,178 316,187 Q 302,191 288,187 Z'
        fill={url(ids.roseCream)}
        stroke={LINE}
        strokeWidth={4.5}
        strokeLinejoin='round'
      />
      <path d='M 307,168 C 314,158 326,158 325,168 C 324,174 313,174 307,168 Z' fill={tk('sage-500')} stroke={LINE} strokeWidth={4.5} strokeLinejoin='round' />
      <path d='M 311,168 Q 317,165 322,165' fill='none' stroke={PLUM} strokeWidth={2} strokeLinecap='round' opacity={0.65} />
      <path
        d='M 301,154 C 311,154 315,164 311,173 C 307,180 295,180 291,173 C 287,164 291,154 301,154 Z'
        fill={url(ids.berry)}
        stroke={LINE}
        strokeWidth={4.8}
        strokeLinejoin='round'
      />
      <circle cx={297} cy={167} r={1.2} fill={PEACH} />
      <circle cx={305} cy={166} r={1.2} fill={PEACH} />
      <circle cx={301} cy={172} r={1.2} fill={PEACH} />
      <ellipse cx={296} cy={160} rx={2.4} ry={3.8} transform='rotate(-16 296 160)' fill={SHINE} opacity={0.82} />
    </g>
  );
}

// Bát bột + phới: phới cắm từ tay xuống bát (bát nằm dưới, lệch phải).
function WhiskBowl() {
  return (
    <g>
      {/* Phới */}
      <path d='M -2,-4 L 8,26' stroke={tk('plum-700')} strokeWidth={7} strokeLinecap='round' />
      <ellipse cx={11} cy={36} rx={6} ry={12} transform='rotate(-18 11 36)' fill='none' stroke={LINE} strokeWidth={3.5} />
      <ellipse cx={11} cy={36} rx={2.5} ry={12} transform='rotate(-18 11 36)' fill='none' stroke={LINE} strokeWidth={3} />
      {/* Bát */}
      <path d='M -24,40 C -22,66 -4,78 16,78 C 36,78 54,66 56,40 Z' fill={tk('khaki-200')} stroke={LINE} strokeWidth={5.5} strokeLinejoin='round' />
      <ellipse cx={16} cy={40} rx={40} ry={9} fill={tk('peach-200')} stroke={LINE} strokeWidth={5} />
      <path d='M -8,58 Q 16,66 40,58' fill='none' stroke={PLUM} strokeWidth={2.5} strokeLinecap='round' opacity={0.35} />
      <ellipse cx={30} cy={38} rx={8} ry={2.5} fill={SHINE} opacity={0.7} />
    </g>
  );
}

// Kính lúp: cán từ tay chéo lên, mắt kính phía trên bên phải.
function Magnifier() {
  return (
    <g>
      <path d='M 0,0 L 14,-20' stroke={tk('plum-700')} strokeWidth={8} strokeLinecap='round' />
      <circle cx={26} cy={-38} r={19} fill={tk('info-50')} fillOpacity={0.75} stroke={LINE} strokeWidth={5.5} />
      <path d='M 16,-46 Q 20,-52 28,-53' fill='none' stroke={SHINE} strokeWidth={3.5} strokeLinecap='round' />
    </g>
  );
}

// Bản đồ giấy (cảnh 404): tờ giấy gấp, đường nét đứt hồng, dấu X.
function TreasureMap() {
  return (
    <g transform='rotate(-8)'>
      <path d='M -6,-46 L 16,-40 L 36,-48 L 56,-42 L 56,2 L 36,-4 L 16,4 L -6,-2 Z' fill={tk('peach-100')} stroke={LINE} strokeWidth={5} strokeLinejoin='round' />
      <path d='M 16,-40 L 16,4 M 36,-48 L 36,-4' stroke={tk('khaki-600')} strokeWidth={2} />
      <path d='M 2,-12 Q 14,-30 26,-20 T 46,-26' fill='none' stroke={ROSE} strokeWidth={3} strokeDasharray='4 4' strokeLinecap='round' />
      <path d='M 44,-34 L 50,-28 M 50,-34 L 44,-28' stroke={INK} strokeWidth={3} strokeLinecap='round' />
    </g>
  );
}

export function MascotPropShape({ prop, ids }: { prop: MascotProp; ids: Ids }): ReactNode {
  switch (prop) {
    case 'cake':
      return <Cake ids={ids} />;
    case 'whisk-bowl':
      return <WhiskBowl />;
    case 'magnifier':
      return <Magnifier />;
    case 'map':
      return <TreasureMap />;
    case 'none':
      return null;
  }
}
