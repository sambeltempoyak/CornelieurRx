// Her own clothes: the dressing room in the mansion (its page: rooms.js). She stands in the middle
// and turns with a finger drawn across her. The clothes change with the arrows, or by swiping the name below her.
// Under the name are the colours that piece has. No lists and no panels: one piece at a time, on her.
// New colours are ordered from the tailor, who works in the shops.
// What she does not own yet is in the shops in town (screens/shops.js).
import { S, wear, wearHair, wearJewel, setPerch, wearColour, dropColour, coloursOf } from '../core/store.js';
import { OUTFITS, HAIR, dyed } from '../content/outfits.js';
import { JEWELS, JEWEL, SLOTS, COVERED, tale } from '../content/jewels.js';
import { change } from '../sim/economy.js';
import { esc } from '../ui/dom.js';
import { ICON } from '../ui/icons.js';
import { showOcha, bringOcha, ochaShow, ochaTry, ochaHas, ochaTurn, ochaCloth, ochaNear, ochaUnder, ochaAdorn, ochaIs3d } from '../ui/ocha.js';
import { hues, farewell, showNow, NEEDLE, BIN } from '../ui/hues.js';
import { turntable, tableKey, turnHint } from '../ui/turntable.js';
import { rail, perching } from '../ui/perch.js';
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
  jewel: mark('<path d="M7.500 4.500h9L20.500 9.500 12 20 3.500 9.500z"/><path d="M3.500 9.500h17M9.200 9.500L12 20l2.800-10.500L12 4.500z"/>'),
  // the five places of a jewel
  eyes: mark('<circle cx="7" cy="13.500" r="3.800"/><circle cx="17" cy="13.500" r="3.800"/><path d="M10.800 12.800q1.200-1 2.400 0M3.300 12.500L5 7.500M20.700 12.500L19 7.500"/>'),
  ears: mark('<path d="M12 9V6.500a2 2 0 1 1 2 2"/><path d="M12 9.500c-2.800 3.800-4 5.700-4 7.300a4 4 0 0 0 8 0c0-1.600-1.200-3.500-4-7.300z"/>'),
  neck: mark('<path d="M4 4c0 7 4 11 8 11s8-4 8-11"/><circle cx="12" cy="18" r="2.600"/>'),
  wrist: mark('<ellipse cx="12" cy="12" rx="8.500" ry="6"/><circle cx="12" cy="18" r="1.600" fill="currentColor"/><circle cx="6.300" cy="16.500" r="1.300" fill="currentColor"/><circle cx="17.700" cy="16.500" r="1.300" fill="currentColor"/>'),
  finger: mark('<circle cx="12" cy="15" r="5.500"/><path d="M9.500 4h5l2 2.700-4.500 3.300-4.500-3.300z"/>'),
  home: mark('<path d="M6 20V9.500a6 6 0 0 1 12 0V20"/><path d="M4 20h16"/><path d="M12 5v15"/>'),
};

const ROOM = new URL('../../assets/room/dressing.webp', import.meta.url).href;   // drawn in ui/room-art.js
let roomPic = null;
// The picture of the room, unpacked ahead of time.
export function warmRoom() { if (!roomPic) { roomPic = new Image(); roomPic.src = ROOM; } return roomPic.decode().catch(() => {}); }

let root = null, drawer = 'fit', toShops = null;   // toShops: how to leave for the shops in town
let place = '';               // which of the five places the jewel drawer is open at
let settle = 0, bye = null;   // bye: the colour she is asked about before it goes
let part = ['', ''];          // of a couture dress with three things to dye: [the dress, which of them the colours below its name are for]

