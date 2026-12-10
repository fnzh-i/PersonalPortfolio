export const fluidTypographyConfig = {
  initialDelayMs: 150,
  text: { durationMs: 800, headingDurationMs: 1000, characterStaggerMs: 25,
    wordStaggerMs: 75, lineStaggerMs: 100, maxStaggerMs: 350, offsetPercent: 110 },
  numbers: { durationMs: 1800, smallValueDurationMs: 1400, decimalDurationMs: 1600 },
  mask: { topFade: .18, bottomFade: .18 },
  viewport: { threshold: .15, once: true },
} as const;
export const easeOutQuart = (time: number) => 1 - (1 - Math.max(0, Math.min(1, time))) ** 4;
export const quartCurve = 'cubic-bezier(0.165, 0.84, 0.44, 1)';
export type FluidMode = 'character' | 'word' | 'line' | 'block';
export type FluidTrigger = 'mount' | 'viewport' | 'change' | 'manual';
export interface FluidOptions {
  mode?: FluidMode; trigger?: FluidTrigger; durationMs?: number; delayMs?: number;
  staggerMs?: number; offsetPercent?: number; fadeTop?: number; fadeBottom?: number;
  once?: boolean; disabled?: boolean; play?: boolean;
}
export function digitPosition(value: number, place: number) {
  const magnitude = Math.abs(value);
  const base = Math.floor(magnitude / place) % 10;
  const carry = place === 1 ? magnitude % 1 : Math.max(0, magnitude % place - (place - 1));
  return base + Math.min(1, carry);
}
export function formatFluidNumber(value: number, decimals = 0, locale?: string) {
  return value.toLocaleString(locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}
