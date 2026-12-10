import { settings, useSettings } from '../state/settings';
import { SharePreview } from './SharePreview';

interface Props {
  onReplay: () => void;
  onReset: () => void;
}

/** The experience's controls: replay the switch-on, ambient effects on or off, reset, share. */
export function AnimationControls({ onReplay, onReset }: Props) {
  const { ambient } = useSettings();
  return (
    <div className="controls" role="group" aria-label="Experience controls">
      <button type="button" className="ctl" onClick={onReplay}>
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2.5 7a4.5 4.5 0 108-2.8M10.5 1.5v3h-3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
        Replay
      </button>
      <button type="button" className="ctl" role="switch" aria-checked={ambient} onClick={() => settings.set({ ambient: !ambient })}>
        <span className={`ctl__switch${ambient ? ' is-on' : ''}`} aria-hidden="true"><i /></span>
        Ambient
      </button>
      <button type="button" className="ctl" onClick={onReset}>
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
        Reset
      </button>
      <SharePreview />
    </div>
  );
}
