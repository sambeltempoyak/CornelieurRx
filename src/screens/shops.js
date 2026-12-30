// The shops in town: Oxford Street at night with six of them open, and inside
// each one a room of its own where she tries things on. Her own clothes are in
// her wardrobe at home (screens/wardrobe.js); here she only buys.
//   the street (ui/street3d.js): drag to look along it, tap a shop and it lights up, then she goes in; hold a finger on a shop or its sign and another
//   sign swings out (ui/street-signs.js)
//   inside: a finger drawn across her turns her; the arrows, or a swipe on the price below, bring the next piece in a blink of light.
//   The house's mark and name are at the top, in its own hand (docs/shops.md). The piece's name stands above her in lettering of its own;
//   its price is the house's ticket, in the house's face, over her own bank card.
//   Sapphire Prescription: her glasses and jewellery (content/jewels.js), tried on over her own clothes with the view close to the place; the five words above go from one place to the next.
//   the tailor (ui/tailor.js), in every shop with clothes: makes what is tried on, or anything she already has, in a new colour.
// She pays from her own purse (S.purse), never from the Foundation.
import { wide } from '../ui/device.js';
import { S, on, patch, buyOutfit, buyHair, buyJewel, orderColour, wearColour, dropColour, coloursOf } from '../core/store.js';
import { OUTFITS, HAIR, SOLD_AT, outfitCost, hairCost, tailorFee } from '../content/outfits.js';
import { JEWELS, JEWEL, SLOTS, COVERED, tale } from '../content/jewels.js';
import { stagesBuilt, titlesEarned } from '../sim/campus.js';
import { gbp, change, herShift } from '../sim/economy.js';
import { $, esc, toast } from '../ui/dom.js';
import { ICON } from '../ui/icons.js';
import { onBack } from '../ui/back.js';
import { showOcha, hideOcha, ochaPlay, ochaTry, ochaHas, ochaIs3d, ochaTurn, ochaDye, ochaCloth, ochaWorld, ochaWarm, ochaShow, ochaSay, ochaLift, ochaLand, ochaAdorn, ochaUnder, ochaNear } from '../ui/ocha.js';
import { tailor } from '../ui/tailor.js';
import { NEEDLE } from '../ui/hues.js';
import { turntable, tableKey, turnHint } from '../ui/turntable.js';
import { SHOPS, shopById, shopRoom, shopMark } from '../ui/shop-art.js';
import { street as makeStreet, flatStreet, warmStreet, alone, BESIDE } from '../ui/street3d.js';
import { signOf, signAfter } from '../ui/street-signs.js';

const wait = ms => new Promise(r => setTimeout(r, ms));
const mark = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const MARK = {
  prev: mark('<path d="M14.5 5.5L8 12l6.5 6.5"/>'), next: mark('<path d="M9.5 5.5L16 12l-6.5 6.5"/>'),
};

let nav = null, scr = null, inside = null, offIn = null;   // inside: { shop, id, busy, want }

const jewels = s => SLOTS.flatMap(p => JEWELS.filter(j => j.slot === p.id && j.shop === s.id && (!ochaIs3d() || ochaUnder(j.slot, OUTFITS[0].id) !== null)).sort((a, b) => a.price - b.price));      // what this phone's Ocha can wear of them (an older kit has only her head measured)
const stock = s => (s.kind === 'gem' ? jewels(s) : s.kind === 'hair' ? HAIR.filter(h => ochaHas(h.id)) : OUTFITS.filter(o => SOLD_AT[o.id] === s.id && ochaHas(o.id)));
const owns = (s, id) => (s.kind === 'gem' ? S.jewels : s.kind === 'hair' ? S.hairs : S.owned).includes(id);
const forSale = s => stock(s).filter(x => !owns(s, x.id));
const piece = id => JEWEL[id] || OUTFITS.find(o => o.id === id) || HAIR.find(h => h.id === id);
const priceOf = (s, id) => (JEWEL[id] ? JEWEL[id].price : s.kind === 'hair' ? hairCost(id) : outfitCost(id));

