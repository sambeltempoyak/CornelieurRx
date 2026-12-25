// The reading list: everything the game cites stands on a shelf, and every dilemma has a source to show.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SOURCES, sourceOf, pageName } from '../src/content/sources.js';
import { CASES } from '../src/content/cases.js';
import { shelves, readings } from '../src/content/reading.js';

const all = shelves(), items = all.flatMap(s => s.groups.flatMap(g => g.items)), urls = new Set(items.map(i => i.url));

test('every dilemma shows where its real case was read', () => {
  for (const c of CASES) { const s = sourceOf(c); assert.ok(s && s.cite && /^https?:/.test(s.url), `${c.id} has no source`); assert.ok(urls.has(s.url), `${c.id}: not on a shelf`); }
});
test('every source in sources.js stands on a shelf', () => {
  assert.deepEqual(Object.keys(SOURCES).filter(k => !urls.has(SOURCES[k].url)), []);
});
test('every reading has a name and an address, and no group is empty', () => {
  for (const s of all) for (const g of s.groups) { assert.ok(g.name && g.items.length, `${s.id}: ${g.name}`); for (const i of g.items) assert.ok(i.cite && !/undefined|<|&amp;/.test(i.cite) && /^https?:/.test(i.url), `${s.id}: ${JSON.stringify(i)}`); }
  assert.ok(readings(all) > 700);
});
test('a page known only by its address still gets a name', () => {
  assert.equal(pageName('https://en.wikipedia.org/wiki/Cleopatra%27s_Needle,_London'), 'Cleopatra\'s Needle, London. Wikipedia.');
  assert.equal(pageName('https://www.example.org/a/b'), 'example.org.');
});
