# BIT adaptive spatial navigation

The existing React/Vite app now uses DOM geometry to choose safe placements for its single persistent BIT companion. `BitMascot`, the 140 × 140 master SVG, 100 × 100 body, 22-unit radius, expression interpolation, personality, presence, cursor, sleep, audio and `BitJump` mechanics are retained.

## Architecture

- `spatial/geometry.ts`: pure collision envelopes, clipping, occupancy grid, empty rectangles, normalized scoring, section policies, approved sizes and continuous trajectory validation.
- `spatial/scanner.ts`: visible DOM geometry, text-line ranges, hard/soft/restricted classification, visual viewport and CSS safe-area limits.
- `useBitMovement.ts`: existing section and anchor stability integration, observers, throttled invalidation, destination selection, dwell/hysteresis, attachment during scrolling, interruption, locomotion handoff and contextual reactions.
- `spatial/BitSpatialDebugOverlay.tsx`: development-only live geometry display and controls. Open `/__bit`, then “Open live spatial navigation debug”, or visit `/?bit-spatial` on the development server.

All coordinates are CSS pixels relative to the viewport. The overlay has zero inset; it does not translate through a second header-relative coordinate system. BIT is never remounted for a destination change. Its button receives pointer input only while resting.

## Classification

Dense cards, carousel movement envelopes, images/media, navigation, scroll rail, actions, inputs, tooltips, menus and dialogs protect full rectangles. Dense bounds also include their text-range union because tight line-height can paint glyphs outside the layout box. Visible text, including Contact/footer siblings outside main, uses individual text-node `Range.getClientRects()` lines, inflated by four pixels. Transparent wrappers remain usable but their text stays protected. This also protects wrapped text and inline labels outside paragraphs.

Declarative rules:

```html
<div data-bit-obstacle="hard">Protected component</div>
<canvas data-bit-obstacle="soft" aria-hidden="true"></canvas>
<div data-bit-restricted>Reserved region</div>
<div data-bit-ignore="true">Excluded subtree</div>
```

`BitAnchor` adds `data-bit-zone` based on the central policy. Existing anchor IDs remain stable. The reactive background explicitly declares itself soft. BIT and its debug view are excluded from scanning. An active dialog/menu suspends placement. New components should mark custom dense surfaces or reserved areas explicitly, particularly nonsemantic interactive surfaces.

## Destinations and policies

| Region | Policy |
| --- | --- |
| Selected Work | Locked: exact existing anchor center/inset and 80px SVG, 64px below 601px. Never explore elsewhere in this section. Hide if that placement cannot fit safely. |
| Capabilities | Preferred beside heading; dynamic fallback |
| GitHub | Preferred upper-right; dynamic fallback |
| Crowdsource, AlphaExplora, Full-Stack, Education | Dynamic within each actual article |
| Contact | Preferred lower-right; dynamic fallback |
| Introduction | Locked approved FIG. 01 shoulder perch; only this portrait image permits deliberate overlap |
| About, 404 | Preferred; safe dynamic alternatives |
| Other routes | Heading/main-content region; safe dynamic fallback |

Every region is clipped to the visible viewport. A 20px desktop or 12px compact edge reservation, header exclusion, visual viewport offset, and CSS safe-area insets constrain all landings.

Sizes are SVG dimensions, preserving the existing renderer's sizing convention. The body occupies 100/140 of that dimension. Dynamic desktop sizes are 80/68/56px; tablet 60/48px; mobile 56/48px. The 48px minimum keeps the body above 34px. The introduction keeps its exact existing 80/64px size; 404 tries its existing 210/180px size first. A currently valid smaller size is retained to prevent oscillation. Size interpolation runs only where the larger endpoint envelope fits; otherwise resizing accompanies safe relocation. Locked sizing is fixed.

The grid uses 20px cells, conservatively occupied whenever protected rectangles intersect. A histogram stack enumerates empty rectangles in O(rows × columns), retaining up to 96 large regions and generating multiple inset/center candidate points with 12px deduplication. Every point is then validated against exact obstacle rectangles, independent of scoring.

