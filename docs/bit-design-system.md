# BIT — Original / V1.0

Official FN.SH mascot: **bit. — The Digital Companion**. Small in form. Curious by design. BIT is a male digital entity: curious, calm, intelligent, playful, and observant. His floating dot represents his own process, independently of the portfolio owner's Discord availability.

## Master construction

The transparent SVG canvas is 140 × 140. The 100 × 100 body starts at (20, 20), has radius 22, and rotates about (70, 70). The resting left eye is a 9 × 24 capsule at (42, 58), radius 4.5. The right eye is the round-capped, 7-unit stroke from (76, 70) to (96, 70). The floating dot is centered at (120, 20), radius 7.

The animated left eye uses a vertical cubic from (46.5, 62.5) to (46.5, 77.5), with a 9-unit round stroke. Its painted silhouette exactly matches the static capsule. Every face has two cubic strokes and two auxiliary strokes; topology stays constant while coordinates, widths, and auxiliary opacity interpolate.

| Element | Light | Dark |
| --- | --- | --- |
| Body | #171717 | #F2F1EB |
| Face | #F2F1EB | #101010 |
| Dot | #2345E8 | #7893FF |
| Error accent | #DC2626 | #F87171 |

Color transitions take 300 ms; reduced motion uses 120 ms. The monochrome SVG uses transparent facial cutouts. Static assets live in `Frontend/public/bit/`: `original-light.svg`, `original-dark.svg`, `monochrome.svg`, and `expression-reference.svg`. Rebuild the expression sheet with `node Frontend/scripts/bit-reference.mjs`.

## Expression and activity system

The pose library includes idle, curious, happy, excited, wink, thinking, coding, listening, surprised, confused, sleepy, sleeping, error, focused, proud, and waking. Idle retains Original's asymmetry. Coding grows a terminal chevron and underscore; error grows cross strokes. Neither swaps the SVG or mounts a new face.

Persistent activities are idle, coding, listening, focused, sleepy, and sleeping. Temporary reactions carry an expiry and priority; expiry restores the current activity, including activity updates that happened during a reaction. Error has priority 100, waking 95, excitement 90, happy/proud 85, surprise 80, wink 75, curiosity/confusion 70, and thinking 65. Lower-priority incidental reactions cannot replace an ongoing higher-priority reaction. Repeated incidental reactions have a 250 ms cooldown.

Deliberate button activation is a direct visitor instruction. Presses cycle happy → wink → surprised → proud → excited → thinking, including keyboard and touch activation. Each press redirects the current pose. Waking takes precedence on the first interaction after sleep. No persistent emotional claims are inferred from presence.

## Motion rig

Numeric facial and body channels share retained spring positions and velocities. The default spring is stiffness 190, damping 26, unit mass; gaze uses 220/28. Dot channels and its positional follow-through use 100/17. The integrator clamps elapsed time to 64 ms and subdivides to at most 1/240 second. Retargeting never resets facial positions or velocities. Auxiliary strokes grow from their own eye center, so interpolated geometry stays inside the body.

Independent layers handle viewport travel, body rotation and squash/stretch, face gaze/blinks, and the floating dot. Normal rotations stay restrained; confused reaches 11°. Reaction lift remains within nine vector units. Happy/excited anticipate briefly, then lift; excitement adds a bounded double bounce. The dot floats about 1.5 units and lags body lift. Resting local drift is two CSS pixels and pauses during interaction. It animates the SVG only, keeping the native button hit area stable.

Mouse awareness is radial within 320 px, with a soft outer edge and a close radius of 80 px. Gaze is bounded to five horizontal and four vertical vector units. Touch never creates persistent hover. Blinks occur at random 3–7 second intervals, with a rare double blink. Glances use 20–45 seconds and posture adjustments 15–30 seconds. After 45/90 seconds of meaningful visitor inactivity BIT becomes sleepy/asleep. Activity time and autonomous motion pause when hidden or out of view.

## Website movement and starting point

