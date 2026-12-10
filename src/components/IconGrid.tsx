import { useLayoutEffect, useRef } from 'react';
import { ICONS, type IconId } from '../data/icons';
import { ChristmasIconCard } from './ChristmasIconCard';

const MAX_TILE = 150;

/**
 * All 16 icons as equal squares in one wide band (8 × 2; 4 × 4 on narrow screens). The tile size is
 * worked out from the space the page leaves above the dock, so the dock never covers an icon.
 */
export function IconGrid({ onOpen }: { onOpen: (id: IconId, el: HTMLElement) => void }) {
  const ref = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const grid = ref.current!;
    const area = grid.parentElement!;
    const fit = () => {
      const cs = getComputedStyle(area);
      const w = area.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const h = area.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      const cols = w < 720 ? 4 : 8;
      const rows = 16 / cols;
      const gap = cols === 4 ? 12 : Math.min(28, Math.max(14, w * 0.018));
      const byW = (w - (cols - 1) * gap) / cols;
      const byH = cols === 4 ? Infinity : (h - (rows - 1) * gap - 24) / rows; // 24: room for the hover lift and shadow
      const tile = Math.max(48, Math.floor(Math.min(MAX_TILE, byW, byH)));
      grid.style.setProperty('--tile', `${tile}px`);
      grid.style.setProperty('--gap', `${gap}px`);
      grid.style.setProperty('--cols', String(cols));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(area);
    return () => ro.disconnect();
  }, []);

  return (
    <section ref={ref} className="grid" aria-label="Christmas icon collection">
      {ICONS.map((icon, i) => (
        <ChristmasIconCard key={icon.id} icon={icon} index={i} onOpen={onOpen} />
      ))}
    </section>
  );
}
