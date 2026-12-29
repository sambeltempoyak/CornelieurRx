// Several colours for one outfit: none she paid for is ever lost, and the one it was made in always stays.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
globalThis.localStorage ||= { getItem: () => null, setItem() {} };
const { migrate, replaceState, orderColour, wearColour, dropColour, coloursOf, buyOutfit } = await import('../src/core/store.js');
const { covers } = await import('../src/core/autosave.js');
const { OUTFITS, tailorFee, DYE_FEE } = await import('../src/content/outfits.js');
const old = () => JSON.parse(readFileSync(new URL('./saves/v0.20.0.json', import.meta.url)));
const live = async () => (await import('../src/core/store.js')).S;

test('a colour bought before v0.21.0 is worn as before and is in her list', () => {
  const raw = old(), s = migrate(raw);
  assert.deepEqual(s.dyes, raw.dyes); for (const [id, c] of Object.entries(raw.dyes)) assert.deepEqual(s.colours[id], [c]);
});
test('ordering, wearing and giving away', async () => {
  replaceState(old()); let s = await live(); const p = s.purse;
  assert.ok(orderColour('C012', '#AA3344', 46)); assert.equal((await live()).purse, p - 46);
  assert.deepEqual(coloursOf('C012'), ['#2a5ca8', '#aa3344']); assert.equal((await live()).dyes.C012, '#aa3344');
  assert.ok(!orderColour('C012', '#aa3344', 46), 'never paid twice'); assert.ok(!orderColour('C004', '#aa3344', 1), 'not hers'); assert.ok(!orderColour('C012', '#112233', 1e9), 'not enough money');
  assert.ok(wearColour('C012', null)); assert.ok(!('C012' in (await live()).dyes)); assert.equal(coloursOf('C012').length, 2);
  assert.ok(!wearColour('C012', '#010203')); assert.ok(wearColour('C012', '#2a5ca8')); assert.equal((await live()).purse, p - 46);
  const before = structuredClone(await live());
  assert.ok(dropColour('C012', '#2a5ca8')); s = await live(); assert.ok(!('C012' in s.dyes)); assert.deepEqual(coloursOf('C012'), ['#aa3344']);
  assert.ok(covers(s, before)); assert.ok(!covers(before, s), 'one she gave away does not come back from an older save'); assert.ok(!dropColour('C012', null));
  assert.deepEqual(migrate(structuredClone(s)), s);
  const without = structuredClone(s); assert.ok(orderColour('C012', '#2a5ca8', 46)); s = await live();
  assert.ok(covers(s, without)); assert.ok(!covers(without, s), 'ordered again after that, it is hers');
});
test('a paid colour is not lost between two phones or in an older copy of the game', async () => {
  replaceState(old()); const a = structuredClone(await live()); orderColour('C001', '#123456', 35); const b = structuredClone(await live());
  assert.ok(covers(b, a)); assert.ok(!covers(a, b));
  const s = migrate({ ...b, dyes: { ...b.dyes, C001: '#abcdef' } });   // the older copy dyed it once more
  assert.deepEqual(s.colours.C001, ['#8ccdb2', '#123456', '#abcdef']);
  assert.deepEqual(migrate({ ...b, colours: { ...b.colours, C999: ['#123456'] } }).colours.C999, ['#123456']);
  assert.deepEqual(migrate({ ...b, colours: 5, dropped: [null] }).colours.C001, ['#123456']);
});
test('ordered with a new outfit', async () => {
  replaceState(old()); const o = OUTFITS.find(x => x.id === 'C020'), p = (await live()).purse, price = o.price + tailorFee(o.id);
  assert.ok(buyOutfit({ ...o, price, dye: '#EBA3AE' })); assert.equal((await live()).purse, p - price); assert.deepEqual(coloursOf('C020'), ['#eba3ae']);
});
test('a couture dress has three colours: the cloth, a second cloth and the shoes, each paid for and kept by itself', async () => {
  replaceState({ ...old(), purse: 1e6 }); const o = OUTFITS.find(x => x.id === 'C030'), fees = ['', '.second', '.shoes'].map(k => tailorFee('C030' + k)); assert.deepEqual(fees, [15000, 7500, 3750]);
  assert.ok(buyOutfit({ ...o, price: o.price + fees[0] + fees[2], dye: { '': '#2A5CA8', '.shoes': '#e9a32b' } })); let s = await live(); assert.equal(s.purse, 1e6 - 75000 - 18750);
  assert.equal(s.dyes.C030, '#2a5ca8'); assert.equal(s.dyes['C030.shoes'], '#e9a32b'); assert.ok(!('C030.second' in s.dyes));
  assert.ok(orderColour('C030.second', '#efe6d8', fees[1])); s = await live(); assert.equal(s.wear, 'C030'); assert.equal(s.purse, 1e6 - 75000 - 18750 - 7500);
  assert.ok(!orderColour('C021.second', '#efe6d8', 1), 'a dress she has not got'); assert.ok(!wearColour('C030.second', '#2a5ca8'), 'a colour of another part');
  assert.ok(wearColour('C030.shoes', null)); s = await live(); assert.equal(s.wear, 'C030'); assert.ok(!('C030.shoes' in s.dyes)); assert.deepEqual(coloursOf('C030.shoes'), ['#e9a32b']);
  assert.deepEqual(migrate(structuredClone(s)), s, 'nothing changes when it is opened again');
  const before = structuredClone(s); assert.ok(dropColour('C030.second', '#efe6d8')); s = await live(); assert.ok(!('C030.second' in s.dyes)); assert.ok(covers(s, before)); assert.ok(!covers(before, s));
  // a copy of the game from before: it keeps every paid colour, and only the main one worn
  const older = { ...before, dyes: { C030: before.dyes.C030 } }, back = migrate(older); assert.deepEqual(back.colours, before.colours); assert.ok(covers(back, before));
});
test('the kebaya that was dyed before the couture house opened keeps its colour', () => {
  const raw = { ...old() }; raw.owned = [...raw.owned, 'C021']; raw.dyes = { ...raw.dyes, C021: '#1f7a5c' }; const s = migrate(raw);
  assert.equal(s.dyes.C021, '#1f7a5c'); assert.deepEqual(s.colours.C021, ['#1f7a5c']);
});
test("the tailor's fee grows with the outfit", () => {
  const paid = OUTFITS.filter(o => o.price).sort((a, b) => a.price - b.price).map(o => [o.price, tailorFee(o.id)]);
  paid.forEach(([p, f], i) => { assert.ok(f / p > .065 && f / p < .205, `${p}: ${f}`); if (i) assert.ok(f >= paid[i - 1][1]); });
  assert.equal(tailorFee('C001'), DYE_FEE);
});
