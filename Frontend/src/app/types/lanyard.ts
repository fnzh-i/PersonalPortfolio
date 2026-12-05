export type DiscordStatus = "online" | "idle" | "dnd" | "offline";
export type Activity = {
  id: string;
  name: string;
  type: number;
  applicationId?: string;
  details?: string;
  state?: string;
  start?: number;
  end?: number;
  artwork?: string;
  emoji?: { name: string; url?: string };
};
export type Spotify = {
  song: string;
  artist: string;
  album: string;
  artwork?: string;
  trackId?: string;
  start?: number;
  end?: number;
};
export type Presence = {
  user: { id: string; username: string; displayName: string; avatar?: string };
  status: DiscordStatus;
  devices: string[];
  activities: Activity[];
  spotify: Spotify | null;
};
export type ConnectionState =
  | "loading"
  | "live"
  | "reconnecting"
  | "polling"
  | "unavailable"
  | "network-offline"
  | "hidden"
  | "unconfigured";
export type PresenceSnapshot = {
  connection: ConnectionState;
  data: Presence | null;
  updatedAt: number | null;
  stale: boolean;
};
export type PresenceSettings = {
  enabled: boolean;
  userId: string;
  showStatus: boolean;
  showApplication: boolean;
  showActivityDetails: boolean;
  showWorkspace: boolean;
  showElapsedTime: boolean;
  showCustomStatus: boolean;
  showSpotify: boolean;
  showDevices: boolean;
  hideFilenames: boolean;
  excludedApplications: readonly string[];
  hiddenTextPatterns: readonly string[];
};
