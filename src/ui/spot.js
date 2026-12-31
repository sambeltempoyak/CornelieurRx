// A building looked at from close by. The town itself moves in: the picture of it grows until the building fills the
// upper half, she steps back into the corner, and a card beside her tells about it, one small page at a time: they are swiped.
//
// Only the frame of the town is scaled, so nothing is painted on the way. When it stands still, that one spot is drawn
// once more at its new size (town-bake.js, shot) and laid over it, so it is sharp.
import { wide } from './device.js';
import { $, esc, reducedMotion } from './dom.js';
import { onBack } from './back.js';

const MS = 620, EASE = 'cubic-bezier(.5,.02,.16,1)';
let now = null;
export const spotted = () => !!now;

// at: { x, y, r, h, deep } in city units: the middle of its ground, its reach to each side, its height; deep = how far up the
// screen the lower edge of the town may rise for it (a bridge lies at that edge).
// card: { over, name, pages: [[title, html]], book }: without a page in the ledger the card is taller, for a longer story.
// env: { scale, look(x), shot(x, y, w, h, px), step(on, still), story(entry), ledger(entry) }
export function openSpot(at, card, env) {
  closeSpot(true);
  const box = $('homeCity'), town = $('homeTown'), k = env.scale, W = box.clientWidth, H = box.clientHeight, calm = reducedMotion();
  const beside = wide(), cx = beside ? 0.31 : 0.5;            // on a laptop the card stands beside the building, not under it
  const z = Math.max(1.15, Math.min(2.4, W * (beside ? 0.5 : 0.9) / (2 * at.r * k), H * (beside ? 0.6 : 0.4) / (at.h * k)));
  const from = box.scrollLeft, to = Math.max(0, Math.min(box.scrollWidth - W, at.x * k - W * cx));
  const px = at.x * k - to, py = (at.y - at.h * 0.42) * k, keep = (v, min) => Math.max(min, Math.min(0, v));
  const tx = keep(W * cx - z * px, W - z * W), ty = keep(H * (beside ? 0.52 : 0.29) - z * py, H * (beside ? 1 : at.deep || 0.62) - z * H);   // its lower edge may rise as far as the card, which hides it
  const close = `translate3d(${tx.toFixed(2)}px,${ty.toFixed(2)}px,0) scale(${z.toFixed(4)})`, far = 'translate3d(0,0,0) scale(1)', o = { duration: calm ? 0 : MS, easing: EASE, fill: 'both' };
  const me = now = { off: null, close, env };
  env.look((to + W / 2) / k);
  box.dataset.held = '1';                                     // the people hold still (street-life.js)
  env.step(true);
  // the slide along the street and the step towards it are one move
  const slide = town.animate([{ transform: 'translate3d(0,0,0)' }, { transform: `translate3d(${(from - to).toFixed(2)}px,0,0)` }], o);
  me.zoom = box.animate([{ transform: far }, { transform: close }], o);
  me.zoom.finished.then(() => {
    slide.cancel(); if (now !== me) return;
    box.scrollLeft = to;
    setTimeout(async () => {
      if (now !== me) return;
      const x = (to - tx / z) / k, y = -ty / z / k, w = W / z / k, h = H / z / k, pic = await env.shot(x, y, w, h, Math.min(3, k * z * Math.min(window.devicePixelRatio || 1, 2)));
      if (!pic || now !== me) return;
      pic.className = 'spotpic'; me.pic = pic; document.querySelector('#scr-home .citygrade').before(pic); requestAnimationFrame(() => pic.classList.add('in'));
    }, 60);
  }).catch(() => {});

  const el = $('homeSpot'), n = card.pages.length; let at1 = 0;
  el.hidden = false;
  el.innerHTML = `<button class="spotveil" data-shut="1" aria-label="Back to the town"></button><i class="spotlight" aria-hidden="true"></i>
    <section class="spotcard${card.book ? '' : ' long'}" role="dialog" aria-label="${esc(card.name)}"><button class="sp-x" data-shut="1" aria-label="Close">×</button>
      <p class="sp-over">${esc(card.over)}</p><h2>${esc(card.name)}</h2>
      <div class="sp-pages" tabindex="0" role="group" aria-label="${n > 1 ? `${n} pages, swipe to turn` : esc(card.name)}">${card.pages.map(([t, html]) => `<div class="sp-page">${t ? `<b class="sp-t">${esc(t)}</b>` : ''}${html}</div>`).join('')}</div>
      <footer>${card.book ? '<button class="sp-read" data-read="1">Read its story</button><button class="sp-book" data-book="1">In the ledger</button>' : ''}${n > 1 ? `<span class="sp-dots" aria-hidden="true">${card.pages.map(() => '<b></b>').join('')}</span>` : ''}</footer></section>`;
  // The pages lie side by side and the finger pulls them; the phone's own scrolling does the rest.
  const pages = el.querySelector('.sp-pages'), dots = [...el.querySelectorAll('.sp-dots b')];
  const mark = () => { at1 = Math.max(0, Math.min(n - 1, Math.round(pages.scrollLeft / Math.max(1, pages.clientWidth)))); dots.forEach((b, i) => b.classList.toggle('on', i === at1)); };
  const turn = i => pages.scrollTo({ left: Math.max(0, Math.min(n - 1, i)) * pages.clientWidth, behavior: calm ? 'auto' : 'smooth' });
  mark(); pages.addEventListener('scroll', mark, { passive: true });
  if (n > 1 && !calm) pages.classList.add('peek');   // the next page looks round the corner once
  pages.onkeydown = e => { const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (by) { e.preventDefault(); turn(at1 + by); } };
  // a stroke over the title or the foot of the card turns the page too, and so does a mouse
  let g = null; const sheet = el.querySelector('.spotcard');
  sheet.onpointerdown = e => { pages.classList.remove('peek'); g = e.pointerType === 'mouse' || !e.target.closest('.sp-pages') ? { x: e.clientX, y: e.clientY } : null; };
  sheet.onpointerup = e => { if (!g) return; const dx = e.clientX - g.x, far = Math.abs(dx) > 30 && Math.abs(dx) > Math.abs(e.clientY - g.y) * 1.3; g = null; if (far) { turn(at1 + (dx < 0 ? 1 : -1)); swiped = performance.now(); } };
  const t0 = performance.now(); let swiped = -1e3;
  el.onclick = e => {
    if (e.target.closest('a') && performance.now() - swiped > 80) return;
    if (performance.now() - swiped < 80) { e.preventDefault(); return; }   // the end of a stroke is not a tap
    if (e.target.closest('[data-shut]')) { if (performance.now() - t0 > 350) closeSpot(); }   // the touch that opened it does not close it
    else if (e.target.closest('[data-read]')) env.story(card.book);
    else if (e.target.closest('[data-book]')) { closeSpot(true); env.ledger(card.book); }
  };
  me.off = onBack(() => { me.off = null; closeSpot(); });
}

export function closeSpot(still = false) {
  const me = now; if (!me) return; now = null;
  if (me.off) me.off();
  const box = $('homeCity'), el = $('homeSpot'), end = () => { me.zoom.cancel(); delete box.dataset.held; };
  el.onclick = null; if (me.pic) me.pic.remove();
  el.hidden = true; el.innerHTML = '';
  me.env.step(false, still);
  if (still || reducedMotion()) return end();
  const back = box.animate([{ transform: getComputedStyle(box).transform }, { transform: 'translate3d(0,0,0) scale(1)' }], { duration: 480, easing: 'cubic-bezier(.4,0,.15,1)', fill: 'both' });
  me.zoom.cancel();
  back.finished.then(() => { back.cancel(); if (!now) delete box.dataset.held; }).catch(() => {});
}
