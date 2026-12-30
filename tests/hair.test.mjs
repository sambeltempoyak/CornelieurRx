// Her hair moves by itself (src/ui/ocha-hair.js): a made-up head, chest and arm, and four locks. Nothing here comes from her real model.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import { liveHair } from '../src/ui/ocha-hair.js';

const LEN = 0.12, BONES = 4, AT = [-0.12, -0.04, 0.04, 0.12];
function her(dials = {}) {
  const figure = new T.Group(), chest = new T.Bone(), head = new T.Bone(), hair = new T.Group(), root = new T.Bone(); figure.add(chest); chest.position.set(0, 1.2, 0); chest.add(head); head.position.set(0, 0.25, 0);
  head.add(hair); hair.position.set(0, -1.45, 0); hair.add(root); root.name = 'hair_root';
  const locks = AT.map((x, i) => {
    let up = root; const j = []; for (let k = 0; k <= BONES; k++) { j.push(x, 1.5 - k * LEN, -0.2); if (k < BONES) { const b = new T.Bone(); b.name = `hair_lock${i}_0${k + 1}`; up.add(b); b.position.set(k ? 0 : x, k ? -LEN : 1.5, k ? 0 : -0.2); up = b; } }
    return { b: 'lock' + i, j, near: [i - 1, i + 1].filter(n => n >= 0 && n < AT.length) };
  });
  figure.updateMatrixWorld(true);
  const a = new T.Vector3(-0.15, 1.2, -0.02), b = new T.Vector3(0.15, 1.2, -0.02), inv = chest.matrixWorld.clone().invert();
  const body = { chest, chestInv: inv.clone(), round: [{ bone: chest, line: new T.Line3(a, b), a: a.clone().applyMatrix4(inv), b: b.clone().applyMatrix4(inv), r: 0.12, firm: 1 }] };
  const live = liveHair(hair, { root: [0, 0, 0], locks, chest: [1.42, 1.27], ...dials }, figure); live.wear(body);
  // where each joint is, read from the bones, as it would be drawn
  const joints = () => { figure.updateMatrixWorld(true); return locks.map((_, i) => { const l = []; for (let k = 1; k <= BONES; k++) l.push(new T.Vector3().setFromMatrixPosition(hair.getObjectByName(`hair_lock${i}_0${k}`).matrixWorld)); l.push(new T.Vector3(0, -LEN, 0).applyMatrix4(hair.getObjectByName(`hair_lock${i}_0${BONES}`).matrixWorld)); return l; }); };
  return { figure, chest, head, live, joints };
}
const run = (h, secs, each = () => {}, dt = 1 / 30, wind = {}) => { for (let t = 0; t < secs; t += dt) { each(t); h.live.step(dt, wind); } };

test('at rest every lock hangs where it was made to hang', () => {
  const h = her(); run(h, 1); h.joints().forEach((l, i) => l.forEach((p, k) => assert.ok(p.distanceTo(new T.Vector3(AT[i], 1.5 - k * LEN, -0.2)) < 0.002)));
});
test('the ends come along late, swing past and come to rest', () => {
  const h = her(); run(h, 0.5); const tip = () => h.joints()[1][BONES].x; const from = tip(), seen = [];
  run(h, 3, t => { h.chest.position.x = Math.min(0.2, t); seen.push(tip() - from); });
  assert.ok(seen[5] < 0.13, 'late'); assert.ok(Math.max(...seen) > 0.205, 'past it'); assert.ok(Math.abs(seen.at(-1) - 0.2) < 0.004, 'at rest again');
});
test("a laptop's own dials: it comes along late too, but hardly swings back", () => {
  const swing = dials => { const h = her(dials); run(h, 0.5); const tip = () => h.joints()[1][BONES].x, from = tip(), seen = []; run(h, 3, t => { h.chest.position.x = Math.min(0.2, t); seen.push(tip() - from); }); return seen; };
  const phone = swing(), laptop = swing({ pull: [0.2, 0.05], air: 0.22, along: 0.16, reach: [0.012, 0.075], link: 0.45 }), past = l => Math.max(...l) - 0.2;
  assert.ok(laptop[5] < 0.155, 'late ' + laptop[5]); assert.ok(past(laptop) < past(phone) * 0.6, past(laptop) + ' against ' + past(phone)); assert.ok(Math.abs(laptop.at(-1) - 0.2) < 0.004, 'at rest');
});
test('turned by a finger, her hair stays behind for a moment', () => {
  const h = her(); run(h, 0.5); let most = 0; run(h, 0.3, t => { h.figure.rotation.y = t * 4; most = Math.max(most, h.live.off()); }); assert.ok(most > 0.03 && most < 0.16, String(most)); run(h, 3); assert.ok(h.live.off() < 0.004);
});
test('no picture rate, pause or jump tears it: lengths stay, nothing flies off', () => {
  for (const dt of [1 / 120, 1 / 60, 1 / 30, 0.1]) {
    const h = her(); run(h, 4, t => { h.chest.rotation.set(0.4 * Math.sin(5 * t), Math.sin(3 * t), 0.3 * Math.sin(7 * t)); h.head.rotation.y = 0.7 * Math.sin(6 * t); if (t > 2) h.chest.position.x = 1; }, dt, { z: -0.13, y: 0.03, gust: 0.03 });
    for (const l of h.joints()) for (let k = 1; k < l.length; k++) { assert.ok(Math.abs(l[k].distanceTo(l[k - 1]) - LEN) < 1e-4); assert.ok(l[k].distanceTo(l[0]) < BONES * LEN + 1e-3); }
    h.live.step(5); const a = h.joints()[0][BONES]; h.live.step(1 / 30); assert.ok(a.distanceTo(h.joints()[0][BONES]) < 0.004, 'after a long pause it hangs, it does not whip');
  }
});
test('it stays out of her back, however she leans', () => {
  const h = her(), line = new T.Line3(), c = new T.Vector3(); let least = 9;
  run(h, 4, t => { h.head.rotation.x = -0.6 * Math.abs(Math.sin(2 * t)); if (t > 0.1) { const J = h.joints(); line.set(new T.Vector3(-0.15, 0, -0.02).applyMatrix4(h.chest.matrixWorld), new T.Vector3(0.15, 0, -0.02).applyMatrix4(h.chest.matrixWorld)); for (const l of J) for (const p of l) { line.closestPointToPoint(p, true, c); least = Math.min(least, p.distanceTo(c)); } } });
  assert.ok(least > 0.118, String(least));
});
test('a picture of it costs next to nothing', () => {
  const h = her(); run(h, 1); const t0 = performance.now(); for (let i = 0; i < 600; i++) h.live.step(1 / 30, { gust: 0.01 }); const ms = (performance.now() - t0) / 600; assert.ok(ms < 1, ms + ' ms');
});
