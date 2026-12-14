import {
  ArrowRight,
  Bell,
  Bookmark,
  BookOpen,
  Cake,
  CalendarDays,
  Camera,
  Candy,
  ChartColumn,
  Check,
  ChefHat,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CircleAlert,
  CircleCheck,
  CircleHelp,
  CirclePlus,
  ClipboardList,
  Clock,
  Cookie,
  CookingPot,
  Copy,
  CopyPlus,
  Copyright,
  Croissant,
  EllipsisVertical,
  Eye,
  EyeOff,
  File,
  Flag,
  Flame,
  GalleryHorizontalEnd,
  Globe,
  GripVertical,
  HandPlatter,
  Heart,
  House,
  ImageIcon,
  Info,
  Leaf,
  Lightbulb,
  Link2,
  List,
  ListFilter,
  type LucideIcon,
  type LucideProps,
  LucideSend,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Minus,
  NotebookPen,
  Package,
  PackageCheck,
  Play,
  Plus,
  Printer,
  Repeat,
  Reply,
  RotateCcw,
  RotateCw,
  Search,
  Share2,
  ShieldAlert,
  ShoppingCart,
  Smartphone,
  Sparkles,
  SquarePen,
  SquareX,
  Star,
  Store,
  Summary,
  ThumbsUp,
  Timer,
  Trash2,
  TriangleAlert,
  Truck,
  UserRound,
  Users,
  Utensils,
  Wallet,
  Wheat,
  X,
} from 'lucide-react';
import { forwardRef } from 'react';

import { cn } from '@/lib/cn';

const TriangleLeft = forwardRef<SVGSVGElement, LucideProps>((props, ref) => (
  <svg
    xmlns='http://www.w3.org/2000/svg'
    aria-hidden='true'
    width='16'
    height='16'
    fill='currentColor'
    viewBox='0 0 16 16'
    ref={ref}
    {...props}
  >
    <path d='m3.86 8.753 5.482 4.796c.646.566 1.658.106 1.658-.753V3.204a1 1 0 0 0-1.659-.753l-5.48 4.796a1 1 0 0 0 0 1.506z' />
  </svg>
));
TriangleLeft.displayName = 'TriangleLeft';

// Bộ icon duy nhất của dự án: Lucide (https://lucide.dev/icons).
// Cần icon mới → import từ 'lucide-react' và thêm một dòng vào đây.
const ICONS = {
  'arrow-right': ArrowRight,
  bell: Bell,
  bookmark: Bookmark,
  'book-open': BookOpen,
  calendar: CalendarDays,
  chart: ChartColumn,
  camera: Camera,
  cart: ShoppingCart,
  check: Check,
  'chef-hat': ChefHat,
  'chevron-down': ChevronDown,
  'chevron-left': ChevronLeft,
  'chevron-right': ChevronRight,
  'chevron-up': ChevronUp,
  'circle-alert': CircleAlert,
  'circle-check': CircleCheck,
  clipboard: ClipboardList,
  clock: Clock,
  close: X,
  'cooking-pot': CookingPot,
  copy: Copy,
  'copy-plus': CopyPlus,
  copyright: Copyright,
  edit: SquarePen,
  'ellipsis-vertical': EllipsisVertical,
  eye: Eye,
  'eye-off': EyeOff,
  filter: ListFilter,
  file: File,
  flag: Flag,
  flame: Flame,
  gallery: GalleryHorizontalEnd,
  globe: Globe,
  'grip-vertical': GripVertical,
  'hand-platter': HandPlatter,
  heart: Heart,
  help: CircleHelp,
  home: House,
  image: ImageIcon,
  info: Info,
  lightbulb: Lightbulb,
  link: Link2,
  list: List,
  location: MapPin,
  mail: Mail,
  menu: Menu,
  message: MessageCircle,
  minus: Minus,
  notebook: NotebookPen,
  package: Package,
  'package-check': PackageCheck,
  play: Play,
  plus: Plus,
  'plus-circle': CirclePlus,
  printer: Printer,
  refresh: RotateCcw,
  repeat: Repeat,
  remove: SquareX,
  reply: Reply,
  search: Search,
  send: LucideSend,
  share: Share2,
  shield: ShieldAlert,
  smartphone: Smartphone,
  star: Star,
  store: Store,
  summary: Summary,
  'thumbs-up': ThumbsUp,
  timer: Timer,
  trash: Trash2,
  'triangle-alert': TriangleAlert,
  truck: Truck,
  'triangle-left': TriangleLeft,
  user: UserRound,
  users: Users,
  utensils: Utensils,
  wallet: Wallet,
  wheat: Wheat,
  // Chủ đề bánh ở trang chủ khu người dùng
  cake: Cake,
  candy: Candy,
  cookie: Cookie,
  croissant: Croissant,
  leaf: Leaf,
  sparkles: Sparkles,
  'rotate-ccw': RotateCcw,
  'rotate-cw': RotateCw,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof ICONS;

export const ICON_NAMES = Object.keys(ICONS) as IconName[];

type IconProps = Omit<LucideProps, 'ref'> & {
  name: IconName;
  // Có label → icon mang nghĩa (role=img). Không có → Lucide tự đặt aria-hidden.
  label?: string;
};

// Icon nét mảnh theo màu chữ hiện tại (currentColor). Cỡ đặt qua className (mặc định size-5).
export default function Icon({
  name,
  label,
  className,
  strokeWidth = 1.75,
  ...props
}: IconProps) {
  const Component = ICONS[name];
  const a11y = label ? { role: 'img', 'aria-label': label } : {};
  return (
    <Component
      strokeWidth={strokeWidth}
      className={cn('shrink-0', className ?? 'size-5')}
      {...a11y}
      {...props}
    />
  );
}
