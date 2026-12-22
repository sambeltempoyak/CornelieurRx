// Ocha on screen. Every screen asks here; this file decides how she is shown.
//  - Where her model kit can be reached (a private folder, never this
//    repository), she is the real figure: light head, outfit, hair, clips.
//  - Otherwise she is the placeholder doll, so the game always works.
// Scenes: home, wardrobe, cards, jog. Moods: smile, wink, think, proud, soft, cheer.
import { S } from '../core/store.js';
import { avatar } from './avatar.js';
import { CFG } from '../core/config.js';
import { onAccount } from '../core/account.js';
import { kitAllowed, openPrivateKit } from '../core/kit.js';

let three = null, trying = null, host = null, hostOpts = null;
const DOLL_MOOD = { smile: 'happy', wink: 'happy', proud: 'happy', cheer: 'happy', think: 'think', soft: 'idle' };

export const kitUrl = () => (globalThis.CRX_KIT || CFG.kit || '').replace(/\/?$/, m => (m ? m : '/')).replace(/^\/$/, '');

function doll(el, opts) {
  const h = opts.scene === 'jog' ? 0 : Math.max(120, el.clientHeight || 260);
  if (h) el.innerHTML = `<div class="doll">${avatar(opts.outfit || S.wear, h, DOLL_MOOD[opts.mood] || 'idle')}</div>`;
}

// Load the 3D side once. Her files come from a kit folder where one is set (a
// private build), else from the server for an approved signed-in account.
// Resolves to the module or null; null means the doll.
function load() {
  if (three) return Promise.resolve(three);
  const open = kitUrl() ? import('./ocha3d.js').then(m => m.openKit(kitUrl()))
    : kitAllowed() ? openPrivateKit().then(kit => (kit ? import('./ocha3d.js').then(m => m.openKit('', kit)) : null))
    : null;
  if (!open) return Promise.resolve(null);
  return trying ||= open.then(k => { three = k; return k; }).catch(e => { console.warn('Her model is not available here:', e.message); return null; })
    .finally(() => { if (!three) trying = null; });
}
// The account changed. Approved now: bring her in. No longer: back to the doll at once.
onAccount(what => {
  if (what !== 'user' || kitUrl()) return;
  if (kitAllowed()) { if (!three && host) { const el = host; load().then(k => { if (k && host === el) { el.innerHTML = ''; k.mount(el, { ...hostOpts, outfit: S.wear, hair: S.hair }); } }); } }
  else if (three) { try { three.unmount(); } catch (e) { /* gone */ } three = null; trying = null; if (host) doll(host, hostOpts || {}); }
});

// Put her in `el`. Returns at once; the figure replaces the doll when ready.
export function showOcha(el, opts = {}) {
  host = el; hostOpts = opts;
  if (three) { three.mount(el, { ...opts, outfit: S.wear, hair: S.hair }); return; }
  doll(el, opts);
  load().then(k => { if (k && host === el) { el.innerHTML = ''; k.mount(el, { ...hostOpts, outfit: S.wear, hair: S.hair }); } });
}
// What she wears changed.
export function dressOcha() { if (three && host) three.dress(S.wear, S.hair); else if (host) doll(host, hostOpts || {}); }
// Try something on without owning it (the boutique). Resolves when she wears it.
export function ochaTry(outfit = S.wear, hair = S.hair) {
  if (three && host) return three.dress(outfit, hair);
  if (host) doll(host, { ...(hostOpts || {}), outfit });
  return Promise.resolve();
}
// Can this piece be shown here? The doll can wear anything; the kit only what it carries.
export const ochaHas = id => !three || three.has(id);
// A passing expression or gesture.
export function ochaSay(mood) { if (three) three.mood(mood); else if (host && hostOpts && hostOpts.scene !== 'jog') doll(host, { ...hostOpts, mood }); }
// A named clip (E code), for screens that direct her themselves.
export function ochaPlay(clip, opts) { if (three) three.play(clip, opts); }
// she is saying a line: true holds her talking pose until false (the bubble closed); ochaSay already holds it a few seconds
export function ochaTalk(on = true) { if (three) three.talk(on); }
<<<<<<< HEAD
=======
// Turn her by quarter turns, slowly (0 = face front again). Only her real figure can turn.
export function ochaTurn(quarters = 1) { if (three) three.turn(quarters); }
>>>>>>> 854947179c1a4e32c28e673dc28efba780e412ac
export const ochaIs3d = () => !!three;
export function hideOcha(el) { if (host === el) { if (three) three.unmount(); host = null; } }
