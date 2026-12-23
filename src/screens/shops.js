// The shops in town: a street of six shopfronts, and inside each one a room of
// its own where she tries things on. Her own clothes are in her wardrobe at
// home (screens/wardrobe.js); here she only buys.
//   the street: tap a shopfront to go in
//   inside: swipe or use the arrows; each piece goes on in a blink of light,
//   with its name and price on the card under her feet
import { S, on, buyOutfit, buyHair } from '../core/store.js';
import { OUTFITS, HAIR, TIERS, outfitCost, hairCost } from '../content/outfits.js';
import { stagesBuilt } from '../sim/campus.js';
import { gbp, shiftIncome } from '../sim/economy.js';
import { $, esc, toast } from '../ui/dom.js';
import { ICON } from '../ui/icons.js';
import { onBack } from '../ui/back.js';
import { showOcha, hideOcha, ochaPlay, ochaTry, ochaHas, ochaIs3d, ochaTurn } from '../ui/ocha.js';
import { garment, haircut } from '../ui/garment.js';
import { SHOPS, shopById, shopRoom, shopFront } from '../ui/shop-art.js';

const wait = ms => new Promise(r => setTimeout(r, ms));
const L = () => stagesBuilt(S.levels);
const pick = list => list[Math.floor(Math.random() * list.length)];
const SHOW = { dress: ['E059', 'E054', 'E052'], skirt: ['E059', 'E052', 'E053'], coat: ['E053', 'E052', 'E038'], hair: ['E058', 'E052'], any: ['E053', 'E052', 'E038'] };
const mark = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const MARK = {
  prev: mark('<path d="M14.5 5.5L8 12l6.5 6.5"/>'), next: mark('<path d="M9.5 5.5L16 12l-6.5 6.5"/>'),
  turn: mark('<path d="M4 12a8 3.5 0 1 0 3.5-2.700"/><path d="M8 5.5L7.300 9.5l4 .5"/>'),
};

let nav = null, scr = null, inside = null, offIn = null;   // inside: { shop, id, busy, want }

const stock = s => (s.kind === 'hair' ? HAIR.filter(h => ochaHas(h.id)) : OUTFITS.filter(o => o.tier === s.tier && ochaHas(o.id)));
const owns = (s, id) => (s.kind === 'hair' ? S.hairs.includes(id) : S.owned.includes(id));
const forSale = s => stock(s).filter(x => !owns(s, x.id));
const priceOf = (s, id) => (s.kind === 'hair' ? hairCost(id, L()) : outfitCost(id, L()));
const thumb = (s, it, size) => (s.kind === 'hair' ? haircut(it, size) : garment(it, size));

/* ---------- the street ---------- */
function street() {
  inside = null;
  scr.innerHTML = `<header class="shhead"><button class="back" id="shBack" aria-label="Back to the town">${ICON.back}</button><h1>The shops</h1><div class="rm-purse">${ICON.coin}<b class="num" id="shPurse">${gbp(S.coins)}</b></div></header>
    <div class="shstreet">${SHOPS.map((s, i) => {
    const all = stock(s), left = forSale(s), from = left.length ? Math.min(...left.map(x => priceOf(s, x.id))) : 0;
    return `<button class="shcard" data-shop="${s.id}" style="--i:${i};--a:${s.accent}" aria-label="${esc(s.name)}: ${esc(s.line)}">
        <span class="front">${shopFront(s)}<span class="sign">${esc(s.name)}</span><span class="win">${(left.length ? left : all).slice(0, 3).map(x => thumb(s, x, 34)).join('')}</span></span>
        <span class="cap"><b>${esc(s.kind === 'hair' ? 'Hair' : TIERS[s.tier].name)}</b><em>${left.length ? `${left.length} new · from ${gbp(from)}` : 'All hers'}</em></span></button>`;
  }).join('')}</div>`;
}

