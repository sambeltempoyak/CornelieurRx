// The one watch behind everything that is timed: a puzzle board, a shift, a jog, and all the time she plays (docs/minigames.md, "The times").
// It is looked at once a second. The time since the last look counts only when seen() says that what it times was in front of her, the game was on the
// screen, and somebody had touched it within the last minutes: a phone forgotten on the table plays nothing.
import { every, untouched } from './rest.js';

export const LOOK = 1000, LEFT = 180000;      // LEFT: how long after the last touch it goes on, for somebody who only looks and thinks
export function watch(seen, add) {
  let beat = performance.now(), gone = document.hidden;
  const look = () => {
    const now = performance.now(), d = Math.min(now - beat, LOOK * 2); beat = now;
    if (d > 0 && !gone && untouched() < LEFT && seen()) add(Math.round(d));
  };
  const back = () => { look(); gone = document.hidden; };      // the moment before she leaves counts, the time away does not
  const end = every(LOOK, look); document.addEventListener('visibilitychange', back);
  // look: count up to this moment (before a time is read). start: from now on (something else is timed). stop: for good.
  return { look, start() { beat = performance.now(); }, stop() { look(); end(); document.removeEventListener('visibilitychange', back); } };
}
