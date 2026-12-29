/* Work that can wait, done in the pauses (docs/speed.md).
 *
 * A phone draws a picture sixty times a second. Whatever keeps it longer than that is seen as a stop, and a stop at the moment a page changes is what makes a game feel
 * heavy. So what will be needed soon (her moves, Oxford Street) is worked out beforehand, a few thousandths of a second at a time, and never while a page is in motion or
 * a finger is on the screen. The work is a generator: every `yield` is a place where it may be laid down. */
import { whenShown } from './rest.js';

// The same work in one go.
export const whole = work => { for (;;) { const q = work.next(); if (q.done) return q.value; } };

const page = globalThis.window; let touched = -1e4;
const mark = e => { if (e.type !== 'pointermove' || e.buttons) touched = performance.now(); };
if (page) for (const e of ['pointerdown', 'pointermove', 'pointerup', 'wheel', 'scroll']) page.addEventListener(e, mark, { passive: true, capture: true });

// Nothing is going on: no page in motion, no finger on the screen a moment ago.
export const atEase = () => !document.hidden && !document.body.dataset.flow && performance.now() - touched > 450;

// The next pause. A phone that has its hands full never reports one (and Safari cannot), so after a twentieth of a second the work goes on all the same, in a small bite.
const idle = page && page.requestIdleCallback ? f => page.requestIdleCallback(f, { timeout: 50 }) : f => setTimeout(() => f({ timeRemaining: () => 4 }), 50);
export const pause = f => idle(d => (atEase() ? f(d) : document.hidden ? whenShown(() => pause(f)) : setTimeout(() => pause(f), 300)));      // in the background it is not even asked
export const paused = () => new Promise(ok => pause(ok));

// Work through a generator like that. wait(): true for as long as it must rest for a reason of its own; null gives it up. fail: it went wrong.
export function quietly(work, { done = () => {}, wait = () => false, fail = () => {} } = {}) {
  const go = d => {
    const w = wait(); if (w === null) return; if (w) return void setTimeout(() => pause(go), 600);
    const until = performance.now() + Math.max(3, Math.min(6, d.timeRemaining() - 1)); let q;
    try { do q = work.next(); while (!q.done && performance.now() < until); } catch (e) { console.warn('not prepared:', e.message); return fail(e); }
    if (q.done) done(q.value); else pause(go);
  };
  pause(go);
}
