// The puzzle room: tatami, sudoku and fillomino (src/sim/tatami.js, sudoku.js, fillomino.js), what a cleared board brings (core/store.js),
// and her popularity in things one can picture (sim/popularity.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as tatami from '../src/sim/tatami.js';
import * as sudoku from '../src/sim/sudoku.js';
import * as fillomino from '../src/sim/fillomino.js';
import { boardFocus, boardDays } from '../src/sim/puzzle-pay.js';
import { boardGift, boardFee, usualDay } from '../src/sim/economy.js';
import { S, replaceState, migrate, clearedBoard, boardsCleared, jogged, timedShift, playedAt } from '../src/core/store.js';
import { RUN, SHIFT, TOP, addTime, allPlayed, allTimes, clock, each, longest, spoken, stretch } from '../src/sim/times.js';
import { covers } from '../src/core/autosave.js';
import { REACHED, reached, followers, popularity } from '../src/sim/popularity.js';
import { popularityRows } from '../src/ui/popularity-words.js';
import { PILLARS } from '../src/content/pillars.js';

// How many answers a board has, counted by a second, plain solver that shares nothing with the makers: 2 means "more than one".
function answersTatami(b) {
  const v = b.printed.slice(); let count = 0;
  const fits = (i, n) => { const r = i >> 3, c = i & 7; let inRow = 0, inCol = 0;
    if (b.mats[b.mat[i]].some(j => v[j] === n)) return false;
    for (let x = 0; x < 8; x++) { inRow += v[r * 8 + x] === n; inCol += v[x * 8 + c] === n; }
    return inRow < 2 && inCol < 2 && !((r && v[i - 8] === n) || (r < 7 && v[i + 8] === n) || (c && v[i - 1] === n) || (c < 7 && v[i + 1] === n)); };
  const go = () => { if (count > 1) return; let at = -1, can = null;
    for (let i = 0; i < 64; i++) if (!v[i]) { const o = [1, 2, 3, 4].filter(n => fits(i, n)); if (!can || o.length < can.length) { at = i; can = o; } }
    if (at < 0) { count++; return; } for (const n of can) { v[at] = n; go(); v[at] = 0; } };
  go(); return count;
}
function answersSudoku(b) {
  const v = b.printed.slice(); let count = 0;
  const fits = (i, n) => { const r = Math.floor(i / 9), c = i % 9, br = r - r % 3, bc = c - c % 3;
    for (let x = 0; x < 9; x++) if (v[r * 9 + x] === n || v[x * 9 + c] === n) return false;
    for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) if (v[(br + y) * 9 + bc + x] === n) return false;
    return true; };
  const go = () => { if (count > 1) return; let at = -1, can = null;
    for (let i = 0; i < 81; i++) if (!v[i]) { const o = []; for (let n = 1; n <= 9; n++) if (fits(i, n)) o.push(n); if (!can || o.length < can.length) { at = i; can = o; if (o.length < 2) break; } }
    if (at < 0) { count++; return; } for (const n of can) { v[at] = n; go(); v[at] = 0; } };
  go(); return count;
}
// Beds are grown one square at a time: each time this square is in, or it is not.
function answersFillomino(b) {
  const v = b.printed.slice(), not = v.map(() => new Set()); let count = 0;
  const near = i => [i > 7 && i - 8, i < 56 && i + 8, i % 8 > 0 && i - 1, i % 8 < 7 && i + 1].filter(x => x !== false);
  const go = () => {
    if (count > 1) return; const seen = new Set(); let pick = null, empty = -1;
    for (let i = 0; i < 64; i++) {
      if (!v[i]) { if (empty < 0) empty = i; continue; } if (seen.has(i)) continue;
      const bed = new Set([i]); for (const x of bed) for (const j of near(x)) if (v[j] === v[i]) bed.add(j); bed.forEach(x => seen.add(x));
      if (bed.size > v[i]) return; if (bed.size === v[i]) continue;
      const out = [...new Set([...bed].flatMap(near))].filter(j => !v[j] && !not[j].has(v[i])); if (!out.length) return;
      if (!pick || out.length < pick.out.length) pick = { n: v[i], out };
    }
    if (pick) { const x = pick.out[0]; v[x] = pick.n; go(); v[x] = 0; not[x].add(pick.n); go(); not[x].delete(pick.n); return; }
    if (empty < 0) { count++; return; }
    for (let n = 1; n <= 9; n++) if (!not[empty].has(n)) { v[empty] = n; go(); v[empty] = 0; }
  };
  go(); return count;
}

