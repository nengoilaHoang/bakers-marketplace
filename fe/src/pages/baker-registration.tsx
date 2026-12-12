import { useEffect, useState } from 'react';

import AppLayout from '@/components/layout/AppLayout';
import { celebrate } from '@/components/mascot/celebrate';
import { KienPop } from '@/components/orders/kienShop';
import Alert from '@/components/ui/Alert';
import Button, { ButtonLink } from '@/components/ui/Button';
import Checkbox from '@/components/ui/Checkbox';
import Container from '@/components/ui/Container';
import Icon, { type IconName } from '@/components/ui/Icon';
import PageTitle from '@/components/ui/PageTitle';
import useAuth from '@/hooks/user/useAuthContext';
import { ApiError } from '@/lib/api';
import { registerAsBaker } from '@/services/users';

const BENEFITS: { icon: IconName; title: string; text: string }[] = [
  {
    icon: 'repeat',
    title: 'Đặt định kỳ',
    text: 'Đặt nguyên liệu, bánh giao theo tháng. Các tiệm duyệt một lần, mỗi kỳ hệ thống tự tạo đơn cho bạn.',
  },
  {
    icon: 'cart',
    title: 'Vẫn mua như thường',
    text: 'Đặt đơn lẻ, viết công thức, đăng bài trên diễn đàn như tài khoản khách hàng.',
  },
  {
    icon: 'circle-check',
    title: 'Không cần chờ duyệt',
    text: 'Đồng ý thoả thuận là tài khoản thành Baker ngay.',
  },
];

const TERMS = [
  'Mỗi kỳ đặt định kỳ, hệ thống tự trừ tiền vào thẻ bạn chọn khi đơn của kỳ được tạo (00:00 ngày giao).',
  'Muốn dừng thì bỏ qua từng kỳ hoặc huỷ cả đặt định kỳ trước ngày giao; đơn đã tạo của các kỳ trước vẫn giao.',
  'Giá mỗi kỳ giữ như lúc gửi yêu cầu. Kỳ nào tiệm thiếu hàng thì món đó không giao và không tính tiền.',
  'Tài khoản Baker không đăng ký mở cửa hàng được. Muốn bán hàng, hãy dùng một tài khoản khách hàng khác.',
  'Không đổi tài khoản Baker về lại tài khoản khách hàng.',
];

function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === 'VENDOR_APPLICATION_PENDING') {
      return 'Bạn đang có đơn đăng ký bán hàng chờ duyệt. Huỷ đơn đó ở trang Đăng ký bán hàng (hoặc đợi có kết quả) rồi đăng ký Baker.';
    }
    if (error.code === 'NOT_CUSTOMER' || error.status === 403) {
      return 'Chỉ tài khoản khách hàng mới đăng ký Baker được.';
    }
  }
  return 'Không đăng ký được lúc này. Vui lòng thử lại.';
}

// Cờ "vừa lên Baker" giữ qua lần tải lại trang, chỉ để bắn pháo giấy một lần (không ảnh hưởng nghiệp vụ).
const UPGRADED_KEY = 'kien-tho:baker-upgraded';

function markUpgraded() {
  try {
    window.sessionStorage.setItem(UPGRADED_KEY, '1');
  } catch {
    // Không lưu được thì chỉ mất pháo giấy.
  }
}

function consumeUpgraded(): boolean {
  try {
    const value = window.sessionStorage.getItem(UPGRADED_KEY);
    window.sessionStorage.removeItem(UPGRADED_KEY);
    return value === '1';
  } catch {
    return false;
  }
}

