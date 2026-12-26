// The page of her awards (docs/awards.md): every title has its thing, its move and its true story.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TITLES } from '../src/content/titles.js';
import { HONOURS } from '../src/content/honours.js';
import { AWARD_STORIES } from '../src/content/award-stories.js';
import { GROUP } from '../src/ui/ocha-award.js';
import { KINDS } from '../src/ui/award-things.js';
import { rosette } from '../src/ui/award-art.js';

const ats = TITLES.map(t => t.at);
test('every title has a thing she is given, and a way to take it', () => {
  assert.deepEqual(Object.keys(HONOURS).map(Number), ats);
  for (const h of Object.values(HONOURS)) { assert.ok(KINDS.includes(h.kind), h.kind); assert.ok(['paper', 'medal', 'lift', 'keep'].includes(GROUP[h.kind]), h.kind); assert.match(h.tint, /^#[0-9A-F]{6}$/); }
});
test('every title has one true story, short enough for the card and with where it was read', () => {
  assert.deepEqual(Object.keys(AWARD_STORIES).map(Number), ats);
  const heads = new Set();
  for (const [at, [head, when, text, ...from]] of Object.entries(AWARD_STORIES)) {
    assert.ok(head.length < 40 && !heads.has(head), head); heads.add(head);
    assert.ok(when.length >= 1 && when.length <= 3, at); assert.equal(text.length, 2, at);
    const years = when.map(([y]) => (/BC/.test(y) ? -1 : 1) * Number(/\d{3,4}/.exec(y)[0])); assert.deepEqual(years, [...years].sort((a, b) => a - b), `${at}: in order of time`); assert.ok(years.at(-1) <= 2026, at);
    for (const [, what] of when) assert.ok(what.length > 15 && what.length < 85 && what.endsWith('.'), `${at}: ${what}`);
    for (const p of text) assert.ok(p.length > 120 && p.length < 330, `${at}: ${p.length} letters`);
    for (const p of [head, ...when.map(w => w[1]), ...text]) assert.ok(!/[—–!"]|'|\bTODO\b/.test(p), `${at}: ${p}`);
    assert.ok(from.length >= 2 && from.length % 2 === 0, at);
    from.forEach((x, k) => (k % 2 ? assert.match(x, /^https:\/\/[^\s]+$/) : assert.ok(x.length > 5 && x.length < 62, x)));
  }
});
test('the ring round her counts her titles', () => {
  for (const [i, at] of ats.entries()) { const r = rosette(at, { lit: i + 1, of: 24 }); assert.equal(r.match(/class="lit/g).length, i + 1); assert.equal(r.match(/class="lit now"/g).length, 1); assert.ok(!/NaN/.test(r)); }
});
test('the page is asked for by the town and by her shelf, and saves nothing of its own', () => {
  const read = f => readFileSync(new URL('../src/' + f, import.meta.url), 'utf8');
  assert.match(read('screens/home.js'), /import\('\.\/award\.js'\)/); assert.match(read('screens/mansion.js'), /import\('\.\/award\.js'\)/);
  assert.ok(!/localStorage|patch\(|toldTitles/.test(read('screens/award.js')));
  assert.match(readFileSync(new URL('../dev.html', import.meta.url), 'utf8'), /styles\/award\.css/);
});
