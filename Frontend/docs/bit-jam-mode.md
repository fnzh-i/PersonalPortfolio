# BIT — Jam Mode

BIT extends the existing BitController, SVG topology, face springs, locomotion input and mascot animation frame. The production companion reads the existing singleton Lanyard client; no new socket, AudioContext, permission request or audio playback is added.

## Music and rhythm

`musicSession` accepts fresh live/polling normalized Spotify presence. Other applications require Discord listening type 2, an exact configurable provider allowlist match (Spotify, Apple Music, YouTube Music), and both track/artist fields. Expired/future/invalid playback intervals, offline status, stale snapshots, snapshots older than five minutes and disconnected clients are rejected. Normalization already requires `listening_to_spotify`. Discord presence remains an indication from the owner, not proof of audible playback.

Both BIT and Rhythm Rail sample `musicClock`, which owns no scheduler. Production uses a stable **108 BPM procedural rhythm**. Lanyard provides no BPM, waveform or verified beats. Lab BPM is simulated approximate tempo; track timestamps are not claimed to locate the first beat. Track changes and duplicate updates do not reset the clock, springs, expression or position. Tempo targets ease over 800ms.

## Character and indicators

Persistent `jamming` outranks inactivity without changing the inactivity timestamp. Visitor/context reactions retain the underlying activity. Explicit sleep controls suspend Jam Mode until wake or a press. Ending music resolves the existing idle/sleep timers. The eight patterns advance every eight beats, with numerical spring blending for translations, tilt, scales and compatible cubic eye paths. Very fast simulated tempos use half-time movement. Global locomotion remains authoritative and dance strength eases down during jumps.

The original dot remains in the SVG. It fades/scales away on entry, notes start after the entry blend, and its opacity remains zero during Jam Mode including interactions and reduced motion. On exit existing notes complete before ordinary dot restoration. Sleep retains the existing gray Zzz. Five fixed SVG note slots float from above the face, use current theme tokens, and mirror at the viewport's right edge. Particle emission occurs every two procedural beats, with bounded lifetimes and no DOM allocation per frame.

Visibility suspension clears particles and resumes the current shared phase without replaying emissions. Reduced motion and the existing animations preference disable dance transforms and particles, retain a static listening face, and suppress the dot.

## Development

`/__bit` remains development-only. Its simulation controls include start/stop, track changes, 60–180 BPM, missing BPM, eight patterns, intensity/amplitude, particle count/lifetime/speed, stale/disconnected state, theme and reduced motion. Existing sleep/wake and reactions remain available. The same simulation settings also feed the jump laboratory avatar, including interrupt/redirect controls and normal post-landing dance recovery. Simulated rhythm uses a private sampled clock and cannot modify production presence.

## Limits

There is no authorized source of verified beats or real BPM in this repository. Rich Presence support depends on those apps publishing recognizable listening activity. The feature cannot detect arbitrary tabs or system audio. Existing emitted notes remain relative to the mascot's SVG during global travel. Particle avoidance uses the existing mascot placement and a conservative small upward drift; it does not add a separate obstacle solver for each note. Automated screenshots and timing samples are machine-specific and do not establish 60/120fps support on all devices.
