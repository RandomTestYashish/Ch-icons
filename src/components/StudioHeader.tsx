import { AnimatedPixel } from './AnimatedPixel';
import { SharePreviewButton } from './SharePreviewButton';

const SPARKLE: [number, number, number][] = [
  [2, 0, 0], [2, 1, 0.15], [0, 2, 0.45], [1, 2, 0.3], [2, 2, 0], [3, 2, 0.3], [4, 2, 0.45], [2, 3, 0.15], [2, 4, 0],
];

function Sparkle() {
  return (
    <span className="sparkle" aria-hidden="true">
      {SPARKLE.map(([x, y, d]) => (
        <span key={`${x}${y}`} style={{ gridColumn: x + 1, gridRow: y + 1 }}>
          <AnimatedPixel color={x === 2 && y === 2 ? 'snow' : 'gold'} size={5} delay={d} duration={2.2} />
        </span>
      ))}
    </span>
  );
}

export function StudioHeader() {
  return (
    <header className="header">
      <div className="header__bar">
        <div className="wordmark">
          <span className="wordmark__logo" aria-hidden="true">
            {(['red', 'snow', 'green', 'snow', 'gold', 'snow', 'green', 'snow', 'red'] as const).map((c, i) => (
              <AnimatedPixel key={i} color={c} size={4} animate={i === 4} duration={3} />
            ))}
          </span>
          Christmas Pixel Studio
        </div>
        <SharePreviewButton />
      </div>
      <div className="header__title">
        <h1>
          Christmas in Pixels <Sparkle />
        </h1>
        <p>16 icons. Infinite festive motion.</p>
      </div>
    </header>
  );
}