Scores lie in [0,1]: clearance .30, section relevance .25, proximity .15, available area .15, composition .10, novelty .05. Section relevance is 1 for candidates already constrained to the active section. Preferred anchors have an explicit first-choice policy. Scoring cannot make an unsafe point eligible.

## Collision and movement

The entire SVG box is protected, with an additional 4px on each side/below and 12px above for wake lift, status dot, idle drift, spring deformation, rotation and hover. The internal SVG inset supplies further body clearance. Landing candidates must contain this complete envelope.

The existing jump engine receives validated cubic Bézier curves, preserving observation, anticipation, flight, landing, settling, facial interpolation and dot follow-through. Direct trajectories are tried at several positive heights, a straight corridor and a downward bend. Recursive de Casteljau subdivision tests conservative curve control hulls against the full animated envelope, stopping after depth 12 with rejection when clearance remains uncertain. This continuously validates the path; it does not assume a fixed set of sampled positions proves safety.

On interruption the current presentation position and velocity feed the new curve. Old RAF callbacks are canceled. Revalidated geometry may accept continued motion or reset to a neutral safe landing. Section changes keep the visible character moving continuously. When a content-clear arc cannot connect the two viewport positions, a bounded decorative overflight arc is used. This restores the original behavior: BIT may pass in front of content during flight, with pointer input disabled, while landings remain collision-aware. Debug labels distinguish these overflight paths from fully content-clear trajectories. Automatic movement does not fade or hide on scroll. No A* or multi-stop detour planner is introduced; dense content and major section skips can therefore use decorative overflight instead of a content-clear jump.

For destination stability, the existing 150ms anchor stability and 300ms selection cooldown are retained. Exploration checks occur every 30 seconds, with at least 10 seconds dwell and 15% score improvement. Current safe placement wins ordinary refreshes. Locked anchors, sleep, reduced motion, active dragging, menus/dialogs and recent visitor input suppress exploration. An eight-position visit history limits repetition. Safety and section transitions override ordinary dwell.

Reduced motion disables decorative jumps/exploration and uses direct safe placement. Navigation does not move focus, announce changes, scroll the document, request permissions or play audio.

## Invalidation and performance

The scanner caches geometry between events. Scroll, resize, visual viewport changes, font loading, intersection/resize observers, section content changes, carousel events, dialog toggles and route changes invalidate it. Selection is limited to roughly one computation per 60ms during event bursts. No spatial scan occurs in the jump RAF loop.

Mutation observation is confined to main-content and Contact child/text changes and spatial/visibility attributes, navigation state, plus body-level child-list additions for overlays. Animated style/transform attributes are excluded. Observers/listeners/timers are removed on cleanup; document hiding cancels flight and suspends exploration.

The debug panel displays viewport/zone, red hard obstacles, gray soft surfaces, orange restricted regions, green spaces/candidates and scores, anchor policy, cobalt destination/envelope/accepted paths, red rejected paths, invalidation reason and computation duration. Controls toggle overlay/grid, choose a section/candidate, invalidate an in-flight layout and test allowed sizes. Browser resizing/orientation provides actual viewport testing. Debug data and controls are gated by Vite development mode.

## Verification and limits

See [report](../report.md) and [evidence](../previews/bit-spatial/) for final commands, measurements and demonstrations. Browser checks cover all nine requested dimensions, actual obstacle comparisons, preferred obstruction, restricted regions, dialogs, focus preservation, font scaling, resize, reversal and accepted trajectory frames. Geometry tests additionally exercise thin obstacles between frames and offscreen curves.

Canvas pixel contents, arbitrary CSS paint and closed shadow-root contents cannot be inferred by this DOM scanner. Dense custom surfaces must declare obstacles. Physical mobile devices and browser zoom UI require manual verification; CSS font scaling and viewport changes are automated. Dense mobile rows can use nearby whitespace in the same section. Offscreen locked anchors use a verified visible transition hold until the approved perch is visible again. Initial offscreen perches and explicit restricted regions/dialogs can remain hidden. Ordinary scrolling keeps an already-visible BIT continuous. This implementation makes no universal frame-rate claim or guarantee for undeclared future components.
