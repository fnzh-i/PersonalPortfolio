import type { PresenceSettings } from "../types/lanyard";

// Public account ID confirmed by the portfolio owner. No authentication token is needed.
export const PRESENCE_CONFIG: PresenceSettings = {
  enabled: import.meta.env.VITE_LIVE_PRESENCE_ENABLED !== "false",
  userId: (import.meta.env.VITE_DISCORD_USER_ID ?? "603162667825365012").trim(),
  showStatus: true,
  showApplication: true,
  showActivityDetails: true,
  showWorkspace: true,
  showElapsedTime: true,
  showCustomStatus: true,
  showSpotify: true,
  showDevices: true,
  hideFilenames: false,
  excludedApplications: [],
  // Add exact, case-insensitive phrases you do not want published in rich presence.
  hiddenTextPatterns: ["confidential", "private workspace"],
};
