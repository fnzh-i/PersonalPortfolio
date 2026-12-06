# Build the FN.SH Editorial Project Deck

Replaced the homepage Selected Work grid with a layered, visitor-controlled three-project deck: Notako, MDT Mobile Integration, and GLTCH. Notako is active on first load and uses the supplied NotakoSearchResult artwork as its background. Shared project data now keeps Redrum and Huling Piraso in the five-project archive and removes Website Scraper from portfolio content and metadata.

Local work branch: `feat/editorial-project-deck`, created without an inherited upstream from freshly fetched `origin/development` at `6b4b1bb`, the latest portfolio redesign integration. The initial working tree was clean. No commit, push, PR, merge, or deployment was performed. The prior report is preserved in `report-scroll-navigation-rail.md`.

## Positioning and interaction

One active index controls the deck. Modular index differences determine active, previous, and next positions, so navigation wraps in both directions. Stable project IDs keep the same three DOM cards mounted during transitions. All cards occupy the same CSS grid cell; the tallest card reserves height, preventing layout changes between projects.

The active card uses zero rotation, full opacity and scale, and the highest stacking order. Desktop side cards translate by ±32% of their own width, rotate ±9 degrees, and scale to 0.89. CSS transforms, opacity, and shadow transition for 440ms with a restrained ease-out. No continuous animation, timers, automatic rotation, or animation dependency was added.

Background cards expose separate selection buttons. Their internal content is inert and hidden from assistive technology until active. They never open project links on selection. Active links operate normally. Numbered indicators, previous/next buttons, focused left/right keys, and native touch pointer events all change the same index. A 48px horizontal gesture with at least a 1.5:1 horizontal-to-vertical ratio advances the deck. `touch-action: pan-y pinch-zoom` preserves page scrolling and zoom. Canceled gestures and post-swipe clicks are handled without global listeners.

Keyboard navigation keeps focus on its control. If an outgoing action or background selector would become inert or hidden, focus moves to the carousel without scrolling. A polite status announces the new project. Visible focus styles and 44px-or-taller navigation targets use existing site tokens. No focus trap is introduced.

## Responsive appearance

- Desktop: centered cover up to 680px wide, complete three-card fan, architectural borders and a monospaced navigation strip.
- Tablet (640–1099px): 72% card width, ±16% offsets, ±6-degree rotation, and shorter artwork.
- Mobile: 91% card width, narrow adjacent-card reveals, ±7% offsets, ±3-degree rotation, readable copy and full actions. Numbered indicators and an active counter remain visible.
- Below 360px: a clean full-width active card; adjacent covers are visually hidden, while all navigation remains available.
- Reduced motion: no transitions or rotation; selection updates immediately.
- Both themes inherit global semantic colors. Local project artwork retains its original colors. The deck clips its own transitional bounds so it cannot create horizontal page overflow.

## Content, links, and asset verification

Verified on December 6, 2026:

- Notako’s Apple catalog entry identifies `com.fnsh.Notako`, developer Evert Matthew Austria Matias, release 1.5, and iOS 18 minimum. The App Store page and developer website both returned HTTP 200. The deck deliberately uses the durable status “Available on the App Store” rather than hardcoding a version or claiming rankings, awards, ratings, or downloads.
- Notako links: https://apps.apple.com/ph/app/notako/id6806778468 and https://notako-web.vercel.app . SwiftUI and SwiftData imports were verified in the local iOS source. No public app source link was assumed.
- MDT source: https://github.com/fnzh-i/MDT-Mobile-Integration . Public repository access verified through GitHub; its README confirms Laravel 11, Sanctum, Docker/MariaDB, Kotlin/Retrofit, and in-development status. Its existing dashboard screenshot is accurately described as the administration interface.
- GLTCH source: https://github.com/fnzh-i/GLTCH . Public repository access verified through GitHub; local package and component sources confirm React/Vite, TypeScript, Tailwind, Motion, filtering, and ticket checkout. Corrected the previous Next.js description. Checkout is described as a frontend prototype.
- Huling Piraso: local README and genuine presentation screenshot support its React/TypeScript, Node relay, Web Crypto, and educational private-comparison description. The repository was confirmed private; no public source or live-demo link is exposed.
- Redrum’s existing project route, content, and links remain in the archive. No separate Redrum repository was read or changed.

Asset provenance:

- `public/projects/notako/background*.webp`: optimized copies of the user-supplied `NotakoSearchResult.png`, with its original artwork and colors preserved.
- `public/projects/notako.png` and its WebP variants: authentic iOS Tasks screen from the owner’s existing app screenshot collection (`MainTabView4.png`). No invented app UI or device bezel.
- `public/projects/notako/icon.webp`: official application icon from the existing Notako website assets.
- `public/projects/notako/app-store.svg`: unchanged official black App Store badge already used by the Notako website. It has 40px height and 10px clear space. Apple’s guidelines prohibit angling or animating the badge, so it appears in a stationary action strip outside the transformed covers, only while Notako is active.
- `public/projects/huling-piraso*`: optimized copies of the existing genuine game homepage screenshot (`01-home.png`).
- Existing MDT, GLTCH, and Redrum screenshot files are unchanged. Local responsive WebP sources reserve fixed visual dimensions; there are no new remote image dependencies.

