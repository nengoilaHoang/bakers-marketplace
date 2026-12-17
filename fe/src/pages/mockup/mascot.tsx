import { MotionConfig } from 'motion/react';
import { useState, type ReactNode } from 'react';

import Mascot, { type MascotReaction } from '@/components/mascot/Mascot';
import MotionProvider from '@/components/mascot/MotionProvider';
import type { MascotExpression, MascotPose, MascotProp } from '@/components/mascot/types';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Switch from '@/components/ui/Switch';
import ThemeRoot from '@/components/ui/ThemeRoot';
import type { Toast } from '@/components/ui/ToastContainer';
import { toastStore } from '@/hooks/toastStore';

const POSES: MascotPose[] = ['idle', 'wave', 'point', 'cover-eyes', 'peek', 'cheer', 'scratch', 'sleep'];
const EXPRESSIONS: MascotExpression[] = ['smile', 'happy', 'surprised', 'sad', 'worried', 'star', 'closed'];
const PROPS: MascotProp[] = ['cake', 'whisk-bowl', 'magnifier', 'map'];
const REACTIONS: MascotReaction[] = ['nod', 'tilt', 'hop', 'jump', 'shake', 'giggle', 'wave-once'];
const TOASTS: { type: Toast['type']; label: string; message: string }[] = [
  { type: 'success', label: 'Thử toast thành công', message: 'Đã lưu công thức vào sổ tay.' },
  { type: 'info', label: 'Thử toast thông tin', message: 'Đơn hàng đang được tiệm chuẩn bị.' },
  { type: 'warning', label: 'Thử toast cảnh báo', message: 'Sản phẩm này chỉ còn 2 cái.' },
  { type: 'error', label: 'Thử toast lỗi', message: 'Không gửi được bình luận, thử lại nhé.' },
];

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className='flex flex-col gap-4 rounded-card bg-card p-6 shadow-rest'>
      <h2 className='font-heading text-h5'>{title}</h2>
      {children}
    </section>
  );
}

function Cell({ label, children }: { label: string; children: ReactNode }) {
  return (
    <figure className='flex flex-col items-center gap-1'>
      {children}
      <figcaption className='text-body-sm text-ink-muted'>{label}</figcaption>
    </figure>
  );
}

// Trang duyệt linh vật Kiến Thợ: tư thế, biểu cảm, đồ cầm, phản ứng, mắt nhìn theo.
export default function MockupMascotPage() {
  const [pose, setPose] = useState<MascotPose>('wave');
  const [reaction, setReaction] = useState<MascotReaction>('none');
  const [reactionKey, setReactionKey] = useState(0);
  const [reduce, setReduce] = useState(false);
  const [field, setField] = useState<HTMLInputElement | null>(null);

  const play = (r: MascotReaction) => {
    setReaction(r);
    setReactionKey((k) => k + 1);
  };

  return (
    <MotionProvider>
      <MotionConfig reducedMotion={reduce ? 'always' : 'user'}>
        <ThemeRoot theme='site'>
          <main className='mx-auto flex max-w-6xl flex-col gap-6 p-6'>
            <h1 className='font-heading text-h3'>Kiến Thợ</h1>
            <label className='flex items-center gap-3 text-body-sm'>
              <Switch checked={reduce} onChange={setReduce} />
              Mô phỏng giảm chuyển động
            </label>

            <Panel title='Phản ứng'>
              <div className='flex flex-wrap items-end gap-6'>
                <Mascot pose={pose} reaction={reaction} reactionKey={reactionKey} size={200} />
                <div className='flex flex-col gap-3'>
                  <div className='flex flex-wrap gap-2'>
                    {REACTIONS.map((r) => (
                      <Button key={r} variant='outline' size='sm' onClick={() => play(r)}>
                        {r}
                      </Button>
                    ))}
                  </div>
                  <div className='flex flex-wrap gap-2'>
                    {POSES.map((p) => (
                      <Button key={p} variant={p === pose ? 'primary' : 'ghost'} size='sm' onClick={() => setPose(p)}>
                        {p}
                      </Button>
                    ))}
                  </div>
                </div>
              </div>
            </Panel>

            <Panel title='Mắt nhìn theo'>
              <div className='flex flex-wrap items-center gap-10'>
                <Cell label='Theo chuột'>
                  <Mascot track='pointer' size={140} />
                </Cell>
                <div className='flex items-center gap-4'>
                  <Mascot track={field} size={140} />
                  <Input ref={setField} placeholder='Gõ thử vào đây' size='lg' className='w-72' />
                </div>
              </div>
            </Panel>

            <Panel title='Tư thế'>
              <div className='flex flex-wrap gap-4'>
                {POSES.map((p) => (
                  <Cell key={p} label={p}>
                    <Mascot pose={p} size={120} />
                  </Cell>
                ))}
              </div>
            </Panel>

            <Panel title='Biểu cảm'>
              <div className='flex flex-wrap gap-4'>
                {EXPRESSIONS.map((e) => (
                  <Cell key={e} label={e}>
                    <Mascot expression={e} size={120} />
                  </Cell>
                ))}
              </div>
            </Panel>

            <Panel title='Đồ cầm theo'>
              <div className='flex flex-wrap gap-4'>
                {PROPS.map((p) => (
                  <Cell key={p} label={p}>
                    <div className='flex'>
                      <Mascot pose='wave' prop={p} size={120} />
                      <Mascot pose='point' prop={p} size={120} />
                    </div>
                  </Cell>
                ))}
              </div>
            </Panel>

            <Panel title='Toast'>
              <div className='flex flex-wrap gap-2'>
                {TOASTS.map((t) => (
                  <Button
                    key={t.type}
                    variant='outline'
                    size='sm'
                    data-toast={t.type}
                    onClick={() => toastStore.addToast({ type: t.type, message: t.message })}
                  >
                    {t.label}
                  </Button>
                ))}
              </div>
            </Panel>
          </main>
        </ThemeRoot>
      </MotionConfig>
    </MotionProvider>
  );
}
