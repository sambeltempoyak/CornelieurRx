import test from 'node:test';
import assert from 'node:assert/strict';
import { makeRng } from '../src/core/rng.js';
import { makeBoard, findMatches, hasMove, collapse, countKinds, longestRun } from '../src/games/counter/board.js';

test('new boards start with no matches and at least one move', () => {
  const rng = makeRng(1);
  for (let i = 0; i < 50; i++) { const g = makeBoard(rng, [1, 1, 1, 1, 1, 1]); assert.equal(findMatches(g).size, 0); assert.ok(hasMove(g)); }
});

test('a short medicine is rarer on the shelf', () => {
  const rng = makeRng(2); let rare = 0, common = 0;
  for (let i = 0; i < 30; i++) { const g = makeBoard(rng, [0.1, 1, 1, 1, 1, 1]); g.flat().forEach(t => t.k === 0 ? rare++ : t.k === 1 && common++); }
  assert.ok(rare < common / 3, `${rare} vs ${common}`);
});

test('collapse refills every cell and counts kinds', () => {
  const rng = makeRng(3);
  const g = makeBoard(rng, [1, 1, 1, 1, 1, 1]);
  g[0][0].k = 9; g[0][1].k = 9; g[0][2].k = 9; g[0][3].k = 9;
  const m = findMatches(g);
  assert.ok(m.size >= 4); assert.equal(countKinds(g, m)[9] >= 4, true); assert.equal(longestRun(g, m) >= 4, true);
  collapse(g, m, rng, [1, 1, 1, 1, 1, 1]);
  assert.ok(g.flat().every(t => t && Number.isInteger(t.k)));
});
