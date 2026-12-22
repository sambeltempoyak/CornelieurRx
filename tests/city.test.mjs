import test from 'node:test';
import assert from 'node:assert/strict';
import { CITY, cityBase, cityItems, lot } from '../src/ui/buildings/city.js';
import { settle, LOTS } from '../src/core/store.js';
import { PILLARS, MAX_LEVEL } from '../src/content/pillars.js';

test('the Quarter has a plot for every level, all inside the plan and none shared', () => {
  assert.equal(LOTS, PILLARS.length * MAX_LEVEL);
  assert.equal(CITY.plots.length, LOTS);
  const seen = new Set();
  for (const q of [...CITY.plots, CITY.mansion]) {
    assert.ok(q.x > 0 && q.x < CITY.w && q.y > 0 && q.y < CITY.h, `plot inside the plan: ${q.x},${q.y}`);
    const k = `${Math.round(q.x)},${Math.round(q.y)}`; assert.ok(!seen.has(k), 'two plots on one spot'); seen.add(k);
  }
  assert.ok(cityBase(0).length > 100 && cityBase(12).length > 100);
  assert.ok(Array.isArray(cityItems(3)) && cityItems(3).every(i => typeof i.svg === 'string' && Number.isFinite(i.y)));
  assert.ok(lot().includes('<'));
});

test('every built level stands on exactly one plot, whatever the save held', () => {
  const levels = Object.fromEntries(PILLARS.map(p => [p.id, 0])); levels.rnd = 3; levels.cmc = 1;
  const want = ['cmc:1', 'rnd:1', 'rnd:2', 'rnd:3'];
  assert.deepEqual(settle(undefined, levels).filter(Boolean).sort(), want);
  // a kept place stays; a level she does not have, and a double, go
  const lots = Array(LOTS).fill(null); lots[40] = 'rnd:2'; lots[41] = 'rnd:9'; lots[42] = 'rnd:2'; lots[43] = 'nonsense';
  const out = settle(lots, levels);
  assert.equal(out[40], 'rnd:2'); assert.equal(out[41], null); assert.equal(out[42], null); assert.equal(out[43], null);
  assert.deepEqual(out.filter(Boolean).sort(), want);
  assert.equal(out.length, LOTS);
});
