// Her window seat in the mansion: the soft toys she has found on her jogs, in one heap. Drag one and the others tumble along.
// An easter egg: the room exists only once she has a toy, and nothing on it says how many more there might be.
import { S } from '../core/store.js';
import { PLUSH, PLUSHIES } from '../content/plushies.js';
import { BODIES } from '../ui/plush-bodies.js';
import { toyFiles, forgetToys, unitFor } from '../ui/plush-files.js';
import { esc, reducedMotion } from '../ui/dom.js';
import { sfx } from '../ui/sound.js';

const KEY = 'crx-seat';   // how she left them, on this phone
const ASKED = (() => { try { const q = new URLSearchParams(location.search); return { all: q.get('shelf') === 'all', moves: q.get('moves') === 'compare' }; } catch (e) { return {}; } })();
const owned = () => (S.plushies || []).filter(id => PLUSH[id]);
// ?moves=compare lends her five toys while she has none, so the way in can be judged
export const plushHers = () => ASKED.all ? PLUSHIES.map(p => p.id) : ASKED.moves && !owned().length ? PLUSHIES.slice(0, 5).map(p => p.id) : owned();
let seat = null, root = null, turn = 0, told = null, away = 0, lastHit = 0;
const kept = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } };
const keep = () => { if (!seat || (ASKED.moves && !owned().length)) return; try { localStorage.setItem(KEY, JSON.stringify({ ...kept(), ...seat.where() })); } catch (e) { /* private window */ } };

const pause = ms => new Promise(r => setTimeout(r, ms));
const lit = () => plushHers().length >= PLUSHIES.length;   // a string of lights, once she has them all
const windowPic = () => new URL(`../../assets/plush/room${innerWidth / innerHeight > .52 ? '-wide' : ''}${lit() ? '-lit' : ''}.webp`, import.meta.url).href,
  seatPic = () => (innerWidth / innerHeight > .6 ? [new URL('../../assets/plush/seat-wide.webp', import.meta.url).href, 7.84, .7873] : [new URL('../../assets/plush/seat-tall.webp', import.meta.url).href, 3.05, .8133]);   // and its size in units
const picture = u => { const i = new Image(); i.src = u; return i.decode().catch(() => {}); };
// Which toy she throws when she goes there: one of hers, not the same twice running.
let thrownLast = '';
export function pickToy() { const ids = plushHers(), l = ids.length > 1 ? ids.filter(id => id !== thrownLast) : ids; return (thrownLast = l[Math.floor(Math.random() * l.length)] || '') || null; }
// Fetches and unpacks what the room needs; no WebGL, nothing on the page. For the moment she sets off.
export function fetchPlushies() { return Promise.allSettled([picture(windowPic()), picture(seatPic()[0]), import('../ui/plush-scene.js'), ...plushHers().map(toyFiles)]); }
// How the picture of a toy (plushPic) must be drawn to look just as large as the toy in the room, upright: its size, and
// the toy's middle in it, in CSS pixels.
export function toySize(id) {
  const b = BODIES[id], u = unitFor((root || document.body).clientWidth, (root || document.body).clientHeight, Math.max(1, plushHers().length)); return { w: b.size[0] * u, h: b.size[1] * u, x: b.at[0] * u, y: b.at[1] * u };
}