/* ---------- the street ---------- */
const colsOf = s => (s.kind === 'hair' ? ['#F2A2B4', '#B79AE0', '#F6E7D3'] : s.kind === 'gem' ? ['#E3B65C', '#FFF6EC', '#9A5BE8'] : stock(s).map(o => o.top));
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// She stands on the crossing in the middle of the road and the street is built round her, so one camera sees both. A finger drawn across the
// page swings it; a shop is entered by its front or its sign. The buttons are the same doors for a keyboard or a screen reader.
const pageSize = () => { const a = document.getElementById('app'); return [a.clientWidth, a.clientHeight]; };
let town = null, going = false, broken = '';   // broken: why this phone gets the still picture instead
function street() {
  inside = null; going = false;
  scr.innerHTML = `<div class="shtown" id="shTown"><div class="shher" id="shOcha"></div>
      ${SHOPS.map(s => { const left = forSale(s), from = left.length ? Math.min(...left.map(x => priceOf(s, x.id))) : 0;
    return `<button class="shdoor" data-shop="${s.id}" aria-label="${esc(s.name)}, ${esc(s.label)}. ${left.length ? `${left.length} new, from ${gbp(from)}` : 'Everything here is hers'}">${esc(s.name)}</button><button class="shdoor" data-sign="${s.id}">Change the sign of ${esc(s.name)}</button>`; }).join('')}
      </div>
    <header class="shhead"><button class="back" id="shBack" aria-label="Back to the town">${ICON.back}</button><h1>Oxford Street</h1><div class="rm-purse" aria-label="Her purse">${ICON.purse}<b class="num" id="shPurse">${change(S.purse)}</b></div></header>`;
  const flat = why => { console.warn('The street is shown as a picture:', why); if (!scr.querySelector('#shTown')) return; town = flatStreet(); const el = $('shTown'); el.classList.add('flat'); town.onlook = side => { el.dataset.look = side; }; ochaWorld(town); };
  if (broken) flat(broken); else try { town = makeStreet(SHOPS, colsOf, S.signs); SHOPS.forEach((s, i) => town.hang(i, signOf(s.id, S.signs), true)); town.onfail = why => { broken = why; setTimeout(() => flat(why)); }; town.open(fresh()); ochaWorld(town); } catch (e) { flat(broken = e.message); }
  const el = scr.querySelector('#shOcha'); showOcha(el, { scene: 'street' });
  if (!ochaIs3d() && !town.flat) alone(town, el);
  look(scr.querySelector('#shTown')); if (!tellNew()) tellSigns();
}
// The next sign of a shop: the old one swings shut against the wall and the new one out of it. It is kept in her game.
function newSign(i) {
  const s = SHOPS[i]; if (town.flat) { toast('On this phone the street is a picture, so its signs stay.'); return; }
  const g = signAfter(s.id, S.signs); town.setLit(i, .8); town.hang(i, g); patch({ signs: { ...S.signs, [s.id]: g.id } }); if (navigator.vibrate) navigator.vibrate(12); told();
  toast(`${s.name}: ${g.say}`); const t = town; clearTimeout(newSign.off); newSign.off = setTimeout(() => { if (t === town && !going) t.setLit(-1); }, 2200);
}
// Two shops opened beside her, out of sight at rest: on the first visit the look round goes far enough to show both, and one line names them.
const NEW = 'crx-shops-told', fresh = () => { try { return !localStorage.getItem(NEW); } catch (e) { return false; } };
function tellNew() {
  if (!fresh()) return false; try { localStorage.setItem(NEW, '1'); } catch (e) { return false; }
  const t = town; setTimeout(() => { if (t === town && !going && !inside && scr.querySelector('#shTown')) toast('Two new shops beside her: Hygieia on the left, Sapphire Prescription on the right.', 5200); }, 900); return true;
}
// She is told about it on her first visits, until she has done it.
const TOLD = 'crx-signs-told', told = () => { try { localStorage.setItem(TOLD, '9'); } catch (e) { /* private window */ } };
function tellSigns() {
  try { const n = +localStorage.getItem(TOLD) || 0; if (n > 2 || town.flat || Object.keys(S.signs).length) return; const t = town; setTimeout(() => { if (t !== town || going || inside || !scr.querySelector('#shTown')) return; localStorage.setItem(TOLD, n + 1); toast('Hold a finger on a shop sign to change it.', 3600); }, 2600); } catch (e) { /* private window */ }
}
// drag to look, tap to choose, hold to change the sign
const HOLD = 520;
function look(el) {
  let p = null, hold = 0;
  const at = e => { const r = el.getBoundingClientRect(); return town.pick((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); };
  el.addEventListener('contextmenu', e => e.preventDefault());
  const turn = dx => dx / Math.max(260, el.clientWidth) * 1.05;
  el.addEventListener('pointerdown', e => { if (going || p) return; p = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, t: e.timeStamp, v: 0, far: 0 }; el.setPointerCapture(e.pointerId); const q = p, i = at(e); if (i < 0) return;
    hold = setTimeout(() => { if (p !== q || q.far > 7 || going) return; if (!town.flat) { town.setLit(i, .6); town.ready(i, signAfter(SHOPS[i].id, S.signs)); } hold = setTimeout(() => { if (p !== q || q.far > 7 || going) return; q.held = true; newSign(i); }, HOLD - 240); }, 240); });
  el.addEventListener('pointermove', e => {
    if (!p || e.pointerId !== p.id) return; const dx = e.clientX - p.x, dt = Math.max(1, e.timeStamp - p.t); p.far = Math.max(p.far, Math.hypot(e.clientX - p.x0, e.clientY - p.y0));
    if (p.far > 7 && !p.held) { if (hold) { clearTimeout(hold); hold = 0; town.setLit(-1); } town.drag(turn(dx)); p.v = p.v * .6 + turn(dx) / dt * 1000 * .4; } p.x = e.clientX; p.t = e.timeStamp;
  });
  const up = e => {
    if (!p || e.pointerId !== p.id) return; const q = p; p = null; clearTimeout(hold); hold = 0; if (q.held) return; if (q.far > 7) { town.drop(e.timeStamp - q.t > 90 ? 0 : q.v); return; }
    if (e.type !== 'pointerup') { town.setLit(-1); return; } const i = at(e);
    if (i >= 0) go(i);
  };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('focusin', e => { const i = SHOPS.findIndex(s => s.id === (e.target.dataset.shop || e.target.dataset.sign)); if (i >= 0 && e.target.matches(':focus-visible')) { town.turnTo(town.unit[i].s * -(town.unit[i].door ? BESIDE : .42)); town.setLit(i, .8); } });
}
// The shop that is tapped lights up, windows and sign; then we walk to its door and the room opens in the colour of its walls.
function go(i) {
  if (going) return; going = true; const s = SHOPS[i], open = () => { if (scr.classList.contains('on') && going) enter(s.id); };
  town.setLit(i); if (still()) { setTimeout(open, 320); return; }
  town.turnTo(town.unit[i].s * -(town.unit[i].door ? .6 : .34));
  setTimeout(() => going && town.walkTo(i, 1150), 520); setTimeout(open, 1450);
}
// From the street into a shop and out again: she is lifted off the page, the place she leaves stays as a picture and thins out over the new
// one, and she glides to where the new one wants her. door: she was out of sight on the way in, so she comes up with the room. build() writes the new page. Without her, or with less motion asked for, it just changes.
function through(build, grow, door = false) {
  const old = scr.querySelector('#shOcha'), r = scr.getBoundingClientRect(), layer = document.createElement('div'); layer.className = 'flowlayer';
  Object.assign(layer.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
  const leaving = [...scr.children]; let up = false;
  if (!still() && old && leaving.length) { document.body.appendChild(layer); up = ochaLift(layer); }
  if (!up) { layer.remove(); hideOcha(old); build(); return; }
  const was = document.createElement('div'); was.className = 'shwas'; was.append(...leaving); was.querySelectorAll('[id]:not(svg *)').forEach(e => e.removeAttribute('id'));
  build(); scr.appendChild(was);
  if (door) layer.animate([{ opacity: 0 }, { opacity: 0, offset: .25 }, { opacity: 1 }], { duration: 620, easing: 'ease-out', fill: 'backwards' });
  const gone = was.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: `scale(${grow})` }], { duration: 640, easing: 'cubic-bezier(.4,0,.3,1)', fill: 'both' });
  Promise.race([Promise.all([ochaLand(760, 0), gone.finished]), wait(1300)]).catch(() => {}).then(() => { was.remove(); layer.remove(); });
}

