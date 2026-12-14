import { type FocusEvent, type FormEvent, type ReactNode, useRef, useState } from 'react';

import Mascot from '@/components/mascot/Mascot';
import Breadcrumb, { type BreadcrumbItem } from '@/components/ui/Breadcrumb';
import Container from '@/components/ui/Container';

type RecipeSearchHeroProps = Readonly<{
  breadcrumb: BreadcrumbItem[];
  title: string;
  description?: ReactNode;
  children: ReactNode;
}>;

// Khoảng nghỉ tối thiểu giữa hai lần Kiến "lục lọi" khi người dùng gõ (không phản ứng mỗi phím).
const RUMMAGE_GAP_MS = 900;

// Dải peach đầu trang công thức: breadcrumb, tiêu đề, khung tìm kiếm và Kiến cầm kính lúp.
// Kiến nhìn theo ô từ khoá khi đang gõ và nghiêng đầu / gật gù lục lọi (giãn cách, không mỗi phím).
export default function RecipeSearchHero({
  breadcrumb,
  title,
  description,
  children,
}: RecipeSearchHeroProps) {
  const [reaction, setReaction] = useState<{ kind: 'tilt' | 'nod'; key: number }>({ kind: 'tilt', key: 0 });
  const [trackEl, setTrackEl] = useState<HTMLElement | null>(null);
  const lastRummage = useRef(0);

  function handleInput(event: FormEvent<HTMLDivElement>) {
    const target = event.target;
    if (!(target instanceof HTMLInputElement) || target.type !== 'search') return;
    const now = event.timeStamp;
    if (now - lastRummage.current < RUMMAGE_GAP_MS) return;
    lastRummage.current = now;
    setReaction((current) => ({ kind: current.kind === 'tilt' ? 'nod' : 'tilt', key: current.key + 1 }));
  }

  function handleFocus(event: FocusEvent<HTMLDivElement>) {
    const target = event.target;
    setTrackEl(target instanceof HTMLInputElement && target.type === 'search' ? target : null);
  }

  return (
    <section className='relative bg-highlight-soft/60'>
      <Container className='flex flex-col pt-3 pb-10 lg:pb-14'>
        <Breadcrumb items={breadcrumb} className='-ml-2' />
        <div className='mt-3 max-w-3xl pr-24 sm:pr-40 lg:mt-5'>
          <h1 className='font-heading text-h1 font-semibold text-primary-deep'>{title}</h1>
          {description && (
            <p className='mt-2 text-lead text-ink-muted'>{description}</p>
          )}
        </div>
        <div className='relative mt-6 lg:mt-8' onInput={handleInput} onFocus={handleFocus} onBlur={() => setTrackEl(null)}>
          <div aria-hidden className='pointer-events-none absolute right-3 bottom-full -mb-3 sm:right-8 lg:right-12'>
            <Mascot
              prop='magnifier'
              expression={trackEl ? 'happy' : 'smile'}
              track={trackEl}
              reaction={reaction.key ? reaction.kind : 'none'}
              reactionKey={reaction.key}
              size={150}
              className='h-auto w-22 sm:w-32 lg:w-42'
            />
          </div>
          {children}
        </div>
      </Container>
    </section>
  );
}
