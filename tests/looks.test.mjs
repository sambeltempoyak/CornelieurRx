// The looks of the puzzle boards (ui/board-skins.js): each is whole, the page has what it needs for it, and her choice stays in her game.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { LOOKS, lookOf } from '../src/ui/board-skins.js';
import { migrate } from '../src/core/store.js';

const css = readFileSync(new URL('../styles/games.css', import.meta.url), 'utf8'), art = readFileSync(new URL('../src/ui/games-art.js', import.meta.url), 'utf8');

test('every look has its names, its words and its paints for both games', () => {
  assert.equal(new Set(LOOKS.map(l => l.id)).size, LOOKS.length); assert.ok(LOOKS.length >= 4); assert.equal(LOOKS[0].id, 'plum', 'the board as it always was comes first');
  for (const l of LOOKS) {
    for (const game of ['tatami', 'sudoku', 'fillomino']) { assert.ok(l.name[game].length <= 14, `${l.id}: a name fits under its small board`); assert.ok(l.say[game]); }
    assert.equal(l.mat.cloth.length, 3); for (const k of ['across', 'down']) assert.equal(l.mat[k].length, 3);
    assert.match(art, new RegExp(`\\n  ${l.tray}\\(g, x, y, C, pale`), `${l.id}: its tray can be painted`);
    if (l.id !== 'plum') assert.match(css, new RegExp(`#scr-games\\[data-look="${l.id}"\\] \\{`), `${l.id}: the page knows it`);
  }
  assert.equal(LOOKS.filter(l => l.ink).length, 1); assert.ok(existsSync(new URL('../assets/games/pills-ink.webp', import.meta.url)));
});

test('a board wears what she chose, each game its own', () => {
  assert.equal(lookOf('sudoku', {}).id, 'plum'); assert.equal(lookOf('sudoku', undefined).id, 'plum');
  assert.equal(lookOf('sudoku', { sudoku: 'ink' }).id, 'ink'); assert.equal(lookOf('tatami', { sudoku: 'ink' }).id, 'plum');
  assert.equal(lookOf('tatami', { tatami: 'from a later game' }).id, 'plum');
});

test('her choice stays in her game, also one from a later version; a damaged one falls back alone', () => {
  assert.deepEqual(migrate({ v: 5, coins: 7 }).looks, {});
  const s = migrate({ v: 5, coins: 7, looks: { sudoku: 'ink', tatami: 'later', x: 4 } }); assert.deepEqual(s.looks, { sudoku: 'ink', tatami: 'later' }); assert.equal(s.coins, 7);
  assert.deepEqual(migrate({ v: 5, looks: 'no' }).looks, {});
});
