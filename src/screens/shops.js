// The shops in town: Oxford Street at night with four of them open, and inside
// each one a room of its own where she tries things on. Her own clothes are in
// her wardrobe at home (screens/wardrobe.js); here she only buys.
//   the street: slide it left and right, tap a shop and it lights up, then she goes in
//   inside: swipe or use the arrows; each piece goes on in a blink of light.
//   Its name stands above her in lettering of its own, its price and a bank
//   card to pay with below, and the drop calls the tailor for another colour.
import { S, on, buyOutfit, buyHair } from '../core/store.js';
import { OUTFITS, HAIR, outfitCost, hairCost } from '../content/outfits.js';
import { stagesBuilt } from '../sim/campus.js';
import { gbp, shiftIncome } from '../sim/economy.js';
import { $, esc, toast } from '../ui/dom.js';
import { ICON } from '../ui/icons.js';
import { onBack } from '../ui/back.js';
import { showOcha, hideOcha, ochaPlay, ochaTry, ochaHas, ochaIs3d, ochaTurn, ochaDye, ochaCloth } from '../ui/ocha.js';
import { tailor } from '../ui/tailor.js';
import { SHOPS, shopById, shopRoom } from '../ui/shop-art.js';
import { streetArt, litArt, doorBox, signBox, nearBox, doorAt } from '../ui/street-art.js';

const wait = ms => new Promise(r => setTimeout(r, ms));
const L = () => stagesBuilt(S.levels);
const pick = list => list[Math.floor(Math.random() * list.length)];
const SHOW = { dress: ['E059', 'E054', 'E052'], skirt: ['E059', 'E052', 'E053'], coat: ['E053', 'E052', 'E038'], hair: ['E058', 'E052'], any: ['E053', 'E052', 'E038'] };
const mark = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const MARK = {
  prev: mark('<path d="M14.5 5.5L8 12l6.5 6.5"/>'), next: mark('<path d="M9.5 5.5L16 12l-6.5 6.5"/>'),
  dye: mark('<path d="M12 3.500c3.500 4.200 5.500 7 5.500 10a5.500 5.500 0 0 1-11 0c0-3 2-5.800 5.500-10z"/><path d="M9.300 14.500a2.800 2.800 0 0 0 2.300 2.500"/>'),
  turn: mark('<path d="M4 12a8 3.5 0 1 0 3.5-2.700"/><path d="M8 5.5L7.300 9.5l4 .5"/>'),
};

let nav = null, scr = null, inside = null, offIn = null;   // inside: { shop, id, busy, want }

const stock = s => (s.kind === 'hair' ? HAIR.filter(h => ochaHas(h.id)) : OUTFITS.filter(o => s.tiers.includes(o.tier) && ochaHas(o.id)));
const owns = (s, id) => (s.kind === 'hair' ? S.hairs.includes(id) : S.owned.includes(id));
const forSale = s => stock(s).filter(x => !owns(s, x.id));
const priceOf = (s, id) => (s.kind === 'hair' ? hairCost(id, L()) : outfitCost(id, L()));

