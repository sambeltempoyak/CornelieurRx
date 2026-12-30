// Ocha on screen. Every screen asks here; this file decides how she is shown.
// She is always her real figure: light head, outfit, hair, clips. Her files are
// never in this repository. They come from a kit folder (a private build) or
// from the server, for a signed-in account the owner approved; the door
// (screens/door.js) brings what she needs at once onto the phone before the game
// opens, and the rest of her wardrobe follows quietly while it is played.
// Scenes: home, wardrobe, cards, jog. Moods: smile, wink, think, proud, soft, cheer.
import { S } from '../core/store.js';
import { CFG } from '../core/config.js';
import { kitAllowed, openPrivateKit, openDenseKit, openFinestKit } from '../core/kit.js';
import { dense, best, setQuality, fellOver, watchHeavy } from './device.js';
import { OUTFITS } from '../content/outfits.js';
import { toast } from './dom.js';

let three = null, trying = null, host = null, hostOpts = null, world = null, files = null;

export const kitUrl = () => (globalThis.CRX_KIT || CFG.kit || '').replace(/\/?$/, m => (m ? m : '/')).replace(/^\/$/, '');

// the colours of her clothes and her jewels, before she is shown
const dressed = (dyes = S.dyes, jewels = S.adorn) => { three.dye(dyes); if (three.adorn) three.adorn(jewels, S.perch); };
const put = el => { el.innerHTML = ''; dressed(); three.mount(el, { ...hostOpts, outfit: S.wear, hair: S.hair }); };

// The rest of her wardrobe, one parcel at a time. A lost connection only means it is tried again later;
// a piece asked for before it has arrived is fetched on its own.
// What she owns comes before what is still in the shops, and nothing travels while a shift or a jog is on:
// those want every picture the phone can draw.
const busy = () => !!document.querySelector('#scr-counter.on, #scr-jog.on');
const quiet = async () => { while (busy()) await new Promise(ok => setTimeout(ok, 4000)); };
async function follow(kit, rest, tries = 0) {
  const hers = n => S.owned.some(id => n.startsWith(id)) || S.hairs.some(id => n.startsWith(id));
  try { await kit.load(n => rest(n) && hers(n), () => {}, 1, quiet); await kit.load(rest, () => {}, 1, quiet); }
  catch (e) { if (tries < 6 && e.code !== 'NOT_APPROVED' && e.code !== 'SIGNED_OUT') { await new Promise(ok => setTimeout(ok, 30000 * (tries + 1))); return follow(kit, rest, tries + 1); } }
}
// Where a heavier set is chosen (ui/device.js) her clothes come once more, dense and in 4K, or finer still (ui/dense.js). On the light set nothing is asked for.
const wornFrom = new Map(); let round = 0, lightIn = null;
export const finerState = { here: 0, of: 0, best: false, none: false };      // for the sheet of ui/quality.js; window hears 'crx-finer'
async function finer(light, tries = 0) {
  const mine = ++round, go = () => mine === round, say = o => { if (go()) { Object.assign(finerState, o); window.dispatchEvent(new Event('crx-finer')); } };
  if (!dense()) { for (const id of wornFrom.keys()) if (three.plainer) three.plainer(id); wornFrom.clear(); say({ here: 0, of: 0, best: false, none: false }); return; }
  watchHeavy();
  try {
    const top = best(), test = (base, which) => (base ? folderKit(base, which) : null), usable = k => k && (!k.has || k.has('hd.json'));
    const max = top ? test(globalThis.CRX_KIT_MAX, 'max') || (globalThis.CRX_KIT_HD ? null : await openFinestKit()) : null;
    const hd = test(globalThis.CRX_KIT_HD, 'hd') || (dense() ? await openDenseKit() : null), kits = [max, hd].filter(usable);
    say({ here: 0, of: 0, best: top, none: top && !usable(max) });
    if (go() && kits.length && three.better) await (await import('./dense.js')).dress4k(three, kits, { want: () => [S.wear, S.hair, ...S.hairs, ...S.owned, ...OUTFITS.map(o => o.id)], light, calm: quiet, now: wornFrom, go, tell: (here, of) => say({ here, of }) });
  } catch (e) { console.warn('the dense clothes wait:', e.message); if (go() && tries < 4 && e.code !== 'NOT_APPROVED' && e.code !== 'SIGNED_OUT') setTimeout(() => go() && finer(null, tries + 1), 60000 * (tries + 1)); }
}
if (typeof window !== 'undefined') window.addEventListener('crx-quality', () => { if (three) finer(lightIn); });
// How she runs here just now (pace() in ui/ocha3d.js); null when she is not drawn.
export const ochaPace = () => (three && three.pace && host && host.isConnected ? three.pace() : null);
// a folder of dense files, for trying them before they are in the private kit
const folderKit = (base, which) => ({ which, has: () => true, kept: async () => true, url: async n => base + n, load: async () => {} });

