// Her shoes (src/ui/ocha-shoes.js, docs/bones.md): heels or flats, and where ankle and toes bend in them. A made-up leg; nothing here comes from her real model.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import { SHOES, placeFeet, soled, bendShoes } from '../src/ui/ocha-shoes.js';
import { OUTFITS } from '../src/content/outfits.js';

const V = (...a) => new T.Vector3(...a), DEG = Math.PI / 180, near = (a, b, why, by = 1e-6) => assert.ok(Math.abs(a - b) < by, `${why}: ${a}, not ${b}`), pos = o => V().setFromMatrixPosition(o.matrixWorld);
// two legs with odd turns at rest, and a skin of five points a side: shin, heel, under the ankle, behind the ball, tip of the shoe
const PLACES = { Hips: [0, 1, 0] }, UP = { Foot: 'Leg', ToeBase: 'Foot', Toe_End: 'ToeBase' };
for (const [s, k] of [['Left', 1], ['Right', -1]]) Object.assign(PLACES, { [s + 'Leg']: [.1 * k, .5, 0], [s + 'Foot']: [.1 * k, .12, -.02], [s + 'ToeBase']: [.1 * k, .03, .1], [s + 'Toe_End']: [.1 * k, .02, .16] });
const SKIN = k => [[.1 * k, .4, 0], [.1 * k, .05, -.05], [.1 * k, .05, .02], [.1 * k, .01, .06], [.1 * k, .01, .15]];
function figure() {
  const B = {}, W = {}; let k = 0;
  for (const [n, p] of Object.entries(PLACES)) {
    const b = B[n] = new T.Bone(), s = /^(Left|Right)(.+)/.exec(n), up = s ? (UP[s[2]] ? s[1] + UP[s[2]] : 'Hips') : null, w = W[n] = new T.Matrix4().compose(V(...p), new T.Quaternion().setFromEuler(new T.Euler(.3 * ++k, .2 * k, -.17 * k)), V(1, 1, 1)); b.name = 'mixamorig' + n;
    (up ? w.clone().premultiply(W[up].clone().invert()) : w).decompose(b.position, b.quaternion, b.scale); if (up) B[up].add(b);
  }
  const names = Object.keys(B), g = new T.BufferGeometry(), ix = [], sw = [], by = [['Leg', 1], ['Foot', 1], ['Foot', 1], ['Foot', .5], ['ToeBase', 1]]; for (const s of ['Left', 'Right']) for (const [n, w] of by) { ix.push(names.indexOf(s + n), w < 1 ? names.indexOf(s + 'ToeBase') : 0, 0, 0); sw.push(w * 255, (1 - w) * 255, 0, 0); }
  g.setAttribute('position', new T.Float32BufferAttribute([...SKIN(1), ...SKIN(-1)].flat(), 3)); g.setAttribute('skinIndex', new T.Uint16BufferAttribute(ix, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(Uint8Array.from(sw, Math.round), 4, true));
  const m = new T.SkinnedMesh(g, new T.MeshBasicMaterial()); m.add(B.Hips); m.updateMatrixWorld(true); m.bind(new T.Skeleton(names.map(n => B[n]))); return { m, B, skin: i => { m.updateMatrixWorld(true); m.skeleton.update(); return m.applyBoneTransform(i, V().fromBufferAttribute(g.attributes.position, i)); } };
}
const shoe = o => ({ kind: 'made up', heel: 0, slope: 0, tip: [0, 0], ball: 0, ankle: 0, ...o });

test('every outfit has a line that says what is on her feet, and a heel has a slope', () => {
  for (const { id } of OUTFITS) assert.ok(SHOES[id], id + ' has no shoes');
  for (const [id, s] of Object.entries(SHOES)) {
    assert.ok(s.kind && s.heel >= 0 && s.heel < 110 && s.tip.length === 2, id); assert.equal(s.heel > 0, s.slope > 0, id + ': a heel slopes, a flat does not');
    if (s.heel) { const long = s.heel / Math.sin(s.slope * DEG); assert.ok(long > 95 && long < 190, `${id}: heel and slope belong to a foot ${long.toFixed(0)} mm from heel to ball`); } if (/^high (sandals|pumps)/.test(s.kind)) assert.ok(s.heel >= 60, id);
  }
});
test('ankle and toes are put where that foot has them, and her shoe does not move by it', () => {
  const f = figure(), was = SKIN(1).map((_, i) => f.skin(i)), ankle = pos(f.B.LeftFoot), ball = pos(f.B.LeftToeBase), feet = placeFeet(f.m, shoe({ ball: -30, ankle: 25 })); bendShoes(f.m, feet);
  f.m.updateMatrixWorld(true); near(pos(f.B.LeftFoot).sub(ankle).distanceTo(V(0, .025, 0)), 0, 'ankle'); near(pos(f.B.LeftToeBase).sub(ball).distanceTo(V(0, 0, -.03)), 0, 'ball'); was.forEach((p, i) => near(f.skin(i).distanceTo(p), 0, 'skin point ' + i, 1e-5));
  // and now the toes bend there: what lies before the new ball goes with them, what lies behind it stays
  f.B.LeftToeBase.quaternion.multiply(new T.Quaternion().setFromAxisAngle(V(1, 0, 0), .6)); assert.ok(f.skin(4).distanceTo(was[4]) > .02, 'the tip bends'); near(f.skin(2).distanceTo(was[2]), 0, 'under the ankle nothing bends', 1e-5);
});
test('a shoe that hung on its toes stands on its heel too, the front as flat as before', () => {
  const f = figure(), was = SKIN(1).map((_, i) => f.skin(i)), feet = placeFeet(f.m, shoe({ tip: [6, 0] })); bendShoes(f.m, feet); const down = f.skin(1);
  assert.ok(down.y < was[1].y - .002, 'the heel comes down'); near(f.skin(4).sub(pos(f.B.LeftToeBase)).angleTo(was[4].clone().sub(V(...PLACES.LeftToeBase))), 0, 'the front lies as it lay', 1e-5); near(f.skin(0).distanceTo(was[0]), 0, 'the leg stays', 1e-5); near(f.skin(6).distanceTo(V(...SKIN(-1)[1])), 0, 'the other foot had no need', 1e-5);
});
test('the points that touch the floor come along', () => {
  const f = figure(), at = p => p.flatMap(([x, y, z, w]) => [x * 1000, y * 1000, z * 1000, w]), own = (i, w) => { const p = f.skin(i).sub(V(...PLACES.LeftFoot)); return [p.x, p.y, p.z, w]; }, points = [at([own(1, 0), own(4, 100)]), at([own(1, 0)])];
  const feet = placeFeet(f.m, shoe({ tip: [5, 5], ball: -20, ankle: 15 })); bendShoes(f.m, feet); const now = soled(points, feet)[0];
  [1, 4].forEach((i, k) => near(f.skin(i).sub(pos(f.B.LeftFoot)).multiplyScalar(1000).distanceTo(V(...now.slice(4 * k, 4 * k + 3))), 0, 'point ' + i + ' in mm', .01)); assert.deepEqual(soled(points, null), points, 'an outfit without a line keeps the shoes of the kit sheet');
});
