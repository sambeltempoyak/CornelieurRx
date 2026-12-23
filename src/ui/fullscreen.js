// The whole game in full screen, where the browser offers it, with a way out.
// A browser only grants it on a touch, so the first touch asks. Leaving by the
// button is remembered: the game does not ask again until the button is used.
const KEY = 'crx-full';
const root = () => document.documentElement;
export const canFull = () => !!root().requestFullscreen && document.fullscreenEnabled !== false;
export const isFull = () => !!document.fullscreenElement;
export const installed = () => (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
const wants = () => { try { return localStorage.getItem(KEY) !== '0'; } catch (e) { return true; } };
const remember = v => { try { localStorage.setItem(KEY, v ? '1' : '0'); } catch (e) { /* private mode */ } };

export function enterFull() { try { if (canFull() && !isFull()) root().requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); } catch (e) { /* not offered here */ } }
export function leaveFull() { try { if (isFull()) document.exitFullscreen().catch(() => {}); } catch (e) { /* fine */ } }

const ART = full => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${full
  ? '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>' : '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'}</svg>`;
let btn = null;
// One small round button: into full screen, or out of it.
export function fullButton() {
  if (btn) return btn;
  btn = document.createElement('button'); btn.className = 'sndbtn fullbtn'; btn.type = 'button';
  const paint = () => { const f = isFull(); btn.innerHTML = ART(f); btn.setAttribute('aria-label', f ? 'Leave full screen' : 'Full screen'); btn.hidden = !canFull() || (installed() && !f); };
  btn.addEventListener('click', e => { e.stopPropagation(); if (isFull()) { remember(false); leaveFull(); } else { remember(true); enterFull(); } });
  document.addEventListener('fullscreenchange', paint); paint();
  return btn;
}
// Ask on the first touches, until it is granted (a browser may refuse the very first).
export function initFull() {
  if (!canFull() || installed()) return;
  let tries = 0;
  const ask = e => {
    if (e.target.closest && e.target.closest('.fullbtn')) return;
    if (!wants() || isFull() || ++tries > 3) { if (tries > 3 || isFull()) document.removeEventListener('pointerup', ask, true); return; }
    enterFull();
  };
  document.addEventListener('pointerup', ask, true);
  // Leaving with the phone's own gesture is a choice too.
  document.addEventListener('fullscreenchange', () => { if (!isFull() && document.visibilityState === 'visible') tries = 9; });
}
