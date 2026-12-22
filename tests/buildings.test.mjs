import test from 'node:test';
import assert from 'node:assert/strict';
import { building, mansion, backdrop, river, PILLAR_ART } from '../src/ui/buildings/art.js';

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
