# Christmas in Pixels

16 Christmas icons rebuilt as animated LED dot-matrix art inside black pill cards (React + Vite + Canvas).

## Run locally
```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # static site in dist/ (deploy anywhere, e.g. Vercel)
```

## Structure
- `src/data/icons.ts`: pixel-grid shape data for all 16 icons (16×16, legend → colour, level, tag)
- `src/data/animations.ts`: one animation config per icon (loop period, per-pixel light, layer transforms, ambient particles)
- `src/data/palette.ts`: the Christmas palette
- `src/engine/`: compiler (Scale2x upscaling for the 32×32 preview), canvas renderer, shared rAF ticker
- `src/components/`: `StudioHeader`, `IconGrid`, `ChristmasIconCard`, `PixelIcon`, `AnimatedPixel`, `IconPreviewModal`, `LargePreview`, `PlaybackControls`, `SharePreviewButton`

## Deploying to Vercel
```bash
npx vercel          # first time: link or create the project
npx vercel --prod   # production deploy
```
Vercel detects Vite automatically (build `npm run build`, output `dist`). The Share Preview button copies the page's own URL when it is served from a real host. `VITE_PUBLIC_URL` is set from Vercel's URL at build time as a fallback. On a local server it reports that there's no public link yet instead of copying a fake one.

`npm run build:single` builds a single self-contained `dist-single/index.html` (used for the claude.ai preview).

## GitHub Pages
`docs/index.html` is a prebuilt, self-contained copy of the site. To publish it:
Settings → Pages → Source: "Deploy from a branch" → branch `claude/make-27gsam`, folder `/docs` → Save.
It will be served at https://randomtestyashish.github.io/Ch-icons/. After changes, run `npm run build:pages`, commit and push.
