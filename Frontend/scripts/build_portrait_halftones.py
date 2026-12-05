#!/usr/bin/env python3
"""Build transparent, fine-dot SVG portraits from original photos and subject masks.

Requires Pillow, NumPy and OpenCV for the local artwork build only. The original
photos are never changed. Generate masks with portrait_masks.swift first.
"""
from pathlib import Path
import math
import cv2
import numpy as np
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]
SOURCES = {
    'default': ROOT / 'public/images/evert-matias-default.png',
    'hover': ROOT / 'public/images/evert-matias-hover.png',
    **{name: ROOT / f'artwork/portraits/{name}.png' for name in (
        'left', 'right', 'up', 'down', 'up-left', 'up-right', 'down-left', 'down-right'
    )},
}
OUTPUT = ROOT / 'public/images/portraits'
GRID = 256
STEP = 3
SIZE = GRID * STEP
PAPER = '#f2f1eb'
INK = '#171717'


def subject_contour(mask: Image.Image) -> str:
    binary = (np.array(mask) > 127).astype('uint8') * 255
    contours, _ = cv2.findContours(binary, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    paths = []
    for contour in contours:
        if cv2.contourArea(contour) < 3:
            continue
        points = cv2.approxPolyDP(contour, 0.45, True).reshape(-1, 2)
        paths.append('M' + 'L'.join(f'{x} {y}' for x, y in points) + 'Z')
    if not paths:
        raise ValueError('Foreground mask contains no subject')
    return ''.join(paths)


def render(name: str, source: Path) -> str:
    mask_path = ROOT / f'artwork/portraits/masks/{name}.pgm'
    if not mask_path.exists():
        raise FileNotFoundError(f'Generate the subject mask first: {mask_path}')
    with Image.open(source) as image, Image.open(mask_path) as original_mask:
        image = ImageOps.exif_transpose(image).convert('L')
        side = min(image.size)
        left = (image.width - side) // 2
        crop = (left, image.height - side, left + side, image.height)
        square = image.crop(crop)
        mask = original_mask.convert('L').crop(crop)
        samples = square.resize((GRID, GRID), Image.Resampling.BOX)
        coverage = mask.resize((GRID, GRID), Image.Resampling.BOX)
        contour = subject_contour(mask.resize((SIZE, SIZE), Image.Resampling.LANCZOS))
    paths = []
    for row in range(GRID):
        for column in range(GRID):
            alpha = coverage.getpixel((column, row)) / 255
            if alpha < 0.05:
                continue
            luminance = samples.getpixel((column, row))
            lightness = max(0.0, min(1.0, (luminance - 18) / 219))
            darkness = (1 - lightness) ** 1.12
            radius = STEP * math.sqrt(darkness * alpha / math.pi)
            if radius < 0.08:
                continue
            x, y = column * STEP + STEP / 2, row * STEP + STEP / 2
            r, diameter = f'{radius:.2f}', f'{radius * 2:.2f}'
            paths.append(f'M{x-radius:.2f} {y:g}a{r} {r} 0 1 0 {diameter} 0a{r} {r} 0 1 0 -{diameter} 0')
    # Paper is confined to the person (including the white shirt), never a rectangle.
    # This keeps natural photo shading in both themes while the wall stays transparent.
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{SIZE}" height="{SIZE}" viewBox="0 0 {SIZE} {SIZE}" data-halftone-grid="{GRID}">'
            '<title>Evert Matthew Matias — halftone portrait</title>'
            f'<defs><path id="subject" d="{contour}"/><clipPath id="cutout"><use href="#subject"/></clipPath></defs>'
            f'<use href="#subject" fill="{PAPER}"/>'
            f'<path fill="{INK}" clip-path="url(#cutout)" d="{"".join(paths)}"/></svg>\n')


def main():
    OUTPUT.mkdir(parents=True, exist_ok=True)
    for name, source in SOURCES.items():
        target = OUTPUT / f'{name}.svg'
        target.write_text(render(name, source))
        print(f'{name}: {target.stat().st_size:,} bytes')


if __name__ == '__main__':
    main()
