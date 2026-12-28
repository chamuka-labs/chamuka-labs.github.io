# Chamuka Labs

Static GitHub Pages site for [Chamuka Labs](https://chamuka-labs.github.io/), a small group of researchers looking for new ways to work with AI.

There is no build step and no dependency. `index.html` is the page, `site.css` the finished layout, `site.js` the scroll build.

## The idea

The Chamuka mark has ten bars: four green at the base, six blue above. The page has ten projects: four experiments, six tools. Scrolling builds the mark, one bar per project.

| Part | What happens |
|---|---|
| Opening | The full logo mark, whole. It is never taken apart. An empty outline appears in the corner as the page starts to move |
| DrawIt, Play, FormIt, Waypoint | The project's bar leaves the corner, becomes the rule above its name, then sets in the base |
| Tools | Pinned. Six blue bars drop in, one per tool, and finish the mark. This is the peak |
| Close | The finished mark joins the wordmark. One email address |

Each experiment also has its own picture behaviour, taken from what it does: the DrawIt editor opens out from the box selected in it, Play appears between two parting circles, FormIt's three steps light in order, and the Waypoint workspace moves through a window while the text holds.

**Adding or removing a project breaks the one-to-one match.** Decide which ten the mark stands for, or change the idea.

## Rules

- The still page comes first. Without script, or with reduced motion, `site.css` shows the finished page and `site.js` stops. The class `live` on `<html>` turns the build on.
- Every link stays in the page order for keyboards and screen readers. Tabbing to a tool scrolls to it. The corner mark is decoration.
- Animate `transform`, `opacity` and `clip-path` only.
- Dark is the default theme. The switch stores `chamuka-theme` in `localStorage`.

## Files

- `vendor/chamuka-tokens.css`: copy of `brand/tokens.css` in [chamuka-design](https://github.com/chamuka-labs/chamuka-design). Do not edit it here.
- `assets/brand/`: logos from `brand/svg` in the same repository.
- `assets/fonts/`: Clear Sans, Apache-2.0.
- `assets/work/`: untreated screenshots, in two widths.
- `llms.txt`, `llms-full.txt`, `robots.txt`, `sitemap.xml`, and JSON-LD in `index.html`. Update them with the page copy.

To run it: `python3 -m http.server` and open `http://localhost:8000`.

## License

Code and page copy are licensed under Apache-2.0. See [LICENSE](LICENSE). The Chamuka names and marks are trademarks of Chamuka Labs; see [TRADEMARKS.md](https://github.com/chamuka-labs/chamuka-design/blob/main/TRADEMARKS.md) in the design system.
