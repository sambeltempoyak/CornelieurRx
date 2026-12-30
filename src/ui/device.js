// What the game is played on, told by the machine itself.
//
// Two separate answers, on purpose (docs/laptop.md):
//   wide()      how the pages are laid out: the landscape pages of a laptop or a tablet lying down, or the column of a phone. It follows the window.
//   quality()   which of her files are fetched: the light ones, the dense ones or the finest (core/kit.js).
// A phone or a tablet never gets the heavy files by itself, only when its player chooses them (ui/quality.js).

// env: what the browser tells, handed in so that a test can play any machine.
const told = () => ({
  ua: navigator.userAgent || '', mobile: navigator.userAgentData ? navigator.userAgentData.mobile : undefined, touches: navigator.maxTouchPoints || 0,
  mouse: !!window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches, memory: navigator.deviceMemory,
  saving: !!(navigator.connection && navigator.connection.saveData), screen: Math.min(screen.width || 0, screen.height || 0),
});

// A laptop or desktop computer. In doubt it is a phone: then nothing heavy is ever fetched by mistake.
export function laptop(env = told()) {
  if (env.mobile === true || /Android|iPhone|iPad|iPod|Mobile|Tablet|Silk|Kindle/i.test(env.ua)) return false;
  if (/Macintosh/.test(env.ua) && env.touches > 1) return false;       // an iPad says it is a Mac; no Mac has a touch screen
  return !!env.mouse && env.screen >= 600;
}
// Room for the landscape pages. A narrow or upright window on a laptop keeps the column.
export const landscape = (w, h) => w >= 940 && h >= 480 && w / h >= 1.2;
// The high-quality files: a laptop with the memory for them, on a connection that is not being spared. (Only some browsers tell their memory.)
export const wantsDense = (env = told()) => laptop(env) && !env.saving && !(env.memory < 4);

// A tablet: a touch screen with room. Lying down it gets the landscape pages too, standing up the column.
export const tablet = (env = told()) => !laptop(env) && env.screen >= 600 && (/iPad/.test(env.ua) || (/Macintosh/.test(env.ua) && env.touches > 1) || (/Android/i.test(env.ua) && env.mobile !== true && !/Mobile/i.test(env.ua)));

let is = null, room = false, own = null, now = null;
export const wide = () => document.documentElement.dataset.layout === 'wide';
export const onLaptop = () => (is ??= laptop());

// Which set of her files this device plays with: 'light', 'hd' or 'max' (ui/quality.js). By itself a laptop takes 'hd' and everything else 'light'; the
// player may choose another one anywhere. It belongs to this device, not to her save. window hears 'crx-quality' when it changes.
const SET = 'crx-set', BEST = 'crx-best', SETS = ['light', 'hd', 'max'];      // crx-best: the switch of v1.3 and v1.4, still understood
export const chosen = (kept, best, dense) => (SETS.includes(kept) ? kept : dense ? (best === '1' ? 'max' : 'hd') : 'light');
export const quality = () => { if (now) return now; own ??= wantsDense(); let a = null, b = null; try { a = localStorage.getItem(SET); b = localStorage.getItem(BEST); } catch (e) { /* no storage here */ } return (now = chosen(a, b, own)); };
export function setQuality(id) {
  if (!SETS.includes(id)) return false; now = id; let kept = true;
  try { localStorage.setItem(SET, id); localStorage.removeItem(BEST); } catch (e) { kept = false; }
  window.dispatchEvent(new Event('crx-quality')); return kept;
}
export const dense = () => quality() !== 'light', best = () => quality() === 'max';
// The richer light of the finest set (ui/ocha-rays.js) is measured on a laptop only, so it stays there.
export const richLight = () => best() && onLaptop();

// A phone that runs out of memory closes the page without a word, and would do so again at every opening. So while the heavy files are in use and the page is
// seen, a mark stands on the device; leaving in the ordinary way takes it off. A mark still there at the next opening: back to the light set.
const MARK = 'crx-heavy'; let watching = false;
const mark = on => { try { if (on) localStorage.setItem(MARK, '1'); else localStorage.removeItem(MARK); } catch (e) { /* no storage here */ } };
export function fellOver() { let was = false; try { was = localStorage.getItem(MARK) === '1'; } catch (e) { /* no storage here */ } if (was) mark(false); return was && !onLaptop() && dense(); }
export function watchHeavy() {
  if (onLaptop()) return; const see = () => mark(dense() && !document.hidden); see(); if (watching) return; watching = true;
  document.addEventListener('visibilitychange', see); window.addEventListener('pagehide', () => mark(false)); window.addEventListener('pageshow', see); window.addEventListener('crx-quality', see);
}

// ?layout=wide or ?layout=phone looks at the other one, for checks; it is not kept, and it does not change which files are fetched.
export function initDevice() {
  const asked = new URLSearchParams(location.search).get('layout'); room = onLaptop() || tablet();
  const set = () => { document.documentElement.dataset.layout = asked === 'phone' ? 'phone' : (asked === 'wide' || room) && landscape(innerWidth, innerHeight) ? 'wide' : 'phone'; };
  set(); window.addEventListener('resize', set, true);      // before the pages measure themselves
}
