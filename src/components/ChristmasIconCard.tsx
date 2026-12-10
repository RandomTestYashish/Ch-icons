import { useState, type CSSProperties } from 'react';
import { ANIMATIONS } from '../data/animations';
import { ICON_BY_ID, type IconId } from '../data/icons';
import { PALETTE } from '../data/palette';
import { ACCENT } from '../data/tree';
import { PixelIcon } from './PixelIcon';

interface Props {
  id: IconId;
  /** Seconds after the intro starts when this card switches on. */
  delay: number;
  active: boolean;
  onActivate: (id: IconId, el: HTMLElement) => void;
}

/**
 * One illuminated icon card: a dark rounded tile with a thin neon border in the card's accent,
 * holding the icon as LED dots. Hover brightens it; click switches it to a stronger, active glow;
 * clicking the active card opens its 32 × 32 preview.
 */
export function ChristmasIconCard({ id, delay, active, onActivate }: Props) {
  const [hover, setHover] = useState(false);
  const icon = ICON_BY_ID[id];
  const accent = PALETTE[ACCENT[id]];
  const style = { '--accent': accent, '--d': `${delay}s` } as CSSProperties;
  return (
    <button
      type="button"
      className={`card${active ? ' is-active' : ''}`}
      style={style}
      data-name={icon.name}
      aria-pressed={active}
      aria-label={`${icon.name}. ${ANIMATIONS[id].motion}.${active ? ' Press again to open the large preview.' : ''}`}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setHover(true)}
      onBlur={() => setHover(false)}
      onClick={(e) => onActivate(id, e.currentTarget)}
    >
      <span className="card__led">
        <PixelIcon id={id} hovered={hover || active} boost={active ? 1.35 : 1} introDelay={delay} oversample={1.2} label={icon.name} decorative />
      </span>
    </button>
  );
}
