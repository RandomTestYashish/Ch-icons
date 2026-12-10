import { useState, type CSSProperties } from 'react';
import { BENTO, BENTO_COLS, BENTO_ROWS } from '../data/bento';
import { ICONS, type IconId } from '../data/icons';
import { ChristmasIconCard } from './ChristmasIconCard';

/** How much the hovered tile's rows and columns grow, relative to the others (1). */
const GROW = 2.2;

function tracks(count: number, start: number | null, span: number) {
  return Array.from({ length: count }, (_, i) => {
    const on = start !== null && i + 1 >= start && i + 1 < start + span;
    return `${on ? (span > 1 ? GROW * 0.7 : GROW) : 1}fr`;
  }).join(' ');
}

/** The icons as a bento box: mixed tile sizes, and the tile under the pointer grows. */
export function IconGrid({ onOpen }: { onOpen: (id: IconId, el: HTMLElement) => void }) {
  const [hovered, setHovered] = useState<IconId | null>(null);
  const h = hovered ? BENTO[hovered] : null;
  const style = {
    '--cols': tracks(BENTO_COLS, h?.[0] ?? null, h?.[2] ?? 1),
    '--rows': tracks(BENTO_ROWS, h?.[1] ?? null, h?.[3] ?? 1),
  } as CSSProperties;

  return (
    <section className="grid bento" style={style} aria-label="Christmas icon collection" onMouseLeave={() => setHovered(null)}>
      {ICONS.map((icon, i) => {
        const [c, r, w, hgt] = BENTO[icon.id];
        return (
          <ChristmasIconCard
            key={icon.id}
            icon={icon}
            index={i}
            onOpen={onOpen}
            onHover={(on) => setHovered(on ? icon.id : null)}
            style={{ gridColumn: `${c} / span ${w}`, gridRow: `${r} / span ${hgt}` }}
          />
        );
      })}
    </section>
  );
}
