import { useState } from 'react';
import type { IconShape } from '../data/icons';
import { PixelIcon } from './PixelIcon';

interface Props {
  icon: IconShape;
  index: number;
  onOpen: (id: IconShape['id'], el: HTMLElement) => void;
}

/** One icon tile: only the LED icon. Its name shows in the preview that opens on tap. */
export function ChristmasIconCard({ icon, index, onOpen }: Props) {
  const [hover, setHover] = useState(false);
  return (
    <button
      type="button"
      className="tile"
      title={icon.name}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setHover(true)}
      onBlur={() => setHover(false)}
      onClick={(e) => onOpen(icon.id, e.currentTarget)}
      aria-label={`${icon.name}: open preview`}
    >
      <span className="tile__bg" aria-hidden="true" />
      <span className="tile__icon">
        <PixelIcon id={icon.id} hovered={hover} phaseOffset={(index * 0.37) % 1} introDelay={index * 0.05} label={icon.name} />
      </span>
    </button>
  );
}
