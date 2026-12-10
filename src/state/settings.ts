/** Global experience settings, readable every frame without React re-renders. */
import { useSyncExternalStore } from 'react';

export type ColorMode = 'colour' | 'mono';
export type IconStyle = 'fill' | 'stroke';
export type Theme = 'dark' | 'light';

export interface Settings {
  playing: boolean;
  speed: number;
  brightness: number;
  /** Christmas colours, or white LEDs only. */
  color: ColorMode;
  /** Every LED of the shape, or only its outlines. */
  style: IconStyle;
  theme: Theme;
  /** Background stars, particles, snow and the garland's travelling lights. */
  ambient: boolean;
  reducedMotion: boolean;
}

const mq = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
const reduced = !!mq?.matches;

export const DEFAULTS: Omit<Settings, 'reducedMotion'> = {
  playing: true,
  speed: 1,
  brightness: 1.2,
  color: 'colour',
  style: 'fill',
  theme: 'dark',
  ambient: true,
};

let state: Settings = { ...DEFAULTS, playing: !reduced, reducedMotion: reduced };
const listeners = new Set<() => void>();

export const settings = {
  get: () => state,
  set(patch: Partial<Settings>) {
    state = { ...state, ...patch };
    listeners.forEach((l) => l());
  },
  /** Back to the defaults (reduced motion still respected). */
  reset() {
    settings.set({ ...DEFAULTS, playing: !state.reducedMotion });
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
};

mq?.addEventListener('change', (e) => settings.set({ reducedMotion: e.matches, playing: !e.matches }));

export function useSettings(): Settings {
  return useSyncExternalStore(settings.subscribe, settings.get);
}
