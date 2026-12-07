import { spotifyAmbientConfig } from "../config/audioRailConfig.ts";
import type { PresenceSnapshot } from "../types/lanyard.ts";

export function spotifyAmbientActive(snapshot: PresenceSnapshot, now: number) {
  if (!spotifyAmbientConfig.enabled || snapshot.stale || !["live", "polling"].includes(snapshot.connection) || snapshot.updatedAt === null || now - snapshot.updatedAt > spotifyAmbientConfig.maxSnapshotAgeMs || now < snapshot.updatedAt) return false;
  const song = snapshot.data?.spotify;
  if (!song || snapshot.data?.status === "offline") return false;
  if (song.start !== undefined && song.start > now) return false;
  if (song.end !== undefined && song.end <= now) return false;
  return true;
}
