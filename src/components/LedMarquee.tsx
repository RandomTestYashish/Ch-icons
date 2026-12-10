import { useEffect, useRef } from 'react';
import { settings } from '../state/settings';

/**
 * An LED ticker sign: text in a 5×7 dot font scrolling from right to left in a loop, letters lit in
 * Christmas red, green and gold with a soft glow, on a strip of faint unlit dots.
 */
const FONT: Record<string, string[]> = {
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  ' ': ['000', '000', '000', '000', '000', '000', '000'],
  // a small snowflake between the phrases
  '*': ['0010100', '1001001', '0101010', '0011100', '0101010', '1001001', '0010100'],
};

const ROWS = 7;
const PAD = 1; // unlit rows above and below the letters
const COLORS = ['#FF244F', '#00E676', '#FFC247', '#35DFFF'];
const SNOW = '#A855F7';

/** The phrase as lit columns: each column is ROWS booleans plus a colour. */
function build(text: string) {
  const cols: { on: boolean[]; color: string }[] = [];
  let letter = 0;
  for (const ch of text) {
    const g = FONT[ch] ?? FONT[' '];
    const color = ch === '*' ? SNOW : COLORS[letter++ % COLORS.length];
    if (ch === ' ') letter = 0;
    for (let x = 0; x < g[0].length; x++) cols.push({ on: g.map((row) => row[x] === '1'), color });
    cols.push({ on: Array(ROWS).fill(false), color }); // one column between characters
  }
  return cols;
}

export function LedMarquee({ text = 'MERRY CHRISTMAS  *  ', label = 'Merry Christmas' }: { text?: string; label?: string }) {
  const wrap = useRef<HTMLDivElement>(null);
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = wrap.current!;
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d')!;
    const glyphs = build(text);
    let pitch = 7, dpr = 1, visible = 0, offset = 0, raf = 0, last = 0, acc = 0;

    const size = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      pitch = Math.max(4, Math.min(7, Math.round(el.clientWidth / 280)));
      visible = Math.ceil(el.clientWidth / pitch);
      const h = (ROWS + PAD * 2) * pitch;
      canvas.width = Math.round(el.clientWidth * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${el.clientWidth}px`;
      canvas.style.height = `${h}px`;
      draw();
    };

    const draw = () => {
      const p = pitch * dpr;
      const r = p * 0.34;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const light = document.documentElement.dataset.theme === 'light';
      // the strip of unlit dots
      ctx.fillStyle = light ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.05)';
      for (let y = 0; y < ROWS + PAD * 2; y++)
        for (let x = 0; x < visible; x++) {
          ctx.beginPath();
          ctx.arc((x + 0.5) * p, (y + 0.5) * p, r, 0, Math.PI * 2);
          ctx.fill();
        }
      // lit letters, with glow
      const start = Math.floor(offset);
      ctx.save();
      ctx.shadowBlur = p * 1.1;
      for (let x = 0; x < visible; x++) {
        const g = glyphs[(start + x) % glyphs.length];
        for (let y = 0; y < ROWS; y++) {
          if (!g.on[y]) continue;
          ctx.fillStyle = g.color;
          ctx.shadowColor = g.color;
          ctx.beginPath();
          ctx.arc((x + 0.5) * p, (y + PAD + 0.5) * p, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
      last = now;
      const s = settings.get();
      if (!s.playing || s.reducedMotion) return;
      acc += dt;
      if (acc < 1 / 30) return;
      offset = (offset + acc * 14 * Math.max(0.25, s.speed)) % glyphs.length; // 14 columns a second
      acc = 0;
      draw();
    };

    size();
    raf = requestAnimationFrame(frame);
    const ro = new ResizeObserver(size);
    ro.observe(el);
    const onVis = () => { last = 0; };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [text]);

  return (
    <div ref={wrap} className="marquee" role="img" aria-label={label}>
      <canvas ref={ref} />
    </div>
  );
}