/* ---------- what there is to go through ---------- */
const ownedCols = () => OUTFITS.filter(o => S.owned.includes(o.id) && o.id !== S.wear).map(o => dyed(o, S.dyes[o.id]).top);
const mine = kind => (kind === 'hair' ? HAIR.filter(h => S.hairs.includes(h.id)) : OUTFITS.filter(o => S.owned.includes(o.id)));
const forSale = kind => (kind === 'hair' ? HAIR.filter(h => !S.hairs.includes(h.id) && ochaHas(h.id)) : OUTFITS.filter(o => !S.owned.includes(o.id) && ochaHas(o.id)));
const gems = slot => JEWELS.filter(j => j.slot === slot && S.jewels.includes(j.id));
const newGems = () => JEWELS.filter(j => !S.jewels.includes(j.id) && ochaUnder(j.slot, OUTFITS[0].id) !== null);
const step = (list, id, by) => { const i = list.findIndex(x => x.id === id); return list[(Math.max(0, i) + by + list.length) % list.length]; };
const dots = (n, i) => (n > 1 ? `<span class="rm-dots" aria-hidden="true">${Array.from({ length: n }, (_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</span>` : '');
const kinds = (now, counts) => `<div class="rm-kinds" role="tablist" aria-label="What to change">${[['fit', 'Outfits', MARK.fit], ['hair', 'Hair', MARK.hair], ['jewel', 'Jewels', MARK.jewel]].map(([k, name, m]) =>
  `<button role="tab" data-kind="${k}" class="${now === k ? 'on' : ''}" aria-selected="${now === k}" aria-label="${name}" ${counts[k] ? '' : 'disabled'}>${m}<span>${name}</span></button>`).join('')}</div>`;
const arrows = many => (many ? `<button class="rm-arrow l" data-step="-1" aria-label="The one before">${MARK.prev}</button><button class="rm-arrow r" data-step="1" aria-label="The next one">${MARK.next}</button>` : '');

