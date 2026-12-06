import { createMechanicalTick, mechanicalTickPreset, soundConfig } from "../config/soundConfig.ts";

export class InterfaceAudio {
  private context?: AudioContext;
  private buffer?: AudioBuffer;
  private master?: GainNode;
  private voices = new Set<AudioBufferSourceNode>();
  private lastPlayed = -Infinity;
  enabled = false;

  // Call synchronously from a trusted activation handler, never from hover.
  async activate(): Promise<boolean> {
    if (!this.enabled || document.hidden) return false;
    try {
      if (!this.context) {
        const Constructor = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Constructor) return false;
        const context = new Constructor();
        this.context = context;
        this.buffer = context.createBuffer(1, Math.floor(context.sampleRate * mechanicalTickPreset.duration), context.sampleRate);
        this.buffer.copyToChannel(createMechanicalTick(context.sampleRate), 0);
        const filter = context.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = mechanicalTickPreset.cutoff;
        filter.Q.value = mechanicalTickPreset.filterQ;
        this.master = context.createGain();
        this.master.gain.value = soundConfig.masterGain;
        filter.connect(this.master);
        this.master.connect(context.destination);
        this.filter = filter;
      }
      const context = this.context;
      if (context.state === "suspended") await context.resume();
      return this.context === context && context.state === "running" && this.enabled && !document.hidden;
    } catch { return false; }
  }
  private filter?: BiquadFilterNode;

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (this.master && this.context) this.master.gain.setValueAtTime(enabled ? soundConfig.masterGain : 0, this.context.currentTime);
    if (!enabled) this.stop();
  }

  play() {
    const context = this.context;
    if (!this.enabled || document.hidden || context?.state !== "running" || !this.buffer || !this.filter) return;
    const now = performance.now();
    if (now - this.lastPlayed < soundConfig.cooldownMs) return;
    try {
      const source = context.createBufferSource();
      source.buffer = this.buffer;
      source.connect(this.filter);
      source.onended = () => { source.disconnect(); this.voices.delete(source); };
      this.voices.add(source);
      source.start();
      this.lastPlayed = now;
    } catch { /* Audio failure must never interrupt the interface. */ }
  }

  stop() {
    for (const source of this.voices) {
      source.onended = null;
      try { source.stop(); } catch { /* Already ended. */ }
      source.disconnect();
    }
    this.voices.clear();
  }

  hide() {
    this.stop();
    if (this.context?.state === "running") void this.context.suspend().catch(() => {});
  }

  dispose() {
    this.stop();
    this.filter?.disconnect();
    this.master?.disconnect();
    void this.context?.close().catch(() => {});
    this.context = undefined;
    this.buffer = undefined;
    this.filter = undefined;
    this.master = undefined;
    this.lastPlayed = -Infinity;
  }
}
