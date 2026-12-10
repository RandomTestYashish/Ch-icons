/**
 * Per-icon animation configuration.
 *
 * Every animation is a pure function of the loop phase p ∈ [0,1), so loops are
 * seamless. Periodic terms use whole-number frequencies of p for the same reason.
 * `h` is the eased hover amount (0–1): hover makes motion more expressive.
 */
import type { Cell } from '../engine/compile';
import type { IconId } from './icons';
import type { ColorKey } from './palette';

export interface AnimCtx {
  /** Loop phase 0..1. */
  p: number;
  /** Hover intensity 0..1. */
  h: number;
  /** Large preview (more ambient detail). */
  large: boolean;
}

export interface PixelOut {
  /** Brightness multiplier. */
  b: number;
  /** Mix toward white 0..1. */
  w: number;
  color?: ColorKey;
}

export interface Transform {
  dx?: number;
  dy?: number;
  rot?: number;
  sx?: number;
  sy?: number;
  /** Pivot in 16-grid units. */
  px?: number;
  py?: number;
}

export interface IconAnimation {
  /** Human description of the motion. */
  motion: string;
  /** Loop length in seconds at 1× speed. */
  period: number;
  /** Phase used for the calm, reduced-motion still frame. */
  calm: number;
  /** Clock multiplier while hovered. */
  hoverSpeed?: number;
  pixel?(c: Cell, ctx: AnimCtx, out: PixelOut): void;
  transform?(layer: string, ctx: AnimCtx): Transform | null;
  /** Light for unlit grid positions (particles, halos). Set out.b > 0 and out.color. */
  ambient?(x: number, y: number, ctx: AnimCtx, out: PixelOut): void;
}

const TAU = Math.PI * 2;
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** Deterministic 0..1 hash of a cell. */
const hash = (x: number, y: number, s = 0) => {
  const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
  return v - Math.floor(v);
};
const wave = (v: number) => 0.5 + 0.5 * Math.sin(TAU * v);
/** Distance on the unit circle. */
const cyc = (a: number, b: number) => {
  const d = Math.abs(a - b) % 1;
  return d > 0.5 ? 1 - d : d;
};
const LIGHT_CYCLE: ColorKey[] = ['red', 'gold', 'ice', 'snow'];