Apple guidelines: https://developer.apple.com/app-store/marketing/guidelines/ . Badge and screenshot artwork are subordinate to the project cover hierarchy.

## Created files

- `Frontend/src/app/components/FeaturedProjectDeck.tsx`: deck composition, status announcement, and stationary release action.
- `Frontend/src/app/components/EditorialProjectCard.tsx`: consistent editorial covers, active links, inactive selectors.
- `Frontend/src/app/components/ProjectDeckNavigation.tsx`: arrows, numbered indicators, and active counter.
- `Frontend/src/app/hooks/useProjectDeck.ts`: active index, focus handoff, keyboard input, and touch gestures.
- `Frontend/src/app/components/data/projectDeck.ts`: typed wrapping, relative positioning, and gesture thresholds.
- `Frontend/src/app/components/data/ProjectVisual.tsx`: shared authentic artwork rendering.
- `Frontend/src/styles/project-deck.css`: theme-aware fan composition, responsive layout, and reduced-motion styles.
- `Frontend/tests/project-deck.test.ts` and `Frontend/tests/browser/project-deck.spec.ts`: project integrity, gestures, navigation, accessibility, responsive bounds, and previews.
- Optimized Notako and Huling Piraso assets under `Frontend/public/projects/`.
- `previews/editorial-deck/`: desktop, tablet, mobile, and 320px captures in both themes, plus alternate active desktop projects and capture documentation.
- `report-scroll-navigation-rail.md`: previous report preserved.

## Modified files

- `Frontend/src/app/components/FeaturedProjects.tsx`: replace the grid with the deck; retain `01 / Selected work`, section ID, and All Projects route.
- `Frontend/src/app/components/data/projectsData.ts`: centralize verified cover metadata, actions, archive entries, and featured ordering.
- `Frontend/src/app/components/data/ProjectCard.tsx`: shared artwork, accurate categories, and optional public actions in the archive.
- `Frontend/src/app/components/ProjectDetails.tsx`: shared artwork and optional source/App Store actions.
- `Frontend/src/app/components/data/capabilities.ts`: replace the removed scraper reference with MDT’s existing data/infrastructure work.
- `Frontend/src/app/components/Root.tsx`, `Frontend/scripts/metadata.mjs`, and `Frontend/public/sitemap.xml`: update project index metadata and crawlable routes; emit SoftwareApplication metadata for Notako.
- `Frontend/src/styles/index.css`: import deck styles.
- `Frontend/tests/metadata.test.ts` and `Frontend/tests/browser/portfolio.spec.ts`: archive membership, new detail routes, and application metadata expectations.
- `report.md`: implementation and validation report.

No package dependencies, theme controls, GitHub contribution implementation, Lanyard implementation, scroll rail implementation, navigation implementation, personal information, or deployment configuration was changed. Website Scraper’s external repository was not touched.

## Validation

- `npm run lint`: passed.
- `npm run typecheck`: passed.
- `npm test`: 28 tests passed, including project order/assets/public actions, circular positioning, intentional swipe thresholds, metadata, and all existing service/section/portrait unit tests.
- `npm run build`: passed; TypeScript, Vite bundling, and metadata for nine subroutes succeeded. No dependencies were added.
- Full Chromium regression run: 37 of 38 passed in 3.6 minutes. The additional normal-motion bounds test caught a small tablet edge overflow. A subsequent targeted run caught a smaller desktop edge overflow. Both were corrected by reducing tablet offsets to ±16% and desktop offsets to ±32%.
- Final complete deck browser suite: all nine passed in 35.9 seconds after those corrections, including the normal-motion bounds test at 320, 390, 640, 768, 1024, 1100, 1280, 1440, and 1920px. All 29 existing non-deck regression scenarios passed in the full run; they cover 200 route/viewport/theme combinations, theme persistence, mobile navigation, GitHub, Lanyard, portrait, scroll rail, and layout shift.
- Every active deck cover passed automated WCAG A/AA checks in both themes; all page routes also passed the existing accessibility sweep.
- Actual Chromium touch dispatch verified swiping both ways and normal vertical page scrolling. Keyboard focus, inactive inert actions, hit-tested exposed card selection, wraparound, indicator navigation, internal project routes, archive filtering, and public action URLs passed.
- Desktop, tablet, mobile, and 320px previews were regenerated with normal motion and visually inspected. All three desktop active covers are captured in each theme. Existing unrelated preview artifacts generated by regression tests were restored exactly.
- `git diff --check`: passed. Final source, project data, generated metadata, and screenshots were read back after writing.

## Limitations

Automated touch verification uses Chromium’s actual touch dispatch, not a physical phone. Manual Safari/iOS, VoiceOver, and NVDA verification is still advisable. Existing GitHub and Lanyard integration behavior is tested with controlled fixtures; the external services’ current availability is not certified by those tests. No public MDT/GLTCH demo was verified, so only source and internal project links are offered. Huling Piraso’s source remains private. No deployment was requested or performed.
