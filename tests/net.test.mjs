// The great skirts of the couture dresses (src/ui/ocha-net.js): made-up hips, legs and a net of cloth. Nothing here comes from her real model.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import { liveNet } from '../src/ui/ocha-net.js';

const S = 13, R = 7, TOP = 0.95, DROP = 0.13;
function her(feel, hang, more) {
  const figure = new T.Group(), r = new T.Group(), b = {}, bone = (n, up, x, y) => { const o = new T.Bone(); o.name = 'mixamorig:' + n; (up || r).add(o); o.position.set(x, y, 0); return b[n] = o; };
  bone('Hips', null, 0, 1.04); for (const [s, x] of [['Left', 0.09], ['Right', -0.09]]) { bone(s + 'UpLeg', b.Hips, x, -0.08); bone(s + 'Leg', b[s + 'UpLeg'], 0, -0.4); bone(s + 'Foot', b[s + 'Leg'], 0, -0.45); }
  const p = [], out = [], at = [];
  for (let j = 0; j < R; j++) for (let s = 0; s < S; s++) { const a = s / (S - 1) * 2 * Math.PI, wide = 0.17 + 0.015 * j, o = new T.Bone(); o.name = 'net_' + (j * S + s); r.add(o); at.push(o); p.push(Math.sin(a) * wide, TOP - j * DROP, Math.cos(a) * wide); out.push(Math.sin(a), 0, Math.cos(a)); }
  const cones = ['Left', 'Right'].flatMap(s => { const x = s === 'Left' ? 0.09 : -0.09; return [[s + 'UpLeg', x, 0.96, 0, x, 0.56, 0, 0.075, 0.05], [s + 'Leg', x, 0.56, 0, x, 0.11, 0, 0.05, 0.035]]; });
  figure.add(r); figure.updateMatrixWorld(true);
  const live = liveNet(r, { s: S, r: R, tie: R, p, out, deep: Array(S * R).fill(0), top: { on: ['Hips'], w: Array(S).fill(1) }, cones, feel, ...(hang && { hang: p.map((v, k) => (k % 3 === 1 ? v : v / (1 + 0.1 * Math.floor(k / 3 / S)))) }), ...more }, figure);
  const where = () => Float64Array.from(live.shown()), far = (a, c) => { let m = 0; for (let k = 0; k < a.length; k += 3) m = Math.max(m, Math.hypot(a[k] - c[k], a[k + 1] - c[k + 1], a[k + 2] - c[k + 2])); return m; };
  return { figure, b, p, live, where, far, run(secs, each = () => {}, dt = 1 / 30) { let most = 0, last = where(); for (let t = dt; t <= secs; t += dt) { each(t); live.step(dt, {}); const now = where(); most = Math.max(most, far(now, last)); last = now; } return most; } };
}

