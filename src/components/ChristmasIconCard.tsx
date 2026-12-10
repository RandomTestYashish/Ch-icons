import { useState } from 'react';
import { ANIMATIONS } from '../data/animations';
import type { IconShape } from '../data/icons';
import { PixelIcon } from './PixelIcon';

interface Props {
  icon: IconShape;
  index: number;
  onOpen: (id: IconShape['id'], el: HTMLElement) => void;
}

export function ChristmasIconCard({ icon, index, onOpen }: Props) {
  const [hover, setHover] = useState(false);
  return (
    <button
      type="button"
      className="pill"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setHover(true)}
      onBlur={() => setHover(false)}
      onClick={(e) => onOpen(icon.id, e.currentTarget)}
      aria-label={`${icon.name}: open enlarged preview`}
    >
      <span className="pill__icon">
        <PixelIcon id={icon.id} hovered={hover} phaseOffset={(index * 0.37) % 1} introDelay={index * 0.05} label={icon.name} />
      </span>
      <span className="pill__text">
        <span className="pill__name">{icon.name}</span>
        <span className="pill__motion">{ANIMATIONS[icon.id].motion}</span>
      </span>
    </button>
  );
}
