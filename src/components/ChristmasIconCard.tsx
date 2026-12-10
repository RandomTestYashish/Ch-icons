import { useState, type CSSProperties } from 'react';
import type { IconShape } from '../data/icons';
import { PixelIcon } from './PixelIcon';

interface Props {
  icon: IconShape;
  index: number;
  onOpen: (id: IconShape['id'], el: HTMLElement) => void;
  /** Told when the pointer or focus enters (true) or leaves (false). */
  onHover?: (on: boolean) => void;
  style?: CSSProperties;
}

/** One icon tile: only the LED icon. Its name shows in the preview that opens on tap. */
export function ChristmasIconCard({ icon, index, onOpen, onHover, style }: Props) {
  const [hover, setHoverState] = useState(false);
  const setHover = (on: boolean) => {
    setHoverState(on);
    onHover?.(on);
  };
  return (
    <button
      type="button"
      className="tile"
      style={style}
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
        <PixelIcon id={icon.id} oversample={1.5} hovered={hover} phaseOffset={(index * 0.37) % 1} introDelay={index * 0.05} label={icon.name} />
      </span>
    </button>
  );
}
