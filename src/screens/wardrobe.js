// Her clothes, in two rooms.
//  - The dressing room (the mansion's Wardrobe): she stands in the middle and
//    wears the next thing she owns at each swipe or tap of an arrow.
//  - The boutique: the same swipe goes through what she does not own yet. Each
//    piece is put on behind the fitting room curtain; she steps out wearing it
//    with the price tag still on, and it is taken or left.
// No lists and no panels: one piece at a time, on her.
import { S, buyOutfit, wear, buyHair, wearHair } from '../core/store.js';
import { OUTFITS, HAIR, TIERS, outfitCost, hairCost } from '../content/outfits.js';
import { stagesBuilt } from '../sim/campus.js';
import { gbp, shiftIncome } from '../sim/economy.js';
import { esc, toast } from '../ui/dom.js';
import { ICON } from '../ui/icons.js';
import { showOcha, ochaPlay, ochaTry, ochaHas, ochaIs3d, ochaTurn } from '../ui/ocha.js';
import { garment, haircut } from '../ui/garment.js';
import { dressingRoom, boutiqueRoom } from '../ui/room-art.js';

const wait = ms => new Promise(r => setTimeout(r, ms));
const L = () => stagesBuilt(S.levels);
const outfit = id => OUTFITS.find(o => o.id === id);
const hair = id => HAIR.find(h => h.id === id);
const pick = list => list[Math.floor(Math.random() * list.length)];
// what she does when she steps out, by the kind of piece (E codes of the game clips)
const SHOW = { dress: ['E059', 'E054', 'E052'], skirt: ['E059', 'E052', 'E053'], coat: ['E053', 'E052', 'E038'], hair: ['E058', 'E052'], any: ['E053', 'E052', 'E038'] };

// the page's own marks, one weight and one corner like the rest of the game's icons
const mark = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const MARK = {
  prev: mark('<path d="M14.500 5.500L8 12l6.500 6.500"/>'), next: mark('<path d="M9.500 5.500L16 12l-6.500 6.500"/>'),
  fit: mark('<path d="M12 8.500V7a2 2 0 1 0-2-2"/><path d="M12 8.500L3.500 15a1 1 0 0 0 .600 1.800h15.800a1 1 0 0 0 .600-1.800z"/>'),
  hair: mark('<rect x="3.500" y="6" width="17" height="5" rx="1.500"/><path d="M6.500 11v7M9.300 11v7M12 11v7M14.700 11v7M17.500 11v7"/>'),
  shop: mark('<path d="M5 8.500h14l-1 11.500H6z"/><path d="M9 8.500V7a3 3 0 0 1 6 0v1.500"/>'),
  turn: mark('<path d="M4 12a8 3.500 0 1 0 3.500-2.700"/><path d="M8 5.500L7.300 9.500l4 .500"/>'),
  home: mark('<path d="M6 20V9.500a6 6 0 0 1 12 0V20"/><path d="M4 20h16"/><path d="M12 5v15"/>'),
};

let root = null, drawer = 'fit', shop = null;   // shop: { kind, id, busy, want } while the boutique is open
let settle = 0;

/* ---------- what there is to go through ---------- */
const ownedCols = () => OUTFITS.filter(o => S.owned.includes(o.id) && o.id !== S.wear).map(o => o.top);
const mine = kind => (kind === 'hair' ? HAIR.filter(h => S.hairs.includes(h.id)) : OUTFITS.filter(o => S.owned.includes(o.id)));
const forSale = kind => (kind === 'hair' ? HAIR.filter(h => !S.hairs.includes(h.id) && ochaHas(h.id)) : OUTFITS.filter(o => !S.owned.includes(o.id) && ochaHas(o.id)));
const priceOf = (kind, id) => (kind === 'hair' ? hairCost(id, L()) : outfitCost(id, L()));
const step = (list, id, by) => { const i = list.findIndex(x => x.id === id); return list[(Math.max(0, i) + by + list.length) % list.length]; };
const dots = (n, i) => (n > 1 ? `<span class="rm-dots" aria-hidden="true">${Array.from({ length: n }, (_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</span>` : '');
const kinds = (now, counts) => `<div class="rm-kinds" role="tablist" aria-label="What to change">${[['fit', 'Outfits', MARK.fit], ['hair', 'Hair', MARK.hair]].map(([k, name, m]) =>
  `<button role="tab" data-kind="${k}" class="${now === k ? 'on' : ''}" aria-selected="${now === k}" aria-label="${name}" ${counts[k] ? '' : 'disabled'}>${m}<span>${name}</span></button>`).join('')}</div>`;
