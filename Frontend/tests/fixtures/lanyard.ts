// Synthetic test data only. Never imported by production code.
import type { PresenceSettings } from "../../src/app/types/lanyard.ts";
export const TEST_ID = "603162667825365012";
export const settings: PresenceSettings = {
  enabled: true,
  userId: TEST_ID,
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
  hiddenTextPatterns: ["confidential"],
};
export function rawPresence(status = "online", now = Date.now()) {
  return {
    discord_user: {
      id: TEST_ID,
      username: "fixture_account",
      global_name: "Test Account (fixture)",
      avatar: null,
    },
    discord_status: status,
    active_on_discord_desktop: true,
    active_on_discord_mobile: false,
    active_on_discord_web: true,
    activities: [
      {
        id: "custom",
        type: 4,
        name: "Custom Status",
        state: "Building thoughtful things (fixture)",
        emoji: { name: "✨" },
      },
      {
        id: "editor",
        type: 0,
        name: "Visual Studio Code",
        application_id: "383226320970055681",
        details: "Editing example.tsx",
        state: "Workspace: Public demo fixture",
        timestamps: { start: now - 65000 },
        assets: {},
      },
      { id: "game", type: 0, name: "A game (fixture)" },
      { id: "spotify", type: 2, name: "Spotify" },
    ],
    listening_to_spotify: true,
    spotify: {
      song: "A synthetic song (fixture)",
      artist: "Test Artist",
      album: "Test Album",
      album_art_url: "https://i.scdn.co/image/fixture",
      track_id: "1234567890123456789012",
      timestamps: { start: now - 30000, end: now + 150000 },
    },
  };
}
