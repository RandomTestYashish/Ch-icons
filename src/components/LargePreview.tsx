import { useState } from 'react';
import { ANIMATIONS } from '../data/animations';
import { ICONS, ICON_BY_ID, type IconId } from '../data/icons';
import { PixelIcon } from './PixelIcon';

/** "Large Preview" view: one icon on a big LED panel plus a picker for all 16. */
export function LargePreview({ selected, onSelect }: { selected: IconId; onSelect: (id: IconId) => void }) {
  const [hover, setHover] = useState(false);
  const [replay, setReplay] = useState(0);
  const icon = ICON_BY_ID[selected];
  const i = ICONS.findIndex((x) => x.id === selected);
  const go = (d: number) => onSelect(ICONS[(i + d + ICONS.length) % ICONS.length].id);

  return (
    <section className="large" aria-label="Large preview">
      <div className="large__stage" onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
        <PixelIcon id={selected} scale={2} hovered={hover} replayKey={replay} label={`${icon.name}, enlarged`} />
      </div>
      <div className="large__side">
        <div className="large__info">
          <h2>{icon.name}</h2>
          <p>{ANIMATIONS[selected].motion}</p>
          <div className="large__nav">
            <button type="button" className="icon-btn" onClick={() => go(-1)} aria-label="Previous icon">‹</button>
            <button type="button" className="btn" onClick={() => setReplay((r) => r + 1)}>Replay</button>
            <button type="button" className="icon-btn" onClick={() => go(1)} aria-label="Next icon">›</button>
          </div>
        </div>
        <div className="picker" role="listbox" aria-label="Choose an icon">
          {ICONS.map((ic, k) => (
            <button
              key={ic.id}
              type="button"
              role="option"
              aria-selected={ic.id === selected}
              className={`picker__item${ic.id === selected ? ' is-on' : ''}`}
              onClick={() => onSelect(ic.id)}
              title={ic.name}
            >
              <PixelIcon id={ic.id} phaseOffset={(k * 0.37) % 1} label={ic.name} />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
