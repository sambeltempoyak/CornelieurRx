// The cards of the 120 buildings: five pages each, always the same five, and what they were written from.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PILLARS } from '../src/content/pillars.js';
import { CARDS } from '../src/content/investment-cards.js';

const TITLES = ['The investment', 'A real story', 'The discourse', 'The building', 'FYI'];
const PARAGRAPHS = [1, 2, 3, 1, 2], TAUGHT = 'Where it is taught';

test('every building has its cards, and no card is left over', () => {
  const all = PILLARS.flatMap(p => p.levels.map(l => `${p.id}:${l.n}`));
  assert.equal(all.length, 120);
  assert.deepEqual(Object.keys(CARDS).sort(), all.sort());
});

test('a building has these five pages, in this order', () => {
  for (const [key, [, ...cards]] of Object.entries(CARDS)) assert.deepEqual(cards.map(c => c[0]), TITLES, key);
});

test('every page has its text, in the words of the game, and not longer than agreed', () => {
  for (const [key, [, ...cards]] of Object.entries(CARDS)) cards.forEach(([title, text, ...more], i) => {
    const at = `${key}, ${title}`, parts = text.split('\n\n');
    assert.equal(more.length, 0, at);
    assert.ok(text === text.trim() && text.length > 200 && text.length < (i === 2 ? 1900 : 1000), `${at}: ${text.length} letters`);
    assert.ok(!/[—–!<>]|\bTODO\b|undefined/.test(text), `${at}: ${text}`);
    assert.equal(parts.length, PARAGRAPHS[i], `${at}: paragraphs`);
    assert.ok(parts.every((p, k) => p.trim() && (i === 2 && k === 2 ? true : !p.includes('\n'))), `${at}: an empty paragraph or a stray break`);
  });
});

test('the discourse ends with where it is taught, one subject on a line', () => {
  for (const [key, story] of Object.entries(CARDS)) {
    const [head, ...rows] = story[3][1].split('\n\n').at(-1).split('\n');
    assert.equal(head, TAUGHT, key); assert.ok(rows.length && rows.every(r => r.trim() && r.includes(',')), `${key}: ${rows}`);
  }
});

test('the last page leaves a question', () => {
  for (const [key, story] of Object.entries(CARDS)) assert.ok(story.at(-1)[1].split('\n\n')[1].includes('?'), key);
});

test('every building names what it was written from, with a whole address where there is one', () => {
  for (const [key, [from]] of Object.entries(CARDS)) {
    assert.ok(from.length && from.some(s => s[1]), key);
    for (const [cite, url] of from) assert.ok(cite.length > 7 && !/https?:|[<>]/.test(cite) && (url === undefined || URL.canParse(url) && /^https?:\/\/\S+$/.test(url)), `${key}: ${cite} ${url}`);
  }
});

test('every building has a few lines for the ledger', async () => {
  const { NOTES } = await import('../src/content/investment-notes.js');
  assert.deepEqual(Object.keys(NOTES).sort(), Object.keys(CARDS).sort());
  for (const [key, text] of Object.entries(NOTES)) { const n = text.split(' ').length; assert.ok(n >= 25 && n <= 60 && !/[—–!<>\n]/.test(text), `${key}: ${n} words`); }
});
