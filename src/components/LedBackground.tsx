import { useEffect, useRef } from 'react';
import { settings } from '../state/settings';

/**
 * Full-page background: a quiet Christmas night drawn on a dense LED grid behind the icons.
 * Static layer (redrawn on resize / theme): unlit squares, moon, stars, snowy hills, pine trees, houses.
 * Live layer: northern lights drifting, twinkling squares, lit windows flickering, Santa's sleigh
 * crossing the sky now and then, and pixel snowflakes falling. Everything is kept faint so the icons
 * stay the focus. Follows Play / Pause and speed, stops in hidden tabs, holds still under reduced motion.
 */
const PITCH = 4; // CSS px from one square to the next (dense)
const SIZE = 3; // CSS px square size
const FPS = 30;
const SLEIGH_EVERY = 26; // seconds between sleigh passes

type RGB = string; // "r, g, b"

interface Blink { cell: number; t: number; dur: number; peak: number; rgb: RGB }
interface Flake { col: number; y: number; speed: number; alpha: number; drift: number; shape: number }
interface Win { x: number; y: number; phase: number }

/** Pixel snowflakes as [dx, dy, brightness]. */
const SHAPES: [number, number, number][][] = [
  [[0, 0, 1]],
  [[0, 0, 1], [1, 0, 0.6], [-1, 0, 0.6], [0, 1, 0.6], [0, -1, 0.6]],
  [
    [0, 0, 1],
    [1, 0, 0.75], [-1, 0, 0.75], [0, 1, 0.75], [0, -1, 0.75],
    [2, 0, 0.5], [-2, 0, 0.5], [0, 2, 0.5], [0, -2, 0.5],
    [1, 1, 0.45], [-1, 1, 0.45], [1, -1, 0.45], [-1, -1, 0.45],
  ],
];
const pickShape = () => { const r = Math.random(); return r < 0.3 ? 0 : r < 0.8 ? 1 : 2; };

/** Santa's sleigh with three reindeer, flying right. r red, w white, b brown, g gold. */
const SLEIGH = [
  '..b.b.....b.b.....b.b.............ww...',
  '...b.......b.......b.............rrrw..',
  '..bbbb....bbbb....bbbb.....gg...rrrrr..',
  '.bbbbbgggbbbbbgggbbbbbgggggrrrrrrrrrr..',
  '..bbb......bbb......bbb...rrrrrrrrrrrr.',
  '..b.b......b.b......b.b....g........g..',
  '...........................gggggggggg..',
];

function palette() {
  const cs = getComputedStyle(document.documentElement);
  const light = document.documentElement.dataset.theme === 'light';
  return {
    light,
    base: cs.getPropertyValue('--dot').trim() || '#141417',
    star: light ? '110, 112, 130' : '245, 242, 255',
    gold: light ? '200, 140, 30' : '255, 196, 92',
    red: light ? '214, 40, 58' : '255, 48, 69',
    green: light ? '0, 128, 76' : '15, 178, 106',
    snow: light ? '70, 110, 140' : '245, 242, 255',
    ground: light ? '140, 150, 168' : '205, 215, 232',
    tree: light ? '0, 110, 66' : '20, 150, 92',
    house: light ? '150, 82, 70' : '150, 72, 62',
    roof: light ? '120, 130, 150' : '225, 232, 245',
    auroraA: light ? '0, 150, 110' : '40, 225, 150',
    auroraB: light ? '40, 130, 200' : '90, 190, 255',
    brown: light ? '140, 90, 50' : '200, 140, 90',
  };
}

