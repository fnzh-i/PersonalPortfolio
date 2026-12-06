# Editorial Project Deck previews

Genuine local Chromium captures of the implemented Selected Work section. Sizes in filenames are CSS viewport widths. Each width has light and dark captures; desktop variants `-2` and `-3` show MDT and GLTCH active. The default captures show Notako.

Normal motion is enabled so the captures show the actual fan angles. The sticky site header, skip link, and fixed scroll rail are hidden **only during the section screenshot** to prevent capture artifacts when the section is taller than the viewport. This does not change the website.

No fabricated project metrics, awards, or live service data appear in these section captures. Notako uses the supplied `NotakoSearchResult.png` background and an authentic iOS Tasks screenshot. The App Store badge is Apple’s existing official artwork and remains outside the transformed deck.

Regenerate from `Frontend` with a running Vite server:

```sh
PLAYWRIGHT_BASE_URL=http://127.0.0.1:5174 npm run test:e2e -- tests/browser/project-deck.spec.ts --grep 'capture Editorial'
```

If the default Playwright browser is not installed, set `PLAYWRIGHT_CHROMIUM_PATH` to an installed Chromium executable.
