// Fillomino: the puzzle itself. No page, no clock, no storage in here.
// A garden of 8 by 8 squares is laid out in beds. One rule, said two ways:
//   1. the number on a square says how many squares its bed has, so a bed of 4 is four 4s that hang together, across or down
//   2. two beds of the same size never touch, across or down (they would be one bed, and too large)
// Some beds have no printed number at all. makeBoard(level, no) always gives the same garden for the same number, on every phone.
//
// How hard a garden is: how large its beds grow, how many numbers are printed, and which steps it asks for. Every garden can be
// finished with the steps of its level alone, one certain square after another, so there is never a guess to make and its
// answer is the only one. Every step here is sound: it only says what must be so.
import { dice, mix, NEAR } from './tatami.js';

export const N = 8, ALL = 64, NUMS = [1, 2, 3, 4, 5, 6, 7, 8, 9];
export const rowOf = i => i >> 3, colOf = i => i & 7;

// printed: numbers in the garden at the start, at most. deep: which steps it needs (nextStep). sizes: how often a bed of 1, 2, 3 ... squares is
// tried. The order is the order of the buttons; ids are kept in saves (store.js, S.cleared), so add, never rename.
export const LEVELS = {
  easy: { name: 'Easy', printed: 30, deep: 0, sizes: [1, 3, 5, 5, 4] },
  medium: { name: 'Medium', printed: 24, deep: 1, sizes: [1, 2, 4, 5, 5, 4] },
  hard: { name: 'Hard', printed: 22, deep: 2, sizes: [1, 2, 3, 4, 5, 5, 4, 2] },
};

// The largest bed of a level.
export const most = level => LEVELS[level].sizes.length;

/* ---------- beds ---------- */
// The bed square i belongs to, as it stands: every square with the same number that hangs together with it.
export function bedOf(val, i) {
  const n = val[i], bed = [i], seen = new Uint8Array(ALL); seen[i] = 1;
  for (let k = 0; k < bed.length; k++) for (const j of NEAR[bed[k]]) if (!seen[j] && val[j] === n) { seen[j] = 1; bed.push(j); }
  return bed;
}
// All of them: { id: which bed a square is in (-1 = still empty), beds: [{ n, cells }] }.
export function bedsOf(val) {
  const id = new Int8Array(ALL).fill(-1), beds = [];
  for (let i = 0; i < ALL; i++) if (val[i] && id[i] < 0) { const cells = bedOf(val, i); for (const j of cells) id[j] = beds.length; beds.push({ n: val[i], cells }); }
  return { id, beds };
}
// How far a bed of n can still grow from `cells`: every square it might take, itself included. A square next to another bed of n takes that one
// in as well, so it is only open when all of it together is not too large. shut: a mask of squares that are taken to be closed.
// enough: stop when there is room for so many. The answer is how many, and the squares themselves stand in FAR, nearest first.
const FAR = new Uint8Array(ALL), mark = new Int32Array(ALL), dist = new Uint8Array(ALL), seen = new Int32Array(ALL + 1); let turn = 0;
function reach(val, B, cells, n, shut = null, enough = ALL) {
  const me = ++turn, size = cells.length, id = B.id; let end = 0;
  for (const i of cells) { mark[i] = me; dist[i] = 0; FAR[end++] = i; if (id[i] >= 0) seen[id[i]] = me; }
  for (let k = 0; k < end && end < enough; k++) {      // nearest first: a bed taken in on the way costs no more steps than the square that opened it
    const at = FAR[k], d = dist[at] + 1, near = NEAR[at]; if (size + d > n) break;
    for (let e = 0; e < near.length; e++) {
      const j = near[e]; if (val[j] || mark[j] === me || (shut && shut[j])) continue;
      const by = NEAR[j]; let more = 0, a = -1, b = -1, c = -1;       // up to three other beds of n beside it
      for (let q = 0; q < by.length; q++) if (val[by[q]] === n) { const w = id[by[q]]; if (w < 0 || w === a || w === b || w === c || seen[w] === me) continue; more += B.beds[w].cells.length; if (a < 0) a = w; else if (b < 0) b = w; else c = w; }
      if (size + d + more > n) continue;
      mark[j] = me; dist[j] = d; FAR[end++] = j;
      for (let w = a; w >= 0; w = w === a ? b : w === b ? c : -1) { seen[w] = me; for (const q of B.beds[w].cells) { mark[q] = me; dist[q] = d; FAR[end++] = q; } }
    }
  }
  return end;
}
const reached = (val, B, cells, n, shut) => Array.from(FAR.subarray(0, reach(val, B, cells, n, shut)));

