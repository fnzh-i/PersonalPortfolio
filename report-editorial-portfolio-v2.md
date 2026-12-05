# Redesign FN.SH as a Swiss editorial software engineering portfolio

Implemented locally on `feat/editorial-portfolio-v2`, based on fetched `origin/development` as approved. No commit, push, pull request, merge, or production deployment was performed.

## Implementation

The portfolio now introduces Evert Matthew Matias by name and title, uses a cursor-responsive halftone portrait, and presents selected work, capabilities, GitHub activity, experience, biography, and contact information in a consistent editorial layout.

The five original routes remain: `/`, `/about`, `/skills`, `/stack`, and `/projects`. Each of the four existing projects also has a detail route. Project filters, full descriptions, repository links, and Redrum's live link remain available. Details use the existing data without inventing project roles, outcomes, or metrics.

The experience section uses the OJT material's IT Automation Intern role at Crowdsource Innovative Solutions Inc., September–December 2026. The description is limited to general development, database, automation, staging verification, and documentation responsibilities. It omits private system details, unverified final-week outcomes, and any claim of completed training hours. The education section names Philippine Christian University–Manila without guessing a start date.

## Before and after

| Before | After |
| --- | --- |
| Floating glass navigation, rounded panels, gradients, blur, and ambient effects | Sticky rectangular navigation, thin borders, deliberate whitespace, paper/ink/cobalt tokens |
| Generic engineering headline; identity primarily inside a photograph | Oversized full name, professional role, and authentic profile portrait |
| Forced light CSS and dark inline page backgrounds | Complete explicit light/dark palettes and system appearance detection |
| Timed introductory loading screen | Immediate route content, lightweight real route fallback, localized API loading |
| Project carousel and expandable truncated cards | Editorial project grid, full project detail routes, functional filters and links |
| Arbitrary proficiency percentages | Capabilities grouped around actual tools and project examples |
| Placeholder contact and résumé actions | Existing email, GitHub, and LinkedIn links; no fabricated résumé URL |
| Unconfigured fonts and large PNG delivery | Local licensed WOFF2 fonts, display-font preload, responsive WebP sources |
| Minimal page metadata | Unique build-time route metadata, canonical URLs, social image, Person/project data, sitemap, robots |

## Files changed

### New implementation files

| Files | Purpose |
| --- | --- |
| `Frontend/src/app/context/{theme.ts,ThemeProvider.tsx}` | Central appearance preference, persistence, system updates, storage synchronization |
| `Frontend/src/app/components/ThemeToggle.tsx` | Accessible three-option appearance control |
| `Frontend/src/app/components/HeroPortrait.tsx` | Responsive authentic profile portrait |
| `Frontend/src/app/components/Editorial.tsx` | Shared page/section headings, contact section, experience timeline |
| `Frontend/src/app/components/Capabilities.tsx` | Reusable capabilities with project references |
| `Frontend/src/app/components/data/{capabilities.ts,navigation.ts}` | Shared content and navigation definitions |
| `Frontend/src/app/components/ProjectDetails.tsx` | Detail views for all four existing projects |
| `Frontend/src/app/components/github/{GitHubActivity.tsx,ContributionHeatmap.tsx}` | Authentic API states, native calendar, accessible day selection, statistics and scope labels |
| `Frontend/src/app/services/github.ts` | Shared response types and date-based streak calculations |
| `Frontend/server/github.ts`, `Frontend/api/github.ts` | Secure GraphQL service and Vercel GET endpoint |
| `Frontend/.env.example` | Empty server-side credential template |
| `Frontend/src/styles/{themes.css,fonts.css}` | Semantic palettes, spacing tokens, local font definitions |
| `Frontend/public/fonts/*` | Three WOFF2 fonts and their Open Font Licenses |
| `Frontend/public/projects/*-640.webp`, `*-960.webp`, `*.webp` | Responsive copies of authentic screenshots |
| `Frontend/public/images/social-preview.png` | Branded social sharing asset |
| `Frontend/public/{robots.txt,sitemap.xml}` | Search crawler entry points |
| `Frontend/scripts/metadata.mjs` | Build-time documents with unique route metadata and project structured data |
| `Frontend/tests/{github.test.ts,metadata.test.ts}` | API/privacy/cache/streak behavior and actual generated metadata checks |
| `Frontend/playwright.config.ts`, `Frontend/tests/browser/portfolio.spec.ts` | Responsive, theme, keyboard, touch, accessibility, and screenshot checks |
| `Frontend/docs/{design-system.md,github-integration.md}` | Design tokens, layout, API scope, caching, local and Vercel configuration |
| `previews/*`, `report.md` | Screenshots, measurement artifacts, and handoff documentation |

### Modified files

