// The record in her journal: one page of a bound book. Her popularity in things one can picture, and what she has done
// so far at the counter, in the puzzle room, on her jogs and in the Quarter. This page saves nothing: every line follows
// from the save (core/store.js, sim/popularity.js), so an older game has all of it too.
import { S, boardsCleared } from '../core/store.js';
import { MEDS } from '../content/formulary.js';
import { TITLES } from '../content/titles.js';
import { TOTAL_LEVELS } from '../content/pillars.js';
import { STATUES } from '../content/statues.js';
import { HERBS } from '../content/herbs.js';
import { folk, likeOf } from '../sim/economy.js';
import { stagesBuilt, titlesEarned } from '../sim/campus.js';
import { LEVELS } from '../sim/tatami.js';
import { RUN, SHIFT, allPlayed, clock, stretch } from '../sim/times.js';
import { openTimes } from '../ui/puzzle-times.js';
import { popularityRows } from '../ui/popularity-words.js';

const whole = n => Math.round(n).toLocaleString('en-GB');
const some = n => (n > 0 ? whole(n) : 'none yet');
const km = m => { const k = Math.max(0, m || 0) / 1000; return `${k < 10 ? k.toFixed(2) : k.toFixed(1)} km`; };
const rows = list => `<dl>${list.filter(Boolean).map(([what, n, small]) => `<div><dt>${what}</dt><dd class="num">${n}</dd>${small ? `<small>${small}</small>` : ''}</div>`).join('')}</dl>`;
// A game's boards: how many in all, and under it how many of each level she has cleared.
const boards = game => { const each = Object.keys(LEVELS).map(l => [LEVELS[l].name.toLowerCase(), boardsCleared(game, l)]).filter(x => x[1] > 0);
  return [some(boardsCleared(game)), each.length > 1 || (each[0] && each[0][0] !== 'easy') ? each.map(([name, n]) => `${whole(n)} ${name}`).join(' · ') : '']; };
// The best time of a game, on the hardest level that has one, and under it the best of every level.
const bestOf = game => { const l = Object.keys(LEVELS).filter(k => S.times[`${game}:${k}`]), at = k => clock(S.times[`${game}:${k}`].best[0].ms);
  return l.length ? [l.length > 1 ? l.map(at).join(' · ') : at(l[0]), l.map(k => LEVELS[k].name.toLowerCase()).join(' · ')] : ['none yet', '']; };

// All the time she played, by where in the game it was. What is not named here (a page of a later version) counts as at home.
const WHERE = [['In the town', ['home', 'ledger']], ['At the pharmacy', ['counter']], ['In the puzzle room', ['games']], ['On her jogs', ['jog']], ['On Oxford Street', ['shops']]];
function playedRows() {
  const named = WHERE.flatMap(w => w[1]), at = pages => pages.reduce((a, p) => a + (S.played[p] || 0), 0), home = Object.keys(S.played).filter(p => !named.includes(p));
  const from = S.playedFrom ? `counted since ${new Date(S.playedFrom).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}` : 'since her first day';
  return rows([['In all', stretch(allPlayed(S.played)), from], ...[...WHERE, ['In her house', home]].map(([name, pages]) => [name, at(pages)]).filter(x => x[1] >= 30000).map(([name, ms]) => [name, stretch(ms)])]);
}
const list = (id, words) => `<button class="rc-times" data-times="${id}">${words}</button>`;

export function recordRoom() {
  const like = likeOf(S.known), made = popularityRows(S.known, S.levels), met = MEDS.filter(m => S.seenMeds[m.id]).length, toys = (S.plushies || []).length;
  const tatami = boards('tatami'), sudoku = boards('sudoku'), gardens = boards('fillomino'), PUZZLES = ['tatami', 'sudoku', 'fillomino'], most = PUZZLES.reduce((a, g) => (boardsCleared(g) > boardsCleared(a) ? g : a));
  return `<div class="rc"><article class="rc-page">
    <header class="rc-pop"><span class="eyebrow">Popularity</span><b class="num">${folk(S.known)}</b>
      <p>${S.known < 1 ? 'Nobody has heard of her yet. Her next order changes that.' : `${S.known === 1 ? 'person has' : 'people have'} heard of her${like ? `, more than ${like}` : ''}.`}</p>
      <p class="rc-how">Every building, every order and every answer to a dilemma spreads her name, and nobody forgets it. Her titles ask for it.${made.length ? ' This is what it looks like:' : ''}</p>
      ${made.length ? rows(made) : ''}</header>
    <section><h3>Time played</h3>${playedRows()}</section>
    <section><h3>At the pharmacy</h3>${rows([['Shifts worked', some(S.shifts)], ['Medicines dispensed', `${whole(met)} of ${MEDS.length}`], ['Healthy years given', some(S.health)], ['Dilemmas answered', some(Object.keys(S.decided || {}).length)]])}${S.times[SHIFT] ? list('counter', 'The ten quickest shifts') : ''}</section>
    <section><h3>In the puzzle room</h3>${rows([['Tatami floors laid', ...tatami], ['Sudoku trays filled', ...sudoku], ['Fillomino gardens planted', ...gardens], ['Best at tatami', ...bestOf('tatami')], ['Best at sudoku', ...bestOf('sudoku')], ['Best at fillomino', ...bestOf('fillomino')]])}
      ${list(most, 'The ten best times')}</section>
    <section><h3>On her jogs</h3>${rows([['Jogged in all', km(Math.max(S.jogTotal || 0, S.jogBest || 0))], ['Jogs', some(S.jogs)], S.jogBest > 0 && ['Her longest', km(S.jogBest), S.times[RUN] ? `the longest on the watch ${clock(S.times[RUN].best[0].ms)}` : ''], ['Statues found', `${(S.statues || []).length} of ${STATUES.length}`], ['Healing plants found', `${(S.herbs || []).length} of ${HERBS.length}`], toys > 0 && ['Soft toys carried home', whole(toys)]])}${S.times[RUN] ? list('jog', 'The ten longest jogs') : ''}</section>
    <section><h3>In the Quarter</h3>${rows([['Buildings', `${stagesBuilt(S.levels)} of ${TOTAL_LEVELS}`], ['Titles', `${titlesEarned(S.levels, S.known).length} of ${TITLES.length}`], ['Outfits in her wardrobe', whole((S.owned || []).length)], ['Haircuts', whole((S.hairs || []).length)], ['Glasses and jewels', whole((S.jewels || []).length)]])}</section>
  </article></div>`;
}
// A tap on this page (screens/mansion.js passes it on).
export function recordTap(e) { const b = e.target.closest('[data-times]'); if (b) openTimes(b.dataset.times); return !!b; }
