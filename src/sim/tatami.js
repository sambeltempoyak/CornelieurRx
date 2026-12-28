// Tatami: the puzzle itself. No page, no clock, no storage in here.
// A floor is 8 by 8, laid with sixteen mats of four squares: long ones of 1 by 4 and, since 26 Dec 2026, square ones of 2 by 2. Three rules:
//   1. a mat holds 1, 2, 3 and 4, once each
//   2. a row or a column holds each number exactly twice
//   3. the same number never touches itself, across or down
// makeBoard(level, no) always gives the same floor for the same number, on every phone. There is no last one.
//
// How hard a floor is: how many numbers are printed on it, and which steps it asks for. Every floor can
// be finished with the steps of its level alone, one certain square after another, so there is never a
// guess to make and its answer is the only one.
export const N = 8, ALL = 64, NUMS = [1, 2, 3, 4], EACH = 16;   // EACH: how often a number stands on a full floor
export const rowOf = i => i >> 3, colOf = i => i & 7;
const ROW = Array.from({ length: N }, (_, r) => Array.from({ length: N }, (_, c) => r * N + c));
const COL = Array.from({ length: N }, (_, c) => Array.from({ length: N }, (_, r) => r * N + c));
export const NEAR = Array.from({ length: ALL }, (_, i) => [rowOf(i) > 0 && i - N, colOf(i) < 7 && i + 1, rowOf(i) < 7 && i + N, colOf(i) > 0 && i - 1].filter(v => v !== false));

// printed: numbers on the floor at the start. deep: 0 = the three plain steps, 2 = also counting along a row or column.
// The order is the order of the buttons; ids are kept in saves (store.js, S.cleared), so add, never rename.
export const LEVELS = {
  easy: { name: 'Easy', printed: 30, deep: 0 },
  medium: { name: 'Medium', printed: 20, deep: 0 },
  hard: { name: 'Hard', printed: 14, deep: 2 },
};

