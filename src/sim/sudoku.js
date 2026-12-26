// Sudoku: the puzzle itself. No page, no clock, no storage in here.
// A tray is 9 by 9, in nine boxes of 3 by 3. One rule, three times: a row, a column and a box each hold
// 1 to 9, once. makeBoard(level, no) always gives the same tray for the same number, on every phone.
//
// How hard a tray is: how many numbers are printed on it, and which steps it asks for. Every tray can be
// finished with the steps of its level alone, one certain square after another, so there is never a guess
// to make and its answer is the only one.
import { dice, mix } from './tatami.js';

export const N = 9, ALL = 81, NUMS = [1, 2, 3, 4, 5, 6, 7, 8, 9], EACH = 9;
export const rowOf = i => (i / 9) | 0, colOf = i => i % 9, boxOf = i => 3 * ((i / 27) | 0) + ((i % 9) / 3 | 0);
const cells = f => Array.from({ length: 9 }, (_, k) => Array.from({ length: ALL }, (_, i) => i).filter(i => f(i) === k));
const ROWS = cells(rowOf), COLS = cells(colOf), BOXES = cells(boxOf);
const UNITS = [...BOXES.map(c => ({ kind: 'box', cells: c })), ...ROWS.map(c => ({ kind: 'row', cells: c })), ...COLS.map(c => ({ kind: 'col', cells: c }))];
const LINES = UNITS.slice(9);
const PEERS = Array.from({ length: ALL }, (_, i) => [...new Set([...BOXES[boxOf(i)], ...ROWS[rowOf(i)], ...COLS[colOf(i)]])].filter(j => j !== i));
const bit = n => 1 << (n - 1), bits = m => { let c = 0; for (; m; m &= m - 1) c++; return c; }, lowest = m => 32 - Math.clz32(m & -m);
const nums = m => NUMS.filter(n => m & bit(n));

// printed: numbers on the tray at the start (about: they leave in pairs, so it is often one more, and three more at worst). deep: 0 = looking through one box (and the last gap of a line),
// 1 = also looking along a row or column and counting out one square, 2 = also what two squares say about the rest.
// The order is the order of the buttons; ids are kept in saves (store.js, S.cleared), so add, never rename.
export const LEVELS = {
  easy: { name: 'Easy', printed: 40, deep: 0 },
  medium: { name: 'Medium', printed: 32, deep: 1 },
  hard: { name: 'Hard', printed: 27, deep: 2 },
};

const kindOf = (i, j) => (boxOf(i) === boxOf(j) ? 'box' : rowOf(i) === rowOf(j) ? 'row' : 'col');
// Why number n cannot stand on square i: null when it can, else { why, cells }.
export function blocked(board, val, i, n) {
  const j = PEERS[i].find(k => val[k] === n);
  return j === undefined ? null : { why: kindOf(i, j), cells: [j] };
}
// What the three rules leave for every empty square, as bits.
function open(val) {
  const row = new Int32Array(9), col = new Int32Array(9), box = new Int32Array(9), cand = new Int32Array(ALL);
  for (let i = 0; i < ALL; i++) if (val[i]) { const b = bit(val[i]); row[rowOf(i)] |= b; col[colOf(i)] |= b; box[boxOf(i)] |= b; }
  for (let i = 0; i < ALL; i++) if (!val[i]) cand[i] = 511 & ~(row[rowOf(i)] | col[colOf(i)] | box[boxOf(i)]);
  return cand;
}
// The numbers that can still stand on an empty square, as bits: what a careful player would pencil in.
export const pencil = (board, val, i) => (val[i] ? 0 : open(val)[i]);

