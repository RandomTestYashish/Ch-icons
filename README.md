# Christmas in Pixels: Neon LED Christmas Tree

An interactive LED installation in the browser: 16 animated pixel Christmas icons arranged as a
five-tier Christmas tree (1, 2, 3, 4, 6 cards) with a pixel star, golden LED garland, glowing trunk,
a "MERRY CHRISTMAS" LED ticker, a "Merry Christmas" greeting, and a starry dot-matrix night.

## Run locally
```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
```

## Structure
- `src/data/icons.ts`: the 16 icons as 16x16 LED grids (legend: colour, brightness, tag)
- `src/data/animations.ts`: each icon's own animation (loop, per-LED light, transforms, particles)
- `src/data/tree.ts`: tier layout, card accent colours, and the switch-on timeline
- `src/data/palette.ts`: Midnight Navy, Deep Black, Emerald, Christmas Red, Champagne Gold, Ice Blue, Neon Purple, Warm White
- `src/engine/`: LED renderer (canvas), Scale2x for the 32x32 preview, shared animation loop
- `src/components/`: `ChristmasExperience`, `ChristmasTree`, `ChristmasTreeTier`, `ChristmasIconCard`,
  `ChristmasGarland`, `PixelStar`, `PixelTrunk`, `PixelBackground`, `ChristmasGreeting`, `LedMarquee`,
  `AnimationControls`, `SharePreview`, `IconPreviewModal`, `PixelIcon`
- `src/styles/`: `christmas-tokens.css`, `christmas-layout.css`, `christmas-animations.css`

## Interactions
- Hover a card: it lifts, glows brighter and shows its name. Click: it switches to a stronger, active
  glow. Click it again: the 32x32 preview opens (arrows move between icons, Esc closes).
- Controls: Replay (the switch-on sequence), Ambient (background stars, particles, snow and the
  garland's travelling lights), Reset, Share Preview.
- Respects `prefers-reduced-motion`: the scene appears at once and holds still.

## Share Preview
Copies the page's own address when it is served from a real host. As a fallback it uses
`VITE_PUBLIC_URL`, which is set automatically on Vercel at build time. If the clipboard is blocked,
it shows the link to copy by hand. It never invents a URL.

## Deploy
**Vercel** (Vite is detected automatically: build `npm run build`, output `dist`):
```bash
npx vercel          # first time: link or create the project
npx vercel --prod   # production deploy
```

**GitHub Pages** (already set up for this repo): `docs/index.html` is a self-contained build.
After changes run `npm run build:pages`, commit and push to `main`. It is served at
https://randomtestyashish.github.io/Ch-icons/ (Settings, Pages: branch `main`).
