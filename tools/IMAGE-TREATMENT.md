# Image treatment

One treatment for every picture on the Chamuka Labs site. Re-run `python3 tools/ink-treat.py --all` when a source image changes. Do not treat pictures by hand or with a different filter.

## The treatment

Ink-on-paper duotone, not a true neutral grayscale. Luma is mapped onto a single axis from ink `#1B2333` to paper `#F2EAD9`. That is still grayscale — no leftover hue from the source, no extra tint — and it reads as ink on the same paper as the notebook. A true cool grey would sit on the page as a foreign card.

The sketch is the same on every image, baked into the file by `tools/ink-treat.py`:

- A slight contrast lift, then a soft 10-level posterise mixed back with the continuous tone so type stays sharp.
- A fine 15° halftone in the midtones only (period 3.8px, modest strength).
- A light sobel pen-line on stronger edges. Not a comic outline.
- The same paper-grain tile (seed 42, amplitude 0.026) on every image, including the share card.

All parameters are constants at the top of the script. Changing them means re-running `--all`.

## Frame

- Border: a thin 1px CSS `outline` in mixed ink, no box-shadow, no thick border, no baked frame.
- Rotation: alternating ±0.8°, stated in the markup. DrawIt and Waypoint use `.tilt` (−0.8°). Play uses `.tilt-r` (+0.8°). Origin is the centre. Figures have a little side padding so the rotated corners stay in the viewport.

## Captions

Say what the file is. Use “ink treatment of a screenshot from…”. Do not call a picture an unaltered capture.

## Source files and outputs

| Source (not linked from the page) | Output | Mode |
|---|---|---|
| `source/captures/drawit-in-use.png` | `assets/ink/captures/drawit-in-use-ink.png` | treat |
| `source/captures/play-home.png` | `assets/ink/captures/play-home.png` | treat |
| `source/captures/waypoint-preview.png` | `assets/ink/captures/waypoint-preview.png` | treat |
| `source/og/og-image.png` | `og-image.png` | share |

`share` mode applies the same grain, skips posterise, halftone and edges so type stays crisp, and leaves ember `#E24E1B` and gold `#E6B422` pixels alone (the logo mark). `og:image:alt` stays the hero wording.

FormIt has no picture. Alongside has no pictures. Favicons, lockups and the logo mark are brand accents, not content images, and are not run through this treatment. The ember underline on the page is a CSS pen mark, not an image.

## Night

The files are prints. Night does not invert them, recolour them, or put a CSS filter on them. They stay ink-on-paper on the dark page, like clippings in a notebook after the lights go down. The 1px outline uses `--ink`, so it follows the theme (dark ink in Day, paper-coloured ink around the clipping in Night). No glow, no colour, no shadow.

## Check

```
python3 tools/ink-treat.py --check assets/ink/captures/*.png og-image.png
```

Every opaque pixel in a treated capture must lie on the ink–paper line (distance under 1.5 after palettising). Share-card accent pixels are allowed off that line.
