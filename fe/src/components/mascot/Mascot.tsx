import { AnimatePresence, m, useAnimationControls, useReducedMotionConfig, type LegacyAnimationControls as AnimationControls } from 'motion/react';
import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type ComponentProps, type ReactNode, type Ref } from 'react';

import { cn } from '@/lib/cn';

import { type Fidget, nextFidgetDelay, pickFidget } from './fidget';
import { mascotIds } from './ids';
import {
  ANTENNA_ROOT,
  Antenna,
  Arm,
  Brows,
  Cheeks,
  Eyes,
  eyeStateFor,
  Feet,
  Gaster,
  Hat,
  Head,
  HoldArm,
  INK,
  MascotDefs,
  Mouth,
  pawReach,
  SHOULDER,
  Sweat,
  Torso,
  WaveArm,
  type Ids,
} from './parts';
import { MascotPropShape } from './props';
import { SPRINGS } from './springs';
import type { LookAt, MascotExpression, MascotPose, MascotProp } from './types';
import { useBlink } from './useBlink';
import { useEyeTarget } from './useEyeTarget';
import { usePageVisible } from './usePageVisible';

// Cách đặt từng tay theo tư thế. angle: độ, 0 = ngang ra ngoài, dương = giơ lên.
type ArmSpec = { kind: 'wave' } | { kind: 'hold' } | { kind: 'generic'; angle: number; length?: number };

type PoseSpec = { left: ArmSpec; right: ArmSpec; armsInFront?: boolean; headTilt?: number };

const DOWN: ArmSpec = { kind: 'generic', angle: -62 };
const OVER_EYES: ArmSpec = { kind: 'generic', angle: 98, length: 1.36 };

export const POSES: Record<MascotPose, PoseSpec> = {
  idle: { left: DOWN, right: DOWN },
  wave: { left: { kind: 'wave' }, right: DOWN },
  point: { left: DOWN, right: { kind: 'generic', angle: 10, length: 1.15 } },
  'cover-eyes': { left: OVER_EYES, right: OVER_EYES, armsInFront: true },
  peek: { left: OVER_EYES, right: { kind: 'generic', angle: 55 }, armsInFront: true },
  cheer: { left: { kind: 'generic', angle: 62, length: 1.1 }, right: { kind: 'generic', angle: 62, length: 1.1 } },
  scratch: { left: DOWN, right: { kind: 'generic', angle: 66, length: 1.5 }, armsInFront: true, headTilt: -6 },
  sleep: { left: { kind: 'generic', angle: -72 }, right: { kind: 'generic', angle: -72 }, headTilt: 8 },
};

export type MascotReaction = 'none' | 'nod' | 'tilt' | 'hop' | 'jump' | 'shake' | 'giggle' | 'wave-once';

// Khung chỉ lấy đầu (gồm mũ và râu).
const HEAD_VIEWBOX = [96, 64, 200, 180] as const;

// Điểm xoay của từng khối (toạ độ viewBox).
const FEET = { x: 196, y: 336 };
const NECK = { x: 196, y: 228 };

// CSS transform của SVG xoay quanh gốc toạ độ cục bộ (giống thuộc tính transform),
// thay cho mặc định "giữa khung" của motion. Đây là vị trí, không phải màu.
const PIVOT = { originX: 0, originY: 0, transformBox: 'view-box' } as const;

type MotionG = ComponentProps<typeof m.g>;

// Nhóm chuyển động xoay/co quanh điểm (x, y).
function Pivot({ x, y, children, ...motion }: { x: number; y: number; children: ReactNode } & Omit<MotionG, 'children'>) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <m.g style={PIVOT} {...motion}>
        <g transform={`translate(${-x} ${-y})`}>{children}</g>
      </m.g>
    </g>
  );
}

const LOOP = { repeat: Infinity, ease: 'easeInOut' } as const;

const noopSubscribe = () => () => {};

