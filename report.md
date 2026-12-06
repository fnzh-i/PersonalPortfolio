# Add global muted mechanical interaction sounds

FN.SH now offers an optional, centralized Muted Mechanical Tick for deliberate mouse/trackpad hover entries and intentional keyboard focus navigation. Sound is muted on a first visit. A speaker control beside Appearance enables it with one quiet confirmation tick; muting immediately stops active voices without a tick.

Branch: `feat/global-mechanical-interface-sound`, created without an upstream from freshly fetched `origin/development` at `c12f21e`. The initial working tree was clean. No commit, push, pull request, merge or deployment was performed. The previous report is preserved in [report-reactive-dot-grid-background.md](report-reactive-dot-grid-background.md).

## Final synthesis configuration

The implementation preserves the requested 03 profile, with deterministic seeded noise for consistency. No pitch, duration or filter adjustments were made. After the requested volume increase, master gain is 0.20 (about 4.4dB above the initial 0.12). Pitch, timing and filter characteristics remain unchanged; subjective volume approval remains pending.

```typescript
const mechanicalTickPreset = {
  duration: 0.039,
  frequency: 1080,
  noise: 0.8,
  decay: 0.006,
  cutoff: 2800,
  filterQ: 0.55,
  attack: 0.0007,
  tonalDecay: 0.0035,
  noiseSmoothing: 0.65,
  primaryToneAmplitude: 0.36,
  secondaryToneAmplitude: 0.12,
  secondaryFrequencyRatio: 0.63,
};
// Central playback: 65ms cooldown, master gain 0.20, muted by default.
```

One generated mono AudioBuffer feeds a shared low-pass filter and master GainNode. Each eligible interaction creates only a short-lived source node, which disconnects when finished. Sources stop and disconnect on mute, document hiding and provider cleanup. There is no reverb, echo, music, network audio asset, queued feedback or continuous ticking.

## Detection, deduplication and intentional input

Document-level capture listeners resolve the closest semantic interactive ancestor. Coverage includes valid links, buttons, non-hidden inputs, select, textarea, summary, common interactive ARIA roles, `[data-interactive]` and `[data-sound="hover"]`. Future elements, new routes and same-document portals inherit this behavior without individual sound handlers. Custom components still need their own accessible semantics and keyboard behavior; registration does not invent those behaviors.

The pointerover handler compares the eligible target with the eligible ancestor of relatedTarget. Moving between a button's label, SVG or other children stays silent. An icon's `aria-hidden` does not suppress its accessible parent button. Actual pointer coordinates are tracked without playback or React updates: layout, scrolling and newly arriving content underneath a stationary pointer remain silent. Pressed-button drags and touch-generated pointer events do not play.

One engine enforces the global 65ms cooldown. Suppressed entries are dropped immediately, never queued. Leaving and deliberately re-entering a target can play again after the cooldown. Clicks do not add a second sound.

Keyboard feedback is limited to focus movement in the current trusted Tab/arrow/Home/End key event task. The intent is consumed once and expires immediately after the task. Ordinary programmatic focus, route restoration, click focus and Enter/Space dialog activation do not trigger focus ticks. Audio remains supplementary and existing semantics, focus styles and reduced-motion behavior are preserved.

## Activation, preference and toggle

The SoundProvider surrounds all routes and owns one shared engine. It restores `fnsh-sound-enabled` from localStorage, handles blocked storage with a session-only setting and synchronizes other controls through context and other tabs through storage events. The preference stays local and is not transmitted.

No AudioContext is created on load or hover. A trusted pointer activation on an eligible control, keyboard gesture or explicit sound toggle can initialize/resume audio. A restored enabled preference remains silent until browser activation permits audio. Hover requests while suspended are discarded. Hiding the document stops voices and suspends the context; the next eligible gesture can resume it. Unsupported or rejected audio leaves the interface usable and silent. Strict Mode cleanup removes listeners, disconnects nodes and closes the old context before a new lifecycle can initialize.

The speaker control has a 44px target, theme token colors, a visible focus outline, an accessible action label and aria-pressed. Inline speaker SVGs avoid adding an icon dependency. It uses `data-sound="off"` so the mute action itself remains silent; enabling explicitly requests its confirmation tick.

## Supported and excluded components

Existing navigation, project actions, deck controls, project indicators, App Store, GitHub, social, email and résumé links, theme selection, contribution calendar buttons and major/quarter scroll rail controls inherit sound through their semantics. The existing keyboard-operable carousel region additionally registers with `data-interactive`.

The cursor-directed portrait has no deliberate selection control and remains silent. Reactive grid dots, proximity animation, automatic section/progress updates, data loading and passive presence details remain silent. Spotify/action links inherit sound; nonactionable presence regions do not. No GitHub authentication, caches, serverless handlers, Lanyard code, portrait implementation, dot-grid implementation, routing or project data was changed. The separate Redrum repository was not touched.

`data-sound="off"` on a target or containing region overrides registration. Disabled controls (including disabled-fieldset descendants), aria-disabled, hidden, aria-hidden and inert interactive regions are excluded. Blank or javascript anchor destinations are excluded. Same-document portals are supported; separate documents/third-party iframe content do not receive these listeners.

