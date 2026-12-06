export const mechanicalTickPreset = {
  duration: 0.039, frequency: 1080, noise: 0.8, decay: 0.006,
  cutoff: 2800, filterQ: 0.55, attack: 0.0007, tonalDecay: 0.0035,
  noiseSmoothing: 0.65, primaryToneAmplitude: 0.36,
  secondaryToneAmplitude: 0.12, secondaryFrequencyRatio: 0.63,
} as const;

export const soundConfig = {
  profile: "muted-mechanical-tick", durationMs: 39, cooldownMs: 65,
  masterGain: 0.20, lowpassCutoff: 2800, enabledByDefault: false,
  storageKey: "fnsh-sound-enabled",
} as const;

// A fixed noise seed keeps the approved timbre identical across audio sessions.
export function createMechanicalTick(sampleRate: number): Float32Array<ArrayBuffer> {
  const p = mechanicalTickPreset;
  const samples = new Float32Array(Math.floor(p.duration * sampleRate));
  let seed = 0x46534e;
  let smoothedNoise = 0;
  for (let i = 0; i < samples.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const t = i / sampleRate;
    smoothedNoise = (1 - p.noiseSmoothing) * (seed / 0x100000000 * 2 - 1) + p.noiseSmoothing * smoothedNoise;
    const envelope = (1 - Math.exp(-t / p.attack)) * Math.exp(-t / p.decay);
    const primary = Math.sin(2 * Math.PI * p.frequency * t) * Math.exp(-t / p.tonalDecay) * p.primaryToneAmplitude;
    const secondary = Math.sin(2 * Math.PI * p.frequency * p.secondaryFrequencyRatio * t) * p.secondaryToneAmplitude;
    samples[i] = envelope * (smoothedNoise * p.noise + primary + secondary);
  }
  return samples;
}
