// Her joints move as a body's do, whatever a clip asks (src/ui/ocha-bones.js, docs/bones.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import { Body, placeElbows, soft, HUMAN, ELBOWS } from '../src/ui/ocha-bones.js';

const V = (...a) => new T.Vector3(...a), DEG = Math.PI / 180, FPS = 30, near = (a, b, why, by = 1e-3) => assert.ok(Math.abs(a - b) < by, `${why}: ${a}, not ${b}`);
// a made-up figure, in metres: arms a little out from her sides, elbows a little bent; every bone turned some odd way at rest, as a rig from elsewhere has them
const PLACES = { Hips: [0, 1, 0], Spine: [0, 1.1, 0], Spine1: [0, 1.2, 0], Spine2: [0, 1.3, 0], Neck: [0, 1.45, 0], Head: [0, 1.52, .01] };
for (const [s, k] of [['Left', 1], ['Right', -1]]) Object.assign(PLACES, { [s + 'Shoulder']: [.03 * k, 1.42, 0], [s + 'Arm']: [.13 * k, 1.4, 0], [s + 'ForeArm']: [.25 * k, 1.18, -.01], [s + 'Hand']: [.34 * k, .98, .05], [s + 'HandMiddle1']: [.37 * k, .91, .07], [s + 'HandIndex1']: [.36 * k, .915, .095], [s + 'HandPinky1']: [.375 * k, .92, .035] });
const UNDER = n => ({ Hips: null, Spine: 'Hips', Spine1: 'Spine', Spine2: 'Spine1', Neck: 'Spine2', Head: 'Neck' }[n] ?? (n === 'Hips' ? null : (([, s, b]) => (b === 'Shoulder' ? 'Spine2' : s + { Arm: 'Shoulder', ForeArm: 'Arm', Hand: 'ForeArm' }[b] || s + 'Hand').replace(/undefined$/, 'Hand'))(/^(Left|Right)(.+)$/.exec(n))));
function figure() {
  const B = {}, W = {}; let k = 0;
  for (const [n, p] of Object.entries(PLACES)) {
    const b = B[n] = new T.Bone(), up = UNDER(n), w = W[n] = new T.Matrix4().compose(V(...p), new T.Quaternion().setFromEuler(new T.Euler(.3 * ++k, .2 * k, -.17 * k)), V(1, 1, 1)); b.name = 'mixamorig' + n;
    (up ? w.clone().premultiply(W[up].clone().invert()) : w).decompose(b.position, b.quaternion, b.scale); if (up) B[up].add(b);
  }
  const g = new T.BufferGeometry(), at = [[.25, 1.18, -.01], [.29, 1.08, .02], [-.25, 1.18, -.01]], names = Object.keys(B), i = s => names.indexOf(s + 'ForeArm');
  g.setAttribute('position', new T.Float32BufferAttribute(at.flat(), 3)); g.setAttribute('skinIndex', new T.Uint16BufferAttribute([i('Left'), 0, 0, 0, i('Left'), 0, 0, 0, i('Right'), 0, 0, 0], 4)); g.setAttribute('skinWeight', new T.Float32BufferAttribute([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], 4));
  const m = new T.SkinnedMesh(g, new T.MeshBasicMaterial()); m.add(B.Hips); m.updateMatrixWorld(true); m.bind(new T.Skeleton(Object.values(B))); return { m, B, rest: Object.fromEntries(Object.entries(B).map(([n, b]) => [n, b.quaternion.clone()])) };
}
const pos = o => V().setFromMatrixPosition(o.matrixWorld), way = o => { const q = new T.Quaternion(); o.matrixWorld.decompose(V(), q, V()); return q; };
// a clip that turns bones in her own space, as said by `ask(t)` -> { bone: [axis, degrees] }, t from 0 to 1
function clip(f, ask, secs = 1) {
  const n = secs * FPS + 1, times = Array.from({ length: n }, (_, i) => i / FPS), rows = {}; f.m.updateMatrixWorld(true); const stand = Object.fromEntries(Object.entries(f.B).map(([k, b]) => [k, way(b)]));
  for (let i = 0; i < n; i++) for (const [b, [axis, deg]] of Object.entries(ask(i / (n - 1)))) { const W = stand[b], q = f.rest[b].clone().multiply(W.clone().invert().multiply(new T.Quaternion().setFromAxisAngle(axis.clone().normalize(), deg * DEG)).multiply(W)); (rows[b] ||= []).push(...q.toArray()); }
  return new T.AnimationClip('x', secs, Object.entries(rows).map(([b, v]) => new T.QuaternionKeyframeTrack(`mixamorig${b}.quaternion`, times, v)));
}
function play(f, c, see) { const read = c.tracks.map(t => [f.B[t.name.replace(/^mixamorig|\.quaternion$/g, '')], t.createInterpolant()]), n = Math.round(c.duration * FPS) + 1; for (let i = 0; i < n; i++) { for (const [n2, q] of Object.entries(f.rest)) f.B[n2].quaternion.copy(q); for (const [b, r] of read) b.quaternion.fromArray(r.evaluate(i / FPS)).normalize(); f.m.updateMatrixWorld(true); see(i); } for (const [n2, q] of Object.entries(f.rest)) f.B[n2].quaternion.copy(q); f.m.updateMatrixWorld(true); }
// an elbow, seen from its upper arm: how far it bends, and how far the forearm then stands beside the one plane it bends in (degrees)
function elbow(f, c, s) { const seen = [], a = pos(f.B[s + 'ForeArm']).sub(pos(f.B[s + 'Arm'])).applyQuaternion(way(f.B[s + 'Arm']).invert()).normalize(); play(f, c, () => seen.push(pos(f.B[s + 'Hand']).sub(pos(f.B[s + 'ForeArm'])).applyQuaternion(way(f.B[s + 'Arm']).invert()).normalize())); const bend = seen.map(l => a.angleTo(l) / DEG), most = seen[bend.indexOf(Math.max(...bend))], n = a.clone().cross(most).normalize(); return { bend, beside: seen.map(l => Math.abs(Math.asin(l.dot(n))) / DEG), back: seen.filter((l, i) => bend[i] > 12 && a.clone().cross(l).dot(n) < 0).length }; }

