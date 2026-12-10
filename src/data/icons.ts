/**
 * Icon shape data.
 *
 * Every icon is authored on a 16 × 16 LED grid. Each character in a row maps,
 * through the icon's legend, to a palette colour, a brightness level and an
 * optional semantic tag the animation layer can target ("light", "berry", …).
 * "." is an unlit LED.
 *
 * Parts that move independently (a swinging bell, a flickering flame) live on
 * their own layer so the animation can transform them without distorting the
 * rest of the icon.
 *
 * Shape data only — colours live in palette.ts, motion in animations.ts.
 */
import type { ColorKey } from './palette';

export const GRID = 16;

export interface LegendEntry {
  color: ColorKey;
  /** Base brightness 0–1. Lower levels give depth / shading. */
  level?: number;
  tag?: string;
}

export interface IconLayer {
  id: string;
  rows: string[];
  /** Optional per-cell scalar (row-major, GRID×GRID), e.g. distance along a path. */
  meta?: number[];
}

export type IconId =
  | 'tree-decorated'
  | 'reindeer'
  | 'tree-minimal'
  | 'candy-cane'
  | 'santa-hat'
  | 'holly'
  | 'bauble'
  | 'stocking'
  | 'bells'
  | 'gift'
  | 'candle'
  | 'gingerbread'
  | 'snowflake'
  | 'angel'
  | 'bow'
  | 'mitten'
  | 'snow-globe';

export interface IconShape {
  id: IconId;
  name: string;
  legend: Record<string, LegendEntry>;
  layers: IconLayer[];
}

/* ------------------------------------------------------------------ helpers */

const EMPTY_ROW = '.'.repeat(GRID);

/** Moves artwork by whole cells (used to centre hand-drawn grids). */
function shift(rows: string[], dx: number, dy: number): string[] {
  const out: string[] = [];
  for (let y = 0; y < GRID; y++) {
    const sy = y - dy;
    const src = sy >= 0 && sy < rows.length ? rows[sy] : EMPTY_ROW;
    let row = '';
    for (let x = 0; x < GRID; x++) {
      const sx = x - dx;
      row += sx >= 0 && sx < GRID ? src[sx] ?? '.' : '.';
    }
    out.push(row);
  }
  return out;
}

/**
 * Splits one drawing into layers: characters listed for a layer go to that
 * layer, everything else stays on the first ("main") layer.
 */
function split(rows: string[], parts: Record<string, string>, mainId = 'main'): IconLayer[] {
  const pick = (keep: (ch: string) => boolean) =>
    rows.map((r) => [...r].map((ch) => (ch !== '.' && keep(ch) ? ch : '.')).join(''));
  const claimed = Object.values(parts).join('');
  return [
    { id: mainId, rows: pick((ch) => !claimed.includes(ch)) },
    ...Object.entries(parts).map(([id, chars]) => ({ id, rows: pick((ch) => chars.includes(ch)) })),
  ];
}

/** Keeps only the given columns (inclusive) of a drawing. */
function columns(rows: string[], from: number, to: number): string[] {
  return rows.map((r) => [...r].map((ch, x) => (x >= from && x <= to ? ch : '.')).join(''));
}

/** Left half (8 cols) mirrored into a full row. */
const mirror = (half: string) => half + [...half].reverse().join('');

/* -------------------------------------------------------- procedural shapes */