for (const [name, G, answers] of [['tatami', tatami, answersTatami], ['sudoku', sudoku, answersSudoku], ['fillomino', fillomino, answersFillomino]]) {
  test(`${name}: every board has one answer, and her own hints reach it without a guess`, () => {
    assert.deepEqual(Object.keys(G.LEVELS), ['easy', 'medium', 'hard']);
    let was = Infinity;
    for (const [level, L] of Object.entries(G.LEVELS)) {
      assert.ok(L.name && L.printed < was, `${level} prints fewer numbers than the level before`); was = L.printed;
      for (let no = 1; no <= 6; no++) {
        const b = G.makeBoard(level, no), printed = b.printed.filter(Boolean).length, where = `${name} ${level} ${no}`;
        assert.equal(b.printed.length, G.ALL, where); assert.ok(printed <= L.printed + (name === 'sudoku' ? 3 : 0) && printed >= L.printed - 2, `${where}: ${printed} printed`);
        b.printed.forEach((n, i) => { if (n) assert.equal(n, b.answer[i], where); });
        assert.equal(answers(b), 1, `${where} has one answer`);
        assert.ok(G.finished(b, b.answer) && !G.clashes(b, b.answer).size, where); assert.ok(!G.finished(b, b.printed), where);
        // the same number gives the same board on every phone
        assert.deepEqual(G.makeBoard(level, no).printed, b.printed, where);
        // hint after hint to the end: each one true, none of them a guess, and no step from a harder level than this one
        const v = b.printed.slice(); let s, steps = 0;
        while ((s = G.nextStep(b, v, L.deep))) { assert.equal(s.n, b.answer[s.i], `${where}: hint ${steps + 1}`); assert.ok(!v[s.i] && !G.blocked(b, v, s.i, s.n), where); assert.ok(G.pencil(b, v, s.i) & 1 << (s.n - 1), where); v[s.i] = s.n; steps++; }
        assert.ok(v.every(Boolean), `${where} opens with its own hints`); assert.equal(steps, G.ALL - printed);
      }
    }
    // a number where it may not stand is said to be blocked, and shows as a clash if it is put there all the same
    const b = G.makeBoard('easy', 1), v = b.printed.slice(), [free, wrong] = [...v.keys()].filter(i => !v[i]).flatMap(i => G.NUMS.map(n => [i, n])).find(([i, n]) => { const x = G.blocked(b, v, i, n); return x && x.why !== 'small'; });
    assert.ok(wrong && G.blocked(b, v, free, wrong).why); v[free] = wrong; assert.ok(G.clashes(b, v).has(free));
  });
}

