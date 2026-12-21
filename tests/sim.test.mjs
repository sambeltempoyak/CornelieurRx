import test from 'node:test';
import assert from 'node:assert/strict';
import { PILLARS, MAX_STAGE, RANKS } from '../src/content/pillars.js';
import { CASES } from '../src/content/cases.js';
import { CLASSES, MEDS, CLASS } from '../src/content/formulary.js';
import { SOURCES } from '../src/content/sources.js';
import { effects, stageCost, counterChange, rankOf, stagesBuilt, advance } from '../src/sim/campus.js';
import { gbp, REACH, slipPay, slipTier, START_MONEY, reachOf } from '../src/sim/economy.js';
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
  // Each reach tier opens with a rank, and a typical order from it pays for the
  // next stage in a handful of orders: never one, never a slog.
  const avg = t => MEDS.reduce((n, m) => n + slipPay(m, t), 0) / MEDS.length;
  for (let t = 1; t < REACH.length; t++) {
    assert.equal(REACH[t].rank, t);
    assert.ok(avg(t) > avg(t - 1) * 8, `tier ${t} grows`);
    const stage = PILLARS.reduce((n, p) => n + stageCost(p.id, t), 0) / PILLARS.length;
    const orders = stage / avg(t);
    assert.ok(orders > 2 && orders < 15, `tier ${t}: ${orders.toFixed(1)} orders a stage`);
  }
  assert.equal(slipTier(0, 0.1), 0); assert.equal(slipTier(3, 0.1), 3); assert.equal(slipTier(3, 0.6), 2);
  for (let r = 0; r < 1; r += 0.01) assert.ok(slipTier(4, r) >= 0 && slipTier(4, r) <= 4);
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
