# FN.SH — Fluid Typography

A native React / Web Animations API motion layer. No new dependencies, fonts, data definitions, routes in production, or typography tokens.

## Components

```tsx
import FluidText from './fluid/FluidText';
import FluidNumber, { FluidPercentage } from './fluid/FluidNumber';
import FluidTextTransition from './fluid/FluidTextTransition';

<FluidText as="h2" mode="word">Built. Shipped. In use.</FluidText>
<FluidText as="p" mode="line">A description that wraps naturally.</FluidText>
<FluidNumber value={1195} />
<FluidNumber value={18.14} decimals={2} prefix="$" />
<FluidPercentage value={35.96} />
<FluidTextTransition>{currentLabel}</FluidTextTransition>
```

`FluidText` supports `character`, `word`, measured `line`, and coordinated `block` modes. Options include `trigger` (`mount`, `viewport`, `change`, `manual`), `play`, `once`, `disabled`, duration, delay, stagger, offset, and top/bottom fade. Manual replay uses `once={false}` or a new React key. `containLines` bounds all-uppercase display text to its tight original line boxes; the hero uses this to prevent MATIAS entering the static role region. Do not enable it indiscriminately on prose with descenders.

`FluidNumber` supports precision (0–8 decimals), locale formatting, prefixes, suffixes, negatives, genuine zeroes and non-finite unavailable values. The percentage component appends `%`; it accepts an already scaled percentage, so `35.96` means `35.96%`. Dates and identifiers remain ordinary text. Non-Latin numeral systems retain their exact formatted native text without ASCII reels.

## Layout and accessibility

The original text is the sole in-flow, selectable, accessible source. It retains native wrapping, kerning, ligatures, styled inline accents and semantic headings. Decorative overlays use `aria-hidden`, ignore pointer input and never contribute to layout. `Range` measurements happen during preparation; frame updates change transforms, opacity and alpha masks only. No React state updates occur per frame.

A single viewport observer coordinates entrances. A shared animation clock drives all numeric reels. Each digit has eleven reusable cells; carries follow a deterministic eased scalar. Live updates preserve the currently displayed scalar, including interrupted/decreasing updates and changes in digit count. Proportional numeral widths are measured without changing the source font or enabling tabular numerals. Temporary wider reel spacing settles into the exact native target positions.

Resize and font changes settle active entrances immediately. Theme changes also settle to avoid stale copied colors. Reduced motion shows final information immediately, including when toggled during playback. Entrance state is not persisted across reloads. React cleanup removes all overlays, timelines and subscriptions.

BIT ignores decorative overlays and continues scanning the original text geometry even while its opacity is temporarily zero. Neither overlays nor playback emit audio, interaction, achievement or dialogue events.

## Loading and integration

The home route mounts directly; lazy routes mount their content after the existing Suspense loading screen. Entrances await the browser's font readiness without adding a loading delay. Initialization failures leave native content visible; a pending-font timeout restores it if needed. Below-fold entrances run once on their first intersection and remain settled when revisited.

Selected integrations: the hero name and greeting; editorial section/page headings; supporting section descriptions; capability text; experience/education text (including dates as text); grouped stack headings; Contact; footer tagline; and existing GitHub contribution/repository/streak metrics. The hero role and description remain static at the user's request. Navigation, carousel project content, icons, BIT artwork, live presence, and links retain their existing interactions.

The only requested static layout adjustment is an extra 16px between the name and the role/description/buttons group on mobile and roomier desktop windows. Desktop windows shorter than 800px keep their original gap to preserve the complete viewport composition. Font settings remain unchanged.

## Development and verification

Visit `/__fluid` with Vite's development server. The laboratory provides all reveal modes, integer/decimal/percentage reels, replacement, duration/stagger/fade controls, replay and reduced-motion simulation. Vite excludes its lazy import and route from production.

Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, and `npx playwright test tests/browser/fluid-typography.spec.ts` in `Frontend`. `PLAYWRIGHT_CHROMIUM_PATH` may select an installed browser when Playwright's expected browser revision is unavailable.

Capture scripts in `Frontend/scripts/fluid-*.mjs` write local artifacts under `previews/fluid-typography/`. The comparison script expects the unchanged base served on port 5174 and the feature on 5173; use separate Vite dependency cache directories when serving both. Playback and performance scripts use port 5173. Performance measurements are local development samples, not device-wide frame-rate guarantees. See the local implementation report for actual results.

## Limits

Character mode is grapheme-aware and falls back to words for common Latin ligatures and Arabic/Indic shaping. Other advanced shaping combinations should use word/block mode. Internally wrapped tokens skip motion rather than changing their rendering. Arbitrary interactive children are not supported inside animated text runs; animate their surrounding static text instead. Text replacement accepts plain strings, retains the larger layout footprint, and uses the latest content when interrupted. Viewport/font/theme changes settle instead of replaying; this prevents stale measurements or partially clipped text.
