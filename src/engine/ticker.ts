/**
 * One shared requestAnimationFrame loop for every animated icon. Icons
 * subscribe only while on screen; the loop stops when nobody is listening and
 * browsers pause rAF in hidden tabs, so nothing runs off-screen.
 */
type Sub = (dt: number) => void;
const subs = new Set<Sub>();
let raf = 0;
let last = 0;

function frame(now: number) {
  const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
  last = now;
  for (const s of subs) s(dt);
  raf = subs.size ? requestAnimationFrame(frame) : 0;
  if (!raf) last = 0;
}

export function subscribe(fn: Sub): () => void {
  subs.add(fn);
  if (!raf) raf = requestAnimationFrame(frame);
  return () => {
    subs.delete(fn);
  };
}

document.addEventListener('visibilitychange', () => {
  last = 0; // avoid a time jump when the tab becomes visible again
});
