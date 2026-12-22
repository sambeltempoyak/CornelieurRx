// Her clothes, in two rooms.
//  - The dressing room (the mansion's Wardrobe): what she owns hangs around
//    her; she stands in the middle and changes as a hanger is tapped.
//  - The boutique: a rail of what she does not own yet. A piece is tried on
//    behind the fitting room curtain; she steps out wearing it with the price
//    tag still on, and it is bought or put back.
import { S, buyOutfit, wear, buyHair, wearHair } from '../core/store.js';
import { OUTFITS, HAIR, HEROINE, TIERS, outfitCost, hairCost } from '../content/outfits.js';
import { stagesBuilt } from '../sim/campus.js';
import { gbp, shiftIncome } from '../sim/economy.js';
import { esc, toast } from '../ui/dom.js';
import { ICON } from '../ui/icons.js';
import { showOcha, ochaPlay, ochaTry, ochaHas, ochaIs3d } from '../ui/ocha.js';
import { garment, haircut } from '../ui/garment.js';
import { dressingRoom, boutiqueRoom } from '../ui/room-art.js';

const wait = ms => new Promise(r => setTimeout(r, ms));
const L = () => stagesBuilt(S.levels);
const outfit = id => OUTFITS.find(o => o.id === id);
const hair = id => HAIR.find(h => h.id === id);
const pick = list => list[Math.floor(Math.random() * list.length)];
// what she does when she steps out, by the kind of piece (E codes of the game clips)
const SHOW = { dress: ['E059', 'E054', 'E052'], skirt: ['E059', 'E052', 'E053'], coat: ['E053', 'E052', 'E038'], hair: ['E058', 'E052'], any: ['E053', 'E052', 'E038'] };

let root = null, drawer = 'fit', shop = null;   // shop: { kind, id, busy } while the boutique is open

/* ---------- the dressing room ---------- */
const ownedCols = () => OUTFITS.filter(o => S.owned.includes(o.id) && o.id !== S.wear).map(o => o.top);
const toBuy = () => OUTFITS.filter(o => !S.owned.includes(o.id) && ochaHas(o.id)).length + HAIR.filter(h => !S.hairs.includes(h.id) && ochaHas(h.id)).length;

function tray() {
  const fits = OUTFITS.filter(o => S.owned.includes(o.id)), hairs = HAIR.filter(h => S.hairs.includes(h.id)), n = toBuy();
  const items = drawer === 'fit'
    ? fits.map(o => `<button class="hang ${S.wear === o.id ? 'on' : ''}" data-wear="${o.id}" aria-pressed="${S.wear === o.id}">${garment(o, 78)}<b>${esc(o.name)}</b></button>`)
    : hairs.map(h => `<button class="hang ${S.hair === h.id ? 'on' : ''}" data-hair="${h.id}" aria-pressed="${S.hair === h.id}">${haircut(h, 62)}<b>${esc(h.name)}</b></button>`);
  return `<div class="rm-drawers" role="tablist"><button data-drawer="fit" class="${drawer === 'fit' ? 'on' : ''}">Outfits <i>${fits.length}</i></button><button data-drawer="hair" class="${drawer === 'hair' ? 'on' : ''}">Hair <i>${hairs.length}</i></button></div>
    <div class="rm-rail"><div class="rm-bar"></div>${items.join('')}
      <button class="hang door" data-shop="1"><span class="doorart">${DOOR}</span><b>${n ? `The boutique<small>${n} on the rail</small>` : 'The boutique'}</b></button></div>`;
}
const DOOR = `<svg viewBox="0 0 60 84" height="78" aria-hidden="true"><path d="M12 80V30a18 18 0 0 1 36 0v50z" fill="#4A6862"/><path d="M18 80V31a12 12 0 0 1 24 0v49z" fill="#FCE6E3"/><path d="M30 20v60" stroke="#4A6862" stroke-width="1.500"/><circle cx="26.500" cy="54" r="1.800" fill="#C9983B"/><circle cx="33.500" cy="54" r="1.800" fill="#C9983B"/><path d="M8 80h44" stroke="#34474A" stroke-width="3" stroke-linecap="round"/></svg>`;

function plate() {
  const o = outfit(S.wear) || OUTFITS[0];
  return `<span class="eyebrow">${HEROINE}'s wardrobe</span><b>${esc(o.name)}</b><small>${esc(TIERS[o.tier].name)}${ochaIs3d() ? ' · drag to turn her' : ''}</small>`;
}
function room() {
  return `<div class="wr" id="wr"><div class="rm-stage" id="wrStage"><div class="rm-set"><div class="rm-art" id="wrArt">${dressingRoom(ownedCols())}</div><div class="rm-ocha" id="wardOcha"></div><i class="rm-veil"></i></div>
      <div class="rm-plate" id="wrPlate">${plate()}</div>
      <div class="rm-purse">${ICON.coin}<b class="num" id="wrPurse">${gbp(S.coins)}</b></div></div>
    <div class="rm-tray" id="wrTray">${tray()}</div><div class="btq" id="btq" hidden></div></div>`;
}

