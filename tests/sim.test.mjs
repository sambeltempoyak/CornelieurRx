import test from 'node:test';
import assert from 'node:assert/strict';
import { PILLARS, MAX_STAGE, RANKS } from '../src/content/pillars.js';
import { CASES } from '../src/content/cases.js';
import { CLASSES, MEDS, CLASS } from '../src/content/formulary.js';
import { SOURCES } from '../src/content/sources.js';
import { effects, stageCost, counterChange, rankOf, stagesBuilt, advance } from '../src/sim/campus.js';
import { gbp, REACH, START_MONEY, reachOf, PAY, shiftIncome, typicalPrice, clientOrder, usualTier } from '../src/sim/economy.js';
import { createBoard, findRuns, findMove, step, swap, canSwap, CRATE } from '../src/sim/match3.js';

const zero = () => Object.fromEntries(PILLARS.map(p => [p.id, 0]));
const full = () => Object.fromEntries(PILLARS.map(p => [p.id, MAX_STAGE]));
function rngFrom(seed) { let s = seed; return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }; }
const T = (k, s = null) => ({ id: Math.random(), k, s, fall: 0 });
const board = rows => rows.map(r => r.map(k => T(k)));

test('eight buildings, five stages each, every stage sourced', () => {
  assert.equal(PILLARS.length, 8);
  for (const p of PILLARS) {
    assert.equal(p.stages.length, MAX_STAGE, p.id);
    for (const st of p.stages) {
      assert.ok(st.name && st.look && st.real.title && st.real.text, `${p.id} ${st.name}`);
      assert.ok(SOURCES[st.real.src], `missing source ${st.real.src}`);
    }
  }
});

test('every stage changes the counter, and the text says how', () => {
  for (const p of PILLARS) {
    const lv = zero();
    for (let i = 0; i < MAX_STAGE; i++) {
      const before = JSON.stringify(effects(lv));
      const words = counterChange(lv, p.id);
      lv[p.id] = i + 1;
      assert.notEqual(JSON.stringify(effects(lv)), before, `${p.id} stage ${i + 1} changes nothing`);
      assert.ok(words.length > 10 && !words.includes('undefined') && !words.includes('NaN'), words);
    }
    assert.equal(counterChange(lv, p.id), 'Complete.');
  }
});

test('stages get dearer, and a full campus is reachable', () => {
  for (const p of PILLARS) for (let i = 1; i < MAX_STAGE; i++) assert.ok(stageCost(p.id, i) > stageCost(p.id, i - 1));
  const total = PILLARS.reduce((n, p) => n + [0, 1, 2, 3, 4].reduce((a, i) => a + stageCost(p.id, i), 0), 0);
  assert.ok(total > 1e9 && total < 3e9, `total ${total}`);   // a whole university campus: about £1.6bn
  assert.ok(stageCost('garden', 0) <= 5000 && stageCost('garden', 4) >= 1e8, 'a hut costs thousands, a research centre hundreds of millions');
});

test('money is pounds, and the buyers cascade so each stage can be paid for', () => {
  assert.equal(gbp(850), '£850'); assert.equal(gbp(1234), '£1,234'); assert.equal(gbp(12300), '£12.3k');
  assert.equal(gbp(4.5e6), '£4.5m'); assert.equal(gbp(1.2e9), '£1.2bn');
  // The starting money builds the first stages that open clinic orders (rank 1).
  const firsts = PILLARS.map(p => stageCost(p.id, 0)).sort((a, b) => a - b);
  assert.ok(firsts.slice(0, RANKS[1].at).reduce((a, b) => a + b, 0) <= START_MONEY);
  // Client pay follows the investment prices: a good shift is a fixed share of the next level.
  for (const L of [0, 16, 40, 80, 119]) {
    assert.ok(Math.abs(shiftIncome(L) * PAY.shiftsPerLevel / typicalPrice(L) - 1) < 1e-9);
    let sum = 0; const n = 4000;
    for (let i = 0; i < n; i++) sum += clientOrder(L, MEDS[i % MEDS.length], 4, (i * 0.6180339) % 1).pay;
    const perShift = 4 * sum / n;
    assert.ok(perShift > 0.6 * shiftIncome(L) && perShift < 1.4 * shiftIncome(L), `L${L}: ${perShift} vs ${shiftIncome(L)}`);
  }
  // Who orders grows with her levels.
  assert.equal(usualTier(0), 0); assert.equal(usualTier(10), 1); assert.equal(usualTier(119), 4);
  assert.ok(clientOrder(119, MEDS[0], 5, 0.5).tier >= 3);
  assert.equal(reachOf(5), 4);
});

