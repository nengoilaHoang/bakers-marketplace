// Đồ Kiến cầm riêng cho trang công thức (truyền vào `holding` của <Mascot>).
// Gốc toạ độ (0,0) là bàn tay; viền neutral-700 dày như thân Kiến; chỉ dùng màu token.

const tk = (name: string) => `var(--color-${name})`;
const LINE = tk('neutral-700');
const SHINE = tk('white');

// Nồi trống bị lật nghiêng cho thấy lòng nồi rỗng (tìm không ra công thức).
export function EmptyPot() {
  return (
    <g transform='rotate(-20) scale(1.3)'>
      {/* Cán nồi trong tay */}
      <rect x={-8} y={-6} width={22} height={12} rx={6} fill={tk('plum-700')} stroke={LINE} strokeWidth={4} />
      {/* Thân nồi */}
      <path
        d='M 14,-26 L 78,-26 L 74,20 C 73,32 19,32 18,20 Z'
        fill={tk('neutral-300')}
        stroke={LINE}
        strokeWidth={5.5}
        strokeLinejoin='round'
      />
      <path d='M 24,-12 L 24,16' stroke={SHINE} strokeWidth={4} strokeLinecap='round' opacity={0.75} />
      {/* Miệng nồi: lòng nồi tối, trống trơn */}
      <ellipse cx={46} cy={-26} rx={36} ry={9} fill={tk('neutral-600')} stroke={LINE} strokeWidth={5} />
      <ellipse cx={46} cy={-24} rx={26} ry={4.5} fill={tk('neutral-800')} opacity={0.7} />
      {/* Quai bên kia */}
      <path d='M 77,-10 C 90,-10 90,6 76,6' fill='none' stroke={LINE} strokeWidth={5} strokeLinecap='round' />
      {/* Vài vệt bụi bay ra: trống thật */}
      <path d='M 58,-48 Q 62,-56 70,-58' fill='none' stroke={LINE} strokeWidth={3} strokeLinecap='round' opacity={0.45} />
      <path d='M 40,-50 Q 40,-60 46,-64' fill='none' stroke={LINE} strokeWidth={3} strokeLinecap='round' opacity={0.35} />
    </g>
  );
}

// Xe đẩy đi chợ chở túi bột và phới (mục "Mua nguyên liệu & dụng cụ").
export function ShoppingCart() {
  return (
    <g>
      {/* Tay cầm + khung */}
      <path d='M -6,0 L 8,0' stroke={tk('plum-700')} strokeWidth={8} strokeLinecap='round' />
      <path d='M 6,0 L 18,46 L 74,46' fill='none' stroke={LINE} strokeWidth={5} strokeLinecap='round' strokeLinejoin='round' />
      {/* Đồ trong giỏ */}
      <path d='M 26,12 L 28,-14 C 29,-20 47,-20 48,-14 L 50,12 Z' fill={tk('khaki-200')} stroke={LINE} strokeWidth={4.5} strokeLinejoin='round' />
      <path d='M 31,-4 L 45,-4' stroke={tk('rose-500')} strokeWidth={3.5} strokeLinecap='round' />
      <path d='M 56,12 L 64,-22' stroke={tk('plum-700')} strokeWidth={5} strokeLinecap='round' />
      <ellipse cx={66} cy={-30} rx={6} ry={10} transform='rotate(14 66 -30)' fill='none' stroke={LINE} strokeWidth={3.5} />
      {/* Giỏ */}
      <path
        d='M 12,8 L 84,8 L 76,40 L 20,40 Z'
        fill={tk('peach-500')}
        stroke={LINE}
        strokeWidth={5.5}
        strokeLinejoin='round'
      />
      <path d='M 36,12 L 38,36 M 58,12 L 56,36 M 16,24 L 80,24' stroke={LINE} strokeWidth={2.5} opacity={0.4} strokeLinecap='round' />
      {/* Bánh xe */}
      <circle cx={28} cy={58} r={8} fill={tk('plum-500')} stroke={LINE} strokeWidth={4.5} />
      <circle cx={66} cy={58} r={8} fill={tk('plum-500')} stroke={LINE} strokeWidth={4.5} />
      <circle cx={28} cy={58} r={2} fill={SHINE} />
      <circle cx={66} cy={58} r={2} fill={SHINE} />
    </g>
  );
}