// Put the room into `body` (the mansion's page). Safe to call again: it then only refreshes.
export function mountWardrobe(body) {
  if (root && root.isConnected && body.contains(root)) { refreshWardrobe(); return; }
  body.innerHTML = room(); root = body.querySelector('#wr'); shop = null;
  root.addEventListener('click', onClick);
  showOcha(root.querySelector('#wardOcha'), { scene: 'wardrobe' });
}
// Something about her clothes or purse changed.
export function refreshWardrobe() {
  if (!root || !root.isConnected) return;
  root.querySelector('#wrTray').innerHTML = tray();
  root.querySelector('#wrPlate').innerHTML = plate();
  root.querySelector('#wrPurse').textContent = gbp(S.coins);
  root.querySelector('#wrArt').innerHTML = dressingRoom(ownedCols());
  if (shop) { root.querySelector('#btqPurse').textContent = gbp(S.coins); root.querySelector('#btqRail').innerHTML = rail(); }
}
export function leaveWardrobe() { if (shop) closeShop(true); }

async function change(fn, clips) {
  const veil = root.querySelector('.rm-veil'); veil.classList.remove('go'); void veil.offsetWidth; veil.classList.add('go');
  fn();                                    // the store tells the mansion, which redraws through refreshWardrobe
  await ochaTry(S.wear, S.hair);
  if (root && root.isConnected && !shop) ochaPlay(pick(clips));
}

