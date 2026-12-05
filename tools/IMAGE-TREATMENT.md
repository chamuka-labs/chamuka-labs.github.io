# Image treatment

One treatment for every picture on the Chamuka Labs site. Re-run `python3 tools/ink-treat.py --all` when a source image changes. Do not treat pictures by hand or with a different filter.

Originals are kept outside the repo (the script’s default `--src-dir`). They are not deployed. The same files once lived in `source/` and remain in git history (history was not rewritten).

## The treatment

The default tone is ink-on-paper. Luma is mapped onto a single axis from ink `#1B2333` to paper `#F2EAD9`, so the pictures sit on the same paper as the notebook, with no leftover hue from the source. A `--tone` flag selects the ramp:

| `--tone` | Dark | Light |
|---|---|---|
| `ink-paper` (default) | `#1B2333` | `#F2EAD9` |
| `neutral` | `#1A1A1A` | `#EDEDED` |

The sketch is the same on every page image, baked into the file by `tools/ink-treat.py`, and does not change with the tone:

- A slight contrast lift, then a soft 10-level posterise mixed back with the continuous tone so type stays sharp.
- A fine 15° halftone in the midtones only (period 3.8px, modest strength).
- A light sobel pen-line on stronger edges. Not a comic outline.
- The same paper-grain tile (seed 42, amplitude 0.026) on every image, including the share card.

All other parameters are constants at the top of the script. Changing them means re-running `--all`.

## Size and frame

Page images (DrawIt, Play, Waypoint) are regenerated to a fixed 1600×1000 frame, which is 16:10. The script crops or letterboxes to that ratio and size, never distorts. Letterbox, if it were needed, uses the selected tone’s light point (paper `#F2EAD9` when the default is in use). Waypoint is cropped from the top so the workspace heading, compass and opportunity list stay in view; DrawIt and Play already matched 16:10 and are only scaled.

On the page they share one display width (`.print`, max-width 40rem), one aspect ratio (the 16:10 files, `width="1600" height="1000"`), and the same spacing above and below the figure, on desktop and mobile.

- Border: a thin 1px CSS `outline` in mixed ink, no box-shadow, no thick border, no baked frame.
- Rotation: alternating ±0.8°, stated in the markup. DrawIt and Waypoint use `.tilt` (−0.8°). Play uses `.tilt-r` (+0.8°). Origin is the centre. Figures have a little side padding so the rotated corners stay in the viewport.

## Captions

Say what the file is. Use “ink treatment of a screenshot from…”. Do not call a picture an unaltered capture.

## Source files and outputs

| Source (outside the repo; see the script’s `--src-dir`) | Output | Mode |
|---|---|---|
| `captures/drawit-in-use.png` | `assets/ink/captures/drawit-in-use-ink.png` | treat |
| `captures/play-home.png` | `assets/ink/captures/play-home.png` | treat |
| `captures/waypoint-preview.png` | `assets/ink/captures/waypoint-preview.png` | treat |
| `og/og-image.png` | `og-image.png` | share |

`share` mode follows the same tone ramp and grain as the page images, so the card sits on the selected paper. It does not crop, posterise or edge-detect, so type stays crisp. Ember `#E24E1B` and gold `#E6B422` pixels on the logo mark are left unshifted. `og:image:alt` stays the hero wording.

FormIt has no picture. Alongside has no pictures. Favicons, lockups and the logo mark are brand accents, not content images, and are not run through this treatment. The ember underline on the page is a CSS pen mark, not an image.

## Night

The files are prints. Night does not invert them, recolour them, or put a CSS filter on them. They stay ink-on-paper prints on the dark page, like clippings in a notebook after the lights go down. The 1px outline uses `--ink`, so it follows the theme (dark ink in Day, paper-coloured ink around the clipping in Night). No glow, no colour, no shadow.

## Check

```
python3 tools/ink-treat.py --check assets/ink/captures/*.png og-image.png
```

Every opaque pixel in a treated capture must lie on the selected tone ramp (distance under 1.5 after palettising). Share-card accent pixels are allowed off that line.
