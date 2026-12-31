// A story on a few small pages: that of a medicine in the study (screens/study.js) and of a building (ui/building-story.js).
import { esc, reducedMotion } from './dom.js';

// A blank line starts a new paragraph. A paragraph of several lines is a list: its first line is the small heading.
export const paras = s => s.split('\n\n').map(p => { const [head, ...rows] = p.split('\n'); return rows.length ? `<h5>${esc(head)}</h5><ul>${rows.map(r => `<li>${esc(r)}</li>`).join('')}</ul>` : `<p>${esc(p)}</p>`; }).join('');

// pages: [{ title, care: a caution, html }]. Returns what to do with a key.
// They lie side by side and the finger pulls them, as on the cards of the town (ui/spot.js). A mouse can pull them too, the
// arrow keys turn them, and so do the dots and the name of the page that comes next.
export function layPages(box, pages) {
  const n = pages.length; let at = 0, g = null;
  box.innerHTML = `<div class="lf-pages" tabindex="0" role="group" aria-label="${n} page${n > 1 ? 's, swipe to turn' : ''}">${pages.map(p => `<section class="lf-page${p.care ? ' care' : ''}"><div>${p.title ? `<h4>${esc(p.title)}</h4>` : ''}${p.html}</div></section>`).join('')}</div>
    ${n > 1 ? `<div class="lf-nav"><span class="lf-dots">${pages.map((p, i) => `<button data-page="${i}" aria-label="Page ${i + 1} of ${n}: ${esc(p.title)}"></button>`).join('')}</span><button class="lf-next" data-page="next"></button></div>` : ''}`;
  const strip = box.querySelector('.lf-pages'), leaves = [...strip.children], dots = [...box.querySelectorAll('.lf-dots button')], next = box.querySelector('.lf-next');
  const mark = () => {
    at = Math.max(0, Math.min(n - 1, Math.round(strip.scrollLeft / Math.max(1, strip.clientWidth))));
    dots.forEach((d, i) => (i === at ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current')));
    if (next) { const to = at < n - 1 ? pages[at + 1].title : 'From the start'; if (next.textContent !== to) next.textContent = to; next.classList.toggle('first', at === n - 1); }
  };
  const turn = i => { const to = Math.max(0, Math.min(n - 1, i)); leaves[to].scrollTop = 0; strip.scrollTo({ left: to * strip.clientWidth, behavior: reducedMotion() ? 'auto' : 'smooth' }); };
  mark(); strip.addEventListener('scroll', mark, { passive: true });
  strip.onpointerdown = e => { g = e.pointerType === 'mouse' && !e.target.closest('a') ? [e.clientX, e.clientY] : null; };
  strip.onpointerup = e => { if (!g) return; const dx = e.clientX - g[0], far = Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(e.clientY - g[1]); g = null; if (far) { getSelection().removeAllRanges(); turn(at + (dx < 0 ? 1 : -1)); } };
  box.onclick = e => { const b = e.target.closest('[data-page]'); if (b) turn(b.dataset.page === 'next' ? (at + 1) % n : +b.dataset.page); };
  return e => {
    const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key], down = { ArrowDown: 60, ArrowUp: -60 }[e.key];
    if (e.altKey || e.ctrlKey || e.metaKey || !(by || down)) return;
    e.preventDefault(); if (by) turn(at + by); else leaves[at].scrollBy(0, down);
  };
}
