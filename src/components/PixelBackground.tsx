import { useEffect, useRef } from 'react';
import { INTRO } from '../data/tree';
import { settings } from '../state/settings';

/**
 * The night behind the tree, on a fine dot-matrix of tiny dark LEDs: fixed stars, stars that twinkle
 * at their own pace (some as small pixel crosses), a few red, green, blue and gold particles drifting
 * up slowly, and now and then a light snowfall. The dots fade up when the intro starts.
 * "Ambient effects" off holds it still. Stops in hidden tabs; still under reduced motion.
 */
const PITCH = 4;
const SIZE = 2;
const FPS = 30;

type RGB = string;
interface Star { x: number; y: number; dur: number; t: number; peak: number; cross: boolean; rgb: RGB }
interface Particle { x: number; y: number; vx: number; vy: number; phase: number; rgb: RGB; a: number }
interface Flake { x: number; y: number; speed: number; a: number; big: boolean }

const DOT = '#111329';
const WHITE: RGB = '255, 244, 219';
const ICE: RGB = '53, 223, 255';
const GOLD: RGB = '255, 194, 71';
const RED: RGB = '255, 36, 79';
const GREEN: RGB = '0, 230, 118';
const PURPLE: RGB = '168, 85, 247';

export function PixelBackground({ introKey }: { introKey: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d')!;
    const base = document.createElement('canvas');
    let cols = 0, rows = 0, dpr = 1;
    let stars: Star[] = [];
    let particles: Particle[] = [];
    let flakes: Flake[] = [];
    let raf = 0, last = 0, acc = 0, time = 0;
    let snowUntil = 0, nextSnow = 6;
    const start = performance.now();

    const put = (x: number, y: number, rgb: RGB, a: number) => {
      if (x < 0 || y < 0 || x >= cols || y >= rows || a <= 0.01) return;
      ctx.fillStyle = `rgba(${rgb},${Math.min(1, a).toFixed(3)})`;
      ctx.fillRect(x * PITCH * dpr, y * PITCH * dpr, SIZE * dpr, SIZE * dpr);
    };

    const drawBase = () => {
      base.width = canvas.width;
      base.height = canvas.height;
      const b = base.getContext('2d')!;
      b.fillStyle = DOT;
      const s = SIZE * dpr;
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) b.fillRect(x * PITCH * dpr, y * PITCH * dpr, s, s);
      // fixed faint stars
      for (let i = 0; i < cols * rows * 0.003; i++) {
        const x = Math.floor(Math.random() * cols), y = Math.floor(Math.random() * rows);
        b.fillStyle = `rgba(${Math.random() < 0.8 ? WHITE : ICE},${(0.12 + Math.random() * 0.25).toFixed(3)})`;
        b.fillRect(x * PITCH * dpr, y * PITCH * dpr, s, s);
      }
    };

    const newStar = (): Star => {
      const r = Math.random();
      return {
        x: Math.floor(Math.random() * cols),
        y: Math.floor(Math.random() * rows),
        dur: 1.5 + Math.random() * 3.5,
        t: -Math.random() * 4,
        peak: 0.35 + Math.random() * 0.6,
        cross: Math.random() < 0.28,
        rgb: r < 0.62 ? WHITE : r < 0.74 ? GOLD : r < 0.84 ? ICE : r < 0.92 ? RED : GREEN,
      };
    };
    const newParticle = (anywhere: boolean): Particle => ({
      x: Math.random() * cols,
      y: anywhere ? Math.random() * rows : rows + 2,
      vx: (Math.random() - 0.5) * 0.6,
      vy: -(0.6 + Math.random() * 1.4),
      phase: Math.random() * 6,
      rgb: [RED, GREEN, ICE, GOLD, PURPLE][Math.floor(Math.random() * 5)],
      a: 0.25 + Math.random() * 0.35,
    });
    const newFlake = (): Flake => ({ x: Math.random() * cols, y: -2 - Math.random() * rows * 0.5, speed: 5 + Math.random() * 7, a: 0.3 + Math.random() * 0.4, big: Math.random() < 0.3 });

    const draw = () => {
      const s = settings.get();
      const fade = s.reducedMotion ? 1 : Math.min(1, (performance.now() - start) / 1000 / 0.9); // dots illuminate
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.globalAlpha = fade;
      ctx.drawImage(base, 0, 0);
      ctx.globalAlpha = 1;
      const starsOn = s.reducedMotion || time > INTRO.stars;
      if (starsOn) {
        for (const st of stars) {
          const k = s.ambient && !s.reducedMotion ? Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, st.t) / st.dur))) : 0.55;
          const a = k * st.peak;
          put(st.x, st.y, st.rgb, a);
          if (st.cross) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) put(st.x + dx, st.y + dy, st.rgb, a * 0.55);
        }
      }
      if (s.ambient && !s.reducedMotion) {
        for (const p of particles) {
          const a = p.a * (0.6 + 0.4 * Math.sin(time * 1.3 + p.phase));
          put(Math.round(p.x), Math.round(p.y), p.rgb, a);
        }
        for (const f of flakes) {
          const x = Math.round(f.x), y = Math.round(f.y);
          put(x, y, WHITE, f.a);
          if (f.big) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) put(x + dx, y + dy, WHITE, f.a * 0.5);
        }
      }
    };

    const step = (dt: number) => {
      time += dt;
      for (const st of stars) {
        st.t += dt;
        if (st.t > st.dur) Object.assign(st, newStar(), { t: -Math.random() * 2 });
      }
      for (const p of particles) {
        p.x += (p.vx + Math.sin(time * 0.7 + p.phase) * 0.3) * dt;
        p.y += p.vy * dt;
        if (p.y < -2) Object.assign(p, newParticle(false));
      }
      // occasional light snowfall: a few seconds of snow every so often
      if (time > nextSnow) {
        snowUntil = time + 7 + Math.random() * 5;
        nextSnow = snowUntil + 8 + Math.random() * 8;
      }
      if (time < snowUntil && flakes.length < cols * 0.05) flakes.push(newFlake());
      for (const f of flakes) {
        f.y += f.speed * dt;
        f.x += Math.sin(time + f.y * 0.1) * 0.6 * dt;
      }
      flakes = flakes.filter((f) => f.y < rows + 2);
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.ceil(innerWidth * dpr);
      canvas.height = Math.ceil(innerHeight * dpr);
      cols = Math.ceil(innerWidth / PITCH);
      rows = Math.ceil(innerHeight / PITCH);
      stars = Array.from({ length: Math.round(cols * rows * 0.0016) }, newStar);
      particles = Array.from({ length: Math.round(Math.max(18, cols * 0.08)) }, () => newParticle(true));
      flakes = [];
      drawBase();
      draw();
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
      last = now;
      const s = settings.get();
      if (s.reducedMotion) return;
      acc += dt;
      if (acc < 1 / FPS) return;
      if (s.ambient && s.playing) step(acc);
      else time = Math.max(time, INTRO.stars + 0.01);
      acc = 0;
      draw();
    };

    resize();
    raf = requestAnimationFrame(frame);
    addEventListener('resize', resize);
    const unsub = settings.subscribe(() => requestAnimationFrame(draw));
    const onVis = () => { last = 0; };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVis);
      unsub();
    };
  }, [introKey]);

  return <canvas ref={ref} className="pixel-bg" aria-hidden="true" />;
}
