import { createContext, useContext } from "react";
import type { AudioRail } from "../services/audioRail";
export const SoundContext = createContext<{ enabled: boolean; toggle: () => void; rail?: AudioRail }>({ enabled: false, toggle: () => {} });
export function useInterfaceSound() { return useContext(SoundContext); }
