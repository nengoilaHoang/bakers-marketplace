import { describe, expect, it } from 'vitest';

import { mascotIds } from '../ids';

describe('mascotIds', () => {
  it('cho hai kiến trên cùng trang các id gradient / clipPath không trùng nhau', () => {
    const a = Object.values(mascotIds('a'));
    const b = Object.values(mascotIds('b'));
    expect(a.filter((id) => b.includes(id))).toEqual([]);
  });

  it('bỏ ký tự không hợp lệ của useId (":") để dùng được trong url(#id)', () => {
    for (const id of Object.values(mascotIds(':r1:'))) {
      expect(id).toMatch(/^[A-Za-z][\w-]*$/);
    }
  });
});