/* ---------- the boutique ---------- */
const priceOf = (kind, id) => (kind === 'hair' ? hairCost(id, L()) : outfitCost(id, L()));
function rail() {
  const tag = p => `<i class="ptag">${gbp(p)}</i>`;
  const groups = TIERS.map(t => [t, OUTFITS.filter(o => o.tier === t.id && !S.owned.includes(o.id) && ochaHas(o.id))]).filter(g => g[1].length);
  const hairs = HAIR.filter(h => !S.hairs.includes(h.id) && ochaHas(h.id));
  const on = (k, id) => (shop && shop.kind === k && shop.id === id ? 'on' : '');
  const html = groups.map(([t, list]) => `<div class="grp"><span class="lab">${esc(t.name)}</span>${list.map(o => `<button class="hang ${on('fit', o.id)}" data-try="${o.id}" aria-label="${esc(o.name)}, ${gbp(priceOf('fit', o.id))}">${garment(o, 78)}${tag(priceOf('fit', o.id))}</button>`).join('')}</div>`).join('')
    + (hairs.length ? `<div class="grp"><span class="lab">Hair</span>${hairs.map(h => `<button class="hang ${on('hair', h.id)}" data-tryhair="${h.id}" aria-label="${esc(h.name)} hair, ${gbp(priceOf('hair', h.id))}">${haircut(h, 62)}${tag(priceOf('hair', h.id))}</button>`).join('')}</div>` : '');
  return `<div class="rm-bar"></div>${html || '<p class="muted empty">The rail is bare: everything here is already hers.</p>'}`;
}
function counter() {
  if (!shop || !shop.id) return `<p class="say">Pick a piece from the rail. She tries it on behind the curtain.</p>`;
  const it = shop.kind === 'hair' ? hair(shop.id) : outfit(shop.id), p = priceOf(shop.kind, shop.id), short = p - S.coins;
  const shifts = Math.max(1, Math.ceil(short / Math.max(1, shiftIncome(L()))));
  return `${short > 0 ? `<p class="say">${gbp(short)} short: ${shifts > 40 ? 'this one belongs to a later chapter of her town.' : `about ${shifts} good ${shifts === 1 ? 'shift' : 'shifts'} at the counter.`}</p>` : ''}
    <div class="row"><button class="btn ghost" data-back="1">Put it back</button><button class="btn" data-take="1" ${short > 0 ? 'disabled' : ''}>Take it · ${gbp(p)}</button></div>`;
}
function tagHtml() {
  const it = shop.kind === 'hair' ? hair(shop.id) : outfit(shop.id);
  return `<span class="eyebrow">${shop.kind === 'hair' ? 'Hair' : esc(TIERS[it.tier].name)}</span><b>${esc(it.name)}</b><em class="num">${gbp(priceOf(shop.kind, shop.id))}</em>`;
}
function openShop() {
  const el = root.querySelector('#btq'); shop = { kind: null, id: null, busy: false };
  el.innerHTML = `<header class="btq-head"><button class="back" data-leave="1" aria-label="Back to her wardrobe">${ICON.back || '‹'}</button><h1>The boutique</h1><div class="rm-purse">${ICON.coin}<b class="num" id="btqPurse">${gbp(S.coins)}</b></div></header>
    <div class="rm-stage"><div class="rm-set"><div class="rm-art">${boutiqueRoom()}</div><div class="rm-ocha" id="btqOcha"></div>
      <div class="cur" id="btqCur"><i class="l"></i><i class="r"></i></div><div class="tagwrap" id="btqTag" hidden></div></div></div>
    <div class="btq-counter" id="btqCounter">${counter()}</div><div class="rm-rail shop" id="btqRail">${rail()}</div>`;
  el.hidden = false; requestAnimationFrame(() => el.classList.add('on'));
  showOcha(el.querySelector('#btqOcha'), { scene: 'boutique' });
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
  await wait(560);
  await Promise.all([ochaTry(fit, cut), wait(380)]);
  if (!shop) return false;
  cur.classList.remove('shut');
  const set = cur.parentElement; set.classList.remove('step'); void set.offsetWidth; set.classList.add('step');
  await wait(260);
  return !!shop;
}
async function tryOn(kind, id) {
  if (!shop || shop.busy || (shop.kind === kind && shop.id === id)) return;
  shop.busy = true; shop.kind = kind; shop.id = id;
  root.querySelector('#btqRail').innerHTML = rail();
  root.querySelector('#btqCounter').innerHTML = `<p class="say">One moment.</p>`;
  const ok = await curtain(kind === 'fit' ? id : S.wear, kind === 'hair' ? id : S.hair);
  if (!ok) return;
  const it = kind === 'hair' ? null : outfit(id);
  ochaPlay(pick(kind === 'hair' ? SHOW.hair : SHOW[it.cut] || SHOW.any));
  const tag = root.querySelector('#btqTag'); tag.innerHTML = `<div class="tag2">${tagHtml()}</div>`; tag.hidden = false; tag.className = 'tagwrap'; void tag.offsetWidth; tag.classList.add('in');
  root.querySelector('#btqCounter').innerHTML = counter();
  shop.busy = false;
}
async function putBack() {
  if (!shop || shop.busy || !shop.id) return;
  shop.busy = true; shop.kind = shop.id = null;
  root.querySelector('#btqRail').innerHTML = rail(); root.querySelector('#btqCounter').innerHTML = `<p class="say">Back on the rail.</p>`;
  const ok = await curtain(S.wear, S.hair);
  if (!ok) return;
  root.querySelector('#btqTag').hidden = true;
  root.querySelector('#btqCounter').innerHTML = counter(); shop.busy = false;
}
function take() {
  if (!shop || shop.busy || !shop.id) return;
  const { kind, id } = shop, it = kind === 'hair' ? hair(id) : outfit(id), price = priceOf(kind, id);
  const tag = root.querySelector('#btqTag');
  shop.kind = shop.id = null;              // before the store speaks, so the redraw shows a free counter
  const done = kind === 'hair' ? buyHair({ ...it, price }) : buyOutfit({ ...it, price });
  if (!done) { shop.kind = kind; shop.id = id; ochaPlay('E056'); return; }
  tag.classList.add('snip'); setTimeout(() => { tag.hidden = true; }, 700);
  toast(kind === 'hair' ? `${it.name} hair, done.` : `${it.name} is hers now.`);
  root.querySelector('#btqCounter').innerHTML = `<p class="say">Tag off. It goes home with her.</p>`;
  setTimeout(() => { if (shop) ochaPlay(pick(['E055', 'E071', 'E014'])); }, 120);
}

function onClick(e) {
  const b = e.target.closest('button'); if (!b || !root.contains(b)) return;
  const d = b.dataset;
  if (d.drawer) { drawer = d.drawer; root.querySelector('#wrTray').innerHTML = tray(); }
  else if (d.wear && d.wear !== S.wear) { const o = outfit(d.wear); change(() => wear(d.wear), SHOW[o.cut] || SHOW.any); }
  else if (d.hair && d.hair !== S.hair) change(() => wearHair(d.hair), SHOW.hair);
  else if (d.shop) openShop();
  else if (d.leave) closeShop();
  else if (d.try) tryOn('fit', d.try);
  else if (d.tryhair) tryOn('hair', d.tryhair);
  else if (d.back) putBack();
  else if (d.take) take();
}
