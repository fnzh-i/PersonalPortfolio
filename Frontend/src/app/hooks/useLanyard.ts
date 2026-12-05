import { useSyncExternalStore } from "react";
import { getLanyardClient } from "../services/lanyardClient";
export function useLanyard(userId: string) {
  const client = getLanyardClient(userId);
  return useSyncExternalStore(
    client.subscribe,
    client.getSnapshot,
    client.getSnapshot,
  );
}