// Ejak, 26 Dec 2026: "at least make 50 unique boards on each level and randomize its arrangement so it's not boring".
const TURNS = Array.from({ length: 8 }, (_, k) => i => { let r = i >> 3, c = i & 7; if (k & 4) c = 7 - c; for (let q = 0; q < (k & 3); q++) [r, c] = [c, 7 - r]; return r * 8 + c; });
const lies = mats => TURNS.map(f => mats.map(m => m.map(f).sort((a, b) => a - b).join('-')).sort().join('|')).sort()[0];      // how the mats lie, the same for a floor that is only turned or mirrored
test('no two boards are alike: the first sixty of a level lie in sixty ways, and the numbers never come back', () => {
  for (const level of Object.keys(tatami.LEVELS)) {
    const floors = new Set(), answers = new Set(); let square = 0;
    for (let no = 1; no <= 60; no++) { const b = tatami.makeBoard(level, no); floors.add(lies(b.mats)); answers.add(b.answer.join('')); const s = b.mats.filter(m => m[3] - m[0] === 9).length; square += s; assert.ok(s > 1 && s < 10, `${level} ${no}: ${s} square mats`); assert.deepEqual(b.mats.flat().sort((x, y) => x - y), [...Array(64).keys()]); }
    assert.equal(floors.size, 60, level); assert.equal(answers.size, 60, level); assert.ok(square > 200);
  }
  for (const level of ['easy', 'medium']) { const seen = new Set(), signs = new Set(); for (let no = 1; no <= 60; no++) { const b = sudoku.makeBoard(level, no); seen.add(b.answer.join('')); signs.add(b.printed.map(n => (n ? 'x' : '.')).join('')); } assert.equal(seen.size, 60); assert.equal(signs.size, 60); }
  for (const level of ['easy', 'medium']) { const seen = new Set(); for (let no = 1; no <= 60; no++) seen.add(fillomino.makeBoard(level, no).answer.join('')); assert.equal(seen.size, 60, `fillomino ${level}`); }
  // every floor has its own number, and the count of them is right: the last one is there and the next begins again
  assert.notDeepEqual(tatami.floorAt(0).mats, tatami.floorAt(tatami.FLOORS - 1).mats); assert.deepEqual(tatami.floorAt(tatami.FLOORS).mats, tatami.floorAt(0).mats); assert.ok(tatami.floorAt(tatami.FLOORS - 1).mats.every(m => m[3] - m[0] === 9), 'the last is all square mats');
});
test('a board begun before 26 Dec 2026 comes back as she left it', () => {
  assert.equal(tatami.makeBoard('easy', 3, 1).printed.join(''), '1320304000314000301030000302021301000430042340130042100400000400'); assert.equal(sudoku.makeBoard('easy', 1, 1).printed.join(''), '400003000501790003600402091064000010275319864010000350890507006100028709000900005');
});
test('a full board that is not right is told what is wrong and where', () => {
  // the board Ejak took for the last one: two numbers had changed places
  const b = tatami.makeBoard('easy', 3, 1), v = b.answer.slice(); assert.deepEqual(tatami.faults(b, v), []); [v[15], v[39]] = [v[39], v[15]]; const f = tatami.faults(b, v);
  assert.ok(v.every(Boolean) && !tatami.finished(b, v)); assert.deepEqual(f.map(x => [x.why, x.at, x.n, x.many]), [['row', 2, 4, 3], ['row', 5, 1, 3]]); assert.deepEqual(new Set(f.flatMap(x => x.cells)), tatami.clashes(b, v));
  const s = sudoku.makeBoard('easy', 1), w = s.answer.slice(), k = w.findIndex((n, i) => i > 0 && i < 9 && n !== w[0]); [w[0], w[k]] = [w[k], w[0]]; const g = sudoku.faults(s, w);
  assert.ok(g.length && g[0].why === 'col' && g[0].at === 1 && g[0].many === 2); assert.deepEqual(new Set(g.flatMap(x => x.cells)), sudoku.clashes(s, w)); assert.deepEqual(sudoku.faults(s, s.answer), []);
  // a mat with the same number twice, and two that touch over an edge
  const m = b.answer.slice(); m[b.mats[0][1]] = m[b.mats[0][0]]; assert.ok(tatami.faults(b, m).some(x => x.why === 'mat'));
});

test('a garden: beds of the same size never touch, none is larger than its level says, and what is wrong is told', () => {
  for (const [level, L] of Object.entries(fillomino.LEVELS)) for (let no = 1; no <= 4; no++) {
    const b = fillomino.makeBoard(level, no), beds = fillomino.bedsOf(b.answer).beds; assert.equal(fillomino.most(level), L.sizes.length);
    for (const x of beds) assert.ok(x.cells.length === x.n && x.n <= fillomino.most(level), `${level} ${no}`);
    assert.deepEqual(new Set(fillomino.groups(b, b.answer).map(g => g.length)), new Set(beds.map(x => x.n)));
  }
  const b = fillomino.makeBoard('easy', 1), v = b.answer.slice(); assert.deepEqual(fillomino.faults(b, v), []);
  // one square of a bed takes the number beside it: a bed too large, or two that are too small
  const i = v.findIndex((n, j) => !b.printed[j] && n > 1), n = [i - 8, i + 8, i % 8 ? i - 1 : -1, i % 8 < 7 ? i + 1 : -1].map(j => v[j]).find(x => x && x !== v[i]); v[i] = n;
  const f = fillomino.faults(b, v); assert.ok(f.some(x => x.why === 'big' && x.n === n && x.many > n) && f.some(x => x.why === 'small')); assert.deepEqual(new Set(f.flatMap(x => x.cells)), fillomino.clashes(b, v)); assert.ok(!fillomino.finished(b, v));
  // what lights up as a full bed is what she has put down, so nothing of the answer shows before
  for (const g of fillomino.groups(b, b.printed)) assert.ok(g.every(j => b.printed[j] === g.length));
  // notes stay within what the level can have
  for (const [level, top] of [['easy', 5], ['medium', 6], ['hard', 8]]) { const c = fillomino.makeBoard(level, 2); for (let j = 0; j < 64; j++) assert.ok(fillomino.pencil(c, c.printed, j) < 1 << top); }
});