// Bring her in, once. With a kit folder her files are read from it as they are
// needed; from the server she comes first, in what she wears (onProgress(done, total) in
// bytes), and her other outfits and haircuts after her.
// Resolves to true when she can be shown.
export function bringOcha(onProgress = () => {}) {
  if (three) return Promise.resolve(true);
  return trying ||= (async () => {
    let kit = null, light = null;
    if (!kitUrl()) {
      if (!kitAllowed()) throw new Error('This account does not receive her files.');
      kit = await openPrivateKit();
      if (!kit) throw new Error('Her files could not be reached. Check the connection and try again.');
      files = kit;
      const { wear, hair } = S, still = n => /^C\d{3}\.glb$/.test(n) && kit.has(n.replace('.glb', '_cloth.glb')),      // the same outfit without moving cloth: only an older game reads it
        now = n => !still(n) && !/late/.test(n) && (!/^[BC]\d{3}/.test(n) || n.startsWith(wear) || n.startsWith(hair));      // '…-late': moves she can do without at first
      await kit.load(now, onProgress);
      light = new Promise(ok => setTimeout(ok, 6000)).then(() => follow(kit, n => !now(n) && !still(n)));
    }
    const m = await import('./ocha3d.js');
    three = await m.openKit(kitUrl(), kit, { outfit: S.wear, hair: S.hair }); if (world) three.world(world);
    if (host) put(host);
    if (soonWorld) ochaWarm(...soonWorld);
    lightIn = light; if (fellOver()) { setQuality('light'); setTimeout(() => toast('The game closed by itself last time, so she is back in her light files. You can choose again under Picture quality.'), 4000); } else finer(light);
    return true;
  })().finally(() => { trying = null; });
}

// One of her files that is not part of her figure, as a blob; null where the kit has none of that name.
export async function herFile(name) {
  if (kitUrl()) { const r = await fetch(kitUrl() + name); return r.ok ? r.blob() : null; }
  return files && files.has(name) ? (await fetch(await files.url(name))).blob() : null;
}

