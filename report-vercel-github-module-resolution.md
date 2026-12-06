# Fix the Vercel GitHub function's runtime module import

Change the API handler's shared-service import from `../server/github.ts` to `../server/github.js` so the emitted function loads its packaged JavaScript dependency. Preserve the shared TypeScript service, frontend, authentication, privacy rules, caching, and error handling. Replace the TypeScript-source endpoint test with an isolated compiled-JavaScript regression test.

Local implementation and function packaging are verified. Hosted Preview and production verification remain pending; this report does not claim the public production incident is resolved.

## 1. Confirmed root cause

The handler's runtime import retained a `.ts` extension after Vercel emitted its dependency as `.js`. Node ESM attempted to load a nonexistent TypeScript source file before entering the handler. The original code reproduced `ERR_MODULE_NOT_FOUND` with the actual `@vercel/node` builder and Node 24, matching the supplied production logs.

On December 6, 2026, `https://fnsh.dev/api/github` returned HTTP 500, `Content-Type: text/plain`, and `x-vercel-error: FUNCTION_INVOCATION_FAILED`. GitHub's latest Production deployment record (8322310222, successful deployment status) identifies commit `8ca2b7b3f587851c38e92c93af2730642de14858`, also the fetched `origin/main` tip. Its API and shared service match fetched `origin/development` at `a23a1903caaa36de9b4c01cd5317fbd2b0c0e728`. A successful deployment status does not imply a healthy function.

The initial checkout was clean. The local fix branch is `fix/vercel-github-module-resolution`, created without an inherited upstream from freshly fetched `origin/development`. No commit, push, PR, merge, or deployment was performed.

## 2. TypeScript-to-JavaScript mismatch

TypeScript resolves a `.js` specifier to the corresponding `.ts` source during compilation while preserving `.js` for Node's emitted runtime code. Vercel's tracer discovers the service and emits `server/github.js`. The old `.ts` specifier referred to a file absent from the function package.

The service's frontend interface import is type-only and erased. It has no transitive runtime imports. Vite bundles its own extensionless service import, which remains compatible and unchanged.

