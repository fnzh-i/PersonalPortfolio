# Refine viewport layouts, live presence, scroll navigation and contact details

The homepage now presents Introduction and Live Presence as one registered section, fits the complete desktop introduction and Editorial Project Deck into suitable viewports, adds measured quarter-progress navigation, and uses fanshi.dev@gmail.com for contact actions and generated personal metadata.

Work branch: `feat/viewport-layout-refinement`, created from freshly fetched `origin/development` at `039ed5a`. The initial working tree was clean. No commit, push, pull request, merge or deployment was performed.

## Before and after

Before: Introduction contained the presence component visually, but presence was independently registered as a major section. At 1280 × 720, Introduction measured 1,012px and Selected Work measured 1,378px. The rail exposed eight major markers.

After: Introduction, including portrait, actions and presence → Selected Work → Capabilities → GitHub activity → Experience & education → About me → Contact. Seven major markers correspond to these real sections. Existing `#live-presence` and `#presence` links both reach the embedded strip. Existing project order and the default Notako selection are unchanged.

## Introduction and live presence

The editorial two-column introduction has a compact three-panel presence strip below it. Desktop spacing uses viewport height as a budget, with `min-height: calc(100svh - 81px)` accounting once for the existing 80px sticky navigation and its border. All content remains in normal flow and can increase the section height. Tablet and mobile retain natural scrolling; mobile stacks the portrait, actions and presence panels.

The name uses `clamp(48px, min(6.6vw, 9.2svh), 120px)` from 768px upward, with .94 line-height and -.055em tracking. At 1280 × 720 this yields approximately 66px; at 1440 × 900, 83px. Mobile uses `clamp(38px, 12vw, 72px)` and the existing three-line identity.

The original square portrait and all directional/hover poses remain intact. Its tablet/desktop width is `min(100%, max(240px, calc(100svh - 420px)), 440px)`; square aspect ratio and `object-fit: contain` preserve the subject. Mobile caps the portrait at 360px.

Discord status, avatar, devices, custom status, application artwork/details, timers, Spotify artwork/progress/timestamps/links, connection labels and provider attribution remain available. Compact artwork reserves 36 × 36px. Desktop live-data regions reserve space; long public details remain readable in keyboard-focusable scroll regions instead of expanding the entire hero. Tests exercise long names, details, custom status, songs, offline transitions, reconnect/fallback states, missing configuration and artwork failure. Existing public-data normalization and privacy limits are unchanged. No fixture data enters production code.

## Selected Work

Desktop covers retain the fan/carousel, with artwork and copy arranged in two columns inside each card. This reduces card height while preserving every existing title, summary, tagline, technology, status, project/source/site action and the stationary App Store badge. The archive and case-study content are unchanged.

The foreground card is at most 68% of the content width, capped at 940px. Artwork uses `clamp(260px, 34svh, 420px)` as a minimum height and grows with text. Background cards use six-degree rotations, 23% horizontal offsets and eight-pixel vertical offsets. Stage padding explicitly reserves 32px above and 40px below the transformed cards. Browser assertions verify all three transformed bounds remain inside the stage. No page-level clipping, forced snapping, scroll hijacking or whole-deck responsive scaling was added.

Tablet/mobile retain the existing vertical covers, swipe behavior and natural section height. Arrow navigation, both exposed background covers, numbered indicators, circular selection, keyboard focus handoff, touch panning, reduced motion and archive links are covered by regression tests.

## Quarter-progress navigation

The existing observer architecture still discovers `[data-scroll-label][id]` sections. It caches document positions and header height, and now derives 25%, 50% and 75% targets between measured section starts. Targets are clamped to the document's scrollable bounds. Sections with less than 160px of reachable range omit intermediate markers. The final section gets only reachable positions.

Major markers are 18px, quarter markers 6px, and half markers 10px; cobalt active markers expand to 28–32px. The major section remains highlighted while the current quarter is indicated separately. Minor tooltips show section and percentage. Major links retain hashes/history; minor buttons scroll natively to measured positions without adding history entries.

Tab visits real section links only. Up/Down and Home/End explore all markers; Enter activates them. Accessible instructions explain these keys. Minor buttons use `tabindex=-1`, avoiding dozens of additional tab stops. Desktop rows are compact; coarse-pointer major targets retain 44px height and intermediate targets use 24px. The rail is withheld when measured target rows cannot fit, and remains hidden on narrow screens and during modal/mobile-menu interactions.

Scroll updates use a passive listener and requestAnimationFrame, with ResizeObserver, IntersectionObserver, mutation and font notifications invalidating cached geometry. React state changes on section/quarter transitions or measured layout changes. Observers/listeners are cleaned up. Reduced motion disables smooth scrolling and marker transitions.

