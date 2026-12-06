# Add an interactive section navigation rail

Implemented a ChatGPT-inspired rail for the FN.SH homepage. Small horizontal marks form a live section outline; the current section expands and uses the existing cobalt accent. Hover and keyboard focus reveal section names, and links navigate without a page reload.

The work is local on `feat/scroll-navigation-rail`, created without an inherited upstream from fetched `origin/development` at `d6e88da`. The integration branch already contained the redesign, horizontal presence panel, and search metadata update. The initial working tree was clean. No commit, push, pull request, merge, or deployment was performed.

## Registration and tracking

Existing sections declare a stable ID, `data-scroll-label`, and programmatic focus target. The tracker discovers their elements and visible labels from the main content plus the shared Contact section, then sorts their document positions. The homepage currently exposes Introduction, Live presence, Selected work, Capabilities, GitHub activity, Experience & education, About me, and Contact. Counts are derived from rendered content; disabled presence and hidden/removed sections disappear from the outline.

Cached section starts are compared with a reference line 24px below the navigation bar. Four pixels of hysteresis stabilize adjacent-section boundaries; jumps across several sections bypass that buffer. Reaching the document bottom activates the last section. Short, tall, and nested sections use the same position-based algorithm instead of intersection ratios.

IntersectionObserver wakes tracking at section boundaries. ResizeObserver watches the document body, header, and section boxes. Scoped mutation observation, font readiness, and viewport changes invalidate cached geometry after asynchronous GitHub/Lanyard content changes. Passive scroll events schedule one animation frame; React state changes only for a different active section, outline, or available space. Observers, listeners, pending frames, and delayed font callbacks are cleaned up across route changes and Strict Mode.

## Interaction, layout, and accessibility

- Router-aware links update hashes, preserve history, support repeat activation, and use native smooth scrolling. Direct anchors and history traversal use immediate scrolling. Reduced motion disables smooth movement and marker transitions.
- Anchor destinations use CSS scroll margins based on the collapsed navigation bar height plus 16px. Keyboard activation moves focus to the section. The home logo clears the anchor and returns to the top; the skip link and mobile contact navigation retain correct header clearance.
- A labeled navigation landmark contains descriptive links with `aria-current="location"`. Marker length and thickness provide a non-color cue. Tooltips are hoverable, available on keyboard focus, and dismissible with Escape without changing the active section.
- Desktop targets are 44×44px. Fine-pointer laptops use 36×44px targets where the gutter is smaller. The rail is hidden below 1024px, on coarse-pointer devices below 1280px, below 560px tall, when the outline cannot fit, and while menus or modal dialogs are open.
- Existing semantic theme tokens drive manual/system light and dark appearance. The fixed transparent rail stays outside content and below the sticky header. No gradients, glass effects, custom scroll engine, browser scrollbar styling, or reading-progress bar were added.
- The rail is enabled on the homepage. Other routes have no stale or empty rail; the same reusable component can be enabled later after registering meaningful sections there.

## Created files

| File | Purpose |
| --- | --- |
| `Frontend/src/app/components/navigation/ScrollNavigationRail.tsx` | Semantic markers, tooltips, keyboard focus, Escape dismissal |
| `Frontend/src/app/hooks/useActiveSection.ts` | Discovery, cached geometry, selection algorithm, observers and cleanup |
| `Frontend/src/styles/scroll-navigation.css` | Markers, labels, responsive gutters, reduced motion and overlay handling |
| `Frontend/tests/section-navigation.test.ts` | Position selection, hysteresis, large jumps and document edge cases |
| `Frontend/tests/browser/scroll-navigation.spec.ts` | Eleven interaction, lifecycle, responsive and accessibility scenarios |
| `Frontend/docs/scroll-navigation.md` | Registration, algorithm, maintenance, responsive behavior and limits |
| `previews/scroll-rail-desktop-light.png`, `previews/scroll-rail-desktop-dark.png` | Desktop captures with a hover label |
| `previews/scroll-rail-mobile-light.png`, `previews/scroll-rail-mobile-dark.png` | Mobile captures showing the rail hidden |
| `report-search-metadata.md` | Previous report preserved unchanged |

