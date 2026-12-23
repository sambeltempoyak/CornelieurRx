import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import { plan, along } from '../src/ui/ocha-legs.js';

const foot = (x, z) => ({ p: new T.Vector3(x, 0.12, z), q: new T.Quaternion(), k: new T.Vector3(x, 0.54, z + 0.05) });
const stance = (l, r) => ({ hips: new T.Quaternion(), feet: [foot(...l), foot(...r)] }), fwd = new T.Vector3(0, 0, 1);
const leftOver = stance([-0.01, 0.09], [0.07, -0.1]), rightOver = stance([-0.01, -0.1], [0, 0.11]), open = stance([0.2, 0], [-0.16, 0]);
const way = (A, B) => { const s = plan(A, B); return { s, at: u => along(s, A, u, fwd) }; };

for (const [name, A, B] of [['crossed to open', leftOver, open], ['open to crossed', open, leftOver], ['one crossing to the other', leftOver, rightOver], ['and back', rightOver, leftOver]]) {
  test(`her legs: ${name} goes through a normal stand`, () => {
    const { s, at } = way(A, B); let uncrossed = 0;
    for (const [u, S] of [[0, A], [1, B]]) at(u).forEach((f, i) => assert.ok(f.p.distanceTo(S.feet[i].p) < 1e-6, `at ${u} the feet are where the pose has them`));
    for (let u = 0; u <= 1; u += 0.01) {
      const [l, r] = at(u); if (l.p.x - r.p.x > 0.15) uncrossed++;
      if (l.p.y < 0.17 && r.p.y < 0.17) assert.ok(Math.hypot(l.p.x - r.p.x, l.p.z - r.p.z) > 0.15, `feet on the floor keep clear of each other (at ${u.toFixed(2)})`);
      assert.ok(!(l.p.y > 0.15 && r.p.y > 0.15), 'one foot always stands');
    }
    assert.ok(uncrossed > 10); assert.ok(s.some(x => x.round), 'the crossing foot is lifted round');
  });
}
test('her legs: nothing to do between two poses with the same feet', () => { assert.equal(plan(leftOver, leftOver).length, 0); assert.equal(plan(open, stance([0.21, 0.01], [-0.16, 0])).length, 0); });