// Could the empty square i hold n? Not if it would tie beds together into one that is too large, nor if there is no room to grow to n squares.
function stands(val, B, i, n) {
  const cells = [i], met = [];
  for (const j of NEAR[i]) if (val[j] === n && !met.includes(B.id[j])) { met.push(B.id[j]); cells.push(...B.beds[B.id[j]].cells); }
  return cells.length <= n && (cells.length === n || reach(val, B, cells, n, null, n) >= n);
}
const could = (val, B, i) => NUMS.filter(n => stands(val, B, i, n));
export const pencil = (board, val, i) => { if (val[i]) return 0; const B = bedsOf(val); return could(val, B, i).filter(n => !board || n <= most(board.level)).reduce((m, n) => m | 1 << (n - 1), 0); };

// Why number n cannot stand on square i, as far as one sees it at once: null when it can, else { why, n, many, cells }.
//   big    together with its neighbours it is a bed larger than n
//   small  the bed is closed in on every side and has fewer than n squares: this one, or one beside it that this square has just closed
export function blocked(board, val, i, n) {
  const was = val[i]; val[i] = n; let out = null;
  const at = [i, ...NEAR[i].filter(j => val[j] && val[j] !== n)];
  for (const j of at) {
    const bed = bedOf(val, j), m = val[j];
    if (bed.length > m) { if (j === i) { out = { why: 'big', n: m, many: bed.length, cells: bed.filter(q => q !== i) }; break; } continue; }
    if (bed.length < m && !bed.some(q => NEAR[q].some(r => !val[r]))) { out = { why: 'small', n: m, many: bed.length, cells: bed.filter(q => q !== i), own: j === i }; break; }
  }
  val[i] = was; return out;
}

