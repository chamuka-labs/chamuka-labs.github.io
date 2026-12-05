#!/usr/bin/env python3
"""Bake a single ink-on-paper treatment into site images.

Every picture on the page uses this script, with the same parameters, so
new images match the ones already on the site.

Usage:
  python3 tools/ink-treat.py --all
  python3 tools/ink-treat.py source/captures/play-home.png -o assets/ink/captures/play-home.png
  python3 tools/ink-treat.py source/og/og-image.png -o og-image.png --mode share
  python3 tools/ink-treat.py --check assets/ink/captures/play-home.png

Requires Python 3 with Pillow and NumPy (the versions on the Design box
are enough; no other packages).

The treatment, Night handling, and frame rules are documented in
tools/IMAGE-TREATMENT.md.
"""

from __future__ import annotations

import argparse
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image

# Lab ink and paper (Day). All treated pixels lie on this line.
INK = np.array([0x1B, 0x23, 0x33], dtype=np.float64)
PAPER = np.array([0xF2, 0xEA, 0xD9], dtype=np.float64)

# Brand accents left untouched in share-card mode only (logo dot, gold).
EMBER = np.array([0xE2, 0x4E, 0x1B], dtype=np.float64)
GOLD = np.array([0xE6, 0xB4, 0x22], dtype=np.float64)

# Locked parameters. Changing these changes every image; bump and re-run --all.
CONTRAST = 1.10
POSTER_LEVELS = 10
POSTER_MIX = 0.48
HALFTONE_PERIOD = 3.8
HALFTONE_ANGLE_DEG = 15.0
HALFTONE_STRENGTH = 0.18
EDGE_STRENGTH = 0.20
GRAIN_AMPLITUDE = 0.026
GRAIN_SEED = 42
GRAIN_TILE = 512
PALETTE_STEPS = 160

REPO = Path(__file__).resolve().parent.parent

JOBS = (
    # mode, source, dest
    ("treat", REPO / "source/captures/drawit-in-use.png", REPO / "assets/ink/captures/drawit-in-use-ink.png"),
    ("treat", REPO / "source/captures/play-home.png", REPO / "assets/ink/captures/play-home.png"),
    ("treat", REPO / "source/captures/waypoint-preview.png", REPO / "assets/ink/captures/waypoint-preview.png"),
    ("share", REPO / "source/og/og-image.png", REPO / "og-image.png"),
)


def luma(rgb: np.ndarray) -> np.ndarray:
    return 0.2126 * rgb[..., 0] + 0.7152 * rgb[..., 1] + 0.0722 * rgb[..., 2]