// Tư thế cầm được đồ: idle/wave dùng tay đỡ bánh gốc.
function rightArmFor(pose: MascotPose, prop: MascotProp, custom = false): ArmSpec {
  if ((prop !== 'none' || custom) && (pose === 'idle' || pose === 'wave')) return { kind: 'hold' };
  return POSES[pose].right;
}

// Góc tương đương của từng kiểu tay (để tay mới gắn vào bắt đầu từ góc tay cũ, không giật).
// Tay vẫy gốc chỉ chéo lên ~45°, tay đỡ bánh gốc gần nằm ngang (~-3°).
const WAVE_ANGLE = 45;
const HOLD_ANGLE = -3;
function armAngle(spec: ArmSpec): number {
  if (spec.kind === 'wave') return WAVE_ANGLE;
  if (spec.kind === 'hold') return HOLD_ANGLE;
  return spec.angle;
}

function ArmPart({
  side,
  spec,
  from,
  ids,
  prop,
  propNode,
}: {
  side: 'left' | 'right';
  spec: ArmSpec;
  // Góc của tay ở tư thế trước; chỉ dùng lúc tay được gắn mới.
  from: number;
  ids: Ids;
  prop: MascotProp;
  // Đồ tự vẽ (gốc toạ độ = chỗ bàn tay nắm), thay cho `prop`.
  propNode?: ReactNode;
}) {
  const s = SHOULDER[side];
  const item = propNode ?? <MascotPropShape prop={prop} ids={ids} />;
  const holding = propNode != null || prop !== 'none';
  if (spec.kind === 'wave') {
    return (
      <Pivot x={s.x} y={s.y} initial={{ rotate: from - WAVE_ANGLE }} animate={{ rotate: 0 }} transition={SPRINGS.snappy}>
        <WaveArm ids={ids} />
      </Pivot>
    );
  }
  if (spec.kind === 'hold') {
    return (
      <Pivot x={s.x} y={s.y} initial={{ rotate: HOLD_ANGLE - from }} animate={{ rotate: 0 }} transition={SPRINGS.snappy}>
        <HoldArm ids={ids} />
        <g transform='translate(300 246)'>
          {item}
        </g>
      </Pivot>
    );
  }
  const k = spec.length ?? 1;
  return (
    <g transform={side === 'right' ? `translate(${s.x} ${s.y})` : `translate(${s.x} ${s.y}) scale(-1 1)`}>
      <m.g style={PIVOT} initial={{ rotate: -from }} animate={{ rotate: -spec.angle }} transition={SPRINGS.snappy}>
        <Arm ids={ids} length={k} />
        {holding && (
          // Đồ luôn đứng thẳng: xoay ngược lại góc tay
          <g transform={`translate(${pawReach(k)} 0)`}>
            <m.g style={PIVOT} initial={{ rotate: from }} animate={{ rotate: spec.angle }} transition={SPRINGS.snappy}>
              {item}
            </m.g>
          </g>
        )}
      </m.g>
    </g>
  );
}

function SleepZ({ live }: { live: boolean }) {
  return (
    <m.g
      fill='none'
      stroke={INK}
      strokeWidth={3.5}
      strokeLinecap='round'
      strokeLinejoin='round'
      initial={false}
      animate={live ? { opacity: [0.25, 0.7, 0.25], y: [0, -6, 0] } : { opacity: 0.6, y: 0 }}
      transition={{ duration: 2.4, ...LOOP }}
    >
      <path d='M 276,118 L 290,118 L 276,132 L 290,132' />
      <path d='M 298,94 L 307,94 L 298,103 L 307,103' />
    </m.g>
  );
}

type Rigs = { root: AnimationControls; head: AnimationControls; antL: AnimationControls; antR: AnimationControls; wave: AnimationControls };
type Target = Parameters<AnimationControls['start']>[0];

// Phản ứng do trang gọi + động tác vặt Kiến tự làm khi rảnh.
type Move = MascotReaction | Exclude<Fidget, 'look' | 'wave-once'> | 'lift-wave';