/* ---------- inside a shop ---------- */
// her name for it above, in its own lettering
function title() {
  const it = inside.id && piece(inside.id);
  if (!it) return '';
  const name = `<b class="t-${it.id}" ${it.name.length > 17 ? 'data-long="1"' : ''}>${esc(it.name)}</b>`;
  return JEWEL[it.id] ? `${name}<small>${esc(it.say)}</small><button class="shtale" data-tale="1" aria-expanded="false">Its story</button>` : name;
}
const CARD = `<svg viewBox="0 0 92 60" aria-hidden="true"><defs><linearGradient id="pcA" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F7C3A8"/><stop offset=".5" stop-color="#EFA0B8"/><stop offset="1" stop-color="#A58ADB"/></linearGradient><linearGradient id="pcB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FBE9B4"/><stop offset="1" stop-color="#C9983B"/></linearGradient></defs>
  <g transform="rotate(-7 36 32)"><rect x="4" y="13" width="62" height="40" rx="6" fill="#1C1740" opacity=".35" transform="translate(-2 4)"/><rect x="4" y="13" width="62" height="40" rx="6" fill="url(#pcA)"/><path d="M4 40Q34 20 66 26v21a6 6 0 0 1-6 6H10a6 6 0 0 1-6-6z" fill="#fff" opacity=".16"/><rect x="11" y="25" width="11" height="9" rx="2" fill="url(#pcB)"/><path d="M11 29.500h11M16.500 25v9" stroke="#8E6A24" stroke-width=".8"/><path d="M11 43h24M41 43h9" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".85"/></g>
  <g class="waves" fill="none" stroke="#FFF3DC" stroke-width="3" stroke-linecap="round"><path d="M72 24q5 6.500 0 14"/><path d="M78 19q8.500 11.500 0 24"/><path d="M84 14q12 16.500 0 34"/></g></svg>`;
