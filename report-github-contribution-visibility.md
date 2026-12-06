# Add verified public-profile contribution visibility

The calendar was hidden whenever GitHub reported restricted contributions. Add server-only `GITHUB_CONTRIBUTION_VISIBILITY=public-profile` to permit anonymized counts only after comparing every displayed authenticated day against GitHub's anonymous public calendar. Default, missing, and invalid settings use `public`, retaining the restricted-calendar fallback. Private repository details remain excluded and the resolved `.js` API import is unchanged.

## Implementation

Before: `restricted ? null : calendar`.
After: restricted calendars require both `public-profile` opt-in and independent anonymous-public-count verification. Public-only mode retains the protected fallback rather than attempting to subtract aggregate private counts from daily totals.

The anonymous GitHub contributions HTML is fetched without credentials for each year covered by the rolling period. Dates and counts are matched through calendar cells and their tooltips. Every displayed GraphQL day must match. Missing or changed markup, network errors, and mismatched authenticated counts hide the calendar while retaining public statistics. This adds a dependency on GitHub's public HTML format, which is not a stable GraphQL API; changes fail closed. No raw HTML or GraphQL responses are returned.

Response types identify contribution scope. Frontend labels say contributions rather than public contributions, explain anonymized counts in public-profile mode, and retain public original repository labels. Layout, colors, heatmap, and streak calculations remain unchanged.

Memory cache/in-flight requests are invalidated on policy changes with a generation guard against old requests repopulating the new policy. Public-profile mode does not use stale fallback. CDN/browser caching is disabled with `no-store`, and the component revalidates on mounting instead of retaining cross-route activity. Existing 30-minute server caching and request deduplication remain for compatible responses. An already open page updates on remount/reload; existing old CDN objects may need a deployment/cache purge when first releasing this change.

## Files

`Frontend/server/github.ts`, `Frontend/api/github.ts`, `Frontend/vite.config.ts`, `Frontend/.env.example`, `Frontend/src/app/services/github.ts`, `Frontend/src/app/components/github/GitHubActivity.tsx`, `Frontend/tests/github.test.ts`, `Frontend/tests/browser/portfolio.spec.ts`, `Frontend/tests/fixtures/github-runtime.mjs`, `Frontend/docs/github-integration.md`, and this report. The prior report is preserved as `report-vercel-github-module-resolution.md`.

## Verification

Typecheck, lint, production build, and 31 unit tests pass. The actual Vercel builder packages the function and its shared JavaScript service; its request fixture passes under Node 24. Existing nonfatal Node-type diagnostics remain in the isolated builder (project typecheck is clean). The full existing browser run passed 37 checks; two touch checks initially failed because they hardcode port 5173 while the configured test server ran on 5180. Both passed after starting the same app on 5173. The additional public-profile label check passed, covering 40 browser scenarios in total. Anonymous public calendar snapshots from both years provide 365 actual days and 1,108 contributions for the displayed range; local light/dark renders are saved in `previews/github-public-profile-light.png` and `previews/github-public-profile-dark.png`. These are local renders of authentic anonymous public counts with public statistics, not a deployed authenticated API result. No authenticated credential scope or live GraphQL/public comparison was available locally. Synthetic fixtures test the comparison path without publishing invented activity. Hosted Preview invocation and authentic end-to-end heatmap verification remain pending.

## Deployment

Set `GITHUB_CONTRIBUTION_VISIBILITY=public-profile` in Vercel's server-side Preview environment and redeploy. Keep the existing `GITHUB_TOKEN`; do not broaden its permissions. Test `/api/github` and inspect `contributionVisibility`, calendar availability, public statistics, accurate labels, and both themes. A protected fallback means comparison failed or the authenticated response exceeds public visibility; it is not permission to bypass verification. After Preview verification, the user controls merge and production promotion. Set the same server variable in Production only when approving that scope and redeploy. To return to public-only mode, set `public` and redeploy; purge older CDN responses if necessary.

No push, merge, credential change, or deployment was performed. Local branch: `fix/github-contribution-visibility`, based on fetched `origin/development` containing the resolved module fix. No unrelated features were changed.
