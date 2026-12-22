# BIT — the living portfolio companion

BIT remains the existing SVG character and singleton mounted by the portfolio Root. The guide is local, deterministic and optional. It uses public content already present in the portfolio, with no AI backend, microphone access, tracking, external API or page-indexing changes.

## Motion and personality

- ScrollIntent normalizes actual scroll displacement to viewport heights per second and uses a small elapsed-time-aware velocity filter. Genuine wheel/touch input provides short-lived provenance, known navigation resets it, and settled scrolling clears provenance. A scripted jump after a genuine scroll is not a dizzy episode.
- The adaptive coordinator enters fast motion at approximately 1.8 viewport heights/second with sustained dwell and displacement, or a large corroborated natural flick. It exits below 0.35 viewport heights/second; a 250 ms quiet window ends the episode. One “Hey! Slow down!” warning is eligible per episode (20-second cooldown), deferred until BIT and the bubble can safely rest. Natural deceleration does not lose the warning.
- Anchor selection uses a stable candidate and incumbent, separate compute/dwell timers, safe holding and a distinct ambiguity reaction. A persistent near-tie produces one small internal hesitant wobble, not oscillating world coordinates. A decisive winner resumes deliberate movement. An intentional pointer-shake discovery is unchanged.
- The current SVG and pose topology are retained. Dizzy and hesitant expressions use bounded internal body/eye motion, existing springs and a shared reaction controller, so explicit visitor reactions and sleep take priority. Music resumes its persistent state rather than restarting the clock.
- Validated Bézier retargets use the same remaining flight duration as the sampler, and start from current presentation position and velocity. Exact portrait and Selected Work anchors remain locked. Secondary routes can use safe regions marked with data-bit-context. Holding is explicitly distinguished from a landed anchor.
- Geometry is refreshed on invalidating events, normally throttled to 60 ms. Safety checks use the latest spatial map; dense or blocked regions may hide BIT rather than overlap restricted content. Normal scrolling preserves the existing decorative overflight policy and pointer input is disabled in flight. There is no promise of pixel-perfect collision safety during arbitrary animation between geometry refreshes.
- Both OS reduced motion and BIT's saved animations preference suppress outer travel and inner motion. Hidden tabs stop animation; unmount and route changes clear event handlers, observers, timers and stale guide speech.

## Website guide

- The shared guide registry maps the five main routes and all 14 project case studies, plus the 404 and shared Contact/Footer. Project intro, overview, technical approach, actual named sections, visual/demo, gallery (if present), and available actions have distinct contexts.
- Main portfolio, skills, experiences, about and stack sections expose contextual markers. Smaller cards/categories/experience rows can be explained on demand. The scroll rail is still homepage-only; guide markers do not change IDs, layout, SEO or navigation.
- Readable visible sections are evaluated after approximately 850 ms of stable dwell; automatic guide messages are deterministic, once per route/context in the in-memory tab session, and at least 10 seconds apart. Shared Contact/Footer are once per session. Unsafe bubble positions suppress or defer speech; no backlog is replayed when a visitor jumps across sections. Dialogue arbitration avoids overriding active visitor-requested or adaptive feedback, and verifies the actual bubble box against the current viewport and obstacles.
- The small question-mark trigger is separate from the hidden discoveries button. Explicit requests open a compact accessible guide surface with the current overview, more detail, an optional internal related-page link and guide/dialogue/animation preferences. It never opens automatically. Escape closes it; focus returns to the trigger when spatial placement is safe, or to the main region if it cannot.
- Quiet guide mode disables unsolicited overviews while leaving other BIT dialogue and explicit explanation available. Global dialogue mute disables speech until restored. Saved preferences use the existing local progress store with a backwards-compatible guide default; no achievement IDs, progress or private data are changed. Terminal command: preferences guide on|off.
- The guide uses the public case-study catalog and does not invent release information. In-development projects remain in development, TBP CMS is not presented as deployed, FNZ synthetic reservations are not concurrent native agents, and ST-PAIR is not included.

## Development checks

Run from Frontend:

    npm run typecheck
    npm run lint
    npm test
    PLAYWRIGHT_BASE_URL=http://127.0.0.1:5173 npm run test:e2e
    VERCEL_ENV=preview npm run build
    VERCEL_ENV=production npm run build

Behavior tests: bit-behavior.test.ts, bit-guide-registry.test.ts, bit-jump.test.ts; browser tests: bit-adaptive-motion.spec.ts and bit-site-guide.spec.ts, plus existing BIT, accessibility, dialogue, navigation, audio, metadata and portfolio regression suites. Use the installed Playwright browser binary override only if the default executable is unavailable.

The existing dev-only BIT lab exposes the expanded expression registry; the spatial debug overlay and dock dataset expose live placement, holding, uncertainty, scrolling state and guide context. Do not expose these diagnostics as production telemetry.

Public speech and visual placement are intentionally conservative. The explicit guide remains available where BIT has a safe interactive perch; if the page is fully crowded or a blocking modal is open, it is preferable to suppress the mascot than obscure reading or controls.