async function runMove(reaction: Move, rig: Rigs, alive: () => boolean) {
  const { root, head, antL, antR, wave } = rig;
  const step = async (c: AnimationControls, target: Target) => {
    if (alive()) await c.start(target);
  };
  const kick = async (c: AnimationControls, deg: number) => {
    await step(c, { rotate: deg, transition: { duration: 0.08 } });
    await step(c, { rotate: 0, transition: SPRINGS.jelly });
  };

  // Râu luôn có "quán tính": thân dừng thì râu còn đung đưa thêm một nhịp.
  const antennae = (deg: number) => Promise.all([kick(antL, -deg), kick(antR, deg)]);

  switch (reaction) {
    case 'nod':
      await Promise.all([
        step(head, { rotate: [0, 8, 0], transition: { duration: 0.25, ease: 'easeInOut' } }),
        antennae(8),
      ]);
      return;
    case 'tilt':
      await step(head, { rotate: -6, transition: { duration: 0.2, ease: 'easeOut' } });
      return step(head, { rotate: 0, transition: { ...SPRINGS.gentle, delay: 0.7 } });
    case 'hop':
    case 'jump': {
      const h = reaction === 'hop' ? 24 : 32;
      // Nén lấy đà → bật lên (thân dài ra) → rơi → tiếp đất bẹp ra → nảy về dáng cũ; râu giật theo.
      await step(root, { scaleY: 0.88, scaleX: 1.07, y: 0, transition: { duration: 0.12, ease: 'easeOut' } });
      void antennae(12);
      await step(root, { scaleY: 1.06, scaleX: 0.95, y: -h, transition: { duration: 0.22, ease: 'easeOut' } });
      await step(root, { y: 0, transition: { duration: 0.16, ease: 'easeIn' } });
      void antennae(16);
      await step(root, { scaleY: 0.9, scaleX: 1.06, transition: { duration: 0.06 } });
      return step(root, { scaleY: 1, scaleX: 1, transition: SPRINGS.pop });
    }
    case 'shake':
      await Promise.all([
        step(root, { x: [0, -6, 6, -4, 4, 0], transition: { duration: 0.4, ease: 'easeInOut' } }),
        antennae(10),
      ]);
      return;
    case 'antenna':
      await kick(antL, -18);
      await new Promise((r) => setTimeout(r, 120));
      return kick(antR, 18);
    case 'stretch':
      // Vươn vai: thân dài ra, giữ một chút rồi thả lỏng nảy về.
      await step(root, { scaleY: 1.09, scaleX: 0.95, transition: { duration: 0.45, ease: 'easeOut' } });
      await step(root, { scaleY: 1.09, transition: { duration: 0.25 } });
      void antennae(10);
      return step(root, { scaleY: 1, scaleX: 1, transition: SPRINGS.jelly });
    case 'giggle':
      await step(root, { scaleY: 0.94, transition: { duration: 0.08 } });
      await Promise.all([
        step(root, {
          scaleY: 1,
          y: [0, -10, -10, -10, 0],
          rotate: [0, 4, -4, 4, -4, 4, 0],
          transition: { duration: 0.45, ease: 'easeInOut' },
        }),
        kick(antL, -14),
        kick(antR, 14),
      ]);
      return;
    case 'wave-once':
      return step(wave, { rotate: [0, -25, 10, -25, 0], transition: { duration: 0.7, ease: 'easeInOut' } });
    case 'lift-wave':
      // Tay trái đang buông: giơ lên vẫy hai cái rồi hạ xuống.
      await step(wave, { rotate: [0, 78, 52, 78, 52, 0], transition: { duration: 1.3, ease: 'easeInOut' } });
      return;

    case 'none':
      return;
  }
}

