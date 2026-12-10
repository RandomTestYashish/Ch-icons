/** Controlled Christmas palette (see design brief). */
export const PALETTE = {
  red: '#FF3045',
  green: '#008A52',
  gold: '#FFC45C',
  ice: '#65C9FF',
  snow: '#F5F2FF',
  /** Gingerbread / reindeer tone, derived from Warm Gold and Christmas Red. */
  brown: '#D9844A',
} as const;

export type ColorKey = keyof typeof PALETTE;

export const UI = {
  background: '#111111',
  pill: '#050505',
  /** Inactive LED dot. */
  dotOff: '#1B1B1D',
} as const;

export type RGB = [number, number, number];

export function hexToRgb(hex: string): RGB {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

/** Green is dark on screen; LEDs read better with a slightly lifted evergreen. */
const LED_LIFT: Partial<Record<ColorKey, string>> = { green: '#0FB26A' };

export const RGB_OF: Record<ColorKey, RGB> = Object.fromEntries(
  (Object.keys(PALETTE) as ColorKey[]).map((k) => [k, hexToRgb(LED_LIFT[k] ?? PALETTE[k])]),
) as Record<ColorKey, RGB>;
