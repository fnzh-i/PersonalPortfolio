# Add Lanyard live presence beneath FIG. 01

Added a Currently panel beneath the homepage hero and FIG. 01, using the confirmed Discord account `603162667825365012`. It now spans the content width, with three horizontal columns that wrap on smaller screens. All eight requested display flags are enabled. The panel displays public Discord status, custom status, devices, application details/workspace, elapsed time, and Spotify information when available.

Work is on `feat/lanyard-live-presence`, originally based on fetched `origin/feat/editorial-portfolio-v2` at `c4a09f9`. This layout update is local; no commit, push, merge, or deployment was performed for it.

## Source analysis and adaptation

Read Redrum's local `assets/index.js`, `assets/index.css`, `assets/users.json`, homepage, and profile pages. Its REST fetching, avatar construction, custom status, and Discord/Spotify artwork concepts informed the new integration. The owner confirmed the account ID after the source was found to contain several community accounts without a reliable owner mapping.

Manual DOM insertion was replaced with typed React rendering. The new service validates account identity and optional data, shares a single-account WebSocket session, and provides REST fallback. Redrum's multi-user directory, page refresh, redirects, raw emoji HTML, background media, tilt effects, and crimson styling were excluded.

Eleven reference files were checked by SHA-256 against the initial read and remained unchanged. Redrum's existing untracked `.DS_Store` was left untouched.

## Implementation

- **Placement:** the presence section spans the content width after the hero grid, beneath the text and FIG. 01 portrait. Discord, activity, and Spotify occupy three columns, wrapping into two at a panel width of 760px and one at 500px. The hero text stays aligned at the top. Unrelated sections and routes retain their content and order.
- **WebSocket:** official Hello/Initialize subscription for the one configured ID; provider-specified heartbeat; initial-state and presence-update handling; ten-second handshake deadline; bounded exponential reconnection from one to thirty seconds.
- **REST:** initial request for fast data, then forty-five-second fallback polling when the socket is unavailable; eight-second request timeout, cancellation, and no overlapping requests. A late REST response cannot overwrite newer socket data.
- **Lifecycle:** one shared store per account through `useSyncExternalStore`; Strict Mode immediate resubscriptions reuse one session. Offline/hidden tabs suspend work. Recovery restores one session. Unmount clears requests, timers, and listeners.
- **Honest states:** API failure, browser offline, reconnecting, polling, paused, missing account, valid Discord Offline, and stale cached data have distinct labels. Stale activity and music are not shown as current. Cached data older than five minutes is discarded when re-evaluated.
- **Activities:** development tools are prioritized, application details and state/workspace remain distinct, and custom status/Spotify are not duplicated in the application list. Missing images use neutral letter tiles.
- **Timing:** one visible-section clock derives elapsed/progress values from timestamps, pauses off-screen/hidden, and stops when there is no relevant ongoing timestamp. Future/missing timestamps are omitted. Spotify progress is clamped; expired track windows wait for new data without claiming the old track is current or paused.
- **Design:** existing paper/ink/cobalt theme tokens, sharp borders, compact editorial labels, wrapping text, and small semantic live regions. Status color tokens are centralized. Timer updates are not announced each second.

## Configuration and privacy

`Frontend/src/app/config/presence.ts` contains the confirmed account and all-on settings:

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

Override the public ID with `VITE_DISCORD_USER_ID`; an explicitly empty ID is unconfigured. Set `VITE_LIVE_PRESENCE_ENABLED=false` or `enabled: false` to disable the section. No authentication key is needed for the public presence API.

Optional controls hide filenames/local paths, exclude applications, suppress specific phrases, or disable each field. Filename hiding is currently false to honor the requested detailed display. Obvious token/password assignments are suppressed. An ordinary workspace name cannot automatically be classified as confidential: configure these controls before sharing sensitive activity through Rich Presence.

External data is rendered as text, never raw HTML. User identity, timestamps, text lengths, activity counts, IDs, and artwork URLs are validated. Artwork is restricted to appropriate Discord/Spotify HTTPS sources. Visitor Discord accounts are not accessed, no background audio is played, and no new runtime dependency or server endpoint was added.

Full setup, architecture, privacy controls, and protocol references: [Lanyard presence documentation](Frontend/docs/lanyard-presence.md).

## File changes

