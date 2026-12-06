# Refine project cards, pointer gestures, and Notako recognition

The featured project deck now has responsive rounded surfaces, neutral outlines, restrained hover elevation, and live horizontal mouse/touch dragging. Notako also displays the requested “#5 Productivity App” recognition with mirrored SVG wheat sprigs and a separate “Made in the Philippines” pill. The ranking text is supplied by the owner; it is static copy, not a live App Store ranking integration.

Branch: `feat/project-deck-interaction-refinement`, created without an upstream from freshly fetched `origin/development` after explicit approval of that base. The initial working tree was clean. No commit, push, pull request, merge, or deployment was performed. The previous report is preserved in [report-global-mechanical-interface-sound.md](report-global-mechanical-interface-sound.md).

## Geometry and visual treatment

- A new `.deck-card-surface` separates rounded clipping and hover motion from the outer card's carousel/drag transform. It clips the header, artwork, information, and background selection overlay together.
- Radius: `clamp(20px, 2.1vw, 32px)`. Native `corner-shape: squircle` progressively enhances supporting browsers; other browsers retain standard rounded corners. No geometry dependency was added.
- Every surface uses the same 1px semantic `--border` outline, with theme-aware background and text tokens.
- Removed Notako's orange outer top border and GLTCH's green decorative lower artwork edge inside the deck. MDT had no additional colored outer/header rule to remove. Authentic image frames, artwork, icons, and meaningful status dots retain their colors. The archive/detail GLTCH treatment remains scoped to those existing views.
- Existing split desktop composition, fan positions, section padding, and viewport sizing rules are retained. The recognition badges wrap naturally on small screens.
- Hover on fine pointers: active lift −8px and scale 1.02; inactive lift −5px and scale 1.015. Duration 220ms, easing `cubic-bezier(.22,.68,.18,1)`. Stacking order and the background cards' existing rotations remain unchanged. There is no hover selection.
- Carousel and snap-back transform duration: 400ms with the same easing. Dragging disables decorative hover transforms and tracks the pointer directly.

## Mouse and touch gestures

Both use native Pointer Events on the existing deck stage and the existing single active index. Left navigates forward, right backward, one project per release, including circular wraparound.

| Setting | Final value |
| --- | --- |
| Intent threshold | 10px horizontally |
| Direction dominance | Horizontal distance greater than 1.5 × vertical distance |
| Distance to commit | 18% of actual card width, clamped to 48–100px |
| Fast swipe alternative | At least 24px plus 0.5px/ms recent velocity in the same direction |
| Velocity window | Most recent 100ms |
| Additional rotation | Proportional to drag, clamped to ±4° |
| Resistance | Direct displacement until the threshold; progressively limited excess thereafter |

The card's width is measured once at pointer-down. Position samples and temporary state stay in refs. Pointer-move writes only deck CSS variables; React active state changes only when navigation commits. Adjacent cards progressively become more visible. A slow insufficient gesture restores the current card without changing the index.

Pointer capture begins only after horizontal intent is established. Links, buttons, form controls, and editable content cannot initiate a drag. Background buttons retain ordinary selection. Confirmed dragging suppresses its compatibility click; keyboard clicks remain functional and the next genuine pointer-down restores ordinary clicking. Native image dragging is prevented within the stage and selection is suppressed only during an active drag.

`touch-action: pan-y pinch-zoom` preserves browser vertical scrolling and permits pinch zoom. The implementation does not call `preventDefault` on pointer movement. Capture transfer from touch artwork is distinguished from actual lost stage capture. Pointer cancellation, additional touches, lost capture, resize, theme mutation, tab visibility, blur, navigation controls, and unmount reset temporary state.

## Sound, accessibility, and performance

Project cards declare one hover sound surface. The existing global delegate normalizes only pointer hover targets within that opt-in surface, preventing duplicate nested-link ticks. Keyboard focus sounds retain their existing behavior. The sound preset, activation requirements, preference, engine, and cooldown are unchanged. No pointer-move or swipe confirmation sound was added.

Arrow controls, numbered indicators, background selection, keyboard arrows, live announcements, focus handoff, and inert inactive content remain available. Decorative SVG wheat is hidden from assistive technology. Reduced motion removes hover transforms, drag rotation, and animated transitions while retaining translation and functional project navigation. Focus indicators are inset to remain visible within clipped surfaces.

No new runtime dependency, animation loop, or gesture library was added. All drag animation uses transforms and opacity; event listeners and the theme observer clean up on unmount. Automated accessibility checks cover each active project in both themes. Manual screen-reader review is not claimed.

## Files changed