/** Candy cane: a stroked hook + shaft with diagonal stripes; meta = 0..1 along the path. */
function candyCane(): IconLayer {
  const cx = 7.6;
  const cy = 4.2;
  const r = 2.9;
  const pts: [number, number][] = [];
  const steps = 240;
  const a0 = Math.PI + 0.55;
  // Hook: from the curled tip, over the top, to the right side.
  for (let i = 0; i <= steps; i++) {
    const a = a0 - (a0 * i) / steps;
    pts.push([cx + r * Math.cos(a), cy - r * Math.sin(a)]);
  }
  // Shaft: straight down.
  const sx = cx + r;
  for (let i = 1; i <= steps; i++) pts.push([sx, cy + ((14.6 - cy) * i) / steps]);

  const len: number[] = [0];
  for (let i = 1; i < pts.length; i++)
    len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = len[len.length - 1];

  const rows: string[] = [];
  const meta: number[] = [];
  for (let y = 0; y < GRID; y++) {
    let row = '';
    for (let x = 0; x < GRID; x++) {
      let best = Infinity;
      let bi = 0;
      for (let i = 0; i < pts.length; i += 2) {
        const d = Math.hypot(x - pts[i][0], y - pts[i][1]);
        if (d < best) {
          best = d;
          bi = i;
        }
      }
      if (best <= 1.12) {
        const j = Math.min(bi + 1, pts.length - 1);
        const tx = pts[j][0] - pts[bi][0];
        const ty = pts[j][1] - pts[bi][1];
        const side = Math.sign(tx * (y - pts[bi][1]) - ty * (x - pts[bi][0])) * best;
        const stripe = Math.floor((len[bi] + side * 0.9) / 1.75) % 2 === 0;
        row += stripe ? 'R' : 'W';
        meta.push(len[bi] / total);
      } else {
        row += '.';
        meta.push(0);
      }
    }
    rows.push(row);
  }
  return { id: 'main', rows, meta };
}

/** Eight-armed snowflake with V-shaped branchlets on the four main arms. */
function snowflake(): string[] {
  const g = Array.from({ length: GRID }, () => Array<string>(GRID).fill('.'));
  const c = 7;
  const set = (x: number, y: number, ch: string) => {
    if (x >= 0 && y >= 0 && x < GRID && y < GRID) g[y][x] = ch;
  };
  const dirs: [number, number][] = [
    [0, -1], [1, 0], [0, 1], [-1, 0],
  ];
  for (const [dx, dy] of dirs) {
    for (let k = 1; k <= 6; k++) set(c + dx * k, c + dy * k, k === 6 ? 's' : 'S');
    // V branchlets pointing outward
    const px = -dy;
    const py = dx;
    for (const s of [1, -1]) {
      set(c + dx * 4 + px * s, c + dy * 4 + py * s, 'S');
      set(c + dx * 5 + px * s * 2, c + dy * 5 + py * s * 2, 's');
      set(c + dx * 2 + px * s, c + dy * 2 + py * s, 'b');
    }
  }
  for (const [dx, dy] of [
    [1, 1], [1, -1], [-1, 1], [-1, -1],
  ] as [number, number][]) {
    for (let k = 1; k <= 4; k++) set(c + dx * k, c + dy * k, k === 4 ? 's' : 'S');
  }
  set(c, c, 'C');
  return g.map((r) => r.join(''));
}


/** Snow globe: a glass sphere with a little tree on snow inside, on a purple base with a gold rim. */
function snowGlobe(): string[] {
  const rows: string[] = [];
  for (let y = 0; y < GRID; y++) {
    let row = '';
    for (let x = 0; x < GRID; x++) {
      const d = Math.hypot(x - 7.5, y - 6.2);
      let ch = '.';
      if (y >= 12) {
        const half = y === 12 ? 4 : y === 13 ? 5 : 6;
        if (Math.abs(x - 7.5) <= half) ch = y === 12 ? 'Y' : 'P';
      } else if (d > 5.6 && d <= 6.6) ch = 'g';
      else if (d <= 5.6) {
        if (y >= 10) ch = 'W'; // snow on the ground
        else if (y >= 5 && Math.abs(x - 7.5) <= (y - 4) * 0.55) ch = y === 5 ? 'Y' : 'T'; // little tree
        else if (y === 9 && Math.abs(x - 7.5) < 0.6) ch = 'n';
      }
      row += ch;
    }
    rows.push(row);
  }
  return rows;
}

/* --------------------------------------------------------------- the icons */