/* ---------- the next certain square ---------- */
// Plainest first:
//   grow   a bed that is not full has one single square left to grow into
//   alone  a square with no empty neighbour, and only one number fits there
// and from Medium on (deep 1):
//   must   however a bed grows, it needs this square: without it there is no room for all of it
//   only   the same as alone, with free squares around it
// and on a hard garden (deep 2):
//   bar    the same as must, once some squares are out of the question for that bed (`via`: each with what it would spoil)
//   if     every other number on this square would leave a bed beside it, or an empty square, with nowhere to go
// { kind, i, n, because: [{ why, cells }], rest: how many squares the bed still wants, room: how many it would have, join: it joins a bed that is there, tried: the numbers that failed }
export function nextStep(board, val, deep = 0) {
  const B = bedsOf(val), open = B.beds.filter(b => b.cells.length < b.n).sort((a, b) => (a.n - a.cells.length) - (b.n - b.cells.length));
  for (const b of open) {
    const next = reached(val, B, b.cells, b.n).filter(i => !val[i] && NEAR[i].some(j => B.id[j] === B.id[b.cells[0]]));
    if (next.length === 1) return { kind: 'grow', i: next[0], n: b.n, rest: b.n - b.cells.length, because: [{ why: 'bed', cells: b.cells }] };
  }
  const can = new Map();
  for (let i = 0; i < ALL; i++) if (!val[i] && NEAR[i].every(j => val[j])) {
    const l = could(val, B, i); if (l.length === 1) return { kind: 'alone', i, n: l[0], join: NEAR[i].some(j => val[j] === l[0]), because: [{ why: 'near', cells: NEAR[i].slice() }] };
    can.set(i, l);
  }
  if (!deep) return null;
  for (const b of open) {
    const far = reached(val, B, b.cells, b.n);
    const m = needs(val, B, b, far, new Uint8Array(ALL)); if (m) return { kind: 'must', n: b.n, rest: b.n - b.cells.length, because: [{ why: 'bed', cells: b.cells }], ...m };
  }
  for (let i = 0; i < ALL; i++) if (!val[i] && !can.has(i)) {
    const l = could(val, B, i); if (l.length === 1) return { kind: 'only', i, n: l[0], join: NEAR[i].some(j => val[j] === l[0]), because: [{ why: 'near', cells: NEAR[i].filter(j => val[j]) }] };
    can.set(i, l);
  }
  if (deep < 2) return null;
  for (const b of open) {
    const far = reached(val, B, b.cells, b.n), shut = new Uint8Array(ALL), via = [];
    for (const i of far) if (!val[i]) { const w = trouble(val, B, i, b.n); if (w) { shut[i] = 1; via.push({ cells: [i], why: w.why }); } }
    if (!via.length) continue; const left = reached(val, B, b.cells, b.n, shut), m = needs(val, B, b, left, shut);
    if (m) return { kind: 'bar', n: b.n, rest: b.n - b.cells.length, because: [{ why: 'bed', cells: b.cells }], ...m, via };
  }
  for (const [i, l] of [...can].sort((a, b) => a[1].length - b[1].length)) {
    const no = [], left = [];
    for (const n of l) { const w = trouble(val, B, i, n); if (w) no.push({ n, ...w }); else { left.push(n); if (left.length > 1) break; } }
    if (left.length === 1) return { kind: 'if', i, n: left[0], join: NEAR[i].some(j => val[j] === left[0]), tried: no.map(w => w.n), because: no.map(w => ({ why: w.why, cells: w.cells })) };
  }
  return null;
}
// The square bed b cannot do without: with it closed as well there is no room for all of the bed. far: what it can reach now.
function needs(val, B, b, far, shut) {
  if (far.length < b.n) return null;
  for (const i of far) if (!val[i]) { shut[i] = 1; const room = reach(val, B, b.cells, b.n, shut, b.n); shut[i] = 0; if (room < b.n) return { i, room }; }
  return null;
}
// What goes wrong when n is put on the empty square i: a bed that has no room any more, or an empty square where nothing fits. null when nothing
// does. Asked only once no bed is left with a square it cannot do without (must), so only beds of n itself can come short.
function trouble(val, B, i, n) {
  const mine = [i], id = B.id.slice(), beds = B.beds.slice(), k = beds.length; val[i] = n;
  for (const j of NEAR[i]) if (val[j] === n && id[j] !== k) { const c = beds[id[j]].cells; mine.push(...c); beds[id[j]] = { n: 0, cells: [] }; for (const q of c) id[q] = k; }
  id[i] = k; beds.push({ n, cells: mine }); const B2 = { id, beds }; let out = null;
  for (const b of beds) if (b.n === n && b.cells.length < n && reach(val, B2, b.cells, n, null, n) < n) { out = { why: 'bed', cells: b.cells }; break; }
  if (!out) for (const j of new Set(mine.flatMap(q => NEAR[q]))) if (!val[j] && !NUMS.some(m => stands(val, B2, j, m))) { out = { why: 'square', cells: [j] }; break; }
  val[i] = 0; return out;
}
// Can it be finished with those steps alone? If so its answer is also the only one. till: enough when this square is found again.
export function opens(board, start, deep = 0, till = -1) { const val = start.slice(); let s; while ((s = nextStep(board, val, deep))) { val[s.i] = s.n; if (s.i === till) return true; } return val.every(Boolean); }

