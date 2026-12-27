// How much thinking a board of the puzzle room asks for: it solves boards with the steps of the hints (nextStep of each game)
// and gives every step the seconds a calm player is taken to need for it.
//   node tools/puzzle-work.mjs [boards per level, 60 if left out]
// AN ESTIMATE, not a measurement: nobody was timed. SECONDS are one hand's judgement, the same for all three games, so they compare
// the games fairly but may be wrong as a whole. WORK in src/sim/puzzle-pay.js holds the minutes found here, rounded; what a
// board pays follows from it, and tests/economy.test.mjs notices when the two drift apart.
import * as tatami from '../src/sim/tatami.js';
import * as sudoku from '../src/sim/sudoku.js';
import * as fillomino from '../src/sim/fillomino.js';
import { WORK } from '../src/sim/puzzle-pay.js';

const GAMES = { tatami, sudoku, fillomino };
export const TAP = 2;
export const SECONDS = {
  tatami: { last: 3, place: 8, only: 15, line: 18, pairs: 30 },
  sudoku: { last: 3, box: 10, line: 20, only: 25, deep: 60 },
  fillomino: { grow: 4, alone: 6, must: 14, only: 20, bar: 40, if: 60 },
};

// The mean minutes of the first `count` boards of a level.
export function minutes(game, level, count = 60) {
  const G = GAMES[game]; let sum = 0;
  for (let no = 1; no <= count; no++) {
    const b = G.makeBoard(level, no), val = b.printed.slice(); let s;
    while ((s = G.nextStep(b, val, 2))) { const c = SECONDS[game][s.kind]; if (!c) throw new Error(`${game}: no seconds for the step "${s.kind}"`); sum += c + TAP; val[s.i] = s.n; }
  }
  return sum / 60 / count;
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  const count = +process.argv[2] || 60;
  console.log('game       level    minutes found | in WORK');
  for (const game in GAMES) for (const level in GAMES[game].LEVELS) console.log(game.padEnd(10), level.padEnd(8), minutes(game, level, count).toFixed(1).padStart(13), '|', WORK[game]?.[level]);
}
