/**
 * Turns authored icon shapes into renderable LED cells, at 1× (16×16) or 2×
 * (32×32, upscaled with the Scale2x pixel-art algorithm so diagonals and
 * curves gain real resolution in the large preview instead of chunky blocks).
 */
import { GRID, ICON_BY_ID, type IconId, type IconLayer, type IconShape, type LegendEntry } from '../data/icons';
import { RGB_OF, type ColorKey, type RGB } from '../data/palette';

export interface Cell {
  /** Index in the n×n grid. */
  i: number;
  /** Position in 16-grid units (cell centres), identical at every scale. */
  x: number;
  y: number;
  ch: string;
  color: ColorKey;
  rgb: RGB;
  level: number;
  tag: string;
  /** Order of this cell's source pixel within its tag group (row-major), and group size. */
  idx: number;
  count: number;
  /** Character-group order: e.g. holly berry "1","2","3". */
  group: number;
  meta: number;
  /** On the outline of the whole drawing. Stroke mode lights only these. */
  edge: boolean;
}

export interface CompiledLayer {
  id: string;
  cells: Cell[];
}

export interface CompiledIcon {
  shape: IconShape;
  n: number;
  scale: number;
  layers: CompiledLayer[];
  /** Cell-centre coordinates (16-grid units) for every grid position: [x0,y0,x1,y1,…]. */
  coords: Float32Array;
}

function scale2x(rows: string[]): string[] {
  const n = rows.length;
  const at = (x: number, y: number) => rows[Math.min(n - 1, Math.max(0, y))][Math.min(n - 1, Math.max(0, x))];
  const out: string[][] = Array.from({ length: n * 2 }, () => Array<string>(n * 2).fill('.'));
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const P = at(x, y);
      const A = at(x, y - 1);
      const B = at(x + 1, y);
      const C = at(x - 1, y);
      const D = at(x, y + 1);
      out[y * 2][x * 2] = C === A && C !== D && A !== B ? A : P;
      out[y * 2][x * 2 + 1] = A === B && A !== C && B !== D ? B : P;
      out[y * 2 + 1][x * 2] = D === C && D !== B && C !== A ? C : P;
      out[y * 2 + 1][x * 2 + 1] = B === D && B !== A && D !== C ? D : P;
    }
  }
  return out.map((r) => r.join(''));
}

/** Unlit rows of LEDs kept on every side of the 16×16 drawing, so each icon sits centred with a border of dots. */
export const MARGIN = 2;

const pad = (rows: string[]) => {
  const blank = '.'.repeat(GRID + 2 * MARGIN);
  const side = '.'.repeat(MARGIN);
  return [...Array(MARGIN).fill(blank), ...rows.map((r) => side + r + side), ...Array(MARGIN).fill(blank)];
};

const cache = new Map<string, CompiledIcon>();

export function compileIcon(id: IconId, scale: 1 | 2): CompiledIcon {
  const key = `${id}@${scale}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const shape = ICON_BY_ID[id];
  const n = (GRID + 2 * MARGIN) * scale;

  // Tag indices are computed on the 16-grid so groups behave the same at every scale.
  const tagOrder = new Map<string, number>(); // "layer:x,y" -> idx
  const tagCount = new Map<string, number>();
  const groupChars = Object.keys(shape.legend);
  for (const layer of shape.layers) {
    layer.rows.forEach((row, y) => {
      if (row.length !== GRID) throw new Error(`${id}/${layer.id}: row ${y} has ${row.length} cells`);
      [...row].forEach((ch, x) => {
        if (ch === '.') return;
        const entry = shape.legend[ch];
        if (!entry) throw new Error(`${id}: no legend entry for "${ch}"`);
        const tag = entry.tag ?? ch;
        const c = tagCount.get(tag) ?? 0;
        tagOrder.set(`${layer.id}:${x},${y}`, c);
        tagCount.set(tag, c + 1);
      });
    });
    if (layer.rows.length !== GRID) throw new Error(`${id}/${layer.id}: ${layer.rows.length} rows`);
  }

  // Cell centres in the drawing's own 16-grid units (the margin lies at -2..-1 and 16..17), so animations are unchanged.
  const toUnit = (X: number) => (X + 0.5) / scale - 0.5 - MARGIN;

  // The whole drawing (every layer) at this scale: stroke mode outlines its silhouette.
  const scaledLayers = shape.layers.map((l) => (scale === 2 ? scale2x(pad(l.rows)) : pad(l.rows)));
  const filled = (X: number, Y: number) => scaledLayers.some((r) => (r[Y]?.[X] ?? '.') !== '.');

  const layers: CompiledLayer[] = shape.layers.map((layer: IconLayer) => {
    const padded = pad(layer.rows);
    const rows = scale === 2 ? scale2x(padded) : padded;
    const cells: Cell[] = [];
    for (let Y = 0; Y < n; Y++) {
      for (let X = 0; X < n; X++) {
        const ch = rows[Y][X];
        if (ch === '.') continue;
        const entry: LegendEntry = shape.legend[ch];
        const sx = Math.floor(X / scale) - MARGIN;
        const sy = Math.floor(Y / scale) - MARGIN;
        // Scale2x may borrow a neighbour's character; find the source cell that owns it.
        let ox = sx;
        let oy = sy;
        if (layer.rows[sy][sx] !== ch) {
          for (const [dx, dy] of [[0, -1], [1, 0], [-1, 0], [0, 1]]) {
            if (layer.rows[sy + dy]?.[sx + dx] === ch) {
              ox = sx + dx;
              oy = sy + dy;
              break;
            }
          }
        }
        const tag = entry.tag ?? ch;
        cells.push({
          i: Y * n + X,
          x: toUnit(X),
          y: toUnit(Y),
          ch,
          color: entry.color,
          rgb: RGB_OF[entry.color],
          level: entry.level ?? 1,
          tag,
          idx: tagOrder.get(`${layer.id}:${ox},${oy}`) ?? 0,
          count: tagCount.get(tag) ?? 1,
          group: groupChars.indexOf(ch),
          meta: layer.meta?.[oy * GRID + ox] ?? 0,
          // On the silhouette's outline: some neighbour (8 directions) is outside the drawing.
          edge: [[0, -1], [1, 0], [-1, 0], [0, 1], [1, 1], [1, -1], [-1, 1], [-1, -1]].some(([dx, dy]) => !filled(X + dx, Y + dy)),
        });
      }
    }
    return { id: layer.id, cells };
  });

  const coords = new Float32Array(n * n * 2);
  for (let Y = 0; Y < n; Y++)
    for (let X = 0; X < n; X++) {
      coords[(Y * n + X) * 2] = toUnit(X);
      coords[(Y * n + X) * 2 + 1] = toUnit(Y);
    }

  const compiled = { shape, n, scale, layers, coords };
  cache.set(key, compiled);
  return compiled;
}