- `Frontend/src/app/components/{Portfolio,About,Skills,TechStack,Projects}.tsx`: redesigned content and responsive layouts, retaining the existing route architecture.
- `Frontend/src/app/components/{Navbar,Root,Footer,LoadingScreen}.tsx`: shared shell, accessible navigation, route focus, metadata synchronization, contact/footer, and genuine loading fallback.
- `Frontend/src/app/components/FeaturedProjects.tsx` and `data/{ProjectCard,FeaturedProjectCard}.tsx`: reusable editorial project presentation. The old featured-card export remains as a compatibility alias.
- `Frontend/src/app/{App,Route}.tsx`: appearance provider, direct homepage rendering, lazy secondary routes, project detail routes, missing-page fallback, and production-only telemetry on non-local hosts.
- `Frontend/src/styles/index.css`: global editorial styles, responsive layouts, controls, calendar, focus, and reduced-motion handling.
- `Frontend/index.html`: identity, pre-render appearance bootstrap, sharing metadata, structured identity, and font preload.
- `Frontend/vite.config.ts`: local API middleware using the same server service.
- `Frontend/vercel.json`: route metadata rewrites, API exclusion from SPA fallback, basic response headers.
- `Frontend/tsconfig.{app,node}.json`: server/client checking boundaries. The unrelated pre-existing `src/app/api` Next-style draft stays outside the Vite client check.
- `Frontend/eslint.config.js`: appropriate globals and exclusions for generated output, browser tests, and the unrelated Next-style draft.
- `Frontend/package.json` and `package-lock.json`: test commands, Node requirement, Playwright/axe development dependencies; unused Framer Motion and Lucide removed.
- `Frontend/.gitignore`: local secret variants and generated browser test outputs.
- `Frontend/README.md`: accurate development instructions, project map, validation, and documentation links; original proprietary license retained.

### Preserved and not touched

- `Frontend/src/app/components/data/projectsData.ts`, including all four projects and existing links.
- Original project PNGs, logos, favicons, and other existing static assets.
- The pre-existing `.DS_Store` modification and untracked `Frontend/src/app/api/discord/route.ts` draft.
- Existing professional contact links and FN.SH branding.
- The Redrum project and its configuration. Redrum is referenced only as portfolio content.
- Production domain settings and remote Git branches.

The portrait revision replaces `Architecture.tsx` with `HeroPortrait.tsx`. Dependencies and obsolete visual behavior were removed where superseded by the redesign.

## Design and API documentation

See [design-system.md](Frontend/docs/design-system.md) for token values, fonts, spacing, grids, appearance, and interaction rules. See [github-integration.md](Frontend/docs/github-integration.md) for credentials, Vite/Vercel setup, public scope, restricted-activity protection, caching, timeouts, and error states.

The contribution calendar uses official GitHub dates and intensity levels. Statistics are limited to the displayed period or explicitly labeled repository sample. No fixture counts are bundled into production. When GitHub includes restricted activity, the calendar is withheld. No real credential was used, so authenticated success and deployed function routing still require verification.

Build-time metadata documents improve crawler and link-preview access while preserving React/Vite. Full content pre-rendering was evaluated but not added: the page body remains client-rendered. A future static-rendering step could improve indexing for crawlers that do not execute JavaScript without changing the framework.

## Validation

| Check | Result |
| --- | --- |
| TypeScript | `npm run typecheck` passed, including server and function code |
| ESLint | `npm run lint` passed with the project’s normal dependencies |
| API and metadata tests | `npm test`: 6 passed |
| Browser cases | 10 passed across the full run and the targeted rerun of the 2 corrected regressions |
| Production build | `npm run build` passed; 9 route HTML documents including the homepage |
| Responsive matrix | All 9 content routes at 10 viewport sizes in light and dark: 180 combinations, no horizontal page overflow |
| Appearance | System changes, manual persistence, return to System, unavailable storage, and pre-React bootstrap passed |
| Navigation and projects | Keyboard menu dismissal/focus, route selection, project filters, and detail links passed |
| Accessibility | axe WCAG A/AA scans across all 9 routes in both themes: no violations |
| GitHub UI | Loading, unavailable, configured test fixture, restricted-data state, keyboard and actual touch selection passed |
| Local API | Actual `GET /api/github` returned 503 JSON with `no-store` and a safe unavailable message, as expected without a token |
| Build output | No credential names or token patterns found in client assets; `git diff --check` passed |

The environment used Chromium for Testing on macOS. Safari, Firefox, Edge, physical devices, screen readers, and production deployment were not exercised. Tests do not imply those environments were validated.

The existing local dependency files initially stalled ESLint. A fresh installation from the exact lockfile resolved the tooling issue; the normal commands then passed. No dependency advisory remediation was included.

### Lighthouse

Lighthouse 13.7.0 against the local static production preview (`http://127.0.0.1:4173`), using its mobile simulation and desktop preset. These are single-run lab measurements with optional GitHub data unavailable, not production field results.

| Metric | Mobile | Desktop |
| --- | --- | --- |
| Performance | 99 | 100 |
| Accessibility | 100 | 100 |
| Best practices | 100 | 100 |
| SEO | 100 | 100 |
| LCP | 0.758 seconds | 0.204 seconds |
| CLS | 0 | 0.000049 |
| TBT | 146.5 ms | 0 ms |

The homepage renders directly rather than through a lazy fallback, preventing visible first-load shifts. Secondary pages retain code splitting. Lighthouse's TBT is not a measurement of field INP.

