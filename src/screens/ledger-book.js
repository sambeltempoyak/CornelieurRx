// The ledger of the Foundation: one book for all eight parts of her work. A thumb index runs down its edge; each of the
// eight buttons on top of the town opens the book at its own part.
//
// Every part begins with its seal. It is engraved the way banknotes are, a rosette of crossing waves, a different one for
// each part, and it gains a ring with every building. Under it stands how far the work has come, what it gives back, and
// one line for each building: when it was bought, what it is, how far it brought her. A line unfolds to its picture, and from there to its story.
//
// The book is light: a closed line is a few words. The picture and the story are made when a line is unfolded and
// thrown away when it closes, and only one line is open at a time.
import { S, on, upgrade } from '../core/store.js';
import { PILLARS, PILLAR, MAX_LEVEL, TOTAL_LEVELS } from '../content/pillars.js';
import { EARNS } from '../content/earns.js';
import { NOTES } from '../content/investment-notes.js';
import { levelCost, stagesBuilt } from '../sim/campus.js';
import { gbp, folk, bringsAll, newToHer, investPrice } from '../sim/economy.js';
import { SYMBOL, picOf, boughtAt, boughtLine, cite, after, gives } from '../ui/building-words.js';
import { openStory } from '../ui/building-story.js';
import { $, esc, reducedMotion } from '../ui/dom.js';
import { ICON } from '../ui/icons.js';
import { seal, cover } from '../ui/ledger-art.js';

