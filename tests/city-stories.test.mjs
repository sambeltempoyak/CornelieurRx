// The cards of London's own forty blocks: three pages each, short enough for the card, every one with its source.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CITY } from '../src/ui/buildings/city.js';
import { CITY_STORIES } from '../src/content/city-stories.js';

// Streets that are not real addresses: they say so on their first page, which then needs no source.
const OURS = ['street3', 'street4', 'street6', 'street9'];

test('every landmark, bridge, park and street of the town has its story, and no story is left over', () => {
  assert.deepEqual(Object.keys(CITY_STORIES).sort(), CITY.fixed.map(f => f.id).sort());
});

test('a story has three pages: the place, the medicine, the money', () => {
  for (const [id, pages] of Object.entries(CITY_STORIES)) {
    assert.equal(pages.length, 3, id);
    pages.forEach(([title, text], i) => {
      assert.equal(!title, i === 0, `${id} page ${i + 1}: only the first has no title`);
      assert.ok(text.length > 130 && text.length < 380, `${id} page ${i + 1}: ${text.length} letters`);
      assert.ok(!/[—–!]|\bTODO\b|'/.test(text), `${id} page ${i + 1}: ${text}`);
    });
  }
});

test('every page shows where it was read', () => {
  for (const [id, pages] of Object.entries(CITY_STORIES)) pages.forEach(([, text, ...from], i) => {
    if (i === 0 && OURS.includes(id)) { assert.match(text, /The name is ours/); assert.equal(from.length, 0); return; }
    assert.ok(from.length >= 2 && from.length % 2 === 0, `${id} page ${i + 1}`);
    from.forEach((x, k) => (k % 2 ? assert.match(x, /^https:\/\/[^\s]+$/, id) : assert.ok(x.length > 5 && x.length < 62, `${id}: ${x}`)));
  });
});
