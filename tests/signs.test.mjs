// The shop signs of Oxford Street: every house's signs can be built, hang where they may, and her choice stays in her game.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SIGNS, HALF, signOf, signAfter } from '../src/ui/street-signs.js';
import { UNITS, Build, Lights } from '../src/ui/street3d.js';
import { SHOPS } from '../src/ui/shop-art.js';
import { migrate } from '../src/core/store.js';

test('every shop has more than one sign, each with a name of its own', () => {
  assert.deepEqual(Object.keys(SIGNS).sort(), SHOPS.map(s => s.id).sort());
  for (const l of Object.values(SIGNS)) { assert.ok(l.length > 1); assert.equal(new Set(l.map(g => g.id)).size, l.length); assert.ok(l.every(g => g.say)); }
});
test('every sign is whole, over people’s heads, on its own front, and light enough', () => {
  UNITS.forEach((q, i) => { for (const g of SIGNS[q.id]) {
    const B = new Build(), G = new Lights(), d = { ...g, ...g.drawn }, k = g.w / d.w; g.make(B, G, q.s, i + 1, d); const say = q.id + ' ' + g.id;
    assert.ok(B.p.concat(B.c, G.p, G.c).every(Number.isFinite), say + ' has a hole in it');
    let foot = 99, out = 0; for (let j = 0; j < B.p.length; j += 3) { foot = Math.min(foot, B.p[j + 1]); out = Math.max(out, HALF - B.p[j] * q.s); }
    assert.ok(g.y0 + (foot - d.y0) * k > 5, `${say} hangs too low`); assert.ok(out * k < HALF - .5, `${say} reaches over the middle of the road`);
    assert.ok(g.z > q.z && g.z < q.z + q.L, `${say} is not on its own front`); assert.ok(B.i.length / 3 < 9000, `${say} is too heavy`);
  } });
});
test('held again and again, a sign comes round; one this game does not know shows as the first', () => {
  for (const [shop, l] of Object.entries(SIGNS)) { let s = {}; const seen = l.map(() => { s = { ...s, [shop]: signAfter(shop, s).id }; return s[shop]; }); assert.equal(new Set(seen).size, l.length); assert.equal(signOf(shop, s), l[0]); }
  assert.equal(signOf('bell', { bell: 'a sign of 2030' }), SIGNS.bell[0]);
});
test('her signs stay in her game, also one from a later version; a damaged one falls back alone', () => {
  assert.deepEqual(migrate({ v: 5, coins: 7 }).signs, {});
  const s = migrate({ v: 5, signs: { bell: 'carboy', barber: 'later', dorothy: 4 } }); assert.deepEqual(s.signs, { bell: 'carboy', barber: 'later' });
  assert.deepEqual(migrate({ v: 5, signs: 'no' }).signs, {});
});
test('every outfit with a price hangs in one shop with clothes, and no shop is empty', async () => {
  const { OUTFITS, SOLD_AT } = await import('../src/content/outfits.js'), { JEWELS } = await import('../src/content/jewels.js'), fits = SHOPS.filter(s => s.kind === 'fit');
  for (const [id, shop] of Object.entries(SOLD_AT)) { assert.ok(OUTFITS.some(o => o.id === id), id); assert.ok(fits.some(s => s.id === shop), shop); }
  assert.deepEqual(OUTFITS.filter(o => o.price && !SOLD_AT[o.id]), []); assert.ok(!SOLD_AT.C001);
  for (const s of SHOPS) { assert.ok(s.kind === 'hair' || (s.kind === 'gem' ? JEWELS.some(j => j.shop === s.id) : Object.values(SOLD_AT).includes(s.id)), `${s.id} has nothing to sell`); assert.ok(s.story.length < 260 && (s.src || [[s.by, s.link]]).every(([by, u]) => by && /^https:/.test(u)), s.id); }
});