export type MascotProps = Readonly<{
  pose?: MascotPose;
  expression?: MascotExpression;
  prop?: MascotProp;
  // Đồ tự vẽ cho kiến cầm (SVG, gốc toạ độ = bàn tay; dùng màu token var(--color-…)).
  // Có `holding` thì bỏ qua `prop`.
  holding?: ReactNode;
  // Chiều rộng (px); chiều cao theo tỉ lệ 280:300.
  size?: number;
  // Hướng nhìn, mỗi trục từ -1 đến 1. Bị `track` ghi đè.
  lookAt?: LookAt;
  // Nhìn theo chuột, hoặc theo một phần tử (ô nhập: theo con trỏ chữ).
  track?: 'pointer' | HTMLElement | null;
  // Hành động một lần; đổi `reactionKey` để chạy lại.
  reaction?: MascotReaction;
  reactionKey?: number;
  // Thở, rung râu, chớp mắt. Tự tắt khi tab ẩn hoặc người dùng giảm chuyển động.
  idle?: boolean;
  // Khi rảnh thỉnh thoảng tự làm động tác vặt (liếc quanh, vẫy, nhảy, vươn vai…). Cần `idle`.
  fidget?: boolean;
  // Di chuột vào thì rung râu + cười, bấm vào thì nhảy. Tắt khi chỗ dùng tự xử lý chuột.
  interactive?: boolean;
  // full: cả người. head: chỉ phần đầu (toast, avatar nhỏ).
  framing?: 'full' | 'head';
  className?: string;
  ref?: Ref<SVGSVGElement>;
}>;

