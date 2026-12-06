# FN.SH visual previews

Actual Chromium screenshots from the local portfolio. The original portfolio previews show GitHub's unavailable state. Presence fixtures are identified separately below; synthetic data is confined to tests and is labeled in those screenshots.

| Preview | File |
| --- | --- |
| Desktop light | [Full page](desktop-light.png), [hero](desktop-light-hero.png) |
| Desktop dark | [Full page](desktop-dark.png), [hero](desktop-dark-hero.png) |
| Tablet, 768px | [Full page](tablet.png) |
| Mobile light, 390px | [Full page](mobile-light.png), [hero](mobile-light-hero.png) |
| Mobile dark, 390px | [Full page](mobile-dark.png), [hero](mobile-dark-hero.png) |
| Projects | [Full page](projects.png) |
| About | [Full page](about.png) |
| GitHub unavailable | [Section](github-unavailable.png) |

The browser suite regenerates the full-page screenshots. Lighthouse reports are local production-preview measurements, not production field data.

## Lighthouse

| Mode | Performance | Accessibility | Best practices | SEO |
| --- | --- | --- | --- | --- |
| Mobile | 99 | 100 | 100 | 100 |
| Desktop | 100 | 100 | 100 | 100 |

[Mobile report](lighthouse-mobile.report.html) · [Desktop report](lighthouse-desktop.report.html) · [Machine-readable measurements](measurements.json)

Lighthouse measurements predate the hero portrait revision; current screenshots show the updated portrait.

The hero now uses the supplied local photographs. [Default portrait](portrait-default.png) · [Hover portrait](portrait-hover.png).

## Cursor-following halftone portraits

The current homepage previews show the final finer-dot transparent cutouts.

- [Neutral](halftone-default.png)
- [Hover / thumbs-up](halftone-hover.png)
- [Looking up-right](halftone-up-right.png)
- [Replacement right-facing pose in dark mode](halftone-right-dark.png)
- [Neutral in dark mode](halftone-default-dark.png)
- [Mobile](halftone-mobile.png)

## Live presence beneath FIG. 01

Genuine account data at capture time: [desktop light](presence-live-desktop-light.png), [desktop dark](presence-live-desktop-dark.png), [mobile light](presence-live-mobile-light.png), [mobile dark](presence-live-mobile-dark.png).

Clearly synthetic fixture states: [development activity and Spotify](presence-fixture-desktop-light.png), [dark](presence-fixture-desktop-dark.png), [mobile light](presence-fixture-mobile-light.png), [mobile dark](presence-fixture-mobile-dark.png), [Discord offline](presence-fixture-offline.png). Fixture data is confined to tests and is labeled in the screenshots.

## Section navigation rail

These Chromium viewport captures show the new homepage rail and its hover label. Presence data in these captures is explicitly synthetic test data. Mobile captures show that the fixed rail is hidden and the existing page remains usable.

| Mode | Desktop, 1440px | Mobile, 390px |
| --- | --- | --- |
| Light | [Preview](scroll-rail-desktop-light.png) | [Preview](scroll-rail-mobile-light.png) |
| Dark | [Preview](scroll-rail-desktop-dark.png) | [Preview](scroll-rail-mobile-dark.png) |

The Lighthouse numbers above predate this feature; no new Lighthouse score is claimed.
