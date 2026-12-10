/** Neon Christmas palette on midnight navy. */
export const PALETTE = {
  red: '#FF244F',
  green: '#00E676',
  gold: '#FFC247',
  ice: '#35DFFF',
  snow: '#FFF4DB',
  /** Gingerbread / reindeer tone, derived from Warm Gold and Christmas Red. */
  brown: '#F08A45',
} as const;

export type ColorKey = keyof typeof PALETTE;

export const UI = {
  background: '#08091C', // midnight navy
  pill: '#050609', // deep black
  /** Inactive LED dot. */
  dotOff: '#15172A',
} as const;

export type RGB = [number, number, number];

export function hexToRgb(hex: string): RGB {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

/** Green is dark on screen; LEDs read better with a slightly lifted evergreen. */
const LED_LIFT: Partial<Record<ColorKey, string>> = {};

export const RGB_OF: Record<ColorKey, RGB> = Object.fromEntries(
  (Object.keys(PALETTE) as ColorKey[]).map((k) => [k, hexToRgb(LED_LIFT[k] ?? PALETTE[k])]),
) as Record<ColorKey, RGB>;
