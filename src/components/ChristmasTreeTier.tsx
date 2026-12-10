import type { IconId } from '../data/icons';
import { cardDelay } from '../data/tree';
import { ChristmasIconCard } from './ChristmasIconCard';

interface Props {
  tier: number;
  ids: IconId[];
  activeId: IconId | null;
  onActivate: (id: IconId, el: HTMLElement) => void;
}

/** One row of the tree: its cards side by side, centred. */
export function ChristmasTreeTier({ tier, ids, activeId, onActivate }: Props) {
  return (
    <div className="tier" data-tier={tier} style={{ gridTemplateColumns: `repeat(${ids.length}, var(--card))` }}>
      {ids.map((id, i) => (
        <ChristmasIconCard key={id} id={id} delay={cardDelay(tier, i)} active={activeId === id} onActivate={onActivate} />
      ))}
    </div>
  );
}
