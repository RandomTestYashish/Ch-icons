import { useEffect, useRef } from 'react';
import type { IconId } from '../data/icons';
import { DotMatrixRenderer } from '../engine/renderer';
import { subscribe } from '../engine/ticker';
import { settings } from '../state/settings';

interface Props {
  id: IconId;
  /** 1 = 16×16 LEDs, 2 = 32×32 LEDs. */
  scale?: 1 | 2;
  /** Extra LED intensity (active cards). */
  boost?: number;
  /** Draw at this many times the size, for icons that are enlarged with a CSS transform. */
  oversample?: number;
  hovered?: boolean;
  /** Start the loop at a different point so the grid never moves in unison. */
  phaseOffset?: number;
  introDelay?: number;
  /** Changing this replays the power-on sequence and restarts the loop. */
  replayKey?: number;
  /** Decorative: hidden from screen readers (the parent names the picture). */
  decorative?: boolean;
  label: string;
}

/** Animated LED dot-matrix rendering of one Christmas icon. Fills its container's width. */
export function PixelIcon({ id, scale = 1, boost = 1, oversample = 1, hovered = false, phaseOffset = 0, introDelay = 0, replayKey = 0, decorative = false, label }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const hoverRef = useRef(hovered);
  hoverRef.current = hovered;
  const boostRef = useRef(boost);
  boostRef.current = boost;

  useEffect(() => {
    const el = wrap.current!;
    const r = new DotMatrixRenderer(canvas.current!, id, scale);
    const period = r.anim.period;
    const hoverSpeed = r.anim.hoverSpeed ?? 1.5;
    let t = phaseOffset * period;
    let intro = settings.get().reducedMotion ? 99 : -introDelay;
    let h = 0;
    let dirty = true;
    let lastLook = '';

    const draw = () => {
      const s = settings.get();
      const still = s.reducedMotion && !s.playing;
      const p = still ? r.anim.calm : (((t / period) % 1) + 1) % 1;
      r.render(
        { p, h, large: scale === 2 },
        { brightness: s.brightness * boostRef.current * (1 + 0.12 * h), intro: Math.max(0, intro), mono: s.color === 'mono', stroke: s.style === 'stroke', light: s.theme === 'light' },
      );
    };

    const tick = (dt: number) => {
      const s = settings.get();
      const target = hoverRef.current ? 1 : 0;
      const hPrev = h;
      h += (target - h) * Math.min(1, dt * 7);
      if (Math.abs(target - h) < 0.002) h = target;
      const moving = s.playing || intro < 2 || h !== hPrev;
      if (s.playing) t += dt * s.speed * (s.reducedMotion ? 0.5 : 1) * (1 + (hoverSpeed - 1) * h);
      if (intro < 2) intro += dt;
      const look = `${s.brightness}|${s.color}|${s.style}|${s.theme}|${boostRef.current}`;
      if (moving || dirty || look !== lastLook) {
        lastLook = look;
        dirty = false;
        draw();
      }
    };

    let unsub: (() => void) | null = null;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !unsub) {
        dirty = true;
        unsub = subscribe(tick);
      } else if (!e.isIntersecting && unsub) {
        unsub();
        unsub = null;
      }
    });
    io.observe(el);

    const ro = new ResizeObserver(() => {
      r.resize(el.clientWidth, oversample);
      dirty = true;
      draw();
    });
    ro.observe(el);

    return () => {
      io.disconnect();
      ro.disconnect();
      unsub?.();
    };
  }, [id, scale, oversample, phaseOffset, introDelay, replayKey]);

  return (
    <div ref={wrap} className="pixel-icon" {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': label })}>
      <canvas ref={canvas} />
    </div>
  );
}
