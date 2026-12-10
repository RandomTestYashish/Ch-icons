import { useEffect, useRef } from 'react';
import { settings } from '../state/settings';

/**
 * Full-page background: a dense grid of small unlit squares where random squares softly blink,
 * with snow falling down the grid as lit squares. Drawn on one canvas behind the page.
 * Follows Play / Pause and the theme, stops in hidden tabs, and holds still under reduced motion.
 */
const PITCH = 6; // CSS px from one square to the next
const SIZE = 4; // CSS px square size
const FPS = 30;

interface Blink { cell: number; t: number; dur: number; peak: number }
interface Flake { col: number; y: number; speed: number; alpha: number; drift: number }

function palette() {
  const cs = getComputedStyle(document.documentElement);
  const light = document.documentElement.dataset.theme === 'light';
  return {
    base: cs.getPropertyValue('--dot').trim() || '#17171a',
    blink: light ? '120, 118, 110' : '200, 214, 230',
    snow: light ? '120, 150, 170' : '245, 242, 255',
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
    let raf = 0, last = 0, acc = 0;

    const newFlake = (anywhere: boolean): Flake => ({
      col: Math.floor(Math.random() * cols),
      y: anywhere ? Math.random() * rows : -2 - Math.random() * 10,
      speed: 3 + Math.random() * 6, // rows per second
      alpha: 0.35 + Math.random() * 0.55,
      drift: 0,
    });

    const drawBase = () => {
      base.width = canvas.width;
      base.height = canvas.height;
      const b = base.getContext('2d')!;
      b.fillStyle = colors.base;
      const s = SIZE * dpr;
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) b.fillRect(x * PITCH * dpr, y * PITCH * dpr, s, s);
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.ceil(innerWidth * dpr);
      canvas.height = Math.ceil(innerHeight * dpr);
      cols = Math.ceil(innerWidth / PITCH);
      rows = Math.ceil(innerHeight / PITCH);
      blinks = [];
      flakes = Array.from({ length: Math.round(cols * 0.35) }, () => newFlake(true));
      drawBase();
      draw();
    };

    const square = (x: number, y: number, rgb: string, a: number) => {
      ctx.fillStyle = `rgba(${rgb},${a.toFixed(3)})`;
      ctx.fillRect(x * PITCH * dpr, y * PITCH * dpr, SIZE * dpr, SIZE * dpr);
    };

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(base, 0, 0);
      for (const b of blinks) {
        const k = Math.sin(Math.PI * Math.min(1, b.t / b.dur));
        if (k > 0.01) square(b.cell % cols, Math.floor(b.cell / cols), colors.blink, k * b.peak);
      }
      for (const f of flakes) {
        const row = Math.floor(f.y);
        // the flake and a short fading trail above it
        for (let i = 0; i < 3; i++) if (row - i >= 0) square(f.col, row - i, colors.snow, f.alpha * (1 - i * 0.4) * (i ? 0.6 : 1));
      }
    };

    const step = (dt: number) => {
      // blinking squares: keep about 1.2% of the grid lit at any time
      const target = Math.round(cols * rows * 0.012);
      const spawn = Math.max(0, target - blinks.length);
      for (let i = 0; i < Math.min(spawn, 40); i++)
        blinks.push({ cell: Math.floor(Math.random() * cols * rows), t: 0, dur: 0.9 + Math.random() * 1.8, peak: 0.18 + Math.random() * 0.45 });
      for (const b of blinks) b.t += dt;
      blinks = blinks.filter((b) => b.t < b.dur);
      // snow
      for (const f of flakes) {
        f.y += f.speed * dt;
        f.drift += dt;
        if (f.drift > 0.6) {
          f.drift = 0;
          if (Math.random() < 0.35) f.col = Math.min(cols - 1, Math.max(0, f.col + (Math.random() < 0.5 ? -1 : 1)));
        }
        if (f.y - 3 > rows) Object.assign(f, newFlake(false));
      }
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
      // after the theme attribute has been applied
      const next = palette();
      if (next.base !== colors.base || next.snow !== colors.snow) {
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
