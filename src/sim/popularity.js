// Her popularity in things one can picture. Pure functions.
//
// The number itself is S.known: everyone who has heard of her (sim/economy.js says how it grows). What stands
// beside it in her journal comes from two places: her following is worked out from that number, and the rest
// are the figures her own ladders already tell, level by level (content/pillars.js, each level's `stage`).
// tests/popularity.test.mjs reads them there, so the two cannot part.
// What she has reached at level 1 to 15 of a part of her work.
export const REACHED = {
  lnd: [1, 3, 8, 20, 50, 120, 300, 700, 1000, 3000, 10000, 25000, 60000, 120000, 250000],                      // people she has paid for and trained
  rnd: [0, 0, 0, 0, 1, 2, 3, 4, 6, 9, 13, 18, 25, 40, 60],                                                        // medicines of her own
  medaffairs: [200, 500, 1500, 3500, 8000, 20000, 55000, 150000, 350000, 900000, 2.5e6, 6e6, 15e6, 40e6, 100e6],  // patients she serves
  clinical: [12, 25, 60, 100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000, 250000, 500000],          // patients in her trials
  regulatory: [0, 0, 0, 0, 1, 1, 2, 4, 6, 10, 40, 70, 100, 150, 194],                                             // countries where her medicines are approved
  cmc: [1000, 3000, 10000, 25000, 80000, 250000, 750000, 2e6, 6e6, 2e7, 6e7, 2e8, 5.5e8, 1.5e9, 5e9],             // doses her plants make in a year
};
export const reached = (levels, id) => { const l = REACHED[id], n = Math.floor((levels || {})[id] || 0); return l && n > 0 ? l[Math.min(n, l.length) - 1] : 0; };

// Of everyone who knows her name, those who follow her on Instagram. A neighbour who knows her follows her more readily than a
// stranger on another continent, so the part shrinks as the number grows: about one in six of a village, one in twenty of the world.
export const followers = known => (known >= 10 ? Math.floor(0.3 * known ** 0.92) : 0);

// What stands under the number in her journal, in the order it is told: [what, how many]. Nothing here is saved; all of it follows from
// S.known and S.levels, so an older game has it too.
export const popularity = (known, levels) => [
  ['followers', followers(known)],
  ['patients', reached(levels, 'medaffairs')],
  ['students', reached(levels, 'lnd')],
  ['medicines', reached(levels, 'rnd')],
  ['trial', reached(levels, 'clinical')],
  ['countries', reached(levels, 'regulatory')],
  ['doses', reached(levels, 'cmc')],
];
