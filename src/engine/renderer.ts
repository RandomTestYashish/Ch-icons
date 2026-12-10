/**
 * LED dot-matrix renderer.
 *
 * Per frame: evaluate each layer's cells through the icon's animation config,
 * composite layers (with optional sub-pixel transforms sampled bilinearly, so
 * swinging parts move smoothly across fixed LEDs), add ambient light, then draw
 * a soft glow pass and crisp circular LEDs on a canvas.
 */
import { ANIMATIONS, type AnimCtx, type IconAnimation, type PixelOut, type Transform } from '../data/animations';
import type { IconId } from '../data/icons';
import { RGB_OF, UI, hexToRgb } from '../data/palette';
import { MARGIN, compileIcon, type CompiledIcon } from './compile';

const OFF = hexToRgb(UI.dotOff);
/** Light theme: white LED panel with pale unlit dots. */
const OFF_LIGHT_HEX = '#e2e1db';
const OFF_LIGHT = hexToRgb(OFF_LIGHT_HEX);
/** White LEDs would vanish on a white panel; in the light theme they light up in a cool grey. */
const WHITE_ON_LIGHT: [number, number, number] = [0.6, 0.64, 0.73];

export interface RenderOptions {
  brightness: number;
  /** Seconds since the icon powered on (drives the top-to-bottom reveal); Infinity = done. */
  intro: number;
  /** White LEDs only. */
  mono?: boolean;
  /** Light theme: pale panel, LEDs drawn as colour on white. */
  light?: boolean;
  /** Light only the outlines. */
  stroke?: boolean;
}

let filterSupported: boolean | null = null;
function supportsFilter(ctx: CanvasRenderingContext2D) {
  if (filterSupported === null) {
    try {
      ctx.filter = 'blur(2px)';
      filterSupported = ctx.filter === 'blur(2px)';
      ctx.filter = 'none';
    } catch {
      filterSupported = false;
    }
  }
  return filterSupported;
}

export class DotMatrixRenderer {
  readonly icon: CompiledIcon;
  readonly anim: IconAnimation;
  private ctx: CanvasRenderingContext2D;
  private layerBuf: Float32Array[];
  private out: Float32Array;
  private glow: HTMLCanvasElement;
  private glowCtx: CanvasRenderingContext2D;
  private glowImg: ImageData;
  private bg: HTMLCanvasElement | null = null;
  private bgLight = false;
  private px = 0; // device pixels per LED
  private po: PixelOut = { b: 1, w: 0 };

  constructor(private canvas: HTMLCanvasElement, id: IconId, scale: 1 | 2) {
    this.icon = compileIcon(id, scale);
    this.anim = ANIMATIONS[id];
    const n = this.icon.n;
    this.ctx = canvas.getContext('2d')!;
    this.layerBuf = this.icon.layers.map(() => new Float32Array(n * n * 4));
    this.out = new Float32Array(n * n * 4);
    this.glow = document.createElement('canvas');
    this.glow.width = n;
    this.glow.height = n;
    this.glowCtx = this.glow.getContext('2d')!;
    this.glowImg = this.glowCtx.createImageData(n, n);
  }