function foot() {
  const s = inside.shop, list = forSale(s);
  if (inside.bought) return `<p class="pay-say">It goes home with her.</p><div class="pay-end">${list.length ? '<button class="tl-link" data-more="1">Keep looking</button>' : ''}<button class="tl-link" data-out="1">Back to the street</button></div>`;
  if (list.length && !inside.id) return '';   // the first piece is on its way
  if (!list.length) return `<p class="pay-say">${s.kind === 'hair' ? 'Every cut here is already hers.' : s.kind === 'gem' ? 'Everything in the case is already hers.' : 'Everything here is already hers.'}</p><div class="pay-end"><button class="tl-link" data-out="1">Back to the street</button></div>`;
  const p = priceOf(s, inside.id), short = Math.ceil(p - S.purse), shifts = Math.max(1, Math.ceil(short / herShift(stagesBuilt(S.levels), titlesEarned(S.levels, S.known).length)));
  return `<b class="pay-price num t-${s.id}">${gbp(p)}</b>
    <button class="paycard ${short > 0 ? 'short' : ''}" data-take="1" ${inside.busy ? 'disabled' : ''} aria-label="Pay ${gbp(p)} by card">${CARD}</button>
    <small class="pay-note">${short > 0 ? (shifts > 40 ? 'One for a later chapter of her life' : `Her purse is ${gbp(short)} short, about ${shifts} ${shifts === 1 ? 'shift' : 'shifts'}`) : inside.over ? `Tap to pay. Today ${COVERED[inside.over]} would hide it` : 'Tap to pay'}</small>`;
}
// what the arrows go through: what is still for sale, or at the tailor's the piece he was called for and everything she has
const rack = () => (inside.table ? inside.table.list : forSale(inside.shop));
function draw() {
  if (!inside) return; const t = inside.table;
  const many = rack().length > 1 && (t || !inside.bought);
  scr.querySelector('#shArrows').innerHTML = many ? `<button class="rm-arrow l" data-step="-1" aria-label="The one before">${MARK.prev}</button><button class="rm-arrow r" data-step="1" aria-label="The next one">${MARK.next}</button>` : '';
  scr.querySelector('#shTitle').innerHTML = title();
  scr.querySelector('.shin').classList.toggle('dyeing', !!t);
  if (!t) scr.querySelector('#shCard').innerHTML = foot();
  scr.querySelector('#shTailor').hidden = !!t || inside.shop.kind !== 'fit' || !ochaIs3d();
  scr.querySelector('#shPlaces').innerHTML = places();
  const near = JEWEL[inside.id] && !t ? JEWEL[inside.id].slot : ''; scr.querySelector('.shin').dataset.near = near; if (!near) ochaNear(); scr.querySelector('#shStory').hidden = true;
  scr.querySelector('#shPurse').textContent = change(S.purse);
}