- `Frontend/src/app/components/EditorialProjectCard.tsx`: rounded surface wrapper, audio boundary, Notako badges, and SVG wheat.
- `Frontend/src/app/components/data/projectDeck.ts`: responsive thresholds, velocity decision, and resistance helpers.
- `Frontend/src/app/hooks/useProjectDeck.ts`: live mouse/touch gestures, capture, cancellation, and click protection.
- `Frontend/src/app/services/interfaceInteractions.ts`: opt-in hover sound boundary for nested card elements.
- `Frontend/src/styles/project-deck.css`: neutral rounded surfaces, hover/drag coordination, reduced-motion behavior, recognition pills, and accent removal.
- `Frontend/tests/project-deck.test.ts`: distance, direction, flick, and resistance regressions.
- `Frontend/tests/browser/project-deck.spec.ts`: card geometry, badges, mouse feedback, snap-back, cancellation, click handling, and existing deck coverage.
- `Frontend/tests/browser/interface-sound.spec.ts`: one entry tick, no nested duplicates, and silent dragging.
- `Frontend/scripts/capture-deck-refinement.mjs`: repeatable responsive screenshots and desktop/touch video capture.
- `previews/editorial-deck/`: refreshed existing deck screenshots.
- `previews/deck-refinement/`: baseline images, final theme/viewport images, drag frames, and interaction videos.
- `report.md` and the preserved previous report.

Project data, artwork assets, viewport stylesheet, archive components, routes, navbar, presence, dot grid, contribution panel, contact details, and the separate Redrum repository were not edited. Unrelated screenshots regenerated by the full suite are restored before handoff.

## Validation

- `npm run typecheck`: passed.
- `npm run lint`: passed.
- `npm run test`: 39 passed.
- `npm run build`: passed; 75 modules transformed and metadata generated for 9 routes. Main JavaScript: 259.70kB / 81.91kB gzip; CSS: 51.39kB / 11.40kB gzip.
- Full Chromium `npm run test:e2e`: 59 passed; the newly added sound regression initially failed because locator hover scrolled out of and back into the card. Corrected it to move the actual pointer within the visible card; its isolated rerun passed. Final combined Chromium deck/audio/viewport rerun: **22 passed**, including the corrected sound regression and the final wheat badges.
- WebKit: initial run passed seven checks; mouse regression passed after stabilizing artwork/fonts before dragging. Final WebKit deck run: **8 passed**, covering routes, background selection, focus, both-theme responsive sizing, accessibility, rapid navigation, mouse dragging/cancellation, and hover geometry.
- Firefox: installed test browser could not launch, reporting “Could not find profile folder.” Retrying with `/private/tmp` also failed before any page loaded. Firefox compatibility remains unverified.
- Safari application, physical iPhone/iPad, physical trackpad, and real-device pinch zoom were not tested. Playwright WebKit is a separate engine build, not a claim of Safari application testing. Chromium touch uses actual browser-dispatched touch events, including native vertical scrolling.

The installed Playwright package expected a different Chromium build than the existing cache. Chromium checks used the explicitly configured locally installed Chrome for Testing executable. No package or lockfile changes were needed.

## Previews and recordings

Baseline images are the existing repository screenshots from the fetched base implementation; they are not newly captured renders:

- [Before, light](previews/deck-refinement/before-light.png)
- [Before, dark](previews/deck-refinement/before-dark.png)

Final captures:

- [Desktop light](previews/deck-refinement/desktop-light.png) · [Desktop dark](previews/deck-refinement/desktop-dark.png)
- [Laptop light](previews/deck-refinement/laptop-light.png) · [Laptop dark](previews/deck-refinement/laptop-dark.png)
- [Tablet light](previews/deck-refinement/tablet-light.png) · [Tablet dark](previews/deck-refinement/tablet-dark.png)
- [Mobile light](previews/deck-refinement/mobile-light.png) · [Mobile dark](previews/deck-refinement/mobile-dark.png)
- [Desktop dragging frame](previews/deck-refinement/desktop-dragging.png) · [Mobile dragging frame](previews/deck-refinement/mobile-dragging.png)
- [Desktop interaction video](previews/deck-refinement/desktop-interaction.webm)
- [Mobile touch interaction video](previews/deck-refinement/mobile-interaction.webm)

Videos demonstrate both navigation directions and a slow short gesture that snaps back. Responsive captures use 1440×1000 desktop, 1280×800 laptop, 768×1024 tablet, and 390×844 mobile. The existing regression matrix additionally covers 320px through 1920px widths, including both themes and reduced motion.

Reproduce captures from `Frontend` with the preview server running:

```sh
PLAYWRIGHT_BASE_URL=http://127.0.0.1:5174 node scripts/capture-deck-refinement.mjs
```

Set `PLAYWRIGHT_CHROMIUM_PATH` when using an existing system/test-browser executable.
