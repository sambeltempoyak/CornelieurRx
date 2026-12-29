// Glasses and jewellery: every piece has a drawing, a place, a shop and a true story; what she bought is never lost.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
globalThis.localStorage ||= { getItem: () => null, setItem() {} };
const { migrate, replaceState, buyJewel, wearJewel } = await import('../src/core/store.js');
const { covers } = await import('../src/core/autosave.js');
const { JEWELS, JEWEL, SLOTS, tale } = await import('../src/content/jewels.js');
const { SHOPS } = await import('../src/ui/shop-art.js');
const here = p => new URL('../' + p, import.meta.url), text = p => readFileSync(here(p), 'utf8');
const old = more => ({ ...JSON.parse(text('tests/saves/v0.20.0.json')), purse: 20000, ...more });
const live = async () => (await import('../src/core/store.js')).S;

// Written out on purpose: these ids are in players' games. Add at the end, never take one away.
const IDS = 'D201 D202 D203 D204 D101 D102 D103 D104 D301 D302 D303 D304 D401 D402 D403 D404 D451 D452 D453 D454 D455'.split(' ');

test('no piece was renamed or removed, and each place has at least three', () => {
  assert.deepEqual(IDS.filter(id => !JEWEL[id]), []); assert.equal(new Set(JEWELS.map(j => j.id)).size, JEWELS.length);
  for (const p of SLOTS) assert.ok(JEWELS.filter(j => j.slot === p.id).length >= 3, p.id);
  assert.deepEqual(SLOTS.map(p => p.id), ['eyes', 'ears', 'neck', 'wrist', 'finger']);
});
test('each has a shop that can sell it, a price, a story with its source, and lettering of its own', () => {
  const css = text('styles/titles.css'), houses = SHOPS.filter(s => s.kind === 'gem').map(s => s.id);
  for (const j of JEWELS) {
    assert.ok(houses.includes(j.shop) && j.price > 0 && Number.isInteger(j.price), j.id); assert.ok(j.say.length <= 40, `${j.id}: too long for one line`);
    assert.ok(j.story.length > 80 && j.story.length < 260, `${j.id}: ${j.story.length}`); assert.ok(j.src.length && j.src.every(([by, u]) => by && /^https:\/\//.test(u)), j.id);
    assert.ok(css.includes(`.t-${j.id} {`) && existsSync(here(`assets/titles/${j.id}.woff2`)), `${j.id}: run tools/titles.py`); assert.ok(tale(j).includes('<a href="https://'));
  }
});
test('each is drawn, at the place it is sold for', async () => {
  const t = await import('../src/ui/jewel-things.js'); for (const j of JEWELS) { assert.ok(t.has(j.id), `${j.id}: not in ui/jewel-things.js`); assert.equal(t.slotOf(j.id), j.slot, j.id); }
});
test('buying puts it on, and only one of a kind is worn', async () => {
  replaceState(old()); const p = (await live()).purse;
  assert.ok(buyJewel('D201')); let s = await live(); assert.equal(s.purse, p - JEWEL.D201.price); assert.deepEqual(s.adorn, { eyes: 'D201' });
  assert.ok(!buyJewel('D201'), 'never paid twice'); assert.ok(!buyJewel('D999')); assert.equal((await live()).purse, p - JEWEL.D201.price);
  assert.ok(buyJewel('D203')); assert.ok(buyJewel('D402')); s = await live(); assert.deepEqual(s.adorn, { eyes: 'D203', wrist: 'D402' }); assert.deepEqual(s.jewels, ['D201', 'D203', 'D402']);
  assert.ok(wearJewel('eyes', 'D201')); assert.ok(!wearJewel('eyes', 'D402'), 'not a pair of glasses'); assert.ok(!wearJewel('neck', 'D304'), 'not hers'); assert.ok(wearJewel('wrist', null));
  assert.deepEqual((await live()).adorn, { eyes: 'D201' }); assert.deepEqual(migrate(structuredClone(await live())), await live());
  replaceState(old({ purse: 17 })); assert.ok(!buyJewel('D404')); assert.deepEqual((await live()).jewels, []);
});
test('her glasses rest under her brows, she can move them, and her game remembers it', async () => {
  const t = await import('../src/ui/jewel-things.js'), top = (id, v) => { const P = t.eyewear(id, v).frame.P; let y = -9, z = -9; for (let i = 0; i < P.length; i += 3) { if (Math.abs(P[i]) > .03 && Math.abs(P[i]) < .1 && P[i + 2] > .14) y = Math.max(y, P[i + 1]); if (Math.abs(P[i]) < .012) z = Math.max(z, P[i + 2]); } return [y - 1.622, z]; };
  for (const id of ['D201', 'D202', 'D203', 'D204']) {
    const [up, rest, low] = [-1, 0, 1].map(v => top(id, v)); assert.ok(rest[0] < .030 && rest[0] > .012, `${id}: its edge is ${rest[0]} above her pupils, her brows begin at .030`);
    assert.ok(up[0] > .029, `${id} up`); assert.ok(low[0] < .008, `${id} low: she looks over it`); assert.ok(low[1] > rest[1] + .010, `${id}: further ahead where her nose is longer`); assert.deepEqual(top(id, 7), low); assert.deepEqual(top(id, NaN), rest);
  }
  const { setPerch } = await import('../src/core/store.js'); replaceState(old()); buyJewel('D201'); setPerch('D201', .456); setPerch('D202', 1); assert.deepEqual((await live()).perch, { D201: .46 }, 'only a pair she has');
  const s = structuredClone(await live()); assert.deepEqual(migrate(s).perch, { D201: .46 }); setPerch('D201', -4); assert.deepEqual((await live()).perch, { D201: -1 }); setPerch('D201', 0); assert.deepEqual((await live()).perch, {});
  assert.deepEqual(migrate(old()).perch, {}); assert.deepEqual(migrate(old({ perch: { D201: 'low', D203: 3, D204: null, D299: .5 } })).perch, { D299: .5 }); for (const bad of [null, 5, 'x', [1]]) assert.deepEqual(migrate(old({ perch: bad })).perch, {});
});
test('a paid piece counts when two copies of her game are compared, and one from a newer game is kept', async () => {
  replaceState(old()); const a = structuredClone(await live()); buyJewel('D304'); const b = structuredClone(await live());
  assert.ok(covers(b, a)); assert.ok(!covers(a, b));
  const s = migrate({ ...b, jewels: [...b.jewels, 'D999'], adorn: { neck: 'D304', eyes: 'D304', wrist: 5, tail: 'D304' } });
  assert.deepEqual(s.jewels, ['D304']); assert.deepEqual(s.kept.jewels, ['D999']); assert.deepEqual(s.adorn, { neck: 'D304' }); assert.ok(covers(s, b));
  for (const bad of [null, 5, 'D201', {}, [null, 7]]) { const m = migrate(old({ jewels: bad, adorn: bad })); assert.deepEqual([m.jewels, m.adorn], [[], {}]); }
});
