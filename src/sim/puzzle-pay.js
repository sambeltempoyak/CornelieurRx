// What a finished puzzle board gives (screens/games.js, clearedBoard in core/store.js): the more thinking it asks for, the more.
// WORK: how many calm minutes a board takes, by game and level. An estimate from tools/puzzle-work.mjs, which solves boards step by
// step and gives every kind of step its seconds; nobody was timed. Change a game's boards and it must be looked at again.
export const WORK = {
  tatami: { easy: 4.5, medium: 6, hard: 9 },
  sudoku: { easy: 7.5, medium: 10, hard: 13 },
  fillomino: { easy: 3.5, medium: 6.5, hard: 8 },
};
export const boardMinutes = (game, level) => (WORK[game] || WORK.tatami)[level] || WORK.tatami.easy;

// The Foundation receives a sixth of an ordinary day for each of those minutes. The counter brings about 1.3 days in three minutes,
// so it stays the quicker way to build, and no board gives less than it did before the three games were weighed (26 December 2026).
export const boardDays = (game, level) => boardMinutes(game, level) / 6;

// Her focus: ten for six minutes. Less than a jog of the same length.
export const boardFocus = (game, level) => Math.round(boardMinutes(game, level) * 10 / 6);
