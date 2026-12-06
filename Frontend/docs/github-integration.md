# GitHub activity integration

The fixed account is `fnzh-i`. The Vercel function imports `../server/github.js`; TypeScript resolves the source and Vercel emits the shared service. Vite uses the same service. Do not change the function to import a `.ts` file at runtime.

## Sources and visibility

`GITHUB_CONTRIBUTION_VISIBILITY=public-profile` uses the anonymous `https://github.com/users/fnzh-i/contributions` calendar as the heatmap's source of truth. Requests include `from` and `to` for each calendar year intersecting the rolling 365-day UTC window. No token or cookies accompany them. Counts need not match authenticated activity. Authenticated GraphQL in this mode queries only public, owned, non-fork repository statistics and metadata. Source requests run concurrently and failures are independent.

Missing/invalid visibility configuration defaults to `public`. That existing mode retains its conservative GraphQL visibility checks and withholds restricted calendars. The mode never silently authorizes anonymous private aggregates.

Private repository details are excluded in all modes. Responses whitelist structured dates/counts/intensity and explicitly public repository fields. No raw HTML, raw GraphQL response, diagnostics, tokens, private names, commits, or organization metadata are returned. The username cannot be changed by visitors. Frontend code never receives `GITHUB_TOKEN`.

## Parsing and completeness

`parse5` handles actual HTML structure, attribute order, text nodes, nested tooltip markup, whitespace, and entity decoding. Cells are associated with tooltips using `id`/`for`; zero, singular/plural counts, and thousands separators are supported. Dates must round-trip as valid ISO dates, counts must be nonnegative safe integers, and levels 0–4 map directly to the existing contribution levels. Duplicate dates/tooltips, missing counts, and malformed levels fail validation. Only complete, unique, consecutive date coverage for the requested period is returned. Missing days never become zero. Weeks use UTC weekdays; totals and streaks use this same dataset, including leap days and year boundaries.

GitHub's anonymous HTML endpoint is not a stable documented API. A captured public-markup regression fixture lives in `tests/fixtures/github-public-calendar.html`. Upstream changes or blocking produce a localized unavailable state. Do not bypass access controls or anti-abuse responses.

## Failure handling and caching

In public-profile mode, calendar-only success returns 200 with `repositoriesAvailable: false`; the UI displays the calendar and a localized repository fallback. Repository-only success returns 200 with `calendar: null`. Both failing returns sanitized 503 JSON. Public mode preserves its previous missing-token handling.

Each public-profile source has separate positive caching (30 minutes), failure caching (30 seconds), and concurrent-request deduplication. Policy changes clear source entries; old in-flight entries cannot repopulate the active map. There is no stale public-profile fallback. Source timeouts are eight seconds, concurrently executed; the client allows eighteen seconds. No immediate retries are made, so a rate limit or block is not amplified; the next attempt is permitted after negative-cache expiry. Responses and browser requests use `no-store`. Existing open pages update on remount/reload. Deployments start fresh caches.

Safe server logs prefixed `[github-activity]` report effective policy, source/cache state, status, duration, requested dates, parsed day counts, missing-date counts, and classified validation/network failures. They never log raw upstream bodies, tokens, authorization headers, or private contribution values. The former authenticated/public mismatch check no longer exists. Provider runtime logs are needed to diagnose Vercel-specific blocking.

## Local and Vercel operation

Use `Frontend` as Vercel root, `npm run build` as build command, and `dist` output. Keep the existing configured token and `public-profile` environment value; this correction requires code deployment, not token regeneration or additional variables. The engine range is unchanged. Validate a Preview before user-controlled production promotion:

```sh
cd Frontend
vercel pull --yes --environment=preview
vercel build
vercel deploy --prebuilt
curl -i https://<preview-deployment>/api/github
```

These commands require authenticated linkage to the existing project. Inspect the packaged `api/github.js`, `server/github.js`, `parse5`, and `entities` dependencies, then check Preview logs, JSON, representative anonymous daily counts, both themes and mobile. Never commit `.vercel`, environment credentials, or output. No production deploy is authorized by these instructions. If GitHub blocks Vercel's anonymous requests, report the sanitized status and preserve the unavailable state.

`npm run dev` serves the API through middleware; `npm run preview` is static and does not execute functions. Tests include isolated emitted-JavaScript imports, source independence, parser fixtures, malformed/duplicate/missing dates, leap boundaries, cache expiry and privacy safeguards.
