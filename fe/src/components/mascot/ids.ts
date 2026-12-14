// Id cho gradient / clipPath của một kiến. Mỗi <Mascot> có prefix riêng (từ useId)
// để nhiều kiến trên cùng trang không dùng nhầm defs của nhau.
const NAMES = [
  'head',
  'gaster',
  'limb',
  'hat',
  'apron',
  'peach',
  'cheek',
  'berry',
  'frost',
  'roseCream',
  'headClip',
  'gasterClip',
  'apronClip',
  'bandClip',
  'spongeClip',
] as const;

export type MascotIdName = (typeof NAMES)[number];

export function mascotIds(prefix: string): Record<MascotIdName, string> {
  const safe = prefix.replace(/[^\w-]/g, '');
  return Object.fromEntries(NAMES.map((name) => [name, `kien-${safe}-${name}`])) as Record<
    MascotIdName,
    string
  >;
}