export function LedBackground() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d')!;
    const base = document.createElement('canvas');
    let cols = 0, rows = 0, dpr = 1;
    let colors = palette();
    let blinks: Blink[] = [];
    let flakes: Flake[] = [];
    let windows: Win[] = [];
    let skyLine: number[] = []; // the far ridge's row per column
    let raf = 0, last = 0, acc = 0, time = 0;

    const rnd = (seed: number) => { const v = Math.sin(seed * 127.1) * 43758.5453; return v - Math.floor(v); };

    const newFlake = (anywhere: boolean): Flake => ({
      col: Math.floor(Math.random() * cols),
      y: anywhere ? Math.random() * rows : -3 - Math.random() * 12,
      speed: 4 + Math.random() * 8,
      alpha: 0.4 + Math.random() * 0.45,
      drift: 0,
      shape: pickShape(),
    });

    const put = (c: CanvasRenderingContext2D, x: number, y: number, rgb: RGB, a: number) => {
      if (x < 0 || y < 0 || x >= cols || y >= rows || a <= 0.004) return;
      c.fillStyle = `rgba(${rgb},${Math.min(1, a).toFixed(3)})`;
      c.fillRect(x * PITCH * dpr, y * PITCH * dpr, SIZE * dpr, SIZE * dpr);
    };

    /* ------------------------------------------------------------ static scene */
    const drawBase = () => {
      base.width = canvas.width;
      base.height = canvas.height;
      const b = base.getContext('2d')!;
      const s = SIZE * dpr;
      b.fillStyle = colors.base;
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) b.fillRect(x * PITCH * dpr, y * PITCH * dpr, s, s);
      const k = colors.light ? 1.15 : 1; // the light theme needs a touch more ink

      // hills: a far ridge and a near ridge, snow-covered
      const far = (x: number) => Math.round(rows * 0.8 + 3 * Math.sin(x * 0.021 + 1) + 2 * Math.sin(x * 0.053));
      const near = (x: number) => Math.round(rows * 0.89 + 4 * Math.sin(x * 0.014 + 2) + 2 * Math.sin(x * 0.041 + 0.5));
      skyLine = [];
      for (let x = 0; x < cols; x++) {
        const f = far(x), n = near(x);
        skyLine.push(f);
        put(b, x, f, colors.ground, 0.2 * k);
        for (let y = f + 1; y < rows; y++) put(b, x, y, colors.ground, (y < n ? 0.07 : 0.11) * k);
        put(b, x, n, colors.ground, 0.3 * k);
      }

      // pine trees along both ridges, a few with a gold star on top
      const tree = (cx: number, groundY: number, h: number, a: number, star: boolean) => {
        for (let i = 0; i < h; i++) {
          const half = Math.floor(i * 0.42) - (i % 4 === 3 ? 1 : 0);
          for (let dx = -half; dx <= half; dx++) put(b, cx + dx, groundY - h + i, colors.tree, a);
        }
        put(b, cx, groundY, colors.brown, a);
        if (star) put(b, cx, groundY - h - 1, colors.gold, a + 0.15);
      };
      for (let x = 4, i = 0; x < cols; i++) {
        tree(x, far(x), 7 + Math.floor(rnd(i) * 7), 0.2 * k, false);
        x += 14 + Math.floor(rnd(i + 50) * 26);
      }
      for (let x = 10, i = 0; x < cols; i++) {
        if (rnd(i + 200) < 0.55) tree(x, near(x), 11 + Math.floor(rnd(i + 99) * 8), 0.3 * k, rnd(i + 300) < 0.4);
        x += 30 + Math.floor(rnd(i + 150) * 40);
      }

      // houses at the sides; their windows flicker in the live layer
      windows = [];
      const house = (cx: number, w: number) => {
        const gy = near(cx);
        const h = 7;
        for (let y = gy - h; y < gy; y++) for (let x = cx; x < cx + w; x++) put(b, x, y, colors.house, 0.28 * k);
        const roofH = Math.ceil(w / 2);
        for (let i = 0; i < roofH; i++) for (let x = cx - 1 + i; x <= cx + w - i; x++) put(b, x, gy - h - roofH + i, colors.roof, 0.34 * k);
        put(b, cx + w - 3, gy - h - roofH + 1, colors.house, 0.3 * k);
        windows.push({ x: cx + 2, y: gy - h + 2, phase: Math.random() * 6 }, { x: cx + w - 4, y: gy - h + 2, phase: Math.random() * 6 });
        put(b, cx + Math.floor(w / 2), gy - 1, colors.brown, 0.4 * k);
      };
      [0.03, 0.1, 0.17, 0.81, 0.88, 0.95].forEach((p, i) => house(Math.floor(cols * p), 10 + (i % 3) * 2));

      // a crescent moon, top right
      const mx = Math.floor(cols * 0.86), my = Math.floor(rows * 0.13), r = 7;
      for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
        if (x * x + y * y <= r * r && (x - 3) * (x - 3) + (y + 2) * (y + 2) > r * r * 0.85) put(b, mx + x, my + y, colors.gold, 0.42);
      }

      // faint fixed stars in the sky
      for (let i = 0; i < cols * rows * 0.004; i++) {
        const x = Math.floor(Math.random() * cols), y = Math.floor(Math.random() * rows * 0.6);
        if (y < (skyLine[x] ?? rows) - 6) put(b, x, y, colors.star, 0.12 + Math.random() * 0.2);
      }
    };

    /* -------------------------------------------------------------- live layer */
    const drawAurora = (t: number) => {
      const top = rows * 0.07;
      for (let x = 0; x < cols; x++) {
        const yc = top + rows * 0.13 + 5 * Math.sin(x * 0.028 + t * 0.22) + 3 * Math.sin(x * 0.011 - t * 0.35);
        const strength = (0.55 + 0.45 * Math.sin(x * 0.017 + t * 0.27)) * (0.65 + 0.35 * Math.sin(x * 0.31 + t * 0.9));
        for (let dy = -12; dy <= 6; dy++) {
          const fall = Math.exp(-(((dy + 2) / (dy < 0 ? 6 : 3)) ** 2));
          put(ctx, x, Math.round(yc + dy), dy < -4 ? colors.auroraB : colors.auroraA, 0.13 * strength * fall);
        }
      }
    };

    const drawSleigh = (t: number) => {
      const cycle = t % SLEIGH_EVERY;
      const w = SLEIGH[0].length;
      const dur = 11; // seconds on screen
      if (cycle > dur) return;
      const p = cycle / dur;
      const x0 = Math.round(-w + p * (cols + w * 2));
      const y0 = Math.round(rows * 0.3 + 4 * Math.sin(p * Math.PI * 2));
      const map: Record<string, RGB> = { r: colors.red, w: colors.star, b: colors.brown, g: colors.gold };
      SLEIGH.forEach((row, dy) => [...row].forEach((ch, dx) => { if (ch !== '.') put(ctx, x0 + dx, y0 + dy, map[ch], 0.5); }));
      for (let i = 1; i < 6; i++) put(ctx, x0 - i * 4, y0 + 3 + ((i * 7 + Math.floor(t * 10)) % 3) - 1, colors.gold, 0.35 - i * 0.05);
    };

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(base, 0, 0);
      drawAurora(time);
      for (const b of blinks) {
        const k = Math.sin(Math.PI * Math.min(1, b.t / b.dur));
        put(ctx, b.cell % cols, Math.floor(b.cell / cols), b.rgb, k * b.peak);
      }
      for (const w of windows) {
        const a = 0.5 + 0.18 * Math.sin(time * 3 + w.phase) + 0.08 * Math.sin(time * 7.3 + w.phase * 2);
        for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) put(ctx, w.x + dx, w.y + dy, colors.gold, a);
      }
      drawSleigh(time);
      for (const f of flakes) {
        const row = Math.floor(f.y);
        for (const [dx, dy, k] of SHAPES[f.shape]) put(ctx, f.col + dx, row + dy, colors.snow, f.alpha * k);
      }
    };

    const step = (dt: number) => {
      time += dt;
      // twinkles: mostly stars, some Christmas red and green
      const target = Math.round(cols * rows * 0.006);
      for (let i = 0, n = Math.min(40, target - blinks.length); i < n; i++) {
        const r = Math.random();
        blinks.push({
          cell: Math.floor(Math.random() * cols * rows),
          t: 0,
          dur: 0.9 + Math.random() * 1.8,
          peak: 0.15 + Math.random() * 0.4,
          rgb: r < 0.5 ? colors.star : r < 0.75 ? colors.red : colors.green,
        });
      }
      for (const b of blinks) b.t += dt;
      blinks = blinks.filter((b) => b.t < b.dur);
      for (const f of flakes) {
        f.y += f.speed * dt;
        f.drift += dt;
        if (f.drift > 0.5) {
          f.drift = 0;
          if (Math.random() < 0.35) f.col = Math.min(cols - 1, Math.max(0, f.col + (Math.random() < 0.5 ? -1 : 1)));
        }
        if (f.y - 3 > rows) Object.assign(f, newFlake(false));
      }
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.ceil(innerWidth * dpr);
      canvas.height = Math.ceil(innerHeight * dpr);
      cols = Math.ceil(innerWidth / PITCH);
      rows = Math.ceil(innerHeight / PITCH);
      blinks = [];
      flakes = Array.from({ length: Math.round(cols * 0.22) }, () => newFlake(true));
      drawBase();
      draw();
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
      last = now;
      const s = settings.get();
      if (!s.playing || s.reducedMotion) return;
      acc += dt;
      if (acc < 1 / FPS) return;
      step(acc * Math.max(0.25, s.speed));
      acc = 0;
      draw();
    };

    resize();
    raf = requestAnimationFrame(frame);
    addEventListener('resize', resize);
    const unsub = settings.subscribe(() => requestAnimationFrame(() => {
      const next = palette();
      if (next.light !== colors.light || next.base !== colors.base) {
        colors = next;
        drawBase();
        draw();
      }
    }));
    const onVis = () => { last = 0; };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVis);
      unsub();
    };
  }, []);

  return <canvas ref={ref} className="led-bg" aria-hidden="true" />;
}
