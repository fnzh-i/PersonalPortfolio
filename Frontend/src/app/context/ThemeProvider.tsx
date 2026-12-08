import { emit } from "../features/undocumented/events";
import { useEffect, useState, type ReactNode } from "react";
import {
  ThemeContext,
  readPreference,
  THEME_KEY,
  type ThemePreference,
} from "./theme";
export default function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPreference] = useState<ThemePreference>(readPreference);
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const theme =
        preference === "system"
          ? media.matches
            ? "dark"
            : "light"
          : preference;
      document.documentElement.dataset.theme = theme;
      document.documentElement.style.colorScheme = theme;
    };
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [preference]);
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === THEME_KEY || event.key === null)
        setPreference(readPreference());
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  const select = (value: ThemePreference) => {
    setPreference(value);
    emit({type:"theme",theme:value,manual:true});
    try {
      localStorage.setItem(THEME_KEY, value);
    } catch {
      /* Appearance still works for this visit. */
    }
  };
  return (
    <ThemeContext.Provider value={{ preference, setPreference: select }}>
      {children}
    </ThemeContext.Provider>
  );
}
