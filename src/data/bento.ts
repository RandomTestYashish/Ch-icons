/**
 * Bento layout for the icon grid: 6 columns × 4 rows, every cell filled.
 * [column, row, width, height] in grid cells, 1-based, in ICONS order.
 */
import type { IconId } from './icons';

export const BENTO_COLS = 6;
export const BENTO_ROWS = 4;

export const BENTO: Record<IconId, [number, number, number, number]> = {
  'tree-decorated': [1, 1, 2, 2],
  reindeer: [3, 1, 1, 1],
  'tree-minimal': [4, 1, 1, 1],
  'candy-cane': [5, 1, 1, 1],
  'santa-hat': [6, 1, 1, 1],
  holly: [3, 2, 1, 1],
  bauble: [4, 2, 2, 1],
  stocking: [6, 2, 1, 1],
  bells: [1, 3, 1, 1],
  gift: [2, 3, 1, 1],
  candle: [3, 3, 2, 2],
  gingerbread: [5, 3, 1, 1],
  snowflake: [6, 3, 1, 1],
  angel: [1, 4, 2, 1],
  bow: [5, 4, 1, 1],
  mitten: [6, 4, 1, 1],
};
