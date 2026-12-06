# Add a compact reactive edge dot grid and update the personal location to Makati

The portfolio now has a shared Reactive Dot Grid Background: 1px square dots at 18px intervals, with restrained accent illumination near the pointer. The texture moves naturally with page scrolling and fades to a completely clear center, following the final requested refinements. Personal location labels now read Makati and display its city coordinates.

Branch: `feat/reactive-dot-grid-background`, based on freshly fetched `origin/development` at `688cd9e`. The initial working tree was clean. No commit, push, pull request, merge or deployment was performed. The earlier report is preserved in [report-viewport-layout-refinement.md](report-viewport-layout-refinement.md).

## Rendering architecture and integration

`ReactiveDotGrid.tsx` mounts once inside the shared `Root`, outside the route outlet. One fixed Canvas 2D element covers only the viewport, without adding document dimensions. A small cached tile produces the resting grid; a detached canvas caches the viewport bitmap. Pointer animation restores only the old and current affected patches and redraws nearby squares. No additional dependencies, DOM particles, React animation state, blur, shadows or autonomous motion were introduced.

The pattern's vertical offset follows `scrollY % spacing`, keeping dots anchored to the document while pointer coordinates remain relative to the viewport. Passive scroll events schedule at most one update per animation frame. During scrolling, one tiled fill refreshes the cached resting bitmap; this avoids looping through every resting dot. This document anchoring supersedes the original viewport-anchoring requirement at the user's request.

A CSS horizontal mask keeps the outside edges fully visible, tapers through 70% opacity at 8%/92% of the viewport, and becomes transparent at 30%/70%. The center 40% stays clear. The same mask affects resting and illuminated dots.

The top-level isolated stacking context uses a nonnegative background layer at z-index 0 and content at 1. Header, skip link and scroll rail retain their established layers. Existing section backgrounds were already transparent. Presence, GitHub activity, portrait media and buttons have explicit opaque surfaces; project covers/screenshots and other existing solid surfaces retain their backgrounds. No section dimensions, layout breakpoints, routes or scroll-navigation logic changed.

## Cursor tracking and interpolation

Native window-level `pointermove` events store `clientX/clientY` in mutable closure values. Touch input does not create a cursor. `(any-hover: hover) and (any-pointer: fine)` supports a connected fine pointer on hybrid devices. Pointer events remain disabled on the decorative canvas itself.

A bounded set of rows/columns intersects the 180px interaction radius; dots outside the circle are skipped. Proximity is `p = clamp(1 - distance / radius, 0, 1)`, then smoothstep `p*p*(3-2*p)`. Size, RGB channels and alpha interpolate using the same intensity. Each square expands around its original center; dots never move. Resting squares are replaced before active squares are drawn to avoid duplicate brightness.

Position and entry intensity use frame-rate-independent interpolation. Once the cursor and intensity settle, no further frames are scheduled. Pointer exit, cancellation or window blur fades the interaction over 280ms using smoothstep. The document visibility listener cancels pending work and clears interaction on hiding; returning preserves the static texture until pointer input resumes.

## Final configuration

| Parameter | Value |
|---|---|
| Enabled | true |
| Spacing | 18 CSS px |
| Base square size | 1 CSS px |
| Maximum scale / square size | 1.65× / 1.65 CSS px |
| Interaction radius | 180 CSS px |
| Base / maximum opacity before edge mask | 0.18 / 0.85 |
| Neutral / accent color | Existing `--foreground` / `--accent` tokens |
| Position / intensity smoothing at 60Hz | 0.16 / 0.12 |
| Fade-out duration | 280ms |
| Maximum device pixel ratio | 2 |
| Touch-only fallback | Resting grid, no pointer animation |
| Reduced motion | Resting grid, no pointer animation |

Configuration lives in `Frontend/src/app/config/backgroundEffects.ts`; the edge mask is in `Frontend/src/styles/reactive-dot-grid.css`. Existing light background/accent are #f2f1eb/#2345e8; existing dark background/accent are #101010/#91a6ff. The theme provider, system selection and persistence remain unchanged. A theme observer refreshes color pixels without replacing the visible canvas. Resize and density listeners reset transforms and refresh cached pixels, with density changes re-arming their media query. All listeners, observers and pending frames are cleaned up, including under React Strict Mode.

## Makati location check

Changed the personal location in the homepage topline, hero portrait caption, About portrait caption and footer from Manila to Makati. The homepage now displays `MAKATI, PH / 14.56° N, 121.02° E`.

The coordinates round the city's published latitude 14.556586 and longitude 121.023415. Source: [City of Makati, Enhanced Local Climate Change Action Plan 2024–2054, geographical location](https://www.makati.gov.ph/assets/uploads/downloads/2/841/842/pdf/Makati%20eLCCAP%202024-2054.pdf#page=33). These represent the city, not a precise personal address.