const arrows = many => (many ? `<button class="rm-arrow l" data-step="-1" aria-label="The one before">${MARK.prev}</button><button class="rm-arrow r" data-step="1" aria-label="The next one">${MARK.next}</button>` : '');

/* ---------- the dressing room ---------- */
function plate() {
  const list = mine(drawer), now = drawer === 'hair' ? hair(S.hair) : outfit(S.wear), i = list.findIndex(x => x.id === now.id);
  return `<div class="rm-card"><span class="thumb">${drawer === 'hair' ? haircut(now, 44) : garment(now, 50)}</span>
    <span class="txt"><span class="eyebrow">${drawer === 'hair' ? 'Hair' : esc(TIERS[now.tier].name)} · ${i + 1} of ${list.length}</span><b>${esc(now.name)}</b>${dots(list.length, i)}</span></div>`;
}
function room() {
  const n = forSale('fit').length + forSale('hair').length;
  return `<div class="wr" id="wr"><div class="rm-stage" id="wrStage" data-swipe="1"><div class="rm-set"><div class="rm-art" id="wrArt">${dressingRoom(ownedCols())}</div><div class="rm-ocha" id="wardOcha"></div><i class="rm-veil"></i></div>
      <div id="wrKinds">${kinds(drawer, { fit: 1, hair: 1 })}</div>
      <div class="rm-side"><div class="rm-purse">${ICON.coin}<b class="num" id="wrPurse">${gbp(S.coins)}</b></div>
        <button class="rm-pill" data-shop="1" aria-label="Go to the boutique">${MARK.shop}<span>Boutique</span>${n ? `<i class="num">${n}</i>` : ''}</button></div>
      <span id="wrArrows">${arrows(mine(drawer).length > 1)}</span>
      <button class="rm-round turn" data-turn="1" aria-label="Turn her round" ${ochaIs3d() ? '' : 'hidden'}>${MARK.turn}</button>
      <div class="rm-foot" id="wrPlate">${plate()}</div></div>
    <div class="btq" id="btq" hidden></div></div>`;
}

// Put the room into `body` (the mansion's page). Safe to call again: it then only refreshes.
export function mountWardrobe(body) {
  if (root && root.isConnected && body.contains(root)) { refreshWardrobe(); return; }
  body.innerHTML = room(); root = body.querySelector('#wr'); shop = null;
  root.addEventListener('click', onClick);
  swipes(root);
  showOcha(root.querySelector('#wardOcha'), { scene: 'wardrobe' });
}
// Something about her clothes or purse changed.
export function refreshWardrobe() {
  if (!root || !root.isConnected) return;
  root.querySelector('#wrPlate').innerHTML = plate();
  root.querySelector('#wrKinds').innerHTML = kinds(drawer, { fit: 1, hair: 1 });
  root.querySelector('#wrArrows').innerHTML = arrows(mine(drawer).length > 1);
  root.querySelector('#wrPurse').textContent = gbp(S.coins);
  root.querySelector('#wrArt').innerHTML = dressingRoom(ownedCols());
  root.querySelector('.rm-round.turn').hidden = !ochaIs3d();
  if (shop) root.querySelector('#btqPurse').textContent = gbp(S.coins);
}
export function leaveWardrobe() { clearTimeout(settle); if (shop) closeShop(true); }

// The next (or last) thing she owns goes on at once. She makes a small gesture only when the swiping stops.
function wearNext(by) {
  const list = mine(drawer); if (list.length < 2) return;
  const next = step(list, drawer === 'hair' ? S.hair : S.wear, by);
  const veil = root.querySelector('.rm-veil'); veil.classList.remove('go'); void veil.offsetWidth; veil.classList.add('go');
  const foot = root.querySelector('#wrPlate'); foot.dataset.from = by > 0 ? 'r' : 'l';
  if (drawer === 'hair') wearHair(next.id); else wear(next.id);   // the store tells the mansion, which redraws through refreshWardrobe
  const clips = drawer === 'hair' ? SHOW.hair : SHOW[next.cut] || SHOW.any;
  clearTimeout(settle);
  settle = setTimeout(async () => { await ochaTry(S.wear, S.hair); if (root && root.isConnected && !shop) ochaPlay(pick(clips)); }, 900);
}

