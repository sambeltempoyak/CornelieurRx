/* Shared DOM helpers. */
import { SOURCES } from '../data/sources.js';

export const $ = id => document.getElementById(id);
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function fmt(n) {
  const neg = n < 0; n = Math.floor(Math.abs(n));
  let s;
  if (n < 10000) s = n.toLocaleString('en-GB');
  else { const u = ['K', 'M', 'B', 'T']; let i = -1; while (n >= 1000 && i < 3) { n /= 1000; i++; } s = n.toFixed(n < 10 ? 2 : n < 100 ? 1 : 0) + u[i]; }
  return (neg ? '−' : '') + s;
}

let toastT;
export function toast(msg, ms = 2400) {
  const t = $('toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms);
}

export function modal(html) { $('modalBody').innerHTML = html; $('modal').classList.add('on'); }
export function closeModal() { $('modal').classList.remove('on'); }

export function sourceLink(id) {
  const s = SOURCES[id]; if (!s) return '';
  return `<a class="src" href="${esc(s.url)}" target="_blank" rel="noopener" title="${esc(s.cite)}">${esc(s.short)}</a>`;
}