/* ---------- the dressing room ---------- */
function plate() {
  if (drawer === 'jewel') return jewelPlate();
  const list = mine(drawer), now = drawer === 'hair' ? hair(S.hair) : outfit(S.wear), i = list.findIndex(x => x.id === now.id);
  return `<b class="wr-name t-${now.id}" ${now.name.length > 17 ? 'data-long="1"' : ''}>${esc(now.name)}</b>${dots(list.length, i)}${drawer === 'fit' ? colours() : ''}`;
}
// Her jewels: what she has on at one place, and the five places under it. Before the first one of a kind is what she always has: nothing.
function jewelPlate() {
  const l = gems(place), it = JEWEL[S.adorn[place]], p = SLOTS.find(x => x.id === place), hides = it && ochaUnder(place);
  return `${it ? `<b class="wr-name t-${it.id}" ${it.name.length > 17 ? 'data-long="1"' : ''}>${esc(it.name)}</b>` : `<b class="wr-name none">${p.none}</b>`}
    <small class="wr-say">${it ? `${hides ? `Hidden now by ${COVERED[hides]}` : esc(it.say)}<button data-tale="1">Its story</button>` : l.length ? 'She has some in the drawer' : 'Sapphire Prescription on Oxford Street sells them'}</small>
    <div class="gem-row" role="group" aria-label="Where she wears it">${SLOTS.map(x => `<button class="gem ${x.id === place ? 'on' : ''} ${S.adorn[x.id] ? 'worn' : ''} ${gems(x.id).length ? '' : 'none'}" data-place="${x.id}" aria-pressed="${x.id === place}" aria-label="${x.name}">${MARK[x.id]}</button>`).join('')}</div>`;
}
const many = () => (drawer === 'jewel' ? gems(place).length > 0 : mine(drawer).length > 1);
// Beside her glasses is a rail to move them with, where her figure can show it.
const sliding = () => (drawer === 'jewel' && place === 'eyes' && ochaIs3d() && S.adorn.eyes ? rail(S.perch[S.adorn.eyes] || 0, MARK.eyes) : '');
// The view goes to the place, and back to all of her for the rest.
function near() { const p = drawer === 'jewel' ? place : '', j = JEWEL[S.adorn[p]]; root.dataset.near = p; ochaNear(p || null, !!(j && j.long)); }
// The colours of what she wears: as it was made, those the tailor made, and the way to him for another. Couture has them for the cloth, for a second cloth and for the shoes.
const dyeing = () => { const c = ochaCloth(S.wear), l = (c && c.parts) || []; if (part[0] !== S.wear) part = [S.wear, '']; return { c, l, now: l.find(p => p.key === part[1]) || c, key: S.wear + part[1] }; };
function colours() {
  const { c, l, now: p, key } = dyeing(); if (!c) return ''; const now = S.dyes[key] || null;
  if (bye && bye === now) return farewell(bye); bye = null;
  const what = l.length ? `<div class="hue-parts" role="tablist" aria-label="Whose colours">${l.map(x => `<button role="tab" data-part="${x.key || 'main'}" aria-selected="${x === p}"><i style="--c:${S.dyes[S.wear + x.key] || x.col}"></i>${esc(x.name)}</button>`).join('')}</div>` : '';
  return what + hues({ made: p.col, list: coloursOf(key), now, extra: `${now ? `<button class="hue-do" data-bin="1" aria-label="Give this colour away">${BIN}</button>` : ''}<button class="hue-do tail" data-tailor="1" aria-label="Order another colour from the tailor">${NEEDLE}</button>` });
}
function room() {
  const n = forSale('fit').length + forSale('hair').length + newGems().length;
  return `<div class="wr" id="wr"><div class="rm-stage" id="wrStage" data-swipe="1" tabindex="0" aria-label="Ocha. Up and down keys turn her, left and right change her clothes"><div class="rm-set"><img class="rm-pic" src="${ROOM}" alt="" draggable="false"><div class="rm-art" id="wrArt">${hangings(ownedCols())}</div><div class="rm-ocha" id="wardOcha"></div><i class="rm-veil"></i></div>
      <div id="wrKinds">${kinds(drawer, { fit: 1, hair: 1, jewel: 1 })}</div>
      <div class="rm-side"><div class="rm-purse" aria-label="Her purse">${ICON.purse}<b class="num" id="wrPurse">${change(S.purse)}</b></div>
        <button class="rm-pill" data-shop="1" aria-label="Go to the shops">${MARK.shop}<span>Shops</span>${n ? `<i class="num">${n}</i>` : ''}</button></div>
      <span id="wrArrows">${arrows(many())}</span>
      <span id="wrRail">${sliding()}</span>
      <div class="shstory" id="wrStory" hidden></div>
      <div id="wrHint">${turnHint()}</div>
      <div class="rm-foot bare" id="wrPlate">${plate()}</div></div>
    </div>`;
}

// Put the room into `body` (the mansion's page). Safe to call again: it then only refreshes.
export function mountWardrobe(body, shops) {
  if (shops) toShops = shops;
  if (root && root.isConnected && body.contains(root)) {
    // she may have been elsewhere since (the town, a shop): bring her back to the middle of the room
    const h = root.querySelector('#wardOcha'); if (!h.querySelector('canvas')) { showOcha(h, { scene: 'wardrobe' }); near(); }
    refreshWardrobe(); return;
  }
  body.innerHTML = room(); root = body.querySelector('#wr');
  root.addEventListener('click', onClick);
  turntable(root, '.rm-foot', wearNext);
  perching(root, { read: () => S.perch[S.adorn.eyes] || 0, show: v => ochaAdorn(S.adorn, { ...S.perch, [S.adorn.eyes]: v }), keep: v => setPerch(S.adorn.eyes, v) });
  root.addEventListener('keydown', e => { if (tableKey(e, wearNext)) e.preventDefault(); });
  showOcha(root.querySelector('#wardOcha'), { scene: 'wardrobe' }); near();
  bringOcha().then(() => { if (root && root.isConnected) { near(); refreshWardrobe(); root.querySelector('#wrHint').innerHTML = turnHint(); } }, () => {});   // she may still be on her way
}
// Something about her clothes or purse changed.
export function refreshWardrobe() {
  if (!root || !root.isConnected) return;
  root.querySelector('#wrStory').hidden = true; root.classList.toggle('three', drawer === 'fit' && dyeing().l.length > 0);
  root.querySelector('#wrPlate').innerHTML = plate(); showNow(root.querySelector('#wrPlate'));
  root.querySelector('#wrKinds').innerHTML = kinds(drawer, { fit: 1, hair: 1, jewel: 1 });
  root.querySelector('#wrArrows').innerHTML = arrows(many());
  root.querySelector('#wrRail').innerHTML = sliding();
  root.querySelector('#wrPurse').textContent = change(S.purse);
  root.querySelector('#wrArt').innerHTML = hangings(ownedCols());
}
export function leaveWardrobe() { clearTimeout(settle); bye = null; }