// Register As Baker: khách hàng đọc thoả thuận, tick đồng ý là thành Baker ngay.
export default function BakerRegistrationPage() {
  const { account } = useAuth();
  const [accepted, setAccepted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isBaker = account?.role === 'BAKER';

  // Trang hiện "Bạn đã là Baker!" ngay sau khi vừa đăng ký: pháo giấy thăng cấp.
  useEffect(() => {
    if (isBaker && consumeUpgraded()) void celebrate('level-up');
  }, [isBaker]);

  async function submit() {
    setIsSubmitting(true);
    setError(null);

    try {
      await registerAsBaker();
      markUpgraded();
      // Tải lại cả trang để phiên đăng nhập được đọc lại với role BAKER
      window.location.reload();
    } catch (submitError) {
      setError(getErrorMessage(submitError));
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <PageTitle title='Trở thành Baker' />

      <Container size='content' className='pt-10 pb-20 sm:pt-14'>
        <header className='relative overflow-hidden rounded-card bg-peach-100 px-6 py-8 sm:px-10 sm:py-10'>
          <div className='flex items-center justify-between gap-6'>
            <div className='max-w-xl'>
              <h1 className='font-heading text-h1 font-semibold text-primary-deep'>Trở thành Baker</h1>
              <p className='mt-2 text-body text-ink-muted'>
                Dành cho người làm bánh thường xuyên: thêm đặt định kỳ, các quyền khác giữ nguyên.
              </p>
            </div>
            <KienPop
              size={150}
              pose={isBaker ? 'cheer' : 'wave'}
              prop='cake'
              expression={isBaker ? 'star' : 'happy'}
              reaction={isBaker ? 'jump' : 'none'}
              className='-my-4 hidden w-32 sm:block'
            />
          </div>
        </header>

        <div className='mt-8'>
          {!account ? (
            <div aria-hidden className='h-64 animate-pulse rounded-card bg-card shadow-rest' />
          ) : account.role === 'BAKER' ? (
            <Alert
              tone='success'
              title='Bạn đã là Baker!'
              action={
                <span className='flex flex-wrap gap-2'>
                  <ButtonLink href='/products' size='sm'>
                    Chọn món để đặt định kỳ
                  </ButtonLink>
                  <ButtonLink href='/pre-orders' size='sm' variant='outline'>
                    Đặt định kỳ của tôi
                  </ButtonLink>
                </span>
              }
            >
              Thêm món vào giỏ, tới bước Đặt hàng rồi chọn <strong>Đặt định kỳ</strong>.
            </Alert>
          ) : account.role !== 'CUSTOMER' ? (
            <Alert tone='info'>Chỉ tài khoản khách hàng mới đăng ký Baker được.</Alert>
          ) : (
            <div className='flex flex-col gap-8'>
              {/* Ba quyền lợi gộp trong một thẻ, ngăn bằng đường kẻ (không chia ba thẻ giống nhau) */}
              <ul className='grid divide-y divide-line rounded-card bg-card shadow-rest sm:grid-cols-3 sm:divide-x sm:divide-y-0'>
                {BENEFITS.map((benefit) => (
                  <li key={benefit.title} className='flex gap-4 px-5 py-5 sm:px-6 sm:py-6'>
                    <span className='grid size-10 shrink-0 place-items-center rounded-full bg-highlight-soft text-primary-deep'>
                      <Icon name={benefit.icon} className='size-5' />
                    </span>
                    <div className='flex min-w-0 flex-col gap-1'>
                      <h2 className='font-semibold text-ink'>{benefit.title}</h2>
                      <p className='text-body-sm text-ink-muted'>{benefit.text}</p>
                    </div>
                  </li>
                ))}
              </ul>

              <section className='flex flex-col gap-5 rounded-card bg-card px-5 py-6 shadow-rest sm:px-8 sm:py-8'>
                <h2 className='font-heading text-h4 font-semibold text-primary-deep'>Thoả thuận khi làm Baker</h2>
                <ol className='flex list-decimal flex-col gap-2.5 pl-5 text-body-sm text-ink marker:font-semibold marker:text-primary'>
                  {TERMS.map((term) => (
                    <li key={term} className='pl-1'>
                      {term}
                    </li>
                  ))}
                </ol>
                <div className='rounded-box bg-highlight-soft px-4 py-3'>
                  <Checkbox
                    checked={accepted}
                    onChange={(event) => setAccepted(event.target.checked)}
                    label='Tôi đã đọc và đồng ý các thoả thuận trên'
                  />
                </div>
                {error && <Alert tone='danger'>{error}</Alert>}
                <div>
                  <Button size='lg' disabled={!accepted || isSubmitting} onClick={() => void submit()}>
                    <Icon name='chef-hat' className='size-5' />
                    {isSubmitting ? 'Đang đăng ký...' : 'Trở thành Baker'}
                  </Button>
                </div>
              </section>
            </div>
          )}
        </div>
      </Container>
    </>
  );
}

BakerRegistrationPage.getLayout = function getLayout(page: React.ReactElement) {
  return <AppLayout>{page}</AppLayout>;
};