test('the start and the end of the campus feel different at the counter', () => {
  const a = effects(zero()), b = effects(full());
  assert.equal(a.classes.length, 5); assert.equal(b.classes.length, CLASSES.length);
  assert.ok(a.meds.length >= 8 && b.meds.length === MEDS.length, `${a.meds.length} -> ${b.meds.length}`);
  assert.equal(a.order, null); assert.ok(b.order.need > 50);
  assert.ok(b.moves > a.moves && b.patients > a.patients && b.crates < a.crates && b.doses < a.doses);
  assert.ok(b.coinMult > a.coinMult && b.healthMult > a.healthMult);
  assert.equal(a.idlePerDay, 0); assert.ok(advance(full(), 1).coins > 0);
});

test('every unlocked class has a medicine to ask for', () => {
  for (let g = 0; g <= MAX_STAGE; g++) {
    const fx = effects({ ...zero(), garden: g });
    for (const c of fx.classes) assert.ok(fx.meds.some(id => MEDS.find(m => m.id === id).cls === c), `class ${c} empty at R&D ${g}`);
  }
});

test('ranks follow stages built', () => {
  assert.equal(rankOf(0).name, RANKS[0].name);
  assert.equal(rankOf(stagesBuilt(full())).name, RANKS.at(-1).name);
});

test('content is wired up', () => {
  for (const m of MEDS) assert.ok(CLASS[m.cls] && m.use && m.why, m.id);
  assert.equal(new Set(MEDS.map(m => m.id)).size, MEDS.length);
  for (const c of CASES) assert.ok(SOURCES[c.src], `case source ${c.src}`);
});

test('a new board has no matches, a move, and its crates', () => {
  for (let seed = 1; seed < 30; seed++) {
    const g = createBoard(7, 7, 5, rngFrom(seed), 4);
    assert.equal(findRuns(g).length, 0);
    assert.ok(findMove(g));
    assert.equal(g.flat().filter(t => t.k === CRATE).length, 4);
  }
});

test('a run of three clears, drops and refills', () => {
  const g = board([[1, 2, 3, 4], [2, 3, 4, 1], [0, 0, 0, 2], [3, 4, 1, 3]]);
  const res = step(g, 5, () => 0.99);
  assert.deepEqual(res.counts, { 0: 3 });
  assert.equal(g.flat().filter(Boolean).length, 16);
  assert.equal(g[2][0].k, 2); assert.equal(g[2][0].fall, 1);
  assert.equal(g[0][0].fall, 1); assert.equal(g[3][0].fall, 0);
});

test('four in a row leaves a strip where the player moved', () => {
  const g = board([[1, 2, 3, 4, 1], [0, 0, 0, 0, 2], [3, 4, 1, 2, 3]]);
  const res = step(g, 5, () => 0.99, [{ r: 1, c: 1 }]);
  assert.deepEqual(res.made, [{ r: 1, c: 1, s: 'h' }]);
  assert.equal(res.counts[0], 4);
  assert.equal(g[1][1].s, 'h');
});