const decoratedTree: IconShape = {
  id: 'tree-decorated',
  name: 'Christmas Tree',
  legend: {
    Y: { color: 'gold', tag: 'star' },
    G: { color: 'green', tag: 'needle' },
    g: { color: 'green', level: 0.55, tag: 'needle' },
    R: { color: 'red', tag: 'light' },
    B: { color: 'ice', tag: 'light' },
    O: { color: 'gold', tag: 'light' },
    y: { color: 'brown', level: 0.6 },
  },
  layers: [
    {
      id: 'main',
      rows: [
        '.......Y........',
        '......YYY.......',
        '.......Y........',
        '......GGG.......',
        '.....GGRGg......',
        '....GOGGGBg.....',
        '.....GGGGg......',
        '....GGGOGGg.....',
        '...GBGGGGGRg....',
        '..GGGGRGGGGOg...',
        '....GGGBGGg.....',
        '...GOGGGGRGg....',
        '..GGGRGGGGGBg...',
        '.GBGGGGOGGGGRg..',
        '......yyy.......',
        '......yyy.......',
      ],
    },
  ],
};

const reindeer: IconShape = {
  id: 'reindeer',
  name: 'Reindeer',
  legend: {
    a: { color: 'gold', tag: 'antler' },
    n: { color: 'brown', tag: 'body' },
    e: { color: 'snow', level: 0.9, tag: 'eye' },
    N: { color: 'red', tag: 'nose' },
    W: { color: 'snow', level: 0.8, tag: 'body' },
    p: { color: 'brown', level: 0.85, tag: 'legA' },
    q: { color: 'brown', level: 0.85, tag: 'legB' },
  },
  layers: [
    {
      id: 'main',
      rows: [
        '................',
        '........a..a.a..',
        '........aa.aa...',
        '.........aaa....',
        '..........nnn...',
        '..........nennN.',
        '..........nnnn..',
        '.W.......nnn....',
        '..nnnnnnnnnn....',
        '..nnnnnnnnnn....',
        '...nnnnnnnn.....',
        '...p.q...p.q....',
        '...p.q...p.q....',
        '..p...q.p...q...',
        '................',
        '................',
      ],
    },
  ],
};

const minimalTree: IconShape = {
  id: 'tree-minimal',
  name: 'Snowy Tree',
  legend: {
    Y: { color: 'gold', tag: 'star' },
    G: { color: 'green', tag: 'outline' },
    W: { color: 'snow', tag: 'snow' },
    L: { color: 'gold', tag: 'light' },
    g: { color: 'brown', level: 0.55 },
  },
  layers: [
    {
      id: 'main',
      rows: [
        '.......Y........',
        '......YYY.......',
        '.......Y........',
        '......G.G.......',
        '.....G.L.G......',
        '....WGG.GGW.....',
        '.....G...G......',
        '....G.L.L.G.....',
        '...WGG...GGW....',
        '....G.....G.....',
        '...G.L.L.L.G....',
        '..G.........G...',
        '.WWGGGWWWGGGWW..',
        '......ggg.......',
        '......ggg.......',
        '................',
      ],
    },
  ],
};

const candyCaneIcon: IconShape = {
  id: 'candy-cane',
  name: 'Candy Cane',
  legend: {
    R: { color: 'red', tag: 'cane' },
    W: { color: 'snow', level: 0.9, tag: 'cane' },
  },
  layers: [candyCane()],
};

const santaHat: IconShape = {
  id: 'santa-hat',
  name: 'Santa Hat',
  legend: {
    R: { color: 'red', tag: 'hat' },
    r: { color: 'red', level: 0.6, tag: 'hat' },
    T: { color: 'snow', tag: 'trim' },
    P: { color: 'snow', tag: 'pom' },
  },
  layers: split(
    shift(
      [
        '................',
        '.....RRRR.......',
        '....RRRRRRR.....',
        '....rRRRRRRRR...',
        '...rRRRRRRRRRR..',
        '...rRRRRR...RRR.',
        '...rRRRRR....RR.',
        '..rRRRRRR...PPP.',
        '..rRRRRRRR..PPP.',
        '..rRRRRRRR..PPP.',
        '.TTTTTTTTTTT....',
        '.TTTTTTTTTTT....',
        '.TTTTTTTTTTT....',
      ],
      0,
      1,
    ),
    { pom: 'P' },
    'hat',
  ),
};

