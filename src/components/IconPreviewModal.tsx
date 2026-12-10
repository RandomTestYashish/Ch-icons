import { useEffect, useRef, useState } from 'react';
import { ANIMATIONS } from '../data/animations';
import { ICONS, ICON_BY_ID, type IconId } from '../data/icons';
import { PixelIcon } from './PixelIcon';

interface Props {
  id: IconId;
  onClose: () => void;
  onNavigate: (id: IconId) => void;
}

export function IconPreviewModal({ id, onClose, onNavigate }: Props) {
  const [replay, setReplay] = useState(0);
  const [hover, setHover] = useState(false);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const icon = ICON_BY_ID[id];
  const i = ICONS.findIndex((x) => x.id === id);
  const go = (d: number) => onNavigate(ICONS[(i + d + ICONS.length) % ICONS.length].id);

  useEffect(() => {
    closeBtn.current?.focus();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === 'Tab' && panel.current) {
        const f = panel.current.querySelectorAll<HTMLElement>('button');
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="modal" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal__panel dark-scope" ref={panel} role="dialog" aria-modal="true" aria-labelledby="preview-title">
        <button ref={closeBtn} type="button" className="icon-btn modal__close" onClick={onClose} aria-label="Close preview">
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
            <path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </button>
        <div className="modal__stage" onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
          <PixelIcon id={id} scale={2} hovered={hover} replayKey={replay} label={`${icon.name}, enlarged`} />
        </div>
        <div className="modal__meta">
          <div>
            <h2 id="preview-title">{icon.name}</h2>
            <p>{ANIMATIONS[id].motion} · 32 × 32 LEDs</p>
          </div>
          <div className="modal__actions">
            <button type="button" className="icon-btn" onClick={() => go(-1)} aria-label="Previous icon">
              ‹
            </button>
            <button type="button" className="btn" onClick={() => setReplay((r) => r + 1)}>
              <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                <path d="M2.5 7a4.5 4.5 0 108-2.8M10.5 1.5v3h-3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Replay
            </button>
            <button type="button" className="icon-btn" onClick={() => go(1)} aria-label="Next icon">
              ›
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
