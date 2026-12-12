// pages/_error.tsx
import ErrorShell from '@/components/error/ErrorShell';
import MascotScene from '@/components/mascot/MascotScene';
import Button, { ButtonLink } from '@/components/ui/Button';
import Container from '@/components/ui/Container';
import Icon from '@/components/ui/Icon';
import { NextPageContext } from 'next';

type ErrorPageProps = {
  statusCode: number;
};

const ErrorPage = ({ statusCode }: ErrorPageProps) => {
  const is404 = statusCode === 404;

  return (
    <ErrorShell title={is404 ? 'Không tìm thấy trang' : 'Đã có lỗi xảy ra'}>
      {(site) => {
        const heading = statusCode ? `Lỗi ${statusCode}` : 'Lỗi hệ thống';
        const description = is404
          ? 'Nội dung bạn đang cố truy cập không tồn tại hoặc đã bị di chuyển.'
          : 'Hệ thống đang gặp sự cố trong quá trình xử lý yêu cầu. Vui lòng thử lại sau.';
        const actions = (
          <>
            <Button variant='primary' onClick={() => window.location.reload()}>
              <Icon name='refresh' className='size-4' />
              Tải lại trang
            </Button>
            <ButtonLink href='/' variant='outline'>
              Về trang chủ
            </ButtonLink>
          </>
        );

        if (site) {
          return (
            <Container size='narrow' className='py-16'>
              <MascotScene
                as='h1'
                scene={is404 ? 'not-found' : 'error'}
                title={heading}
                description={description}
                action={actions}
              />
            </Container>
          );
        }

        return (
          <Container
            size='narrow'
            className='flex flex-col items-center justify-center py-16 text-center'
          >
            <div className='flex size-16 items-center justify-center rounded-full bg-danger-soft text-danger'>
              <Icon name='circle-alert' className='size-8' />
            </div>

            <h1 className='mt-6 font-heading text-h2 font-semibold text-ink'>
              {heading}
            </h1>

            <p className='mt-2 max-w-md text-body text-ink-muted'>
              {description}
            </p>

            <div className='mt-8 flex flex-wrap justify-center gap-3'>
              {actions}
            </div>
          </Container>
        );
      }}
    </ErrorShell>
  );
};

ErrorPage.getInitialProps = ({ res, err }: NextPageContext): ErrorPageProps => {
  let statusCode = 404;
  if (res) statusCode = res.statusCode;
  else if (err?.statusCode) statusCode = err.statusCode;
  return { statusCode };
};

export default ErrorPage;