const holly: IconShape = {
  id: 'holly',
  name: 'Holly',
  legend: {
    G: { color: 'green', tag: 'leaf' },
    g: { color: 'green', level: 0.5, tag: 'vein' },
    '1': { color: 'red', tag: 'berry' },
    '2': { color: 'red', tag: 'berry' },
    '3': { color: 'red', tag: 'berry' },
  },
  layers: [
    {
      id: 'main',
      rows: [
        '................',
        '................',
        '.......33.......',
        '.......33.......',
        '.....11..22.....',
        '.....11..22.....',
        mirror('......Gg'),
        mirror('....GGgG'),
        mirror('..G.GgGG'),
        mirror('..GGgGGG'),
        mirror('.GGgGGG.'),
        mirror('GGgGGG..'),
        mirror('.gGGG...'),
        mirror('gG......'),
        '................',
        '................',
      ],
    },
  ],
};

const bauble: IconShape = {
  id: 'bauble',
  name: 'Ornament',
  legend: {
    k: { color: 'gold', level: 0.55, tag: 'hook' },
    Y: { color: 'gold', tag: 'cap' },
    R: { color: 'red', tag: 'ball' },
    r: { color: 'red', level: 0.55, tag: 'ball' },
    O: { color: 'gold', tag: 'band' },
    o: { color: 'gold', level: 0.45, tag: 'band' },
  },
  layers: [
    {
      id: 'ball',
      rows: [
        '.......kk.......',
        '......k..k......',
        '......YYYY......',
        '.....RRRRRR.....',
        '...RRRRRRRRRR...',
        '..RRRRRRRRRRRR..',
        '..RRRRRRRRRRRR..',
        '.RRRRRRRRRRRRRR.',
        '.OoOoOoOoOoOoOo.',
        '.RRRRRRRRRRRRRR.',
        '.rRRRRRRRRRRRRr.',
        '..rRRRRRRRRRRr..',
        '..rrRRRRRRRRrr..',
        '...rrRRRRRRrr...',
        '.....rrrrrr.....',
        '................',
      ],
    },
  ],
};

const stocking: IconShape = {
  id: 'stocking',
  name: 'Stocking',
  legend: {
    W: { color: 'snow', tag: 'cuff' },
    R: { color: 'red', tag: 'body' },
    G: { color: 'green', tag: 'patch' },
  },
  layers: [
    {
      id: 'main',
      rows: shift(
        [
          '......WWWWWWWW..',
          '......WWWWWWWW..',
          '......WWWWWWWW..',
          '.......RRRRRR...',
          '.......RRRRRR...',
          '.......RRRRRR...',
          '.......RRRRRR...',
          '.......RRRRRR...',
          '......RRRRRRR...',
          '.....RRRRRRRR...',
          '...RRRRRRRRGG...',
          '..GRRRRRRRRGG...',
          '..GGRRRRRRRG....',
          '...GGRRRRRR.....',
        ],
        0,
        1,
      ),
    },
  ],
};

const bellRows = ['...YY...', '..YYYY..', '.YYYYYY.', '.hYYYYY.', '.hYYYYY.', '.YYYYYY.', 'YYYYYYYY', '...cc...'];
const bellsDrawing = shift(
  [
    '....RRR..RRR....',
    '.....RRKKRR.....',
    '....RRR..RRR....',
    '...r........r...',
    ...bellRows.map((b) => b + [...b].reverse().join('')),
  ],
  0,
  2,
);
const bells: IconShape = {
  id: 'bells',
  name: 'Bells',
  legend: {
    Y: { color: 'gold', tag: 'bell' },
    h: { color: 'snow', level: 0.85, tag: 'shine' },
    c: { color: 'gold', level: 0.6, tag: 'clapper' },
    R: { color: 'red', tag: 'bow' },
    K: { color: 'red', level: 0.7, tag: 'bow' },
    r: { color: 'red', level: 0.8, tag: 'ribbon' },
  },
  layers: [
    { id: 'left', rows: columns(split(bellsDrawing, { bow: 'RK' })[0].rows, 0, 7) },
    { id: 'right', rows: columns(split(bellsDrawing, { bow: 'RK' })[0].rows, 8, 15) },
    split(bellsDrawing, { bow: 'RK' })[1],
  ],
};

