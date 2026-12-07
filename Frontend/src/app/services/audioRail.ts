import { audioRailConfig, amplitude } from "../config/audioRailConfig.ts";
import type { InterfaceAudio } from "./interfaceAudio.ts";

// Website-owned audio only. No external media, permissions, or independent context.
export class AudioRail {
  private audio: InterfaceAudio;
  private analyser?: AnalyserNode;
  private detach?: () => void;
  private wakeListeners = new Set<(target?: Element | null) => void>();
  private frequency = new Uint8Array(audioRailConfig.fftSize / 2);
  private waveform = new Float32Array(audioRailConfig.fftSize);
  private sources = new Set<AudioNode>();
  constructor(audio: InterfaceAudio) { this.audio = audio; }
  onWake(listener: (target?: Element | null) => void) {
    this.wakeListeners.add(listener);
    return () => { this.wakeListeners.delete(listener); };
  }
  private wake(target?: Element | null) { this.wakeListeners.forEach(listener => listener(target)); }
  private prepare() {
    const context = this.audio.getAnalysisContext();
    if (!this.analyser || this.analyser.context !== context) {
      this.detach?.(); this.analyser?.disconnect();
      this.analyser = context.createAnalyser();
      Object.assign(this.analyser, { fftSize: audioRailConfig.fftSize, smoothingTimeConstant: audioRailConfig.smoothing, minDecibels: -90, maxDecibels: -20 });
    }
    this.detach?.();
    this.detach = this.audio.connectAnalysis(this.analyser);
    return context;
  }
  pulse(target?: Element | null) {
    if (!audioRailConfig.enabled) return;
    try { this.prepare(); } catch { /* Playback notification can still drive the envelope. */ }
    this.wake(target ?? null);
  }
  read() {
    if (!this.audio.enabled && !this.monitoring) return null;
    const analyser = this.analyser;
    if (!analyser || analyser.context.state !== "running") return null;
    analyser.getByteFrequencyData(this.frequency);
    analyser.getFloatTimeDomainData(this.waveform);
    return { frequency: this.frequency, rms: amplitude(this.waveform), sampleRate: analyser.context.sampleRate };
  }
  getContext() { return this.audio.getAnalysisContext(); }
  // Optional integration for future website players; caller owns playback/activation.
  connectSource(node: AudioNode) {
    this.prepare();
    if (node.context !== this.analyser!.context) throw new Error("Use the shared interface AudioContext");
    node.connect(this.analyser!); this.sources.add(node); this.wake();
    let connected = true;
    return () => {
      if (!connected) return;
      connected = false;
      try { node.disconnect(this.analyser!); } catch { /* Already detached. */ }
      this.sources.delete(node); this.wake();
    };
  }
  get monitoring() { return this.sources.size > 0; }
  dispose() {
    this.detach?.(); this.detach = undefined;
    for (const source of this.sources) {
      try { source.disconnect(this.analyser!); } catch { /* Already detached. */ }
    }
    this.sources.clear(); this.analyser?.disconnect(); this.analyser = undefined;
  }
}
