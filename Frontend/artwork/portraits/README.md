# Cursor portrait artwork

The eight source PNGs are the supplied direction photos, renamed by the direction they look on screen. `right.png` is the replacement supplied during the background/detail revision. Source images are preserved without changes to their pixels. The existing default and thumbs-up PNGs remain in `public/images`.

The website serves generated vectors from `public/images/portraits`, rather than downloading the full-resolution direction PNGs. The source directory is outside Vite's public directory.

## Rendering

- A bottom-aligned square crop matches the existing portrait frame.
- Local foreground masks separate the person from the wall.
- SVG silhouettes contain the portrait's paper highlights, including the white shirt. The surrounding background is transparent.
- A 256 × 256 grid uses circles whose area follows local image darkness. Compared with the first 128 × 128 draft, the dot spacing and maximum diameter are halved.
- The 768 × 768 SVG stays crisp at different sizes. All direction assets, the neutral pose, and the thumbs-up use this same rendering process.

## Rebuild artwork

Artwork building needs macOS with Vision, Swift, and Python with Pillow, NumPy, and OpenCV. These are build tools only; the website has no new runtime dependencies.

From `Frontend`:

```sh
swiftc -module-cache-path /private/tmp/fnsh-swift-cache scripts/portrait_masks.swift -o /private/tmp/fnsh-portrait-masks
/private/tmp/fnsh-portrait-masks "$PWD"
python3 scripts/build_portrait_halftones.py
```

Masks are saved under `artwork/portraits/masks`. The foreground masking uses [Apple Vision's foreground instance masks](https://developer.apple.com/documentation/vision/vngenerateforegroundinstancemaskrequest). It runs locally and does not modify the original photographs.

## Cursor behavior

`src/app/services/portrait.ts` maps cursor offsets to eight directions, with a neutral area and a small angular buffer to prevent boundary flicker. `HeroPortrait.tsx` updates at most once per animation frame, swaps only decoded frames, and pauses while off-screen. Directional frames preload only on devices with a fine hover pointer and no reduced-motion preference.

Direct image hover keeps the thumbs-up behavior. Touch uses the neutral pose. Reduced motion disables automatic gaze changes, while the direct hover response remains available without animation. Listeners, observation, and queued animation frames are cleaned up when the component unmounts.
