import { AnimatePresence } from 'motion/react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';

import Mascot, { type MascotReaction } from '@/components/mascot/Mascot';
import MascotBubble from '@/components/mascot/MascotBubble';

import ChecklistCard from './ChecklistCard';

type Item = Readonly<{ label: string; imageUrl: string | null }>;

type PrepChecklistProps = Readonly<{
  ingredients: Item[];
  tools: Item[];
}>;

// Bong bóng "Đủ đồ rồi!" chỉ hiện ngắn rồi tự ẩn.
const BUBBLE_MS = 2200;

// Khu chuẩn bị (nằm ngang trên phần các bước): Nguyên liệu (2 cột) + Dụng cụ, có ô tick,
// Kiến nhỏ ngó qua mép thẻ.
// Mỗi lần tick Kiến gật đầu; tick đủ mọi mục thì nhảy lên và nói "Đủ đồ rồi!".
export default function PrepChecklist({ ingredients, tools }: PrepChecklistProps) {
  const t = useTranslations('community.recipeDetail.prep');
  const total = ingredients.length + tools.length;
  const [checked, setChecked] = useState(0);
  const [reaction, setReaction] = useState<{ kind: MascotReaction; key: number }>({ kind: 'none', key: 0 });
  const [bubble, setBubble] = useState(false);
  const bubbleTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(bubbleTimer.current), []);

  function handleToggle(isChecked: boolean) {
    const next = Math.max(0, Math.min(total, checked + (isChecked ? 1 : -1)));
    setChecked(next);
    if (!isChecked) return;
    const done = next === total;
    setReaction((current) => ({ kind: done ? 'jump' : 'nod', key: current.key + 1 }));
    if (done) {
      setBubble(true);
      window.clearTimeout(bubbleTimer.current);
      bubbleTimer.current = window.setTimeout(() => setBubble(false), BUBBLE_MS);
    }
  }

  const allDone = total > 0 && checked === total;

  return (
    <div className='relative flex flex-col gap-5 pt-16'>
      <div className='pointer-events-none absolute top-0 right-4 flex items-end gap-1'>
        <AnimatePresence>
          {bubble && (
            <MascotBubble side='right' className='mb-12'>
              {t('allSet')}
            </MascotBubble>
          )}
        </AnimatePresence>
        <Mascot
          expression={allDone ? 'star' : 'smile'}
          reaction={reaction.kind}
          reactionKey={reaction.key}
          size={72}
          className='h-auto w-18'
        />
      </div>
      <div className='grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]'>
        <ChecklistCard
          title={t('ingredients')}
          items={ingredients}
          emptyText={t('noIngredients')}
          onToggle={handleToggle}
          columns
        />
        <ChecklistCard title={t('tools')} items={tools} emptyText={t('noTools')} onToggle={handleToggle} />
      </div>
    </div>
  );
}
