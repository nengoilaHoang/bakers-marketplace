import { describe, expect, it } from 'vitest';

import { toSlug } from '../slug';

describe('toSlug', () => {
  it('bỏ dấu tiếng Việt, chữ thường, nối bằng gạch ngang', () => {
    expect(toSlug('Hàng Mới Về')).toBe('hang-moi-ve');
    expect(toSlug('Bánh Trung Thu Thập Cẩm')).toBe('banh-trung-thu-thap-cam');
  });

  it('đổi đ thành d', () => {
    expect(toSlug('Đồ Dùng Làm Bánh')).toBe('do-dung-lam-banh');
  });

  it('gộp ký tự lạ và bỏ gạch ngang thừa ở hai đầu', () => {
    expect(toSlug('  Khuôn & Dụng cụ!!  (mới) ')).toBe('khuon-dung-cu-moi');
    expect(toSlug('Top 10 -- bán chạy')).toBe('top-10-ban-chay');
  });

  it('chuỗi rỗng hoặc chỉ có ký tự lạ thành rỗng', () => {
    expect(toSlug('')).toBe('');
    expect(toSlug('!!!')).toBe('');
  });
});
