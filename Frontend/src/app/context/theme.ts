import { createContext, useContext } from "react";
export type ThemePreference = "system" | "light" | "dark";
export const THEME_KEY = "fnsh-appearance";
export function readPreference(): ThemePreference {
  try {
    const value = localStorage.getItem(THEME_KEY);
    return value === "light" || value === "dark" ? value : "system";
  } catch {
    return "system";
  }
}
export const ThemeContext = createContext<{
  preference: ThemePreference;
  setPreference: (value: ThemePreference) => void;
}>({ preference: "system", setPreference: () => {} });
export const useTheme = () => useContext(ThemeContext);
