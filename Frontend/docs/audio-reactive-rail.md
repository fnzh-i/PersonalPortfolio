# Permission-free reactive navigation rail

The existing FN.SH rail remains the navigation instrument. Animation only changes the paint transform of `.scroll-rail-line`. Original section tracking, targets, quarter/half markers, tooltips, keyboard behavior and responsive visibility are retained. There is no new header control or permission dialog.

## Three coordinated states

- **Idle:** original widths, no ongoing decorative frames, no analysis polling without a connected website audio source.
- **Interaction pulse:** successful eligible sound playback sends a short envelope from the hovered rail marker, or the active marker for interactions elsewhere. Each neighbor starts 8 ms later, up to eight markers away, with exponential distance falloff. Repeated playback restarts from the currently rendered values; the existing 65 ms playback cooldown remains authoritative. Muted or rejected sounds never emit pulses.
- **Spotify ambient:** fresh active Spotify metadata enables a deterministic combination of traveling sine waves, per-marker phase and slow amplitude swells. This is **procedural ambient motion based on playback status**, not music analysis, synchronization or beat detection. It does not create or activate an AudioContext. Interaction pulses overlay the ambient wave within a common expansion clamp.

## Website audio architecture

`SoundProvider` owns one `InterfaceAudio` and one `AudioRail`. The existing engine lazily creates its AudioContext only through its normal trusted activation path. The master gain keeps its existing speaker output and adds an analyser tap. Notifications occur after an eligible source starts; analysis does not delay playback.

The checked-in profile is `satisfaction-bubble-pop`, including authentic hover and press recordings. These are preserved. No older Muted Mechanical Tick is substituted, and no additional sound is generated.

The analyser uses FFT size 1024, smoothing 0.8 and a -90 to -20 dB range. Reused byte-frequency and float-time-domain arrays provide logarithmic frequency bands and RMS amplitude. Every rendered marker receives a range between 60 Hz and the smaller of 12 kHz and Nyquist. The actual marker count determines the band count, rather than a hardcoded section list.

Frequency energy blends 60% band peak with 40% mean energy. A clamped square-root RMS envelope boosts quieter signals above the 0.025 silence gate. Muting skips analyser reads when no independent website source is connected. Real website audio and the playback pulse are combined; short recordings remain visibly responsive even when a transient falls between analysis frames.

Future website-owned players can use `rail.getContext()` and `rail.connectSource(node)`, retaining ownership of normal playback and calling the returned detach function when playback ends. There are currently no other website media players. No external or Spotify audio is acquired.

## Existing Lanyard connection

The rail subscribes to `getLanyardClient()` using the same configured ID as LivePresence. The client's singleton and existing Strict Mode lifecycle are reused: no second socket, REST loop or new credentials. Spotify visibility/configuration settings are respected.

Ambient motion requires a non-stale live or REST-fallback snapshot, online presence, a started/unexpired track, and a snapshot no older than five minutes. Missing timestamps are bounded by the same freshness limit. Playback end is checked during rendering without extra network polling. Stale, disconnected, unavailable, hidden and offline states fade to rest. A long track with no presence update for five minutes conservatively stops ambient animation.

## Final configuration

| Setting | Value |
| --- | --- |
| Maximum website/pulse expansion | 24 px |
| Attack / release | 32 / 240 ms |
| Local pulse / neighbor delay / radius | 220 ms / 8 ms / 8 markers |
| Spotify maximum / intensity | 14 px / 0.65 |
| Spotify fade-in / fade-out constants | 400 / 600 ms |
| FFT / frequency smoothing | 1024 / 0.8 |
| Silence RMS threshold | 0.025 |
| Maximum rendered rate | 60 fps |

The stronger expansion follows the request for more noticeable movement. Quarter markers apply a 0.55 expansion weight, half markers 0.75, and major/current markers 1.0 to retain hierarchy. Existing heights, neutral colors and cobalt active indicators are preserved. Right-origin scaling keeps each line's original right edge fixed; hit areas and rail geometry stay unchanged.

## Rendering and accessibility

requestAnimationFrame runs only during audio response, pulse, ambient playback or settling. Idle animation stops. A connected silent website player is sampled every 160 ms to detect resumed audio; without a source, no timer runs. Per-frame values stay outside React state. Hidden tabs, narrow/coarse layouts and reduced motion stop decorative rendering. A visible, supported rail can resume fresh Spotify ambient motion without sound activation.

Reduced motion disables pulses and ambient movement while preserving all navigation. An accessible instruction explicitly identifies Spotify motion as a playback-status cue. No interaction depends on animation. There are no new controls, keyboard stops, dialogs or mobile layout changes.

## Privacy and limitations

No microphone, camera, screen, system audio, browser-tab audio, capture API, recording, transcription, raw-sample persistence, media upload, server-side audio route, new Spotify authorization or environment variable is introduced. All analysis is temporary and local. Existing public Lanyard metadata remains the only Spotify input.

Automated browser tests use deterministic **website-generated PCM test tones** through the actual shared Web Audio graph to verify low/high frequency responses. Separate synthetic Lanyard fixtures verify procedural ambient motion. Test recordings contain browser-interface pixels, not captured visitor audio. Physical devices, manual screen readers and non-Chromium browser engines remain outside this validation.

## Sound preference default

New visitors start with interface sounds enabled. A previously saved mute remains muted, including after reload. The existing sound button turns sounds off or on and persists the choice. Missing/invalid storage uses the enabled default; storage removal and cross-tab clearing also restore that default without playing a sound. Browser autoplay policy is preserved: the engine waits for trusted user activation before creating or resuming audio.
