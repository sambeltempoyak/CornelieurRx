// Everything that is timed on one sheet: for each puzzle game and level, for her shifts and for her jogs how many there were, how long they took, and
// the ten best. Opened from the puzzle page (the small watch, and the time of a finished board) and from her journal.
import { S, boardsCleared } from '../core/store.js';
import { RUN, SHIFT, TOP, allTimes, clock, each, stretch } from '../sim/times.js';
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
// The same for a shift that has closed ({ ms, pills }) and for a jog: short, for they stand on the cards that tell how it went. What was played before the
// watch came has no time, so a jog is called her longest only when it was (best).
const onList = place => `${NTH[place].split(' ')[0].toLowerCase()} on her list`.replace(/^the /, 'first ');
export const shiftWords = (run, place) => `${each(run)} a pill${!place ? '' : S.times[SHIFT].n === 1 ? ', the first one timed' : place === 1 ? ', the quickest so far' : `, ${onList(place)}`}`;
export const jogWords = (place, best) => (best ? 'her longest so far' : !place ? 'on the run' : S.times[RUN].n === 1 ? 'the first one timed' : onList(place));

const tabs = (what, all, now) => `<div class="tm-tabs" role="group" aria-label="${what === 'game' ? 'What was timed' : 'How hard'}">${Object.entries(all).map(([id, name]) => `<button data-${what}="${id}" class="${id === now ? 'on' : ''}" aria-pressed="${id === now}">${name}</button>`).join('')}</div>`;
const three = list => `<dl class="tm-sum">${list.map(([n, what]) => `<div><dd class="num">${n}</dd><dt>${what}</dt></div>`).join('')}</dl>`;
const ten = (r, line, none) => (r.best.length ? `<ol class="tm-list">${Array.from({ length: TOP }, (_, i) => (r.best[i] ? line(r.best[i]) : '<li class="free" aria-hidden="true"><b>·</b><i></i></li>')).join('')}</ol>` : `<p class="tm-none">${none}</p>`);
const entry = (big, small, on) => `<li><b class="num">${big}</b><i></i><span>${small}${on ? `${small ? ', ' : ''}${day(on)}` : ''}</span></li>`;
const past = (n, one, many, been) => (n > 0 ? ` ${n === 1 ? `One ${one} was` : `${whole(n)} ${many} were`} ${been} before the watch came, so ${n === 1 ? 'it has' : 'they have'} no time.` : '');
const NONE = { n: 0, ms: 0, best: [] };

function boards(game, level) {
  const r = S.times[`${game}:${level}`] || NONE, cleared = boardsCleared(game, level), l = LEVELS[level].name, all = allTimes(S.times, game);
  return `${tabs('level', Object.fromEntries(Object.entries(LEVELS).map(([id, x]) => [id, x.name])), level)}
    ${three([[whole(cleared), `${cleared === 1 ? 'board' : 'boards'} cleared`], [r.best.length ? clock(r.best[0].ms) : '–', 'the best time'], [r.n ? clock(r.ms / r.n) : '–', 'on average']])}
    <h3 class="tm-h">The ten best on ${l}</h3>
    ${ten(r, b => entry(clock(b.ms), `${b.hints ? `<em>${hintWords(b.hints)}</em>` : ''}${b.no ? `board ${b.no}` : ''}`, b.on), `No times on ${l} yet. The first board you finish opens the list.`)}
    <p class="gtip">The watch starts by itself when a board opens and rests while you are away from it. Boards without a hint stand first.${past(cleared - r.n, 'board', 'boards', 'cleared here')}${all.n > 1 ? ` All ${NAMES[game].toLowerCase()} together: ${whole(all.n)} timed boards in ${stretch(all.ms)}.` : ''}</p>`;
}
function shifts() {
  const r = S.times[SHIFT] || NONE;
  return `${three([[whole(S.shifts), `${S.shifts === 1 ? 'shift' : 'shifts'} worked`], [r.best.length ? each(r.best[0]) : '–', 'a pill, at best'], [r.n ? clock(r.ms / r.n) : '–', 'a shift, on average']])}
    <h3 class="tm-h">The ten quickest shifts</h3>
    ${ten(r, b => entry(each(b), `${whole(b.pills)} pills in ${clock(b.ms)}`, b.on), 'No times yet. The next shift that closes opens the list.')}
    <p class="gtip">The watch runs while the shelf is in front of you and rests while you are away from it. Some days bring large orders and some small ones, so shifts are compared by the time one pill took.${past(S.shifts - r.n, 'shift', 'shifts', 'worked')}${r.n > 1 ? ` All together: ${whole(r.n)} timed shifts in ${stretch(r.ms)}.` : ''}</p>`;
}
function jogs() {
  const r = S.times[RUN] || NONE;
  return `${three([[whole(S.jogs), S.jogs === 1 ? 'jog' : 'jogs'], [r.best.length ? clock(r.best[0].ms) : '–', 'the longest'], [r.n ? clock(r.ms / r.n) : '–', 'on average']])}
    <h3 class="tm-h">The ten longest jogs</h3>
    ${ten(r, b => entry(clock(b.ms), `${whole(b.m)} m`, b.on), 'No times yet. The next jog opens the list.')}
    <p class="gtip">A jog is no race, so the longest stands first.${past(S.jogs - r.n, 'jog', 'jogs', 'run')}${r.n > 1 ? ` All together: ${whole(r.n)} timed jogs in ${stretch(r.ms)}.` : ''}</p>`;
}
const page = (game, level) => tabs('game', { ...NAMES, counter: 'Pharmacy', jog: 'Jogs' }, game) + (game === 'counter' ? shifts() : game === 'jog' ? jogs() : boards(game, level));

// game: 'tatami', 'sudoku', 'fillomino', 'counter' (her shifts) or 'jog'
export function openTimes(game = 'tatami', level = 'easy') {
  sfx('tap');
  const el = sheet('<h2>Time well spent</h2><div class="tm" id="tmBody"></div>'), body = $('tmBody');
  const put = () => { body.innerHTML = page(game, level); };
  put();
  body.onclick = e => { const b = e.target.closest('button'); if (!b) return; const was = b.dataset.game ? 'game' : 'level'; if (b.dataset.game) game = b.dataset.game; if (b.dataset.level) level = b.dataset.level; sfx('page'); put(); body.querySelector(`[data-${was}].on`).focus({ preventScroll: true }); };
  return el;
}