test('a cleared board is counted, clears her head and pays the Foundation, and a save from before knows none', () => {
  replaceState({ v: 5, coins: 100, purse: 7, focus: 50, levels: { rnd: 2, commercial: 1 } });
  assert.deepEqual(S.cleared, {}); assert.equal(boardsCleared('tatami'), 0);
  const day = usualDay(S.levels), a = clearedBoard('tatami', 'easy');
  assert.deepEqual(a, { focus: boardFocus('tatami', 'easy'), coins: boardGift(S.levels, 'tatami', 'easy'), purse: boardFee(3, 0, 'tatami', 'easy'), place: 0 }); assert.equal(S.coins, 100 + a.coins); assert.ok(a.purse > 0); assert.equal(S.purse, 7 + a.purse); assert.equal(S.focus, 50 + boardFocus('tatami', 'easy'));
  const b = clearedBoard('tatami', 'hard'), c = clearedBoard('sudoku', 'medium'); clearedBoard('tatami', 'easy');
  assert.ok(c.coins > b.coins && b.coins > a.coins && Math.abs(c.coins / day - boardDays('sudoku', 'medium')) < .06);
  assert.deepEqual(S.cleared, { 'tatami:easy': 2, 'tatami:hard': 1, 'sudoku:medium': 1 });
  assert.equal(boardsCleared('tatami'), 3); assert.equal(boardsCleared('tatami', 'easy'), 2); assert.equal(boardsCleared('sudoku'), 1); assert.equal(boardsCleared('sudoku', 'hard'), 0);
  clearedBoard('fillomino', 'easy'); assert.equal(S.cleared['fillomino:easy'], 1); assert.equal(boardsCleared('fillomino'), 1); delete S.cleared['fillomino:easy'];
  // her focus never passes 100, and the board still counts and pays
  replaceState({ v: 5, focus: 97, cleared: S.cleared }); const d = clearedBoard('sudoku', 'hard');
  assert.equal(S.focus, 100); assert.equal(d.focus, 3); assert.ok(d.coins > 0); assert.equal(boardsCleared('sudoku'), 2);
  // nonsense in a save is dropped, whole numbers are kept
  replaceState({ v: 5, cleared: { 'tatami:easy': 3.7, 'sudoku:hard': -2, x: 'many', y: null } }); assert.deepEqual(S.cleared, { 'tatami:easy': 3 });
  // the further of two games has cleared at least as many boards of every kind
  const far = { shifts: 2, cleared: { 'tatami:easy': 2, 'sudoku:hard': 1 } };
  assert.ok(covers(far, { shifts: 2, cleared: { 'tatami:easy': 2 } })); assert.ok(covers(far, { shifts: 2 })); assert.ok(!covers(far, { shifts: 2, cleared: { 'tatami:easy': 3 } })); assert.ok(!covers({ shifts: 2 }, far));
});

// A number as the ladders write it: 1,000 · 2.5 million · 1.5 billion.
const written = n => (n >= 1e9 ? `${n / 1e9} billion` : n >= 1e6 ? `${n / 1e6} million` : n.toLocaleString('en-GB'));
test('her popularity in things one can picture says what her own ladders say', () => {
  for (const [id, list] of Object.entries(REACHED)) {
    const p = PILLARS.find(x => x.id === id); assert.ok(p && list.length === p.levels.length, id);
    list.forEach((n, i) => {
      const stage = p.levels[i].stage, where = `${id} level ${i + 1}: "${stage}"`;
      if (i) assert.ok(n >= list[i - 1], where);
      if (n) assert.match(stage, new RegExp(`(^|[^\\d,.])${written(n).replace('.', '\\.')}(?![\\d,.]*\\d)`), where); else assert.ok(!/^\d/.test(stage), where);
      assert.equal(reached({ [id]: i + 1 }, id), n);
    });
    assert.equal(reached({}, id), 0); assert.equal(reached({ [id]: 99 }, id), list.at(-1));
  }
  // followers: none before anyone knows her, fewer than those who know her, more as her name grows, never past everybody
  assert.equal(followers(0), 0); assert.equal(followers(9), 0);
  let was = 0; for (const known of [10, 600, 5e4, 2e6, 9e7, 8.25e9]) { const f = followers(known); assert.ok(f > was && f < known / 4, `${known}: ${f}`); was = f; }
  // the journal leaves out what she has not begun, and writes the rest in words
  assert.deepEqual(popularityRows(0, {}), []);
  const rows = popularityRows(213120, { rnd: 4, clinical: 3, cmc: 3, regulatory: 3, commercial: 4, supply: 3, lnd: 3, medaffairs: 4 });
  assert.deepEqual(rows.map(r => r[0]), ['Followers on Instagram', 'Patients she looks after', 'Students sponsored and trained', 'Patients in her trials', 'Doses her plants make in a year']);
  assert.equal(popularity(1e6, { rnd: 15, lnd: 15, medaffairs: 15, clinical: 15, regulatory: 15, cmc: 15 }).length, 7);
  assert.ok(popularityRows(8.25e9, { rnd: 15, lnd: 15, medaffairs: 15, clinical: 15, regulatory: 15, cmc: 15 }).every(r => r[0] && /\d/.test(r[1])));
});

