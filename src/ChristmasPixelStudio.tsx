import { useEffect, useRef, useState } from 'react';
import { IconGrid } from './components/IconGrid';
import { IconPreviewModal } from './components/IconPreviewModal';
import { LargePreview } from './components/LargePreview';
import { LedBackground } from './components/LedBackground';
import { PlaybackControls } from './components/PlaybackControls';
import type { IconId } from './data/icons';
import { settings, useSettings } from './state/settings';

export function ChristmasPixelStudio() {
  const { view, theme } = useSettings();

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'light' ? '#efeee9' : '#070708');
  }, [theme]);
  const [open, setOpen] = useState<IconId | null>(null);
  const [selected, setSelected] = useState<IconId>('tree-decorated');
  const opener = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const want = view === 'large' ? '#large-preview' : '';
    if (location.hash !== want) history.replaceState(null, '', want || location.pathname + location.search);
  }, [view]);
  useEffect(() => {
    const onHash = () => settings.set({ view: location.hash === '#large-preview' ? 'large' : 'grid' });
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const close = () => {
    setOpen(null);
    opener.current?.focus();
  };

  return (
    <div className="studio">
      <LedBackground />
      <h1 className="sr-only">Christmas in Pixels</h1>
      <main className="main">
        {view === 'grid' ? (
          <IconGrid
            onOpen={(id, el) => {
              opener.current = el;
              setSelected(id);
              setOpen(id);
            }}
          />
        ) : (
          <LargePreview selected={selected} onSelect={setSelected} />
        )}
      </main>
      <footer className="footer">
        <PlaybackControls />
      </footer>
      {open && <IconPreviewModal id={open} onClose={close} onNavigate={(id) => { setOpen(id); setSelected(id); }} />}
    </div>
  );
}
