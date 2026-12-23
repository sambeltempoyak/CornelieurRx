// Her window seat in the mansion: the soft toys she has found on her jogs, in one heap. Drag one and the others tumble along.
// An easter egg: the room exists only once she has a toy, and nothing on it says how many more there might be.
import { S } from '../core/store.js';
import { PLUSH, PLUSHIES } from '../content/plushies.js';
import { plushRoom } from '../ui/plush-room.js';
import { esc, reducedMotion } from '../ui/dom.js';
import { sfx } from '../ui/sound.js';

const KEY = 'crx-seat';   // how she left them, on this phone
const SHOW_ALL = (() => { try { return new URLSearchParams(location.search).get('shelf') === 'all'; } catch (e) { return false; } })();
export const plushHers = () => SHOW_ALL ? PLUSHIES.map(p => p.id) : (S.plushies || []).filter(id => PLUSH[id]);
let seat = null, root = null, turn = 0, told = null, away = 0, lastHit = 0;
const kept = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } };
const keep = () => { if (!seat) return; try { localStorage.setItem(KEY, JSON.stringify({ ...kept(), ...seat.where() })); } catch (e) { /* private window */ } };

export async function mountPlushies(body) {
  leavePlushies(); const me = ++turn, ids = plushHers();
  body.innerHTML = `<div class="plbay">${plushRoom(ids.length >= PLUSHIES.length)}<canvas class="plcv" aria-label="Her soft toys on the window seat. Drag one and the others tumble along; tap one to read its name tag."></canvas>
    <div class="pltag" role="status" aria-live="polite"></div><div class="pllist">${ids.map(id => `<button data-plush="${id}">${esc(PLUSH[id].name)}</button>`).join('')}</div></div>`;
  root = body.querySelector('.plbay'); told = null;
  root.querySelector('.pllist').onclick = e => { const b = e.target.closest('[data-plush]'); if (b && seat) { seat.poke(b.dataset.plush); tag(b.dataset.plush); } };
  let s; try { const m = await import('../ui/plush-scene.js'); if (me !== turn) return; s = await m.openSeat(root.querySelector('.plcv'), { onTap: id => { sfx('squeak'); tag(id); }, onHold: () => { sfx('hug'); hush(); }, onHit: thud }); } catch (e) { console.warn('window seat:', e.message); return plain(ids); }
  if (me !== turn) { s.close(); return; } seat = s; const { half, top } = s.room(ids.length), was = kept(), calm = reducedMotion();
  // those she has arranged lie as she left them; a new one drops in from above
  const old = ids.filter(id => was[id]), fresh = ids.filter(id => !was[id]);
  s.pile.wait = true; await Promise.allSettled(old.map(id => s.bring(id, { x: Math.max(-1, Math.min(1, was[id][0])) * half, y: was[id][1], a: was[id][2] }))); if (me !== turn) return; s.pile.wait = false; s.wake();
  for (let i = 0; i < fresh.length; i++) { const t = await s.bring(fresh[i], { x: (((i + old.length) * .618 + .22) % 1 - .5) * (half * 2 - .9), y: calm ? .6 + i * .8 : top + .6 + (i % 3) * .3, a: Math.sin(i * 7 + 1) * .35 }); if (me !== turn) return; if (t && !calm) await new Promise(r => setTimeout(r, 170)); if (me !== turn) return; }
  if (calm) s.settle(); keep();
}
const thud = v => { const now = performance.now(); if (v < 2.4 || now - lastHit < 70) return; lastHit = now; sfx('plush', { v: Math.min(1, v / 7) }); };
function tag(id) {
  const p = PLUSH[id], el = root && root.querySelector('.pltag'); if (!p || !el) return; clearTimeout(away);
  if (told !== id) el.innerHTML = `<h2>${esc(p.name)}</h2><span class="of">${esc(p.what)}</span><p>${esc(p.say)}</p>${p.src ? `<a href="${esc(p.src[1])}" target="_blank" rel="noopener">Source: ${esc(p.src[0])}</a>` : ''}`;
  told = id; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); away = setTimeout(hush, 9000);
}
function hush() { clearTimeout(away); const el = root && root.querySelector('.pltag'); if (el) el.classList.remove('on'); }
// No WebGL here, or the toys did not come: their names, at least.
function plain(ids) { root.querySelector('.plcv').remove(); const l = root.querySelector('.pllist'); l.className = 'pllist flat'; Object.assign(l.style, { width: 'auto', height: 'auto', clipPath: 'none', overflow: 'visible', padding: '16px', display: 'flex', flexWrap: 'wrap', gap: '8px' }); l.onclick = e => { const b = e.target.closest('[data-plush]'); if (b) tag(b.dataset.plush); }; }
export function leavePlushies() { turn++; clearTimeout(away); if (seat) { keep(); seat.close(); seat = null; } root = null; }
export const __seat = () => seat;   // for the checks