def grain_tile(size: int = GRAIN_TILE, seed: int = GRAIN_SEED) -> np.ndarray:
    rng = np.random.default_rng(seed)
    n = np.zeros((size, size), dtype=np.float64)
    for octv, amp in ((1, 0.50), (2, 0.28), (4, 0.15), (8, 0.07)):
        side = max(2, size // octv)
        small = rng.standard_normal((side, side))
        tiled = np.kron(small, np.ones((octv, octv)))[:size, :size]
        n += amp * tiled
    n -= n.mean()
    n /= np.abs(n).max() + 1e-9
    return n


GRAIN = grain_tile()


def tile_grain(h: int, w: int) -> np.ndarray:
    gh, gw = GRAIN.shape
    return np.tile(GRAIN, (math.ceil(h / gh), math.ceil(w / gw)))[:h, :w]


def posterize(t: np.ndarray, levels: int) -> np.ndarray:
    return np.round(t * (levels - 1)) / (levels - 1)


def sobel(t: np.ndarray) -> np.ndarray:
    p = np.pad(t, 1, mode="edge")
    gx = (
        -p[:-2, :-2] + p[:-2, 2:]
        - 2 * p[1:-1, :-2] + 2 * p[1:-1, 2:]
        - p[2:, :-2] + p[2:, 2:]
    )
    gy = (
        -p[:-2, :-2] - 2 * p[:-2, 1:-1] - p[:-2, 2:]
        + p[2:, :-2] + 2 * p[2:, 1:-1] + p[2:, 2:]
    )
    mag = np.sqrt(gx * gx + gy * gy)
    mag /= mag.max() + 1e-9
    return mag


def ordered_halftone(t: np.ndarray, period: float, angle_deg: float) -> np.ndarray:
    h, w = t.shape
    ang = math.radians(angle_deg)
    ys, xs = np.indices((h, w), dtype=np.float64)
    u = xs * math.cos(ang) + ys * math.sin(ang)
    v = -xs * math.sin(ang) + ys * math.cos(ang)
    fu = np.mod(u, period) - period / 2
    fv = np.mod(v, period) - period / 2
    dist = np.sqrt(fu * fu + fv * fv)
    r = (period * 0.5) * np.sqrt(np.clip(1.0 - t, 0, 1))
    return np.clip((dist - r) / 0.65 + 0.5, 0, 1)


def accent_mask(rgb: np.ndarray) -> np.ndarray:
    """Pixels already in ember or gold, for share-card preservation."""
    d_ember = np.linalg.norm(rgb - EMBER, axis=-1)
    d_gold = np.linalg.norm(rgb - GOLD, axis=-1)
    # Tight to the two accent swatches so nearby warm type is not kept.
    return (d_ember < 48.0) | (d_gold < 48.0)


def apply_luma_treatment(t: np.ndarray, mode: str) -> np.ndarray:
    t = np.clip((t - 0.5) * CONTRAST + 0.5, 0, 1)
    if mode == "treat":
        t = t * (1 - POSTER_MIX) + posterize(t, POSTER_LEVELS) * POSTER_MIX
        ht = ordered_halftone(t, HALFTONE_PERIOD, HALFTONE_ANGLE_DEG)
        mid = np.clip(1.0 - np.abs(t - 0.55) / 0.45, 0, 1) ** 1.2
        t = t * (1 - mid * HALFTONE_STRENGTH) + ht * (mid * HALFTONE_STRENGTH)
        e = sobel(t)
        e = np.clip((e - 0.08) / 0.45, 0, 1)
        t = t * (1 - e * EDGE_STRENGTH)
    # Grain is applied in both modes, same tile and strength.
    t = np.clip(t + tile_grain(*t.shape) * GRAIN_AMPLITUDE, 0, 1)
    return t


def map_duotone(t: np.ndarray) -> np.ndarray:
    return INK * (1 - t[..., None]) + PAPER * t[..., None]


def to_palette_png(rgb: np.ndarray, accents: np.ndarray | None) -> Image.Image:
    """Quantise onto the ink–paper ramp (plus ember/gold if present)."""
    steps = PALETTE_STEPS
    palette = []
    for i in range(steps):
        c = INK * (1 - i / (steps - 1)) + PAPER * (i / (steps - 1))
        palette.extend(int(round(x)) for x in c)
    extra = []
    if accents is not None and accents.any():
        extra = [int(x) for x in EMBER] + [int(x) for x in GOLD]
    palette.extend(extra)
    while len(palette) < 768:
        palette.append(0)

    pal_img = Image.new("P", (1, 1))
    pal_img.putpalette(palette)

    rgb_u8 = np.clip(np.round(rgb), 0, 255).astype(np.uint8)
    img = Image.fromarray(rgb_u8, "RGB")
    # No dither: pixels are already on the ramp.
    q = img.quantize(palette=pal_img, dither=Image.Dither.NONE)
    return q


def treat_image(src: Path, dest: Path, mode: str) -> None:
    if mode not in ("treat", "share"):
        raise ValueError(f"unknown mode {mode!r}")
    im = Image.open(src).convert("RGB")
    rgb = np.array(im, dtype=np.float64)
    t = luma(rgb) / 255.0
    t = apply_luma_treatment(t, mode)
    out = map_duotone(t)
    accents = None
    if mode == "share":
        mask = accent_mask(rgb)
        if mask.any():
            out[mask] = rgb[mask]
            accents = mask
    dest.parent.mkdir(parents=True, exist_ok=True)
    q = to_palette_png(out, accents)
    q.save(dest, optimize=True)
    print(f"wrote {dest.relative_to(REPO)} ({mode}, {im.size[0]}×{im.size[1]})")


def gamut_report(path: Path) -> int:
    """Return 0 if every opaque pixel is on the ink–paper line or is an accent."""
    im = Image.open(path).convert("RGBA")
    arr = np.array(im, dtype=np.float64)
    rgb, a = arr[..., :3], arr[..., 3]
    opaque = a > 16
    # Distance from the ink–paper segment.
    v = PAPER - INK
    denom = float(np.dot(v, v))
    rel = rgb - INK
    t = np.clip((rel @ v) / denom, 0, 1)
    proj = INK + t[..., None] * v
    dist = np.linalg.norm(rgb - proj, axis=-1)
    accent = accent_mask(rgb)
    off = opaque & (~accent) & (dist > 1.5)
    n_off = int(off.sum())
    n = int(opaque.sum())
    max_d = float(dist[opaque].max()) if n else 0.0
    # HSV saturation is not expected to be ~0: paper is warm, ink is cool.
    print(f"{path}: {n} opaque, max duotone distance {max_d:.3f}, off-gamut {n_off}")
    return 1 if n_off else 0


def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("src", nargs="?", type=Path, help="source image")
    p.add_argument("-o", "--output", type=Path, help="destination PNG")
    p.add_argument("--mode", choices=("treat", "share"), default="treat")
    p.add_argument("--all", action="store_true", help="run the locked job list")
    p.add_argument("--check", nargs="+", type=Path, help="report duotone-gamut errors")
    args = p.parse_args(argv)

    if args.check:
        status = 0
        for path in args.check:
            status |= gamut_report(path)
        return status

    if args.all:
        for mode, src, dest in JOBS:
            if not src.is_file():
                print(f"missing source: {src}", file=sys.stderr)
                return 2
            treat_image(src, dest, mode)
        return 0

    if not args.src or not args.output:
        p.error("provide SRC and -o DEST, or --all, or --check")
    treat_image(args.src, args.output, args.mode)
    return 0


if __name__ == "__main__":
    sys.exit(main())