/* ---------- inside a shop ---------- */
function card() {
  const s = inside.shop, list = forSale(s);
  if (inside.bought) return `<div class="rm-card buy"><span class="txt"><span class="eyebrow">Wrapped</span><b>It goes home with her.</b></span>
    ${list.length ? '<button class="btn ghost" data-more="1">Keep looking</button>' : ''}<button class="btn" data-out="1"><span>Other shops</span></button></div>`;
  if (!inside.id || !list.length) return `<div class="rm-card"><span class="txt"><b>${s.kind === 'hair' ? 'Every cut here is already hers.' : 'Every piece here is already hers.'}</b><span class="eyebrow">New things arrive with the seasons</span></span><button class="btn ghost" data-out="1">Other shops</button></div>`;
  const it = stock(s).find(x => x.id === inside.id), p = priceOf(s, it.id), short = p - S.coins, i = list.findIndex(x => x.id === it.id);
  const shifts = Math.max(1, Math.ceil(short / Math.max(1, shiftIncome(L()))));
  return `<div class="rm-card buy"><span class="thumb">${thumb(s, it, s.kind === 'hair' ? 44 : 50)}</span>
    <span class="txt"><span class="eyebrow">${i + 1} of ${list.length}</span><b>${esc(it.name)}</b>
      ${short > 0 ? `<small>${gbp(short)} short: ${shifts > 40 ? 'one for a later chapter of her town.' : `about ${shifts} good ${shifts === 1 ? 'shift' : 'shifts'}.`}</small>` : ''}</span>
    <button class="btn" data-take="1" ${short > 0 || inside.busy ? 'disabled' : ''}>${gbp(p)}<span>Take it</span></button></div>`;
}
function draw() {
  if (!inside) return;
  const many = forSale(inside.shop).length > 1 && !inside.bought;
  scr.querySelector('#shArrows').innerHTML = many ? `<button class="rm-arrow l" data-step="-1" aria-label="The one before">${MARK.prev}</button><button class="rm-arrow r" data-step="1" aria-label="The next one">${MARK.next}</button>` : '';
  scr.querySelector('#shCard').innerHTML = card();
  scr.querySelector('#shPurse').textContent = gbp(S.coins);
}
function enter(id) {
  const s = shopById(id);
  inside = { shop: s, id: null, busy: false, want: null, bought: false };
  const cols = s.kind === 'hair' ? ['#F2A2B4', '#B79AE0', '#F6E7D3'] : stock(s).map(o => o.top);
  scr.innerHTML = `<div class="shin" style="--w:${s.wall[0]};--a:${s.accent}"><header class="shhead in"><button class="back" data-out="1" aria-label="Back to the shops">${ICON.back}</button><h1>${esc(s.name)}<small>${esc(s.line)}</small></h1><div class="rm-purse">${ICON.coin}<b class="num" id="shPurse">${gbp(S.coins)}</b></div></header>
    <div class="rm-stage" data-swipe="1"><div class="rm-set"><div class="rm-art">${shopRoom(s, cols)}</div><div class="rm-ocha" id="shOcha"></div><i class="shflash" id="shFlash"></i></div>
      <span id="shArrows"></span>
      <button class="rm-round turn" data-turn="1" aria-label="Turn her round" ${ochaIs3d() ? '' : 'hidden'}>${MARK.turn}</button>
      <div class="rm-foot" id="shCard"></div></div></div>`;
  showOcha(scr.querySelector('#shOcha'), { scene: 'boutique' });
  if (!offIn) offIn = onBack(() => { offIn = null; leave(true); });
  draw();
  const first = forSale(s)[0]; if (first) setTimeout(() => inside && inside.shop === s && tryOn(first.id), 350);
}
// Back on the street, in her own clothes.
function leave(fromBack) {
  if (!inside) return;
  if (!fromBack && offIn) { offIn(); offIn = null; }
  hideOcha(scr.querySelector('#shOcha'));
  ochaTry(S.wear, S.hair);
  street();
}
// She tries a piece on: a blink of light, and she is wearing it. A swipe made meanwhile is kept and followed.
async function tryOn(id) {
  const me = inside; if (!me) return;
  if (me.busy) { me.want = id; me.id = id; me.bought = false; draw(); return; }
  if (me.id === id && !me.bought && me.worn === id) return;
  me.busy = true; me.id = id; me.want = null; me.bought = false;
  draw();
  const fl = scr.querySelector('#shFlash'); if (fl) { fl.classList.remove('go'); void fl.offsetWidth; fl.classList.add('go'); }
  const hairy = me.shop.kind === 'hair';
  await Promise.all([ochaTry(hairy ? S.wear : id, hairy ? id : S.hair), wait(220)]);
  if (inside !== me) return;
  me.busy = false; me.worn = id;
  if (me.want && me.want !== id) { const w = me.want; me.want = null; return tryOn(w); }
  ochaTurn(0);
  const it = stock(me.shop).find(x => x.id === id);
  ochaPlay(pick(hairy ? SHOW.hair : SHOW[it && it.cut] || SHOW.any));
  draw();
}
function next(by) {
  if (!inside || inside.bought) return;
  const list = forSale(inside.shop); if (list.length < 2) return;
  const i = list.findIndex(x => x.id === inside.id);
  tryOn(list[(Math.max(0, i) + by + list.length) % list.length].id);
}
function take() {
  const me = inside; if (!me || me.busy || !me.id) return;
  const s = me.shop, it = stock(s).find(x => x.id === me.id), price = priceOf(s, it.id);
  const done = s.kind === 'hair' ? buyHair({ ...it, price }) : buyOutfit({ ...it, price });
  if (!done) { ochaPlay('E056'); return; }
  toast(s.kind === 'hair' ? `${it.name} hair, done.` : `${it.name} is hers now.`);
  me.bought = true; draw();
  setTimeout(() => { if (inside === me) ochaPlay(pick(['E055', 'E071', 'E014'])); }, 120);
}