export function dice(seed) { // mulberry32
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const mix = (list, rnd) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// The first way of laying, long mats only, kept for a board begun before 26 Dec 2026. Long mats fit this floor in just 100 ways,
// so the floors began to look alike (Ejak: "randomize its arrangement so it's not boring").
function layLong(rnd) {
  for (;;) {
    const mat = new Array(ALL).fill(-1), mats = [];
    const lay = () => {
      const i = mat.indexOf(-1); if (i < 0) return true;
      const r = rowOf(i), c = colOf(i);
      for (const step of rnd() < .5 ? [1, N] : [N, 1]) {
        if (step === 1 ? c > 4 : r > 4) continue;
        const cells = [0, 1, 2, 3].map(k => i + k * step);
        if (cells.some(j => mat[j] >= 0)) continue;
        cells.forEach(j => { mat[j] = mats.length; }); mats.push(cells);
        if (lay()) return true;
        mats.pop(); cells.forEach(j => { mat[j] = -1; });
      }
      return false;
    };
    lay();
    const across = mats.filter(m => m[1] - m[0] === 1).length;
    if (across >= 5 && across <= 11) return { mat, mats };
  }
}

// Long and square mats together: 47,512 floors, every one with its own number. Counted once, from each half-laid floor the ways there
// are to finish it: i is the first bare square, gone says which of the squares after it are covered (bit d = the square i + d).
const SHAPES = [[0, 1, 2, 3], [0, N, 2 * N, 3 * N], [0, 1, N, N + 1]], ways = new Map();
const fitsAt = (k, i, gone) => (k === 0 ? colOf(i) < 5 : k === 1 ? rowOf(i) < 5 : colOf(i) < 7 && rowOf(i) < 7) && !SHAPES[k].some(d => gone & 1 << d);
const after = (k, i, gone) => { for (const d of SHAPES[k]) gone |= 1 << d; while (gone & 1) { gone >>>= 1; i++; } return [i, gone]; };
function finishes(i, gone) {
  if (i === ALL) return 1; const id = i * 2 ** 25 + gone; let n = ways.get(id);
  if (n === undefined) { n = 0; for (let k = 0; k < 3; k++) if (fitsAt(k, i, gone)) n += finishes(...after(k, i, gone)); ways.set(id, n); }
  return n;
}
export const FLOORS = 47512;
export function floorAt(number) {
  const mat = new Array(ALL).fill(-1), mats = []; let i = 0, gone = 0, left = number % FLOORS;
  while (i < ALL) for (let k = 0; k < 3; k++) {
    if (!fitsAt(k, i, gone)) continue; const next = after(k, i, gone), n = finishes(...next); if (left >= n) { left -= n; continue; }
    const cells = SHAPES[k].map(d => i + d); cells.forEach(j => { mat[j] = mats.length; }); mats.push(cells); [i, gone] = next; break;
  }
  return { mat, mats };
}
// From board to board a long step through all of them, so that a floor hardly ever comes back and two in a row look nothing alike; from
// these beginnings the first hundred and fifty of a level are all different, even turned or mirrored. Passed over: floors nearly all of one
// kind, which look like a stripe or a chessboard. A floor gets a few tries with other numbers before the next one is taken.
const STEP = 18149, FROM = { easy: 46787, medium: 10553, hard: 14335 };
function layMats(level, no, round) {
  for (let k = (FROM[level] || 0) + no * STEP + (round >> 4) * 7001; ; k += 3001) {
    const floor = floorAt(k), across = floor.mats.filter(m => m[3] - m[0] === 3).length, down = floor.mats.filter(m => m[3] - m[0] === 3 * N).length, square = 16 - across - down;
    if (square > 1 && square < 10 && across > 1 && down > 1) return floor;
  }
}

// Why number n cannot stand on square i: null when it can, else { why, cells }.
export function blocked(floor, val, i, n) {
  const inMat = floor.mats[floor.mat[i]].find(j => j !== i && val[j] === n);
  if (inMat !== undefined) return { why: 'mat', cells: [inMat] };
  const by = NEAR[i].find(j => val[j] === n);
  if (by !== undefined) return { why: 'touch', cells: [by] };
  const row = ROW[rowOf(i)].filter(j => j !== i && val[j] === n); if (row.length > 1) return { why: 'row', cells: row };
  const col = COL[colOf(i)].filter(j => j !== i && val[j] === n); if (col.length > 1) return { why: 'col', cells: col };
  return null;
}
// The numbers that can still stand on an empty square, as bits (1 = the number 1, 2 = the number 2, 4, 8): what a careful player would pencil in.
export const pencil = (floor, val, i) => (val[i] ? 0 : NUMS.reduce((m, n) => (blocked(floor, val, i, n) ? m : m | 1 << (n - 1)), 0));

// A full floor that keeps all three rules. most: after so many steps it is quicker to begin again.
function* fill(floor, rnd, most) {
  const val = new Array(ALL).fill(0); let tries = 0;
  const go = function* () {
    if (++tries > most) return false; if (tries % 4 === 0) yield;
    let best = -1, opts = null;
    for (let i = 0; i < ALL; i++) if (!val[i]) { const o = NUMS.filter(n => !blocked(floor, val, i, n)); if (!opts || o.length < opts.length) { best = i; opts = o; if (o.length < 2) break; } }
    if (best < 0) return true;
    for (const n of mix(opts, rnd)) { val[best] = n; if (yield* go()) return true; val[best] = 0; }
    return false;
  };
  return (yield* go()) ? val : null;
}

// The next certain square, using only what an eye can see, plainest first.
//   last   three of the mat are there, so the fourth is known
//   place  a number the mat still needs has one square left to stand on
//   only   every other number is ruled out on this square
// and for a hard floor (deep), counting along a row or a column:
//   line   it still needs as many of a number as it has squares left for it
//   pairs  it needs two of a number, they may not touch or share a mat, and one square is in every way to do it
// { kind, i, n, mat: the squares to frame, because: [{ why, cells }], line: 'row' | 'col' }
export function nextStep(floor, val, deep = 0) {
  for (const m of floor.mats) { const e = m.filter(i => !val[i]); if (e.length === 1) return { kind: 'last', i: e[0], n: NUMS.find(n => !m.some(j => val[j] === n)), mat: m, because: [] }; }
  let found = null;
  for (const m of floor.mats) for (const n of NUMS) {
    if (m.some(i => val[i] === n)) continue;
    const e = m.filter(i => !val[i]), why = e.map(i => blocked(floor, val, i, n)), free = e.filter((_, k) => !why[k]);
    if (free.length === 1) { const s = { kind: 'place', i: free[0], n, mat: m, because: why.filter(Boolean) }; if (!found || s.because.length < found.because.length) found = s; }
  }
  if (found) return found;
  for (let i = 0; i < ALL; i++) if (!val[i]) {
    const why = NUMS.map(n => blocked(floor, val, i, n)), free = NUMS.filter((_, k) => !why[k]);
    if (free.length === 1) return { kind: 'only', i, n: free[0], mat: floor.mats[floor.mat[i]], because: why.filter(Boolean) };
  }
  if (!deep) return null;
  for (const [lines, line] of [[ROW, 'row'], [COL, 'col']]) for (const cells of lines) for (const n of NUMS) {
    const has = cells.filter(i => val[i] === n), need = 2 - has.length; if (need <= 0) continue;
    const free = cells.filter(i => !val[i] && !blocked(floor, val, i, n));
    if (free.length === need) return { kind: 'line', i: free[0], n, mat: cells, line, need, because: [{ why: 'has', cells: has }] };
    if (need < 2) continue;
    const ways = [];
    for (let a = 0; a < free.length; a++) for (let b = a + 1; b < free.length; b++) { const x = free[a], y = free[b]; if (Math.abs(x - y) !== (line === 'row' ? 1 : N) && floor.mat[x] !== floor.mat[y]) ways.push([x, y]); }
    const sure = ways.length ? free.find(i => ways.every(w => w.includes(i))) : undefined;
    if (sure !== undefined) return { kind: 'pairs', i: sure, n, mat: cells, line, need, because: [{ why: 'free', cells: free.filter(i => i !== sure) }] };
  }
  return null;
}
// Can it be finished with those steps alone? If so its answer is also the only one.
export function opens(floor, start, deep = 0) { const val = start.slice(); let s; while ((s = nextStep(floor, val, deep))) val[s.i] = s.n; return val.every(Boolean); }

// { level, no, mat, mats, answer, printed }: mat[i] = which mat square i lies on, mats[k] = its four squares.
// Making one takes a moment on a phone, so it is done in small steps: making() hands the work out a piece at a time
// (the page takes a few each picture), makeBoard() does it all at once. way: how the floor is laid. 1 is what a board begun
// before 26 Dec 2026 was made with; it is asked for only to finish such a board.
export const WAY = 2;
export function* making(level, no, way = WAY) {
  const L = LEVELS[level] || LEVELS.easy, rnd = dice((no >>> 0) * 7919 + 17 + 104729 * Object.keys(LEVELS).indexOf(level));
  for (let round = 0; ; round++) {
    const floor = way === 1 ? layLong(rnd) : layMats(level, no, round), answer = yield* fill(floor, rnd, way === 1 ? 20000 : 600); yield;
    if (!answer) continue;
    const printed = answer.slice(); let left = ALL;
    for (const i of mix([...answer.keys()], rnd)) { if (left <= L.printed) break; const n = printed[i]; printed[i] = 0; if (opens(floor, printed, L.deep)) left--; else printed[i] = n; yield; }
    // a hard floor is one the plain steps do not finish; after a good many tries any floor with few enough numbers will do
    if (left <= L.printed && (!L.deep || round > 40 || !opens(floor, printed, 0))) return { level, no, ...floor, answer, printed };
  }
}
export function makeBoard(level, no, way = WAY) { const it = making(level, no, way); for (;;) { const r = it.next(); if (r.done) return r.value; } }

// Squares that break a rule as the floor stands.
export function clashes(floor, val) {
  const bad = new Set();
  for (let i = 0; i < ALL; i++) if (val[i]) { const b = blocked(floor, val, i, val[i]); if (b) { bad.add(i); b.cells.forEach(j => bad.add(j)); } }
  return bad;
}
// What is wrong on the floor, as rules broken: [{ why: 'row' | 'col' | 'mat' | 'touch', at: which row or column, from 1, n, many, cells }].
// Rows and columns first: they are the easiest to find when one is told.
export function faults(floor, val) {
  const out = [];
  for (const [lines, why] of [[ROW, 'row'], [COL, 'col']]) lines.forEach((l, k) => NUMS.forEach(n => { const cells = l.filter(i => val[i] === n); if (cells.length > 2) out.push({ why, at: k + 1, n, many: cells.length, cells }); }));
  floor.mats.forEach(m => NUMS.forEach(n => { const cells = m.filter(i => val[i] === n); if (cells.length > 1) out.push({ why: 'mat', n, many: cells.length, cells }); }));
  for (let i = 0; i < ALL; i++) for (const j of NEAR[i]) if (j > i && val[i] && val[i] === val[j] && floor.mat[i] !== floor.mat[j]) out.push({ why: 'touch', n: val[i], many: 2, cells: [i, j] });
  return out;
}
// The groups that light up when they are complete: here the mats.
export const groups = floor => floor.mats;
export const finished = (floor, val) => val.every(Boolean) && !clashes(floor, val).size;
