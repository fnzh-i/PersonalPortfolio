export const wrapProjectIndex = (index: number, count: number) =>
  count > 0 ? ((index % count) + count) % count : 0;

export function projectPosition(index: number, active: number, count: number) {
  const distance = wrapProjectIndex(index - active, count);
  return distance === 0 ? "active" : distance > count / 2 ? "previous" : "next";
}

export function swipeDirection(dx: number, dy: number): -1 | 0 | 1 {
  return Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.5
    ? dx < 0 ? 1 : -1
    : 0;
}