References: [TypeScript module resolution](https://www.typescriptlang.org/docs/handbook/modules/reference), [Vercel Node runtime](https://vercel.com/docs/functions/runtimes/node-js).

## 3. Selected correction and alternatives

Use explicit `.js` runtime imports (Option A). Actual Vercel packaging and execution support this one-line production fix. Keep the TypeScript service and shared architecture.

No extension-rewriting setting, `includeFiles`, custom production compiler, new dependency, or duplicate JavaScript service is needed. The installed TypeScript supports extension rewriting, but the tested existing Vercel pipeline emitted the unchanged `.ts` specifier. Global compiler changes add no value here. The new compiler invocation is confined to the regression test.

## 4. Before and after

```diff
-import { getGitHubActivity } from "../server/github.ts";
+import { getGitHubActivity } from "../server/github.js";
```

## 5. Modified files

- `Frontend/api/github.ts`: runtime-compatible import.
- `Frontend/tests/github.test.ts`: retain service/privacy/streak/cache tests; move endpoint assertions to compiled verification.
- `Frontend/tests/github-runtime.test.ts`: compile with NodeNext resolution, check diagnostics, isolate only emitted handler/service JavaScript and package metadata, reject runtime `.ts` imports, and run fresh Node processes.
- `Frontend/tests/fixtures/github-runtime.mjs`: exercise emitted handler initialization and JSON responses for missing credentials, unsupported methods, authentication/upstream/GraphQL/network failures, public success, and restricted-calendar success. Uses synthetic credentials/data only.
- `Frontend/docs/github-integration.md`: explain packaging, regression testing, and Preview checks.
- `report.md`: this implementation report.
- `report-editorial-project-deck.md`: byte-preserved previous root report.

Unchanged: shared service implementation and GraphQL query, client service, Vite config, Vercel routing, package manifest/lockfile, all TypeScript configs, UI components/styles/assets, branding/domain, Lanyard, project deck, navigation, other routes, and the separate Redrum repository. Generated browser captures are excluded from the final changes.

## 6. Function dependency verification

Used temporary tools outside the repository: Vercel CLI 68.6.0, `@vercel/node` 36.0.0, project TypeScript 6.0.3, and Node 24.23.0. Called the actual function builder on an isolated copy of the API, service, shared type definitions, manifest, and compiler configs. Dependency installation and the separately tested frontend build were skipped for this focused function build. No environment credentials were copied.

The builder returned:

```text
api/github.js
api/github.js.map
server/github.js
server/github.js.map
package.json
```

Materialized these files under `/private/tmp/portfolio-vercel-build/.vercel/output/functions/api/github.func/` with a local runtime manifest. This is the actual builder result, not output from an authenticated project `vercel build`.

Before the fix, the emitted handler imported `../server/github.ts` and failed on import under Node 24. After the fix, it imports the included `../server/github.js`; initialization and request fixtures pass under Node 24 for public and restricted data. No TypeScript sources or frontend runtime module are required.

The builder reported two pre-existing, nonfatal TS2591 diagnostics about Node types (`node:http` and `process`) in both original and fixed builds. The project typecheck and NodeNext regression compiler report no errors. These builder diagnostics were left unchanged as separate compiler-configuration follow-up.

The fresh builder selected `nodejs26.x` metadata because the existing manifest uses the open-ended `node >=22.18.0` range. The package executed successfully under the documented intended Node 24 runtime. The linked project's actual runtime selection remains to be confirmed; no engine configuration was changed.

## 7. Local test results

| Check | Result |
| --- | --- |
| `npm run typecheck` | Passed |
| `npm run lint` | Passed |
| `npm run test` | Passed, 28 tests |
| Original import against compiled regression | Failed as expected on retained runtime `.ts` import |
| Fixed compiled regression | Passed in isolated fresh Node processes |
| GitHub service and compiled tests under Node 24 | Passed, 5 tests |
| `npm run dev -- --host 127.0.0.1` | Started on port 5175; 5173/5174 were occupied |
| `curl -i http://127.0.0.1:5175/api/github` | HTTP 503 JSON, `Cache-Control: no-store`, expected missing-token response |
| `npm run test:e2e` | Passed, 39 tests in 3.8 minutes using installed Chromium override |

The default browser run could not launch because Playwright revision 1255 is absent. The rerun uses installed Chromium revision 1248 through the supported `PLAYWRIGHT_CHROMIUM_PATH` override, with `PLAYWRIGHT_BASE_URL=http://127.0.0.1:5175`.

## 8. Production build results

`npm run build` passed: TypeScript project build, Vite production assets, and generated metadata for 9 routes. This checks the frontend build separately from function packaging and is not proof of hosted execution.

## 9. Preview runtime verification

Not performed. Vercel CLI is logged out and no `.vercel` link exists in the checkout. No Preview settings or secrets were pulled, and no deployment was created. Actual-builder and Node 24 checks establish local packaging correctness but do not satisfy the hosted-runtime release gate.

## 10. GitHub authentication verification

No `GITHUB_TOKEN` is configured in the local Vite environment or shell. Its value was never printed. Live `query { viewer { login } }` authentication and deployed environment availability are therefore unverified. Existing production credentials were not altered or regenerated. Synthetic authentication, upstream, network, and GraphQL failures return sanitized JSON 503 from the emitted handler.

## 11. Contribution calendar verification

The compiled handler returns 200 for synthetic public-calendar data and safe repository statistics. With restricted contributions it returns 200 and public statistics while withholding the calendar. Private repository fields and credentials do not appear in responses. Existing source tests cover date filtering, streaks, cache behavior, and fail-closed privacy handling.

Live authenticated calendar data, actual public statistics, and the deployed heatmap remain unverified until an authorized Preview credential/deployment is available. Restricted activity must continue to suppress the calendar; authentication success alone does not guarantee a visible heatmap.

## 12. Remaining deployment actions

1. Review this local branch. Commit/push to its own branch and open a PR against `development` through the normal user-reviewed flow. Never push directly to `main` or `development`.
2. Authenticate Vercel CLI and link the existing `fnsh-personal-portfolio` project with `Frontend` as root. Confirm actual runtime selection against the existing engine range.
3. From `Frontend`, run `vercel pull --yes --environment=preview` and `vercel build`. Keep pulled settings, credentials, and output ignored. Inspect `.vercel/output/functions/`: the emitted handler must reference the included `server/github.js`, with no required `.ts` imports.
4. Run `vercel deploy --prebuilt` for a Preview only (no `--prod`). Test `curl -i https://<preview-deployment>/api/github`, using authorized access if deployment protection is enabled. Confirm JSON and no module-loading/invocation crash in logs. An unconfigured Preview should return handled JSON 503.
5. In an authorized server environment using the Preview credential, verify token presence as a boolean and run `query { viewer { login } }`. Inspect status/errors without printing credentials or raw private data. Then execute the unchanged contribution query through `/api/github`; check safe statistics, contribution visibility, and heatmap UI while retaining privacy safeguards.
6. After hosted Preview passes, let the user review/merge and explicitly authorize production promotion. Recheck the public endpoint and runtime logs after release. Production remains unchanged in this session.

## 13. Outstanding limitations

No authenticated linked Vercel build, hosted Preview run, live GitHub authentication, live calendar, or production-release verification was possible. Builder Node-type diagnostics and open-ended engine selection are documented above. Browser tests passed, including calendar keyboard/touch interactions, restricted-data states, accessibility, themes, project deck, Lanyard, and navigation. No credentials, generated build artifacts, environment files, or production data are included in this patch.
