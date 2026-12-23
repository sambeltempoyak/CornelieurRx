import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { PLUSHIES, PLUSH, plushDue } from '../src/content/plushies.js';
import { TOYS, toy } from '../src/ui/plush-shape.js';
import { Pile } from '../src/ui/plush-soft.js';

const made = Object.fromEntries(PLUSHIES.map(p => [p.id, toy(p.id)]));

test('twelve soft toys, one more for every ten buildings', () => {
  assert.equal(PLUSHIES.length, 12); assert.deepEqual(PLUSHIES.map(p => p.at), Array.from({ length: 12 }, (_, i) => 10 * (i + 1)));
  assert.equal(plushDue([], 9), null); assert.equal(plushDue([], 10).id, PLUSHIES[0].id);
  assert.equal(plushDue([PLUSHIES[0].id], 19), null); assert.equal(plushDue([PLUSHIES[0].id], 20).id, PLUSHIES[1].id);
  assert.equal(plushDue(PLUSHIES.map(p => p.id), 120), null);
});
test('each toy has a body, a picture, a live animal and a story', () => {
  const here = new Set(['husky', 'corgi', 'cat']);
  for (const p of PLUSHIES) {
    assert.ok(TOYS[p.id] && PLUSH[p.id] === p && p.name && p.what && p.say, p.id);
    assert.ok(existsSync(new URL(`../assets/plush/${p.id}.webp`, import.meta.url)), p.id + ' picture');
    assert.ok(here.has(p.kind) || existsSync(new URL(`../assets/jog/${p.kind}.bin`, import.meta.url)), p.id + ' animal');
    const t = made[p.id]; assert.ok(t.balls.length <= 8 && t.index.length / 3 < 9000 && t.position.every(Number.isFinite), p.id);
  }
});
test('the heap comes to rest, and again after one toy has been pulled out', () => {
  const pile = new Pile(1.5), body = PLUSHIES.map((p, i) => pile.add(p.id, made[p.id].balls, Math.sin(i * 7), .6 + i * .8, 0));
  const rest = () => { let n = 0; while (pile.step(1 / 60) && n < 1500) n++; return n; };
  assert.ok(rest() < 1500); for (const b of body) assert.ok(Number.isFinite(b.x + b.y) && Math.abs(b.x) < 1.7 && b.y > 0, b.id);
  pile.hold(body[0], body[0].x, body[0].y); for (let i = 0; i < 60; i++) { pile.move(body[0], 0, i * .05); pile.step(1 / 60); } pile.drop(body[0]);
  assert.ok(rest() < 1500); assert.ok(body.every(b => Math.abs(b.x) < 1.7 && b.y > 0));
});
test('the page never says how many toys there are', () => {
  const src = readFileSync(new URL('../src/screens/plushies.js', import.meta.url), 'utf8');
  assert.ok(!/\bof (12|twelve)\b|length\} of/.test(src));
});