test('standing still, the great skirt hangs as it was sewn and does not stir', () => {
  const h = her(); h.run(2); assert.ok(h.far(h.where(), h.p) < 0.03, 'as sewn'); assert.ok(h.run(2) < 0.0004, 'still');
});
test('after a step it sways and is at rest again within three seconds', () => {
  const h = her(); h.run(1); h.run(0.6, t => { h.b.LeftUpLeg.rotation.x = -0.8 * Math.sin(t / 0.6 * Math.PI); h.b.Hips.position.x = 0.05 * Math.sin(t / 0.6 * Math.PI); }); h.b.LeftUpLeg.rotation.x = 0; h.b.Hips.position.x = 0;
  h.run(3); assert.ok(h.run(1) < 0.0006, 'still');
});
test('a leg that lies against the cloth does not set it shaking', () => {
  const h = her(); h.run(1, t => { h.b.LeftUpLeg.rotation.x = -0.9 * Math.min(1, t); h.b.LeftLeg.rotation.x = 0.7 * Math.min(1, t); }); h.run(3); assert.ok(h.run(2) < 0.001);
});
test('however hard she kicks, no part of the skirt jumps', () => {
  const h = her(); h.run(1); const most = h.run(1.2, t => { h.b.LeftUpLeg.rotation.x = Math.sin(t * 14) * 1.2; h.b.RightUpLeg.rotation.x = -Math.sin(t * 14) * 1.2; }); assert.ok(most < 0.05, 'most ' + most);
});
test('no picture rate or pause tears it', () => {
  for (const dt of [1 / 120, 1 / 60, 1 / 24, 1 / 9, 0.6]) { const h = her(); h.run(2, t => { h.b.LeftUpLeg.rotation.x = Math.sin(t * 6) * 0.7; h.figure.rotation.y = t; }, dt); assert.ok(h.where().every(Number.isFinite)); assert.ok(h.far(h.where(), h.p) < 0.7, 'at ' + dt); }
});
test('a fast turn opens a skirt that may fly, a slow one or a shake does not, and it falls again', () => {
  const wide = h => { const w = h.where(); let m = 0; for (let k = 3 * S * (R - 1); k < w.length; k += 3) m += Math.hypot(w[k], w[k + 2]) / S; return m; };
  const turned = (feel, turn) => { const h = her(feel, true); h.run(2); const before = wide(h); h.run(1, turn(h)); const open = wide(h) - before; h.run(4); return [open, wide(h) - before]; };
  const by = v => h => t => { h.figure.rotation.y = v * t; }, [fast, after] = turned({ fly: 1 }, by(7)), [slow] = turned({ fly: 1 }, by(1.5)), [shaken] = turned({ fly: 1 }, h => t => { h.figure.rotation.y = 0.1 * Math.sin(t * 30); }), [never] = turned({}, by(7));
  assert.ok(fast > 0.04, 'open ' + fast); assert.ok(Math.abs(after) < 0.01, 'after ' + after); assert.ok(slow < 0.02, 'slow ' + slow); assert.ok(shaken < 0.02, 'shaken ' + shaken); assert.ok(never < fast * 0.6, 'never ' + never);
});
test('a wrap goes where its thigh goes, and the other leg leaves it alone', () => {
  const plain = her(), i = 2 * S + 10, at = [plain.p[3 * i], plain.p[3 * i + 1], plain.p[3 * i + 2]];      // a place on the right thigh, at the front
  const lap = { on: ['RightUpLeg', 'RightLeg'], at: [[i, 1, 0, ...at]] }, up = leg => h => { h.run(1); h.run(2, t => { h.b[leg].rotation.x = -0.9 * Math.min(1, t); }); const w = h.where(); return [w[3 * i], w[3 * i + 1], w[3 * i + 2]]; };
  const held = up('RightUpLeg')(her({}, false, { lap })), other = up('LeftUpLeg')(her({}, false, { lap })), loose = up('RightUpLeg')(her());
  const carried = new T.Vector3(...at).sub(new T.Vector3(-0.09, 0.96, 0)).applyAxisAngle(new T.Vector3(1, 0, 0), -0.9).add(new T.Vector3(-0.09, 0.96, 0)), off = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const goal = carried.toArray(); assert.ok(off(held, goal) < 0.05 && off(held, goal) < off(loose, goal) * 0.6, 'held ' + off(held, goal) + ' loose ' + off(loose, goal)); assert.ok(off(other, at) < 0.03, 'other ' + off(other, at));
});
test('a skirt that is known to lie closer than her measure is not blown up by it', () => {
  const tight = more => { const h = her({ thin: 0.012 }, false, more); h.run(2); return h; }, close = S * R, wide = tight(), near = tight({ lie: Array(close).fill(-30) });
  assert.ok(near.far(near.where(), near.p) <= wide.far(wide.where(), wide.p) + 1e-6); near.run(1, t => { near.b.LeftUpLeg.rotation.x = -0.9 * Math.min(1, t * 2); }); assert.ok(near.where().every(Number.isFinite)); near.b.LeftUpLeg.rotation.x = 0; near.run(4); assert.ok(near.run(1) < 0.001, 'still');
});
test('a sleeve sewn along an arm keeps the way it faces when its strands hang one behind the other', () => {
  const p = [], out = []; for (let j = 0; j < R; j++) for (let s = 0; s < S; s++) { p.push(0.45, TOP - j * 0.06 - s * 0.012, 0.002 * (s % 2)); out.push(1, 0, 0); }      // the arm is down: every strand under the one before it
  const h = her({}, false, { p, out, open: 1, tie: 0, side: 1, cones: [] }), all = []; h.figure.traverse(o => /^net_/.test(o.name) && all.push(o)); const turned = () => all.map(o => o.getWorldQuaternion(new T.Quaternion()));
  h.run(1); const was = turned(); h.run(2, t => { h.b.Hips.rotation.y = 0.5 * Math.min(1, t); }); h.run(3); const way = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), 0.5);
  turned().forEach((q, i) => assert.ok(q.angleTo(way.clone().multiply(was[i])) < 0.35, 'bone ' + i + ' turned ' + q.angleTo(way.clone().multiply(was[i]))));
});

