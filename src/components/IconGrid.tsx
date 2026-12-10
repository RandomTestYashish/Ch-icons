import { ICONS, type IconId } from '../data/icons';
import { ChristmasIconCard } from './ChristmasIconCard';

export function IconGrid({ onOpen }: { onOpen: (id: IconId, el: HTMLElement) => void }) {
  return (
    <section className="grid" aria-label="Christmas icon collection">
      {ICONS.map((icon, i) => (
        <ChristmasIconCard key={icon.id} icon={icon} index={i} onOpen={onOpen} />
      ))}
    </section>
  );
}
