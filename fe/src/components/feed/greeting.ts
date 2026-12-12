export type Greeting = Readonly<{ title: string; line: string }>;

const GENERIC: Greeting = { title: 'Chào bạn', line: 'Hôm nay cộng đồng có gì mới, xem cùng Kiến nha.' };
const MORNING: Greeting = { title: 'Chào buổi sáng', line: 'Sáng nay nướng gì chưa nè? Xem bài mới cùng Kiến.' };
const NOON: Greeting = { title: 'Chào buổi trưa', line: 'Nghỉ trưa lướt chút bài mới nha.' };
const AFTERNOON: Greeting = { title: 'Chào buổi chiều', line: 'Chiều rồi, có ai khoe mẻ bánh mới không ta?' };
const EVENING: Greeting = { title: 'Chào buổi tối', line: 'Tối nay cùng Kiến đọc mẹo làm bánh nha.' };

// Lời chào theo buổi cho bảng tin. hour = giờ địa phương (0–23); null khi chưa biết giờ (lúc render phía server).
// Sáng 5–10h, trưa 11–12h, chiều 13–17h, tối 18h tới trước 5h sáng.
export function greetingFor(hour: number | null): Greeting {
  if (hour === null || !Number.isFinite(hour)) return GENERIC;
  const h = ((Math.floor(hour) % 24) + 24) % 24;
  if (h >= 5 && h < 11) return MORNING;
  if (h >= 11 && h < 13) return NOON;
  if (h >= 13 && h < 18) return AFTERNOON;
  return EVENING;
}
