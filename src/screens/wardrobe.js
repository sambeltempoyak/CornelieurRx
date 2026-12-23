// Her own clothes: the dressing room in the mansion (its page: rooms.js). She stands in the middle
// and wears the next thing she owns at each swipe or tap of an arrow.
// No lists and no panels: one piece at a time, on her.
// What she does not own yet is in the shops in town (screens/shops.js).
import { S, wear, wearHair, dyeOutfit } from '../core/store.js';
import { OUTFITS, HAIR, DYE_FEE, dyed } from '../content/outfits.js';
import { gbp, change } from '../sim/economy.js';
import { esc, toast } from '../ui/dom.js';
import { ICON } from '../ui/icons.js';
import { showOcha, bringOcha, ochaShow, ochaTry, ochaHas, ochaIs3d, ochaTurn, ochaDye, ochaCloth } from '../ui/ocha.js';
import { tailor } from '../ui/tailor.js';
import { hangings } from '../ui/room-art.js';

const outfit = id => OUTFITS.find(o => o.id === id);
const hair = id => HAIR.find(h => h.id === id);

// the page's own marks, one weight and one corner like the rest of the game's icons
const mark = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const MARK = {
  prev: mark('<path d="M14.500 5.500L8 12l6.500 6.500"/>'), next: mark('<path d="M9.500 5.500L16 12l-6.500 6.500"/>'),
  fit: mark('<path d="M12 8.500V7a2 2 0 1 0-2-2"/><path d="M12 8.500L3.500 15a1 1 0 0 0 .600 1.800h15.800a1 1 0 0 0 .600-1.800z"/>'),
  hair: mark('<rect x="3.500" y="6" width="17" height="5" rx="1.500"/><path d="M6.500 11v7M9.300 11v7M12 11v7M14.700 11v7M17.500 11v7"/>'),
  shop: mark('<path d="M5 8.500h14l-1 11.500H6z"/><path d="M9 8.500V7a3 3 0 0 1 6 0v1.500"/>'),
  dye: mark('<path d="M12 3.500c3.500 4.200 5.500 7 5.500 10a5.500 5.500 0 0 1-11 0c0-3 2-5.800 5.500-10z"/><path d="M9.300 14.500a2.800 2.800 0 0 0 2.300 2.500"/>'),
  turn: mark('<path d="M4 12a8 3.500 0 1 0 3.500-2.700"/><path d="M8 5.500L7.300 9.500l4 .500"/>'),
  home: mark('<path d="M6 20V9.500a6 6 0 0 1 12 0V20"/><path d="M4 20h16"/><path d="M12 5v15"/>'),
};

const ROOM = new URL('../../assets/room/dressing.webp', import.meta.url).href;   // drawn in ui/room-art.js
let roomPic = null;
// The picture of the room, unpacked ahead of time.
export function warmRoom() { if (!roomPic) { roomPic = new Image(); roomPic.src = ROOM; } return roomPic.decode().catch(() => {}); }

let root = null, drawer = 'fit', toShops = null;   // toShops: how to leave for the shops in town
let settle = 0, dyeing = false;

/* ---------- what there is to go through ---------- */
const ownedCols = () => OUTFITS.filter(o => S.owned.includes(o.id) && o.id !== S.wear).map(o => dyed(o, S.dyes[o.id]).top);
const mine = kind => (kind === 'hair' ? HAIR.filter(h => S.hairs.includes(h.id)) : OUTFITS.filter(o => S.owned.includes(o.id)));
const forSale = kind => (kind === 'hair' ? HAIR.filter(h => !S.hairs.includes(h.id) && ochaHas(h.id)) : OUTFITS.filter(o => !S.owned.includes(o.id) && ochaHas(o.id)));
const step = (list, id, by) => { const i = list.findIndex(x => x.id === id); return list[(Math.max(0, i) + by + list.length) % list.length]; };
const dots = (n, i) => (n > 1 ? `<span class="rm-dots" aria-hidden="true">${Array.from({ length: n }, (_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</span>` : '');
const kinds = (now, counts) => `<div class="rm-kinds" role="tablist" aria-label="What to change">${[['fit', 'Outfits', MARK.fit], ['hair', 'Hair', MARK.hair]].map(([k, name, m]) =>
  `<button role="tab" data-kind="${k}" class="${now === k ? 'on' : ''}" aria-selected="${now === k}" aria-label="${name}" ${counts[k] ? '' : 'disabled'}>${m}<span>${name}</span></button>`).join('')}</div>`;
const arrows = many => (many ? `<button class="rm-arrow l" data-step="-1" aria-label="The one before">${MARK.prev}</button><button class="rm-arrow r" data-step="1" aria-label="The next one">${MARK.next}</button>` : '');

