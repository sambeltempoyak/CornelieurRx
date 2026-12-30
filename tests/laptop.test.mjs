// The laptop version (docs/laptop.md): who gets it, and that a phone never comes near the heavy files.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { laptop, tablet, landscape, wantsDense, chosen } from '../src/ui/device.js';
import { whole, dress4k } from '../src/ui/dense.js';

const WIN = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/143.0 Safari/537.36', MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15';
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1', DROID = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/143.0 Mobile Safari/537.36', TAB = 'Mozilla/5.0 (Linux; Android 15; SM-X910) AppleWebKit/537.36 Chrome/143.0 Safari/537.36';
const pc = { ua: WIN, mobile: false, touches: 0, mouse: true, screen: 900 };

test('a laptop is known by itself, and so is everything that is not one', () => {
  assert.ok(laptop(pc)); assert.ok(laptop({ ...pc, touches: 10 }), 'a laptop with a touch screen'); assert.ok(laptop({ ...pc, ua: MAC, mobile: undefined }));
  const no = { iphone: { ua: IPHONE, touches: 5, mouse: false, screen: 390 }, android: { ua: DROID, mobile: true, touches: 5, mouse: false, screen: 412 }, 'android with a mouse': { ua: DROID, mobile: true, touches: 5, mouse: true, screen: 800 },
    'android tablet with a mouse': { ua: TAB, mobile: false, touches: 5, mouse: true, screen: 1000 }, 'ipad with a trackpad': { ua: MAC, touches: 5, mouse: true, screen: 1024 }, 'a small window of who knows what': { ua: WIN, touches: 0, mouse: true, screen: 400 }, 'nothing told': { ua: '', touches: 0, mouse: false, screen: 0 } };
  assert.ok(tablet(no['ipad with a trackpad']) && tablet({ ua: MAC, touches: 5, mouse: false, screen: 820 }) && tablet(no['android tablet with a mouse'])); for (const env of [no.iphone, no.android, pc, { ...pc, ua: MAC }, no['nothing told']]) assert.ok(!tablet(env));
  for (const [name, env] of Object.entries(no)) { assert.equal(laptop(env), false, name); assert.equal(wantsDense(env), false, name + ': heavy files'); }
});
test('the heavy files also need memory and a connection that is not being spared', () => {
  assert.ok(wantsDense({ ...pc, memory: 8 })); assert.ok(wantsDense(pc)); assert.equal(wantsDense({ ...pc, memory: 2 }), false); assert.equal(wantsDense({ ...pc, saving: true }), false);
});
test('the landscape pages need a wide window', () => {
  assert.ok(landscape(1366, 650)); assert.ok(landscape(1920, 960)); assert.ok(!landscape(700, 900)); assert.ok(!landscape(1000, 1000)); assert.ok(!landscape(844, 390));
});
test('every rule of the laptop pages hangs on the mark of a wide window', () => {
  const css = readFileSync(new URL('../styles/wide.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').trim();
  assert.ok(css.startsWith('[data-layout=wide] {')); let deep = 0, ends = 0;
  for (const c of css) { if (c === '{') deep++; if (c === '}' && --deep === 0) ends++; } assert.equal(deep, 0); assert.equal(ends, 1);
});
test('a piece with a missing file stays light', () => {
  const list = { v: 1, pieces: { C001: { files: ['C001.glb'] }, C003: { files: ['C003_cloth.glb', 'C003_dye.webp'], set: { a: 1 } }, C004: { files: [] } } };
  assert.deepEqual(whole(list, n => n !== 'C003_dye.webp').map(p => p.id), ['C001']); assert.deepEqual(whole(list, () => true).map(p => p.id), ['C001', 'C003']);
  assert.deepEqual(whole({ v: 2, pieces: list.pieces }, () => true), []); assert.deepEqual(whole(null, () => true), []);
});
test('what she wears comes first, what is here already at once, and all after the light ones', async t => {
  const list = { v: 1, pieces: Object.fromEntries(['C001', 'C002', 'C003', 'C004'].map(id => [id, { files: [id + '.glb'] }])) }, log = [];
  t.mock.method(globalThis, 'fetch', async () => ({ json: async () => list }));
  const kit = { has: () => true, kept: async n => n === 'C004.glb', url: async n => n, load: async want => { log.push('load ' + Object.values(list.pieces).map(p => p.files[0]).filter(want)); } };
  const n = await dress4k({ better: id => { log.push(id); return true; } }, kit, { want: () => ['C003', 'C002'], light: { then(ok) { log.push('light'); ok(); } } });
  assert.equal(n, 4); assert.deepEqual(log.filter(x => !/^load/.test(x)), ['C004', 'light', 'C003', 'C002', 'C001']); assert.deepEqual(log.slice(2, 4), ['load C003.glb', 'C003']);
});
test('better quality: the finest that is here, the next best meanwhile, nothing twice, and back again', async t => {
  const lists = { max: ['C001', 'C002'], hd: ['C001', 'C002', 'C003'] }, got = new Set(['hdC001.glb', 'hdC003.glb']), log = [], now = new Map(), told = [];
  t.mock.method(globalThis, 'fetch', async u => ({ json: async () => ({ v: 1, pieces: Object.fromEntries(lists[u].map(id => [id, { files: [id + '.glb'] }])) }) }));
  const kit = which => ({ which, has: () => true, kept: async n => got.has(which + n), url: async n => (n === 'hd.json' ? which : which + ':' + n), load: async want => { for (const id of lists[which]) if (want(id + '.glb')) { got.add(which + id + '.glb'); log.push('load ' + which + ' ' + id); } } });
  const max = kit('max'), hd = kit('hd'), figure = { better: (id, { url }) => { log.push(id + (url === max.url ? ' max' : ' hd')); return true; } }, o = { want: () => ['C002'], now, tell: (a, b) => told.push([a, b]) };
  await dress4k(figure, [max, hd], o);
  assert.deepEqual(log.splice(0), ['C001 hd', 'C003 hd', 'load max C002', 'C002 max', 'load max C001', 'C001 max']); assert.deepEqual(told, [[1, 3], [2, 3], [3, 3]]);
  await dress4k(figure, [max, hd], o); assert.deepEqual(log.splice(0), []);
  await dress4k(figure, [hd], o); assert.deepEqual(log.splice(0), ['C001 hd', 'load hd C002', 'C002 hd']);
  let n = 0; await dress4k(figure, [max, hd], { ...o, go: () => n++ < 1 }); assert.equal(log.length, 1, 'it stops when the switch is turned again');
});
test('which set a device plays with: its own by itself, any other only by choice', () => {
  assert.equal(chosen(null, null, false), 'light'); assert.equal(chosen(null, null, true), 'hd'); assert.equal(chosen(null, '1', true), 'max', 'the switch of v1.4 is still understood'); assert.equal(chosen(null, '1', false), 'light');
  assert.equal(chosen('light', '1', true), 'light'); assert.equal(chosen('max', null, false), 'max'); assert.equal(chosen('something', null, false), 'light');
});
// A device with a store of its own, as a browser has it: names, each with its files.
function device() {
  const notes = new Map(), stores = new Map();
  globalThis.localStorage = { getItem: k => notes.get(k) ?? null, setItem: (k, v) => notes.set(k, String(v)), removeItem: k => notes.delete(k) };
  globalThis.caches = { keys: async () => [...stores.keys()], delete: async k => stores.delete(k), open: async k => { if (!stores.has(k)) stores.set(k, new Map()); const s = stores.get(k); return { match: async p => s.get(p), put: async (p, r) => { s.set(p, r); }, keys: async () => [...s.keys()].map(p => ({ url: 'https://game' + p })) }; } };
  return { notes, stores };
}
test('clearing a heavy set takes its files and nothing else', async () => {
  const { notes, stores } = device(), { kitHolds, clearKit } = await import('../src/core/kit.js');
  const put = (store, note, sizes, here) => { notes.set(note, JSON.stringify({ version: 'v', sizes })); stores.set(store, new Map(here.map(n => ['/__her/' + n, 1]))); };
  put('her-kit-v', 'crx-kit', { 'C001.glb': 5 }, ['C001.glb']); put('her-hd-v', 'crx-kit-hd', { 'C001.glb': 50, 'C002.glb': 60 }, ['C002.glb']); put('her-max-v', 'crx-kit-max', { 'C001.glb': 100 }, ['C001.glb']);
  for (const k of ['her-hd-older', 'crx-town', 'crx-shell']) stores.set(k, new Map()); notes.set('crx-save', 'her game'); notes.set('crx-account', 'who');
  assert.deepEqual(await kitHolds('hd'), { of: 110, here: 60 }); assert.equal(await kitHolds('constructor'), null);
  assert.equal(await clearKit('hd'), true); assert.deepEqual([...stores.keys()].sort(), ['crx-shell', 'crx-town', 'her-kit-v', 'her-max-v']); assert.deepEqual([...notes.keys()].sort(), ['crx-account', 'crx-kit', 'crx-kit-max', 'crx-save']);
  assert.equal(await kitHolds('hd'), null); assert.equal(await clearKit('kit'), false); assert.equal(await clearKit('light'), false); assert.ok(stores.has('her-kit-v')); assert.equal(notes.get('crx-save'), 'her game');
});