test('a stole turned about keeps its outside out: its own strands tell the way it faces, not the arm it hangs from', () => {
  const p = [], out = []; for (let j = 0; j < R; j++) for (let s = 0; s < S; s++) { p.push(0.45, TOP - j * 0.06, 0.05 - s * 0.1 / (S - 1)); out.push(1, 0, 0); }
  const h = her({}, false, { p, out, open: 1, tie: 0, side: 1, round: 1, cones: [] }), all = []; h.figure.traverse(o => /^net_/.test(o.name) && all.push(o)); const at = i => all[i].getWorldPosition(new T.Vector3());
  h.run(1); const rest = all.map(o => o.getWorldQuaternion(new T.Quaternion())), across = at(2 * S).sub(at(3 * S - 1)).normalize(); h.run(1, t => { h.b.Hips.rotation.y = 2.6 * Math.min(1, t); }); h.run(3);
  // however it is turned, the way across its bones is the way across its strands
  for (let j = 2; j < R - 1; j++) { const i = j * S, now = at(i).sub(at(i + S - 1)).normalize(), told = across.clone().applyQuaternion(all[i + 1].getWorldQuaternion(new T.Quaternion()).multiply(rest[i + 1].clone().invert())); assert.ok(now.dot(told) > 0.5, 'row ' + j + ': ' + now.dot(told).toFixed(2)); }
});
test('a fur stole is a spine with limits: however her arm swings, no bone turns about against the one above or beside it', () => {
  const p = [], out = []; for (let j = 0; j < R; j++) for (let s = 0; s < S; s++) { p.push(0.45, TOP - j * 0.09, 0.08 - s * 0.16 / (S - 1)); out.push(1, 0, 0); }
  const h = her({ pull: [0.5, 0.035] }, false, { p, out, open: 1, tie: 0, side: 1, round: 1, cones: [], top: { on: ['LeftUpLeg'], w: Array(S).fill(1) } }), all = []; h.figure.traverse(o => /^net_/.test(o.name) && all.push(o)); const q = i => new T.Quaternion().setFromRotationMatrix(new T.Matrix4().extractRotation(all[i].matrix)), limb = h.b.LeftUpLeg;
  h.run(1); const rest = all.map((_, i) => q(i).invert()), turned = i => q(i).multiply(rest[i]); let bend = 0, beside = 0;
  h.run(8, t => { limb.rotation.z = 1.5 - 1.5 * Math.cos(5 * t); limb.rotation.x = 1.6 * Math.sin(7.3 * t); limb.rotation.y = 1.2 * Math.sin(3.1 * t); h.b.Hips.rotation.y = 2 * Math.sin(2 * t); for (let j = 0; j < R; j++) { const i = j * S; if (j) bend = Math.max(bend, turned(i).angleTo(turned(i - S))); beside = Math.max(beside, turned(i).angleTo(turned(i + S - 1))); } });
  assert.ok(beside < 0.6, 'side by side ' + beside.toFixed(2)); assert.ok(bend < 1.9, 'one below the other ' + bend.toFixed(2)); h.run(4); assert.ok(h.run(1) < 0.4);
  limb.rotation.set(0, 0, 0); h.b.Hips.rotation.y = 0; h.run(4); assert.ok(h.run(1) < 0.001, 'at rest again');
});
