// How long things took. What is kept in the save (S.times, core/store.js) for each kind of play, by name:
//   a puzzle board  'sudoku:easy'    { n: how many were timed, ms: what they took together, best: the ten best, [{ ms, hints, no: the board, on: the day }] }
//   a shift         'counter:shift'  the same, with best: [{ ms, pills: how many she packed, orders, on }], the least time for a pill first
//   a jog           'jog:run'        the same, with best: [{ ms, m: metres, on }], the longest first: a jog is no race
// A board finished without a hint comes before every board that had one, so a list cannot be filled by asking for the answers.
// Whatever was played before this was kept has no time, and none is made up for it: n may be smaller than S.cleared, S.shifts or S.jogs.
export const TOP = 10;
export const SHIFT = 'counter:shift', RUN = 'jog:run';

const ok = v => typeof v === 'number' && Number.isFinite(v) && v >= 0;
// A rush hour has small orders and a bulk day huge ones: only the time for one pill compares two shifts.
export const pace = b => b.ms / (b.pills > 0 ? b.pills : 1);
const ORDER = { counter: (a, b) => pace(a) - pace(b), jog: (a, b) => b.ms - a.ms }, boards = (a, b) => (a.hints > 0) - (b.hints > 0) || a.ms - b.ms;
const orderOf = key => ORDER[key.split(':')[0]] || boards;

// Something that was timed joins its list. place: 1 to 10, or 0 when ten others were better.
export function addTime(rec, { ms, on = Date.now(), ...more }, key = '') {
  const was = rec || { n: 0, ms: 0, best: [] }, order = orderOf(key), run = { ms: Math.max(1, Math.round(ms)), ...(order === boards ? { hints: 0, no: 0 } : null), ...more, on };
  const best = [...was.best, run].sort(order).slice(0, TOP);
  return { rec: { ...was, n: was.n + 1, ms: was.ms + run.ms, best }, place: best.indexOf(run) + 1 };
}

// What a save says, made safe: a damaged line falls out alone, and games or levels of a later version stay.
export function cleanTimes(v) {
  const out = {};
  for (const [key, r] of Object.entries(v || {})) {
    if (!r || typeof r !== 'object' || Array.isArray(r)) continue;
    const order = orderOf(key), mend = order === boards ? b => ({ hints: ok(b.hints) ? Math.floor(b.hints) : 0, no: ok(b.no) ? b.no : 0 }) : order === ORDER.jog ? b => ({ m: ok(b.m) ? b.m : 0 }) : b => ({ pills: ok(b.pills) ? b.pills : 0, orders: ok(b.orders) ? b.orders : 0 });
    const best = (Array.isArray(r.best) ? r.best : []).filter(b => b && ok(b.ms) && b.ms > 0).map(b => ({ ...b, ...mend(b), on: ok(b.on) ? b.on : 0 })).sort(order).slice(0, TOP);
    const n = Math.max(best.length, ok(r.n) ? Math.floor(r.n) : 0); if (!n) continue;
    out[key] = { ...r, n, ms: Math.max(best.reduce((a, b) => a + b.ms, 0), ok(r.ms) ? r.ms : 0), best };
  }
  return out;
}

// Every level of one game together: how many boards were timed, and how long they took.
export const allTimes = (times, game) => Object.entries(times).filter(([k]) => k.startsWith(game + ':')).reduce((a, [, r]) => ({ n: a.n + r.n, ms: a.ms + r.ms }), { n: 0, ms: 0 });

/* ---------- all the time she played ---------- */
// S.played: for every page of the game (home, counter, games, jog ...) how long it was played, in ms. A page of a later version stays.
export const cleanPlayed = v => Object.fromEntries(Object.entries(v || {}).filter(([, ms]) => ok(ms) && ms > 0));
export const allPlayed = played => Object.values(played || {}).reduce((a, ms) => a + ms, 0);
// Of two games of one player, for every page the longer count: whichever game goes on, no hour that was counted is lost.
export const longest = (a, b) => { const out = { ...cleanPlayed(a) }; for (const [k, ms] of Object.entries(cleanPlayed(b))) out[k] = Math.max(out[k] || 0, ms); return out; };

/* ---------- a time in figures and in words ---------- */
const parts = ms => { const s = Math.max(0, Math.round(ms / 1000)); return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60]; };
export const clock = ms => { const [h, m, s] = parts(ms); return h ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`; };
export const spoken = ms => { const some = (n, w) => (n ? [`${n} ${w}${n === 1 ? '' : 's'}`] : []), [h, m, s] = parts(ms), l = [...some(h, 'hour'), ...some(m, 'minute'), ...some(s, 'second')]; return l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0] || 'no time at all'; };
// long stretches, where seconds say nothing: "3 h 12 min"
export const stretch = ms => { const [h, m] = parts(ms + 30000); return h ? `${h} h ${m} min` : m ? `${m} min` : 'under a minute'; };
// what one pill took: "4.2 s"
export const each = b => (pace(b) < 60000 ? `${(pace(b) / 1000).toFixed(1)} s` : clock(pace(b)));
