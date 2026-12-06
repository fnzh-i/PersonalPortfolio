# Reactive Dot Grid previews

Final texture: 1px squares, 18px spacing, document-anchored scrolling, left/right edge visibility with the middle 40% clear. Actual local Chromium rendering; presence and GitHub are stubbed as unavailable for deterministic captures.

| View | Light | Dark |
|---|---|---|
| Desktop, 1440×900, pointer near left edge | [Active](desktop-light-active.png) | [Active](desktop-dark-active.png) |
| Selected Work | [View](work-light.png) | [View](work-dark.png) |
| Contact | [View](contact-light.png) | [View](contact-dark.png) |
| Touch-only mobile, 390×844 | [Static](mobile-light-static.png) | [Static](mobile-dark-static.png) |

Interaction sequence at the same desktop position: [resting](desktop-resting.png) → [cursor proximity](desktop-proximity.png) → [after exit fade](desktop-faded.png).

The browser tests assert actual pixel changes, distance falloff, restoration and idle rendering. Screenshots document the appearance; they do not independently prove lifecycle or performance behavior. Mobile screenshots use CSS-pixel export; the rendering buffer was also tested at capped DPR2 on an emulated DPR3 screen.

Run from `Frontend` with a local Vite server:

```sh
PLAYWRIGHT_BASE_URL=http://127.0.0.1:5176 \
PLAYWRIGHT_CHROMIUM_PATH=/path/to/installed/chrome-headless-shell \
npm run test:e2e -- tests/browser/dot-grid.spec.ts
```

See [the implementation report](../../report.md) for configuration, validation results and measurement limits.