test('a strip clears its row and a jar clears its kind', () => {
  const g = board([[1, 2, 3, 4, 1], [0, 0, 0, 2, 3], [3, 4, 1, 2, 4]]);
  g[1][1].s = 'h';
  const res = step(g, 5, () => 0.99);
  assert.equal(res.cleared.length, 5);
  const h = board([[0, 2, 3, 4, 1], [0, 3, 4, 2, 0], [0, 4, 1, 2, 3]]);
  h[0][0].s = 'jar';
  const res2 = step(h, 5, () => 0.99);
  assert.equal(res2.counts[0], 4);
});

test('crates cannot be swapped and break beside a match', () => {
  const g = board([[1, 2, 3, 4], [0, 0, 0, CRATE], [3, 4, 1, 2]]);
  assert.equal(canSwap(g, { r: 1, c: 2 }, { r: 1, c: 3 }), false);
  const res = step(g, 5, () => 0.99);
  assert.equal(res.crates, 1);
  assert.equal(g.flat().filter(t => t.k === CRATE).length, 0);
  swap(g, { r: 0, c: 0 }, { r: 0, c: 1 });
});

import { focusBand, jogFocus, clampFocus } from '../src/sim/focus.js';
test('focus: jogging helps more the longer she runs, and bands change the counter', () => {
  assert.ok(jogFocus(5) > 0 && jogFocus(30) > jogFocus(5) && jogFocus(120) > jogFocus(30));
  assert.ok(jogFocus(60) >= 20 && jogFocus(60) <= 40, `60 s gives ${jogFocus(60)}`);
  assert.equal(clampFocus(140), 100); assert.equal(clampFocus(-3), 0);
  const hi = focusBand(90), lo = focusBand(5);
  assert.ok(hi.hintDelay && hi.refreshes > 0 && hi.moves > 0);
  assert.ok(lo.hintDelay === null && lo.refreshes === 0 && lo.moves < 0 && lo.crates > 0);
});

import { LANDMARKS, drawFromBag } from '../src/content/thames.js';
test('thames: landmarks come shuffled and none repeats before all have been shown', () => {
  const ids = LANDMARKS.map(l => l.id);
  for (const id of ['parliament', 'eye', 'nt', 'kcl', 'towerbridge', 'canary']) assert.ok(ids.includes(id), id);
  let bag = [], last = null;
  for (let round = 0; round < 4; round++) {
    const got = [];
    for (let i = 0; i < ids.length; i++) { const d = drawFromBag(bag, last); bag = d.bag; if (i === 0) assert.notEqual(d.id, last, 'a new round never opens with the last one'); last = d.id; got.push(d.id); }
    assert.deepEqual(got.slice().sort(), ids.slice().sort(), `round ${round} shows each landmark once`);
  }
  assert.ok(ids.includes(drawFromBag(['gone', 'old']).id), 'a stale saved bag is refilled');
});

// ---- the fuller match-3: squares, bombs, butterflies, swapping a special ----
import { findSquares, hasMatch, igniteFor, step as step3, createBoard as cb3, findMove as fm3 } from '../src/sim/match3.js';
const gridOf = rowsTxt => rowsTxt.map(row => [...row].map((ch, i) => ({ id: i, k: ch === '#' ? -1 : +ch, s: null, fall: 0 })));
const seq = () => { let i = 0; return () => ((i += 0.37) % 1); };

test('a 2x2 square breaks and leaves a butterfly', () => {
  const g = gridOf(['0123', '1003', '2003', '3121']);
  assert.equal(findSquares(g).length, 1);
  const res = step3(g, 9, () => 0.99, [{ r: 1, c: 1 }]);
  assert.deepEqual(res.made, [{ r: 1, c: 1, s: 'fly' }]);
  assert.equal(res.counts[0], 4);
});

test('an L makes a bomb, and a bomb clears two steps around', () => {
  const g = gridOf(['01234', '10234', '00034', '30412', '04123'].map(r => r));
  g[0][0].k = 0; g[1][0].k = 0; // column 0 rows 0-2 and row 2 cols 0-2 are kind 0
  const res = step3(g, 9, () => 0.99, []);
  assert.ok(res.made.some(m => m.s === 'bomb' && m.r === 2 && m.c === 0), JSON.stringify(res.made));
  const b = gridOf(['12341', '23412', '34123', '41234', '12341']);
  b[2][2].s = 'bomb';
  const out = step3(b, 9, () => 0.99, [], { ignite: [{ r: 2, c: 2 }] });
  assert.equal(out.cleared.length, 13);
});

