import test from 'node:test';
import assert from 'node:assert/strict';
import { building, mansion, backdrop, river, lot, CITY, cityBase, cityItems, PILLAR_ART } from '../src/ui/buildings/art.js';

test('every pillar has fifteen drawn levels', () => {
  const ids = ['rnd', 'clinical', 'cmc', 'regulatory', 'commercial', 'supply', 'lnd', 'medaffairs'];
  assert.deepEqual(Object.keys(PILLAR_ART).sort(), [...ids].sort());
  for (const id of ids) for (let lv = 1; lv <= 15; lv++) {
    const g = building(id, lv);
    assert.ok(g.startsWith('<g') && g.length > 600, `${id} ${lv}`);
    assert.ok(!/NaN|undefined/.test(g), `${id} ${lv} has a broken number`);
    assert.ok(g.length < 16000, `${id} ${lv} is heavy: ${g.length}`);
  }
});
test('mansion, backdrop and river draw at every stage', () => {
  for (let s = 0; s <= 4; s++) assert.ok(!/NaN|undefined/.test(mansion(s)) && mansion(s).length > 600);
  for (let s = 0; s <= 12; s++) assert.ok(!/NaN|undefined/.test(backdrop(s)));
  assert.ok(river().includes('<g'));
});
test('the city holds 120 plots and draws at every stage', () => {
  assert.equal(CITY.plots.length, 120);
  assert.equal(new Set(CITY.plots.map(p => p.x + ',' + p.y)).size, 120);
  for (const p of CITY.plots) assert.ok(p.x > 60 && p.x < CITY.w - 60 && p.y > 150 && p.y < CITY.h - 90, p.id);
  assert.ok(lot().startsWith('<g'));
  for (let s = 0; s <= 12; s++) {
    assert.ok(!/NaN|undefined/.test(cityBase(s)));
    for (const it of cityItems(s)) assert.ok(typeof it.y === 'number' && !/NaN|undefined/.test(it.svg));
  }
});
