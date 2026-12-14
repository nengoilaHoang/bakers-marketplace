import { describe, expect, it } from 'vitest';

import { createFormat, formatDate, formatMoney } from '../format';

// 05:00 UTC = 12:00 giờ Việt Nam ngày 12/09/2026
const ISO = '2026-09-12T05:00:00Z';

describe('createFormat', () => {
  it('tiền: giữ VND, đổi dấu phân cách theo ngôn ngữ', () => {
    expect(createFormat('vi').formatMoney(125000)).toBe('125.000 VND');
    expect(createFormat('en').formatMoney(125000)).toBe('125,000 VND');
  });

  it('ngày: cả hai ngôn ngữ đều ngày/tháng/năm', () => {
    expect(createFormat('vi').formatDate(ISO)).toBe('12/09/2026');
    expect(createFormat('en').formatDate(ISO)).toBe('12/09/2026');
    expect(createFormat('en').formatDayMonth(ISO)).toBe('12/09');
    expect(createFormat('vi').formatDayMonth(ISO)).toBe('12/09');
  });

  it('giờ theo giờ Việt Nam, 24 giờ', () => {
    expect(createFormat('vi').formatTime(ISO)).toBe('12:00');
    expect(createFormat('en').formatTime(ISO)).toBe('12:00');
  });

  it('giá trị trống hoặc sai thì undefined', () => {
    expect(createFormat('en').formatDate(null)).toBeUndefined();
    expect(createFormat('en').formatDateTime('abc')).toBeUndefined();
  });

  it('hàm cũ giữ định dạng tiếng Việt', () => {
    expect(formatMoney(125000)).toBe('125.000 VND');
    expect(formatDate(ISO)).toBe('12/09/2026');
  });
});
