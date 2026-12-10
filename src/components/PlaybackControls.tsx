import { settings, useSettings } from '../state/settings';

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

      <div className="segmented" role="radiogroup" aria-label="View">
        {(['grid', 'large'] as const).map((v) => (
          <button key={v} type="button" role="radio" aria-checked={s.view === v} className={s.view === v ? 'is-on' : ''} onClick={() => settings.set({ view: v })}>
            {v === 'grid' ? 'Grid' : 'Large Preview'}
          </button>
        ))}
      </div>

      {s.reducedMotion && <span className="controls__note">Reduced motion is on: icons start still and play at half speed.</span>}
    </div>
  );
}