let nav = null, open = '', seen = '';
const lv = id => S.levels[id] || 0;
const mark = id => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SYMBOL[id]}</svg>`;
// "20,000 patients, and doctors who ring" : the number is what counts, so it is written large
const counted = t => { const m = /^([\d.,]*\d(?: (?:million|billion))?)( .+)$/.exec(t); return m ? `<b>${esc(m[1])}</b>${esc(m[2])}` : `<b class="wordy">${esc(t)}</b>`; };
const date = (id, n) => { const b = boughtAt(id, n); return b ? `<time><b>${b.day}</b>${b.time}</time>` : `<time class="none">No. ${n}</time>`; };

const line = (id, n) => { const l = PILLAR[id].levels[n - 1]; return `<li class="lg-line" data-line="${id}:${n}"><button class="lg-row" aria-expanded="false">${date(id, n)}<span><b>${esc(l.building)}</b><em>${esc(l.stage)}</em></span><i class="lg-fold" aria-hidden="true"></i></button></li>`; };
// what the building is and why it follows the one before: a few lines, and the story tells the rest
const about = (id, n) => (NOTES[`${id}:${n}`] ? `<p class="lg-about">${esc(NOTES[`${id}:${n}`])}</p>` : '');
function coming(id) {
  const n = lv(id) + 1, p = PILLAR[id]; if (n > MAX_LEVEL) return '<li class="lg-last">The last line is written. This part is whole.</li>';
  const l = p.levels[n - 1], cost = levelCost(id, n - 1), short = cost - S.coins, left = MAX_LEVEL - n;
  return `<li class="lg-next"><p class="lg-pencil">Next, in pencil</p><h3>${esc(l.building)}</h3><p class="lg-after">${after(l)}</p><p>${esc(l.stage)}</p>${about(id, n)}<p class="lg-gives">${gives(id, n)}</p>
      <button class="lg-buy" data-buy="${id}" ${short > 0 ? 'disabled' : ''}><span>${n > 1 ? 'Build it' : 'Break ground'}</span><b class="num">${gbp(cost)}</b></button>
      <small>${short > 0 ? `The Foundation needs ${gbp(short)} more. Every shift brings it closer.` : S.boon && S.boon.id === id ? '10% less, thanks to a good answer in the town.' : esc(l.basis)}</small></li>
    ${left ? `<li class="lg-blank" style="--n:${Math.min(4, left)}"><span>${left === 1 ? 'one more line' : `${left} more lines`}, still blank</span></li>` : ''}`;
}
function part(p) {
  const n = lv(p.id), l = n && p.levels[n - 1], g = bringsAll(p.id, S.levels), e = EARNS[p.id];
  return `<header>${seal(p.id, n)}<div class="lg-seat">${mark(p.id)}</div>
      <h2 tabindex="-1">${esc(p.full)}</h2><p class="lg-what">${esc(p.measure.name)}: ${esc(p.measure.what)}</p></header>
    <p class="lg-far">${l ? counted(l.stage) : '<b class="wordy">Not begun yet</b>'}</p>
    <dl class="lg-sum"><div><dt>Buildings</dt><dd class="num">${n}<small>/${MAX_LEVEL}</small></dd></div><div><dt>To the Foundation</dt><dd class="num">${gbp(g.coins)}</dd></div><div><dt>Popularity</dt><dd class="num">${folk(newToHer(S.known, g.people), true)}</dd></div></dl>
    <p class="lg-each">${n ? 'every time a shift closes' : esc(p.summary)}</p>
    <ol class="lg-lines">${Array.from({ length: n }, (_, i) => line(p.id, i + 1)).join('')}${coming(p.id)}</ol>
    <details class="lg-note"><summary>How it pays its way</summary><p>${esc(e.how)} ${esc(e.real)}${cite([e.src, e.url])}</p></details>`;
}
function unfolded(id, n) {
  const l = PILLAR[id].levels[n - 1];
  return `<div class="lg-open"><div><img class="lg-pic" alt="" src="${picOf(id, n)}">${about(id, n)}
    <p class="lg-after">${after(l)}</p><p class="lg-when">${boughtLine(id, n)}. Its price was ${gbp(investPrice(id, n - 1))}.</p><p class="lg-gives">${gives(id, n)}</p>
    <button class="lg-read" data-story="${id}:${n}">Read its story</button><button class="lg-map" data-map="${id}:${n}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a7 7 0 0 0-7 7c0 5.200 7 13 7 13s7-7.800 7-13a7 7 0 0 0-7-7z" fill="currentColor"/><circle cx="12" cy="9" r="2.600" fill="#FFF3E6"/></svg>See it in the town</button></div></div>`;
}

const page = () => $('scr-ledger').querySelector('.lg-page');
function fold(key, on, still) {
  const li = page().querySelector(`[data-line="${key}"]`); if (!li) return;
  li.classList.toggle('on', on); li.firstElementChild.setAttribute('aria-expanded', on);
  const old = li.querySelector('.lg-open');
  if (on) {
    li.insertAdjacentHTML('beforeend', unfolded(...key.split(':')));
    const el = li.lastElementChild, h = el.scrollHeight;
    if (!still && !reducedMotion()) el.animate([{ height: 0, opacity: .2 }, { height: h + 'px', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.3,.7,.2,1)' });
  } else if (old) {
    const gone = () => old.remove(); if (still || reducedMotion()) return gone();
    old.animate([{ height: old.offsetHeight + 'px' }, { height: 0 }], { duration: 220, easing: 'ease-in-out' }).onfinish = gone;
  }
}
function toggle(key) { const was = open; open = was === key ? '' : key; if (was) fold(was, false); if (open) fold(open, true); setTimeout(look, 340); }

function sums() {
  const n = stagesBuilt(S.levels);
  $('lgPurse').innerHTML = `${ICON.foundation}<b class="num">${gbp(S.coins)}</b>`;
  $('lgAll').textContent = `${n} of ${TOTAL_LEVELS} buildings`;
}
const parts = () => [...page().querySelectorAll('.lg-part')];
const write = el => { el.innerHTML = part(PILLAR[el.dataset.part]); };
// The part that was asked for is written before the book comes in, the other seven once it lies still.
function render(first) {
  sums(); open = ''; if (!first) return parts().forEach(write);
  parts().forEach(el => { if (el.dataset.part === first) write(el); else el.innerHTML = ''; });
  const rest = () => {
    if (!$('scr-ledger').classList.contains('on')) return;
    const pg = page(), el = pg.querySelector(`[data-part="${first}"]`), y = pg.scrollTop - el.offsetTop;
    parts().forEach(x => { if (!x.firstChild) write(x); }); pg.scrollTop = el.offsetTop + y; look();
  };
  if (document.body.dataset.flow) window.addEventListener('crx-flow', rest, { once: true }); else rest();
}
// Which part lies open: its tab stands out.
let raf = 0;
function look() {
  raf = 0; const pg = page(), y = pg.scrollTop + pg.clientHeight * 0.3; let id = PILLARS[0].id;
  for (const el of pg.querySelectorAll('.lg-part')) if (el.offsetTop <= y) id = el.dataset.part;
  if (id === seen) return; seen = id;
  $('scr-ledger').querySelectorAll('[data-tab]').forEach(b => { const on = b.dataset.tab === id; b.classList.toggle('on', on); b.setAttribute('aria-current', on); });
}
function turnTo(id, still) {
  const pg = page(), el = pg.querySelector(`[data-part="${id}"]`), to = el.offsetTop - 4, far = Math.abs(to - pg.scrollTop) > pg.clientHeight * 1.5;
  if (still || reducedMotion()) { pg.scrollTop = to; return look(); }
  // a leaf turned rather than eight parts run past
  if (far) { pg.scrollTop = to; look(); el.animate([{ opacity: 0, transform: 'translate3d(26px,0,0)' }, { opacity: 1, transform: 'none' }], { duration: 340, easing: 'cubic-bezier(.2,.7,.2,1)' }); } else pg.scrollTo({ top: to, behavior: 'smooth' });
}
function buy(id) {
  if (!upgrade(id)) return;
  const n = lv(id), el = page().querySelector(`[data-part="${id}"]`); el.innerHTML = part(PILLAR[id]); sums();
  page().querySelectorAll('.lg-buy').forEach(b => { if (S.coins < levelCost(b.dataset.buy, lv(b.dataset.buy))) b.disabled = true; });
  if (open && open.startsWith(id + ':')) open = '';
  const li = el.querySelector(`[data-line="${id}:${n}"]`); if (li) { li.classList.add('fresh'); setTimeout(() => toggle(`${id}:${n}`), reducedMotion() ? 0 : 620); }
}

export function initLedger(navigate) {
  nav = navigate;
  const scr = $('scr-ledger');
  scr.innerHTML = `${cover()}<div class="lg-top"><button class="lg-back" id="lgBack" aria-label="Back to the town">${ICON.back}</button><div><h1>The ledger</h1><small id="lgAll"></small></div><span class="lg-purse" id="lgPurse" aria-label="The Foundation has"></span></div>
    <div class="lg-book"><div class="lg-page">${PILLARS.map(p => `<section class="lg-part" data-part="${p.id}" style="--c:${p.color}" aria-label="${esc(p.full)}"></section>`).join('')}<p class="lg-end">Here the book ends, for now.</p></div>
      <nav class="lg-tabs" aria-label="The eight parts">${PILLARS.map(p => `<button data-tab="${p.id}" style="--c:${p.color}" aria-label="${esc(p.full)}">${mark(p.id)}</button>`).join('')}</nav></div>`;
  $('lgBack').onclick = () => nav('home');
  page().addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(look); }, { passive: true });
  scr.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.tab) turnTo(b.dataset.tab);
    else if (b.dataset.buy) buy(b.dataset.buy);
    else if (b.dataset.story) openStory(b.dataset.story, () => { if (b.isConnected) b.focus({ preventScroll: true }); });
    else if (b.dataset.map) { const [id, n] = b.dataset.map.split(':'); nav('home', { building: [id, +n] }); }
    else if (b.classList.contains('lg-row')) toggle(b.parentElement.dataset.line);
  });
  on(what => { if (what === 'reset' && scr.classList.contains('on')) render(); });
  return {
    // arg: a part of her work ('rnd'), or one building in it ('rnd:3'), which lies unfolded
    show(arg) {
      const [id, n] = String(arg || PILLARS[0].id).split(':'), at = PILLAR[id] ? id : PILLARS[0].id;
      render(at); seen = ''; turnTo(at, true);
      if (n && +n <= lv(at)) { open = `${at}:${n}`; fold(open, true, true); const li = page().querySelector(`[data-line="${open}"]`); page().scrollTop = li.offsetTop - 60; look(); }
    },
    hide() { parts().forEach(el => { el.innerHTML = ''; }); open = ''; },   // a closed book weighs nothing
  };
}
