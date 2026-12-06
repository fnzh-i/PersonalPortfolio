# Identify the portfolio by Evert Matthew Matias in search metadata

The requested homepage search title is **Evert Matthew Matias - Full Stack Software Engineer**. Read-only inspection of the deployed `https://fnsh.dev/` HTML on 2026-12-06 confirmed that its title, Open Graph title, and Twitter title already use that exact text. The supplied search screenshot still shows FNSH; this does not match the current deployed title. Google's indexed/rendered state was not inspected through Search Console.

## Changes

- `Frontend/index.html`: set the Open Graph site name to Evert Matthew Matias; add one static WebSite JSON-LD node with that name, FN.SH as the alternate name, and the canonical homepage URL; begin the no-JavaScript description with the requested full title. Existing title tags and Person schema remain intact.
- `Frontend/tests/metadata.test.ts`: verify the exact homepage title and social titles, personal site name, valid WebSite schema, retained Person job title, and no-JavaScript description.
- `report-lanyard-live-presence.md`: preserve the preceding implementation report unchanged.

Visible branding, layout, portrait behavior, live presence, project content, routes, deployment configuration, and credentials were not changed. This update is local on `feat/editorial-portfolio-v2`; no commit, push, deployment, or Search Console submission was performed.

## Validation

- All 22 Node tests passed.
- ESLint and the production build passed, including TypeScript compilation and route metadata generation.
- Read back built homepage, About, and GLTCH HTML: page titles match their Open Graph/Twitter titles, include the requested identity, retain valid structured data, and include exactly one WebSite node each.
- Existing robots and sitemap files allow crawling and list the homepage; they were left unchanged.
- `git diff --check` passed.

## After deployment

Use Google Search Console → URL inspection → `https://fnsh.dev/` → Request indexing. Google chooses search-result titles automatically; metadata expresses a preference rather than guaranteeing the exact displayed title. Its documentation says recrawling and reprocessing can take a few days to a few weeks.

References: [Google title links](https://developers.google.com/search/docs/appearance/title-link), [Google site names](https://developers.google.com/search/docs/appearance/site-names).