/* ---------- making one ---------- */
// A garden laid out at random: always the empty square with the fewest empty neighbours first, a bed grown from it square by square, never beside
// one of its own size. null when it comes to a corner where nothing fits.
function layout(sizes, rnd) {
  const val = new Array(ALL).fill(0), total = sizes.reduce((a, b) => a + b, 0);
  for (;;) {
    let from = -1, few = 9;
    for (const i of mix([...val.keys()].filter(j => !val[j]), rnd)) { const f = NEAR[i].filter(j => !val[j]).length; if (f < few) { few = f; from = i; } }
    if (from < 0) return val;
    let done = false;
    for (let t = 0; t < 14 && !done; t++) {
      let r = rnd() * total, n = 1; while (n < sizes.length && (r -= sizes[n - 1]) > 0) n++;
      const fits = i => !val[i] && !NEAR[i].some(j => val[j] === n); if (!fits(from)) continue;
      const bed = [from]; while (bed.length < n) { const edge = [...new Set(bed.flatMap(i => NEAR[i]))].filter(i => !bed.includes(i) && fits(i)); if (!edge.length) break; bed.push(edge[Math.floor(rnd() * edge.length)]); }
      if (bed.length === n) { for (const i of bed) val[i] = n; done = true; }
    }
    if (!done) return null;
  }
}
export const WAY = 1;
export function* making(level, no) {
  const L = LEVELS[level] || LEVELS.easy, rnd = dice((no >>> 0) * 5987 + 41 + 104711 * Object.keys(LEVELS).indexOf(level));
  let spare = null;
  for (let turn = 0; ; turn++) {
    let answer = null; while (!answer) { answer = layout(L.sizes, rnd); yield; }
    const printed = answer.slice(); let left = ALL;
    for (const i of mix([...answer.keys()], rnd)) { if (left <= L.printed) break; const n = printed[i]; printed[i] = 0; if (opens(null, printed, L.deep, i)) left--; else printed[i] = n; yield; }
    const board = { level, no, answer, printed };
    // a garden of a higher level is one the steps of the level below do not finish; after a good many tries the nearest will do
    const own = !L.deep || !opens(null, printed, L.deep - 1);
    if (!opens(null, printed, L.deep)) continue;
    if (left <= L.printed && own) return board;
    const off = left - Math.min(left, L.printed) + (own ? 0 : 4); if (!spare || off < spare.off) spare = { off, board };
    if (turn > 40) return spare.board;
  }
}
export function makeBoard(level, no) { const it = making(level, no); for (;;) { const r = it.next(); if (r.done) return r.value; } }

// Squares that break the rule as the garden stands: a bed that is too large, or one closed in on every side before it is full.
const state = b => (b.cells.length > b.n ? 'big' : b.cells.length === b.n ? 'full' : 'open');
export function clashes(board, val) {
  const bad = new Set();
  for (const b of bedsOf(val).beds) if (state(b) === 'big' || (state(b) === 'open' && !b.cells.some(i => NEAR[i].some(j => !val[j])))) b.cells.forEach(i => bad.add(i));
  return bad;
}
// What is wrong in the garden, as in tatami.js: [{ why: 'big' | 'small', n, many: how many squares it has, cells }], the largest slips first.
export function faults(board, val) {
  const bad = clashes(board, val);
  return bedsOf(val).beds.filter(b => bad.has(b.cells[0])).map(b => ({ why: state(b) === 'big' ? 'big' : 'small', n: b.n, many: b.cells.length, cells: b.cells })).sort((a, b) => Math.abs(b.many - b.n) - Math.abs(a.many - a.n));
}
// The groups that light up when they are complete: beds that have all their squares. They come from what she has put down, not from the answer, so
// nothing is given away: a bed of the wrong shape is full as well.
export const groups = (board, val) => (val ? bedsOf(val).beds.filter(b => state(b) === 'full').map(b => b.cells) : []);
export const finished = (board, val) => val.every(Boolean) && !clashes(board, val).size;