/* ---------- the jeweller ---------- */
// The five places on her, above: a word goes to the first piece there that is still for sale. The arrows go through all of them.
function places() {
  const s = inside.shop, at = JEWEL[inside.id], l = s.kind === 'gem' && !inside.bought ? forSale(s) : [];
  return l.length ? SLOTS.map(p => `<button data-place="${p.id}" ${l.some(j => j.slot === p.id) ? '' : 'disabled'} aria-pressed="${!!at && at.slot === p.id}">${esc(PLURAL[p.id])}</button>`).join('') : '';
}
const PLURAL = { eyes: 'Glasses', ears: 'Earrings', neck: 'Necklaces', wrist: 'Bracelets', finger: 'Rings' };
// A jewel goes over her own clothes. Where those hide the place, she slips into something of hers that does not.
function wearGem(j) {
  const me = inside, hides = ochaUnder(j.slot, S.wear), dress = hides ? [...S.owned].reverse().find(id => ochaUnder(j.slot, id) === '') || OUTFITS[0].id : S.wear, all = { ...S.adorn, [j.slot]: j.id };
  me.over = hides || ''; if (me.body === dress) { ochaAdorn(all); return Promise.resolve(); }
  me.body = dress; return ochaTry(dress, S.hair, S.dyes, all);
}

