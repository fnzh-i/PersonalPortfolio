import { useEffect, useState, type ReactNode } from "react";
import { SoundContext } from "./sound";
import { AudioRail } from "../services/audioRail";
import { InterfaceAudio } from "../services/interfaceAudio";
import { delegateInterfaceSound } from "../services/interfaceInteractions";
import { soundConfig, soundPreference } from "../config/soundConfig";

export default function SoundProvider({ children }: { children: ReactNode }) {
  const [audio] = useState(() => new InterfaceAudio());
  const [rail] = useState(() => new AudioRail(audio));
  const [enabled, setEnabled] = useState(() => {
    try { return soundPreference(localStorage.getItem(soundConfig.storageKey)); }
    catch { return soundConfig.enabledByDefault; }
  });
  useEffect(() => {
    const detach = delegateInterfaceSound(audio);
    const unsubscribe = audio.subscribePlayed(target => rail.pulse(target));
    const sync = (event: StorageEvent) => {
      if (event.key === soundConfig.storageKey || event.key === null) {
        const next = soundPreference(event.key === null ? null : event.newValue);
        audio.setEnabled(next);
        setEnabled(next);
      }
    };
    window.addEventListener("storage", sync);
    return () => { detach(); unsubscribe(); window.removeEventListener("storage", sync); rail.dispose(); audio.dispose(); };
  }, [audio, rail]);
  useEffect(() => { audio.setEnabled(enabled); }, [audio, enabled]);
  const toggle = () => {
    const next = !audio.enabled;
    audio.setEnabled(next);
    setEnabled(next);
    try { localStorage.setItem(soundConfig.storageKey, String(next)); } catch { /* Session-only preference. */ }
    if (next) void audio.activate().then(ready => { if (ready) audio.play("press"); });
  };
  return <SoundContext.Provider value={{ enabled, toggle, rail }}>{children}</SoundContext.Provider>;
}
