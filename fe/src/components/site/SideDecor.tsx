// Hai lề trống của màn hình rất rộng (nội dung chỉ rộng tối đa max-w-page): rải đồ làm bánh
// cho trang bớt trống, cùng bộ hình với trang đăng nhập. Hình to (cây cán bột, tô trộn, bánh kem…)
// xen hình nhỏ (sao, tim, cốm) cho có nhịp. Mỗi cột rộng đúng bằng phần lề (lưới side-decor-grid),
// hình bám mép trái / phải / giữa cột nên lề rộng hẹp cỡ nào cũng không lấn vào nội dung.
// Đứng yên khi cuộn, nằm dưới mọi nội dung (header, dải màu, footer che lên được), không bấm được,
// trình đọc màn hình bỏ qua. Chỉ hiện từ 3xl, khi lề mỗi bên đủ chỗ.
import type { ComponentType } from 'react';

import {
  CakeSlice,
  Cherries,
  ChefHat,
  Cookie,
  Croissant,
  Cupcake,
  Donut,
  Egg,
  Heart,
  MixingBowl,
  RecipeCard,
  RollingPin,
  Sparkle,
  Sprinkles,
  Strawberry,
  Wheat,
  Whisk,
  WoodenSpoon,
} from '@/components/decor/BakingDoodles';

type Doodle = { Shape: ComponentType<{ className?: string }>; className: string };

// Vị trí theo % chiều cao màn hình (bỏ ~1/8 trên cùng cho header); kích thước to / vừa / nhỏ xen nhau.
const LEFT: Doodle[] = [
  { Shape: RollingPin, className: 'top-1/8 left-0 w-36' },
  { Shape: Sparkle, className: 'top-1/5 right-2 w-7' },
  { Shape: Cupcake, className: 'top-1/4 left-6 w-24' },
  { Shape: Heart, className: 'top-1/3 right-4 w-8' },
  { Shape: Croissant, className: 'top-2/5 right-0 w-32' },
  { Shape: Egg, className: 'top-1/2 left-2 w-10' },
  { Shape: Sparkle, className: 'top-11/20 left-1/2 w-5' },
  { Shape: MixingBowl, className: 'top-3/5 left-0 w-36' },
  { Shape: Cherries, className: 'top-3/4 right-2 w-14' },
  { Shape: WoodenSpoon, className: 'top-4/5 left-2 w-12' },
  { Shape: Sprinkles, className: 'top-7/8 right-4 w-16' },
];

const RIGHT: Doodle[] = [
  { Shape: ChefHat, className: 'top-1/8 left-0 w-24' },
  { Shape: Wheat, className: 'top-1/8 right-2 w-12' },
  { Shape: Sparkle, className: 'top-3/10 left-1/2 w-6' },
  { Shape: Whisk, className: 'top-1/3 left-2 w-14' },
  { Shape: Donut, className: 'top-1/3 right-0 w-20' },
  { Shape: Heart, className: 'top-1/2 left-4 w-7' },
  { Shape: Cookie, className: 'top-1/2 right-6 w-14' },
  { Shape: CakeSlice, className: 'top-3/5 left-0 w-36' },
  { Shape: RecipeCard, className: 'top-3/4 right-0 w-24' },
  { Shape: Sparkle, className: 'top-4/5 left-2 w-5' },
  { Shape: Sprinkles, className: 'top-5/6 left-0 w-20' },
  { Shape: Strawberry, className: 'top-7/8 right-2 w-12' },
];

function Column({ doodles }: Readonly<{ doodles: Doodle[] }>) {
  return (
    <div className='relative mx-6'>
      {doodles.map(({ Shape, className }) => (
        <Shape key={className} className={`absolute max-w-full ${className}`} />
      ))}
    </div>
  );
}

export default function SideDecor() {
  return (
    <div aria-hidden className='side-decor-grid pointer-events-none fixed inset-0 -z-10 hidden 3xl:grid'>
      <Column doodles={LEFT} />
      <div />
      <Column doodles={RIGHT} />
    </div>
  );
}
