import type {
  Activity,
  DiscordStatus,
  Presence,
  PresenceSettings,
  Spotify,
} from "../types/lanyard.ts";
export const LANYARD_REST = "https://api.lanyard.rest/v1/users/";
export const LANYARD_SOCKET = "wss://api.lanyard.rest/socket";
export const validDiscordId = (value: string) => /^\d{17,20}$/.test(value);
const record = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
const text = (value: unknown, max = 512) =>
  typeof value === "string" ? value.slice(0, max).trim() : "";
const timestamp = (value: unknown) =>
  typeof value === "number" &&
  Number.isFinite(value) &&
  value > 0 &&
  value <= 8640000000000000
    ? value
    : undefined;
const hosts = new Set([
  "cdn.discordapp.com",
  "media.discordapp.net",
  "i.scdn.co",
  "mosaic.scdn.co",
]);
export function trustedArtwork(value: unknown): string | undefined {
  if (typeof value !== "string" || value.length > 2048) return;
  try {
    const url = new URL(value);
    if (
      url.protocol === "https:" &&
      hosts.has(url.hostname) &&
      !url.username &&
      !url.password &&
      (!url.port || url.port === "443")
    )
      return url.href;
  } catch {
    /* Unsupported asset. */
  }
}
export function activityArtwork(
  applicationId: unknown,
  asset: unknown,
): string | undefined {
  if (typeof asset !== "string") return;
  if (asset.startsWith("mp:")) {
    const path = asset.slice(3);
    if (
      !/^external\/[A-Za-z0-9_./%?=&:+~-]+$/.test(path) ||
      path.includes("..")
    )
      return;
    return trustedArtwork(`https://media.discordapp.net/${path}`);
  }
  if (asset.startsWith("spotify:") && /^[a-f0-9]+$/i.test(asset.slice(8)))
    return `https://i.scdn.co/image/${asset.slice(8)}`;
  if (asset.startsWith("https:")) return trustedArtwork(asset);
  if (
    typeof applicationId === "string" &&
    validDiscordId(applicationId) &&
    /^\d{5,25}$/.test(asset)
  )
    return `https://cdn.discordapp.com/app-assets/${applicationId}/${asset}.png`;
}
export function parsePresence(
  value: unknown,
  expectedId: string,
): Presence | null {
  const source = record(value),
    user = record(source.discord_user);
  const statuses: DiscordStatus[] = ["online", "idle", "dnd", "offline"];
  if (
    !validDiscordId(expectedId) ||
    user.id !== expectedId ||
    typeof user.username !== "string" ||
    !statuses.includes(source.discord_status as DiscordStatus)
  )
    return null;
  const hash = text(user.avatar, 100);
  const avatar = /^(?:a_)?[a-f0-9]{16,64}$/i.test(hash)
    ? `https://cdn.discordapp.com/avatars/${expectedId}/${hash}.png?size=96`
    : undefined;
  const activities: Activity[] = (
    Array.isArray(source.activities) ? source.activities : []
  )
    .slice(0, 20)
    .flatMap((item, index) => {
      const activity = record(item),
        assets = record(activity.assets),
        times = record(activity.timestamps),
        emoji = record(activity.emoji);
      const name = text(activity.name, 160);
      if (
        !name ||
        typeof activity.type !== "number" ||
        !Number.isInteger(activity.type) ||
        activity.type < 0 ||
        activity.type > 5
      )
        return [];
      const emojiName = text(emoji.name, 100);
      const emojiId = text(emoji.id, 25);
      return [
        {
          id: text(activity.id, 100) || `${index}-${name}`,
          name,
          type: activity.type,
          applicationId:
            typeof activity.application_id === "string" &&
            validDiscordId(activity.application_id)
              ? activity.application_id
              : undefined,
          details: text(activity.details) || undefined,
          state: text(activity.state) || undefined,
          start: timestamp(times.start),
          end: timestamp(times.end),
          artwork:
            activityArtwork(activity.application_id, assets.large_image) ??
            activityArtwork(activity.application_id, assets.small_image),
          ...(emojiName
            ? {
                emoji: {
                  name: emojiName,
                  ...(validDiscordId(emojiId)
                    ? {
                        url: `https://cdn.discordapp.com/emojis/${emojiId}.${emoji.animated === true ? "gif" : "png"}`,
                      }
                    : {}),
                },
              }
            : {}),
        },
      ];
    });
  const song = record(source.spotify),
    times = record(song.timestamps);
  let spotify: Spotify | null = null;
  if (
    source.listening_to_spotify === true &&
    text(song.song) &&
    text(song.artist)
  )
    spotify = {
      song: text(song.song),
      artist: text(song.artist),
      album: text(song.album),
      artwork: trustedArtwork(song.album_art_url),
      trackId:
        typeof song.track_id === "string" &&
        /^[A-Za-z0-9]{22}$/.test(song.track_id)
          ? song.track_id
          : undefined,
      start: timestamp(times.start),
      end: timestamp(times.end),
    };
  const status = source.discord_status as DiscordStatus;
  return {
    user: {
      id: expectedId,
      username: text(user.username, 100),
      displayName: text(user.global_name, 100) || text(user.username, 100),
      avatar,
    },
    status,
    devices:
      status === "offline"
        ? []
        : [
            ["Desktop", source.active_on_discord_desktop],
            ["Mobile", source.active_on_discord_mobile],
            ["Web", source.active_on_discord_web],
          ]
            .filter(([, active]) => active === true)
            .map(([name]) => name as string),
    activities: status === "offline" ? [] : activities,
    spotify: status === "offline" ? null : spotify,
  };
}
export function publicActivityText(
  value: string | undefined,
  config: PresenceSettings,
): string | undefined {
  if (!value) return;
  if (
    config.hiddenTextPatterns.some(
      (pattern) =>
        pattern && value.toLowerCase().includes(pattern.toLowerCase()),
    )
  )
    return;
  if (/(?:bearer\s+|(?:password|token|secret)\s*[:=])\S+/i.test(value)) return;
  if (
    config.hideFilenames &&
    /(?:[A-Za-z0-9_.-]+\.(?:tsx?|jsx?|py|php|sql|json|ya?ml|env|md|txt|swift|kt|java|cs|cpp|h|sh)|(?:\/Users\/|\/home\/|[A-Z]:\\))/i.test(
      value,
    )
  )
    return;
  return value;
}
export function selectActivities(
  presence: Presence,
  config: PresenceSettings,
): Activity[] {
  if (!config.showApplication) return [];
  return presence.activities
    .filter(
      (activity) =>
        activity.type !== 4 &&
        !/^spotify$/i.test(activity.name) &&
        !config.excludedApplications.some(
          (name) => name.toLowerCase() === activity.name.toLowerCase(),
        ),
    )
    .map((activity) => ({
      ...activity,
      details: config.showActivityDetails
        ? publicActivityText(activity.details, config)
        : undefined,
      state: config.showWorkspace
        ? publicActivityText(activity.state, config)
        : undefined,
    }))
    .sort((a, b) => {
      const priority = (activity: Activity) =>
        /visual studio|vscode|jetbrains|intellij|pycharm|webstorm|rider|android studio|xcode|cursor/i.test(
          activity.name,
        )
          ? 0
          : activity.type === 0
            ? 2
            : 1;
      return priority(a) - priority(b);
    });
}
export function formatDuration(milliseconds: number, hours = true): string {
  const seconds = Math.max(
    0,
    Math.floor(Number.isFinite(milliseconds) ? milliseconds / 1000 : 0),
  );
  const h = Math.floor(seconds / 3600),
    m = Math.floor(seconds / 60) % 60,
    s = seconds % 60;
  return hours || h > 0
    ? [h, m, s].map((n) => String(n).padStart(2, "0")).join(":")
    : [m, s].map((n) => String(n).padStart(2, "0")).join(":");
}
export function elapsedActivity(
  start: number | undefined,
  now: number,
): number | null {
  return start !== undefined &&
    Number.isFinite(start) &&
    start > 0 &&
    start <= now
    ? now - start
    : null;
}
export function playbackProgress(song: Spotify, now: number) {
  if (
    song.start === undefined ||
    song.end === undefined ||
    song.end <= song.start ||
    song.start > now
  )
    return null;
  const duration = song.end - song.start;
  return {
    elapsed: Math.min(duration, Math.max(0, now - song.start)),
    duration,
    ended: now >= song.end,
  };
}
export async function fetchPresence(
  userId: string,
  signal: AbortSignal,
): Promise<Presence> {
  const response = await fetch(`${LANYARD_REST}${userId}`, {
    signal,
    credentials: "omit",
    referrerPolicy: "no-referrer",
  });
  if (!response.ok) throw new Error("Presence unavailable");
  const body = record(await response.json());
  const presence =
    body.success === true ? parsePresence(body.data, userId) : null;
  if (!presence) throw new Error("Invalid presence response");
  return presence;
}