/* ---------- the boutique ---------- */
function counter() {
  const list = forSale(shop.kind);
  if (!shop.id || !list.length) return `<div class="rm-card"><span class="txt"><b>${shop.kind === 'hair' ? 'Every cut here is already hers.' : 'Every piece here is already hers.'}</b><span class="eyebrow">New things arrive with the seasons</span></span></div>`;
  const it = shop.kind === 'hair' ? hair(shop.id) : outfit(shop.id), p = priceOf(shop.kind, shop.id), short = p - S.coins, i = list.findIndex(x => x.id === it.id);
  const shifts = Math.max(1, Math.ceil(short / Math.max(1, shiftIncome(L()))));
  return `<div class="rm-card buy"><span class="thumb">${shop.kind === 'hair' ? haircut(it, 44) : garment(it, 50)}</span>
    <span class="txt"><span class="eyebrow">${shop.kind === 'hair' ? 'Hair' : esc(TIERS[it.tier].name)} · ${i + 1} of ${list.length}</span><b>${esc(it.name)}</b>
      ${short > 0 ? `<small>${gbp(short)} short: ${shifts > 40 ? 'one for a later chapter of her town.' : `about ${shifts} good ${shifts === 1 ? 'shift' : 'shifts'}.`}</small>` : dots(list.length, i)}</span>
    <button class="btn" data-take="1" ${short > 0 || shop.busy ? 'disabled' : ''}>${gbp(p)}<span>Take it</span></button></div>`;
}
function tagHtml() {
  const it = shop.kind === 'hair' ? hair(shop.id) : outfit(shop.id);
  return `<span class="eyebrow">${shop.kind === 'hair' ? 'Hair' : esc(TIERS[it.tier].name)}</span><b>${esc(it.name)}</b><em class="num">${gbp(priceOf(shop.kind, shop.id))}</em>`;
}
function drawShop() {
  if (!shop) return;
  root.querySelector('#btqKinds').innerHTML = kinds(shop.kind, { fit: forSale('fit').length, hair: forSale('hair').length });
  root.querySelector('#btqArrows').innerHTML = arrows(forSale(shop.kind).length > 1);
  root.querySelector('#btqCounter').innerHTML = counter();
}
function openShop() {
  clearTimeout(settle);
  const el = root.querySelector('#btq'); shop = { kind: forSale('fit').length ? 'fit' : 'hair', id: null, busy: false, want: null };
  el.innerHTML = `<header class="btq-head"><button class="back" data-leave="1" aria-label="Back to her wardrobe">${ICON.back || '‹'}</button><h1>The boutique</h1><div class="rm-purse">${ICON.coin}<b class="num" id="btqPurse">${gbp(S.coins)}</b></div></header>
    <div class="rm-stage" data-swipe="1"><div class="rm-set"><div class="rm-art">${boutiqueRoom()}</div><div class="rm-ocha" id="btqOcha"></div>
      <div class="cur" id="btqCur"><i class="l"></i><i class="r"></i></div></div><div class="tagwrap" id="btqTag" hidden></div>
      <div id="btqKinds"></div><span id="btqArrows"></span>
      <button class="rm-round turn" data-turn="1" aria-label="Turn her round" ${ochaIs3d() ? '' : 'hidden'}>${MARK.turn}</button>
      <div class="rm-foot" id="btqCounter"></div></div>`;
  el.hidden = false; requestAnimationFrame(() => el.classList.add('on'));
  showOcha(el.querySelector('#btqOcha'), { scene: 'boutique' });
  drawShop();
  const first = forSale(shop.kind)[0]; if (first) setTimeout(() => shop && tryOn(shop.kind, first.id), 500);
}
function closeShop(silent) {
  const el = root && root.querySelector('#btq'); shop = null;
  if (!el) return;
  el.classList.remove('on'); el.hidden = true; el.innerHTML = '';
  if (!silent && root.isConnected) { showOcha(root.querySelector('#wardOcha'), { scene: 'wardrobe' }); refreshWardrobe(); }
  ochaTry(S.wear, S.hair);
}
// Behind the curtain and out again, wearing `fit` and `cut`.
async function curtain(fit, cut) {
  const cur = root.querySelector('#btqCur'), tag = root.querySelector('#btqTag');
  tag.classList.remove('in'); cur.classList.add('shut');
  await wait(400);
  await Promise.all([ochaTry(fit, cut), wait(240)]);
  if (!shop) return false;
  ochaTurn(0);
  cur.classList.remove('shut');
  const set = cur.parentElement; set.classList.remove('step'); void set.offsetWidth; set.classList.add('step');
  await wait(240);
  return !!shop;
}
// She tries a piece on. A swipe made while the curtain is drawn is kept and followed straight after.
async function tryOn(kind, id) {
  if (!shop || (shop.kind === kind && shop.id === id && !shop.busy)) return;
  if (shop.busy) { shop.want = [kind, id]; shop.kind = kind; shop.id = id; drawShop(); return; }
  shop.busy = true; shop.kind = kind; shop.id = id; shop.want = null;
  drawShop();
  const ok = await curtain(kind === 'fit' ? id : S.wear, kind === 'hair' ? id : S.hair);
  if (!ok) return;
  shop.busy = false;
  if (shop.want) { const [k, i] = shop.want; shop.want = null; shop.id = null; return tryOn(k, i); }
  const it = kind === 'hair' ? null : outfit(id);
  ochaPlay(pick(kind === 'hair' ? SHOW.hair : SHOW[it.cut] || SHOW.any));
  const tag = root.querySelector('#btqTag'); tag.innerHTML = `<div class="tag2">${tagHtml()}</div>`; tag.hidden = false; tag.className = 'tagwrap'; void tag.offsetWidth; tag.classList.add('in');
  drawShop();
}
function shopNext(by) {
  const list = forSale(shop.kind); if (list.length < 2) return;
  tryOn(shop.kind, step(list, shop.id, by).id);
}
function take() {
  if (!shop || shop.busy || !shop.id) return;
  const { kind, id } = shop, it = kind === 'hair' ? hair(id) : outfit(id), price = priceOf(kind, id);
  const list = forSale(kind), after = list.length > 1 ? step(list, id, 1) : null;
  const tag = root.querySelector('#btqTag');
  const done = kind === 'hair' ? buyHair({ ...it, price }) : buyOutfit({ ...it, price });
  if (!done) { ochaPlay('E056'); return; }
  tag.classList.add('snip'); setTimeout(() => { tag.hidden = true; }, 700);
  toast(kind === 'hair' ? `${it.name} hair, done.` : `${it.name} is hers now.`);
  shop.id = null; shop.bought = it.name; shop.after = after && after.id;
  root.querySelector('#btqArrows').innerHTML = '';
  root.querySelector('#btqCounter').innerHTML = `<div class="rm-card buy"><span class="txt"><span class="eyebrow">Tag off</span><b>It goes home with her.</b></span>
    ${after ? `<button class="btn ghost" data-more="1">Keep looking</button>` : ''}<button class="btn" data-leave="1">${MARK.home}<span>Home</span></button></div>`;
  setTimeout(() => { if (shop) ochaPlay(pick(['E055', 'E071', 'E014'])); }, 120);
}

