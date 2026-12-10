import { useEffect, useRef, useState } from 'react';

/**
 * The URL to share: the page's own address when it is served from a real host,
 * otherwise the deployment URL configured at build time (VITE_PUBLIC_URL, set
 * automatically on Vercel). Never invented: if neither exists, we say so.
 */
export function resolveShareUrl(): string | null {
  let framed = false;
  try {
    framed = window.top !== window.self;
  } catch {
    framed = true;
  }
  const local =
    location.protocol === 'file:' || /^(localhost|127\.|0\.0\.0\.0|\[::1\]|192\.168\.|10\.)/.test(location.hostname);
  if (!framed && !local && /^https?:$/.test(location.protocol)) return location.origin + location.pathname;
  const configured = (import.meta.env.VITE_PUBLIC_URL as string | undefined)?.trim();
  return configured || null;
}

async function copy(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through */
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

type State =
  | { kind: 'idle' }
  | { kind: 'copied' }
  | { kind: 'manual'; url: string }
  | { kind: 'unavailable' };

export function SharePreviewButton() {
  const [state, setState] = useState<State>({ kind: 'idle' });
  const input = useRef<HTMLInputElement>(null);
  const timer = useRef<number>(0);

  useEffect(() => {
    if (state.kind === 'manual') input.current?.select();
    window.clearTimeout(timer.current);
    if (state.kind === 'copied' || state.kind === 'unavailable')
      timer.current = window.setTimeout(() => setState({ kind: 'idle' }), state.kind === 'copied' ? 2400 : 5200);
    return () => window.clearTimeout(timer.current);
  }, [state]);

  const onClick = async () => {
    const url = resolveShareUrl();
    if (!url) return setState({ kind: 'unavailable' });
    setState((await copy(url)) ? { kind: 'copied' } : { kind: 'manual', url });
  };

  return (
    <div className="share">
      <button type="button" className="ctl ctl--share" onClick={onClick}>
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
          <path
            d="M6.5 9.5l3-3M7 4.5l1-1a2.5 2.5 0 013.5 3.5l-1 1M9 11.5l-1 1A2.5 2.5 0 014.5 9l1-1"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
        Share Preview
      </button>
      <div className="share__status" role="status" aria-live="polite">
        {state.kind === 'copied' && <span className="toast">Preview link copied!</span>}
        {state.kind === 'unavailable' && (
          <span className="toast toast--warn">This copy isn’t deployed yet, so there’s no public link to share.</span>
        )}
      </div>
      {state.kind === 'manual' && (
        <div className="share__manual" role="dialog" aria-label="Copy preview link">
          <label htmlFor="share-url">Clipboard unavailable. Copy the link:</label>
          <div className="share__row">
            <input id="share-url" ref={input} readOnly value={state.url} onFocus={(e) => e.currentTarget.select()} />
            <button type="button" className="btn" onClick={() => setState({ kind: 'idle' })}>
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
