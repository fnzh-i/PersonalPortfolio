export const audioRailConfig = {
  enabled: true, fftSize: 1024, smoothing: 0.8, frequencyBands: 24,
  maxExpansionPx: 24, attackMs: 32, releaseMs: 240,
  silenceThreshold: 0.025, maxFrameRate: 60,
  pulseDurationMs: 220, neighborDelayMs: 8, pulseRadius: 8,
} as const;

export function amplitude(samples: Float32Array) {
  let sum = 0;
  for (const value of samples) sum += value * value;
  return Math.sqrt(sum / Math.max(1, samples.length));
}

// Logarithmic groups: 60Hz–12kHz, bounded by the device's Nyquist limit.
export function frequencyRanges(count: number, sampleRate: number, bins: number) {
  const high = Math.min(12000, sampleRate / 2);
  return Array.from({ length: count }, (_, i) => {
    const start = Math.min(bins - 1, Math.max(1, Math.floor(60 * (high / 60) ** (i / count) / (sampleRate / 2) * bins)));
    const end = Math.min(bins, Math.max(start + 1, Math.ceil(60 * (high / 60) ** ((i + 1) / count) / (sampleRate / 2) * bins)));
    return [start, end] as const;
  });
}
export function smoothIntensity(current: number, target: number, elapsed: number) {
  const time = target > current ? audioRailConfig.attackMs : audioRailConfig.releaseMs;
  return current + (target - current) * (1 - Math.exp(-elapsed / time));
}

export const spotifyAmbientConfig = {
  enabled: true, maxExpansionPx: 14, intensity: 0.65,
  fadeInMs: 400, fadeOutMs: 600, maxSnapshotAgeMs: 5 * 60 * 1000,
} as const;

// Deliberately procedural: playback metadata is never treated as audio/beat data.
export function ambientIntensity(index: number, count: number, timeMs: number) {
  const phase = index / Math.max(1, count - 1) * Math.PI * 3;
  const time = timeMs / 1000;
  const wave = (Math.sin(phase - time * 2.1) + 1) / 2;
  const swell = 0.65 + 0.35 * (Math.sin(time * 0.7 + phase * 0.4) + 1) / 2;
  return (0.12 + wave * 0.88) * swell * spotifyAmbientConfig.intensity;
}
