/** CSS-pixel geometry; colors follow the existing theme tokens. */
export const dotGridConfig = {
  enabled: true,
  spacing: 18,
  baseSize: 1,
  maxScale: 1.65,
  interactionRadius: 180,
  baseOpacity: 0.18,
  maxOpacity: 0.85,
  neutralToken: '--foreground',
  accentToken: '--accent',
  positionSmoothing: 0.16,
  intensitySmoothing: 0.12,
  fadeOutDuration: 280,
  maxDevicePixelRatio: 2,
  staticOnTouch: true,
  respectReducedMotion: true,
} as const;

export function proximityIntensity(distance: number, radius: number) {
  const p = Math.max(0, Math.min(1, 1 - distance / radius));
  return p * p * (3 - 2 * p);
}

/** Equivalent easing at 60 Hz and high-refresh rates. */
export function frameSmoothing(smoothing: number, elapsed: number) {
  return 1 - Math.pow(1 - smoothing, elapsed / (1000 / 60));
}