// The next (or last) thing she owns goes on at once. She makes a small gesture only when the swiping stops.
function wearNext(by) {
  if (drawer === 'jewel') return gemNext(by);
  const list = mine(drawer); if (list.length < 2) return;
  const next = step(list, drawer === 'hair' ? S.hair : S.wear, by); if (part[1]) { part = ['', '']; near(); }      // from her shoes back to all of her
  const veil = root.querySelector('.rm-veil'); veil.classList.remove('go'); void veil.offsetWidth; veil.classList.add('go');
  const foot = root.querySelector('#wrPlate'); foot.dataset.from = by > 0 ? 'r' : 'l';
  if (drawer === 'hair') wearHair(next.id); else wear(next.id);   // the store tells the mansion, which redraws through refreshWardrobe
  ochaTurn(0);
  const kind = drawer === 'hair' ? 'hair' : next.cut || 'any';
  clearTimeout(settle);
  settle = setTimeout(async () => { await ochaTry(S.wear, S.hair); if (root && root.isConnected) ochaShow(kind); }, 900);
}

// The next jewel for this place goes on at once; one step in the round is wearing none.
function gemNext(by) {
  const l = [null, ...gems(place).map(j => j.id)]; if (l.length < 2) return; const i = Math.max(0, l.indexOf(S.adorn[place] || null)), id = l[(i + by + l.length) % l.length];
  root.querySelector('#wrPlate').dataset.from = by > 0 ? 'r' : 'l'; wearJewel(place, id); ochaTurn(0); near();
}
// Another drawer. The jewel drawer opens at a place she has something for.
function open(kind) {
  drawer = kind; if (kind === 'jewel' && !(place && gems(place).length)) place = (SLOTS.find(x => S.adorn[x.id]) || SLOTS.find(x => gems(x.id).length) || SLOTS[0]).id;
  clearTimeout(settle); if (kind === 'jewel') ochaTurn(0); near(); refreshWardrobe();
}

/* ---------- taps ---------- */
function onClick(e) {
  const b = e.target.closest('button'); if (!b || !root.contains(b)) return;
  const d = b.dataset;
  if (d.kind) { if (d.kind !== drawer) open(d.kind); }
  else if (d.tale) { const el = root.querySelector('#wrStory'); if (el.hidden) el.innerHTML = tale(JEWEL[S.adorn[place]]); el.hidden = !el.hidden; }
  else if (d.place) { place = d.place; ochaTurn(0); near(); refreshWardrobe(); }
  else if (d.step) wearNext(+d.step);
  else if (d.part) { part = [S.wear, d.part === 'main' ? '' : d.part]; bye = null; ochaNear(part[1] === '.shoes' ? 'feet' : null); refreshWardrobe(); }
  else if (d.hue) { bye = null; wearColour(dyeing().key, d.hue === 'made' ? null : d.hue); }   // the store tells the page, which redraws
  else if (d.bin) { bye = S.dyes[dyeing().key]; refreshWardrobe(); }
  else if (d.keep) { bye = null; refreshWardrobe(); }
  else if (d.bye) { bye = null; dropColour(dyeing().key, d.bye); }
  else if (d.tailor && toShops) toShops({ tailor: S.wear });
  else if (d.shop && toShops) toShops();
}
