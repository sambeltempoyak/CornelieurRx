// The times of the puzzle boards on one sheet: for each game and level how many boards, how long they took, and the ten best.
// Opened from the puzzle page (the small watch, and the time of a finished board) and from her journal.
import { S, boardsCleared } from '../core/store.js';
import { TOP, clock, stretch, allTimes } from '../sim/times.js';
import { LEVELS } from '../sim/tatami.js';
import { $, sheet } from './dom.js';
import { sfx } from './sound.js';

const NAMES = { tatami: 'Tatami', sudoku: 'Sudoku', fillomino: 'Fillomino' };
const whole = n => Math.round(n).toLocaleString('en-GB');
const day = on => (on ? new Date(on).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: '2-digit' }) : '');
const NTH = ['', 'The best', 'Second best', 'Third best', 'Fourth best', 'Fifth best', 'Sixth best', 'Seventh best', 'Eighth best', 'Ninth best', 'Tenth best'];
export const hintWords = n => (n ? `${n} hint${n === 1 ? '' : 's'}` : '');
// Beside the time of a board that was just finished.
export function placeWords(game, level, place, hints) {
  const l = LEVELS[level].name;
  if (hints) return `With ${hintWords(hints)}${place ? `, number ${place} on the ${l} list` : ''}`;
  return place ? `${NTH[place]} on ${l}${place === 1 ? ' so far' : ''}` : `The best on ${l} is ${clock(S.times[`${game}:${level}`].best[0].ms)}`;
}
const tabs = (what, all, now) => `<div class="tm-tabs" role="group" aria-label="${what === 'game' ? 'Which game' : 'How hard'}">${Object.entries(all).map(([id, name]) => `<button data-${what}="${id}" class="${id === now ? 'on' : ''}" aria-pressed="${id === now}">${name}</button>`).join('')}</div>`;

function page(game, level) {
  const r = S.times[`${game}:${level}`] || { n: 0, ms: 0, best: [] }, cleared = boardsCleared(game, level), l = LEVELS[level].name, before = cleared - r.n, all = allTimes(S.times, game);
  const line = b => (b ? `<li><b class="num">${clock(b.ms)}</b><i></i><span>${b.hints ? `<em>${hintWords(b.hints)}</em>` : ''}${b.no ? `board ${b.no}` : ''}${b.on ? `, ${day(b.on)}` : ''}</span></li>` : `<li class="free" aria-hidden="true"><b>·</b><i></i></li>`);
  return `${tabs('game', NAMES, game)}${tabs('level', Object.fromEntries(Object.entries(LEVELS).map(([id, x]) => [id, x.name])), level)}
    <dl class="tm-sum"><div><dd class="num">${whole(cleared)}</dd><dt>${cleared === 1 ? 'board' : 'boards'} cleared</dt></div><div><dd class="num">${r.best.length ? clock(r.best[0].ms) : '–'}</dd><dt>the best time</dt></div><div><dd class="num">${r.n ? clock(r.ms / r.n) : '–'}</dd><dt>on average</dt></div></dl>
    <h3 class="tm-h">The ten best on ${l}</h3>
    ${r.best.length ? `<ol class="tm-list">${Array.from({ length: TOP }, (_, i) => line(r.best[i])).join('')}</ol>` : `<p class="tm-none">No times on ${l} yet. The first board you finish opens the list.</p>`}
    <p class="gtip">The watch starts by itself when a board opens and rests while you are away from it. Boards without a hint stand first.${before > 0 ? ` ${before === 1 ? 'One board was' : `${whole(before)} boards were`} cleared here before the watch came, so ${before === 1 ? 'it has' : 'they have'} no time.` : ''}${all.n > 1 ? ` All ${NAMES[game].toLowerCase()} together: ${whole(all.n)} timed boards in ${stretch(all.ms)}.` : ''}</p>`;
}
export function openTimes(game = 'tatami', level = 'easy') {
  sfx('tap');
  const el = sheet('<h2>Time well spent</h2><div class="tm" id="tmBody"></div>'), body = $('tmBody');
  const put = () => { body.innerHTML = page(game, level); };
  put();
  body.onclick = e => { const b = e.target.closest('button'); if (!b) return; const was = b.dataset.game ? 'game' : 'level'; if (b.dataset.game) game = b.dataset.game; if (b.dataset.level) level = b.dataset.level; sfx('page'); put(); body.querySelector(`[data-${was}].on`).focus({ preventScroll: true }); };
  return el;
}