On a fresh homepage visit, BIT starts asleep on the portrait’s right-side shoulder, matching the marked reference. A percentage-based marker inside the portrait media keeps the perch tied to the responsive image. Closed eyes and rising, fading gray `Zzz...` replace the blue status dot while asleep. Pointer movement does not wake this initial sleep. Clicking, tapping, Enter, or Space triggers a surprised expression and a small jump, then excitement before normal activity resumes. A soft shadow grounds him on the shoulder and shrinks/fades during the jump. Five activations within 1.6 seconds trigger cross-shaped error eyes for 1.2 seconds, with a damped 360 ms shake. Further presses during that reaction preserve its recovery deadline. Spaced presses retain the expression cycle. The shadow disappears when he leaves the portrait. Reduced motion retains the expression sequence with static sleep text and no jumping.

The one persistent primary instance travels between eight contextual homepage landing spots: Selected Work, Technical capabilities, GitHub activity, four Experience rows, and Contact. Supplemental portrait, About, and 404 anchors maintain continuity elsewhere. Anchors are invisible absolute markers and reserve no document height. The approved Selected Work placement remains unchanged.

BIT stays fully inside the viewport below navigation, including during fast scrolling, reverse scrolling, and resizing. When a destination is outside the visible area, he holds visibly until an eligible landing becomes available. Normal movement never fades, hides, or enters from above the screen. Selection uses a 45% reading line, 28 px hysteresis, 150 ms stability, and 300 ms cooldown. Only the latest destination survives rapid changes.

A jump passes through awareness, anticipation, curved flight, landing compression, and settling. Interrupted flights retain current position and velocity. Same-anchor scroll retargeting preserves the remaining flight deadline. Independent body and dot springs compose movement with the existing facial rig. Navigation controls retain their hit areas; the mascot does not intercept input while traveling. Presses still cycle expressions, while landing reactions respect visitor priority.

Landing endpoints are checked against actual text line rectangles and controls. Flight planning prefers clear direct arcs, then temporary side corridors; if neither is clear, it chooses the least-intersecting arc. This means dense content may briefly lie behind a flight, while BIT remains pointer-transparent. Reduced motion directly relocates him to valid visible landings and disables continuous motion. There is no mascot identity strip or controls row. The fixed companion reserves no document height, so Contact follows the page content directly. Beyond the code uses 28–56 px responsive section padding.

See [Contextual jumping](bit-contextual-jumping.md) for the registry, motion parameters, evidence, and verification.

## Existing integration reuse

BIT subscribes to the existing singleton Lanyard client. Verified recent editor activity selects coding; otherwise valid current Spotify playback selects listening. Stale, offline, future, expired, or unavailable data becomes local idle. Coding wins when coding and playback coexist. Visitor inactivity is independent of owner availability.

Listening sway uses the same `requestAnimationFrame` timestamp and 2.1 radians/second procedural ambient phase as the existing rail. It is not beat detection. Successfully played website sounds reach BIT through the existing rail wake subscription, causing a small dot pulse. The existing audio engine, mute, cooldown, samples, and activation rules remain unchanged. No additional sounds, WebSockets, serverless functions, capture permissions, or animation dependencies are added. The dotted background remains unchanged.

## Laboratory and accessibility

Development-only route: `/__bit`. Production excludes its route and lazy chunk. Controls cover every pose, persistent activity, temporary reaction, gaze direction, speed, stiffness, damping, appearance, reduced motion, sleep/wake, interruption, and dot state. Production does not include laboratory controls.

The interactive mascot is a native button with a name and visible keyboard focus. His SVG is hidden from assistive technology. Expression changes do not use live announcements. Loading artwork is a separately identified static illustration; it does not delay readiness. The 404 preserves recovery navigation and uses the same primary instance with a confused expression. Component SVGs have no IDs, preventing cross-instance reference collisions.

Desktop primary SVG boxes measure 80 px; mobile contextual slots use 48 px, with the retained Selected Work slot at 64 px. Loading artwork measures 112 px and 404 artwork 210 px desktop / 180 px mobile. Painted body widths are 100/140 of the SVG box. No logo, favicon, SEO identity, portrait asset, or existing gesture implementation is replaced.

## Validation scope

Pure tests cover master geometry, every expression, all 256 ordered facial transitions, spring interruption/stability, state priorities, expiry, activity restoration, sleep/wake, gaze bounds, stale presence, cubic geometry, contextual selection, jump phases, retargeting continuity, and anchor stability. Browser tests cover the lab, theme, reduced motion, keyboard, taps, press cycles, blinks, pointer gaze, visibility, cleanup, one shared presence connection, project reactions, scroll following, route persistence, and the FIG. 01 start. See `report.md` for actual run results and environment limitations.