  /** Sizes the canvas to `cssSize` CSS pixels square; `oversample` draws extra pixels so it stays sharp when scaled up. */
  resize(cssSize: number, oversample = 1) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2) * oversample;
    const n = this.icon.n;
    const px = Math.max(1, (cssSize * dpr) / n);
    if (Math.abs(px - this.px) < 0.01) return;
    this.px = px;
    this.canvas.width = Math.round(px * n);
    this.canvas.height = Math.round(px * n);
    this.canvas.style.width = `${cssSize}px`;
    this.canvas.style.height = `${cssSize}px`;
    this.bg = null;
  }

  private background(light: boolean) {
    if (this.bg && this.bgLight === light) return this.bg;
    this.bgLight = light;
    const c = document.createElement('canvas');
    c.width = this.canvas.width;
    c.height = this.canvas.height;
    const g = c.getContext('2d')!;
    const n = this.icon.n;
    const r = this.px * 0.34;
    g.fillStyle = light ? OFF_LIGHT_HEX : UI.dotOff;
    g.beginPath();
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const cx = (x + 0.5) * this.px;
        const cy = (y + 0.5) * this.px;
        g.moveTo(cx + r, cy);
        g.arc(cx, cy, r, 0, Math.PI * 2);
      }
    g.fill();
    this.bg = c;
    return c;
  }

  private stroke = false;

  private evalLayers(actx: AnimCtx) {
    const { anim } = this;
    const o = this.po;
    this.icon.layers.forEach((layer, li) => {
      const buf = this.layerBuf[li];
      buf.fill(0);
      for (const c of layer.cells) {
        if (this.stroke && !c.edge) continue;
        o.b = 1;
        o.w = 0;
        o.color = undefined;
        anim.pixel?.(c, actx, o);
        const rgb = o.color ? RGB_OF[o.color] : c.rgb;
        const k = Math.max(0, c.level * o.b);
        const w = Math.min(1, Math.max(0, o.w));
        const j = c.i * 4;
        buf[j] = (rgb[0] + (1 - rgb[0]) * w) * k;
        buf[j + 1] = (rgb[1] + (1 - rgb[1]) * w) * k;
        buf[j + 2] = (rgb[2] + (1 - rgb[2]) * w) * k;
        buf[j + 3] = Math.min(1, k * 1.4);
      }
    });
  }

  private composite(actx: AnimCtx) {
    const { n, scale } = this.icon;
    const out = this.out;
    out.fill(0);
    this.icon.layers.forEach((layer, li) => {
      const src = this.layerBuf[li];
      const t: Transform | null = this.anim.transform?.(layer.id, actx) ?? null;
      if (!t) {
        for (let i = 0; i < n * n; i++) this.over(out, i * 4, src[i * 4], src[i * 4 + 1], src[i * 4 + 2], src[i * 4 + 3]);
        return;
      }
      // Inverse-map each destination LED into the layer and sample bilinearly.
      const s = scale;
      const px = ((t.px ?? 7.5) + MARGIN + 0.5) * s - 0.5;
      const py = ((t.py ?? 7.5) + MARGIN + 0.5) * s - 0.5;
      const cos = Math.cos(-(t.rot ?? 0));
      const sin = Math.sin(-(t.rot ?? 0));
      const isx = 1 / (t.sx ?? 1);
      const isy = 1 / (t.sy ?? 1);
      const dx = (t.dx ?? 0) * s;
      const dy = (t.dy ?? 0) * s;
      for (let Y = 0; Y < n; Y++) {
        for (let X = 0; X < n; X++) {
          const ux = X - px - dx;
          const uy = Y - py - dy;
          const sx = (ux * cos - uy * sin) * isx + px;
          const sy = (ux * sin + uy * cos) * isy + py;
          const x0 = Math.floor(sx);
          const y0 = Math.floor(sy);
          const fx = sx - x0;
          const fy = sy - y0;
          let r = 0, g = 0, b = 0, a = 0;
          for (let k = 0; k < 4; k++) {
            const xx = x0 + (k & 1);
            const yy = y0 + (k >> 1);
            if (xx < 0 || yy < 0 || xx >= n || yy >= n) continue;
            const wgt = ((k & 1) ? fx : 1 - fx) * ((k >> 1) ? fy : 1 - fy);
            const j = (yy * n + xx) * 4;
            r += src[j] * wgt;
            g += src[j + 1] * wgt;
            b += src[j + 2] * wgt;
            a += src[j + 3] * wgt;
          }
          if (a > 0.001) this.over(out, (Y * n + X) * 4, r, g, b, a);
        }
      }
    });
  }

  private over(out: Float32Array, j: number, r: number, g: number, b: number, a: number) {
    const ia = 1 - Math.min(1, a);
    out[j] = r + out[j] * ia;
    out[j + 1] = g + out[j + 1] * ia;
    out[j + 2] = b + out[j + 2] * ia;
    out[j + 3] = Math.min(1, a + out[j + 3] * ia);
  }

  private ambient(actx: AnimCtx) {
    const amb = this.anim.ambient;
    if (!amb) return;
    const { n, coords } = this.icon;
    const o = this.po;
    for (let i = 0; i < n * n; i++) {
      const j = i * 4;
      if (this.out[j + 3] > 0.5) continue;
      const cx = coords[i * 2];
      const cy = coords[i * 2 + 1];
      if (cx < -0.5 || cy < -0.5 || cx > 15.5 || cy > 15.5) continue; // keep the unlit border clear
      o.b = 0;
      o.w = 0;
      o.color = undefined;
      amb(cx, cy, actx, o);
      if (o.b <= 0.003 || !o.color) continue;
      const rgb = RGB_OF[o.color];
      const k = Math.min(1, o.b);
      this.out[j] += rgb[0] * k;
      this.out[j + 1] += rgb[1] * k;
      this.out[j + 2] += rgb[2] * k;
      this.out[j + 3] = Math.min(1, this.out[j + 3] + k);
    }
  }

  render(actx: AnimCtx, opts: RenderOptions) {
    if (!this.px) return;
    this.stroke = !!opts.stroke;
    this.evalLayers(actx);
    this.composite(actx);
    this.ambient(actx);

    const { n, coords } = this.icon;
    const out = this.out;
    const bright = opts.brightness;

    // Black and white: each LED keeps its brightness, lit in white.
    if (opts.mono) {
      for (let i = 0; i < n * n; i++) {
        const j = i * 4;
        const v = Math.min(1, (0.3 * out[j] + 0.59 * out[j + 1] + 0.11 * out[j + 2]) * 1.4);
        out[j] = out[j + 1] = out[j + 2] = v;
      }
    }

    // Power-on reveal, sweeping top to bottom.
    if (opts.intro < 2) {
      for (let i = 0; i < n * n; i++) {
        const v = (coords[i * 2 + 1] + MARGIN) / (16 + 2 * MARGIN);
        const k = Math.min(1, Math.max(0, (opts.intro * 1.8 - v * 0.9) / 0.35));
        const j = i * 4;
        out[j] *= k;
        out[j + 1] *= k;
        out[j + 2] *= k;
        out[j + 3] *= k;
      }
    }

    const ctx = this.ctx;
    const W = this.canvas.width;
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, W, W);

    if (opts.light) {
      this.drawLight(out, bright, !!opts.mono);
      return;
    }

    // Glow pass: the frame as a tiny image, blurred and added over the LEDs' area.
    const img = this.glowImg.data;
    for (let i = 0; i < n * n; i++) {
      const j = i * 4;
      img[j] = Math.min(255, out[j] * bright * 255);
      img[j + 1] = Math.min(255, out[j + 1] * bright * 255);
      img[j + 2] = Math.min(255, out[j + 2] * bright * 255);
      img[j + 3] = 255;
    }
    this.glowCtx.putImageData(this.glowImg, 0, 0);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.imageSmoothingEnabled = true;
    if (supportsFilter(ctx)) {
      ctx.filter = `blur(${this.px * 0.9}px)`;
      ctx.globalAlpha = Math.min(1, 0.55 * bright);
    } else {
      ctx.globalAlpha = Math.min(1, 0.22 * bright);
    }
    ctx.drawImage(this.glow, 0, 0, W, W);
    ctx.restore();

    ctx.drawImage(this.background(false), 0, 0);

    // LEDs.
    const r = this.px * 0.34;
    for (let i = 0; i < n * n; i++) {
      const j = i * 4;
      const a = out[j + 3];
      if (a < 0.02) continue;
      const ia = 1 - a;
      const R = Math.min(1, OFF[0] * ia + out[j] * bright);
      const G = Math.min(1, OFF[1] * ia + out[j + 1] * bright);
      const B = Math.min(1, OFF[2] * ia + out[j + 2] * bright);
      const X = ((i % n) + 0.5) * this.px;
      const Y = (Math.floor(i / n) + 0.5) * this.px;
      ctx.fillStyle = `rgb(${(R * 255) | 0},${(G * 255) | 0},${(B * 255) | 0})`;
      ctx.beginPath();
      ctx.arc(X, Y, r, 0, Math.PI * 2);
      ctx.fill();
      // Hot LED core.
      const lum = 0.3 * R + 0.59 * G + 0.11 * B;
      if (lum > 0.45) {
        const m = Math.min(0.55, (lum - 0.45) * 1.2);
        ctx.fillStyle = `rgba(255,255,255,${m.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(X, Y, r * 0.45, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  /** Light theme: pale dots on a white panel; lit LEDs keep their colours (white ones turn cool grey). */
  private drawLight(out: Float32Array, bright: number, mono: boolean) {
    const { n } = this.icon;
    const ctx = this.ctx;
    const W = this.canvas.width;
    const img = this.glowImg.data;
    const col = (j: number): [number, number, number, number] => {
      const a = Math.min(1, out[j + 3] * bright);
      if (a < 0.02) return [0, 0, 0, 0];
      const d = Math.max(out[j + 3], 0.001);
      let r = Math.min(1, out[j] / d), g = Math.min(1, out[j + 1] / d), b = Math.min(1, out[j + 2] / d);
      if (mono) [r, g, b] = [0.12, 0.12, 0.14];
      else if (Math.min(r, g, b) > 0.82) [r, g, b] = WHITE_ON_LIGHT;
      return [r, g, b, a];
    };

    // soft coloured halo
    for (let i = 0; i < n * n; i++) {
      const [r, g, b, a] = col(i * 4);
      const j = i * 4;
      img[j] = r * 255; img[j + 1] = g * 255; img[j + 2] = b * 255; img[j + 3] = a * 255;
    }
    this.glowCtx.putImageData(this.glowImg, 0, 0);
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    if (supportsFilter(ctx)) ctx.filter = `blur(${this.px * 0.9}px)`;
    ctx.globalAlpha = 0.28;
    ctx.drawImage(this.glow, 0, 0, W, W);
    ctx.restore();

    ctx.drawImage(this.background(true), 0, 0);
    const rad = this.px * 0.34;
    for (let i = 0; i < n * n; i++) {
      const [r, g, b, a] = col(i * 4);
      if (a < 0.02) continue;
      const R = OFF_LIGHT[0] * (1 - a) + r * a;
      const G = OFF_LIGHT[1] * (1 - a) + g * a;
      const B = OFF_LIGHT[2] * (1 - a) + b * a;
      ctx.fillStyle = `rgb(${(R * 255) | 0},${(G * 255) | 0},${(B * 255) | 0})`;
      ctx.beginPath();
      ctx.arc(((i % n) + 0.5) * this.px, (Math.floor(i / n) + 0.5) * this.px, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