[Mobile Lighthouse report](previews/lighthouse-mobile.report.html), [desktop Lighthouse report](previews/lighthouse-desktop.report.html), and [raw measurements](previews/measurements.json).

## Visual previews

Actual screenshots are indexed in [previews/README.md](previews/README.md): desktop light/dark, tablet, mobile light/dark, Projects, About, and the real GitHub unavailable section. These previews contain no synthetic calendar data.

## Outstanding items and limits

- Configure a suitable server-side `GITHUB_TOKEN` and verify the real GraphQL response in a Vercel preview. Do not expose private activity simply to make the heatmap visible.
- Supply an approved résumé asset before adding a résumé action. Existing broken `href="#"` résumé links were replaced with working biography/contact destinations.
- Confirm ongoing biography and independent-development dates before publishing. Employer accomplishments, full case-study ownership, measured outcomes, and additional projects require approved content before expansion.
- Website Scraper has no authentic screenshot; it uses a clearly typographic project panel rather than its previous unrelated stock image. About retains the existing GitHub avatar, so its availability depends on GitHub.
- Automated accessibility testing does not establish complete WCAG conformance. Screen-reader/device review and Safari, Firefox, and Edge testing remain outstanding.
- Vercel routing, CDN behavior, domain configuration, and production Core Web Vitals were not tested against a deployment. INP requires field or interaction measurements and is not inferred from Lighthouse TBT.
- The unrelated Next-style Discord draft is retained and is not connected to this Vite application.
- The existing dependency audit reports 21 advisories: 2 low, 10 moderate, 8 high, and 1 critical. These were present in the existing locked toolchain/runtime dependencies, not caused by the new browser tools. Broad dependency updates are outside this redesign and should be reviewed separately before release.

## Hero portrait revision

Replaced the homepage system diagram with the same authentic profile image used on About, as requested in browser feedback. Updated its figure label and caption to describe the person, kept the editorial frame, and retained a square image at mobile and desktop sizes. The photo has descriptive alternative text, explicit dimensions, and high fetch priority. The old `Architecture.tsx` component was replaced with `HeroPortrait.tsx`.

The Lighthouse measurements above were taken before this portrait revision and were not remeasured for it.

Portrait revision checks: production build and ESLint passed. Browser checks confirmed the photo loads, stays square, and causes no page overflow at 320px, 558px, and 1440px in light and dark. The screenshot capture test passed and refreshed the homepage previews.

## Default and hover portraits

The homepage uses the two supplied photographs as local, unchanged PNG assets: `Frontend/public/images/evert-matias-default.png` for the default view and `evert-matias-hover.png` for the thumbs-up hover view. Both use the same square crop aligned at the bottom to preserve the face and hand. The photos retain their supplied colors. A short opacity transition overlays the already-loaded hover image without moving the layout; mouse leave restores the default. The hover effect is limited to fine pointers with hover support, so touch devices retain the default. Reduced-motion preferences remove the transition, and the decorative alternate image is hidden from assistive technology.

Files changed: `HeroPortrait.tsx`, portrait styles in `src/styles/index.css`, the two new local image assets, and updated homepage previews/report. About retains its existing image.

Validation: production build and ESLint passed. Browser checks passed for default/hover/mouse-leave behavior, both loaded images, and stable document layout at 558px and 1440px in both themes. Touch and reduced-motion checks passed. SHA-256 checks confirmed both copied assets match the supplied files exactly. Lighthouse was not remeasured for this revision.

## Cursor-following halftone cutouts

Added all eight supplied directional portraits and replaced the right-facing source with the subsequently supplied image. The portrait looks toward the mouse in eight screen directions; direct image hover retains the thumbs-up pose. The neutral and thumbs-up images receive the same halftone rendering. Original photographs remain unchanged outside the rendered vector output.

The final artwork uses transparent subject cutouts, with the wall removed and paper highlights confined to the person rather than a white rectangle. A 256 × 256 grid halves the dot spacing/diameter compared with the initial 128 × 128 draft, retaining more facial detail. Dot area follows sampled luminance; these are genuine varying-size dots rather than a uniform pattern over a photograph.

New files: `src/app/services/portrait.ts`, `scripts/build_portrait_halftones.py`, `scripts/portrait_masks.swift`, source portraits and masks under `artwork/portraits`, ten served SVG assets under `public/images/portraits`, `tests/portrait.test.ts`, and `tests/browser/portrait.spec.ts`. `HeroPortrait.tsx` now tracks the cursor with requestAnimationFrame, decoded-frame preloading, direction-boundary hysteresis, off-screen pausing, and listener cleanup. The portrait CSS hides the underlying pose during direct hover so transparent cutouts do not overlap. No runtime dependency was added. [Artwork build instructions](Frontend/artwork/portraits/README.md).

Validation: build, ESLint, and all 9 Node tests passed. Three portrait browser tests passed, covering all eight directions, transparent SVG corners, decoded assets, hover/reset, touch behavior, reduced motion, page overflow, and an axe scan of the hero. The screenshot-capture test passed. The replacement right-facing source was verified against the supplied file by SHA-256. Dark-mode cutouts were visually inspected. Lighthouse scores above predate this artwork revision and were not remeasured.