/* ---------- taps, swipes and keys ---------- */
function go(by) { if (shop) { if (shop.id || shop.busy) shopNext(by); } else wearNext(by); }
function onClick(e) {
  const b = e.target.closest('button'); if (!b || !root.contains(b)) return;
  const d = b.dataset;
  if (d.kind) {
    if (shop) { if (d.kind !== shop.kind || !shop.id) { const first = forSale(d.kind)[0]; if (first) tryOn(d.kind, first.id); } }
    else if (d.kind !== drawer) { drawer = d.kind; refreshWardrobe(); }
  }
  else if (d.step) go(+d.step);
  else if (d.turn) ochaTurn(1);
  else if (d.shop) openShop();
  else if (d.leave) closeShop();
  else if (d.more) { const k = shop.kind, list = forSale(k), next = list.find(x => x.id === shop.after) || list[0] || forSale(k === 'fit' ? 'hair' : 'fit')[0]; if (next) tryOn(list.includes(next) ? k : (k === 'fit' ? 'hair' : 'fit'), next.id); }
  else if (d.take) take();
}
// A sideways swipe anywhere on the room is the same as an arrow. Up and down are left to the page.
function swipes(el) {
  let x0 = null, y0 = 0, t0 = 0;
  el.addEventListener('pointerdown', e => { if (e.target.closest('button') || !e.target.closest('[data-swipe]')) { x0 = null; return; } x0 = e.clientX; y0 = e.clientY; t0 = e.timeStamp; });
  el.addEventListener('pointerup', e => {
    if (x0 === null) return; const dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
    if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.4 && e.timeStamp - t0 < 900) go(dx < 0 ? 1 : -1);
  });
  el.addEventListener('pointercancel', () => { x0 = null; });
  el.tabIndex = 0;
  el.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { e.preventDefault(); go(1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); } });
}
