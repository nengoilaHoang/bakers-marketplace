import { describe, expect, it } from 'vitest';
import { isVideoFile, isVideoUrl, MAX_VIDEO_BYTES } from '@/utils/media';

describe('isVideoUrl', () => {
  it('nhận ra đường dẫn video theo đuôi tệp', () => {
    expect(isVideoUrl('https://cdn.example.com/community/abc.mp4')).toBe(true);
    expect(isVideoUrl('https://cdn.example.com/community/abc.WEBM')).toBe(true);
    expect(isVideoUrl('https://cdn.example.com/abc.mp4?v=2#t=1')).toBe(true);
  });

  it('ảnh và giá trị rỗng không phải video', () => {
    expect(isVideoUrl('https://cdn.example.com/abc.jpg')).toBe(false);
    expect(isVideoUrl('https://cdn.example.com/mp4/abc.png')).toBe(false);
    expect(isVideoUrl(null)).toBe(false);
    expect(isVideoUrl(undefined)).toBe(false);
  });
});

describe('isVideoFile', () => {
  it('dựa vào kiểu tệp', () => {
    expect(isVideoFile(new File([''], 'a.mp4', { type: 'video/mp4' }))).toBe(true);
    expect(isVideoFile(new File([''], 'a.png', { type: 'image/png' }))).toBe(false);
    expect(isVideoFile(null)).toBe(false);
  });
});

it('giới hạn video 100MB', () => {
  expect(MAX_VIDEO_BYTES).toBe(100 * 1024 * 1024);
});
