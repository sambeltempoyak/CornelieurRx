// Ocha on screen. Every screen asks here; this file decides how she is shown.
// She is always her real figure: light head, outfit, hair, clips. Her files are
// never in this repository. They come from a kit folder (a private build) or
// from the server, for a signed-in account the owner approved; the door
// (screens/door.js) brings them all onto the phone before the game opens.
// Scenes: home, wardrobe, cards, jog. Moods: smile, wink, think, proud, soft, cheer.
import { S } from '../core/store.js';
import { CFG } from '../core/config.js';
import { kitAllowed, openPrivateKit } from '../core/kit.js';

let three = null, trying = null, host = null, hostOpts = null, world = null;

export const kitUrl = () => (globalThis.CRX_KIT || CFG.kit || '').replace(/\/?$/, m => (m ? m : '/')).replace(/^\/$/, '');

const put = el => { el.innerHTML = ''; three.dye(S.dyes); three.mount(el, { ...hostOpts, outfit: S.wear, hair: S.hair }); };

// Bring her in, once. With a kit folder her files are read from it as they are
// needed; from the server they are all fetched first (onProgress(done, total) in bytes).
// Resolves to true when she can be shown.
export function bringOcha(onProgress = () => {}) {
  if (three) return Promise.resolve(true);
  return trying ||= (async () => {
    let kit = null;
    if (!kitUrl()) {
      if (!kitAllowed()) throw new Error('This account does not receive her files.');
      kit = await openPrivateKit();
      if (!kit) throw new Error('Her files could not be reached. Check the connection and try again.');
      await kit.all(onProgress);
    }
    const m = await import('./ocha3d.js');
    three = await m.openKit(kitUrl(), kit); if (world) three.world(world);
    if (host) put(host);
    return true;
  })().finally(() => { trying = null; });
}

// Put her in `el`. If she is still arriving, she appears there when she is ready.
export function showOcha(el, opts = {}) {
  host = el; hostOpts = opts;
  if (three) { three.dye(S.dyes); three.mount(el, { ...opts, outfit: S.wear, hair: S.hair }); return; }
  el.innerHTML = '';
  if (kitUrl()) bringOcha().catch(e => console.warn('Her model is not available here:', e.message));
}
// What she wears changed.
export function dressOcha() { if (three && host) { three.dye(S.dyes); three.dress(S.wear, S.hair); } }
// Try something on without owning it (the boutique). Resolves when she wears it.
// dyes: the colours to show it in, where they are not her own (the tailor's wheel).
export function ochaTry(outfit = S.wear, hair = S.hair, dyes = S.dyes) { if (!three || !host) return Promise.resolve(); three.dye(dyes); return three.dress(outfit, hair); }
// Show the main cloth in other colours, { outfit id: '#rrggbb' }, without anything being saved.
export function ochaDye(dyes = S.dyes) { return three ? three.dye(dyes) : Promise.resolve(); }
// What the tailor can dye on this outfit: { name, col } or null.
export const ochaCloth = id => (three ? three.cloth(id) : null);
// Can this piece be shown here? Only what the kit carries.
export const ochaHas = id => !three || three.has(id);
// A passing expression or gesture.
export function ochaSay(mood) { if (three) three.mood(mood); }
// A named clip (E code), for screens that direct her themselves.
export function ochaPlay(clip, opts) { if (three) three.play(clip, opts); }
// she is saying a line: true holds her talking pose until false (the bubble closed); ochaSay already holds it a few seconds
// She shows what she has on: a move that suits it (dress skirt coat set shorts wide hair), 'any', or 'buy' for something just paid for.
export function ochaShow(kind) { if (three) three.show(kind); }
export function ochaTalk(on = true) { if (three) three.talk(on); }
// Turn her by quarter turns, slowly (0 = face front again).
export function ochaTurn(quarters = 1) { if (three) three.turn(quarters); }
// She is about to leave for another page ('jog', 'counter', 'wardrobe', 'shops', 'home'): her own move, if she has
// one for it. Answers { code, ms }: the clip and its length, so the page can follow her hand (ui/flow.js); null = none.
export function ochaGo(dest) { try { const ms = (three && three.go && three.go(dest)) || 0; return ms ? { ms, code: String(three.pose()[2]).split(' ')[0] } : null; } catch (e) { return null; } }
// Between pages: onto a layer above them, looking exactly as she did (stay: the same page, another box for her)...
export const ochaLift = (layer, stay) => !!(three && host && three.lift(layer, stay));
// ...and into the box she has now, gliding there in ms. Resolves when she stands in it.
export const ochaLand = (ms, enter) => (three ? three.land(ms, enter) : Promise.resolve());
export const ochaDrop = () => { if (three) three.drop(); };
// She ran into something on her jog ('cat', 'pigeon', 'bench', 'cone', 'board', 'bike'): her own answer to it, if she
// has one. Answers its length in milliseconds (0 = none).
export function ochaFail(kind) { try { return (three && three.fail && three.fail(kind)) || 0; } catch (e) { return 0; } }
// She was tapped: a small pleased start, where she has one. Answers its length in milliseconds (0 = face only).
export function ochaTap() { try { return (three && three.tap && three.tap()) || 0; } catch (e) { return 0; } }
// Oxford Street gives her a world of its own to stand in (ui/street3d.js), where her drawing offers it.
export function ochaWorld(w) { world = w; if (three && three.world) three.world(w); }
// Something to celebrate: she dances for a few seconds. Answers its length in milliseconds (0 = none).
export function ochaDance() { try { return (three && three.dance && three.dance()) || 0; } catch (e) { return 0; } }
// The door borrows her for a hello. The answer puts her back where the game had her.
export function greetOcha(el) {
  if (!three) return () => {};
  three.mount(el, { scene: 'home', outfit: S.wear, hair: S.hair });
  return () => { if (host) put(host); else three.unmount(); };
}
export const ochaIs3d = () => !!three;
export function hideOcha(el) { if (host === el) { if (three) three.unmount(); host = null; } }
