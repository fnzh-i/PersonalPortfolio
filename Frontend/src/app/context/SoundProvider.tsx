import { useEffect, useState, type ReactNode } from "react";
import { SoundContext } from "./sound";
import { InterfaceAudio } from "../services/interfaceAudio";
import { delegateInterfaceSound } from "../services/interfaceInteractions";
import { soundConfig } from "../config/soundConfig";

export default function SoundProvider({ children }: { children: ReactNode }) {
  const [audio] = useState(() => new InterfaceAudio());
  const [enabled, setEnabled] = useState(() => {
    try { return localStorage.getItem(soundConfig.storageKey) === "true"; }
    catch { return soundConfig.enabledByDefault; }
  });
  useEffect(() => {
    const detach = delegateInterfaceSound(audio);
    const sync = (event: StorageEvent) => {
      if (event.key === soundConfig.storageKey || event.key === null) {
        const next = event.key !== null && event.newValue === "true";
        audio.setEnabled(next);
        setEnabled(next);
      }
    };
    window.addEventListener("storage", sync);
    return () => { detach(); window.removeEventListener("storage", sync); audio.dispose(); };
  }, [audio]);
  useEffect(() => { audio.setEnabled(enabled); }, [audio, enabled]);
  const toggle = () => {
    const next = !audio.enabled;
    audio.setEnabled(next);
    setEnabled(next);
    try { localStorage.setItem(soundConfig.storageKey, String(next)); } catch { /* Session-only preference. */ }
    if (next) void audio.activate().then(ready => { if (ready) audio.play("press"); });
  };
  return <SoundContext.Provider value={{ enabled, toggle }}>{children}</SoundContext.Provider>;
}
