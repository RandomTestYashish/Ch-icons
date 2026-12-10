import type { ReactNode } from 'react';
import { settings, useSettings, type Settings } from '../state/settings';
import { SharePreviewButton } from './SharePreviewButton';

type Key = 'view' | 'color' | 'style' | 'theme';

/** A two-option switch bound to one setting. Options can be text or an icon with a label. */
function Toggle<K extends Key>({ k, label, options }: { k: K; label: string; options: [Settings[K], ReactNode, string?][] }) {
  const s = useSettings();
  return (
    <div className="segmented" role="radiogroup" aria-label={label}>
      {options.map(([v, content, aria]) => (
        <button
          key={String(v)}
          type="button"
          role="radio"
          aria-checked={s[k] === v}
          aria-label={aria}
          title={aria}
          className={s[k] === v ? 'is-on' : ''}
          onClick={() => settings.set({ [k]: v } as Partial<Settings>)}
        >
          {content}
        </button>
      ))}
    </div>
  );
}

const Moon = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M13 9.6A5.5 5.5 0 0 1 6.4 3a5.5 5.5 0 1 0 6.6 6.6z" fill="currentColor" /></svg>
);
const Sun = () => (
  <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="3" fill="currentColor" /><path d="M8 1v1.6M8 13.4V15M1 8h1.6M13.4 8H15M3 3l1.1 1.1M11.9 11.9 13 13M3 13l1.1-1.1M11.9 4.1 13 3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>
);

function Slider({ label, min, max, value, shown, onChange }: { label: string; min: number; max: number; value: number; shown: string; onChange: (v: number) => void }) {
  return (
    <label className="slider">
      <span className="slider__label">{label}</span>
      <input type="range" min={min} max={max} step={0.05} value={value} onChange={(e) => onChange(Number(e.target.value))} aria-valuetext={shown} />
      <output>{shown}</output>
    </label>
  );
}

export function PlaybackControls() {
  const s = useSettings();
  return (
    <div className="dock" role="group" aria-label="Controls">
      <button
        type="button"
        className="dock__play"
        onClick={() => settings.set({ playing: !s.playing })}
        aria-pressed={s.playing}
        aria-label={s.playing ? 'Pause all icons' : 'Play all icons'}
        title={s.playing ? 'Pause all' : 'Play all'}
      >
        {s.playing ? (
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><rect x="2" y="1.5" width="3" height="9" rx="1" fill="currentColor" /><rect x="7" y="1.5" width="3" height="9" rx="1" fill="currentColor" /></svg>
        ) : (
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M3.5 1.5v9l7-4.5z" fill="currentColor" /></svg>
        )}
      </button>

      <span className="dock__sep" aria-hidden="true" />
      <Slider label="Speed" min={0.25} max={2} value={s.speed} shown={`${s.speed.toFixed(2)}×`} onChange={(v) => settings.set({ speed: v })} />
      <Slider label="Glow" min={0.4} max={1.6} value={s.brightness} shown={`${Math.round(s.brightness * 100)}%`} onChange={(v) => settings.set({ brightness: v })} />

      <span className="dock__sep" aria-hidden="true" />
      <Toggle k="style" label="Icon style" options={[['stroke', 'Stroke'], ['fill', 'Filled']]} />
      <Toggle k="color" label="Colours" options={[['colour', 'Colour'], ['mono', 'B&W']]} />
      <Toggle k="view" label="View" options={[['grid', 'Grid'], ['large', 'Large']]} />

      <span className="dock__sep" aria-hidden="true" />
      <Toggle k="theme" label="Theme" options={[['dark', <Moon key="m" />, 'Dark theme'], ['light', <Sun key="s" />, 'Light theme']]} />
      <SharePreviewButton />

      {s.reducedMotion && <span className="controls__note">Reduced motion is on: icons start still.</span>}
    </div>
  );
}
