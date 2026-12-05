# Chamuka Labs

Static GitHub Pages site for [Chamuka Labs](https://chamuka-labs.github.io/), a small group of researchers looking for new ways to work with AI.

The public site is [https://chamuka-labs.github.io/](https://chamuka-labs.github.io/). There is no build step. `index.html` is the page.

## Design

The page is an ink notebook: blue-black ink on paper, with ember used only as a pen mark. It starts in Day (paper). A Night/Day toggle in the header switches themes and stores the choice in `localStorage['db-theme']`. A tiny inline head script applies it before first paint. With JS off, the toggle stays hidden and the page stays in Day.

- `site.css` holds all page styles.
- `assets/fonts/` holds the self-hosted type: Fraunces (headings), Newsreader (text) and Caveat (notes and nav). Each family is a Latin and Latin Extended variable woff2 from Fontsource, with its SIL Open Font License text beside it (`OFL.txt`).
- `assets/ink/sketches/` holds the hand-drawn pen marks (underline, rules and arrows), generated with perfect-freehand. The page draws them as CSS masks, so they take the ink and ember colours of the current theme.
- `assets/ink/captures/` holds the three pictures. Each is an ink-on-paper treatment of a screenshot (luma mapped from ink `#1B2333` to paper `#F2EAD9`), baked by `tools/ink-treat.py` to a shared 1600×1000 (16:10) frame from originals kept outside the repo. The page captions say so. A `--tone` flag can select `ink-paper` (the default) or `neutral`. See `tools/IMAGE-TREATMENT.md`.
- `vendor/daybreak-v2.css` is the Daybreak v2 token file, copied from `brand/daybreak-v2/tokens.css` in [chamuka-design](https://github.com/chamuka-labs/chamuka-design). Its web-font rules are not used here.
- The lockup and mark come from `brand/svg`: `assets/v2/` (dark) and `assets/v2/light/` (light).
- `og-image.png` is the 1200 by 630 social image, set in Fraunces, Newsreader and Caveat on paper. It is regenerated with `tools/ink-treat.py --mode share`, which applies the same tone ramp and grain as the page images so the card sits on the paper; type stays crisp and the ember mark is left as a brand accent. The untreated typographic original is kept with the other originals, outside the repo.

## Image treatment

Every picture on the page uses one treatment, documented in `tools/IMAGE-TREATMENT.md` and applied by `tools/ink-treat.py`.

```
python3 tools/ink-treat.py --all
```

Originals live outside this repo (the script’s default `--src-dir`), so they are not deployed. (They remain in git history from an earlier commit; history was not rewritten.) Night keeps the ink-on-paper prints on the dark page; there is no CSS filter on the images.

## Agent and search files


- `llms.txt` and `llms-full.txt`: a plain-text catalogue of the lab and its public repositories
- `robots.txt` and `sitemap.xml`
- Open Graph and JSON-LD metadata on `index.html`

## License

Code and page copy are licensed under Apache-2.0. See [LICENSE](LICENSE). The Daybreak names and marks are trademarks of Chamuka Labs; see [TRADEMARKS.md](https://github.com/chamuka-labs/chamuka-design/blob/main/TRADEMARKS.md) in the design system. Font files keep their SIL Open Font License, in `assets/fonts/`.