## Contact references

- `Frontend/src/app/config/site.ts`: centralized `CONTACT_EMAIL`.
- `Frontend/src/app/components/Editorial.tsx`: large contact action, visible email and email link share the new value.
- `Frontend/index.html`: no-JavaScript contact text and Person structured-data email.
- Existing metadata generation copies the updated HTML into all nine route documents. Tests check the generated About page as well as the source template.

Search readback found no old address in active source, HTML templates, scripts or generated pages. No résumé asset was edited. There is no separate contact email in the current footer, navbar, About component or command palette.

## Responsive measurements

Chromium browser measurements with deterministic synthetic presence, in both light and dark modes. Heights are CSS pixels, rounded to the nearest pixel. Mobile and tablet deliberately grow naturally. Header and anchor offsets are included in the browser fit assertions.

| Viewport | Introduction height | Selected Work height | Result |
|---|---:|---:|---|
| 320 × 568 | 1539 | 1102 | Natural scroll; no horizontal overflow |
| 375 × 812 | 1540 | 1098 | Natural scroll; no horizontal overflow |
| 390 × 844 | 1560 | 1101 | Natural scroll; no horizontal overflow |
| 768 × 1024 | 879 | 1175 | Natural tablet layout |
| 1024 × 768 | 687 | 611 | Both complete compositions fit |
| 1280 × 720 | 639 | 606 | Both complete compositions fit |
| 1280 × 800 | 719 | 625 | Both complete compositions fit |
| 1366 × 768 | 687 | 611 | Both complete compositions fit |
| 1440 × 900 | 819 | 668 | Both complete compositions fit |
| 1920 × 1080 | 999 | 745 | Both complete compositions fit |
| 2560 × 1440 | 1359 | 820 | Both complete compositions fit |

Additional coverage checks a 1280 × 480 short window, enlarged text, and a 640 × 360 layout viewport equivalent to 200% zoom on a 1280 × 720 display. Actions remain reachable with natural scrolling. This is automated zoom-layout simulation; browser toolbar zoom was not manually tested.

## Validation

- `npm run typecheck`: passed.
- `npm run lint`: passed.
- `npm run test`: 34 passed.
- `npm run build`: passed; generated metadata for nine routes.
- `npm run test:e2e`: 46 passed in 4.0 minutes, including the final viewport matrix, long-data stability, touch targets and zoom-layout simulation.
- Final screenshot and explicit zoom-layout rerun: all five viewport tests passed.
- `git diff --check`: passed.

The browser suite covers the full route/theme matrix, portrait interactions, carousel touch/keyboard behavior, presence states and privacy controls, contribution calendar fallbacks, navigation history/cleanup, accessibility scans and first-render layout shift. Early regression runs identified a nested scroll-region focus issue and touch-marker target sizing; those were corrected before final validation.

## Files

Modified: `Frontend/index.html`, `Frontend/src/main.tsx`, `Frontend/src/app/components/Editorial.tsx`, `Portfolio.tsx`, `navigation/ScrollNavigationRail.tsx`, `presence/LivePresence.tsx`, `Frontend/src/app/hooks/useActiveSection.ts`, `Frontend/src/styles/scroll-navigation.css`, `Frontend/tests/metadata.test.ts`, `Frontend/tests/section-navigation.test.ts`, `Frontend/tests/browser/scroll-navigation.spec.ts`, and `report.md`.

Created: `Frontend/src/app/config/site.ts`, `Frontend/src/styles/viewport-sections.css`, `Frontend/tests/browser/viewport-refinement.spec.ts`, `report-github-public-calendar-source.md`, `previews/viewport-before.png`, and the screenshot/index files under `previews/viewport-refinement/`.

Unchanged: GitHub services/API/caching/privacy/runtime packaging, Lanyard hooks/client/data services/privacy configuration, project data/assets/archive/details, portrait assets and interaction logic, theme detection/storage, routes, professional experience, dependencies and Vercel configuration. The separate Redrum repository was not accessed or modified. Previous feature reports and screenshots are preserved.

## Visual evidence and limits

See [screenshot index](previews/viewport-refinement/README.md) for desktop, laptop and mobile light/dark images. Captures use clearly named synthetic presence fixtures to reproduce dynamic states; project imagery and portraits are the actual site assets. These images demonstrate local rendered layout, not production deployment or the owner's current live activity.

Validation uses the installed Chromium headless browser. Safari, Firefox, actual mail-client launch, external project-service availability, and a deployed Vercel preview were not tested. Mailto destinations and project URLs were checked as rendered links. No résumé PDF was changed. Long live details use local scroll regions; unusually short windows or enlarged content may exceed one viewport by design.
