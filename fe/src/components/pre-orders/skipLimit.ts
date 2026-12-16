// Giới hạn bỏ qua kỳ của một đặt định kỳ. Cùng quy tắc với BE (preOrderSkipLimit), BE vẫn chặn lại.

/** Số kỳ được bỏ qua tối đa: một phần ba số kỳ, làm tròn lên, ít nhất 1. */
export function maxSkippedCycles(cycleCount: number): number {
  return Math.max(1, Math.ceil(cycleCount / 3));
}

/** Số lượt bỏ qua còn lại, tính trên tổng số kỳ của yêu cầu. */
export function skipsLeft(cycles: ReadonlyArray<{ currentStatus: string }>): number {
  const skipped = cycles.filter((cycle) => cycle.currentStatus === 'SKIPPED').length;
  return Math.max(0, maxSkippedCycles(cycles.length) - skipped);
}
