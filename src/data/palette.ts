/** Neon Christmas palette (design brief: Emerald, Christmas Red, Champagne Gold, Ice Blue, Neon Purple, Warm White). */
export const PALETTE = {
  red: '#FF244F',
  green: '#00E676',
  gold: '#FFC247',
  ice: '#35DFFF',
  purple: '#A855F7',
  snow: '#FFF4DB',
  /** Gingerbread / reindeer tone, derived from Warm Gold and Christmas Red. */
  brown: '#F08A45',
} as const;

export type ColorKey = keyof typeof PALETTE;

export const UI = {
  background: '#08091C', // Midnight Navy
  pill: '#050609', // Deep Black
  /** Inactive LED dot. */
  dotOff: '#15172A',
} as const;

export type RGB = [number, number, number];

export function hexToRgb(hex: string): RGB {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

/** Per-colour LED adjustments (none needed with the neon palette). */
const LED_LIFT: Partial<Record<ColorKey, string>> = {};

export const RGB_OF: Record<ColorKey, RGB> = Object.fromEntries(
  (Object.keys(PALETTE) as ColorKey[]).map((k) => [k, hexToRgb(LED_LIFT[k] ?? PALETTE[k])]),
) as Record<ColorKey, RGB>;
