import { useCallback, useEffect, useRef, useState } from 'react';
import type { IconId } from '../data/icons';
import { INTRO } from '../data/tree';
import { settings, useSettings } from '../state/settings';
import { AnimationControls } from './AnimationControls';
import { ChristmasGreeting } from './ChristmasGreeting';
import { ChristmasTree } from './ChristmasTree';
import { IconPreviewModal } from './IconPreviewModal';
import { LedMarquee } from './LedMarquee';
import { PixelBackground } from './PixelBackground';

/**
 * The whole installation: night background, greeting ticker on top, the icon tree in the middle,
 * "Merry Christmas" below, and the controls. On load (and on Replay) everything switches on in
 * sequence over about five seconds; the intro key restarts that sequence.
 */
export function ChristmasExperience() {
  const { reducedMotion, ambient } = useSettings();
  const [introKey, setIntroKey] = useState(0);
  const [activeId, setActiveId] = useState<IconId | null>(null);
  const [open, setOpen] = useState<IconId | null>(null);
  const opener = useRef<HTMLElement | null>(null);

  const replay = useCallback(() => {
    setOpen(null);
    setIntroKey((k) => k + 1);
  }, []);

  const reset = useCallback(() => {
    settings.reset();
    setActiveId(null);
    setOpen(null);
    window.scrollTo({ top: 0 });
    setIntroKey((k) => k + 1);
  }, []);

  const activate = useCallback(
    (id: IconId, el: HTMLElement) => {
      opener.current = el;
      if (activeId === id) setOpen(id); // a second press opens the large preview
      else setActiveId(id);
    },
    [activeId],
  );

  // Escape clears the active card when no preview is open
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !open) setActiveId(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <div className={`experience${ambient ? '' : ' ambient-off'}${reducedMotion ? ' reduced' : ''}`}>
      <PixelBackground key={`bg-${introKey}`} introKey={introKey} />
      <h1 className="sr-only">Christmas in Pixels: a tree of 16 animated LED Christmas icons</h1>
      <header className="ticker">
        <LedMarquee text="MERRY CHRISTMAS * " label="Merry Christmas" />
      </header>
      <main key={`scene-${introKey}`} className="scene" style={{ ['--intro-done' as string]: `${INTRO.done}s` }}>
        <ChristmasTree activeId={activeId} onActivate={activate} />
        <ChristmasGreeting />
      </main>
      <AnimationControls onReplay={replay} onReset={reset} />
      {open && (
        <IconPreviewModal
          id={open}
          onClose={() => {
            setOpen(null);
            opener.current?.focus();
          }}
          onNavigate={(id) => {
            setOpen(id);
            setActiveId(id);
          }}
        />
      )}
    </div>
  );
}