/* ---------- the tailor ---------- */
// He makes one new colour at a time. For a piece that is still for sale his fee is added to its price, and she goes home in it;
// for one she has, only the fee is asked. from: the outfit she came from her wardrobe with.
function callTailor(from) {
  const me = inside; if (!me || me.table) return; if (me.busy && !from) { me.call = true; return; }      // she is still changing: he comes when she is done
  const hers = OUTFITS.filter(o => S.owned.includes(o.id) && ochaCloth(o.id)), it = !from && !me.bought && me.id && !S.owned.includes(me.id) && ochaCloth(me.id) ? piece(me.id) : null;
  const list = [...(it ? [it] : []), ...hers]; if (!list.length) return;
  const first = it ? it.id : list.some(o => o.id === from) ? from : list.some(o => o.id === S.wear) ? S.wear : list[0].id;
  me.table = { list, was: me.id, of: null, part: '', picks: {}, off: onBack(() => { me.table.off = null; leaveTailor(); }) };
  if (first === me.worn) { me.id = first; draw(); lay(); } else { me.bought = false; tryOn(first); }
}
function leaveTailor() {
  const me = inside; if (!me || !me.table) return; const { was, off } = me.table; if (off) off(); me.table = null;
  const l = forSale(me.shop), back = l.find(x => x.id === was) || l[0]; me.bought = false; ochaDye(S.dyes); ochaNear(); scr.querySelector('.shin').classList.remove('three');
  if (back && back.id !== me.worn) { me.id = back.id; tryOn(back.id); } else { me.id = back ? back.id : null; draw(); }
}
// His table for the piece she has on now. A dress of the couture house has three things to dye: what is chosen for one of them stays on her while
// she looks at the next, and is all sewn at once.
function lay() {
  const me = inside, id = me.id, t = me.table, cloth = ochaCloth(id), price = outfitCost(id), has = () => S.owned.includes(id); if (!cloth || !t) return;
  const parts = cloth.parts || [{ key: '', name: cloth.name, col: cloth.col }], worn = k => (has() && S.dyes[id + k]) || null;
  if (t.of !== id) { t.of = id; t.part = ''; t.picks = Object.fromEntries(parts.map(p => [p.key, worn(p.key)])); }
  const { picks, part } = t, now = parts.find(p => p.key === part), list = k => coloursOf(id + k), word = l => l.map(p => p.name).join(' and ').replace(/ and (?=.* and )/g, ', ');
  const fresh = () => parts.filter(p => picks[p.key] && !(has() && list(p.key).includes(picks[p.key]))), fee = l => l.reduce((n, p) => n + tailorFee(id + p.key), 0);      // what is new, and what he asks for it
  const short = n => (S.purse < n ? `Her purse is ${gbp(Math.ceil(n - S.purse))} short` : ''), view = () => ochaDye({ ...S.dyes, ...Object.fromEntries(parts.map(p => [id + p.key, picks[p.key]])) });
  tailor(scr.querySelector('#shCard'), {
    made: now.col, cloth: now.name, start: picks[part], list: () => list(part), part, parts: parts.map(p => ({ ...p, col: picks[p.key] || p.col })),
    onPart(k) { t.part = k; ochaNear(k === '.shoes' ? 'feet' : null); lay(); },
    slip(hex, name) {
      picks[part] = hex; const l = fresh(), f = fee(l), line = !hex ? 'As it was made' : list(part).includes(hex) ? name : `Near to ${name.toLowerCase()}`;
      if (has()) {
        const on = S.wear === id && parts.every(p => worn(p.key) === picks[p.key]);
        if (!l.length) return { line, small: on ? 'Turn the wheel for a new colour' : hex ? 'Already hers' : 'Always hers', button: on ? 'On her' : 'Wear it', act: 'wear', off: on, quiet: true };
        return { line, small: short(f) || (l.length > 1 ? `New colours for the ${word(l)}` : `A new colour for the ${l[0].name}`), button: `Sew ${l.length > 1 ? 'them' : 'it'}, ${gbp(f)}`, act: 'sew', off: S.purse < f };
      }
      if (!l.length) return { line: `${gbp(price)} as it is`, small: `${parts.length > 1 ? `The ${now.name} in a new colour` : 'In a new colour'}, ${gbp(tailorFee(id + part))} more`, button: 'Pick a colour', act: 'none', off: true, quiet: true };
      return { line, small: short(price + f) || `${gbp(price)} and ${gbp(f)} for the tailor`, button: `Order it, ${gbp(price + f)}`, act: 'buy', off: S.purse < price + f };
    },
    onPick: view,
    onAct(act) {
      const l = fresh(), f = fee(l), wearAll = () => parts.forEach(p => { if (worn(p.key) !== picks[p.key]) wearColour(id + p.key, picks[p.key]); });
      if (act === 'wear') { wearAll(); if (S.wear !== id) wearColour(id, picks['']); return true; }
      const ok = act === 'sew' ? S.purse >= f && l.every(p => orderColour(id + p.key, picks[p.key], tailorFee(id + p.key))) : act === 'buy' && buyOutfit({ ...piece(id), price: price + f, dye: Object.fromEntries(l.map(p => [p.key, picks[p.key]])) }); if (!ok) return false;
      wearAll(); toast(act === 'sew' ? 'Sewn. It hangs in her wardrobe.' : `${piece(id).name} is hers now, in ${l.length > 1 ? 'colours' : 'a colour'} of her own.`);
      ochaDye(S.dyes); scr.querySelector('#shPurse').textContent = change(S.purse); setTimeout(() => { if (inside === me) { ochaNear(); ochaShow(act === 'buy' ? 'buy' : piece(id).cut || 'any'); } }, 160); return true;
    },
    onDrop: hex => { dropColour(id + part, hex); },
  });
  scr.querySelector('.shin').classList.toggle('three', parts.length > 1); view();
}
// Why the shop is called that, with where the story comes from.
// of: the jewel she has on, instead of the house.
function story(of) {
  const s = of || inside.shop, el = scr.querySelector('#shStory'); if (!el.hidden && el.dataset.of === s.id) { el.hidden = true; return; } el.hidden = false; el.dataset.of = s.id;
  el.innerHTML = tale(s);
}
function enter(id, from) {
  const s = shopById(id);
  going = false; through(() => {
  inside = { shop: s, id: null, busy: false, want: null, bought: false, table: null, over: '', body: S.wear };   // table: the tailor is at work, { list, was, off, of, part, picks }: picks are the colours tried on the dress `of`, `part` the one under the wheel. over: what of her own clothes hides the piece. body: the clothes she stands in
  scr.innerHTML = `<div class="shin" data-house="${s.id}" style="--w:${s.wall[0]};--a:${s.accent};--f0:${s.floor[0]}"><header class="shhead in"><button class="back" data-out="1" aria-label="Back to the street">${ICON.back}</button><button class="shname" data-story="1" aria-label="${esc(s.name)}: why it is called that"><i class="shmark">${shopMark(s.id)}</i><b class="t-${s.id}">${esc(s.name)}</b><small>${esc(s.line)}</small></button><div class="rm-purse" aria-label="Her purse">${ICON.purse}<b class="num" id="shPurse">${change(S.purse)}</b></div></header>
    <div class="rm-stage" data-swipe="1"><div class="rm-set"><div class="rm-art">${shopRoom(s, colsOf(s))}${wide() ? ['l', 'r'].map(x => `<div class="rm-wing ${x}" aria-hidden="true">${shopRoom(s, colsOf(s))}</div>`).join('') : ''}</div><div class="rm-ocha" id="shOcha"></div><i class="shflash" id="shFlash"></i></div>
      <div class="shtitle" id="shTitle" aria-live="polite"></div><div class="shstory" id="shStory" hidden></div>
      <span id="shArrows"></span>
      ${turnHint()}
      <button class="shtailor" id="shTailor" data-tailor="1" hidden>${NEEDLE}<span>The tailor</span></button>
      <nav class="shplaces" id="shPlaces" aria-label="Where she wears it"></nav>
      <div class="rm-foot pay" id="shCard"></div></div></div>`;
  ochaWorld(null); showOcha(scr.querySelector('#shOcha'), { scene: 'boutique' });
  }, 1.22, true);
  if (!offIn) offIn = onBack(() => { offIn = null; leave(true); });
  draw();
  const first = forSale(s)[0]; if (from) setTimeout(() => inside && inside.shop === s && callTailor(from), 700); else if (first) setTimeout(() => inside && inside.shop === s && !inside.id && !inside.table && tryOn(first.id), s.kind === 'gem' ? 1700 : 820);      // unless a quick finger chose already; a jewel fills the page, so the room is seen first
}
// Back on the street, in her own clothes.
function leave(fromBack) {
  if (!inside) return; if (inside.table) { const { off } = inside.table; if (off) off(); inside.table = null; }
  if (!fromBack && offIn) { offIn(); offIn = null; }
  ochaTry(S.wear, S.hair);
  through(street, 1.08);
}
// She tries a piece on: a blink of light, and she is wearing it. A swipe made meanwhile is kept and followed.
async function tryOn(id) {
  const me = inside; if (!me) return;
  if (me.busy) { me.want = id; me.id = id; me.bought = false; draw(); return; }
  if (me.id === id && !me.bought && me.worn === id) return;
  me.busy = true; me.id = id; me.want = null; me.bought = false;
  draw();
  if (me.table) scr.querySelector('#shCard').classList.add('wait');
  const fl = scr.querySelector('#shFlash'); if (fl) { fl.classList.remove('go'); void fl.offsetWidth; fl.classList.add('go'); }
  const hairy = me.shop.kind === 'hair', gem = JEWEL[id]; if (!gem) me.body = hairy ? S.wear : id;
  await Promise.all([gem ? wearGem(gem) : ochaTry(hairy ? S.wear : id, hairy ? id : S.hair, S.dyes), wait(220)]);
  if (inside !== me) return;
  me.busy = false; me.worn = id;
  if (me.want && me.want !== id) { const w = me.want; me.want = null; return tryOn(w); }
  ochaTurn(0);
  const it = piece(id);
  if (gem) { ochaNear(gem.slot, gem.long); ochaSay('soft'); } else ochaShow(hairy ? 'hair' : (it && it.cut) || 'any');
  draw(); if (me.table) { scr.querySelector('#shCard').classList.remove('wait'); lay(); }
  if (me.call) { me.call = false; callTailor(); }
}
function next(by) {
  if (!inside || (inside.bought && !inside.table)) return;
  const list = rack(); if (list.length < 2) return;
  const i = list.findIndex(x => x.id === inside.id);
  tryOn(list[(Math.max(0, i) + by + list.length) % list.length].id);
}
function take() {
  const me = inside; if (!me || me.busy || !me.id) return;
  const s = me.shop, gem = JEWEL[me.id], it = gem || stock(s).find(x => x.id === me.id), price = priceOf(s, it.id);
  const done = gem ? buyJewel(gem.id) : s.kind === 'hair' ? buyHair({ ...it, price }) : buyOutfit({ ...it, price });
  const pay = scr.querySelector('.paycard'); if (pay) { pay.classList.remove('no', 'yes'); void pay.offsetWidth; pay.classList.add(done ? 'yes' : 'no'); }
  if (!done) { if (gem) ochaSay('think'); else ochaPlay('E056'); return; }
  toast(s.kind === 'hair' ? `${it.name} hair, done.` : `${it.name} is hers now.`);
  me.bought = true; setTimeout(() => { if (inside === me) draw(); }, 700);
  setTimeout(() => { if (inside === me) { if (gem) ochaSay('proud'); else ochaShow('buy'); } }, 120);
}

