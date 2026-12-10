import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { INTRO } from '../data/tree';

export interface Pt { x: number; y: number }

interface Props {
  /** Outline of the tree, clockwise from the star. */
  points: Pt[];
  width: number;
  height: number;
  /** Space between bulbs in px. */
  spacing: number;
}

/** A smooth closed curve through the points (Catmull–Rom as cubic Béziers). */
function smoothPath(pts: Pt[]) {
  if (pts.length < 2) return '';
  const p = [...pts, pts[0], pts[1], pts[2]];
  let d = `M${pts[0].x},${pts[0].y}`;
  for (let i = 0; i < pts.length; i++) {
    const p0 = p[(i - 1 + pts.length) % pts.length], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2];
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    d += ` C${c1.x},${c1.y} ${c2.x},${c2.y} ${p2.x},${p2.y}`;
  }
  return d;
}

/**
 * Golden LED string lights following the tree's silhouette: a faint wire, round bulbs that switch on
 * one after another during the intro and then let a light travel along the string, and small green
 * LEDs along the outside like needles.
 */
export function ChristmasGarland({ points, width, height, spacing }: Props) {
  const path = useMemo(() => smoothPath(points), [points]);
  const ref = useRef<SVGPathElement>(null);
  const [bulbs, setBulbs] = useState<{ x: number; y: number; nx: number; ny: number }[]>([]);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !path) return;
    const len = el.getTotalLength();
    const n = Math.max(12, Math.round(len / spacing));
    const out: { x: number; y: number; nx: number; ny: number }[] = [];
    const cx = width / 2, cy = height * 0.6;
    for (let i = 0; i < n; i++) {
      const a = el.getPointAtLength((i / n) * len);
      // outward direction, from the tree's middle
      const dx = a.x - cx, dy = a.y - cy;
      const m = Math.hypot(dx, dy) || 1;
      out.push({ x: a.x, y: a.y, nx: dx / m, ny: dy / m });
    }
    setBulbs(out);
  }, [path, spacing, width, height]);

  const r = Math.max(2.2, spacing * 0.15);
  const run = INTRO.garlandRun / Math.max(1, bulbs.length);
  return (
    <svg className="garland" width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <path ref={ref} d={path} className="garland__wire" />
      {bulbs.map((b, i) => (
        <g key={i} style={{ ['--on' as string]: `${INTRO.garland + i * run}s`, ['--i' as string]: i }}>
          {i % 3 === 1 && <circle className="garland__needle" cx={b.x + b.nx * r * 3.2} cy={b.y + b.ny * r * 3.2} r={r * 0.55} />}
          <circle className="garland__halo" cx={b.x} cy={b.y} r={r * 2.4} />
          <circle className="garland__bulb" cx={b.x} cy={b.y} r={r} />
        </g>
      ))}
    </svg>
  );
}
