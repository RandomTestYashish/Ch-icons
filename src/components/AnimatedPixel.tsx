import type { CSSProperties } from 'react';
import { PALETTE, type ColorKey } from '../data/palette';

interface Props {
  color?: ColorKey;
  size?: number;
  /** Seconds; staggers the twinkle. */
  delay?: number;
  duration?: number;
  /** Twinkle or stay lit. */
  animate?: boolean;
}

/** A single glowing LED dot, used for UI accents (wordmark, sparkle). */
export function AnimatedPixel({ color = 'gold', size = 6, delay = 0, duration = 2.4, animate = true }: Props) {
  const style = {
    '--led': PALETTE[color],
    width: size,
    height: size,
    animationDelay: `${delay}s`,
    animationDuration: `${duration}s`,
  } as CSSProperties;
  return <span className={`led${animate ? ' led--twinkle' : ''}`} style={style} aria-hidden="true" />;
}
