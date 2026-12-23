// The promise to players: a game saved by any earlier version opens in this one with nothing missing.
// tests/saves/ holds real saves made by the versions in their names. Never edit or delete one; when the
// shape of a save changes, add one made by the version before. Rules: docs/autosave.md, "Before a rebuild".
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { migrate, VERSION } from '../src/core/store.js';
import { covers } from '../src/core/autosave.js';
import { compare, shapeNow, FILE } from '../tools/save_shape.mjs';

const dir = new URL('./saves/', import.meta.url);
const old = readdirSync(dir).filter(f => /^v.*\.json$/.test(f)).map(f => [f, JSON.parse(readFileSync(new URL(f, dir)))]);
const built = s => s.lots.filter(Boolean).length;
const sum = l => Object.values(l || {}).reduce((a, b) => a + b, 0);

test('every earlier save opens with nothing missing', () => {
  assert.ok(old.length >= 6);
  for (const [name, raw] of old) {
    const s = migrate(structuredClone(raw));
    assert.ok(covers(s, raw), name + ': progress is missing');
    assert.equal(s.v, VERSION); assert.equal(s.coins, raw.coins, name); assert.equal(s.focus, raw.focus, name);
    assert.equal(built(s), sum(s.levels), name + ': every level stands on a plot');
    for (const [i, key] of (raw.lots || []).entries()) if (key) assert.equal(s.lots[i], key, `${name}: plot ${i + 1}`);
    if (raw.v === VERSION) { assert.equal(s.wear, raw.wear); assert.equal(s.hair, raw.hair); }
    for (const k of ['purse', 'known', 'note', 'told', 'bought']) if (k in raw) assert.deepEqual(s[k], raw[k], `${name}: ${k}`);   // since version 5
    assert.deepEqual(migrate(structuredClone(s)), s, name + ': opening it twice changes nothing');
  }
});

test('nothing a save can hold has been taken out of the game', () => {
  const d = compare(JSON.parse(readFileSync(FILE)), shapeNow());
  assert.deepEqual(d.lost, [], 'players still have these. Keep them, or translate them in migrate() (docs/autosave.md, "Before a rebuild")');
  assert.deepEqual(d.added, [], 'new: run  node tools/save_shape.mjs  and commit tests/saves/shape.json');
});

test('what this game does not know waits in the save and comes back', () => {
  const [, raw] = old.at(-1), odd = { ...structuredClone(raw), owned: [...raw.owned, 'C999'], levels: { ...raw.levels, moon: 3 }, somethingNew: 7 };
  const s = migrate(odd);
  assert.ok(!s.owned.includes('C999')); assert.ok(!('moon' in s.levels));
  assert.deepEqual(s.kept, { owned: ['C999'], hairs: [], levels: { moon: 3 } }); assert.equal(s.somethingNew, 7);
  assert.ok(covers(s, odd)); assert.deepEqual(migrate(structuredClone(s)).kept, s.kept);
  const back = migrate({ ...structuredClone(raw), owned: ['C001'], kept: { owned: ['C002'], hairs: [], levels: { rnd: 9 } } });
  assert.ok(back.owned.includes('C002')); assert.equal(back.levels.rnd, 9); assert.ok(!back.kept);
});

test('one damaged field never costs the rest', () => {
  const [, raw] = old.at(-1);
  const s = migrate({ ...structuredClone(raw), coins: null, focus: 'x', statues: 5, decided: [], lots: 'gone', kept: 'x', hairs: [null, 'B004'] });
  assert.equal(typeof s.coins, 'number'); assert.equal(typeof s.focus, 'number'); assert.deepEqual(s.statues, []); assert.deepEqual(s.decided, {});
  assert.deepEqual(s.levels, raw.levels); assert.equal(built(s), sum(raw.levels)); assert.deepEqual(s.hairs, ['B001', 'B004']);
});
