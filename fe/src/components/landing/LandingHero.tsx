import { m } from 'motion/react';

import Mascot from '@/components/mascot/Mascot';
import { SPRINGS } from '@/components/mascot/springs';
import { ButtonLink } from '@/components/ui/Button';
import Container from '@/components/ui/Container';
import { BRAND } from '@/lib/brand';

// Hero trang chủ khách (hướng B): chữ bên trái; bên phải Kiến lớn cầm bánh vẫy chào trên đĩa giấy ren.
export default function LandingHero() {
  return (
    <section className='relative overflow-hidden'>
      <Container className='grid items-center gap-8 pt-10 pb-16 md:grid-cols-2 md:gap-10 md:pt-14 lg:min-h-136 lg:pb-20'>
        <div className='flex flex-col gap-5'>
          <p className='inline-flex w-fit items-center gap-2 rounded-full bg-card px-3.5 py-1.5 text-caption font-medium text-primary-strong shadow-rest'>
            <span aria-hidden className='size-2 rounded-full bg-secondary' />
            Cộng đồng làm bánh và sàn nguyên liệu
          </p>
          <h1 className='max-w-xl font-heading text-display font-bold text-balance text-primary-deep'>
            Khám phá thế giới làm bánh
          </h1>
          <p className='max-w-md text-lead text-ink-muted'>{BRAND.tagline}</p>
          <div className='mt-2 flex flex-wrap gap-3'>
            <ButtonLink href='/authen/register' size='lg'>
              Đăng ký miễn phí
            </ButtonLink>
            <ButtonLink href='/recipes' variant='outline' size='lg'>
              Khám phá công thức
            </ButtonLink>
          </div>
        </div>

        <div className='relative mx-auto aspect-square w-full max-w-sm md:max-w-md'>
          {/* Đĩa giấy ren lót bánh: nền peach, viền nét đứt như mép giấy ren. */}
          <span
            aria-hidden
            className='absolute inset-[8%] rounded-full bg-highlight-soft outline-2 outline-offset-8 outline-highlight outline-dashed'
          />
          <span aria-hidden className='absolute inset-[18%] rounded-full border-2 border-card/70' />
          <div className='absolute inset-x-0 bottom-[6%] flex justify-center'>
            <Mascot
              pose='wave'
              prop='cake'
              expression='happy'
              track='pointer'
              size={300}
              className='h-auto w-3/4'
            />
          </div>
          <m.p
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ ...SPRINGS.pop, delay: 0.5 }}
            className='absolute top-[4%] right-0 max-w-52 origin-bottom-left rounded-t-card rounded-br-card rounded-bl-tick bg-card px-4 py-3 text-body-sm font-medium text-primary-deep shadow-lift sm:-right-2'
          >
            Chào bạn! Hôm nay mình nướng gì nè?
          </m.p>
        </div>
      </Container>
    </section>
  );
}
