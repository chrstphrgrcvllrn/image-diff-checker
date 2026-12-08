# Image Diff Checker

Visual QA tool: compares each library JPG against its matching PSD render, one pair per ad size and frame.
Views: side by side, slider, and difference (blend mode). Filter by match/mismatch; group by size or frame.

## How to run

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
```

Sample data ships in `public/` so it works on first launch. Regenerate it with `npm run sample`.

## Using your own images

```bash
npm run build-data -- path/to/lib path/to/psd
# options: --out public/data.json  --images public/images
```

Files are paired by name: both need `<W>x<H>` and an optional `f<N>` frame, e.g. `300x250_f1.jpg` ↔ `300x250_f1.png`.
The script copies the images into `public/images/{lib,psd}`, and writes `public/data.json` with:

- `diff`: mean absolute pixel difference (0–255), after resizing the library image to the PSD size
- `px`: % of pixels where any channel differs by more than 40
- `ok`: `diff < 15 && px < 10`. It's a stored value, so you can edit it in `data.json` by hand.

## data.json format

```json
{ "size": "300x250", "w": 300, "h": 250, "f": 1,
  "lib": "images/lib/x.jpg", "psd": "images/psd/300x250_f1.png",
  "diff": 7.3, "px": 2, "ok": true,
  "score": "optional text replacing 'diff X · Y% px'",
  "panels": [["Library", "a.jpg"], ["F4 export", "b.jpg"], ["Board 4", "c.png"]] }
```

`w`/`h` are the CSS display size; image files are normally 2x. `score` and `panels` are optional.
Paths are relative to `public/`.

## Deploy to GitHub Pages

The workflow in `.github/workflows/deploy.yml` builds and publishes `dist/` on every push to `main`.

1. Push this project to a GitHub repo.
2. In the repo go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
3. Push to `main` (or run the workflow manually from the Actions tab). The site appears at
   `https://<user>.github.io/<repo>/`.

`vite.config.js` uses `base: './'`, so it works under any repo name with no changes.
Everything is static: `public/data.json` and `public/images/` are served as-is, and uploads run in the visitor's browser.
To publish your own comparison, run `npm run build-data -- <libDir> <psdDir>` and commit the updated `public/` folder.