Readback finds only the legitimate `Philippine Christian University–Manila` campus name in active app source. That institution name was preserved. No browser geolocation permission or device-location tracking was added.

## Validation

- `npm run typecheck`: passed.
- `npm run lint`: passed.
- `npm run test`: 36 passed, including two new mathematical behavior tests.
- `npm run build`: passed; metadata generated for nine routes.
- `npm run test:e2e`: 52 passed in 3.7 minutes, including all six new grid browser tests, the full route/theme matrix, automated WCAG A/AA scans, existing interaction regressions and layout-shift checks.
- `git diff --check`: passed.

The new browser coverage checks actual canvas pixels for radial color/opacity falloff, local illumination, restoration after moving, timed exit fade, initial idle, stationary active idle, faded idle, scroll alignment, resizing, persistent route canvas identity, system/manual theme changes, reduced motion, visibility suspension/recovery, DPR capping and static touch behavior. A simulated fine-pointer capability plus native pointer events verifies a touch-capable tablet can activate the effect. An isolated Strict Mode mount/unmount verifies no detached canvas paints after unmount, resize, theme change and further pointer input.

The responsive matrix checks 320×568, 390×844, 768×1024, 1280×720, 1366×768, 1440×900, 1920×1080 and 2560×1440 in light and dark modes, including overflow and existing desktop introduction fit. Mobile touch checks run with physical DPR3, confirming the canvas buffer is capped at DPR2. Existing browser suites additionally exercise the website's portrait, project deck, presence, theme, route, scroll navigation and accessibility behavior.

## Performance assessment

Measured on this machine using installed headless Chromium 1248 through Playwright, against the local Vite development server. At 2560×1440 and DPR1, 136 grid animation callbacks during entry and repeated rapid pointer moves measured approximately 0.3ms median, 0.6ms p95 and 0.9ms maximum synchronous JavaScript duration. Test instrumentation wraps only the grid's animation callback; these measurements include grid calculations and canvas command submission, not asynchronous rasterization/compositing or total page-frame cost. They are not a production benchmark or a claim of improved site performance.

Browser instrumentation found zero new canvas draws during separate 250–300ms initial-idle, stationary-active and faded-idle observation windows. Pointer movement is stored outside React state. Per-frame nearby-dot work is bounded by radius and spacing rather than viewport area. The renderer retains only the visible buffer, one resting bitmap and a small tile; no per-frame collections of particles are accumulated. Long-session heap growth, battery consumption, GPU utilization and a physical high-refresh display were not profiled.

## Accessibility assessment

The background has `aria-hidden`, no tab stop and `pointer-events: none`; all information and actions remain independent of pointer movement. Native cursors and focus behavior are unchanged. Reduced motion disables pointer animation immediately, retaining only the scrolling page texture. The center fade keeps text-heavy central areas clear and solid panels protect their contents. Existing accessibility scans are included in the full browser regression suite.

## Files

Created:

- `Frontend/src/app/components/effects/ReactiveDotGrid.tsx`
- `Frontend/src/app/config/backgroundEffects.ts`
- `Frontend/src/styles/reactive-dot-grid.css`
- `Frontend/tests/dot-grid.test.ts`
- `Frontend/tests/browser/dot-grid.spec.ts`
- `previews/reactive-dot-grid/` screenshots and index
- `report-viewport-layout-refinement.md` (preserved previous report)

Modified:

- `Frontend/src/app/components/Root.tsx`: shared background mount.
- `Frontend/src/styles/index.css`: background stylesheet import.
- `Frontend/src/app/components/Portfolio.tsx`: Makati label and coordinates.
- `Frontend/src/app/components/HeroPortrait.tsx`, `About.tsx`, `Footer.tsx`: personal location labels.
- `report.md`: current feature report.

Unchanged: dependencies, theme provider/storage, router/SEO templates, responsive section layouts, scroll-navigation implementation, project data and images, portrait assets and interaction logic, GitHub services/serverless functions, Lanyard/Discord/Spotify services and privacy controls, contact email and Vercel configuration. Redrum was not accessed or modified. Earlier preview artifacts are preserved.

## Previews and limitations

[Preview index](previews/reactive-dot-grid/README.md) links desktop light/dark interaction, resting/active/faded states, Selected Work, Contact and mobile static views. The new screenshots show local real rendering with external presence/GitHub requests stubbed as unavailable, rather than claiming current live activity.

The effect is verified through pixel/interaction assertions, not screenshots alone. Canvas frame measurements and automated tests use Chromium only. Safari, Firefox, physical hybrid input, physical multi-monitor density changes, real mobile battery behavior and a deployed Vercel preview were not tested. Visibility testing dispatches a synthetic visibility change. The tablet fine-pointer test simulates device capability. No production deployment is included.
