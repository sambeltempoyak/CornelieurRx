// What a player sees of the town must not depend on how much she has built: only the tiles on and near the screen are
// in the page (src/ui/town-bake.js), and the ledger and the building card are made when they are opened.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { seal } from '../src/ui/ledger-art.js';
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('the town tells how wide the screen is, so far tiles can be let go', () => {
  assert.match(read('src/screens/home.js'), /bake\.look\([^;]*box\.clientWidth \/ 2 \/ scale\)/);
  assert.match(read('src/ui/town-bake.js'), /if \(away\(i\) > 2\) letGo\(i\)/);
});

test('a seal gains a ring with every building, and no two parts share one', () => {
  const ids = ['rnd', 'clinical', 'cmc', 'regulatory', 'commercial', 'supply', 'lnd', 'medaffairs'], rings = s => (s.match(/M[\d.]/g) || []).length;
  for (const id of ids) for (const n of [0, 1, 7, 15]) { const s = seal(id, n); assert.ok(!/NaN|undefined/.test(s)); assert.equal(rings(s.replace(/M0 0/g, '')), 2 * n); }
  assert.equal(new Set(ids.map(id => seal(id, 7).replace(/lgs-\w+/g, ''))).size, 8);
});