## Modified files

| File | Change |
| --- | --- |
| `Frontend/src/app/components/Root.tsx` | Homepage rail mount, route cleanup, direct/hash/history anchor handling |
| `Frontend/src/app/components/Portfolio.tsx` | Register hero, capabilities and About preview; router-aware work link |
| `Frontend/src/app/components/FeaturedProjects.tsx` | Register Selected work, preserving its existing ID |
| `Frontend/src/app/components/Editorial.tsx` | Register Experience and shared Contact |
| `Frontend/src/app/components/Navbar.tsx` | Router-aware contact anchors |
| `Frontend/src/app/components/github/GitHubActivity.tsx` | Register GitHub activity |
| `Frontend/src/app/components/presence/LivePresence.tsx` | Register presence only when rendered |
| `Frontend/src/styles/index.css` | Import rail styles and prevent double header offset |
| `Frontend/README.md`, `previews/README.md` | Feature documentation and clearly identified previews |
| `report.md` | Current implementation and validation report |

No package dependency, theme provider, production domain, search metadata, portrait artwork/behavior, GitHub service, presence service, project content, or deployment configuration was changed. Existing preview artifacts regenerated by regression tests were restored; feature previews have distinct filenames. Eleven previously recorded Redrum reference hashes were checked and remained unchanged; no Redrum files were edited.

## Actual validation

- `npm run lint`: passed after final source changes.
- `npm run typecheck`: passed after final source changes.
- `npm test`: all 25 tests passed, including the three new section-selection cases and a regression assertion for multi-section jumps.
- `npm run build`: passed after final source changes; TypeScript compilation, Vite production bundling, and metadata generation for eight subroutes succeeded.
- Full Chromium browser suite: all 30 tests passed in 2.3 minutes. This included all 180 existing route/viewport/theme combinations, page accessibility checks, portrait interactions, GitHub behavior, presence updates/failure recovery, and eleven rail tests.
- After final anchor refinements and the adjacent-only hysteresis correction, all eleven rail browser tests passed again in 19.7 seconds.
- Rail checks covered downward/upward scrolling, wheel and keyboard input, every marker, direct anchors, hash history, home/skip links, hover/focus/Escape, lazy routes and cleanup, hidden/disabled/dynamic sections, very short/tall sections, asynchronous GitHub/Lanyard changes, system/manual themes, reduced motion, dialog suppression, Chromium touch panning and tap targets, repeated Strict Mode lifecycle, and interrupted/repeated smooth navigation.
- Rail-specific responsive checks included 320, 390, 768, 1024, 1280, 1440, 1920 and 2560px. The rail did not cover the content gutter or introduce horizontal overflow. Automated rail WCAG A/AA checks found no violations in either theme.
- Light/dark desktop and mobile captures were opened for visual review. Presence data in these feature previews is explicitly labeled synthetic data confined to tests.

## Previews and maintenance

| Theme | Desktop | Mobile |
| --- | --- | --- |
| Light | [Preview](previews/scroll-rail-desktop-light.png) | [Preview](previews/scroll-rail-mobile-light.png) |
| Dark | [Preview](previews/scroll-rail-desktop-dark.png) | [Preview](previews/scroll-rail-mobile-dark.png) |

[Registration and implementation guide](Frontend/docs/scroll-navigation.md).

## Limits

Only the homepage currently enables the rail; this is intentional. Optional overall reading progress is omitted. Chromium automation covered emulated touch input, not physical devices. Safari, Firefox, Edge, manual screen-reader use, physical trackpad/scrollbar dragging, production deployment, and a new Lighthouse run were not performed. Automated accessibility checks do not establish complete WCAG conformance.
