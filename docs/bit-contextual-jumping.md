# BIT contextual jumping

Navigation policy, collision validation, adaptive placement and blocked-path fallbacks are now described in [Adaptive spatial navigation](bit-spatial-navigation.md). The retained rig and jump-phase details below remain relevant.

One persistent mascot moves between section-relative landing spots. The original vector rig, visitor expression cycle, shared presence/audio integrations, and approved Selected Work geometry are preserved. No dependencies or sounds were added.

| Anchor | Placement | Arrival expression |
| --- | --- | --- |
| selected-work-home | Left of “Built. Shipped. In use.” | Proud |
| technical-capabilities-heading | Immediately right of the heading | Curious |
| github-heading-right | Upper-right above the panel | Coding |
| experience-crowdsource | Metadata/content gutter | Focused |
| experience-alphaexplora | Metadata/content gutter | Curious |
| experience-fullstack | Metadata/content gutter | Coding |
| experience-education | Metadata/content gutter | Thinking |
| contact-final | Lower-right below the arrow and beyond links | Happy |

The supplied written placements govern these slots; the new brief referenced annotations that were not attached. The portrait supporting position is now the marked right-side shoulder. BIT starts asleep there with gray fading sleep symbols and a contact shadow; activation produces a surprised jump then excitement. About, internal routes, and 404 retain supporting positions. On mobile the markers fit within the same sections without additional rows.

## Motion and viewport containment

`bitAnchors.ts` owns metadata and stable selection. `BitAnchor.tsx` supplies invisible layout markers. `useBitMovement.ts` caches geometry and observes layout changes; `bitJump.ts` owns physical phases and continuous retargeting. `BitMascot.tsx` composes locomotion with independent face, body, and dot channels.

Awareness lasts 90 ms, anticipation 110 ms, flight 350–650 ms depending on distance, landing 120 ms, and settling 240 ms. Arc height varies from 24–110 px. Body springs use stiffness 190/damping 26; dot follow-through uses 100/17. Cubic travel retains position and velocity on interruption. Same-anchor retargeting keeps the original remaining deadline, preventing scrolling from indefinitely restarting a jump.

Selection uses a 45% reading line, 28 px hysteresis, 150 ms stability, and a 300 ms commit cooldown. Fast scrolling discards obsolete candidates. Arrival context replaces previous context but respects stronger visitor reactions and restores underlying activity afterward.

The overlay starts below navigation. Every rendered position clamps the full mascot box to the visible viewport with a 12 px margin. Resize clamps immediately. Scrolling does not drag the source outside the viewport; BIT waits visibly for an eligible target. There are no opacity transitions or top-of-screen entrance points. Reduced motion relocates directly.

Actual text lines and controls protect resting destinations. Flights prefer clear arcs and side corridors; a least-intersecting fallback is used in dense layouts. Travel is pointer-transparent. Temporary corridors are not permanent landing slots.

## Evidence and verification

At 1440 × 900, Selected Work remained exactly x=104, y=187.796875, width=80, height=80 before and after. Its heading stayed x=232 and width=554.015625. The divider and layout were retained.

Evidence is in `previews/bit-contextual/`: eight before screenshots, eight final dark and eight final light screenshots, eight mobile screenshots, the jump laboratory, `landing-measurements.json`, `performance.json`, and `contextual-jumps.webm`. The dev-only `/__bit` laboratory exposes destination, reversal, interruption, rapid changes, arc height, speed, compression, damping, reduced motion, and path/rectangle visualization.

Typecheck, lint, 66 unit tests, production build, and whitespace checks passed. The full Chromium run passed 97 of 99 cases; its two failures passed in the final focused run after correcting mobile anchor overflow and avoiding a preview-server restart. That focused run passed 21 of 22; its interrupted movement test then passed with all five contextual tests in a clean rerun. Thus all 99 cases have passing final coverage, across the full and targeted runs. No single clean 99-case run is claimed. WebKit smoke covered five landings, reduced motion, animated reversal, and viewport containment.

A local 180-frame Chromium sample averaged 16.76 ms, with P95 16.80 ms and no intervals over 33 ms. P95 callback cost: rig 0.20 ms, jump 0.10 ms, placement 1.20 ms. These are local measurements, not physical-device guarantees. Physical devices, Firefox, and manual screen-reader testing remain unvalidated.