// The squares that hold n and keep it off the others of a group: what a hint shows in purple.
function keepers(val, group, i, n) {
  const seen = new Map();
  for (const j of group) if (j !== i && !val[j]) { const k = PEERS[j].find(p => val[p] === n); if (k !== undefined && !seen.has(k)) seen.set(k, { why: kindOf(j, k), cells: [k] }); }
  return [...seen.values()];
}
// One number with one place left in a group, by the candidates given. The plainest first: the group with the fewest gaps.
function hidden(val, cand, groups) {
  let best = null;
  for (const u of groups) {
    const gaps = u.cells.filter(i => !val[i]); if (!gaps.length || (best && gaps.length >= best.gaps)) continue;
    for (const n of NUMS) {
      const b = bit(n), at = gaps.filter(i => cand[i] & b);
      if (at.length === 1 && !u.cells.some(i => val[i] === n)) { best = { u, i: at[0], n, gaps: gaps.length }; break; }
    }
  }
  return best;
}
// What two squares say about the rest, one finding at a time:
//   point  in a box a number fits only along one line, so it leaves the rest of that line
//   claim  in a line a number fits only inside one box, so it leaves the rest of that box
//   pair   two squares of a group share the same two numbers, so nobody else in the group has them
// { kind, ns, cells: the squares that say it, from: the squares that lose the numbers, unit }
function finding(val, cand) {
  for (const box of BOXES) for (const n of NUMS) {
    const b = bit(n), at = box.filter(i => cand[i] & b); if (at.length < 2) continue;
    for (const [f, lines, kind] of [[rowOf, ROWS, 'row'], [colOf, COLS, 'col']]) {
      if (!at.every(i => f(i) === f(at[0]))) continue;
      const line = lines[f(at[0])], from = line.filter(i => !at.includes(i) && cand[i] & b);
      if (from.length) return { kind: 'point', ns: [n], cells: at, from, unit: line, line: kind };
    }
  }
  for (const u of LINES) for (const n of NUMS) {
    const b = bit(n), at = u.cells.filter(i => cand[i] & b); if (at.length < 2 || !at.every(i => boxOf(i) === boxOf(at[0]))) continue;
    const box = BOXES[boxOf(at[0])], from = box.filter(i => !at.includes(i) && cand[i] & b);
    if (from.length) return { kind: 'claim', ns: [n], cells: at, from, unit: box, line: u.kind };
  }
  for (const u of UNITS) {
    const two = u.cells.filter(i => bits(cand[i]) === 2);
    for (let a = 0; a < two.length; a++) for (let c = a + 1; c < two.length; c++) {
      if (cand[two[a]] !== cand[two[c]]) continue;
      const m = cand[two[a]], from = u.cells.filter(i => i !== two[a] && i !== two[c] && cand[i] & m);
      if (from.length) return { kind: 'pair', ns: nums(m), cells: [two[a], two[c]], from, unit: u.cells, line: u.kind };
    }
  }
  return null;
}

// The next certain square, using only what an eye can see, plainest first.
//   last   a row, a column or a box has one gap, so its number is known
//   box    a number the box still needs has one square left to stand on
// and from Medium on (deep 1):
//   line   the same along a row or a column
//   only   every other number is ruled out on this square
// and on a hard tray (deep 2):
//   deep   one of those, once two squares have said something about the rest (`via`: what they said)
// { kind, i, n, mat: the squares to frame, because: [{ why, cells }], line, via }
export function nextStep(board, val, deep = 0) {
  const cand = open(val);
  for (const u of UNITS) { const gaps = u.cells.filter(i => !val[i]); if (gaps.length === 1 && cand[gaps[0]]) return { kind: 'last', i: gaps[0], n: lowest(cand[gaps[0]]), mat: u.cells, line: u.kind, because: [] }; }
  const single = (c, via) => {
    const groups = deep ? UNITS : UNITS.slice(0, 9), h = hidden(val, c, groups);
    if (h) return { kind: via ? 'deep' : h.u.kind === 'box' ? 'box' : 'line', i: h.i, n: h.n, mat: h.u.cells, line: h.u.kind, because: keepers(val, h.u.cells, h.i, h.n), via };
    if (!deep) return null;
    for (let i = 0; i < ALL; i++) if (!val[i] && bits(c[i]) === 1) {
      const n = lowest(c[i]);
      return { kind: via ? 'deep' : 'only', i, n, mat: [i], line: 'cell', because: NUMS.filter(m => m !== n).map(m => blocked(board, val, i, m)).filter(Boolean), via };
    }
    return null;
  };
  const plain = single(cand); if (plain || deep < 2) return plain;
  const said = [];
  for (let round = 0; round < 60; round++) {
    const f = finding(val, cand); if (!f) return null;
    const m = f.ns.reduce((a, n) => a | bit(n), 0); for (const i of f.from) cand[i] &= ~m;
    said.push(f);
    const s = single(cand, said);
    if (s) {   // only what was said about this square or this group is worth telling
      const touches = f2 => f2.from.some(i => (s.line === 'cell' ? i === s.i : s.mat.includes(i) && f2.ns.includes(s.n)));
      s.via = said.filter(touches); if (!s.via.length) s.via = [said.at(-1)];
      return s;
    }
  }
  return null;
}
// Can it be finished with those steps alone? If so its answer is also the only one.
export function opens(board, start, deep = 0) { const val = start.slice(); let s; while ((s = nextStep(board, val, deep))) val[s.i] = s.n; return val.every(Boolean); }

