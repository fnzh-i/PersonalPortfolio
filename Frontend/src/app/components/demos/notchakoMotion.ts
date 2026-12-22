// Motion values for the browser demonstration of Notchako. They mirror the
// website demo: a little bounce opening, a quick snap closing.
export type NotchPage = "home" | "shelf" | "custom";

export const NOTCH_SIZES = {
  closed: { width: 184, height: 32, radius: 12, ear: 6 },
  home: { width: 560, height: 172, radius: 40, ear: 14 },
  shelf: { width: 560, height: 164, radius: 40, ear: 14 },
  custom: { width: 640, height: 176, radius: 40, ear: 14 },
} as const;

export const NOTCH_SPRINGS = {
  open: { stiffness: 340, damping: 26, mass: 1 },
  close: { stiffness: 520, damping: 44, mass: 1 },
} as const;

/** Hover-out delay before the notch closes, close to the app's 0.15 s default. */
export const CLOSE_DELAY_MS = 180;

export const SQUASH = {
  open: [1, 1.035, .985, 1],
  close: [1, .97, 1.01, 1],
  offsets: [0, .25, .55, 1],
  durationMs: 600,
} as const;

/** Position of a damped spring released from 0 towards 1, at time `t` seconds. */
export function springPosition(t: number, { stiffness, damping, mass }: { stiffness: number; damping: number; mass: number }) {
  const w0 = Math.sqrt(stiffness / mass);
  const zeta = damping / (2 * Math.sqrt(stiffness * mass));
  if (zeta < 1) {
    const wd = w0 * Math.sqrt(1 - zeta * zeta);
    return 1 - Math.exp(-zeta * w0 * t) * (Math.cos(wd * t) + (zeta * w0 / wd) * Math.sin(wd * t));
  }
  return 1 - Math.exp(-w0 * t) * (1 + w0 * t);
}

/** Time until the spring stays within 0.1% of its target. */
export function springDuration(spring: { stiffness: number; damping: number; mass: number }) {
  const w0 = Math.sqrt(spring.stiffness / spring.mass);
  const zeta = Math.min(1, spring.damping / (2 * Math.sqrt(spring.stiffness * spring.mass)));
  return Math.log(1000) / (zeta * w0) + (zeta >= 1 ? 1 / w0 : 0);
}

/** A CSS `linear()` easing that samples the spring, so CSS can play it natively. */
export function springEasing(spring: { stiffness: number; damping: number; mass: number }, samples = 48) {
  const duration = springDuration(spring);
  const points = Array.from({ length: samples + 1 }, (_, i) =>
    i === samples ? 1 : Math.round(springPosition(duration * i / samples, spring) * 1000) / 1000);
  return { easing: `linear(${points.join(", ")})`, durationMs: Math.round(duration * 1000), points };
}
