import { settings, useSettings, type Settings } from '../state/settings';
import { SharePreviewButton } from './SharePreviewButton';

/** A two-option switch bound to one setting. */
function Toggle<K extends 'view' | 'color' | 'style' | 'theme'>({ k, label, options }: { k: K; label: string; options: [Settings[K], string][] }) {
  const s = useSettings();
  return (
    <div className="segmented" role="radiogroup" aria-label={label}>
      {options.map(([v, text]) => (
        <button key={String(v)} type="button" role="radio" aria-checked={s[k] === v} className={s[k] === v ? 'is-on' : ''} onClick={() => settings.set({ [k]: v } as Partial<Settings>)}>
          {text}
        </button>
      ))}
    </div>
  );
}

export function PlaybackControls() {
  const s = useSettings();
  return (
    <div className="controls" role="group" aria-label="Playback controls">
      <button type="button" className="btn btn--play" onClick={() => settings.set({ playing: !s.playing })} aria-pressed={s.playing}>
        {s.playing ? (
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><rect x="2" y="1.5" width="3" height="9" rx="1" fill="currentColor" /><rect x="7" y="1.5" width="3" height="9" rx="1" fill="currentColor" /></svg>
        ) : (
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 1.5v9l7.5-4.5z" fill="currentColor" /></svg>
        )}
        {s.playing ? 'Pause All' : 'Play All'}
      </button>

      <label className="slider">
        <span>Speed</span>
        <input
          type="range" min={0.25} max={2} step={0.05} value={s.speed}
          onChange={(e) => settings.set({ speed: Number(e.target.value) })}
          aria-valuetext={`${s.speed.toFixed(2)} times`}
        />
        <output>{s.speed.toFixed(2)}×</output>
      </label>

      <label className="slider">
        <span>Brightness</span>
        <input
          type="range" min={0.4} max={1.6} step={0.05} value={s.brightness}
          onChange={(e) => settings.set({ brightness: Number(e.target.value) })}
          aria-valuetext={`${Math.round(s.brightness * 100)} percent`}
        />
        <output>{Math.round(s.brightness * 100)}%</output>
      </label>

      <Toggle k="color" label="Colours" options={[['colour', 'Colour'], ['mono', 'B&W']]} />
      <Toggle k="style" label="Icon style" options={[['fill', 'Filled'], ['stroke', 'Stroke']]} />
      <Toggle k="theme" label="Theme" options={[['dark', 'Dark'], ['light', 'Light']]} />
      <Toggle k="view" label="View" options={[['grid', 'Grid'], ['large', 'Large']]} />
      <SharePreviewButton />

      {s.reducedMotion && <span className="controls__note">Reduced motion is on: icons start still and play at half speed.</span>}
    </div>
  );
}