export const ANIMATIONS: Record<IconId, IconAnimation> = {
  'tree-decorated': {
    motion: 'Lights cascade top to bottom, star twinkles',
    period: 4.2,
    calm: 0.7,
    pixel(c, { p, h }, o) {
      if (c.tag === 'light') {
        const at = (c.y - 3) / 11; // 0 at top tier, 1 at bottom
        const on = smooth(at * 0.55, at * 0.55 + 0.06, p) * (1 - smooth(0.86, 0.98, p));
        const flash = Math.exp(-Math.abs(p - at * 0.55 - 0.03) * 40);
        o.b = 0.22 + 0.78 * on;
        o.w = flash * 0.6;
        if (h > 0.01) o.color = LIGHT_CYCLE[(c.idx + Math.floor(p * 8)) % 4];
      } else if (c.tag === 'star') {
        const center = c.x > 6.4 && c.x < 7.6 && c.y > 0.4 && c.y < 1.6;
        const tw = wave(p * 3 + (center ? 0 : 0.5));
        o.b = center ? 1 : 0.55 + 0.45 * tw;
        o.w = center ? 0.35 + 0.35 * tw : 0.2 * tw * (1 + h);
      } else if (c.tag === 'needle') {
        o.b = 0.86 + 0.08 * Math.sin(TAU * (p + c.y * 0.05));
      }
    },
    ambient(x, y, { p, h }, o) {
      // Sparkles around the star.
      const d = Math.hypot(x - 7, y - 1);
      if (d > 1.2 && d < 3.2 && hash(x, y) > 0.72) {
        const s = Math.pow(wave(p * 2 + hash(x, y, 1)), 12);
        o.b = s * (0.35 + 0.5 * h);
        o.color = 'gold';
      }
    },
  },

  reindeer: {
    motion: 'Head bobs, antlers sparkle',
    period: 3.2,
    calm: 0.06,
    pixel(c, { p, h }, o) {
      const stride = wave(p * 4);
      if (c.tag === 'legA') o.b = 0.12 + 0.88 * smooth(0.25, 0.75, stride);
      else if (c.tag === 'legB') o.b = 0.12 + 0.88 * smooth(0.25, 0.75, 1 - stride);
      else if (c.tag === 'antler') {
        const g = wave(p * 2 - (4 - c.y) * 0.12);
        o.b = 0.55 + 0.45 * g;
        o.w = 0.3 * g * (0.6 + h);
      } else if (c.tag === 'nose') {
        const g = wave(p * 2);
        o.b = 0.75 + 0.25 * g;
        o.w = 0.25 * g;
      }
    },
    transform(_l, { p, h }) {
      return { dy: -(0.35 + 0.35 * h) * Math.abs(Math.sin(TAU * p * 4)) };
    },
    ambient(x, y, { p, h }, o) {
      // sparkle around the antlers
      if (y < 4 && x > 6 && x < 16 && hash(x, y, 9) > 0.78) {
        const s = Math.pow(wave(p * 2 + hash(x, y, 4)), 10);
        if (s > 0.05) {
          o.b = s * (0.7 + 0.3 * h);
          o.color = 'gold';
          return;
        }
      }
      if (y < 13.5 || y > 14.5) return;
      const d = (((x + p * 32) % 4) + 4) % 4;
      const k = Math.max(0, 1 - Math.min(d, 4 - d));
      o.b = k * (0.22 + 0.25 * h);
      o.color = 'snow';
    },
  },

  'tree-minimal': {
    motion: 'Lights blink in sequence',
    period: 3.6,
    calm: 0.15,
    pixel(c, { p, h }, o) {
      if (c.tag === 'light') {
        const n = c.count;
        const ph = (((p * 2 - c.idx / n) % 1) + 1) % 1;
        const k = Math.exp(-ph * (7 - 3 * h));
        o.b = 0.2 + 0.8 * k;
        o.w = 0.35 * k;
        o.color = LIGHT_CYCLE[c.idx % 4];
      } else if (c.tag === 'star') {
        const tw = wave(p * 2);
        o.b = 0.7 + 0.3 * tw;
        o.w = 0.3 * tw;
      } else if (c.tag === 'outline') {
        o.b = 0.82 + 0.1 * wave(p - c.y * 0.04);
      } else if (c.tag === 'snow') {
        const s = Math.pow(wave(p * 2 + hash(Math.round(c.x), Math.round(c.y))), 8);
        o.b = 0.8 + 0.2 * s;
        o.w = 0.5 * s;
      }
    },
    ambient(x, y, { p, h }, o) {
      const col = Math.round(x);
      if (hash(col, 3) < 0.45) return;
      const fy = ((p * 2 + hash(col, 11)) % 1) * 18 - 1;
      const k = Math.max(0, 1 - Math.abs(y - fy) * 1.6);
      if (k > 0.02) {
        o.b = k * (0.45 + 0.3 * h);
        o.color = 'snow';
      }
    },
  },

  'candy-cane': {
    motion: 'Glow pulses, light travels the curve',
    period: 2.8,
    calm: 0.3,
    pixel(c, { p, h }, o) {
      let boost = Math.exp(-((((p - c.meta) % 1) + 1) % 1) * 9);
      if (h > 0.01) boost = Math.max(boost, h * Math.exp(-((((p + 0.5 - c.meta) % 1) + 1) % 1) * 9));
      o.b = (0.55 + 0.45 * boost) * (0.82 + 0.18 * wave(p * 2));
      o.w = 0.5 * boost;
    },
  },

  'santa-hat': {
    motion: 'Floats softly, trim sparkles',
    period: 2.4,
    calm: 0,
    pixel(c, { p, h }, o) {
      if (c.tag === 'trim') {
        const s = Math.pow(wave(p * 2 + hash(Math.round(c.x), Math.round(c.y))), 10);
        o.b = 0.75 + 0.25 * s;
        o.w = s * 0.6;
        if (s > 0.6 && hash(Math.round(c.x), Math.round(c.y), 2) > 0.7) o.color = 'ice';
      } else if (c.tag === 'pom') {
        const g = wave(p);
        o.b = 0.75 + 0.25 * g;
        o.w = 0.3 * g * (1 + h);
      }
    },
    transform(layer, { p, h }) {
      const float = -0.6 * Math.sin(TAU * p);
      if (layer === 'pom') {
        const s = 1 + (0.1 + 0.12 * h) * wave(p);
        return { sx: s, sy: s, px: 13, py: 9, rot: 0, dy: float };
      }
      return { rot: 0.06 * h * Math.sin(TAU * p * 2), px: 7, py: 12, dy: float };
    },
  },

  holly: {
    motion: 'Berries light one by one',
    period: 3.2,
    calm: 0.7,
    pixel(c, { p, h }, o) {
      if (c.tag === 'berry') {
        const start = (c.ch.charCodeAt(0) - 49) * 0.18;
        const on = smooth(start, start + 0.07, p) * (1 - smooth(0.8, 0.95, p));
        const flash = Math.exp(-Math.abs(p - start - 0.04) * 30);
        o.b = 0.3 + 0.7 * on;
        o.w = 0.5 * flash + 0.12 * on * h;
      } else {
        o.b = 0.85 + 0.1 * wave(p + c.x * 0.03);
      }
    },
    ambient(x, y, { p, h }, o) {
      if (h < 0.05) return;
      const d = Math.hypot(x - 7.5, y - 3.5);
      if (d > 3 && d < 4.5 && hash(x, y) > 0.7) {
        o.b = h * 0.4 * Math.pow(wave(p * 3 + hash(x, y, 3)), 8);
        o.color = 'gold';
      }
    },
  },

  bauble: {
    motion: 'Hangs and swings, reflection glides',
    period: 3.4,
    calm: 0.25,
    pixel(c, { p, h }, o) {
      if (c.tag === 'ball') {
        const u = (c.x + c.y) / 30;
        const center = 0.32 + 0.1 * Math.sin(TAU * p + Math.PI / 2);
        const band = Math.exp(-((u - center) ** 2) / 0.0018);
        const spec = c.x > 3.5 && c.x < 5.5 && c.y > 4.5 && c.y < 6.5 ? 0.7 : 0;
        o.w = Math.max(band * (0.45 + 0.3 * h), spec);
        o.b = 0.85 + 0.15 * band;
      } else if (c.tag === 'band') {
        const s = wave(p * 2 - c.x * 0.08);
        o.b = 0.6 + 0.4 * s;
        o.w = 0.2 * s;
      }
    },
    transform(_l, { p, h }) {
      return { rot: (0.09 + 0.07 * h) * Math.sin(TAU * p), px: 7.5, py: -1 };
    },
  },

  stocking: {
    motion: 'Small bounce, snow drifts inside',
    period: 3,
    calm: 0.4,
    pixel(c, { p, h }, o) {
      if (c.tag === 'body') {
        const col = Math.round(c.x);
        const lanes = h > 0.3 ? 2 : 1;
        let k = 0;
        for (let l = 0; l < lanes; l++) {
          if (hash(col, l) > 0.55 && l === 0) continue;
          const fy = 3 + ((p * (1 + (col % 2)) + hash(col, 7, l)) % 1) * 11.5;
          k = Math.max(k, Math.max(0, 1 - Math.abs(c.y - fy) * 1.3));
        }
        o.b = 0.85 + 0.15 * k;
        o.w = k * 0.95;
      } else if (c.tag === 'cuff') {
        const s = Math.pow(wave(p * 2 + hash(Math.round(c.x), Math.round(c.y))), 14);
        o.w = 0.4 * s;
        o.b = 0.8 + 0.2 * s;
      }
    },
    transform(_l, { p, h }) {
      return { dy: -(0.5 + 0.5 * h) * Math.pow(Math.abs(Math.sin(TAU * p)), 3) };
    },
  },

  bells: {
    motion: 'Swing with alternating highlights',
    period: 2.6,
    calm: 0,
    pixel(c, { p, h }, o) {
      const left = c.x < 7.5;
      const s = Math.sin(TAU * p) * (left ? 1 : -1);
      const lit = Math.max(0, s);
      if (c.tag === 'shine') {
        o.b = 0.4 + 0.6 * lit;
        o.w = 0.5 * lit;
      } else if (c.tag === 'bell') {
        o.b = 0.72 + 0.28 * lit;
        o.w = 0.18 * lit * (1 + h);
      } else if (c.tag === 'bow') {
        o.b = 0.85 + 0.15 * wave(p * 2);
      }
    },
    transform(layer, { p, h }) {
      const a = (0.2 + 0.12 * h) * Math.sin(TAU * p);
      if (layer === 'left') return { rot: a, px: 3.5, py: 5 };
      if (layer === 'right') return { rot: a, px: 11.5, py: 5 };
      return null;
    },
    ambient(x, y, { p, h }, o) {
      // Sound sparks under whichever bell is at the top of its swing.
      if (y < 13.5) return;
      const s = Math.sin(TAU * p);
      const side = x < 7.5 ? s : -s;
      if (side > 0.6 && hash(x, y) > 0.5) {
        o.b = (side - 0.6) * (0.8 + h) * Math.pow(wave(p * 4 + hash(x, y, 2)), 4);
        o.color = 'gold';
      }
    },
  },

  gift: {
    motion: 'Ribbon lights up, bow sparkles',
    period: 3,
    calm: 0.2,
    pixel(c, { p, h }, o) {
      if (c.tag === 'ribbon' || c.tag === 'knot') {
        const d = (Math.abs(c.x - 7.5) + Math.abs(c.y - 3)) / 14;
        const k = Math.exp(-((((p - d) % 1) + 1) % 1) * (6 - 2 * h));
        o.b = 0.5 + 0.5 * k;
        o.w = 0.45 * k;
      } else if (c.tag === 'bow') {
        const s = Math.pow(wave(p * 3 + hash(Math.round(c.x), Math.round(c.y))), 10);
        o.b = 0.8 + 0.2 * s;
        o.w = s * 0.55;
        if (s > 0.7) o.color = 'gold';
      }
    },
    transform(_l, { p, h }) {
      if (h < 0.01) return null;
      return { dy: -1.2 * h * Math.pow(Math.abs(Math.sin(TAU * p * 2)), 2) };
    },
  },

  candle: {
    motion: 'Flame flickers naturally',
    period: 2,
    calm: 0.1,
    pixel(c, { p }, o) {
      const f = 0.85 + 0.15 * (0.5 * Math.sin(TAU * p * 7) + 0.3 * Math.sin(TAU * p * 11 + 1) + 0.2 * Math.sin(TAU * p * 3));
      if (c.tag === 'flame') {
        o.b = f;
        if (c.y < 0.6) o.b = f * 0.9;
      } else if (c.tag === 'core') {
        o.b = 1;
        o.w = 0.3;
      } else if (c.tag === 'candle' || c.tag === 'wax') {
        o.b = (1 - (c.y - 6) * 0.035) * (0.92 + 0.08 * f);
      }
    },
    transform(layer, { p, h }) {
      if (layer !== 'flame') return null;
      const n1 = Math.sin(TAU * p * 5) * 0.6 + Math.sin(TAU * p * 9 + 2) * 0.4;
      const n2 = Math.sin(TAU * p * 6 + 1) * 0.5 + Math.sin(TAU * p * 13) * 0.5;
      return {
        rot: 0.12 * n1,
        sy: 1 + 0.12 * n2 + 0.25 * h,
        sx: 1 - 0.05 * n2,
        px: 7,
        py: 4.6,
      };
    },
    ambient(x, y, { p, h }, o) {
      const d = Math.hypot(x - 7, y - 2.2);
      if (d < 4.2 && y < 5.5) {
        const f = 0.8 + 0.2 * Math.sin(TAU * p * 7);
        o.b = (1 - d / 4.2) * 0.22 * f * (1 + h);
        o.color = 'gold';
      }
    },
  },

  gingerbread: {
    motion: 'Eyes and buttons glow, gentle bounce',
    period: 2.8,
    calm: 0.5,
    pixel(c, { p, h }, o) {
      if (c.tag === 'eye') {
        const blink = 1 - smooth(0.9, 0.93, p) * (1 - smooth(0.95, 0.98, p));
        o.b = 0.15 + 0.85 * blink;
        o.w = 0.3 * blink;
      } else if (c.tag === 'button') {
        const k = (c.ch.charCodeAt(0) - 49) / 3;
        const g = Math.exp(-((((p * 2 - k) % 1) + 1) % 1) * 5);
        o.b = 0.45 + 0.55 * g;
        o.w = 0.35 * g * (1 + h);
      } else if (c.tag === 'icing') {
        o.b = 0.75 + 0.25 * wave(p * 2 + c.x * 0.05);
      }
    },
    transform(_l, { p, h }) {
      return { dy: -(0.55 + 0.9 * h) * Math.abs(Math.sin(TAU * p * 2)) };
    },
  },

  snowflake: {
    motion: 'Turns slowly, light runs its branches',
    period: 6.4,
    calm: 0.125,
    pixel(c, { p, h }, o) {
      if (c.tag === 'center') {
        o.b = 1;
        o.w = 0.3 + 0.3 * wave(p * 4);
        return;
      }
      const a = (Math.atan2(c.y - 7, c.x - 7) / TAU + 1) % 1;
      const beams = h > 0.3 ? 4 : 2;
      let d = 1;
      for (let k = 0; k < beams; k++) d = Math.min(d, cyc(a, p * 2 + k / beams));
      const g = Math.exp(-(d * d) / 0.006);
      const r = Math.hypot(c.x - 7, c.y - 7) / 7;
      const ripple = Math.exp(-((r - ((p * 4) % 1)) ** 2) / 0.01) * 0.3;
      o.b = 0.55 + 0.45 * Math.max(g, ripple);
      o.w = 0.55 * g;
    },
    transform(_l, { p }) {
      return { rot: p * (Math.PI / 2), px: 7, py: 7 };
    },
  },

  angel: {
    motion: 'Wings shimmer, the trumpet glows',
    period: 2.6,
    calm: 0.35,
    pixel(c, { p, h }, o) {
      if (c.tag === 'trumpet') {
        const g = wave(p * 2 - c.x * 0.08);
        o.b = 0.7 + 0.3 * g;
        o.w = 0.3 * g * (1 + h);
      } else if (c.tag === 'halo') {
        const g = wave(p);
        o.b = 0.65 + 0.35 * g;
        o.w = 0.2 * g;
      } else if (c.tag === 'wing') {
        const sh = wave(p * 2 - c.x * 0.12 - c.y * 0.06);
        o.b = 0.7 + 0.3 * sh;
        if (sh > 0.72) o.color = 'purple';
        o.w = 0.2 * sh;
      }
    },
    ambient(x, y, { p, h }, o) {
      const dx = x - 12.6;
      const dy = y - 3;
      if (dx < 0.4) return;
      const r = Math.hypot(dx, dy);
      const ang = Math.atan2(dy, dx);
      if (ang < -1.1 || ang > 1.1) return;
      let k = 0;
      for (let ring = 0; ring < 2; ring++) {
        const R = ((p * 2 + ring * 0.5) % 1) * 5.5;
        k = Math.max(k, Math.exp(-((r - R) ** 2) / 0.35) * (1 - R / 5.5));
      }
      if (hash(x, y) < 0.35 - 0.2 * h) return;
      o.b = k * (0.85 + 0.3 * h);
      o.color = hash(x, y, 5) > 0.6 ? 'snow' : 'gold';
    },
  },

  bow: {
    motion: 'Left and right loops light in turn',
    period: 2.4,
    calm: 0.25,
    hoverSpeed: 2,
    pixel(c, { p }, o) {
      if (c.tag === 'knot') {
        const g = Math.max(Math.exp(-Math.abs(p - 0) * 14), Math.exp(-Math.abs(p - 0.5) * 14), Math.exp(-Math.abs(p - 1) * 14));
        o.b = 0.75 + 0.25 * g;
        o.w = 0.4 * g;
        return;
      }
      const left = c.x < 7.5;
      const peak = left ? 0.25 : 0.75;
      const dist = Math.abs(c.x - 7.5) / 8;
      const g = Math.exp(-(cyc(p, peak + (dist - 0.5) * 0.15) ** 2) / 0.012);
      o.b = 0.4 + 0.6 * g;
      o.w = 0.3 * g;
    },
  },

  'snow-globe': {
    motion: 'Snow falls inside the glass',
    period: 3.6,
    calm: 0.3,
    pixel(c, { p, h }, o) {
      if (c.tag === 'glass') {
        // a glint travelling round the glass
        const a = (Math.atan2(c.y - 6.2, c.x - 7.5) / TAU + 1) % 1;
        const g = Math.exp(-(cyc(a, p) ** 2) / 0.004);
        o.b = 0.55 + 0.45 * g;
        o.w = 0.6 * g;
      } else if (c.tag === 'tree' || c.tag === 'gold') {
        o.b = 0.85 + 0.15 * wave(p * 2 + c.y * 0.1);
        if (c.tag === 'gold') o.w = 0.3 * wave(p * 3);
      } else if (c.tag === 'base') {
        o.b = 0.75 + 0.2 * wave(p - c.x * 0.05);
      }
      if (h > 0.01 && c.tag !== 'base') o.b *= 1 + 0.15 * h;
    },
    ambient(x, y, { p, h }, o) {
      if (Math.hypot(x - 7.5, y - 6.2) > 5.2 || y > 9.6) return;
      const col = Math.round(x);
      const lanes = h > 0.3 ? 2 : 1;
      let k = 0;
      for (let l = 0; l < lanes; l++) {
        if (hash(col, l, 5) < 0.35) continue;
        const fy = ((p * (1 + (col % 2)) + hash(col, 2, l)) % 1) * 10.5;
        k = Math.max(k, Math.max(0, 1 - Math.abs(y - fy) * 1.5));
      }
      if (k > 0.02) {
        o.b = k * 0.95;
        o.color = 'snow';
      }
    },
  },

  mitten: {
    motion: 'Snowflake pattern pulses gently',
    period: 3,
    calm: 0.15,
    pixel(c, { p, h }, o) {
      if (c.tag === 'flake') {
        const r = Math.hypot(c.x - 7, c.y - 6);
        const g = wave(p - r * 0.09);
        o.b = 0.4 + 0.6 * g;
        o.w = 0.3 * g;
        if (h > 0.3 && g > 0.8) o.color = 'ice';
      } else if (c.tag === 'dot') {
        const g = wave(p + 0.5);
        o.b = 0.3 + 0.7 * g;
      } else if (c.tag === 'cuff') {
        o.b = 0.85 + 0.1 * wave(p * 2 + c.x * 0.06);
      }
    },
    transform(_l, { p, h }) {
      if (h < 0.01) return null;
      return { rot: 0.14 * h * Math.sin(TAU * p * 2), px: 8, py: 14 };
    },
  },
};
