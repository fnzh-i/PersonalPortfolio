# GitHub activity integration

The portfolio queries the official GitHub GraphQL API for `fnzh-i`. No token is sent to the browser, and no contribution data is fabricated.

## Request path

```text
React activity section → GET /api/github → server/github.ts → GitHub GraphQL
```

`api/github.ts` is a Vercel Node function. The Vite development middleware uses the same service. Shared client types and streak calculations live in `src/app/services/github.ts`; server code is outside the client source directory.

The account name and query are fixed. Visitors cannot use this endpoint to query arbitrary accounts or URLs. Unsupported HTTP methods return 405; error responses contain generic messages rather than upstream details.

## Local setup

```sh
cd Frontend
cp .env.example .env.local
# Set GITHUB_TOKEN in .env.local using your editor.
npm run dev
```

Use a credential that can query public GitHub GraphQL data, with no private repository access. Prefer a fine-grained, least-privilege credential; verify the GitHub account and organization policies applicable to it. Never use a `VITE_` prefix for a secret. `.env` and `.env.*` are ignored, with only `.env.example` allowed into version control.

The server reads only `GITHUB_TOKEN`. The Vite config does not inject this value into client definitions. Restart the local server after changing it. The function reads it from the server environment in Vercel.

A missing token returns 503 with `Cache-Control: no-store`. The section displays a clear unavailable state and a public GitHub profile link; all other content works normally.

`npm run preview` is a static server and does not execute functions. Use `npm run dev` or Vercel's local emulation for API testing.

## Vercel configuration

Use `Frontend` as the Vercel project root, `npm run build` as the build command, and `dist` as the output directory. Select Node.js 24 and configure `GITHUB_TOKEN` in the desired server environments. Configure `fnsh.dev` as already used by the project; this redesign does not change domain settings.

The function is under `Frontend/api/github.ts`. Route rewrites serve the generated metadata documents for known pages and preserve SPA navigation. The SPA fallback excludes `/api`, so an API request cannot silently receive the application shell in deployment.

The function imports the shared service with `../server/github.js`. TypeScript resolves that specifier to `server/github.ts` during compilation; Vercel traces and emits it as `server/github.js`. Node ESM then loads the emitted JavaScript dependency. A runtime `.ts` import would still point at a source file after emission and can crash before the handler runs. The service's client-type import is type-only and disappears from the output. Keep the Vite middleware on the same shared TypeScript service.

Vercel Analytics and Speed Insights remain enabled in production. Localhost previews skip their Vercel-only script requests.

The module-resolution fix has been checked using the actual `@vercel/node` builder and its emitted files, then imported and exercised under Node 24 without TypeScript sources. This is local function packaging verification. Hosted Preview routing and provider environment configuration must still be verified before production release.

## Public scope and private activity

The contribution window is a rolling 365-day period ending at the request time, with days interpreted in UTC. Week/day alignment and month labels use the returned dates and weekdays.

GitHub calendars can include restricted contribution totals. The service checks `restrictedContributionsCount` and `hasAnyRestrictedContributions`; in the default public mode, restricted or unknown visibility withholds the calendar. The opt-in public-profile mode described below permits anonymized counts only after an independent anonymous-public comparison. Public repository statistics can still render. A successful credential alone therefore does not guarantee a visible calendar.

Repository queries explicitly select public, owned, non-fork repositories. The response also filters `isPrivate` defensively and whitelists exposed fields. It never returns private names, commits, credential values, or raw GitHub responses.

Language counts use the primary language of at most 100 most recently pushed repositories. They describe that sample, not proficiency or total code volume. Recent development is labeled as recently pushed public repositories, not a complete event feed. Streaks are calculated from calendar days and limited to the displayed period; today's unfinished UTC day does not immediately break yesterday's streak.

## Reliability

- GitHub request timeout: 8 seconds.
- Client timeout: 18 seconds (includes public-scope verification).
- Server memory cache: 30 minutes, with in-flight request deduplication.
- Stale memory fallback: up to 24 hours in public mode only, visibly marked as cached.
- Vercel/CDN and browser: `no-store` to prevent responses surviving a policy change.
- The app revalidates on mount rather than reusing activity across route visits.
- Rate limits, GraphQL errors, network failures, and missing credentials produce a non-blocking fallback.

Memory caching is per warm server instance. Cold starts lose that cache; responses are not cached by the CDN. There is no durable historical store.

## Tests and remaining setup

Node tests exercise privacy filtering, streaks, missing credentials, rate-limit responses, GraphQL errors, cache hits, deduplication, stale expiry, and HTTP methods. Browser tests use clearly synthetic fixtures to exercise the calendar, without placing fixture data in production.

`tests/github-runtime.test.ts` compiles the API module graph with NodeNext resolution, copies only the emitted API and server JavaScript into an isolated package, and starts fresh Node processes without a TypeScript loader. The request fixture checks JSON 503 for missing credentials, sanitized authentication/upstream/GraphQL/network failures, 405 for unsupported methods, public-data success, and restricted-calendar success. This replaces the endpoint test that previously imported the TypeScript handler directly, which could conceal deployment import failures. Run it with `node --test tests/github-runtime.test.ts` or the normal `npm run test`.

For hosted validation, authenticate the Vercel CLI and link the existing `fnsh-personal-portfolio` project with `Frontend` as its root. Pull Preview settings, build, and deploy a Preview only:

```sh
cd Frontend
vercel link --project fnsh-personal-portfolio
vercel pull --yes --environment=preview
vercel build
# Inspect .vercel/output/functions/ for the emitted handler and service.
vercel deploy --prebuilt
curl -i https://<preview-deployment>/api/github
```

Do not use `--prod` during this check. Never commit `.vercel`, pulled environment files, or build output. Confirm JSON responses and absence of `ERR_MODULE_NOT_FOUND` / `FUNCTION_INVOCATION_FAILED` in Preview logs. With a server-side Preview credential, first verify `query { viewer { login } }` in an authorized server environment without logging the token, then test the existing contribution query and browser UI. A restricted calendar must remain withheld while safe public statistics render. If Preview is access-protected, use the project's authorized access flow.

No real credential was used in this implementation session. Authenticated live GitHub success and deployed Vercel routing remain unverified. The real unavailable state is included in the screenshots.

API references: [GitHub GraphQL users](https://docs.github.com/en/graphql/reference/users) and [Vercel Node functions](https://vercel.com/docs/functions/runtimes/node-js).

## Contribution visibility modes

Server-only `GITHUB_CONTRIBUTION_VISIBILITY` defaults to `public` (including invalid values). Set `public-profile` in Vercel Preview and redeploy to authorize anonymized private counts shared on the public profile. The service independently fetches GitHub's anonymous public contribution calendar without the token and compares every displayed day's count before releasing restricted aggregates. Missing markup, mismatch, or public-fetch failure retains the calendar fallback and public repository statistics. This HTML format is not a stable API; parser changes fail closed. Never bypass this comparison or request broader repository permissions.

The response identifies `contributionVisibility`. Private repository details remain excluded in both modes. The function now returns `Cache-Control: no-store`, replacing the CDN policy described earlier; compatible server memory caching remains. Scope changes invalidate memory/in-flight entries, public-profile responses have no stale fallback, and the browser revalidates on mount. Redeploy after changing the setting, reload open pages, and invalidate old CDN responses when initially replacing the previous cache policy. The Vite middleware loads the same server-only setting for local development.