function onClick(e) {
  const b = e.target.closest('button'); if (!b || !scr.contains(b)) return;
  const d = b.dataset;
  if (b.id === 'shBack') nav('home');
  else if (d.shop) enter(d.shop);
  else if (d.out) leave();
  else if (d.step) next(+d.step);
  else if (d.turn) ochaTurn(1);
  else if (d.take) take();
  else if (d.more) { inside.bought = false; const f = forSale(inside.shop)[0]; if (f) tryOn(f.id); else draw(); }
}
function swipes(el) {
  let x0 = null, y0 = 0, t0 = 0;
  el.addEventListener('pointerdown', e => { if (e.target.closest('button') || !e.target.closest('[data-swipe]')) { x0 = null; return; } x0 = e.clientX; y0 = e.clientY; t0 = e.timeStamp; });
  el.addEventListener('pointerup', e => {
    if (x0 === null) return; const dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
    if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.4 && e.timeStamp - t0 < 900) next(dx < 0 ? 1 : -1);
  });
  el.addEventListener('pointercancel', () => { x0 = null; });
  window.addEventListener('keydown', e => { if (!inside || !scr.classList.contains('on')) return; if (e.key === 'ArrowRight') next(1); else if (e.key === 'ArrowLeft') next(-1); });
}

export function initShops(navigate) {
  nav = navigate; scr = $('scr-shops');
  scr.addEventListener('click', onClick);
  swipes(scr);
  on(what => { if (what === 'tick' || !scr.classList.contains('on')) return; const p = scr.querySelector('#shPurse'); if (p) p.textContent = gbp(S.coins); });
  return {
    show(id) { if (id && SHOPS.some(s => s.id === id)) enter(id); else street(); },
    hide() { if (inside) { if (offIn) { offIn(); offIn = null; } hideOcha(scr.querySelector('#shOcha')); ochaTry(S.wear, S.hair); inside = null; } scr.innerHTML = ''; },
  };
}