test('swapping a star with a tile clears that tile\'s kind; a butterfly flies to what is wanted', () => {
  const g = gridOf(['1234', '2341', '3412', '4123']);
  g[0][0].s = 'jar';
  const ig = igniteFor(g, { r: 0, c: 0 }, { r: 0, c: 1 });
  const res = step3(g, 9, () => 0.99, [], { ignite: ig });
  assert.equal(res.counts[2], 4); // every 2, the kind it was swapped with
  const f = gridOf(['1234', '2341', '3412', '4123']);
  f[3][3].s = 'fly'; f[0][0].k = 7;
  const out = step3(f, 9, () => 0, [], { ignite: [{ r: 3, c: 3 }], want: [7] });
  assert.deepEqual(out.flights[0].to, [0, 0]);
});

test('luck leans the refill toward wanted kinds, and fresh boards start quiet', () => {
  let wanted = 0, n = 0;
  const rng = seq();
  for (let i = 0; i < 40; i++) {
    const g = cb3(7, 7, 5, Math.random, 2);
    assert.ok(!hasMatch(g) && fm3(g));
    const [a, b] = fm3(g); const t = g[a.r][a.c]; g[a.r][a.c] = g[b.r][b.c]; g[b.r][b.c] = t;
    const before = new Set(g.flat().map(x => x.id));
    step3(g, 5, Math.random, [a, b], { want: [4], luck: 1 });
    for (const x of g.flat()) if (!before.has(x.id)) { n++; if (x.k === 4) wanted++; }
  }
  assert.equal(wanted, n);
});

import { shiftPlan, slipKind, DIAL } from '../src/sim/balance.js';
test('shifts start plain and grow: more clients, then questions, then only the illness', () => {
  const a = shiftPlan(0), b = shiftPlan(60);
  assert.deepEqual(a.ask, [1, 0, 0]); assert.equal(slipKind(a, 0.99), 0);
  assert.ok(b.clients > a.clients && b.kinds > a.kinds && b.tierCap === 5);
  assert.ok(b.ask[1] > 0 && b.ask[2] > 0 && Math.abs(b.ask[0] + b.ask[1] + b.ask[2] - 1) < 1e-9);
  assert.equal(shiftPlan(DIAL.illnessFrom - 1).ask[2], 0);
});

