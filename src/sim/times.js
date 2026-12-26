// How long the puzzle boards took. What is kept for each game and level ('sudoku:easy'), in the save (S.times, core/store.js):
//   { n: boards that were timed, ms: what they took together, best: the ten best, [{ ms, hints, no: the board, on: the day }] }
// A board finished without a hint comes before every board that had one, so a list cannot be filled by asking for the answers.
// Boards cleared before this was kept have no time, and none is made up for them: n may be smaller than S.cleared.
export const TOP = 10;

const ok = v => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const order = (a, b) => (a.hints > 0) - (b.hints > 0) || a.ms - b.ms;

// A finished board joins its list. place: 1 to 10, or 0 when ten others were better.
export function addTime(rec, { ms, hints = 0, no = 0, on = Date.now() }) {
  const was = rec || { n: 0, ms: 0, best: [] }, run = { ms: Math.max(1, Math.round(ms)), hints, no, on };
  const best = [...was.best, run].sort(order).slice(0, TOP);
  return { rec: { ...was, n: was.n + 1, ms: was.ms + run.ms, best }, place: best.indexOf(run) + 1 };
}

// What a save says, made safe: a damaged line falls out alone, and games or levels of a later version stay.
export function cleanTimes(v) {
  const out = {};
  for (const [key, r] of Object.entries(v || {})) {
    if (!r || typeof r !== 'object' || Array.isArray(r)) continue;
    const best = (Array.isArray(r.best) ? r.best : []).filter(b => b && ok(b.ms) && b.ms > 0).map(b => ({ ...b, hints: ok(b.hints) ? Math.floor(b.hints) : 0, no: ok(b.no) ? b.no : 0, on: ok(b.on) ? b.on : 0 })).sort(order).slice(0, TOP);
    const n = Math.max(best.length, ok(r.n) ? Math.floor(r.n) : 0); if (!n) continue;
    out[key] = { ...r, n, ms: Math.max(best.reduce((a, b) => a + b.ms, 0), ok(r.ms) ? r.ms : 0), best };
  }
  return out;
}

// Every level of one game together: how many boards were timed, and how long they took.
export const allTimes = (times, game) => Object.entries(times).filter(([k]) => k.startsWith(game + ':')).reduce((a, [, r]) => ({ n: a.n + r.n, ms: a.ms + r.ms }), { n: 0, ms: 0 });

/* ---------- a time in figures and in words ---------- */
const parts = ms => { const s = Math.max(0, Math.round(ms / 1000)); return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60]; };
export const clock = ms => { const [h, m, s] = parts(ms); return h ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`; };
export const spoken = ms => { const some = (n, w) => (n ? [`${n} ${w}${n === 1 ? '' : 's'}`] : []), [h, m, s] = parts(ms), l = [...some(h, 'hour'), ...some(m, 'minute'), ...some(s, 'second')]; return l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0] || 'no time at all'; };
// long stretches, where seconds say nothing: "3 h 12 min"
export const stretch = ms => { const [h, m] = parts(ms + 30000); return h ? `${h} h ${m} min` : m ? `${m} min` : 'under a minute'; };