/* ---------- the street ---------- */
const colsOf = s => (s.kind === 'hair' ? ['#F2A2B4', '#B79AE0', '#F6E7D3'] : stock(s).map(o => o.top));
// Each shop carries its own sign, drawn into the street (ui/street-art.js); she stands in the middle of the road. The picture is wider than the
// page: it opens on the middle and slides to a shop that is still to come on either side.
function street() {
  inside = null;
  const door = (s, i, at, more = '') => `<button class="shdoor" data-shop="${s.id}" style="${at}"${more}></button>`;
  scr.innerHTML = `<div class="shtown" id="shTown"><div class="shpic">${streetArt(SHOPS, colsOf)}
      ${SHOPS.map((s, i) => { const left = forSale(s), from = left.length ? Math.min(...left.map(x => priceOf(s, x.id))) : 0;
    return door(s, i, doorBox(i), ` aria-label="${esc(s.name)}, ${esc(s.label)}. ${left.length ? `${left.length} new, from ${gbp(from)}` : 'Everything here is hers'}"`); }).join('')}
      ${SHOPS.map((s, i) => (signBox(i) ? door(s, i, signBox(i), ' tabindex="-1" aria-hidden="true"') : '')).join('')}
      ${[0, 1].map(k => `<button class="shdoor" data-soon="1" style="${nearBox(k)}" aria-label="An empty shop"></button>`).join('')}
      <div class="shher" id="shOcha"></div></div></div>
    <button class="shpan l" data-pan="-1" aria-label="Further left">${MARK.prev}</button><button class="shpan r" data-pan="1" aria-label="Further right">${MARK.next}</button>
    <header class="shhead"><button class="back" id="shBack" aria-label="Back to the town">${ICON.back}</button><h1>Oxford Street</h1><div class="rm-purse">${ICON.coin}<b class="num" id="shPurse">${gbp(S.coins)}</b></div></header>`;
  showOcha(scr.querySelector('#shOcha'), { scene: 'street' });
  const town = scr.querySelector('#shTown'), mid = () => (town.scrollWidth - town.clientWidth) / 2;
  const ends = () => { scr.querySelector('.shpan.l').hidden = town.scrollLeft < 8; scr.querySelector('.shpan.r').hidden = town.scrollLeft > 2 * mid() - 8; };
  town.addEventListener('scroll', ends, { passive: true });
  town.scrollLeft = mid(); ends();
}
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// The shop that is tapped lights up, windows, sign and pavement; then the picture comes closer to its door and the room opens.
function walkTo(i, then) {
  const pic = scr.querySelector('.shpic'); if (!pic) return then();
  const lit = document.createElement('div'); lit.className = 'shlit'; lit.innerHTML = litArt(SHOPS, i, colsOf); pic.insertBefore(lit, pic.querySelector('.shdoor'));
  pic.classList.add('to'); pic.style.transformOrigin = doorAt(i); if (still()) { setTimeout(then, 260); return; }
  setTimeout(() => pic.classList.add('near'), 620); setTimeout(then, 1040);
}

/* ---------- inside a shop ---------- */
// her name for it above, in its own lettering
function title() {
  const it = inside.id && stock(inside.shop).find(x => x.id === inside.id);
  if (!it || inside.dyeing) return '';
  return `<b class="t-${it.id}" ${it.name.length > 17 ? 'data-long="1"' : ''}>${esc(it.name)}</b>`;
}
const CARD = `<svg viewBox="0 0 92 60" aria-hidden="true"><defs><linearGradient id="pcA" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F7C3A8"/><stop offset=".5" stop-color="#EFA0B8"/><stop offset="1" stop-color="#A58ADB"/></linearGradient><linearGradient id="pcB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FBE9B4"/><stop offset="1" stop-color="#C9983B"/></linearGradient></defs>
  <g transform="rotate(-7 36 32)"><rect x="4" y="13" width="62" height="40" rx="6" fill="#1C1740" opacity=".35" transform="translate(-2 4)"/><rect x="4" y="13" width="62" height="40" rx="6" fill="url(#pcA)"/><path d="M4 40Q34 20 66 26v21a6 6 0 0 1-6 6H10a6 6 0 0 1-6-6z" fill="#fff" opacity=".16"/><rect x="11" y="25" width="11" height="9" rx="2" fill="url(#pcB)"/><path d="M11 29.500h11M16.500 25v9" stroke="#8E6A24" stroke-width=".8"/><path d="M11 43h24M41 43h9" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".85"/></g>
  <g class="waves" fill="none" stroke="#FFF3DC" stroke-width="3" stroke-linecap="round"><path d="M72 24q5 6.500 0 14"/><path d="M78 19q8.500 11.500 0 24"/><path d="M84 14q12 16.500 0 34"/></g></svg>`;
