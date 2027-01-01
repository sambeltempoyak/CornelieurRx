// The cards of London's own forty blocks: three pages each, short enough for the card, every one with its source.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CITY } from '../src/ui/buildings/city.js';
import { CITY_STORIES } from '../src/content/city-stories.js';

// Streets that are not real addresses: their first card says so.
const OURS = ['street3', 'street4', 'street6', 'street9'];
const TITLES = ['Story of the landmark', 'Fun fact', 'Worth a visit?'];

test('every landmark, bridge, park and street of the town has its story, and no story is left over', () => {
  assert.deepEqual(Object.keys(CITY_STORIES).sort(), CITY.fixed.map(f => f.id).sort());
});

test('a story has three cards: the place, one story about medicines, and whether to visit', () => {
  for (const [id, pages] of Object.entries(CITY_STORIES)) {
    assert.deepEqual(pages.map(p => p[0]), TITLES, id);
    pages.forEach(([, text], i) => {
      const words = text.split(/\s+/).length;
      assert.ok(words >= 40 && words <= 95 && text.length < 560, `${id} card ${i + 1}: ${words} words, ${text.length} letters`);
      assert.ok(!/[—–!<>]|\bTODO\b|'/.test(text), `${id} card ${i + 1}: ${text}`);
    });
    if (OURS.includes(id)) assert.match(pages[0][1], /not a real address/, id);
  }
});

test('what a story was read from stands under its last card', () => {
  for (const [id, pages] of Object.entries(CITY_STORIES)) pages.forEach(([, , ...from], i) => {
    if (i < 2) { assert.equal(from.length, 0, id); return; }
    assert.ok(from.length >= 2 && from.length <= 8 && from.length % 2 === 0, id);
    from.forEach((x, k) => (k % 2 ? assert.match(x, /^https:\/\/[^\s]+$/, id) : assert.ok(x.length > 5 && x.length < 170, `${id}: ${x}`)));
  });
});