import { LADDER, PATH, investPrice, journey, jogCoinValue } from '../src/sim/economy.js';
import { STORIES, CONDITIONS, CLIENTS, useText } from '../src/content/text.js';
import { SHEET } from '../src/content/sheet-data.js';
import { MED } from '../src/content/formulary.js';
test('the ladder: 8 x 15 real prices, each level dearer, and a shift always pays a set share of the next one', () => {
  assert.equal(Object.keys(LADDER).length, 8);
  for (const [id, prices] of Object.entries(LADDER)) {
    assert.equal(prices.length, 15, id);
    prices.forEach((p, i) => { if (i) assert.ok(p > prices[i - 1], `${id} level ${i + 1}`); });
    assert.equal(investPrice(id, 0), prices[0]); assert.equal(investPrice(id, 15), Infinity);
  }
  assert.equal(PATH.length, 120);
  assert.equal(journey().shifts, 120 * PAY.shiftsPerLevel);
  assert.ok(jogCoinValue(0) >= 1 && jogCoinValue(119) > jogCoinValue(0));
});
test('text sheets: seeds are playable, and rows in the sheet shape replace them', () => {
  for (const s of STORIES) { assert.ok(s.classes.length >= 5 && s.classes.length <= 6, s.id); s.classes.forEach(c => assert.ok(CLASS[c], `${s.id} ${c}`)); }
  for (let scale = 1; scale <= 5; scale++) assert.ok(CLIENTS.some(c => c.scale === scale), `clients at scale ${scale}`);
  const ids = new Set(MEDS.map(m => m.id));
  for (const s of STORIES) s.meds.forEach(id => assert.ok(ids.has(id), `${s.id} names ${id}`));
  for (const c of CONDITIONS) { assert.ok(CLASS[c.cls], c.id); c.meds.forEach(id => assert.equal(MED[id] && MED[id].cls, c.cls, `${c.id} ${id}`)); }
  for (const c of CLASSES) for (let t = 0; t <= 5; t++) assert.ok(MEDS.some(m => m.cls === c.id && m.tier <= t), `${c.id} tier ${t}`);
  useText({ storylines: [{ id: 'x', name: 'Test', classes: 'A, C, J, N, R', why: 'w', meds: 'amox, para', stamp: 'rain', tier_from: 1 }, { id: 'y', name: 'Cut', classes: 'A,C,J,N,R', status: 'cut' }],
    conditions: [{ id: 'k1', name: 'Hay fever', cls: 'R', meds: 'cetir,lorat', tier: 0 }], clients: [{ id: 'c1', scale: '3', name: 'A hospital', classes: 'J,N', real: 'TRUE' }] });
  assert.equal(STORIES.length, 1); assert.deepEqual(STORIES[0].meds, ['amox', 'para']); assert.equal(STORIES[0].tierFrom, 1);
  assert.deepEqual(CONDITIONS[0].meds, ['cetir', 'lorat']); assert.equal(CLIENTS[0].scale, 3); assert.equal(CLIENTS[0].real, true);
  useText(SHEET);
});

test('two specials swapped together go off as one bigger thing', () => {
  // A 7x7 shelf with no matches: kind = (r * 2 + c) % 5 never lines up or squares.
  const flat = () => Array.from({ length: 7 }, (_, r) => Array.from({ length: 7 }, (_, c) => ({ id: r * 7 + c + 1, k: (r * 2 + c) % 5, s: null, fall: 0 })));
  const go = (sa, sb) => { const g = flat(); g[3][3].s = sa; g[3][4].s = sb; const ig = igniteFor(g, { r: 3, c: 3 }, { r: 3, c: 4 }); return step3(g, 5, () => 0.5, [], { ignite: ig }); };
  const n = res => res.cleared.length;
  assert.equal(n(go('h', 'h')), 13);                 // a cross: row 3 and column 4
  assert.equal(n(go('h', 'bomb')), 33);              // three rows and three columns
  assert.ok(n(go('bomb', 'bomb')) > n(go('bomb', null)) + 10);
  assert.equal(n(go('jar', 'jar')), 49);             // the whole shelf
  assert.equal(go('fly', 'fly').flights.length, 3);
  const carried = go('fly', 'v'); assert.equal(carried.flights.length, 1); assert.ok(n(carried) >= 7 + 4);
  const spread = go('jar', 'bomb'); assert.ok(n(spread) > 30, `star + bomb cleared ${n(spread)}`);
  assert.ok(spread.burst.filter(b => b.s === 'bomb').length >= 8);
});

import { outfitPrice } from '../src/sim/economy.js';
test('outfits: dearer one by one, never pocket change, and priced in shifts of work', () => {
  const n = 19;
  assert.equal(outfitPrice(0, n, 0), 0);
  for (let i = 2; i < n; i++) assert.ok(outfitPrice(i, n, 0) > outfitPrice(i - 1, n, 0), `outfit ${i}`);
  for (const L of [0, 30, 60, 119]) for (let i = 1; i < n; i++) assert.ok(outfitPrice(i, n, L) >= 0.95 * PAY.outfitShifts * shiftIncome(L), `outfit ${i} at ${L}`);
  assert.ok(outfitPrice(1, n, 0) <= 4 * shiftIncome(0)); // the first one is within reach on day one
});
