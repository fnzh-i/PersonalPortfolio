import { useRef, useState } from "react";
import { PRESENCE_CONFIG } from "../../config/presence";
import { useLanyard } from "../../hooks/useLanyard";
import { usePresenceClock } from "../../hooks/usePresenceClock";
import {
  elapsedActivity,
  formatDuration,
  playbackProgress,
  publicActivityText,
  selectActivities,
} from "../../services/lanyard";
import type { Activity, PresenceSettings, Spotify } from "../../types/lanyard";
import ActivityArtwork from "./ActivityArtwork";

const statusLabels = {
  online: "Online",
  idle: "Idle",
  dnd: "Do Not Disturb",
  offline: "Offline",
};
const connectionLabels = {
  loading: "Connecting",
  live: "Live connection",
  reconnecting: "Reconnecting",
  polling: "REST fallback · 45s updates",
  unavailable: "Presence unavailable",
  "network-offline": "Browser offline",
  hidden: "Updates paused",
  unconfigured: "Account not configured",
};
function StatusEmoji({ name, url }: { name: string; url?: string }) {
  const [failed, setFailed] = useState<string>();
  return url && failed !== url ? (
    <img
      className="presence-emoji"
      src={url}
      alt={name}
      width="18"
      height="18"
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(url)}
    />
  ) : (
    <span>{name}</span>
  );
}
function CurrentActivity({
  activity,
  now,
  showElapsed,
}: {
  activity: Activity;
  now: number;
  showElapsed: boolean;
}) {
  const elapsed = elapsedActivity(activity.start, now);
  return (
    <article className="presence-item">
      <ActivityArtwork src={activity.artwork} label={activity.name} />
      <div className="presence-item-copy">
        <h4 title={activity.name}>{activity.name}</h4>
        {activity.details && <p title={activity.details}>{activity.details}</p>}
        {activity.state && (
          <p className="presence-workspace" title={activity.state}>{activity.state}</p>
        )}
        {showElapsed && elapsed !== null && (
          <span className="presence-time" aria-live="off">
            {formatDuration(elapsed)} elapsed
          </span>
        )}
      </div>
    </article>
  );
}
function SpotifyNowPlaying({ song, now }: { song: Spotify; now: number }) {
  const progress = playbackProgress(song, now);
  if (progress?.ended)
    return (
      <p className="presence-empty">
        Playback window ended. Waiting for a Spotify update.
      </p>
    );
  return (
    <div className="presence-item presence-spotify" tabIndex={0} role="region" aria-label="Spotify track details">
      <ActivityArtwork src={song.artwork} label="Spotify" />
      <div className="presence-item-copy">
        <h4 title={song.song}>
          {song.trackId ? (
            <a
              href={`https://open.spotify.com/track/${song.trackId}`}
              target="_blank"
              rel="noreferrer"
            >
              {song.song} ↗
            </a>
          ) : (
            song.song
          )}
        </h4>
        <p title={song.artist}>{song.artist}</p>
        {song.album && <p className="presence-album" title={song.album}>{song.album}</p>}
        {progress && (
          <div className="presence-playback" aria-live="off">
            <progress
              value={progress.elapsed}
              max={progress.duration}
              aria-label="Spotify playback progress"
            />
            <div className="presence-playback-times">
              <span>{formatDuration(progress.elapsed, false)}</span>
              <span>{formatDuration(progress.duration, false)}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
export default function LivePresence({
  config = PRESENCE_CONFIG,
}: {
  config?: PresenceSettings;
}) {
  const section = useRef<HTMLElement>(null);
  const snapshot = useLanyard(config.enabled ? config.userId : "");
  const current = snapshot.stale ? null : snapshot.data;
  const activities = current ? selectActivities(current, config) : [];
  const song = config.showSpotify ? current?.spotify : null;
  const hasActivityClock = activities.some(
    (activity) =>
      config.showElapsedTime &&
      activity.start !== undefined &&
      snapshot.updatedAt !== null &&
      activity.start <= snapshot.updatedAt,
  );
  const hasPlaybackClock = Boolean(
    song &&
    snapshot.updatedAt !== null &&
    playbackProgress(song, snapshot.updatedAt)?.ended === false,
  );
  const now = usePresenceClock(
    hasActivityClock || hasPlaybackClock,
    section,
    hasActivityClock ? undefined : song?.end,
  );
  if (!config.enabled) return null;
  const custom = config.showCustomStatus
    ? current?.activities.find((activity) => activity.type === 4)
    : undefined;
  const customText = custom
    ? publicActivityText(custom.state, config)
    : undefined;
  const known = snapshot.data;
  const status = config.showStatus && known ? statusLabels[known.status] : null;
  const unavailable = [
    "unavailable",
    "network-offline",
    "hidden",
    "reconnecting",
  ].includes(snapshot.connection);
  return (
    <section
      ref={section}
      className="live-presence"
      id="live-presence"
      tabIndex={-1}
      aria-labelledby="live-presence-title"
    >
      <span id="presence" className="presence-anchor" aria-hidden="true" />
      <div className="presence-heading">
        <h2 id="live-presence-title">
          CURRENTLY<span className="accent">.</span>
        </h2>
        <p className="presence-connection" role="status">
          {connectionLabels[snapshot.connection]}
          {snapshot.stale ? " · last known data" : ""}
        </p>
      </div>
      <div className="presence-body">
        <div className="presence-profile" tabIndex={0} role="region" aria-label="Discord presence details">
          <h3 className="eyebrow">01 / Discord presence</h3>
          <div className="presence-identity">
            <ActivityArtwork src={known?.user.avatar} label="FN.SH" avatar />
            <div className="presence-identity-copy">
              <p className="presence-name">
                {known ? (
                  <a
                    href={`https://discord.com/users/${known.user.id}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {known.user.displayName} ↗
                  </a>
                ) : (
                  "FN.SH"
                )}
              </p>
              {config.showStatus && (
                <p className="presence-status" role="status" aria-atomic="true">
                  <span
                    className="presence-dot"
                    data-status={
                      !snapshot.stale && known ? known.status : "unavailable"
                    }
                    aria-hidden="true"
                  />
                  {status
                    ? `${snapshot.stale ? "Last known: " : ""}${status}`
                    : snapshot.connection === "loading"
                      ? "Loading Discord status…"
                      : "Presence Unavailable"}
                </p>
              )}
              {config.showDevices && current && current.devices.length > 0 && (
                <p className="presence-devices">{current.devices.join(" / ")}</p>
              )}
            </div>
          </div>
          {custom && (customText || custom.emoji) && (
            <p className="presence-custom" title={customText}>
              {custom.emoji && (
                <StatusEmoji name={custom.emoji.name} url={custom.emoji.url} />
              )}
              {customText}
            </p>
          )}
        </div>
        {config.showApplication && (
          <div className="presence-block">
            <h3 className="eyebrow">02 / Current activity</h3>
            {activities.length ? (
              <div className="presence-activities" tabIndex={0} role="region" aria-label="Shared application activities">{activities.map((activity) => (
                <CurrentActivity
                  key={activity.id}
                  activity={activity}
                  now={now}
                  showElapsed={config.showElapsedTime}
                />
              ))}</div>
            ) : (
              <p className="presence-empty">
                {snapshot.connection === "loading"
                  ? "Loading shared activity…"
                  : unavailable
                    ? "Live activity is unavailable."
                    : snapshot.connection === "unconfigured"
                      ? "Configure a Discord account to show activity."
                      : "No shared application activity."}
              </p>
            )}
          </div>
        )}
        {config.showSpotify && (
          <div className="presence-block">
            <h3 className="eyebrow">03 / Now playing</h3>
            {song ? (
              <SpotifyNowPlaying song={song} now={now} />
            ) : (
              <p className="presence-empty">
                {snapshot.stale || unavailable
                  ? "Listening updates unavailable."
                  : snapshot.connection === "loading"
                    ? "Checking Spotify…"
                    : "NOT PLAYING"}
              </p>
            )}
          </div>
        )}
      </div>
      <p className="presence-provider">
        Public Discord activity via{" "}
        <a
          href="https://github.com/Phineas/lanyard"
          target="_blank"
          rel="noreferrer"
        >
          Lanyard ↗
        </a>
        {snapshot.updatedAt !== null && (
          <span>
            {" "}
            · Updated{" "}
            <time dateTime={new Date(snapshot.updatedAt).toISOString()}>
              {new Date(snapshot.updatedAt).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </time>
          </span>
        )}
      </p>
    </section>
  );
}
