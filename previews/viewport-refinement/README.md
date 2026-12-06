# Viewport refinement screenshots

Local Chromium renders of the real portfolio. Presence data is a clearly identified synthetic test fixture; no fixture is imported into production. Portraits, project art, links and typography are the existing site assets. Desktop/laptop captures are full browser viewports and include the sticky navigation, demonstrating complete compositions. Mobile scrolls naturally.

| Viewport | Hero light | Hero dark | Work light | Work dark |
|---|---|---|---|---|
| 1280 × 720 | [image](1280-720-light-hero.png) | [image](1280-720-dark-hero.png) | [image](1280-720-light-work.png) | [image](1280-720-dark-work.png) |
| 1366 × 768 | [image](1366-768-light-hero.png) | [image](1366-768-dark-hero.png) | [image](1366-768-light-work.png) | [image](1366-768-dark-work.png) |
| 1440 × 900 | [image](1440-900-light-hero.png) | [image](1440-900-dark-hero.png) | [image](1440-900-light-work.png) | [image](1440-900-dark-work.png) |
| 390 × 844 | [image](390-844-light-hero.png) | [image](390-844-dark-hero.png) | [image](390-844-light-work.png) | [image](390-844-dark-work.png) |

Full mobile introduction: [light](390-844-light-hero-full.png), [dark](390-844-dark-hero-full.png).

[Before, 1280 × 720](../viewport-before.png) shows the original oversized hero before implementation. Measured original heights were 1,012px for Introduction and 1,378px for Selected Work; final heights at that viewport are 639px and 606px respectively.

Regenerate with `npm run test:e2e -- tests/browser/viewport-refinement.spec.ts` from `Frontend` while the local dev server is running. Set `PLAYWRIGHT_BASE_URL` and `PLAYWRIGHT_CHROMIUM_PATH` if needed.

[Active half-progress marker](rail-half-progress.png) shows the separate current-section and current-quarter indicators.

[Complete browser validation output](browser-validation.txt): 46 passed. Typecheck, lint, 34 unit tests, and production build also passed.
