import { bubblePopPcm, bubblePopSampleRate, spaceBubblePopPcm } from "./bubblePopSample.ts";

export type InterfaceSound = "hover" | "press";

export const soundConfig = {
  profile: "satisfaction-bubble-pop", durationMs: 62, cooldownMs: 65,
  masterGain: 0.20, enabledByDefault: true,
  storageKey: "fnsh-sound-enabled",
} as const;

// Resample the original recording for the device's AudioContext rate.
// No synthesized substitute, random pitch, or extra filtering is applied.
export function createBubblePop(sampleRate: number, sound: InterfaceSound = "hover"): Float32Array<ArrayBuffer> {
  const bytes = Uint8Array.from(atob(sound === "press" ? spaceBubblePopPcm : bubblePopPcm), char => char.charCodeAt(0));
  const pcm = new DataView(bytes.buffer);
  const frames = bytes.length / 2;
  const samples = new Float32Array(Math.round(frames * sampleRate / bubblePopSampleRate));
  for (let i = 0; i < samples.length; i++) {
    const position = i * bubblePopSampleRate / sampleRate;
    const left = Math.min(Math.floor(position), frames - 1);
    const right = Math.min(left + 1, frames - 1);
    const fraction = position - left;
    samples[i] = (pcm.getInt16(left * 2, true) * (1 - fraction) + pcm.getInt16(right * 2, true) * fraction) / 32768;
  }
  return samples;
}

// Missing or invalid storage uses the default; an explicit mute always wins.
export function soundPreference(value: string | null): boolean {
  return value === "true" ? true : value === "false" ? false : soundConfig.enabledByDefault;
}