test('a board that was timed joins the ten best; one without a hint stands before every one that had one', () => {
  replaceState({ v: 5 }); assert.deepEqual(S.times, {});
  assert.equal(clearedBoard('sudoku', 'easy').place, 0); assert.deepEqual(S.times, {});   // no time known: none is made up
  assert.equal(clearedBoard('sudoku', 'easy', { ms: 400000, hints: 0, no: 2 }).place, 1);
  assert.equal(clearedBoard('sudoku', 'easy', { ms: 90000, hints: 3, no: 3 }).place, 2);
  assert.equal(clearedBoard('sudoku', 'easy', { ms: 300000, hints: 0, no: 4 }).place, 1);
  const r = S.times['sudoku:easy']; assert.deepEqual(r.best.map(b => b.no), [4, 2, 3]); assert.equal(r.n, 3); assert.equal(r.ms, 790000); assert.equal(boardsCleared('sudoku', 'easy'), 4);
  let rec; for (let i = 1; i <= 14; i++) rec = addTime(rec, { ms: (20 - i) * 1000, no: i, on: i }).rec;
  assert.equal(rec.best.length, TOP); assert.equal(rec.n, 14); assert.deepEqual(rec.best.map(b => b.no), [14, 13, 12, 11, 10, 9, 8, 7, 6, 5]);
  assert.equal(addTime(rec, { ms: 99000 }).place, 0); assert.equal(addTime(rec, { ms: 1, hints: 1 }).place, 0);
  clearedBoard('sudoku', 'hard', { ms: 10000, no: 1 }); assert.deepEqual(allTimes(S.times, 'sudoku'), { n: 4, ms: 800000 }); assert.deepEqual(allTimes(S.times, 'tatami'), { n: 0, ms: 0 });
});

test('the times stay in the save: a damaged line falls out alone, a later game or level stays, and two phones are compared by them', () => {
  assert.deepEqual(migrate({ v: 5, coins: 7 }).times, {}); assert.deepEqual(migrate({ v: 5, times: 'no' }).times, {}); assert.deepEqual(migrate({ v: 5, times: [1] }).times, {});
  const b = (ms, o = {}) => ({ ms, hints: 0, no: 1, on: 5, ...o });
  const t = migrate({ v: 5, times: { 'tatami:easy': { n: 4, ms: 9000, best: [b(3000), null, b('x'), b(-4), b(2000, { hints: 'two', moves: 9 })], later: 1 }, 'kakuro:expert': { n: 1, ms: 50, best: [b(50)] }, 'sudoku:easy': { n: 0, best: [] }, bad: 7 } }).times;
  assert.deepEqual(Object.keys(t), ['tatami:easy', 'kakuro:expert']); assert.deepEqual(t['tatami:easy'], { n: 4, ms: 9000, best: [b(2000, { moves: 9 }), b(3000)], later: 1 });
  assert.deepEqual(migrate({ v: 5, times: t }).times, t);   // opening it twice changes nothing
  const far = { shifts: 2, cleared: { 'tatami:easy': 2 }, times: { 'tatami:easy': { n: 2 } } };
  assert.ok(covers(far, { shifts: 2, cleared: { 'tatami:easy': 2 } })); assert.ok(!covers({ shifts: 2, cleared: { 'tatami:easy': 2 } }, far)); assert.ok(covers(far, far));
});

