// Skirts, coats and scarves move by themselves (src/ui/ocha-cloth.js): made-up hips, legs and a ring of cloth. Nothing here comes from her real model.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import { liveCloth } from '../src/ui/ocha-cloth.js';

const LEN = 0.12, TOP = 0.95, BONES = 4, R = 0.2, N = 8;
function her(feel) {
  const figure = new T.Group(), r = new T.Group(), b = {}, bone = (n, up, x, y, z = 0) => { const o = new T.Bone(); o.name = 'mixamorig:' + n; (up || r).add(o); o.position.set(x, y, z); return b[n] = o; };
  bone('Hips', null, 0, 1.04); bone('Spine', b.Hips, 0, 0.07); bone('Spine1', b.Spine, 0, 0.08); bone('Spine2', b.Spine1, 0, 0.09);
  for (const [s, x] of [['Left', 0.1], ['Right', -0.1]]) { bone(s + 'UpLeg', b.Hips, x, -0.08); bone(s + 'Leg', b[s + 'UpLeg'], 0, -0.4); bone(s + 'Foot', b[s + 'Leg'], 0, -0.45); }
  const sewn = new T.Object3D(); sewn.name = 'sewn_0'; b.Hips.add(sewn); sewn.position.set(0, -1.04, 0);
  const locks = [...Array(N).keys()].map(i => {
    const a = i / N * 2 * Math.PI, x = Math.sin(a) * R, z = Math.cos(a) * R, side = x > 0.01 ? 'LeftUpLeg' : x < -0.01 ? 'RightUpLeg' : 'Hips', j = [], w = []; let up = sewn;
    for (let k = 0; k <= BONES; k++) { j.push(x, TOP - k * LEN, z); w.push(k ? [[side, 0.5], ['Hips', 0.5]] : [['Hips', 1]]); if (k < BONES) { const o = new T.Bone(); o.name = `cloth_s${i}_0${k + 1}`; up.add(o); o.position.set(k ? 0 : x, k ? -LEN : TOP, k ? 0 : z); up = o; } }
    return { b: 's' + i, j, w, near: [(i + N - 1) % N, (i + 1) % N] };
  });
  figure.add(r); figure.updateMatrixWorld(true);
  const live = liveCloth(r, [{ root: 'sewn_0', kind: 'ring', locks, feel }], figure), at = (i, k) => { figure.updateMatrixWorld(true); return new T.Vector3().setFromMatrixPosition(r.getObjectByName(`cloth_s${i}_0${k}`).matrixWorld); };
  return { figure, b, live, at };
}
const run = (h, secs, each = () => {}, dt = 1 / 30, wind = {}) => { for (let t = 0; t < secs; t += dt) { each(t); h.live.step(dt, wind); } };

test('standing still, the skirt hangs as it was sewn', () => {
  const h = her(); run(h, 1); for (let i = 0; i < N; i++) for (let k = 1; k <= BONES; k++) { const a = i / N * 2 * Math.PI; assert.ok(h.at(i, k).distanceTo(new T.Vector3(Math.sin(a) * R, TOP - (k - 1) * LEN, Math.cos(a) * R)) < 0.004); }
});
test('a leg stepping forward takes the cloth over it along', () => {
  const h = her(); run(h, 0.5); const from = h.at(1, BONES).z, back = h.at(6, BONES).z; run(h, 2, t => { h.b.LeftUpLeg.rotation.x = -Math.min(0.6, t); });
  assert.ok(h.at(1, BONES).z - from > 0.05, 'over the leg'); assert.ok(Math.abs(h.at(6, BONES).z - back) < 0.06, 'the other side hardly');
});
test('it comes late in a turn and is calm again after it', () => {
  const h = her(); run(h, 0.5); let most = 0; run(h, 0.4, t => { h.b.Hips.rotation.y = 5 * t; most = Math.max(most, h.live.off()); }); assert.ok(most > 0.02 && most < 0.16, String(most)); run(h, 3); assert.ok(h.live.off() < 0.006);
});
test('the first bone of a strand stays with the cloth above it when the hips move', () => {
  const h = her(); run(h, 0.5); run(h, 1, t => { h.b.Hips.position.x = 0.2 * t; h.b.Hips.rotation.z = 0.3 * t; });
  h.figure.updateMatrixWorld(true); const want = new T.Vector3(0, TOP - 1.04, R).applyMatrix4(h.b.Hips.matrixWorld); assert.ok(h.at(0, 1).distanceTo(want) < 1e-3);
});
test('no picture rate or pause tears it', () => {
  for (const dt of [1 / 120, 1 / 30, 0.1]) { const h = her(); run(h, 3, t => { h.b.Hips.rotation.y = 2 * Math.sin(4 * t); h.b.LeftUpLeg.rotation.x = -Math.abs(Math.sin(5 * t)); if (t > 1.5) h.figure.position.x = 2; }, dt, { z: -0.13, y: 0.03, gust: 0.03 });
    for (let i = 0; i < N; i++) for (let k = 2; k <= BONES; k++) assert.ok(Math.abs(h.at(i, k).distanceTo(h.at(i, k - 1)) / LEN - 1.65) < 1.35 + 1e-6); h.live.step(5); assert.ok(Number.isFinite(h.live.off())); }
});
test('an open layer over another one swings out, hardly in', () => {
  const inmost = feel => { const h = her(feel); let m = 0; run(h, 3, t => { h.b.Hips.position.z = 0.12 * Math.sin(7 * t); const p = new T.Vector3(); h.figure.updateMatrixWorld(true); h.b.Hips.getWorldPosition(p); for (const i of [0, 4]) { const c = h.at(i, BONES); m = Math.max(m, R - Math.abs(c.z - p.z)); } }); return m; };
  const free = inmost(), held = inmost({ inward: [0.002, 0.004] }); assert.ok(free > 0.02, String(free)); assert.ok(held < free * 0.5, held + ' of ' + free);
});
test('an unknown bone or piece is told, not drawn wrongly', () => {
  const r = new T.Group(); for (const n of ['Spine2', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'RightUpLeg', 'RightLeg', 'RightFoot']) { const o = new T.Bone(); o.name = n; r.add(o); }
  assert.throws(() => liveCloth(r, [{ root: 'none', kind: 'ring', locks: [] }], new T.Group()), /cloth none/);
});