// Kiến Thợ — linh vật. Luôn là hình trang trí (aria-hidden); thông tin phải có ở chữ bên cạnh.
// Chuyển động cần <MotionProvider> ở trên; thiếu thì kiến vẫn hiện, chỉ đứng yên.
export default function Mascot({
  pose = 'idle',
  expression: expressionProp = 'smile',
  prop = 'none',
  holding,
  size = 120,
  lookAt,
  track = null,
  reaction = 'none',
  reactionKey,
  idle = true,
  fidget = true,
  interactive = true,
  framing = 'full',
  className,
  ref,
}: MascotProps) {
  const ids = mascotIds(useId());
  const spec = POSES[pose];
  // Ngủ thì luôn nhắm mắt
  const expression: MascotExpression = pose === 'sleep' ? 'closed' : expressionProp;

  const reduced = useReducedMotionConfig() ?? false;
  const visible = usePageVisible();
  // Server không biết người dùng có giảm chuyển động không: lần render đầu luôn đứng yên
  // (giống server), sau khi mount mới bắt đầu chuyển động.
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const live = mounted && idle && visible && !reduced;
  const blinking = useBlink(live);

  const ownRef = useRef<SVGSVGElement | null>(null);
  const tracked = useEyeTarget(ownRef, track);
  // Liếc quanh khi rảnh (chỉ khi trang không tự đặt hướng nhìn).
  const [glance, setGlance] = useState<LookAt | null>(null);
  const canLook = !track && !lookAt;
  const look = track ? tracked : (lookAt ?? glance ?? { x: 0, y: 0 });
  // Bị chọc (di chuột vào): mặt cười tươi một lúc — chỉ thay nét mặt mặc định, không đè buồn/lo.
  const [poked, setPoked] = useState(false);
  const pokeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const lastMove = useRef(0);

  const root = useAnimationControls();
  const head = useAnimationControls();
  const antL = useAnimationControls();
  const antR = useAnimationControls();
  const wave = useAnimationControls();
  // Bộ điều khiển chuyển động chỉ chạy khi Kiến đang gắn trên trang. Suspense ẩn tạm nội dung thì
  // dọn layout effect (bộ điều khiển "tháo") nhưng giữ effect thường và hẹn giờ → gọi start() lúc đó
  // sẽ lỗi. Cờ này bật/tắt cùng nhịp với bộ điều khiển; mọi lần chạy chuyển động đều hỏi nó trước.
  const attached = useRef(false);
  useLayoutEffect(() => {
    attached.current = true;
    return () => {
      attached.current = false;
    };
  }, []);

  // Lần đầu bắt đầu chuyển động: "bật" ra (nén rồi nảy về dáng thường).
  const entered = useRef(false);
  useEffect(() => {
    if (!live || entered.current || !attached.current) return;
    entered.current = true;
    void root.start({ scaleX: [1.08, 1], scaleY: [0.82, 1], y: [8, 0], transition: SPRINGS.pop });
  }, [live, root]);

  useEffect(() => {
    if (reaction === 'none' || reduced) return;
    let alive = true;
    const rig = { root, head, antL, antR, wave };
    Object.values(rig).forEach((c) => c.stop());
    lastMove.current = Date.now();
    void runMove(reaction, rig, () => alive && attached.current);
    return () => {
      alive = false;
    };
  }, [reaction, reactionKey, reduced, root, head, antL, antR, wave]);

  // Động tác vặt khi rảnh: mỗi 4–9s một động tác ngẫu nhiên hợp với tư thế; tránh chen ngay sau
  // một phản ứng của trang. Tắt cùng `live` (tab ẩn, giảm chuyển động, idle={false}).
  useEffect(() => {
    if (!live || !fidget) return;
    let alive = true;
    let previous: Fidget | null = null;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const later = (fn: () => void, ms: number) => {
      const t = setTimeout(() => {
        timers.delete(t);
        if (alive) fn();
      }, ms);
      timers.add(t);
    };
    const rig = { root, head, antL, antR, wave };
    const tick = (first: boolean) =>
      later(() => {
        if (Date.now() - lastMove.current > 2500) {
          const move = pickFidget(pose, { canLook }, Math.random, previous);
          previous = move;
          if (move === 'look') {
            const dir = Math.random() < 0.5 ? -1 : 1;
            setGlance({ x: dir, y: -0.3 });
            later(() => setGlance({ x: -dir, y: 0.2 }), 650);
            later(() => setGlance(null), 1400);
          } else if (move) {
            lastMove.current = Date.now();
            void runMove(move === 'wave-once' ? 'lift-wave' : move, rig, () => alive && attached.current);
          }
        }
        tick(false);
      }, nextFidgetDelay(Math.random, first));
    tick(true);
    return () => {
      alive = false;
      timers.forEach(clearTimeout);
      setGlance(null);
    };
  }, [live, fidget, pose, canLook, root, head, antL, antR, wave]);

  useEffect(() => () => clearTimeout(pokeTimer.current), []);

  const poke = () => {
    if (!interactive || !mounted || reduced || Date.now() - lastMove.current < 900) return;
    lastMove.current = Date.now();
    void runMove('antenna', { root, head, antL, antR, wave }, () => attached.current);
    setPoked(true);
    clearTimeout(pokeTimer.current);
    pokeTimer.current = setTimeout(() => setPoked(false), 1100);
  };
  const boop = () => {
    if (!interactive || !mounted || reduced) return;
    lastMove.current = Date.now();
    void runMove('jump', { root, head, antL, antR, wave }, () => attached.current);
  };
  const face: MascotExpression = poked && expression === 'smile' ? 'happy' : expression;

  const right = rightArmFor(pose, prop, holding != null);
  // Gãi đầu thì tay phải bận: đồ chuyển sang tay trái.
  const propLeft = pose === 'scratch';
  // Nhớ tư thế trước (mẫu "điều chỉnh state khi prop đổi" của React) để tay gắn mới không giật.
  const [shownPose, setShownPose] = useState(pose);
  const [fromPose, setFromPose] = useState(pose);
  if (pose !== shownPose) {
    setFromPose(shownPose);
    setShownPose(pose);
  }
  const fromLeft = armAngle(POSES[fromPose].left);
  const fromRight = armAngle(rightArmFor(fromPose, prop, holding != null));
  const leftArm = (
    <Pivot x={SHOULDER.left.x} y={SHOULDER.left.y} animate={wave} data-part='arm-left'>
      <ArmPart side='left' spec={spec.left} from={fromLeft} ids={ids} prop={propLeft ? prop : 'none'} propNode={propLeft ? holding : undefined} />
    </Pivot>
  );
  const rightArm = (
    <g data-part='arm-right'>
      <ArmPart side='right' spec={right} from={fromRight} ids={ids} prop={propLeft ? 'none' : prop} propNode={propLeft ? undefined : holding} />
    </g>
  );
  const leftIsWave = spec.left.kind === 'wave';
  const tilt = spec.headTilt ?? 0;

  const setRef = (node: SVGSVGElement | null) => {
    ownRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) ref.current = node;
  };

  const antenna = (side: 'left' | 'right', ctl: AnimationControls, delay: number) => (
    <Pivot
      data-part={`antenna-${side}`}
      x={ANTENNA_ROOT[side].x}
      y={ANTENNA_ROOT[side].y}
      initial={false}
      animate={live ? { rotate: [-8, 8, -8] } : { rotate: 0 }}
      transition={live ? { duration: 2.2, delay, ...LOOP } : SPRINGS.gentle}
    >
      <Pivot x={ANTENNA_ROOT[side].x} y={ANTENNA_ROOT[side].y} animate={ctl} data-part={`antenna-${side}-kick`}>
        <Antenna side={side} />
      </Pivot>
    </Pivot>
  );

  return (
    <svg
      ref={setRef}
      data-mascot=''
      aria-hidden
      focusable='false'
      viewBox={framing === 'head' ? HEAD_VIEWBOX.join(' ') : '70 50 280 300'}
      width={size}
      height={Math.round(framing === 'head' ? (size * HEAD_VIEWBOX[3]) / HEAD_VIEWBOX[2] : (size * 300) / 280)}
      className={cn(framing === 'head' ? 'overflow-hidden' : 'overflow-visible', className)}
      onPointerEnter={poke}
      onClick={boop}
    >
      <MascotDefs ids={ids} />
      <Pivot x={FEET.x} y={FEET.y} animate={root} data-part='root'>
        {/* Thân thở nhẹ quanh chân */}
        <Pivot
          data-part='body'
          x={FEET.x}
          y={FEET.y}
          initial={false}
          animate={live ? { scaleY: [1, 1.035, 1], scaleX: [1, 0.99, 1] } : { scaleY: 1, scaleX: 1 }}
          transition={live ? { duration: 2.8, ...LOOP } : SPRINGS.gentle}
        >
          <Gaster ids={ids} />
          <Feet ids={ids} />
          {leftIsWave && leftArm}
          <Torso ids={ids} />
          {!spec.armsInFront && !leftIsWave && leftArm}
          {!spec.armsInFront && rightArm}
        </Pivot>

        {/* Đầu: nhún theo nhịp thở (trễ pha), nghiêng theo tư thế, gật/nghiêng khi phản ứng */}
        <Pivot
          data-part='head'
          x={NECK.x}
          y={NECK.y}
          initial={false}
          animate={
            live
              ? { rotate: [tilt - 2.5, tilt + 2.5, tilt - 2.5], y: [0, -3, 0] }
              : { rotate: tilt, y: 0 }
          }
          transition={
            live
              ? { rotate: { duration: 5.2, ...LOOP }, y: { duration: 2.8, delay: 0.15, ...LOOP } }
              : SPRINGS.gentle
          }
        >
          <Pivot x={NECK.x} y={NECK.y} animate={head} data-part='head-react'>
            {antenna('left', antL, 0)}
            {antenna('right', antR, 0.4)}
            <Head ids={ids} />
            <Hat ids={ids} />
            <AnimatePresence initial={false}>
              <m.g
                key={face}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.12 }}
              >
                <Cheeks ids={ids} strong={face === 'happy' || face === 'star'} />
                <Brows expression={face} />
                <m.g initial={false} animate={{ x: look.x * 4, y: look.y * 3 }} transition={SPRINGS.snappy}>
                  <Eyes state={eyeStateFor(face, blinking)} pupil={{ x: 0, y: 0 }} wide={face === 'surprised'} />
                </m.g>
                <Mouth expression={face} />
                {face === 'worried' && <Sweat />}
              </m.g>
            </AnimatePresence>
            {spec.armsInFront && (
              <>
                {leftArm}
                {rightArm}
              </>
            )}
          </Pivot>
        </Pivot>
        {pose === 'sleep' && <SleepZ live={live} />}
      </Pivot>
    </svg>
  );
}
