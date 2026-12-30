// What the game is played on, told by the machine itself: nobody is asked.
//
// Two separate answers, on purpose (docs/laptop.md):
//   wide()    how the pages are laid out: the landscape pages of a laptop, or the column of a phone. It follows the window.
//   dense()   which of her files are fetched: the high-quality ones (core/kit-hd.js), or only the light ones. It never changes while the game is open.
// A phone or a tablet never gets the high-quality files, whatever it is turned to and whatever is plugged into it. If they are to be
// offered there one day, dense() is the one place to change; the pages have nothing to do with it.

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

let is = null, dens = null;
export const wide = () => document.documentElement.dataset.layout === 'wide';
export const dense = () => (dens ??= wantsDense());

// "Better quality" (ui/quality.js): the finest clothes and the richer light, only on a laptop and only once it is chosen there. It belongs to this
// machine, not to her save. window hears 'crx-quality' when it changes.
const BEST = 'crx-best';
export const best = () => { try { return dense() && localStorage.getItem(BEST) === '1'; } catch (e) { return false; } };
export function setBest(on) { try { localStorage.setItem(BEST, on ? '1' : '0'); } catch (e) { return false; } window.dispatchEvent(new Event('crx-quality')); return true; }

// ?layout=wide or ?layout=phone looks at the other one, for checks; it is not kept, and it does not change which files are fetched.
export function initDevice() {
  const asked = new URLSearchParams(location.search).get('layout'); is = laptop();
  const set = () => { document.documentElement.dataset.layout = asked === 'phone' ? 'phone' : (asked === 'wide' || is) && landscape(innerWidth, innerHeight) ? 'wide' : 'phone'; };
  set(); window.addEventListener('resize', set, true);      // before the pages measure themselves
}
