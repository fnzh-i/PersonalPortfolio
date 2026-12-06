import { createContext, useContext } from "react";
export const SoundContext = createContext({ enabled: false, toggle: () => {} });
export function useInterfaceSound() { return useContext(SoundContext); }