test('a shift is compared by the time one pill took, and a jog by how long it was', () => {
  replaceState({ v: 5 }); assert.equal(timedShift({ ms: null, pills: 40, orders: 4 }), 0); assert.equal(timedShift(null), 0); assert.deepEqual(S.times, {});   // begun before the watch came
  assert.equal(timedShift({ ms: 200000, pills: 40, orders: 4 }), 1); assert.equal(timedShift({ ms: 210000, pills: 60, orders: 2 }), 1); assert.equal(timedShift({ ms: 90000, pills: 10, orders: 1 }), 3);
  const r = S.times[SHIFT]; assert.deepEqual([r.n, r.ms, r.best.map(b => b.pills)], [3, 500000, [60, 40, 10]]); assert.equal(each(r.best[0]), '3.5 s'); assert.ok(!('hints' in r.best[0]));
  for (const [ms, place] of [[30000, 1], [90000, 1], [60000, 2], [0, 0], [undefined, 0]]) assert.equal(jogged({ purse: 0, seconds: 30, metres: ms / 200 || 5, ms }).place, place);
  assert.deepEqual([S.jogs, S.times[RUN].n, S.times[RUN].best.map(b => [b.ms, b.m])], [5, 3, [[90000, 450], [60000, 300], [30000, 150]]]);
  // opened again nothing changes, a damaged line falls out, and one without its pills stands last
  assert.deepEqual(migrate(structuredClone(S)).times, S.times);
  const t = migrate({ v: 5, times: { [SHIFT]: { n: 3, ms: 9, best: [{ ms: 5000 }, { ms: 9000, pills: 9, orders: 1, on: 1 }, { ms: 'x', pills: 3 }] }, [RUN]: { n: 2, ms: 1, best: [{ ms: 10, m: 1, on: 1 }, { ms: 20, m: 'far', on: 1 }] } } }).times;
  assert.deepEqual(t[SHIFT].best, [{ ms: 9000, pills: 9, orders: 1, on: 1 }, { ms: 5000, pills: 0, orders: 0, on: 0 }]); assert.deepEqual(t[RUN].best, [{ ms: 20, m: 0, on: 1 }, { ms: 10, m: 1, on: 1 }]);
});

test('all the time she played: counted page by page, begun with what is known, and never compared', () => {
  const board = { n: 1, ms: 61000, best: [{ ms: 61000, hints: 0, no: 1, on: 5 }] };
  const s = migrate({ v: 5, shifts: 9, last: 1234, times: { 'sudoku:easy': board, 'tatami:hard': board, [RUN]: { n: 1, ms: 5, best: [{ ms: 5, m: 1, on: 1 }] } } });
  assert.deepEqual([s.played, s.playedFrom], [{ games: 122000 }, 1234]); assert.deepEqual(migrate(structuredClone(s)), s);   // once only
  assert.deepEqual([migrate(null).played, migrate(null).playedFrom], [{}, 0]);   // a new game is counted from its first day
  assert.deepEqual(migrate({ v: 5, played: { home: 5, jog: -3, shops: 'x', moon: 7 }, playedFrom: 3 }).played, { home: 5, moon: 7 });   // a page of a later version stays
  replaceState({ v: 5 }); playedAt('jog', 1000); playedAt('jog', 500); playedAt('home', 40); assert.deepEqual(S.played, { jog: 1500, home: 40 }); assert.equal(allPlayed(S.played), 1540);
  assert.ok(covers({ shifts: 1 }, { shifts: 1, played: { home: 9e9 } })); assert.deepEqual(longest({ home: 5, jog: 9 }, { home: 7, games: 1, jog: 'x' }), { home: 7, jog: 9, games: 1 }); assert.deepEqual(longest(undefined, { home: 1 }), { home: 1 });
});

test('a time is written the way one reads a watch', () => {
  assert.deepEqual([0, 7400, 59600, 725000, 3822000].map(clock), ['0:00', '0:07', '1:00', '12:05', '1:03:42']);
  assert.equal(spoken(61000), '1 minute and 1 second'); assert.equal(spoken(3822000), '1 hour, 3 minutes and 42 seconds'); assert.equal(spoken(120000), '2 minutes');
  assert.deepEqual([5000, 90000, 5640000].map(stretch), ['under a minute', '2 min', '1 h 34 min']);
});