## Performance and accessibility assessment

No dependencies were added. A 48kHz session stores 1,872 mono samples (7,488 bytes of waveform data), one context, one buffer and a shared filter/gain graph. The 39ms source duration and 65ms cooldown keep normal source playback from overlapping. Delegated listeners handle dynamic content; hover does not change React state. There is no audio animation loop or hover network request. Tests exercise context/buffer reuse, voice stop/disconnection, cleanup, cooldown boundaries and lifecycle recreation; extended heap profiling was not performed.

The final production entry chunk is 256.02kB / 80.88kB gzip and CSS is 49.47kB / 11.01kB gzip. These are total application bundle sizes, not the incremental cost of audio.

## Preview and reproduction

- [Production-gain audio preview](previews/muted-mechanical-tick.wav): three identical ticks at 48kHz, 16-bit mono, rendered with the browser's OfflineAudioContext through the same preset, low-pass and master gain.
- [Mobile UI preview](previews/interface-sound-mobile.png)
- [Desktop UI preview](previews/interface-sound-desktop.png)

With Vite running, execute `node scripts/preview-interface-sound.mjs` from Frontend. Set `PLAYWRIGHT_CHROMIUM_PATH` if the default Playwright browser is not installed. The preview is a rendered audio sample, not a recording of physical speaker output. Headphone/laptop-speaker listening, subjective comfort and an exact perceptual match to the previously approved preview require human review; they are not claimed as validated.

## Created and modified files

Created:
- `Frontend/src/app/config/soundConfig.ts`: exact preset and deterministic waveform.
- `Frontend/src/app/services/interfaceAudio.ts`: shared audio graph, lifecycle and cooldown.
- `Frontend/src/app/services/interfaceInteractions.ts`: global delegation and input intent.
- `Frontend/src/app/context/sound.ts`: shared control context and hook.
- `Frontend/src/app/context/SoundProvider.tsx`: preference, activation and global lifecycle.
- `Frontend/src/app/components/audio/SoundToggle.tsx`: accessible speaker control.
- `Frontend/tests/interface-audio.test.ts`: waveform and engine lifecycle/cooldown tests.
- `Frontend/tests/browser/interface-sound.spec.ts`: actual Web Audio browser behavior.
- `Frontend/scripts/preview-interface-sound.mjs`: reproducible filtered WAV export.
- `previews/muted-mechanical-tick.wav`, `previews/interface-sound-mobile.png`, `previews/interface-sound-desktop.png`.
- `report-reactive-dot-grid-background.md`: preserved previous report.

Modified:
- `Frontend/src/app/App.tsx`: mount SoundProvider around the router.
- `Frontend/src/app/components/Navbar.tsx`: place sound beside theme.
- `Frontend/src/app/components/FeaturedProjectDeck.tsx`: register its keyboard-operable region.
- `Frontend/src/styles/index.css`: sound control and compact mobile navigation spacing.
- `report.md`: this implementation report.

## Validation results

- `npm run typecheck`: passed.
- `npm run lint`: passed.
- `npm test`: 38 passed, including the two new audio tests. A focused rerun also verified exact 64ms suppression / 65ms eligibility.
- `npm run build`: passed; TypeScript, Vite production bundling and metadata generation for nine routes completed.
- Final sound browser suite: five passed using real Chromium AudioContext playback instrumentation. Covers default mute, enabling confirmation, nested aria-hidden children, dynamic custom targets, disabled/explicit opt-outs, keyboard focus, programmatic-focus silence, immediate mute, context reuse, reload/autoplay restrictions, blocked storage, real touch input, contribution tiles, rail markers, passive scrolling, arriving content beneath a stationary pointer, route restoration and cross-tab sync.
- Existing Chromium regression suite: 51 behavioral/layout/accessibility tests passed, including the ten-viewport/both-theme route matrix and WCAG A/AA checks. The first broad run exposed a rail icon exclusion bug; it was fixed and all five final sound tests passed afterward.
- Remaining portfolio capture test: passed. All 52 existing browser tests and all five final sound tests passed across the verification runs.
- Used installed Chromium headless shell with `PLAYWRIGHT_CHROMIUM_PATH`; the default expected browser revision was absent. Firefox and Playwright WebKit runtimes were unavailable. Native Safari behavior was not validated.
- `git diff --check`: passed. Source files and WAV header were read back after writing. Unrelated generated regression screenshots are restored before handoff; only the dedicated sound previews are retained.

## Remaining limitations

Human listening on headphones and laptop speakers and Safari/Firefox validation remain outstanding. Documented autoplay behavior intentionally means a returning visitor's first hover can be silent until a permitted activation. Audio support inside third-party iframes and touch activation feedback are outside this feature. No push or deployment is authorized or performed.

## Requested volume increase

Master gain was raised from 0.12 to 0.20 at the user’s request. The shared production setting, waveform test expectation and rendered audio preview were updated together. No synthesis or filter parameters changed. Lint, all 38 unit tests and the production build passed after the increase. The WAV was read back and its level increase was checked without clipping.