// Put her in `el`. If she is still arriving, she appears there when she is ready.
export function showOcha(el, opts = {}) {
  host = el; hostOpts = opts;
  if (three) { dressed(); inWear = S.wear + S.hair; three.mount(el, { ...opts, outfit: S.wear, hair: S.hair }); return; }
  el.innerHTML = '';
  if (kitUrl()) bringOcha().catch(e => console.warn('Her model is not available here:', e.message));
}
// What she wears changed.
let inWear = '';      // only her jewels or a colour changed: she goes on with what she is doing
export function dressOcha() { if (three && host) { dressed(); if (inWear !== S.wear + S.hair) three.dress(S.wear, S.hair); inWear = S.wear + S.hair; } }
// Try something on without owning it (the boutique). Resolves when she wears it.
// dyes: the colours to show it in, where they are not her own (the tailor's wheel).
// jewels: { place: id }, where they are not her own (at the jeweller's).
export function ochaTry(outfit = S.wear, hair = S.hair, dyes = S.dyes, jewels = S.adorn) { if (!three || !host) return Promise.resolve(); dressed(dyes, jewels); inWear = outfit + hair; return Promise.resolve(three.dress(outfit, hair)).catch(e => { console.warn('not here yet:', e.message); toast('That one is still on its way. Try it again in a moment.'); }); }
// Show the main cloth in other colours, { outfit id: '#rrggbb' }, without anything being saved.
export function ochaDye(dyes = S.dyes) { return three ? three.dye(dyes) : Promise.resolve(); }
// Glasses and jewellery alone, over what she wears. perch: how low each pair of glasses sits, while she is still moving them.
export function ochaAdorn(jewels = S.adorn, perch = S.perch) { if (three && three.adorn) three.adorn(jewels, perch); }
// Does a jewel show at this place ('eyes', 'ears', 'neck', 'wrist', 'finger') in these clothes? '' yes, a word of COVERED (content/jewels.js) when something hides it, null when her kit does not know the place.
export const ochaUnder = (slot, outfit = S.wear) => (three && three.under ? three.under(slot, outfit) : null);
// The view comes close to that place and stays with it, and for her hand she holds it out; nothing: back to where the page has her. long: a chain down to her waist.
export function ochaNear(slot = null, long = false) { if (three && three.regard) three.regard(slot, long); }
// What the tailor can dye on this outfit: { name, col } or null.
export const ochaCloth = id => (three ? three.cloth(id) : null);
// Can this piece be shown here? Only what the kit carries.
export const ochaHas = id => !three || three.has(id);
// A passing expression or gesture.
export function ochaSay(mood) { if (three) three.mood(mood); }
// A named clip (E code), for screens that direct her themselves.
export function ochaPlay(clip, opts) { if (three) three.play(clip, opts); }
// The jog's moments: 'warm' before it, 'go' her first steps, 'tired' for a while, 'cheer' for a new best, 'stop' until she stands.
// Answers its length in milliseconds (0 where the kit has none).
export function ochaRun(what) { try { return (three && three.run && three.run(what)) || 0; } catch (e) { return 0; } }
// she is saying a line: true holds her talking pose until false (the bubble closed); ochaSay already holds it a few seconds
// She shows what she has on: a move that suits it (dress skirt coat set shorts wide hair), 'any', or 'buy' for something just paid for.
export function ochaShow(kind) { if (three) three.show(kind); }
export function ochaTalk(on = true) { if (three) three.talk(on); }
// Turn her by quarter turns, slowly (0 = face front again).
export function ochaTurn(quarters = 1) { if (three) three.turn(quarters); }
// Turned by a finger, in radians, and the swing that is left when it lets go (ui/turntable.js).
export function ochaSpin(by) { if (three && three.spin) three.spin(by); }
export function ochaCoast(by) { if (three && three.coast) three.coast(by); }
// She is about to leave for another page ('jog', 'counter', 'wardrobe', 'shops', 'home'): her own move, if she has
// one for it. Answers { code, ms }: the clip and its length, so the page can follow her hand (ui/flow.js); null = none.
// For 'plushies' and 'study' also { marks, x }, and it takes { toy, follow }: see go() in ui/ocha3d.js.
export function ochaGo(dest, opts) { try { return (three && three.go && three.go(dest, opts)) || null; } catch (e) { console.warn(e); return null; } }
// Where her palms are, [left, right], in CSS pixels of her canvas's box.
export function ochaHand() { try { return (three && three.hands && three.hands()) || null; } catch (e) { return null; } }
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
let soonWorld = null;      // a place she may go to and the size of its page: made ready while she is somewhere else
export function ochaWarm(w, page) { soonWorld = [w, page]; if (three && three.warm) three.warm(w, page).catch(e => console.warn('not made ready:', e.message)); }
export function ochaWorld(w) { world = w; if (three && three.world) three.world(w); }
// Something to celebrate: she dances for a few seconds. Answers its length in milliseconds (0 = none).
export function ochaDance() { try { return (three && three.dance && three.dance()) || 0; } catch (e) { return 0; } }
// A small answer to what happens at the counter: 'yes', 'clap', 'drop', 'point'. Never over a dance or a move under way.
export function ochaReact(what) { try { return (three && three.react && three.react(what)) || 0; } catch (e) { return 0; } }
// The page of her awards (screens/award.js). Can she be given this kind of thing: 'yes', 'soon' (its move is on its way), 'no'.
export const ochaCanGive = kind => { try { return three ? (three.canGive ? three.canGive(kind) : 'no') : trying ? 'soon' : 'no'; } catch (e) { return 'no'; } };
// She is given it, or (opts.after) stands there with it. Answers its length in milliseconds, null where she has no such move. opts.tell(mark): see give() in ocha3d.js
export function ochaGive(honour, name, opts) { try { return three && three.give ? three.give(honour, name, opts) : null; } catch (e) { console.warn(e); return null; } }
// The view comes nearer, to her face and what she holds.
export function ochaCloser(v = true) { if (three && three.closer) three.closer(v); }
// The page goes on after it (the puzzle room): she lets go of it, and it goes to her shelf.
export function ochaLetGo() { if (three && three.letGo) three.letGo(); }
// Another page lies over the game and borrows her: the door for a hello, the page of her awards. The answer puts her back where the game had her.
export function greetOcha(el, scene = 'home') {
  if (!three) return () => {};
  dressed(); three.mount(el, { scene, outfit: S.wear, hair: S.hair });
  return () => { if (host) put(host); else three.unmount(); };
}
export const ochaIs3d = () => !!three;
// The page that is up has no place for her: her drawing stops until a page asks for her again.
export function ochaAway() { if (three) three.unmount(); host = null; }
export function hideOcha(el) { if (host === el) { if (three) three.unmount(); host = null; } }
