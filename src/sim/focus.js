// Ocha's own health, shown as Focus (0 to 100). Pure functions.
//
// Jogging raises it. Shifts and time wear it down. High focus makes the
// counter kinder (quick hints, shelf refreshes, extra moves); low focus makes
// it harder (no hints, fewer moves, more quarantined batches).
export const FOCUS_START = 60;
export const FOCUS_PER_SHIFT = 10;      // a shift at the counter tires her
export const FOCUS_DECAY_PER_DAY = 0.4; // per campus day (one real minute)
export const OFFLINE_DECAY_CAP = 40;    // a long absence never drains more than this

export const clampFocus = f => Math.max(0, Math.min(100, f));

// Focus gained from a run of `seconds`: quick at first, slower later.
export const jogFocus = seconds => Math.round(30 * (1 - Math.exp(-seconds / 45)) + seconds / 12);

export function focusBand(f) {
  if (f >= 70) return { id: 'sharp', name: 'Sharp', hintDelay: 2500, refreshes: 2, moves: 2, crates: 0 };
  if (f >= 40) return { id: 'steady', name: 'Steady', hintDelay: 7000, refreshes: 1, moves: 0, crates: 0 };
  if (f >= 20) return { id: 'tired', name: 'Tired', hintDelay: null, refreshes: 0, moves: -2, crates: 1 };
  return { id: 'drained', name: 'Drained', hintDelay: null, refreshes: 0, moves: -4, crates: 2 };
}

export function bandText(b) {
  const parts = [];
  parts.push(b.hintDelay ? (b.hintDelay < 5000 ? 'quick hints' : 'hints') : 'no hints');
  if (b.refreshes) parts.push(`${b.refreshes} shelf ${b.refreshes === 1 ? 'refresh' : 'refreshes'}`);
  if (b.moves) parts.push(`${b.moves > 0 ? '+' : ''}${b.moves} moves`);
  if (b.crates) parts.push(`+${b.crates} quarantined ${b.crates === 1 ? 'batch' : 'batches'}`);
  return parts.join(', ');
}