const gift: IconShape = {
  id: 'gift',
  name: 'Gift Box',
  legend: {
    R: { color: 'red', tag: 'bow' },
    K: { color: 'red', level: 0.75, tag: 'knot' },
    b: { color: 'red', tag: 'ribbon' },
    G: { color: 'green', tag: 'box' },
    g: { color: 'green', level: 0.55, tag: 'box' },
  },
  layers: [
    {
      id: 'main',
      rows: shift(
        [
          '....RRR..RRR....',
          '...R...KK...R...',
          '....RRRKKRRR....',
          '.GGGGGGbbGGGGGG.',
          '.GGGGGGbbGGGGGG.',
          '.ggggggbbgggggg.',
          '..GGGGGbbGGGGG..',
          '..GGGGGbbGGGGG..',
          '..GGGGGbbGGGGG..',
          '..bbbbbbbbbbbb..',
          '..GGGGGbbGGGGG..',
          '..GGGGGbbGGGGG..',
          '..gggggbbggggg..',
        ],
        0,
        2,
      ),
    },
  ],
};

const candle: IconShape = {
  id: 'candle',
  name: 'Candle',
  legend: {
    F: { color: 'gold', tag: 'flame' },
    C: { color: 'snow', tag: 'core' },
    k: { color: 'brown', level: 0.5, tag: 'wick' },
    W: { color: 'snow', level: 0.85, tag: 'wax' },
    R: { color: 'red', tag: 'candle' },
    r: { color: 'red', level: 0.6, tag: 'candle' },
    G: { color: 'green', tag: 'leaf' },
    y: { color: 'gold', level: 0.45, tag: 'dish' },
  },
  layers: split(
    [
      '.......F........',
      '......FFF.......',
      '......FCF.......',
      '......FCF.......',
      '.......F........',
      '.......k........',
      '.....WWWWW......',
      '.....RWRRr......',
      '.....RWRRr......',
      '.....RRRRr......',
      '.....RRRRr......',
      '.....RRRRr......',
      '...GGRRRRrGG....',
      '..yyyyyyyyyyy...',
      '....yyyyyyy.....',
      '................',
    ],
    { flame: 'FC' },
  ),
};

const gingerbread: IconShape = {
  id: 'gingerbread',
  name: 'Gingerbread Man',
  legend: {
    n: { color: 'brown', tag: 'body' },
    e: { color: 'snow', tag: 'eye' },
    m: { color: 'snow', level: 0.75, tag: 'smile' },
    i: { color: 'snow', level: 0.8, tag: 'icing' },
    '1': { color: 'red', tag: 'button' },
    '2': { color: 'green', tag: 'button' },
    '3': { color: 'red', tag: 'button' },
  },
  layers: [
    {
      id: 'main',
      rows: [
        '......nnnn......',
        '.....nnnnnn.....',
        '.....nennen.....',
        '.....nnnnnn.....',
        '.....nmnnmn.....',
        '......nmmn......',
        '..nnnnnnnnnnnn..',
        '.innnnn11nnnnni.',
        '.....nnnnnn.....',
        '.....nn22nn.....',
        '.....nnnnnn.....',
        '.....nn33nn.....',
        '....nnnnnnnn....',
        '...nnnn..nnnn...',
        '..iiii....iiii..',
        '................',
      ],
    },
  ],
};

const snowflakeIcon: IconShape = {
  id: 'snowflake',
  name: 'Snowflake',
  legend: {
    S: { color: 'ice', tag: 'arm' },
    s: { color: 'snow', level: 0.9, tag: 'arm' },
    b: { color: 'ice', level: 0.6, tag: 'arm' },
    C: { color: 'snow', tag: 'center' },
  },
  layers: [{ id: 'main', rows: snowflake() }],
};

