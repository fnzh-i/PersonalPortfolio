# Live presence beneath FIG. 01

The Currently panel spans the homepage width beneath the hero text and FIG. 01 portrait. It uses the confirmed public Discord account `603162667825365012`. No Discord authentication, visitor account access, bot token, or Spotify OAuth is required.

## Reference implementation

The local Redrum source was read without modification. Its `assets/index.js` fetches Lanyard REST data, uses `users.json` to select an account by folder, and renders status, avatars, custom status, and activity artwork through DOM insertion. Discord asset IDs and Spotify artwork keys informed the new resolver.

The portfolio replaces manual DOM construction with React components, validates incoming data, and shares one connection for the configured account. It excludes Redrum's multi-user directory, audio/video playback, visual theme, tilt effects, raw custom-emoji HTML, redirects, and HTML page refresh. It does not fetch presence for any other Redrum member.

## Configuration

`src/app/config/presence.ts` is the central configuration. All eight requested display flags are enabled:

```json
{
  "showStatus": true,
  "showApplication": true,
  "showActivityDetails": true,
  "showWorkspace": true,
  "showElapsedTime": true,
  "showCustomStatus": true,
  "showSpotify": true,
  "showDevices": true
}
```

The verified account ID is the default. To override it, set the public value `VITE_DISCORD_USER_ID` in `.env.local` and restart Vite. An explicitly empty ID shows Account not configured and creates no connection.

Disable the feature with `VITE_LIVE_PRESENCE_ENABLED=false`, or `enabled: false` in the configuration. To hide individual fields, set their flags to false. `showWorkspace` controls activity state text, including workspace information when supplied by the application.

Additional controls:

- `hideFilenames: true` suppresses text containing common source filenames or local paths. It is currently false to show the detailed fields requested by the owner.
- `excludedApplications` accepts exact application names, case-insensitively.
- `hiddenTextPatterns` accepts case-insensitive phrases that must not appear in detailed public activity text.

The application also suppresses obvious token/password assignment strings. It cannot determine whether an otherwise ordinary workspace name is confidential. Before sharing confidential work through Discord Rich Presence, hide its fields, exclude the application, or add appropriate phrases to the configuration. The current all-on settings intentionally expose publicly shared details, state/workspace, custom status, devices, and music.

A Discord ID is public. Never put a bot token or other credential in a `VITE_` variable. Lanyard must already monitor the account. If a new account is unavailable, follow the setup in the [official Lanyard project](https://github.com/Phineas/lanyard), which describes joining its Discord server. This implementation does not register accounts automatically.

## Connection and state

`lanyardClient.ts` owns the connection and state; `useLanyard` subscribes through `useSyncExternalStore`. Clients are shared by account ID. A zero-delay final-unsubscribe cleanup allows React Strict Mode's immediate resubscription to reuse one session.

At startup, an initial REST request and WebSocket connection run without blocking the page. The socket uses the official Hello/Initialize protocol, subscribes only to the configured ID, and sends heartbeats at the supplied interval. Valid initial-state and presence-update events refresh the same React store. A newer socket state cannot be overwritten by a late REST response.

A ten-second handshake deadline detects failed connections. Reconnect delays grow from one second to a maximum of thirty seconds. While the socket is unavailable, non-overlapping REST polling refreshes every forty-five seconds. Requests time out after eight seconds. Successful WebSocket initialization stops fallback polling.

Browser offline or hidden-tab transitions close the socket, abort requests, and clear connection timers. Online/visible transitions restore one session. Unmounting removes listeners, observation, heartbeat, request timeout, reconnect, and polling work.

Failed or paused updates are labeled as unavailable, reconnecting, browser offline, or paused. Cached identity/status is explicitly last known, and obsolete activity/music is not presented as current. Cached data older than five minutes is discarded when re-evaluated. Discord Offline is a valid presence state, separate from network/API failure.

## Data and artwork

The parser accepts only the configured account, checks required status/user fields, bounds external text and activity counts, and tolerates missing optional data. Unknown fields and Lanyard KV values are not exposed.

Activity rendering prioritizes recognizable development tools. Custom status and Spotify are excluded from the application list to avoid duplicates. Text is rendered as React text; no external HTML is inserted.

Artwork supports numeric Discord application assets, official Discord media-proxy assets, Spotify artwork keys, and allowlisted HTTPS artwork URLs. Unsupported formats and failed images use a neutral local letter tile. Custom Discord emoji uses validated IDs; image failures fall back without retry loops.

The only remote artwork hosts are Discord's CDN/media proxy and Spotify's artwork hosts. The browser talks directly to Lanyard with credentials omitted. There is no new server endpoint or token storage.

## Local clocks

A single visible-section clock updates elapsed application time and Spotify progress from timestamps. The clock stops when the section or document is hidden, and is removed when no relevant timestamp remains. Timers do not accumulate elapsed increments and are not live-announced every second.

Spotify progress is clamped to the supplied start/end window. Ended windows show a waiting-for-update state instead of presenting the previous track as currently playing. Missing or future timestamps omit progress/elapsed values. The UI does not infer a paused state, play audio, or offer playback controls.

## Presentation

The section uses the existing light/dark theme, paper/ink/cobalt palette, thin borders, square artwork, and small editorial labels. Status colors are centralized theme tokens and always accompanied by words. Long text wraps at 320px. Meaningful connection/status changes use small live regions; second-by-second clocks do not.

Discord presence, current activity, and music sit in three horizontal columns. Container queries adapt to the available panel width: at 760px or less, two columns share the first row and music spans the second; at 500px or less, the sections stack. Custom status remains with the Discord identity. Dividers switch from vertical to horizontal as the layout wraps, and all enabled details remain visible.

## Verification

The confirmed account was checked through the real REST endpoint and an actual WebSocket Hello/Initialize exchange. A browser connection also reached Live connection and displayed genuine status and application data. Real listening data was observed during API verification; live screenshots reflect the account at capture time and may show Not Playing.

Automated fixtures are clearly named and labeled. Tests cover status variants, schema/identity rejection, artwork validation, custom emoji, privacy flags, elapsed/progress edge cases, Strict Mode reuse, heartbeats, reconnection/backoff, REST fallback, rate-limit failures, timeouts, stale data, offline/hidden recovery, late-response races, cleanup, and missing/disabled configuration. Browser tests cover live updates, devices, custom text, track changes/end states, timer ticking, responsive themes, long untrusted text, and automated accessibility.

Production deployment, Safari/Firefox/Edge, and physical device testing were not performed. No push, merge, or deployment is included.

References: [Lanyard protocol and response schema](https://github.com/Phineas/lanyard#socket-docs), [Discord Rich Presence assets](https://discord.com/developers/docs/social-sdk/classdiscordpp_1_1ActivityAssets.html).
