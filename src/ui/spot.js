// A building looked at from close by. The town itself moves in: the picture of it grows until the building fills the
// upper half, she steps back into the corner, and a card beside her tells about it, one small page at a time.
//
// Only the frame of the town is scaled, so nothing is painted on the way. When it stands still, that one spot is drawn
// once more at its new size (town-bake.js, shot) and laid over it, so it is sharp.
import { $, esc, reducedMotion } from './dom.js';
import { onBack } from './back.js';

const MS = 620, EASE = 'cubic-bezier(.5,.02,.16,1)';
let now = null;
export const spotted = () => !!now;

// at: { x, y, r, h } in city units: the middle of its ground, its reach to each side, its height.
// card: { over, name, pages: [[title, html]], book }. env: { scale, look(x), shot(x, y, w, h, px), step(on, still), ledger(entry) }
export function openSpot(at, card, env) {
  closeSpot(true);
  const box = $('homeCity'), town = $('homeTown'), k = env.scale, W = box.clientWidth, H = box.clientHeight, calm = reducedMotion();
  const z = Math.max(1.15, Math.min(2.4, W * 0.9 / (2 * at.r * k), H * 0.4 / (at.h * k)));
  const from = box.scrollLeft, to = Math.max(0, Math.min(box.scrollWidth - W, at.x * k - W / 2));
  const px = at.x * k - to, py = (at.y - at.h * 0.42) * k, keep = (v, min) => Math.max(min, Math.min(0, v));
  const tx = keep(W / 2 - z * px, W - z * W), ty = keep(H * 0.29 - z * py, H * 0.62 - z * H);   // its lower edge may rise as far as the card, which hides it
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
    <section class="spotcard" role="dialog" aria-label="${esc(card.name)}"><button class="sp-x" data-shut="1" aria-label="Close">×</button>
      <p class="sp-over">${esc(card.over)}</p><h2>${esc(card.name)}</h2><div class="sp-page" aria-live="polite"></div>
      <footer>${card.book ? '<button class="sp-book" data-book="1">In the ledger</button>' : ''}${n > 1 ? `<button class="sp-next" data-next="1"><span></span><i aria-hidden="true">${card.pages.map(() => '<b></b>').join('')}</i></button>` : ''}</footer></section>`;
  const page = el.querySelector('.sp-page'), next = el.querySelector('.sp-next');
  const turn = i => {
    at1 = (i + n) % n; page.classList.remove('turn'); void page.offsetWidth; page.innerHTML = card.pages[at1][1]; page.scrollTop = 0; page.classList.add('turn');
    if (next) { next.querySelector('span').textContent = card.pages[(at1 + 1) % n][0] || 'From the start'; next.querySelectorAll('b').forEach((b, j) => b.classList.toggle('on', j === at1)); }
  };
  turn(0);
  const t0 = performance.now();
  el.onclick = e => {
    if (e.target.closest('a')) return;
    if (e.target.closest('[data-shut]')) { if (performance.now() - t0 > 350) closeSpot(); }   // the touch that opened it does not close it
    else if (e.target.closest('[data-book]')) { closeSpot(true); env.ledger(card.book); }
    else if (n > 1 && e.target.closest('[data-next], .sp-page')) turn(at1 + 1);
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
