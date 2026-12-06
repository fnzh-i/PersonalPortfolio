# Use the anonymous public contribution calendar as the heatmap source

Replace the fragile authenticated/public count equality check with independently validated anonymous calendar data in public-profile mode. Retain the fixed username, server-only credentials, runtime `.js` import, existing heatmap, public repository filters, and privacy-conscious default mode.

## Diagnosis and safe evidence

The deployed endpoint was checked on December 6, 2026: HTTP 200 JSON, `contributionVisibility: public-profile`, `calendar: null`, 19 public repositories, and the verification fallback. Main and development contain the same affected service. The work branch is `fix/github-public-calendar-source`, based on freshly fetched development `6ead64f` (main `2e465b5`). The initial working tree was clean.

Confirmed cause: the old implementation withheld the entire calendar unless each authenticated count matched an anonymous HTML count, and swallowed all verification errors. The exact Vercel failure subtype cannot be determined from that response because old code emitted no diagnostic and authenticated provider logs are unavailable. Do not interpret the local successful HTML fetch as proof that Vercel can fetch it. Fresh anonymous HTML from both years was retrieved and the new parser validated a complete 365-day window with 1,113 contributions at the time of capture. These public snapshots can change as GitHub updates activity.

## Before and after

Before: authenticated GraphQL calendar → anonymous HTML comparison → all-or-nothing equality gate → combined 30-minute response cache.

After: anonymous HTML → structured parsing and complete date validation → heatmap. In parallel, GraphQL requests only public repository data. These sources have separate cache entries and failure handling. A mismatch with authenticated counts is irrelevant, and authenticated private counts never supply this heatmap.

## Parsing, validation and privacy

The small `parse5` dependency and its `entities` dependency provide standards-based parsing rather than regular expressions over HTML tags. Text extraction supports nesting, whitespace, entities, singular/plural labels, zero days, and thousands separators. The captured public HTML fixture locks in real markup behavior. Cells map to tooltips by id/for. Levels map directly from GitHub's 0–4 values to existing level names. Dates, nonnegative integer counts, levels, uniqueness, consecutive coverage, weekday grouping, year/leap transitions and totals are validated. Missing dates are never invented as zero. Malformed or incomplete sources are withheld.

No authentication/cookies are sent to anonymous GitHub requests; redirects fail closed. HTML is never rendered. API data is whitelisted and repository nodes remain explicitly public. Public-profile GraphQL no longer requests contribution information. Default public mode retains conservative legacy visibility handling. No private repository metadata, token, raw bodies, or diagnostic detail reaches the browser.

## Diagnostics and caching

Sanitized server logs identify policy/configuration validity, source status/duration/range, parser day count, missing dates, cache state, and classified errors (timeout, rate limit, unexpected status/content type, empty calendar, duplicate/malformed dates and other validation failures). No full raw response or private count mismatch values are logged.

Public-profile source requests run concurrently with eight-second timeouts. Each source caches success for 30 minutes and failure for 30 seconds, deduplicates requests, and resets on policy changes. No stale profile calendar is served; negative-cache expiry permits a bounded later retry rather than immediate retry storms. API/browser no-store remains. Repository-only and calendar-only success each return 200 and localized UI fallbacks; both failing returns sanitized 503. Update timestamps reflect cached successful source fetch times.

## Modified files

- `Frontend/server/github.ts`: anonymous source, HTML parsing, validation, independent repository query/caching and diagnostics.
- `Frontend/package.json`, `Frontend/package-lock.json`: parse5 runtime dependency.
- `Frontend/src/app/services/github.ts`: optional repository availability flag for backward-compatible clients/fixtures.
- `Frontend/src/app/components/github/GitHubActivity.tsx`: source description and localized repository fallback; existing heatmap/design retained.
- `Frontend/tests/github.test.ts`, `Frontend/tests/github-runtime.test.ts`, `Frontend/tests/browser/portfolio.spec.ts`: source/parser/cache/visibility/runtime and label coverage. The isolated compiled test links runtime npm dependencies while still excluding application TypeScript source.
- `Frontend/tests/fixtures/github-public-calendar.html`: small anonymous markup snapshot.
- `Frontend/docs/github-integration.md`: current architecture, limits, diagnostics and Preview checks.
- `previews/github-public-profile-light.png`, `previews/github-public-profile-dark.png`: refreshed local renders of authentic anonymous public counts, not hosted deployment evidence.
- `report.md`; previous report preserved as `report-github-contribution-visibility.md`.

The API's `.js` import and no-store headers remain unchanged. Unrelated UI, branding, routes, Lanyard, project deck, navigation, and separate repositories are unchanged.

## Validation and remaining deployment work

Final command results are recorded below after completion. Local snapshots/screenshots establish public-data parsing and rendering, not hosted success. Vercel CLI remains logged out; no authorized linked Preview could be deployed and no hosted fix has been claimed. No token/configuration regeneration is needed. Review the local code, deploy an authorized Preview of this branch with the already configured variables, inspect sanitized logs and compare representative days against anonymous GitHub. Then the user controls review/merge and production promotion. Recheck `https://fnsh.dev/api/github` after release for non-null validated calendar and safe public statistics.

Known limitation: GitHub HTML is undocumented and may change or be blocked/rate-limited from Vercel. Such failure now has observable sanitized classifications and a short negative cache. No evasion or invented calendar is used. No push, merge, credential change, or production deployment was performed.

## Actual check results

- Typecheck, ESLint and production frontend build passed.
- 33 Node tests passed, including captured HTML, entities/zero/thousands/singular counts, missing/duplicate dates, leap boundaries, rate limits, timeouts, invalid content types, independent partial success, cache expiry and emitted-runtime compatibility.
- Browser suite: 39 passed; one unrelated project-deck screenshot navigation aborted. That check passed on rerun. The new independent-source UI check also passed: 41 distinct browser scenarios verified overall. Installed Chromium was selected through the existing executable-path override.
- Live corrected anonymous-source invocation without any token returned status 200 and a complete 365-day calendar. Both anonymous year responses were 200, approximately 0.6 seconds, with 365 parsed days per year before range selection.
- Actual `@vercel/node` build output includes the API, shared JavaScript service, parse5 and entities. Packaged request checks pass under Node 24. Existing nonfatal Node-type discovery diagnostics persist in the isolated builder; normal project typecheck is clean. The existing open-ended engine range selects nodejs26.x metadata in the fresh builder; provider runtime selection is unchanged.
- Authenticated repository success is covered by sanitized fixtures and the existing deployed public statistics. The new anonymous source was exercised live; hosted execution of this patch is still unverified. Vercel CLI is logged out and no deployment was attempted. Existing configured environment values require no change.
