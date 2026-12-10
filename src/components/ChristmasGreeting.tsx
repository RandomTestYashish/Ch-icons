import { PixelIcon } from './PixelIcon';

/** One word in LED-dot lettering: a blurred glow layer under a layer cut into dots. */
function LedWord({ text, className }: { text: string; className: string }) {
  return (
    <span className={`led-word ${className}`}>
      <span className="led-word__glow" aria-hidden="true">{text}</span>
      <span className="led-word__dots">{text}</span>
    </span>
  );
}

/** A golden LED flourish, drawn as a dotted curve. */
function Flourish({ flip }: { flip?: boolean }) {
  return (
    <svg className={`flourish${flip ? ' flourish--flip' : ''}`} viewBox="0 0 120 40" aria-hidden="true">
      <path d="M118 20 C 96 20, 86 6, 70 8 C 54 10, 58 30, 72 28 C 82 26, 80 14, 68 16 C 52 19, 40 32, 4 26" />
    </svg>
  );
}

/** "Merry Christmas" under the tree: script lettering in LED dots, holly either side, a bow below. */
export function ChristmasGreeting() {
  return (
    <section className="greeting" aria-label="Merry Christmas">
      <div className="greeting__row">
        <span className="greeting__holly"><PixelIcon id="holly" label="" decorative phaseOffset={0.2} /></span>
        <Flourish />
        <h2 className="greeting__text">
          <LedWord text="Merry" className="merry" /> <LedWord text="Christmas" className="christmas" />
        </h2>
        <Flourish flip />
        <span className="greeting__holly"><PixelIcon id="holly" label="" decorative phaseOffset={0.7} /></span>
      </div>
      <span className="greeting__bow"><PixelIcon id="bow" label="" decorative /></span>
    </section>
  );
}
