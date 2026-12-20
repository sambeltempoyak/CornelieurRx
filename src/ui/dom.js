// Small DOM helpers shared by every screen.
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
export function toast(msg, ms = 2600) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('on'), ms);
}

// Bottom sheet. Returns the sheet element so the caller can wire buttons.
let onClose = null;
export function sheet(html, { closable = true, closed = null } = {}) {
  const scrim = $('scrim');
  scrim.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`;
  scrim.classList.add('on');
  scrim.dataset.closable = closable ? '1' : '';
  onClose = closed;
  const first = scrim.querySelector('button, a');
  if (first) first.focus({ preventScroll: true });
  return scrim.firstElementChild;
}
export function closeSheet() {
  const scrim = $('scrim');
  if (!scrim.classList.contains('on')) return;
  scrim.classList.remove('on');
  scrim.innerHTML = '';
  const fn = onClose; onClose = null;
  if (fn) fn();
}
export function initSheet() {
  const scrim = $('scrim');
  scrim.addEventListener('click', e => { if (e.target === scrim && scrim.dataset.closable) closeSheet(); });
  window.addEventListener('keydown', e => { if (e.key === 'Escape' && scrim.dataset.closable) closeSheet(); });
}

export const reducedMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