// The room. By itself her toys lie as she left them, and one that is new drops in. On the way in with a toy she has thrown:
//   { without: id }  everything is real, her other toys at rest in their heap; resolves when all of it is drawn;
//   { empty: true }  only two pictures, the window and the empty seat; warmPlushies() then makes it real behind them.
// Either way dropPlushies() lets the thrown toy in. Every answer is a promise, and none is ever refused.
let mode = '', making = null, dropped = null, late = 0;
export function mountPlushies(body, { empty = false, without = '' } = {}) {
  leavePlushies(); const me = ++turn, ids = plushHers(); mode = empty && ids.length ? 'empty' : ids.includes(without) ? 'without' : '';
  body.innerHTML = `<div class="plbay"><img class="prroom" src="${windowPic()}" alt="" draggable="false"><i class="plseat"></i><canvas class="plcv" aria-label="Her soft toys on the window seat. Drag one and the others tumble along; tap one to read its name tag."></canvas>
    <div class="pltag" role="status" aria-live="polite"></div><div class="pllist">${ids.map(id => `<button data-plush="${id}">${esc(PLUSH[id].name)}</button>`).join('')}</div></div>`;
  root = body.querySelector('.plbay'); told = null; readNotes();
  root.querySelector('.pltag').onclick = e => { if (!e.target.closest('a')) turnTag(); }; root.querySelector('.plcv').addEventListener('pointerdown', hush);
  const shown = Promise.all([root.querySelector('.prroom').decode().catch(() => {}), picture(seatPic()[0])]);
  const u = unitFor(root.clientWidth, root.clientHeight, Math.max(1, ids.length)), [src, w, h] = seatPic(); Object.assign(root.querySelector('.plseat').style, { height: `${h * u}px`, backgroundImage: `url(${src})`, backgroundSize: `${w * u}px ${h * u}px` });
  root.querySelector('.pllist').onclick = e => { const b = e.target.closest('[data-plush]'); if (b && seat) { seat.poke(b.dataset.plush); tag(b.dataset.plush); } };
  if (mode) late = setTimeout(() => dropPlushies({ first: without }), 8000);   // whatever happens on the way, she gets her toys
  if (mode === 'empty') return shown;
  const real = make(without).catch(fail); if (mode) return Promise.all([shown, real]);
  return real.then(async () => { if (me !== turn || !seat) return; seat.pile.wait = false; seat.wake(); await rain(news(), 170); done(me); }).catch(fail);
}
const was = () => kept(), clamp = x => Math.max(-1, Math.min(1, x));
const lies = id => { const w = was()[id]; return { x: clamp(w[0]) * seat.half, y: w[1], a: w[2] }; }, over = i => ({ x: ((i * .618 + .22) % 1 - .5) * (seat.half * 2 - .9), y: seat.top + .6 + (i % 3) * .3, a: Math.sin(i * 7 + 1) * .35 });
// those that were never in the room before
const news = () => { const ids = plushHers(), n = Object.keys(was()).length; return ids.filter(id => !was()[id] && !seat.toys.has(id)).map((id, i) => [id, reducedMotion() ? { ...over(i + n), y: .6 + i * .8 } : over(i + n)]); };
// one after the other from above
async function rain(list, gap) { const me = turn; for (const [id, at] of list) { if (me !== turn) return; const t = await seat.bring(id, at).catch(() => null); if (me !== turn) return; if (t && !reducedMotion()) await pause(gap); } }
const done = me => { if (me !== turn || !seat) return; if (reducedMotion()) seat.settle(); keep(); };
const fail = e => { if (!root) return; console.warn('window seat:', e.message); plain(plushHers()); };
// The real seat: with her toys at rest, or (mode 'empty') with none. Nothing moves in it yet.
function make(without) {
  const me = turn; return making ||= (async () => {
    const m = await import('../ui/plush-scene.js'); if (me !== turn) return; const s = await m.openSeat(root.querySelector('.plcv'), { onTap: id => { sfx('squeak'); tag(id); }, onHold: () => { sfx('hug'); hush(); }, onHit: thud });
    if (me !== turn) { s.close(); return; } seat = s; s.pile.wait = true; Object.assign(s, s.room(plushHers().length));
    const first = mode ? [without].filter(id => PLUSH[id]) : []; await Promise.allSettled([...(mode === 'empty' ? [] : plushHers().filter(id => was()[id] && id !== without)).map(id => s.bring(id, lies(id))), ...first.map(id => s.bring(id, { x: 0, y: s.top + 6, a: 0 }))]); if (me !== turn) return;
    await s.ready(); if (me === turn) root.classList.add('live');   // the drawn seat takes the place of its picture
  })();
}
// Makes the room real behind its pictures; resolves when it can draw. first: the toy that will fall first.
export const warmPlushies = first => (root ? make(first).catch(fail) : Promise.resolve());
// The thrown toy comes down. x, y: its middle in CSS pixels of the room (y below 0: out of sight above the page), vy: how fast it falls, in pixels a
// second, a: how far it is turned to the left, in radians. The others follow where the room was empty. Resolves when the thrown one is drawn.
export function dropPlushies({ first, x, y = -1, vy = 320, a = 0 } = {}) {
  clearTimeout(late); if (!root || !mode) return Promise.resolve(); return dropped ||= (async () => {
    const me = turn, ids = plushHers(); if (!ids.includes(first)) first = ids[0]; await make(first); if (me !== turn || !seat) return; const s = seat, t = s.toys.get(first) || await s.bring(first, { x: 0, y: s.top + 6, a: 0 }); if (me !== turn) return;
    const calm = reducedMotion(), far = Math.max(.1, s.half - .45), at = s.at(x ?? root.clientWidth / 2, y < 0 ? Math.min(y, -.6 * toySize(first).h) : y), px = (s.at(100, 0)[0] - s.at(0, 0)[0]) / 100; s.pile.wait = false; s.pile.place(t.body, clamp(at[0] / far) * far, calm ? .7 : at[1], { v: vy * px, a, spin: calm ? 0 : (Math.random() < .5 ? -1 : 1) * 1.6 }); s.wake(); s.paint();
    (async () => {
      if (!calm) await pause(250); if (me !== turn) return;
      const rest = mode === 'empty' ? ids.filter(id => id !== first && was()[id]).sort((p, q) => was()[p][1] - was()[q][1]).map((id, i) => [id, calm ? lies(id) : { ...lies(id), y: s.top + .6 + (i % 2) * .35 }]) : [];
      await rain([...rest, ...news()], 110); done(me);
    })().catch(fail);
  })().catch(fail);
}
const thud = v => { const now = performance.now(); if (v < 2.4 || now - lastHit < 70) return; lastHit = now; sfx('plush', { v: Math.min(1, v / 7) }); };
// The tag has two sides: the story in front, and on the back what its animal has to do with medicine, with London and with an old tale.
// A tap turns it over. The back takes a while to read, so it stays until she takes up a toy or touches the room.
let NOTES = {}, back = false;
const readNotes = () => import('../content/plushie-notes.js').then(m => { NOTES = m.NOTES; }).catch(() => {});   // without them a tag has one side
const link = (name, url, first = '') => `<a href="${esc(url)}" target="_blank" rel="noopener">${first}${esc(name)}</a>`;
function side(p) {
  const more = NOTES[p.art], turned = back && more;
  return (turned ? `<h2>${esc(p.name)}</h2><dl>${more.map(([what, say, name, url]) => `<dt>${esc(what)}</dt><dd>${esc(say)} ${link(name, url)}</dd>`).join('')}</dl>`
    : `<h2>${esc(p.name)}</h2><span class="of">${esc(p.what)}</span><p>${esc(p.say)}</p>${[0, 2].map(i => p.src[i] ? link(p.src[i], p.src[i + 1], i ? '' : 'Source: ') : '').join(' ')}`)
    + (more ? `<button class="plturn">${turned ? 'Back to the front' : 'Turn it over'}</button>` : '');
}
function tag(id) {
  const p = PLUSH[id], el = root && root.querySelector('.pltag'); if (!p || !el) return; clearTimeout(away);
  told = id; back = false; el.innerHTML = side(p); el.classList.remove('on', 'turned'); void el.offsetWidth; el.classList.add('on'); away = setTimeout(hush, 12000);
}
async function turnTag() {
  const el = root && root.querySelector('.pltag'), p = PLUSH[told], me = turn; if (!el || !p || !NOTES[p.art] || !el.classList.contains('on') || el.dataset.turning) return; clearTimeout(away); sfx('page'); back = !back;
  const calm = reducedMotion(), half = (from, to, easing) => calm || !el.animate ? null : el.animate([{ transform: `perspective(900px) rotateY(${from}deg)` }, { transform: `perspective(900px) rotateY(${to}deg)` }], { duration: 170, easing }).finished.catch(() => {});
  el.dataset.turning = 1; await half(0, 90, 'ease-in'); if (me === turn && told === p.id) { const held = el.contains(document.activeElement); el.innerHTML = side(p); el.classList.toggle('turned', back); if (held) el.querySelector('.plturn').focus({ preventScroll: true }); } half(-90, 0, 'ease-out'); delete el.dataset.turning; if (!back) away = setTimeout(hush, 12000);
}
function hush() { clearTimeout(away); const el = root && root.querySelector('.pltag'); if (el) el.classList.remove('on'); }
// No WebGL here, or the toys did not come: their names, at least.
function plain(ids) { root.classList.remove('live'); root.querySelector('.plcv').remove(); const l = root.querySelector('.pllist'); l.className = 'pllist flat'; Object.assign(l.style, { width: 'auto', height: 'auto', clipPath: 'none', overflow: 'visible', padding: '16px', display: 'flex', flexWrap: 'wrap', gap: '8px' }); l.onclick = e => { const b = e.target.closest('[data-plush]'); if (b) tag(b.dataset.plush); }; }
export function leavePlushies() { turn++; clearTimeout(away); clearTimeout(late); if (seat) { keep(); seat.close(); seat = null; } if (root) forgetToys(); root = making = dropped = null; }
export const __seat = () => seat;   // for the checks