// A full tray that keeps the rule: the squares with the fewest choices first.
function fill(rnd) {
  const val = new Array(ALL).fill(0);
  const go = () => {
    const cand = open(val); let best = -1, n = 10;
    for (let i = 0; i < ALL; i++) if (!val[i]) { const c = bits(cand[i]); if (c < n) { best = i; n = c; if (c < 2) break; } }
    if (best < 0) return true;
    for (const v of mix(nums(cand[best]), rnd)) { val[best] = v; if (go()) return true; val[best] = 0; }
    return false;
  };
  go(); return val;
}

// { level, no, answer, printed }. Numbers are taken away two at a time, for as long as the steps of the level still finish the tray:
// each with its opposite across the middle, or in the mirror, up and down, or over a corner, so that the printed ones lie in another
// pattern from tray to tray. In small steps, as in tatami.js. way 1: always across the middle, as every board before 26 Dec 2026.
export const WAY = 2;
const ACROSS = [i => 80 - i, i => 9 * rowOf(i) + 8 - colOf(i), i => 9 * (8 - rowOf(i)) + colOf(i), i => 9 * colOf(i) + rowOf(i), i => 80 - 9 * colOf(i) - rowOf(i)];
export function* making(level, no, way = WAY) {
  const L = LEVELS[level] || LEVELS.easy, rnd = dice((no >>> 0) * 6151 + 29 + 104723 * Object.keys(LEVELS).indexOf(level));
  let spare = null; const other = way === 1 ? ACROSS[0] : ACROSS[Math.floor(rnd() * ACROSS.length)], firsts = [...new Array(ALL).keys()].filter(i => i <= other(i));
  for (let round = 0; ; round++) {
    const answer = fill(rnd), printed = answer.slice(); let left = ALL; yield;
    for (const i of mix(firsts, rnd)) {
      if (left <= L.printed) break;
      const j = other(i), a = printed[i], b = printed[j]; printed[i] = printed[j] = 0;
      if (opens(null, printed, L.deep)) left -= i === j ? 1 : 2; else { printed[i] = a; printed[j] = b; }
      yield;
    }
    const board = { level, no, answer, printed };
    // a tray of a higher level is one the steps of the level below do not finish; after a good many tries the nearest will do
    const own = !L.deep || !opens(null, printed, L.deep - 1);
    if (left <= L.printed + 1 && own) return board;
    if (left <= L.printed + 3 && (!spare || own)) spare = board;
    if (round > 24 && spare) return spare;
  }
}
export function makeBoard(level, no, way = WAY) { const it = making(level, no, way); for (;;) { const r = it.next(); if (r.done) return r.value; } }

// Squares that break the rule as the tray stands.
export function clashes(board, val) {
  const bad = new Set();
  for (let i = 0; i < ALL; i++) if (val[i]) for (const j of PEERS[i]) if (val[j] === val[i]) { bad.add(i); bad.add(j); }
  return bad;
}
// What is wrong on the tray, as in tatami.js: rows and columns first, then boxes.
export function faults(board, val) {
  const out = [], seen = { row: 0, col: 0, box: 0 };
  for (const u of [...LINES, ...UNITS.slice(0, 9)]) { const at = ++seen[u.kind]; for (const n of NUMS) { const cells = u.cells.filter(i => val[i] === n); if (cells.length > 1) out.push({ why: u.kind, at, n, many: cells.length, cells }); } }
  return out;
}
// The groups that light up when they are complete: the nine boxes.
export const groups = () => BOXES;
export const finished = (board, val) => val.every(Boolean) && !clashes(board, val).size;
