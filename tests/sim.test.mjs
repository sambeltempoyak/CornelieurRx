import test from 'node:test';
import assert from 'node:assert/strict';
import { PILLARS } from '../src/content/pillars.js';
import { CASES } from '../src/content/cases.js';
import { MEDS, CONDITIONS, HAZARDS } from '../src/content/medicines.js';
import { SOURCES } from '../src/content/sources.js';
import { cascade, preview, bestBuy, bottleneck, upgradeCost, shiftParams, rankOf, advance, MAX_LEVEL, NEED } from '../src/sim/town.js';
import { createBoard, findRuns, findMove, step, swap, canSwap, CRATE } from '../src/sim/match3.js';

const zero = () => Object.fromEntries(PILLARS.map(p => [p.id, 0]));
const full = () => Object.fromEntries(PILLARS.map(p => [p.id, MAX_LEVEL]));
function rngFrom(seed) { let s = seed; return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }; }
const T = (k, s = null) => ({ id: Math.random(), k, s, fall: 0 });
const board = rows => rows.map(r => r.map(k => T(k)));

test('the cascade starts small and ends large', () => {
  const a = cascade(zero()), b = cascade(full());
  assert.ok(a.treated > 3 && a.treated < 8, `start ${a.treated}`);
  assert.ok(b.treated > 60 && b.treated < 85, `end ${b.treated}`);
  assert.equal(a.stages.length, 8);
  assert.ok(Math.abs(a.stages.reduce((n, s) => n + s.lost, 0) + a.treated - NEED) < 1e-9);
});

test('every upgrade helps, and each level helps less than the one before', () => {
  for (const p of PILLARS) {
    const lv = zero();
    let last = Infinity;
    for (let i = 0; i < 4; i++) {
      const pv = preview(lv, p.id);
      const gain = p.kind === 'price' ? pv.dCoins : pv.dHealth;
      assert.ok(gain > 0, `${p.id} level ${i} gains nothing`);
      if (p.kind === 'price') assert.ok(gain < last);
      last = gain; lv[p.id]++;
    }
  }
});

test('the best buy moves on once a gate is fixed', () => {
  const lv = zero();
  const first = bestBuy(lv);
  for (let i = 0; i < 8; i++) lv[first]++;
  assert.notEqual(bestBuy(lv), first);
  assert.ok(PILLARS.some(p => p.id === bottleneck(lv)));
});

test('a greedy player reaches half the town treated in a sensible time', () => {
  const lv = zero(); let coins = 60, days = 0;
  while (cascade(lv).treated < 50 && days < 5000) {
    const id = bestBuy(lv), cost = upgradeCost(id, lv[id]);
    if (coins >= cost) { coins -= cost; lv[id]++; } else { coins += advance(lv, 1).coins; days++; }
  }
  assert.ok(days > 60 && days < 1500, `took ${days} town days`);
});

test('pillars change the shift', () => {
  const a = shiftParams(zero()), b = shiftParams(full());
  assert.ok(b.queue > a.queue && b.moves > a.moves && b.crates < a.crates);
  assert.ok(b.meds.length > a.meds.length && b.coinsPerPatient > a.coinsPerPatient && b.healthPerPatient > a.healthPerPatient);
  assert.equal(a.flagHistory, false); assert.equal(b.flagHistory, true);
  assert.equal(rankOf(0).ix, 0); assert.ok(rankOf(1e6).next === null);
});

test('content is wired up', () => {
  for (const p of PILLARS) assert.ok(SOURCES[p.real.src], p.id);
  for (const c of CASES) { assert.ok(SOURCES[c.src], c.id); assert.ok(c.best === null || c.options[c.best]); }
  for (const c of CONDITIONS) assert.ok(MEDS.some(m => m.id === c.med), c.id);
  for (const h of HAZARDS) assert.ok(CONDITIONS.some(c => c.id === h.cond) && MEDS.some(m => m.id === h.use));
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
