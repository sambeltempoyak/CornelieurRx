/* The game at rest: what goes on when nobody looks, and when nobody touches (docs/battery.md).
 *
 * Away. While the game is not on the screen nothing in it may run: no clock, no saving, no preparing, no music. A clock that only matters while it is seen is
 * made with every(), a single errand with later() or whenShown(): they stop when the game is left and go on when it comes back.
 *
 * Untouched. A game left open on a lit screen used to be drawn at full pace for as long as the screen was on. Now it calms down little by little: from twenty
 * seconds after the last touch to a minute after it, the pace falls from thirty pictures a second to twelve, the pace of a hand-drawn film. The first touch
 * brings it back at once. Whoever draws again and again asks for its next picture with nextPicture(f, gap(full, atRest)).
 *
 * This second half waits for wireRest(): another app that draws her with these files (docs/shared-figure.md) keeps the full pace. */
const doc = globalThis.document && globalThis.document.addEventListener ? globalThis.document : null, now = () => performance.now();
const away = () => !!doc && doc.hidden;

/* ---------- away ---------- */
// A clock that goes only while the game is on the screen. Answers how to stop it for good.
export function every(ms, fn) {
  let id = 0;
  const set = () => { if (away()) { clearInterval(id); id = 0; } else if (!id) id = setInterval(fn, ms); };
  set(); if (doc) doc.addEventListener('visibilitychange', set);
  return () => { clearInterval(id); id = 0; if (doc) doc.removeEventListener('visibilitychange', set); };
}
// Now, or as soon as the game is seen again.
const due = [];
export function whenShown(fn) { if (away()) due.push(fn); else fn(); }
if (doc) doc.addEventListener('visibilitychange', () => { if (!away()) for (const fn of due.splice(0)) fn(); });
// In a while, and never in the dark.
export const later = (fn, ms) => setTimeout(() => whenShown(fn), ms);

/* ---------- untouched ---------- */
const FROM = 20000, BY = 60000, LOOK = 5000, LONG = 8000;
let wired = false, touched = 0, still = false;
// 0 = somebody is there, 1 = nobody has touched the game for a minute
export const calm = () => (wired ? Math.min(1, Math.max(0, (now() - touched - FROM) / (BY - FROM))) : 0);
// thousandths of a second since somebody last touched the game
export const untouched = () => (wired ? now() - touched : 0);
// thousandths of a second between two pictures
export const gap = (full, atRest) => full + (atRest - full) * calm();

// The next picture of something that is drawn again and again; wait: how long it may take. Answers a number for noPicture().
const asked = new Map(); let count = 0;
export function nextPicture(f, wait = 0) {
  const n = ++count, q = {}, ask = () => { q.nap = 0; q.raf = requestAnimationFrame(t => { asked.delete(n); f(t); }); };
  asked.set(n, q); q.ask = ask;
  if (wait > 40) q.nap = setTimeout(ask, wait - 17); else ask();      // the screen itself is woken only for a picture that will be drawn
  return n;
}
export function noPicture(n) { const q = asked.get(n); if (!q) return; asked.delete(n); if (q.nap) clearTimeout(q.nap); else cancelAnimationFrame(q.raf); }

// Told when the game has come to rest (true) and when somebody is there again (false).
const told = new Set(); export function onRest(fn) { told.add(fn); return () => told.delete(fn); }
const tell = is => { for (const fn of told) try { fn(is); } catch (e) { console.warn('rest:', e); } };

// What pulses or bobs for ever in the style sheets keeps the screen busy sixty times a second. At rest each finishes the round it is in and waits there.
const held = new Set();
function hold(a) {
  const t = a.playState === 'running' && a.effect && a.effect.getComputedTiming(); if (!t || t.iterations !== Infinity) return;
  const round = t.duration * (/alternate/.test(t.direction) ? 2 : 1), into = a.currentTime - t.delay; held.add(a);
  setTimeout(() => { if (held.has(a) && a.playState === 'running') a.pause(); }, round > 0 && round <= LONG && into >= 0 ? round - into % round : 0);
}
function look() {
  if (calm() < 1) return;
  if (!still) { still = true; tell(true); }
  for (const a of doc.getAnimations ? doc.getAnimations() : []) if (!held.has(a)) hold(a);
}
// Somebody is there, or something happens that is worth looking at.
export function stir() {
  touched = now(); if (!wired) return;
  for (const q of asked.values()) if (q.nap) { clearTimeout(q.nap); q.ask(); }
  if (!still) return; still = false;
  for (const a of held) if (a.playState === 'paused') a.play();
  held.clear(); tell(false);
}
export function wireRest() {
  if (wired || !doc) return; wired = true; stir();
  for (const e of ['pointerdown', 'pointermove', 'pointerup', 'wheel', 'keydown']) window.addEventListener(e, stir, { passive: true, capture: true });
  window.addEventListener('crx-flow', stir); doc.addEventListener('visibilitychange', () => { if (!away()) stir(); });
  every(LOOK, look);
}
