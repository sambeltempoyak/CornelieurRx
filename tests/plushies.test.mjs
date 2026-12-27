import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { PLUSHIES, PLUSH, plushDue } from '../src/content/plushies.js';
import { NOTES } from '../src/content/plushie-notes.js';
import { BODIES } from '../src/ui/plush-bodies.js';
import { SHEETS } from '../src/ui/critter-sheets.js';
import { Pile } from '../src/ui/plush-soft.js';

test('twelve soft toys, one more for every ten buildings, by lot', () => {
  assert.equal(PLUSHIES.length, 12); const ids = PLUSHIES.map(p => p.id);
  assert.equal(plushDue([], 9), null); assert.equal(plushDue(['viola'], 19), null); assert.equal(plushDue(ids, 120), null);
  // whichever she has, every one of the others can come, and none she has
  const seen = new Set(); for (let i = 0; i < 100; i++) seen.add(plushDue(['viola', 'romeo'], 30, () => i / 100).id); assert.equal(seen.size, 10); assert.ok(!seen.has('viola') && !seen.has('romeo'));
  const have = []; for (let b = 1; b <= 120; b++) { const p = plushDue(have, b); if (p) have.push(p.id); assert.equal(have.length, Math.floor(b / 10)); } assert.deepEqual([...have].sort(), [...ids].sort());
});
test('a toy chosen for one account comes before the others, and the rest is by lot as ever', () => {
  for (let i = 0; i < 40; i++) { assert.equal(plushDue([], 10, () => i / 40, 'viola').id, 'viola'); assert.equal(plushDue(['larry'], 20, () => i / 40, 'viola').id, 'viola'); }
  assert.equal(plushDue([], 9, Math.random, 'viola'), null); assert.equal(plushDue(['larry'], 19, Math.random, 'viola'), null);
  // after Viola, Hamish (his id in a save is the one of the toy he replaced); and he is the next one for an account that has others already
  for (let i = 0; i < 40; i++) { assert.equal(PLUSH[plushDue(['viola'], 20, () => i / 40, 'viola').id].name, 'Hamish'); assert.equal(plushDue(['viola', 'larry', 'pudding'], 40, () => i / 40, 'viola').id, 'foxglove'); }
  const seen = new Set(); for (let i = 0; i < 100; i++) seen.add(plushDue(['viola', 'foxglove'], 30, () => i / 100, 'viola').id); assert.equal(seen.size, 10);
  const any = new Set(); for (let i = 0; i < 110; i++) any.add(plushDue(['viola'], 20, () => i / 110).id); assert.equal(any.size, 11);   // for everybody else, chance
  assert.ok(plushDue([], 10, () => 0, 'no-such-toy'));
});
test('a toy whose animal was changed keeps its place in a save', () => {
  assert.deepEqual(['pudding', 'crumpet', 'foxglove', 'vida', 'willow', 'billy', 'sheep', 'pelican', 'raven', 'romeo'].map(id => PLUSH[id].name), ['Togo', 'Athena', 'Hamish', 'Sefton', 'Winter', 'Punch', 'Wallace', 'Winnie', 'The unicorn', 'The Jade Rabbit']);
  for (const p of PLUSHIES) assert.ok(p.src.length % 2 === 0 && p.src.every((s, i) => s && (i % 2 === 0 || /^https:/.test(s))), p.name + ' has a source');
});
test('each toy has a body, a picture, a live animal and a story', () => {
  const heavy = f => statSync(new URL(f, import.meta.url)).size; let all = 0;
  for (const p of PLUSHIES) {
    assert.ok(BODIES[p.id].balls.length <= 8 && PLUSH[p.id] === p && p.name && p.what && p.say, p.id);
    const kb = heavy(`../assets/plush/${p.art}.webp`) / 1024; all += kb; assert.ok(kb < 40, p.id + ' picture is light');
    assert.ok(SHEETS[p.kind]?.front.walk, p.id + ' animal'); assert.ok(heavy(`../assets/walk/${p.kind}.webp`) < 90 * 1024, p.kind + ' is light');
  }
  assert.ok(all < 400);
  // the light bodies: her phone draws her own 3D figure as well
  let weight = 0; for (const p of PLUSHIES) { const b = readFileSync(new URL(`../assets/plush/body/${p.art}.bin`, import.meta.url)), n = b.readUInt16LE(0), m = b.readUInt16LE(2); assert.equal(b.length, 4 + n * 22 + m * 2); assert.ok(m / 3 < 3000, p.id + ' is a coarse body'); weight += b.length + heavy(`../assets/plush/body/${p.art}.webp`); } assert.ok(weight < 750 * 1024);
});
test('the heap comes to rest, and again after one toy has been pulled out', () => {
  const pile = new Pile(2.9), body = PLUSHIES.map((p, i) => pile.add(p.id, BODIES[p.id].balls, Math.sin(i * 7) * .9, .6 + i * .8, 0));
  const rest = () => { let n = 0; while (pile.step(1 / 60) && n < 1500) n++; return n; };
  assert.ok(rest() < 1500); for (const b of body) assert.ok(Number.isFinite(b.x + b.y) && Math.abs(b.x) < 1.7 && b.y > 0, b.id);
  pile.hold(body[0], body[0].x, body[0].y); for (let i = 0; i < 60; i++) { pile.move(body[0], 0, i * .05); pile.step(1 / 60); } pile.drop(body[0]);
  assert.ok(rest() < 1500); assert.ok(body.every(b => Math.abs(b.x) < 1.7 && b.y > 0));
});
test('the back of every tag: medicine first, each line with its source, short enough for a small phone', () => {
  for (const p of PLUSHIES) {
    const n = NOTES[p.art]; assert.ok(n && n.length >= 2 && n.length <= 3, p.name); assert.ok(p.id === 'larry' || n[0][0] === 'Medicine', p.name + ' and medicine');
    for (const [what, say, name, url] of n) assert.ok(what && say && name && /^https:/.test(url), p.name + ': ' + what); assert.ok(n.reduce((a, l) => a + l[1].length, 0) <= 410, p.name + ' fits');
  }
  // what is a tale says so in front
  for (const p of PLUSHIES.filter(p => ['unicorn', 'jade-rabbit'].includes(p.art))) assert.match(p.what, /legend/i);
});
test('the page never says how many toys there are', () => {
  const src = readFileSync(new URL('../src/screens/plushies.js', import.meta.url), 'utf8');
  assert.ok(!/\bof (12|twelve)\b|length\} of/.test(src));
});
test('nothing of the toys is fetched or run before their room is open', () => {
  const text = f => readFileSync(new URL(f, import.meta.url), 'utf8'), page = text('../src/screens/plushies.js');
  assert.ok(/await import\('\.\.\/ui\/plush-scene\.js'\)/.test(page) && !/^import .*plush-(scene|soft|toy)/m.test(page)); assert.ok(!/plush-(scene|soft)/.test(text('../src/screens/mansion.js')));
});
test('the room can arrive as a picture: light, and drawn at the size of the real one', () => {
  for (const f of ['room', 'room-lit', 'room-wide', 'room-wide-lit', 'seat-tall', 'seat-wide']) assert.ok(statSync(new URL(`../assets/plush/${f}.webp`, import.meta.url)).size < 60 * 1024, f);
  const pile = new Pile(3), t = pile.add('larry', BODIES.larry.balls, 0, 9, .4); pile.place(t, .5, 4, { v: 2 }); assert.ok(Math.hypot(t.cx - .5, t.cy - 4) < 1e-6 && t.a === 0); pile.step(); assert.ok(t.cy < 4);
});
