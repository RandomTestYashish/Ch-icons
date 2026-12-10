/** Global playback settings, readable every frame without React re-renders. */
import { useSyncExternalStore } from 'react';

export type ViewMode = 'grid' | 'large';
export type ColorMode = 'colour' | 'mono';
export type IconStyle = 'fill' | 'stroke';
export type Theme = 'dark' | 'light';

export interface Settings {
  playing: boolean;
  speed: number;
  brightness: number;
  view: ViewMode;
  /** Christmas colours, or white LEDs only. */
  color: ColorMode;
  /** Every LED of the shape, or only its outlines. */
  style: IconStyle;
  /** Page theme. The LED panels stay dark in both. */
  theme: Theme;
  reducedMotion: boolean;
}

const mq = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
const reduced = !!mq?.matches;

let state: Settings = {
  playing: !reduced,
  speed: 1,
  brightness: 1.25,
  view: location.hash === '#large-preview' ? 'large' : 'grid',
  color: 'colour',
  style: 'stroke',
  theme: 'dark',
  reducedMotion: reduced,
};
const listeners = new Set<() => void>();

export const settings = {
  get: () => state,
  set(patch: Partial<Settings>) {
    state = { ...state, ...patch };
    listeners.forEach((l) => l());
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
};

mq?.addEventListener('change', (e) => settings.set({ reducedMotion: e.matches, playing: !e.matches }));

/** Exposed so a recording script can switch themes and styles. */
(window as unknown as { xmasSettings: typeof settings }).xmasSettings = settings;

export function useSettings(): Settings {
  return useSyncExternalStore(settings.subscribe, settings.get);
}
