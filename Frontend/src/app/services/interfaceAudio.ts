import { createBubblePop, soundConfig, type InterfaceSound } from "../config/soundConfig.ts";

export class InterfaceAudio {
  private context?: AudioContext;
  private buffers?: Record<InterfaceSound, AudioBuffer>;
  private master?: GainNode;
  private voices = new Set<AudioBufferSourceNode>();
  private lastPlayed = { hover: -Infinity, press: -Infinity };
  private suspension?: Promise<void>;
  enabled = false;
  private played = new Set<(target?: Element | null) => void>();
  subscribePlayed(listener: (target?: Element | null) => void) {
    this.played.add(listener);
    return () => { this.played.delete(listener); };
  }

  // One shared context, also available to explicitly authorized visual sources.
  getAnalysisContext(): AudioContext {
    if (!this.context || this.context.state === "closed") {
      const Constructor = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Constructor) throw new Error("Web Audio unavailable");
      this.context = new Constructor();
    }
    return this.context;
  }

  connectAnalysis(node: AudioNode) {
    const master = this.master;
    master?.connect(node);
    return () => { try { master?.disconnect(node); } catch { /* Already detached. */ } };
  }

  // Call synchronously from a trusted activation handler, never from hover.
  async activate(): Promise<boolean> {
    if (!this.enabled || document.hidden) return false;
    try {
      if (this.context?.state === "closed") this.dispose();
      if (!this.master) {
        const context = this.getAnalysisContext();
        const buffer = (sound: InterfaceSound) => {
          const samples = createBubblePop(context.sampleRate, sound);
          const result = context.createBuffer(1, samples.length, context.sampleRate);
          result.copyToChannel(samples, 0);
          return result;
        };
        this.buffers = { hover: buffer("hover"), press: buffer("press") };
        this.master = context.createGain();
        this.master.gain.value = soundConfig.masterGain;
        this.master.connect(context.destination);
      }
      return await this.restore();
    } catch { return false; }
  }

  // Restore only an already activated context; returning never opts into audio.
  async restore(): Promise<boolean> {
    const context = this.context;
    if (!context || !this.enabled || document.hidden) return false;
    try {
      // A quick return can race the previous tab's asynchronous suspension.
      await this.suspension;
      if (this.context !== context || !this.enabled || document.hidden || context.state === "closed") return false;
      if (context.state !== "running") await context.resume();
      return this.context === context && context.state === "running" && this.enabled && !document.hidden;
    } catch { return false; }
  }

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (this.master && this.context) this.master.gain.setValueAtTime(enabled ? soundConfig.masterGain : 0, this.context.currentTime);
    if (!enabled) this.stop();
  }

  play(sound: InterfaceSound = "hover", target?: Element | null) {
    const context = this.context;
    if (!this.enabled || document.hidden || context?.state !== "running" || !this.buffers || !this.master) return;
    const now = performance.now();
    if (now - this.lastPlayed[sound] < soundConfig.cooldownMs) return;
    try {
      const source = context.createBufferSource();
      source.buffer = this.buffers[sound];
      source.connect(this.master);
      source.onended = () => { source.disconnect(); this.voices.delete(source); };
      this.voices.add(source);
      source.start();
      this.lastPlayed[sound] = now;
      this.played.forEach(listener => listener(target));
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
    if (this.context?.state === "running") this.suspension = this.context.suspend().catch(() => {});
  }

  dispose() {
    this.stop();
    this.master?.disconnect();
    void this.context?.close().catch(() => {});
    this.context = undefined;
    this.buffers = undefined;
    this.master = undefined;
    this.suspension = undefined;
    this.lastPlayed = { hover: -Infinity, press: -Infinity };
  }
}