| File | Purpose |
| --- | --- |
| `Frontend/src/app/config/presence.ts` | Confirmed account, enable switch, requested display flags, privacy controls |
| `Frontend/src/app/types/lanyard.ts` | Validated public presence/activity/Spotify/store types |
| `Frontend/src/app/services/lanyard.ts` | REST retrieval, response parsing, artwork resolution, field filtering, timestamp helpers |
| `Frontend/src/app/services/lanyardClient.ts` | Shared WebSocket/store lifecycle, reconnect, polling, cancellation, stale-state handling |
| `Frontend/src/app/hooks/useLanyard.ts` | React subscription to shared state |
| `Frontend/src/app/hooks/usePresenceClock.ts` | Visible-section timer lifecycle |
| `Frontend/src/app/components/presence/LivePresence.tsx` | Status, custom status/emoji, activities, Spotify, connection/provider labels |
| `Frontend/src/app/components/presence/ActivityArtwork.tsx` | Safe artwork rendering and finite error fallback |
| `Frontend/src/app/components/Portfolio.tsx` | Section placement beneath FIG. 01 |
| `Frontend/src/styles/index.css`, `themes.css` | Responsive panel styling and semantic status colors |
| `Frontend/.env.example` | Public ID and feature-enable configuration |
| `Frontend/tests/lanyard.test.ts` | Parsing, identity, artwork, privacy, and timestamp behavior |
| `Frontend/tests/lanyard-client.test.ts` | Socket protocol, cleanup, Strict Mode, fallback, backoff, lifecycle, races, and timeouts |
| `Frontend/tests/fixtures/lanyard.ts` | Clearly synthetic test-only data |
| `Frontend/tests/browser/presence.spec.ts` | Live updates, timers, Spotify, fallback, recovery, responsive themes, missing/disabled config, safe text and accessibility |
| Existing browser specs | Isolate prior layout/portrait checks from the newly added third-party network dependency |
| `Frontend/docs/lanyard-presence.md`, `Frontend/README.md` | Configuration, source analysis, architecture, scope, limitations |
| `previews/presence-*` | Genuine live screenshots and clearly labeled fixture states |
| `report-editorial-portfolio-v2.md` | Prior report preserved unchanged at a sibling root path |

No project content, contact information, FN.SH branding, production domain, existing route, portrait artwork, or GitHub service was removed. No Redrum file was modified. Package dependencies and deployment configuration were not changed.

## Validation

Latest horizontal-layout update (2026-12-06):

- Lint and production build passed, including TypeScript compilation.
- All six presence browser tests passed, including desktop column alignment and a compact-height assertion, live updates, timers, fallback, display controls, long text, and automated accessibility checks.
- Checked the real live panel at viewport widths 320, 390, 558, 768, 1024, 1440, and 1920 in light and dark themes. All 14 combinations fit without page overflow; the expected one/two/three-column layouts were verified.
- Desktop height was approximately 255px with the live data at capture time. Synthetic data including two applications and music measured approximately 305px. Height remains content-dependent.
- Live and fixture panel previews were refreshed; a [tablet dark preview](previews/presence-live-tablet-dark.png) shows the intermediate layout.

Original feature validation:

- `npm run typecheck`: passed.
- `npm run build`: passed.
- `npm test`: 21 tests passed, including existing GitHub/metadata/portrait checks.
- Feature browser checks passed for updates, elapsed ticking, track changes/ended windows, valid Offline state, fallback, browser offline recovery, missing/disabled configuration, 320px/tablet/desktop layouts, both themes, long untrusted text, and no automated WCAG A/AA violations in the panel.
- Actual public REST response was verified for the confirmed account. An actual WebSocket Hello/Initialize exchange returned a matching account. The browser also reached Live connection and rendered genuine presence and application activity. Real Spotify data was observed during API verification; capture-time live screens reflect the current account and may show Not Playing.
- Original Redrum reference hashes were unchanged.

- `npm run lint`: passed after final clock cleanup.
- Browser regression: all 19 cases passed across the full run and targeted reruns, including the added all-fields-hidden check. The full run passed 17/18 cases; a Vite query-string mismatch in the bootstrap test was corrected and that case passed on rerun, followed by the additional display-control test.
- Existing responsive coverage passed all 180 route/viewport/theme combinations, and prior route/theme/GitHub/portrait accessibility and interaction checks remained green.
- Current live screenshots were refreshed using the real WebSocket connection; fixture previews remain explicitly separate.

## Previews

Genuine provider data at capture time:

- [Desktop light](previews/presence-live-desktop-light.png)
- [Desktop dark](previews/presence-live-desktop-dark.png)
- [Mobile light](previews/presence-live-mobile-light.png)
- [Mobile dark](previews/presence-live-mobile-dark.png)

Synthetic fixtures, labeled as fixtures within the UI and filenames:

- [Development activity and Spotify, desktop light](previews/presence-fixture-desktop-light.png)
- [Desktop dark](previews/presence-fixture-desktop-dark.png)
- [Mobile light](previews/presence-fixture-mobile-light.png)
- [Mobile dark](previews/presence-fixture-mobile-dark.png)
- [Discord offline](previews/presence-fixture-offline.png)

## Limits and remaining review

- Presence is public activity reported by Discord/Lanyard, not professional employment availability. Missing applications do not imply that no software is running.
- Production deployment, Safari/Firefox/Edge, physical devices, and manual screen-reader testing were not performed.
- WebSocket/polling tests simulate failures and rate limits; the provider's real uptime and rate-limit policy are outside this app's control.
- Future/special artwork formats can fall back to neutral artwork until explicitly supported.
- Account activity, song, and connection labels can change after screenshots. Fixtures never appear in production.
- No new Lighthouse run was performed; older measurements describe the earlier portfolio revision.
- Existing unrelated dependency advisories remain as documented in the [prior report](report-editorial-portfolio-v2.md).
