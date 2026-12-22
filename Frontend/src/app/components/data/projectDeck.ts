export const wrapProjectIndex = (index: number, count: number) =>
  count > 0 ? ((index % count) + count) % count : 0;

export type ProjectPosition = "active" | "previous" | "next" | "offstage";
export function projectPosition(index: number, active: number, count: number): ProjectPosition {
  const distance = wrapProjectIndex(index - active, count);
  if (distance === 0) return "active";
  if (distance === 1) return "next";
  if (distance === count - 1) return "previous";
  return "offstage";
}

export const deckGestureConfig = {
  dragStartThreshold: 10,
  swipeDistanceRatio: 0.18,
  minSwipeDistance: 48,
  maxSwipeDistance: 100,
  velocityThreshold: 0.5,
  minFlickDistance: 24,
  maxDragRotation: 4,
} as const;

export function swipeThreshold(width: number) {
  return Math.min(deckGestureConfig.maxSwipeDistance,
    Math.max(deckGestureConfig.minSwipeDistance, width * deckGestureConfig.swipeDistanceRatio));
}

export function resistDrag(dx: number, width: number) {
  const range = swipeThreshold(width);
  const excess = Math.max(0, Math.abs(dx) - range);
  return Math.sign(dx) * (Math.min(Math.abs(dx), range) + range * excess / (range + excess));
}

export function swipeDirection(dx: number, dy: number, width = 0, velocity = 0): -1 | 0 | 1 {
  const deliberate = Math.abs(dx) >= swipeThreshold(width) ||
    (Math.abs(dx) >= deckGestureConfig.minFlickDistance && Math.abs(velocity) >= deckGestureConfig.velocityThreshold && Math.sign(velocity) === Math.sign(dx));
  return deliberate && Math.abs(dx) > Math.abs(dy) * 1.5 ? dx < 0 ? 1 : -1 : 0;
}