function foot() {
  const s = inside.shop, list = forSale(s);
  if (inside.bought) return `<p class="pay-say">It goes home with her.</p><div class="pay-end">${list.length ? '<button class="tl-link" data-more="1">Keep looking</button>' : ''}<button class="tl-link" data-out="1">Back to the street</button></div>`;
  if (list.length && !inside.id) return '';   // the first piece is on its way
  if (!list.length) return `<p class="pay-say">${s.kind === 'hair' ? 'Every cut here is already hers.' : 'Everything here is already hers.'}</p><div class="pay-end"><button class="tl-link" data-out="1">Back to the street</button></div>`;
  const p = priceOf(s, inside.id), short = p - S.coins, shifts = Math.max(1, Math.ceil(short / Math.max(1, shiftIncome(L()))));
  return `<b class="pay-price num t-${inside.id}">${gbp(p)}</b>
    <button class="paycard ${short > 0 ? 'short' : ''}" data-take="1" ${inside.busy ? 'disabled' : ''} aria-label="Pay ${gbp(p)} by card">${CARD}</button>
    <small class="pay-note">${short > 0 ? (shifts > 40 ? 'One for a later chapter of her town' : `${gbp(short)} short, about ${shifts} good ${shifts === 1 ? 'shift' : 'shifts'}`) : 'Tap to pay'}</small>`;
}
function draw() {
  if (!inside) return;
  const many = forSale(inside.shop).length > 1 && !inside.bought && !inside.dyeing, cloth = inside.shop.kind === 'fit' && inside.id && !inside.bought && !inside.dyeing && ochaCloth(inside.id);
  scr.querySelector('#shArrows').innerHTML = many ? `<button class="rm-arrow l" data-step="-1" aria-label="The one before">${MARK.prev}</button><button class="rm-arrow r" data-step="1" aria-label="The next one">${MARK.next}</button>` : '';
  scr.querySelector('#shTitle').innerHTML = title();
  scr.querySelector('.shin').classList.toggle('dyeing', !!inside.dyeing);
  if (!inside.dyeing) scr.querySelector('#shCard').innerHTML = foot();
  const d = scr.querySelector('#shDye'); d.hidden = !cloth; if (cloth) d.style.setProperty('--c', inside.dyes[inside.id] || cloth.col);
  scr.querySelector('#shPurse').textContent = gbp(S.coins);
}
// The tailor: any piece can be ordered in a colour of her own, at no extra cost.
function dyeing() {
  const me = inside, id = me.id, cloth = ochaCloth(id); if (!cloth || me.busy) return;
  const was = me.dyes[id] || null, end = hex => { if (inside !== me) return; me.dyeing = false; if (hex) me.dyes[id] = hex; else delete me.dyes[id]; ochaDye({ ...S.dyes, ...me.dyes }); draw(); };
  me.dyeing = true; draw();
  tailor(scr.querySelector('#shCard'), { start: was, made: cloth.col, cloth: cloth.name, done: 'Order it so', onPick: hex => ochaDye({ ...S.dyes, ...me.dyes, [id]: hex }), onDone: end, onCancel: () => end(was) });
}
// Why the shop is called that, with where the story comes from.
function story() {
  const s = inside.shop, el = scr.querySelector('#shStory'); el.hidden = !el.hidden; if (el.hidden) return;
  el.innerHTML = `<p>${esc(s.story)}</p><a href="${esc(s.link)}" target="_blank" rel="noopener">${esc(s.by)}</a>`;
}
function enter(id) {
  const s = shopById(id);
  hideOcha(scr.querySelector('#shOcha'));
  inside = { shop: s, id: null, busy: false, want: null, bought: false, dyeing: false, dyes: {} };   // dyes: colours ordered here and not yet paid for
  scr.innerHTML = `<div class="shin" style="--w:${s.wall[0]};--a:${s.accent};--f0:${s.floor[0]}"><header class="shhead in"><button class="back" data-out="1" aria-label="Back to the street">${ICON.back}</button><button class="shname" data-story="1" aria-label="${esc(s.name)}: why it is called that"><b class="t-${s.id}">${esc(s.name)}</b><small>${esc(s.line)}</small></button><div class="rm-purse">${ICON.coin}<b class="num" id="shPurse">${gbp(S.coins)}</b></div></header>
    <div class="rm-stage" data-swipe="1"><div class="rm-set"><div class="rm-art">${shopRoom(s, colsOf(s))}</div><div class="rm-ocha" id="shOcha"></div><i class="shflash" id="shFlash"></i></div>
      <div class="shtitle" id="shTitle" aria-live="polite"></div><div class="shstory" id="shStory" hidden></div>
      <span id="shArrows"></span>
      <button class="rm-round dye" id="shDye" data-dye="1" aria-label="Ask the tailor for another colour" hidden>${MARK.dye}</button>
      <button class="rm-round turn" data-turn="1" aria-label="Turn her round" ${ochaIs3d() ? '' : 'hidden'}>${MARK.turn}</button>
      <div class="rm-foot pay" id="shCard"></div></div></div>`;
  showOcha(scr.querySelector('#shOcha'), { scene: 'boutique' });
  if (!offIn) offIn = onBack(() => { offIn = null; leave(true); });
  draw();
  const first = forSale(s)[0]; if (first) setTimeout(() => inside && inside.shop === s && tryOn(first.id), 350);
}
// Back on the street, in her own clothes.
function leave(fromBack) {
  if (!inside) return;
  if (!fromBack && offIn) { offIn(); offIn = null; }
  ochaTry(S.wear, S.hair);
  hideOcha(scr.querySelector('#shOcha'));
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
  await Promise.all([ochaTry(hairy ? S.wear : id, hairy ? id : S.hair, { ...S.dyes, ...me.dyes }), wait(220)]);
  if (inside !== me) return;
  me.busy = false; me.worn = id;
  if (me.want && me.want !== id) { const w = me.want; me.want = null; return tryOn(w); }
  ochaTurn(0);
  const it = stock(me.shop).find(x => x.id === id);
  ochaPlay(pick(hairy ? SHOW.hair : SHOW[it && it.cut] || SHOW.any));
  draw();
}
function next(by) {
  if (!inside || inside.bought || inside.dyeing) return;
  const list = forSale(inside.shop); if (list.length < 2) return;
  const i = list.findIndex(x => x.id === inside.id);
  tryOn(list[(Math.max(0, i) + by + list.length) % list.length].id);
}
function take() {
  const me = inside; if (!me || me.busy || !me.id) return;
  const s = me.shop, it = stock(s).find(x => x.id === me.id), price = priceOf(s, it.id);
  const done = s.kind === 'hair' ? buyHair({ ...it, price }) : buyOutfit({ ...it, price, dye: me.dyes[it.id] });
  const pay = scr.querySelector('.paycard'); if (pay) { pay.classList.remove('no', 'yes'); void pay.offsetWidth; pay.classList.add(done ? 'yes' : 'no'); }
  if (!done) { ochaPlay('E056'); return; }
  toast(s.kind === 'hair' ? `${it.name} hair, done.` : `${it.name} is hers now.`);
  me.bought = true; setTimeout(() => { if (inside === me) draw(); }, 700);
  setTimeout(() => { if (inside === me) ochaPlay(pick(['E055', 'E071', 'E014'])); }, 120);
}

function onClick(e) {
  const b = e.target.closest('button'); if (!b || !scr.contains(b)) return;
  const d = b.dataset;
  if (b.id === 'shBack') nav('home');
  else if (d.shop) { if (scr.querySelector('.shpic.to')) return; walkTo(SHOPS.findIndex(s => s.id === d.shop), () => scr.classList.contains('on') && enter(d.shop)); }
  else if (d.pan) { const t = scr.querySelector('#shTown'); t.scrollBy({ left: d.pan * t.clientWidth * .45, behavior: still() ? 'auto' : 'smooth' }); }
  else if (d.soon) toast('Still dark inside. A new shop opens here one day.');
  else if (d.dye) dyeing();
  else if (d.story) story();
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
    hide() { if (inside) { if (offIn) { offIn(); offIn = null; } hideOcha(scr.querySelector('#shOcha')); ochaTry(S.wear, S.hair); inside = null; } else { const h = scr.querySelector('#shOcha'); if (h) hideOcha(h); } scr.innerHTML = ''; },
  };
}
