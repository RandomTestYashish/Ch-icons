import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import type { IconId } from '../data/icons';
import { TIERS } from '../data/tree';
import { ChristmasGarland, type Pt } from './ChristmasGarland';
import { ChristmasTreeTier } from './ChristmasTreeTier';
import { PixelStar } from './PixelStar';
import { PixelTrunk } from './PixelTrunk';

interface Props {
  activeId: IconId | null;
  onActivate: (id: IconId, el: HTMLElement) => void;
}

const MAX_CARD = 150;

/**
 * The tree: star, five centred tiers of icon cards (1, 2, 3, 4, 6), the trunk, and the garland
 * traced round the outside. Card size is worked out from the space the page gives the tree, so the
 * whole tree always fits; on phones it fits the width and the page scrolls.
 */
export function ChristmasTree({ activeId, onActivate }: Props) {
  const stage = useRef<HTMLDivElement>(null);
  const tree = useRef<HTMLDivElement>(null);
  const [card, setCard] = useState(100);
  const [outline, setOutline] = useState<{ pts: Pt[]; w: number; h: number }>({ pts: [], w: 0, h: 0 });

  // size the cards to the stage
  useLayoutEffect(() => {
    const el = stage.current!;
    const fit = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      const phone = window.innerWidth < 760;
      // width: 6 cards + 5 gaps (0.14 card) + room for the garland either side (0.5 card each)
      const byW = w / (6 + 5 * 0.14 + 1);
      // height: star 0.8 + 5 cards + 4 gaps + trunk 0.9 + garland room 0.3
      const byH = h / (0.8 + 5 + 4 * 0.14 + 0.9 + 0.3);
      setCard(Math.max(40, Math.floor(Math.min(MAX_CARD, byW, phone ? Infinity : byH))));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // trace the outline once the cards are placed
  useLayoutEffect(() => {
    const t = tree.current;
    if (!t) return;
    const measure = () => {
      const box = t.getBoundingClientRect();
      const rows = [...t.querySelectorAll<HTMLElement>('.tier')].map((r) => r.getBoundingClientRect());
      const star = t.querySelector<HTMLElement>('.pixel-star')!.getBoundingClientRect();
      if (!rows.length) return;
      const off = card * 0.22;
      const left: Pt[] = [];
      const right: Pt[] = [];
      rows.forEach((r, i) => {
        const y = r.top - box.top + (i === 0 ? card * 0.15 : card * 0.05);
        left.push({ x: r.left - box.left - off, y });
        right.push({ x: r.right - box.left + off, y });
      });
      const last = rows[rows.length - 1];
      const by = last.bottom - box.top + off * 0.8;
      const apex = { x: box.width / 2, y: star.bottom - box.top - card * 0.05 };
      const pts = [apex, ...right, { x: last.right - box.left + off * 0.7, y: by }, { x: box.width / 2, y: by + off * 0.25 }, { x: last.left - box.left - off * 0.7, y: by }, ...left.reverse()];
      setOutline({ pts, w: box.width, h: box.height });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(t);
    return () => ro.disconnect();
  }, [card]);

  const style = { '--card': `${card}px`, '--gap': `${Math.round(card * 0.14)}px` } as CSSProperties;
  return (
    <div ref={stage} className="tree-stage">
      <div ref={tree} className="tree" style={style} role="group" aria-label="Christmas tree of 16 icons">
        <div className="tree__glow" aria-hidden="true" />
        {outline.pts.length > 0 && <ChristmasGarland points={outline.pts} width={outline.w} height={outline.h} spacing={Math.max(14, card * 0.24)} />}
        <PixelStar />
        <div className="tiers">
          {TIERS.map((ids, i) => (
            <ChristmasTreeTier key={i} tier={i} ids={ids} activeId={activeId} onActivate={onActivate} />
          ))}
        </div>
        <PixelTrunk />
      </div>
    </div>
  );
}