const angel: IconShape = {
  id: 'angel',
  name: 'Angel',
  legend: {
    a: { color: 'gold', level: 0.8, tag: 'halo' },
    H: { color: 'gold', tag: 'hair' },
    f: { color: 'snow', level: 0.7, tag: 'skin' },
    t: { color: 'gold', tag: 'trumpet' },
    T: { color: 'gold', tag: 'trumpet' },
    W: { color: 'snow', tag: 'wing' },
    D: { color: 'ice', tag: 'dress' },
    d: { color: 'gold', level: 0.6, tag: 'hem' },
  },
  layers: [
    {
      id: 'main',
      rows: [
        '....aaa.........',
        '...HHHHH....T...',
        '...HHfff...TT...',
        '..WHHffftttTTT..',
        '.WWWHHffff.TT...',
        'WWWWWDDDD...T...',
        'WWWWDDDDDD......',
        '.WWWDDDDDD......',
        '..WWDDDDDDD.....',
        '...WDDDDDDD.....',
        '....DDDDDDDD....',
        '....DDDDDDDD....',
        '...DDDDDDDDDD...',
        '...DDDDDDDDDD...',
        '...dddddddddd...',
        '................',
      ],
    },
  ],
};

const bow: IconShape = {
  id: 'bow',
  name: 'Bow',
  legend: {
    R: { color: 'red', tag: 'loop' },
    r: { color: 'red', level: 0.5, tag: 'inner' },
    K: { color: 'gold', tag: 'knot' },
  },
  layers: [
    {
      id: 'main',
      rows: shift(
        [
          '.RRR........RRR.',
          'RRRRRR....RRRRRR',
          'RRrrRRR..RRRrrRR',
          'RRrrrRRKKRRrrrRR',
          'RRrrRRRKKRRRrrRR',
          'RRRRRR.KK.RRRRRR',
          '.RRR..RKKR..RRR.',
          '.....RR..RR.....',
          '....RR....RR....',
          '...RR......RR...',
          '..RR........RR..',
          '..R.R......R.R..',
        ],
        0,
        2,
      ),
    },
  ],
};

const mitten: IconShape = {
  id: 'mitten',
  name: 'Mitten',
  legend: {
    R: { color: 'red', tag: 'body' },
    S: { color: 'snow', tag: 'flake' },
    s: { color: 'snow', level: 0.8, tag: 'dot' },
    T: { color: 'snow', level: 0.9, tag: 'cuff' },
  },
  layers: [
    {
      id: 'main',
      rows: shift(
        [
          '................',
          '.....RRRRR......',
          '....RRRRRRR.....',
          '...RRRSRSRSR....',
          'RR.RRRRSSSRR....',
          'RRRRRRSSSSSR....',
          'RRRRRRRSSSRR....',
          '.RRRRRSRSRSR....',
          '..RRRRRRRRRR....',
          '...RsRRRRRsR....',
          '...RRRRRRRRR....',
          '..TTTTTTTTTTT...',
          '..TTTTTTTTTTT...',
          '..TTTTTTTTTTT...',
        ],
        1,
        1,
      ),
    },
  ],
};


const snowGlobeIcon: IconShape = {
  id: 'snow-globe',
  name: 'Snow Globe',
  legend: {
    g: { color: 'ice', level: 0.75, tag: 'glass' },
    W: { color: 'snow', level: 0.85, tag: 'ground' },
    T: { color: 'green', tag: 'tree' },
    Y: { color: 'gold', tag: 'gold' },
    n: { color: 'brown', tag: 'trunk' },
    P: { color: 'purple', tag: 'base' },
  },
  layers: [{ id: 'main', rows: snowGlobe() }],
};

/** The 16 icons shown, in tree order (the brief's list). */
export const ICONS: IconShape[] = [
  decoratedTree,
  reindeer,
  minimalTree,
  candyCaneIcon,
  santaHat,
  holly,
  bauble,
  stocking,
  bells,
  gift,
  candle,
  gingerbread,
  snowflakeIcon,
  angel,
  bow,
  snowGlobeIcon,
];

/** Every shape, including ones not shown in the current set (the mitten). */
const ALL_SHAPES: IconShape[] = [...ICONS, mitten];

export const ICON_BY_ID = Object.fromEntries(ALL_SHAPES.map((i) => [i.id, i])) as Record<IconId, IconShape>;
