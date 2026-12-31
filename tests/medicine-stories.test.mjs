// The cards of the medicines in her study: seven pages each, always the same seven, and the papers they stand with.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MEDS } from '../src/content/formulary.js';
import { PAPERS, STORIES } from '../src/content/medicine-stories.js';

const TITLES = ['What it is for', 'How it works', 'Precautions', 'The story', 'The science', 'Fun fact', 'An open question'];

test('every medicine has its cards, and no card is left over', () => {
  assert.equal(MEDS.length, 241);
  assert.deepEqual(Object.keys(STORIES).sort(), MEDS.map(m => m.id).sort());
});

test('a medicine has these seven pages, in this order', () => {
  for (const [id, [, ...cards]] of Object.entries(STORIES)) assert.deepEqual(cards.map(c => c[0]), TITLES, id);
});

test('every page has its text, in the words of the game, and short enough for the card', () => {
  for (const [id, [, ...cards]] of Object.entries(STORIES)) for (const [title, text, ...more] of cards) {
    const at = `${id}, ${title}`;
    assert.equal(more.length, 0, at);
    assert.ok(text === text.trim() && text.length > 20 && text.length < 760, `${at}: ${text.length} letters`);
    assert.ok(!/[—!<>]|\bTODO\b|undefined/.test(text), `${at}: ${text}`);
    assert.equal(text.split('\n\n').length, title === 'The science' ? 2 : 1, `${at}: paragraphs`);
    assert.ok(text.split('\n\n').every(p => p.trim() && !p.includes('\n')), `${at}: an empty paragraph or a stray break`);
  }
});

test('the last page ends with a question', () => {
  for (const [id, story] of Object.entries(STORIES)) assert.ok(story.at(-1)[1].endsWith('?'), id);
});

test('every medicine keeps its papers, and no paper is left over', () => {
  const used = new Set();
  for (const [id, [papers]] of Object.entries(STORIES)) { assert.ok(papers.length, id); for (const p of papers) { assert.ok(PAPERS[p], `${id}: ${p}`); used.add(p); } }
  assert.deepEqual(Object.keys(PAPERS).filter(p => !used.has(p)), []);
});
