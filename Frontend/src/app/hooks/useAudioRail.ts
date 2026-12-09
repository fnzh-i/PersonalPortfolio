import { useEffect, type RefObject } from "react";
import { useInterfaceSound } from "../context/sound";
import { audioRailConfig as config, frequencyRanges, smoothIntensity, ambientIntensity, spotifyAmbientConfig } from "../config/audioRailConfig";

import { getLanyardClient } from "../services/lanyardClient";
import { PRESENCE_CONFIG } from "../config/presence";
import { musicClock, musicSession } from "../services/musicRhythm";
const musicActive = (snapshot:Parameters<typeof musicSession>[0], now:number)=>spotifyAmbientConfig.enabled && !!musicSession(snapshot,now);

export default function useAudioRail(ref: RefObject<HTMLElement | null>, enabled: boolean, count: number) {
  const { rail } = useInterfaceSound();
  useEffect(() => {
    const nav = ref.current;
    if (!rail || !nav || !enabled || !count) return;
    const presence = getLanyardClient(PRESENCE_CONFIG.enabled && PRESENCE_CONFIG.showSpotify ? PRESENCE_CONFIG.userId : "");
    const visuals = [...nav.querySelectorAll<HTMLElement>(".scroll-rail-line")];
    const values = new Float32Array(visuals.length);
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const visible = matchMedia("(min-width: 1024px) and (min-height: 560px)");
    const coarse = matchMedia("(pointer: coarse) and (max-width: 1279px)");
    let frame = 0, timer: ReturnType<typeof setTimeout> | undefined;
    let previous = 0, pulseTime = -Infinity, center = 0;
    let ambient = 0;
    let ranges: ReturnType<typeof frequencyRanges> = [];
    const allowed = () => config.enabled && !motion.matches && visible.matches && !coarse.matches && !document.hidden;
    const reset = () => {
      cancelAnimationFrame(frame); frame = 0; clearTimeout(timer);
      values.fill(0); ambient = 0; pulseTime = -Infinity;
      visuals.forEach(el => el.style.removeProperty("--rail-expansion"));
      nav.dataset.audioState = "idle";
    };
    const draw = (time: number) => {
      frame = 0;
      if (!allowed()) { reset(); return; }
      const elapsed = time - previous;
      if (elapsed < 1000 / config.maxFrameRate - 0.5) { frame = requestAnimationFrame(draw); return; }
      previous = time;
      const data = rail.read();
      if (data && !ranges.length) ranges = frequencyRanges(visuals.length, data.sampleRate, data.frequency.length);
      const amplitude = data ? Math.min(1, Math.sqrt(Math.max(0, (data.rms - config.silenceThreshold) * 8))) : 0;
      const listening = musicActive(presence.getSnapshot(), Date.now());
      const rhythm = musicClock.read(Date.now());
      const fade = listening ? spotifyAmbientConfig.fadeInMs : spotifyAmbientConfig.fadeOutMs;
      ambient += ((listening ? 1 : 0) - ambient) * (1 - Math.exp(-Math.min(elapsed, 64) / fade));
      if (!listening && ambient < 0.001) ambient = 0;
      const pulse = Math.max(0, 1 - (time - pulseTime) / (config.pulseDurationMs + config.neighborDelayMs * config.pulseRadius));
      let moving = false;
      visuals.forEach((visual, index) => {
        let energy = 0;
        if (data && amplitude > 0) {
          const [start, end] = ranges[index];
          let peak = 0;
          for (let bin = start; bin < end; bin++) {
            const value = data.frequency[bin] / 255;
            energy += value; peak = Math.max(peak, value);
          }
          energy = (0.6 * peak + 0.4 * energy / (end - start)) * amplitude;
        }
        const procedural = ambientIntensity(index, visuals.length, rhythm.beat * 1000 * Math.PI * 2 / 2.1) * ambient * spotifyAmbientConfig.maxExpansionPx / config.maxExpansionPx;
        const distance = Math.abs(index - center);
        const localTime = time - pulseTime - distance * config.neighborDelayMs;
        const impulse = distance <= config.pulseRadius && localTime >= 0
          ? Math.max(0, 1 - localTime / config.pulseDurationMs) * Math.exp(-distance / 2.6) : 0;
        const target = Math.min(1, Math.max(energy, procedural + impulse));
        const next = smoothIntensity(values[index], target, Math.min(elapsed, 64));
        values[index] = next < 0.001 && target === 0 ? 0 : next;
        visual.style.setProperty("--rail-expansion", String(values[index] * config.maxExpansionPx));
        moving ||= values[index] > 0;
      });
      nav.dataset.audioState = amplitude > 0 ? "reactive" : pulse > 0 ? "pulse" : ambient > 0 ? "ambient" : moving ? "settling" : "idle";
      if (moving || pulse > 0 || amplitude > 0 || listening) frame = requestAnimationFrame(draw);
      else if (rail.monitoring) timer = setTimeout(probe, 160);
    };
    function probe() {
      if (!allowed() || !rail?.monitoring) return;
      const data = rail.read();
      if (data && data.rms > config.silenceThreshold) wake();
      else timer = setTimeout(probe, 160);
    }
    function wake(target?: Element | null) {
      clearTimeout(timer);
      if (!allowed()) { reset(); return; }
      if (target !== undefined) {
        const anchor = target?.closest(".scroll-rail a, .scroll-rail button") ?? nav?.querySelector('[data-active="true"], [aria-current="location"]');
        center = Math.max(0, visuals.findIndex(el => anchor?.contains(el)));
        pulseTime = performance.now();
      }
      if (!frame) { previous = performance.now() - 17; frame = requestAnimationFrame(draw); }
    }
    const unsubscribe = rail.onWake(wake);
    const unsubscribePresence = presence.subscribe(() => wake());
    const visibility = () => { if (!allowed()) reset(); else if (rail.monitoring || musicActive(presence.getSnapshot(), Date.now())) wake(); };
    document.addEventListener("visibilitychange", visibility);
    motion.addEventListener("change", visibility);
    visible.addEventListener("change", visibility);
    coarse.addEventListener("change", visibility);
    if (rail.monitoring || musicActive(presence.getSnapshot(), Date.now())) wake();
    return () => {
      reset(); unsubscribe(); unsubscribePresence(); document.removeEventListener("visibilitychange", visibility);
      motion.removeEventListener("change", visibility); visible.removeEventListener("change", visibility); coarse.removeEventListener("change", visibility);
    };
  }, [rail, ref, enabled, count]);
}
