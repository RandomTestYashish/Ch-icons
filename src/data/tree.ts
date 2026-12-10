/**
 * The tree composition: which icon sits on which tier, each card's accent colour, and the
 * introduction timeline (seconds from page load / replay). Layout only; shapes and motion live in
 * icons.ts and animations.ts.
 */
import type { IconId } from './icons';
import type { ColorKey } from './palette';

/** Five tiers, 1 + 2 + 3 + 4 + 6 = 16 cards, top to bottom. */
export const TIERS: IconId[][] = [
  ['tree-decorated'],
  ['reindeer', 'tree-minimal'],
  ['candy-cane', 'santa-hat', 'holly'],
  ['bauble', 'stocking', 'bells', 'gift'],
  ['candle', 'gingerbread', 'snowflake', 'angel', 'bow', 'snow-globe'],
];

/** The neon border and glow of each card, spread so neighbours differ. */
export const ACCENT: Record<string, ColorKey> = {
  'tree-decorated': 'green',
  reindeer: 'gold',
  'tree-minimal': 'ice',
  'candy-cane': 'red',
  'santa-hat': 'purple',
  holly: 'green',
  bauble: 'red',
  stocking: 'ice',
  bells: 'gold',
  gift: 'green',
  candle: 'gold',
  gingerbread: 'red',
  snowflake: 'ice',
  angel: 'purple',
  bow: 'red',
  'snow-globe': 'ice',
};

/** The installation switching on. */
export const INTRO = {
  dots: 0, // background LEDs fade up
  stars: 0.6, // twinkling begins
  star: 1.0, // the top star
  tiers: [1.4, 1.8, 2.2, 2.6, 3.0], // each tier, cards 0.07 s apart
  cardStep: 0.07,
  garland: 3.5, // lights run round the tree
  garlandRun: 1.1,
  trunk: 4.0,
  greeting: 4.4,
  done: 5.4,
};

/** When a card switches on. */
export function cardDelay(tier: number, index: number) {
  return INTRO.tiers[tier] + index * INTRO.cardStep;
}
