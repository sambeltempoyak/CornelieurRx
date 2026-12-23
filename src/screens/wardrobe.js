// Her own clothes: the dressing room in the mansion (its page: rooms.js). She stands in the middle
// and turns with a finger drawn across her. The clothes change with the arrows, or by swiping the name below her.
// Under the name are the colours that piece has. No lists and no panels: one piece at a time, on her.
// New colours are ordered from the tailor, who works in the shops.
// What she does not own yet is in the shops in town (screens/shops.js).
import { S, wear, wearHair, wearColour, dropColour, coloursOf } from '../core/store.js';
import { OUTFITS, HAIR, dyed } from '../content/outfits.js';
import { change } from '../sim/economy.js';
import { esc } from '../ui/dom.js';
import { ICON } from '../ui/icons.js';
import { showOcha, bringOcha, ochaShow, ochaTry, ochaHas, ochaTurn, ochaCloth } from '../ui/ocha.js';
import { hues, farewell, showNow, NEEDLE, BIN } from '../ui/hues.js';
import { turntable, tableKey, turnHint } from '../ui/turntable.js';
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
  home: mark('<path d="M6 20V9.500a6 6 0 0 1 12 0V20"/><path d="M4 20h16"/><path d="M12 5v15"/>'),
};

const ROOM = new URL('../../assets/room/dressing.webp', import.meta.url).href;   // drawn in ui/room-art.js
let roomPic = null;
// The picture of the room, unpacked ahead of time.
export function warmRoom() { if (!roomPic) { roomPic = new Image(); roomPic.src = ROOM; } return roomPic.decode().catch(() => {}); }

let root = null, drawer = 'fit', toShops = null;   // toShops: how to leave for the shops in town
let settle = 0, bye = null;   // bye: the colour she is asked about before it goes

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
  return `<b class="wr-name t-${now.id}" ${now.name.length > 17 ? 'data-long="1"' : ''}>${esc(now.name)}</b>${dots(list.length, i)}${drawer === 'fit' ? colours() : ''}`;
}
// The colours of what she wears: as it was made, those the tailor made, and the way to him for another.
function colours() {
  const c = ochaCloth(S.wear); if (!c) return ''; const now = S.dyes[S.wear] || null;
  if (bye && bye === now) return farewell(bye); bye = null;
  return hues({ made: c.col, list: coloursOf(S.wear), now, extra: `${now ? `<button class="hue-do" data-bin="1" aria-label="Give this colour away">${BIN}</button>` : ''}<button class="hue-do tail" data-tailor="1" aria-label="Order another colour from the tailor">${NEEDLE}</button>` });
}
function room() {
  const n = forSale('fit').length + forSale('hair').length;
  return `<div class="wr" id="wr"><div class="rm-stage" id="wrStage" data-swipe="1" tabindex="0" aria-label="Ocha. Up and down keys turn her, left and right change her clothes"><div class="rm-set"><img class="rm-pic" src="${ROOM}" alt="" draggable="false"><div class="rm-art" id="wrArt">${hangings(ownedCols())}</div><div class="rm-ocha" id="wardOcha"></div><i class="rm-veil"></i></div>
      <div id="wrKinds">${kinds(drawer, { fit: 1, hair: 1 })}</div>
      <div class="rm-side"><div class="rm-purse" aria-label="Her purse">${ICON.purse}<b class="num" id="wrPurse">${change(S.purse)}</b></div>
        <button class="rm-pill" data-shop="1" aria-label="Go to the shops">${MARK.shop}<span>Shops</span>${n ? `<i class="num">${n}</i>` : ''}</button></div>
      <span id="wrArrows">${arrows(mine(drawer).length > 1)}</span>
      <div id="wrHint">${turnHint()}</div>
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
  turntable(root, '.rm-foot', wearNext);
  root.addEventListener('keydown', e => { if (tableKey(e, wearNext)) e.preventDefault(); });
  showOcha(root.querySelector('#wardOcha'), { scene: 'wardrobe' });
  bringOcha().then(() => { if (root && root.isConnected) { refreshWardrobe(); root.querySelector('#wrHint').innerHTML = turnHint(); } }, () => {});   // she may still be on her way
}
// Something about her clothes or purse changed.
export function refreshWardrobe() {
  if (!root || !root.isConnected) return;
  root.querySelector('#wrPlate').innerHTML = plate(); showNow(root.querySelector('#wrPlate'));
  root.querySelector('#wrKinds').innerHTML = kinds(drawer, { fit: 1, hair: 1 });
  root.querySelector('#wrArrows').innerHTML = arrows(mine(drawer).length > 1);
  root.querySelector('#wrPurse').textContent = change(S.purse);
  root.querySelector('#wrArt').innerHTML = hangings(ownedCols());
}
export function leaveWardrobe() { clearTimeout(settle); bye = null; }

// The next (or last) thing she owns goes on at once. She makes a small gesture only when the swiping stops.
function wearNext(by) {
  const list = mine(drawer); if (list.length < 2) return;
  const next = step(list, drawer === 'hair' ? S.hair : S.wear, by);
  const veil = root.querySelector('.rm-veil'); veil.classList.remove('go'); void veil.offsetWidth; veil.classList.add('go');
  const foot = root.querySelector('#wrPlate'); foot.dataset.from = by > 0 ? 'r' : 'l';
  if (drawer === 'hair') wearHair(next.id); else wear(next.id);   // the store tells the mansion, which redraws through refreshWardrobe
  ochaTurn(0);
  const kind = drawer === 'hair' ? 'hair' : next.cut || 'any';
  clearTimeout(settle);
  settle = setTimeout(async () => { await ochaTry(S.wear, S.hair); if (root && root.isConnected) ochaShow(kind); }, 900);
}

/* ---------- taps ---------- */
function onClick(e) {
  const b = e.target.closest('button'); if (!b || !root.contains(b)) return;
  const d = b.dataset;
  if (d.kind) { if (d.kind !== drawer) { drawer = d.kind; refreshWardrobe(); } }
  else if (d.step) wearNext(+d.step);
  else if (d.hue) { bye = null; wearColour(S.wear, d.hue === 'made' ? null : d.hue); }   // the store tells the page, which redraws
  else if (d.bin) { bye = S.dyes[S.wear]; refreshWardrobe(); }
  else if (d.keep) { bye = null; refreshWardrobe(); }
  else if (d.bye) { bye = null; dropColour(S.wear, d.bye); }
  else if (d.tailor && toShops) toShops({ tailor: S.wear });
  else if (d.shop && toShops) toShops();
}