/* ---------- the dressing room ---------- */
function plate() {
  const list = mine(drawer), now = drawer === 'hair' ? hair(S.hair) : outfit(S.wear), i = list.findIndex(x => x.id === now.id);
  return `<b class="wr-name t-${now.id}" ${now.name.length > 17 ? 'data-long="1"' : ''}>${esc(now.name)}</b>${dots(list.length, i)}`;
}
function dyeMark() {
  const b = root.querySelector('.rm-round.dye'), c = drawer === 'fit' && !dyeing && ochaCloth(S.wear); b.hidden = !c; if (c) b.style.setProperty('--c', S.dyes[S.wear] || c.col);
}
// The tailor takes back something she owns and dyes it. Its first colour is always free to have again.
function dye() {
  const id = S.wear, c = ochaCloth(id); if (!c) return;
  dyeing = true; root.classList.add('dyeing'); dyeMark();
  tailor(root.querySelector('#wrPlate'), { start: S.dyes[id], made: c.col, cloth: c.name, done: `Dye it, ${gbp(DYE_FEE)}`, onPick: hex => ochaDye({ ...S.dyes, [id]: hex }), onCancel: endDye,
    onDone: hex => { if (!dyeOutfit(id, hex, DYE_FEE)) { toast(`The tailor asks ${gbp(DYE_FEE)}. Her purse holds ${change(S.purse)}.`); return; } endDye(); ochaShow('any'); } });
}
function endDye() { dyeing = false; ochaDye(S.dyes); if (root && root.isConnected) { root.classList.remove('dyeing'); refreshWardrobe(); } }
function room() {
  const n = forSale('fit').length + forSale('hair').length;
  return `<div class="wr" id="wr"><div class="rm-stage" id="wrStage" data-swipe="1"><div class="rm-set"><img class="rm-pic" src="${ROOM}" alt="" draggable="false"><div class="rm-art" id="wrArt">${hangings(ownedCols())}</div><div class="rm-ocha" id="wardOcha"></div><i class="rm-veil"></i></div>
      <div id="wrKinds">${kinds(drawer, { fit: 1, hair: 1 })}</div>
      <div class="rm-side"><div class="rm-purse" aria-label="Her purse">${ICON.purse}<b class="num" id="wrPurse">${change(S.purse)}</b></div>
        <button class="rm-pill" data-shop="1" aria-label="Go to the shops">${MARK.shop}<span>Shops</span>${n ? `<i class="num">${n}</i>` : ''}</button></div>
      <span id="wrArrows">${arrows(mine(drawer).length > 1)}</span>
      <button class="rm-round dye" data-dye="1" aria-label="Ask the tailor for another colour" hidden>${MARK.dye}</button>
      <button class="rm-round turn" data-turn="1" aria-label="Turn her round" ${ochaIs3d() ? '' : 'hidden'}>${MARK.turn}</button>
      <div class="rm-foot bare" id="wrPlate">${plate()}</div></div>
    </div>`;
}

// Put the room into `body` (the mansion's page). Safe to call again: it then only refreshes.
export function mountWardrobe(body, shops) {
  if (shops) toShops = shops;
  if (root && root.isConnected && body.contains(root)) {
    // she may have been elsewhere since (the town, a shop): bring her back to the middle of the room
    const h = root.querySelector('#wardOcha'); if (!h.querySelector('canvas')) showOcha(h, { scene: 'wardrobe' });
    refreshWardrobe(); return;
  }
  body.innerHTML = room(); root = body.querySelector('#wr');
  root.addEventListener('click', onClick);
  swipes(root);
  showOcha(root.querySelector('#wardOcha'), { scene: 'wardrobe' });
  bringOcha().then(() => { if (root && root.isConnected) { dyeMark(); root.querySelector('.rm-round.turn').hidden = false; } }, () => {});   // she may still be on her way
}
// Something about her clothes or purse changed.
export function refreshWardrobe() {
  if (!root || !root.isConnected) return;
  if (!dyeing) root.querySelector('#wrPlate').innerHTML = plate();
  dyeMark();
  root.querySelector('#wrKinds').innerHTML = kinds(drawer, { fit: 1, hair: 1 });
  root.querySelector('#wrArrows').innerHTML = arrows(mine(drawer).length > 1);
  root.querySelector('#wrPurse').textContent = change(S.purse);
  root.querySelector('#wrArt').innerHTML = hangings(ownedCols());
  root.querySelector('.rm-round.turn').hidden = !ochaIs3d();
}
export function leaveWardrobe() { clearTimeout(settle); if (dyeing) endDye(); }

// The next (or last) thing she owns goes on at once. She makes a small gesture only when the swiping stops.
function wearNext(by) {
  if (dyeing) return;
  const list = mine(drawer); if (list.length < 2) return;
  const next = step(list, drawer === 'hair' ? S.hair : S.wear, by);
  const veil = root.querySelector('.rm-veil'); veil.classList.remove('go'); void veil.offsetWidth; veil.classList.add('go');
  const foot = root.querySelector('#wrPlate'); foot.dataset.from = by > 0 ? 'r' : 'l';
  if (drawer === 'hair') wearHair(next.id); else wear(next.id);   // the store tells the mansion, which redraws through refreshWardrobe
  const kind = drawer === 'hair' ? 'hair' : next.cut || 'any';
  clearTimeout(settle);
  settle = setTimeout(async () => { await ochaTry(S.wear, S.hair); if (root && root.isConnected) ochaShow(kind); }, 900);
}

/* ---------- taps, swipes and keys ---------- */
function go(by) { wearNext(by); }
function onClick(e) {
  const b = e.target.closest('button'); if (!b || !root.contains(b)) return;
  const d = b.dataset;
  if (d.kind) { if (dyeing) endDye(); if (d.kind !== drawer) { drawer = d.kind; refreshWardrobe(); } }
  else if (d.step) go(+d.step);
  else if (d.turn) ochaTurn(1);
  else if (d.dye) dye();
  else if (d.shop && toShops) toShops();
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