function onClick(e) {
  const b = e.target.closest('button'); if (!b || !scr.contains(b)) return;
  const d = b.dataset;
  if (b.id === 'shBack') nav('home');
  else if (d.sign) newSign(SHOPS.findIndex(s => s.id === d.sign));
  else if (d.shop) go(SHOPS.findIndex(s => s.id === d.shop));
  else if (d.tailor) callTailor();
  else if (d.place) { const f = forSale(inside.shop).find(j => j.slot === d.place); if (f && (JEWEL[inside.id] || {}).slot !== d.place) tryOn(f.id); }
  else if (d.tale) story(JEWEL[inside.id]);
  else if (d.story) story();
  else if (d.out) { if (inside && inside.table) leaveTailor(); else leave(); }
  else if (d.step) next(+d.step);
  else if (d.take) take();
  else if (d.more) { inside.bought = false; const f = rack()[0]; if (f) tryOn(f.id); else draw(); }
}
export function initShops(navigate) {
  nav = navigate; scr = $('scr-shops');
  scr.addEventListener('click', onClick);
  turntable(scr, '.rm-foot', next);
  window.addEventListener('keydown', e => { if (inside && scr.classList.contains('on')) tableKey(e, next); });
  on(what => { if (what === 'tick' || !scr.classList.contains('on')) return; const p = scr.querySelector('#shPurse'); if (p) p.textContent = change(S.purse); });
  setTimeout(() => { try { warmStreet(SHOPS, colsOf, S.signs, w => { SHOPS.forEach((s, i) => w.hang(i, signOf(s.id, S.signs), true)); ochaWarm(w, pageSize); }); } catch (e) { broken = e.message; } }, 6000);   // built little by little while she is at home, so the street opens at once
  return {
    // id: a shop to go straight into, or { tailor: outfit }: to the tailor of the shop it came from
    show(id) {
      if (id && id.tailor) { const o = OUTFITS.find(x => x.id === id.tailor), s = SHOPS.find(x => o && SOLD_AT[o.id] === x.id) || SHOPS.find(x => x.kind === 'fit'); enter(s.id, id.tailor); }
      else if (id && SHOPS.some(s => s.id === id)) enter(id); else street();
    },
    hide() { if (inside) { if (inside.table && inside.table.off) inside.table.off(); if (offIn) { offIn(); offIn = null; } hideOcha(scr.querySelector('#shOcha')); ochaTry(S.wear, S.hair); inside = null; } else { const h = scr.querySelector('#shOcha'); if (h) hideOcha(h); } ochaWorld(null); if (town && !town.flat) ochaWarm(town, pageSize); going = false; scr.innerHTML = ''; },
  };
}
