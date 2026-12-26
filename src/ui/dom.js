// Small DOM helpers shared by every screen.
import { onBack } from './back.js';
export const $ = id => document.getElementById(id);
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function fmt(n) {
  n = Math.floor(n);
  if (n < 10000) return n.toLocaleString('en-GB');
  const units = ['K', 'M', 'B'];
  let i = -1;
  while (n >= 1000 && i < units.length - 1) { n /= 1000; i++; }
  return n.toFixed(n < 10 ? 2 : n < 100 ? 1 : 0) + units[i];
}
export const fmt1 = n => (n < 10 ? n.toFixed(1) : fmt(n));

let toastTimer;
// act: [what its button says, what it does]
export function toast(msg, ms = 2600, act = null) {
  const t = $('toast');
  t.textContent = msg; t.classList.toggle('ask', !!act);
  if (act) { const b = t.appendChild(document.createElement('button')); b.textContent = act[0]; b.onclick = () => { t.classList.remove('on', 'ask'); act[1](); }; }
  t.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('on'), ms);
}

// Bottom sheet. Returns the sheet element so the caller can wire buttons.
let onClose = null, offBack = null, openedAt = 0;
const noBack = () => { if (offBack) { offBack(); offBack = null; } };
export function sheet(html, { closable = true, closed = null } = {}) {
  const scrim = $('scrim');
  scrim.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${closable ? '<i class="grab" aria-hidden="true"></i>' : ''}${html}</div>`;
  scrim.classList.add('on');
  scrim.dataset.closable = closable ? '1' : '';
  onClose = closed; openedAt = performance.now();
  // the phone's back button closes a card that may be closed
  if (closable) { if (!offBack) offBack = onBack(() => { offBack = null; closeSheet(); }); } else noBack();
  swipeDown(scrim.firstElementChild, closable);
  const first = scrim.querySelector('button, a');
  if (first) first.focus({ preventScroll: true });
  return scrim.firstElementChild;
}
export function closeSheet() {
  const scrim = $('scrim');
  if (!scrim.classList.contains('on')) return;
  scrim.classList.remove('on');
  leave(scrim, scrim.firstElementChild);
  scrim.innerHTML = '';
  noBack();
  const fn = onClose; onClose = null;
  if (fn) fn();
}
// The card itself is gone at once, so another can open; what slides away is only its picture.
function leave(scrim, el) {
  if (!el || reducedMotion() || /100%/.test(el.style.transform)) return;
  const out = document.createElement('div'), y = el.scrollTop;
  out.className = 'scrim on going'; out.style.background = getComputedStyle(scrim).background; out.inert = true; out.setAttribute('aria-hidden', 'true');
  out.appendChild(el); scrim.after(out); el.scrollTop = y;
  setTimeout(() => out.remove(), 230);
}
// A card is pulled down by its top edge to close it.
function swipeDown(el, closable) {
  const grab = closable && el.querySelector('.grab'); if (!grab) return;
  let y0 = null, dy = 0;
  grab.addEventListener('pointerdown', e => { y0 = e.clientY; dy = 0; try { grab.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } });
  grab.addEventListener('pointermove', e => {
    if (y0 === null) return; dy = Math.max(0, e.clientY - y0);
    el.style.animation = 'none'; el.style.transition = 'none'; el.style.transform = `translateY(${dy}px)`;
  });
  const end = () => {
    if (y0 === null) return; y0 = null;
    if (dy > 70) { el.style.transition = 'transform .16s ease-in'; el.style.transform = 'translateY(100%)'; setTimeout(() => { if (el.isConnected) closeSheet(); }, 150); }
    else { el.style.transition = 'transform .2s'; el.style.transform = ''; }
  };
  grab.addEventListener('pointerup', end); grab.addEventListener('pointercancel', end);
}
export function initSheet() {
  const scrim = $('scrim');
  // A card opened by a touch must not be closed by that same touch's click, which lands on the dim area around it.
  scrim.addEventListener('click', e => { if (e.target === scrim && scrim.dataset.closable && performance.now() - openedAt > 400) closeSheet(); });
  window.addEventListener('keydown', e => { if (e.key === 'Escape' && scrim.dataset.closable) closeSheet(); });
}

export const reducedMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
