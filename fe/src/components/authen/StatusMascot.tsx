import Mascot from '@/components/mascot/Mascot';

type StatusMascotProps = Readonly<{
  status: 'loading' | 'success' | 'error';
  // Thành công: giơ hai tay ăn mừng, hoặc vẫy chào.
  success?: 'cheer' | 'wave';
  // Lỗi: mếu (link hết hạn) hoặc lo lắng. Không nảy nhót.
  error?: 'sad' | 'worried';
}>;

// Kiến cho các trang xử lý một việc rồi báo kết quả (xác minh email, callback Google, đổi email…).
// Đang xử lý: khuấy bột như cảnh "loading" của MascotScene.
export default function StatusMascot({ status, success = 'wave', error = 'worried' }: StatusMascotProps) {
  if (status === 'loading') return <Mascot prop='whisk-bowl' expression='happy' size={256} />;
  if (status === 'error') return <Mascot expression={error} size={256} />;
  return success === 'cheer' ? (
    <Mascot pose='cheer' expression='star' reaction='hop' size={256} />
  ) : (
    <Mascot pose='wave' expression='happy' reaction='wave-once' size={256} />
  );
}