const wild = t => ({ LeftArm: [V(1, .3, -.4), 90 * Math.sin(3 * t)], LeftForeArm: [V(.2, 1, .5), 100 * Math.sin(5 * t)], LeftHand: [V(1, -2, .4), 80 * Math.sin(4 * t)], RightArm: [V(-.4, .8, 1), -70 * Math.sin(4 * t)], RightForeArm: [V(1, -.6, .1), 110 * Math.sin(3 * t)], RightHand: [V(-.3, 1, 1), 95 * Math.sin(6 * t)] });
test('an elbow is a hinge: whatever a clip asks, it bends to one side only and no further than an elbow does', () => {
  const f = figure(), body = new Body(f.m), c = body.keep(clip(f, wild, 4));
  for (const s of ['Left', 'Right']) { const { bend, beside, back } = elbow(f, c, s); assert.ok(Math.max(...bend) > 60, 'it bends at all'); assert.equal(back, 0, s + ' bent backwards'); beside.forEach((x, i) => assert.ok(x < (bend[i] > 25 ? 8 : 15), `${s}: ${x} degrees aside, bent ${bend[i]}`)); assert.ok(Math.max(...bend) <= HUMAN.elbow[1] + .1 && Math.min(...bend) >= HUMAN.elbow[0] - .1, `${s}: ${Math.min(...bend)} to ${Math.max(...bend)}`); }
});
test('her hand stays where the clip has it when her arm can do that', () => {
  const f = figure(), ask = t => ({ LeftArm: [V(1, 0, .3), -60 * Math.sin(Math.PI * t)], LeftForeArm: [V(1, .2, 0), -50 * Math.sin(Math.PI * t)] }), at = [], turned = []; play(f, clip(f, ask), () => { at.push(pos(f.B.LeftHand)); turned.push(way(f.B.LeftHand)); });
  play(f, new Body(f.m).keep(clip(f, ask)), i => { near(pos(f.B.LeftHand).distanceTo(at[i]), 0, 'moved', 2e-3); near(way(f.B.LeftHand).angleTo(turned[i]) / DEG, 0, 'turned', 1); });
});
test('a hand wrung right round is held to what a forearm can turn', () => {
  const f = figure(), b = new Body(f.m), wring = clip(f, t => ({ LeftHand: [pos(f.B.LeftHand).sub(pos(f.B.LeftForeArm)), 175 * t] })), last = c => { let q; play(f, c, () => { q = way(f.B.LeftForeArm).invert().multiply(way(f.B.LeftHand)); }); return q; }, own = way(f.B.LeftForeArm).invert().multiply(way(f.B.LeftHand));
  assert.ok(last(wring).angleTo(own) / DEG > 170); const held = last(b.keep(wring)).angleTo(own) / DEG; assert.ok(held < 140, 'held at ' + held);
});
test('neck and back stop where a neck and a back do, and what is within that is not touched', () => {
  const up = V(0, 1, 0), f = figure(), b = new Body(f.m), turn = (c, a, z) => { let most = 0; const from = way(f.B[a]).invert().multiply(way(f.B[z])); play(f, c, () => { most = Math.max(most, way(f.B[a]).invert().multiply(way(f.B[z])).angleTo(from) / DEG); }); return most; };
  assert.ok(turn(b.keep(clip(f, t => ({ Neck: [up, 70 * t], Head: [up, 60 * t] }))), 'Spine2', 'Head') < HUMAN.neck.turn + HUMAN.ease + .5);
  assert.ok(turn(b.keep(clip(f, t => ({ Spine: [up, 30 * t], Spine1: [up, 30 * t], Spine2: [up, 30 * t] }))), 'Hips', 'Spine2') < HUMAN.back.turn + HUMAN.ease + .5);
  const calm = clip(f, t => ({ Neck: [up, 20 * t], Head: [up, 10 * t] })), same = calm.tracks.map(t => [...t.values]); b.keep(calm); calm.tracks.slice(0, 2).forEach((t, i) => assert.deepEqual([...t.values], same[i]));
});
test('kept once is kept: what is human already stays nearly as it is', () => {
  const f = figure(), b = new Body(f.m), once = b.keep(clip(f, wild, 2)), A = [], B = []; play(f, once, () => A.push(pos(f.B.LeftHand), pos(f.B.RightForeArm))); play(f, b.keep(once.clone()), () => B.push(pos(f.B.LeftHand), pos(f.B.RightForeArm))); const off = A.map((p, i) => p.distanceTo(B[i])).sort((x, y) => x - y); assert.ok(off[Math.floor(off.length * .9)] < .03, 'moved ' + off[Math.floor(off.length * .9)]);
});
test('an elbow is put where it is seen: her skin and her hand stay, her arm keeps its bow', () => {
  const f = figure(), skin = i => f.m.applyBoneTransform(i, V().fromBufferAttribute(f.m.geometry.attributes.position, i)), was = [0, 1, 2].map(skin), hand = pos(f.B.LeftHand), a = pos(f.B.LeftArm), before = f.B.LeftForeArm.position.clone(), old = placeElbows(f.m, [57, 57]); f.m.skeleton.update();
  [0, 1, 2].forEach(i => near(skin(i).distanceTo(was[i]), 0, 'skin', 1e-6)); near(pos(f.B.LeftHand).distanceTo(hand), 0, 'hand', 1e-6); near(old.Left[0].distanceTo(before), 0, 'tells where it was', 1e-9);
  const all = hand.clone().sub(a); near(pos(f.B.LeftForeArm).sub(a).dot(all) / all.lengthSq(), .57, 'the elbow'); const none = figure(); assert.ok(placeElbows(none.m).Left); near(none.B.LeftForeArm.position.distanceTo(before), 0, 'without a line it stays');
});
test('a limit is reached softly', () => { assert.equal(soft(.2, [-90, 90]), .2); assert.ok(soft(3, [-90, 90]) <= 90 * DEG && soft(3, [-90, 90]) > 89.9 * DEG); near(soft(86 * DEG, [-90, 90]), 86 * DEG, 'no step where it begins', 1e-9); });
test('every elbow in the list is a possible one', () => { for (const [id, x] of Object.entries(ELBOWS)) { assert.match(id, /^C\d{3}$/); assert.equal(x.length, 2); for (const t of x) assert.ok(t >= 48 && t <= 60, id); } });
test('a figure without arms is left alone', () => { const r = new T.Bone(), c = new T.AnimationClip('x', 1, []); assert.doesNotThrow(() => { placeElbows(r, [52, 52]); new Body(r).keep(c); }); assert.equal(c.tracks.length, 0); });
