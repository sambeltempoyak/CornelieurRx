// Ocha's own health, shown as Focus (0 to 100). Pure functions.
//
// Jogging and puzzles raise it, shifts and time wear it down. It only ever helps: a
// fresh Ocha finds more special pieces on the shelf and sees hints sooner. A tired
// one plays the ordinary game; nothing is made harder for her.
export const FOCUS_START = 60;
export const FOCUS_PER_SHIFT = 10;      // a shift at the counter tires her
export const FOCUS_DECAY_PER_DAY = 0.4; // per campus day (one real minute)
export const OFFLINE_DECAY_CAP = 40;    // a long absence never drains more than this

export const clampFocus = f => Math.max(0, Math.min(100, f));

// Focus gained from a run of `seconds`: quick at first, slower later.
export const jogFocus = seconds => Math.round(30 * (1 - Math.exp(-seconds / 45)) + seconds / 12);

// A puzzle board finished in peace (screens/games.js): a harder one clears her head more. Less than a jog of the same length.
const GAME_FOCUS = { easy: 6, medium: 10, hard: 15 };
export const gameFocus = level => GAME_FOCUS[level] || 0;

// One special piece stands on every shelf, however tired she is, and the shelf is never left without one
// (keepSpecial in sim/loop.js). A fresh Ocha finds more of them.
export function focusBand(f) {
  if (f >= 70) return { id: 'sharp', name: 'Sharp', hintDelay: 4000, starters: 3 };
  if (f >= 40) return { id: 'steady', name: 'Steady', hintDelay: 7000, starters: 2 };
  if (f >= 20) return { id: 'tired', name: 'Tired', hintDelay: 9000, starters: 1 };
  return { id: 'drained', name: 'Ready for a jog', hintDelay: 9000, starters: 1 };
}

export function bandText(b) {
  return b.starters > 1 ? `${b.starters} special pieces wait on the next shelf${b.id === 'sharp' ? ', and hints come sooner' : ''}`
    : 'one special piece waits on the next shelf. A jog or a puzzle leaves more';
}
