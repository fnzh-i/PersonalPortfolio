# FN.SH — Evert Matthew Matias

Personal portfolio of Evert Matthew Matias, Full Stack Software Engineer. Production domain: **https://fnsh.dev**.

React 19, TypeScript, Tailwind CSS 4, Vite, and React Router. The existing application now uses a Swiss editorial design with light, dark, and system appearance options.

## Development

Use Node.js 24 LTS (minimum 22.18) and npm.

```sh
cd Frontend
npm ci
npm run dev
```

The development server includes `/api/github`. Without a configured server credential, the portfolio renders normally and the activity section links to GitHub.

## Validation

```sh
npm run typecheck
npm run lint
npm test
npm run build
npx playwright install chromium
npm run dev
# In a second terminal:
npm run test:e2e
```

`PLAYWRIGHT_CHROMIUM_PATH` optionally points to an existing Chromium executable. `PLAYWRIGHT_BASE_URL` defaults to `http://127.0.0.1:5173`. Browser tests use explicitly synthetic fixtures only inside tests; production never generates contribution data.

`npm run preview` serves the static production output, without Vercel Functions. Use `npm run dev` for the integrated local GitHub endpoint, or `vercel dev` for deployment emulation.

## Structure

- `src/app/components`: route content, shared layout, project cards, cursor-following halftone portrait, and GitHub UI.
- `src/app/context`: appearance preference and system synchronization.
- `src/app/services/github.ts`: public response types and contribution streak calculation.
- `src/styles`: semantic tokens, local font declarations, and responsive component styles.
- `api/github.ts`: Vercel Function, GET only.
- `server/github.ts`: credential handling, GitHub query, privacy filtering, and cache.
- `scripts/metadata.mjs`: build-time metadata for existing pages and project details.
- `tests`: API, metadata, browser, and accessibility coverage.
- `public`: original screenshots, responsive WebP variants, licensed local fonts, favicon, sitemap, and sharing image.

## Portrait artwork

The portrait uses ten local SVG halftone frames, including the neutral and thumbs-up views. [Source mapping and artwork rebuild instructions](artwork/portraits/README.md).

## Live Discord presence

The Currently panel beneath FIG. 01 uses the owner's confirmed public account and shows status, activity, workspace, elapsed time, custom status, Spotify, and devices. [Configuration, privacy controls, and architecture](docs/lanyard-presence.md).

## Documentation

- [Section navigation rail](docs/scroll-navigation.md)
- [Design system](docs/design-system.md)
- [Lanyard integration](docs/lanyard-presence.md)
- [GitHub integration and Vercel setup](docs/github-integration.md)
- [Current implementation and validation report](../report.md)
- [Prior editorial redesign report](../report-editorial-portfolio-v2.md)
- [Visual previews](../previews/README.md)

No production deployment, push, or pull request is part of this local redesign.

## License

**Copyright (c) 2026 FNSH. All rights reserved.**

The source code and design of this portfolio are proprietary. No part of this repository may be reproduced, distributed, or transmitted in any form or by any means, including copying or "cloning" the design, without prior written permission.

Learning from the architecture is encouraged; carbon-copying is not. Fonts retain their separate SIL Open Font Licenses in `public/fonts`.
