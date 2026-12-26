// Her legs (src/ui/ocha-knee.js): two made-up skeletons, one in heels and one in thick sneakers. Nothing here comes from her real model.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 as V, Quaternion as Q, AnimationClip, QuaternionKeyframeTrack, VectorKeyframeTrack } from '../vendor/three/three.module.min.js';
import { standOf, fitLegs } from '../src/ui/ocha-knee.js';
import { HUMAN } from '../src/ui/ocha-bones.js';

const DEG = Math.PI / 180, turn = (x, y, z, a) => new Q().setFromAxisAngle(new V(x, y, z).normalize(), a * DEG), I = [0, 0, 0, 1];
// hips, then thigh, shin, foot, toes of each side; the shoe: heel and ball corners on the foot, the tip on the toes
function made({ thigh, shin, ankle, ball, tip, heel }) {
  const leg = s => [[[0.09 * s, -0.05, 0], turn(1, 0, 0, 180).toArray()], [[0, thigh, 0.012], I], [[0.01 * s, shin, -0.01], turn(1, 0, 0, 120).toArray()], [new V(0, 0.035 - ankle, ball).applyQuaternion(turn(1, 0, 0, 180).multiply(turn(1, 0, 0, 120)).invert()).toArray(), I]];
  const shoe = [[-30, heel, 0], [30, heel, 0], [-40, ball, 0], [40, ball, 0], [-25, tip, 100], [25, tip, 100]].flatMap(([x, z, w]) => [x, -ankle * 1000, z < 1 && z > -1 ? z * 1000 : z, w]);
  return standOf([[[0, 0.05 + thigh + shin + ankle, 0], I], ...leg(1), ...leg(-1)], [shoe, shoe]);
}
const heels = made({ thigh: 0.38, shin: 0.4, ankle: 0.12, ball: 0.13, tip: 0.18, heel: -0.05 }), sneakers = made({ thigh: 0.36, shin: 0.45, ankle: 0.075, ball: 0.18, tip: 0.27, heel: -0.07 });
const pose = (S, h, hq, feet) => S.legs.map((l, i) => l.solve(l.up.clone().applyQuaternion(hq).add(h), hq, feet[i], [new Q(), new Q(), new Q()]));

test('a leg is read back as it was set', () => {
  const l = heels.legs[0], hq = turn(0, 1, 0, 20), h = new V(0.02, 0.9, 0.01), want = { p: new V(0.16, 0.2, 0.1), out: 0.2, tw: 0.08, q: turn(0, 1, 0.2, 25).multiply(l.w0[2]) };
  const L = l.solve(l.up.clone().applyQuaternion(hq).add(h), hq, want, [new Q(), new Q(), new Q()]), r = l.read(h, hq, L);
  assert.ok(r.p.distanceTo(want.p) < 1e-6); assert.ok(Math.abs(r.out - want.out) < 1e-6); assert.ok(Math.abs(r.tw - want.tw) < 1e-6); assert.ok(r.q.angleTo(want.q) < 1e-5);
});
test('the knee is a hinge: never backwards, never sideways, never out of reach', () => {
  for (const S of [heels, sneakers]) S.legs.forEach((l, s) => {
    for (let i = 0; i < 300; i++) {
      const r = k => ((Math.sin(i * 12.9 + k * 78.2) * 43758.5) % 1 + 1) % 1, p = new V(-0.3 + 0.6 * r(1), 0.02 + 0.6 * r(2), -0.4 + 0.8 * r(3)), h = new V(0, S.hips.y, 0), L = l.solve(l.up.clone().add(h), new Q(), { p, out: r(4) - 0.5, tw: 0, q: l.w0[2] }, [new Q(), new Q(), new Q()]);
      const T = L[0].clone().multiply(l.back[0]), shin = L[0].clone().multiply(L[1]).multiply(l.back[1]), way = l.a2.clone().applyQuaternion(T.invert().multiply(shin));      // the shin, seen from the thigh
      assert.ok(way.dot(l.cap) - l.a2.dot(l.cap) < 0.06, `side ${s}: not forwards over the knee`); assert.ok(Math.abs(way.dot(l.hinge) - l.a2.dot(l.hinge)) < 1e-6, 'not sideways');
      const got = l.read(h, new Q(), L).p; assert.ok(got.distanceTo(p) < 1e-5 || Math.abs(got.distanceTo(l.up.clone().add(h)) - l.most) < 1e-5, 'the ankle is where it should be, or the leg is at its longest');
    }
  });
});
test('steps made in heels are walked in sneakers: soles on the floor, legs as straight, toes flat when the heel comes up', () => {
  const n = 46, t = Float32Array.from({ length: n }, (_, i) => i / 30), hp = [], hq = [], out = [0, 1].map(() => [[], [], [], []]), name = ['UpLeg', 'Leg', 'Foot', 'ToeBase'];
  for (let i = 0; i < n; i++) {      // the left heel comes up, the foot lifts and comes down again; the right one stands
    const u = i / (n - 1), up = Math.sin(Math.PI * u) ** 2, h = new V(-0.03 * up, heels.hips.y - 0.012 - 0.01 * up, 0), F = turn(1, 0, 0, 35 * up), l = heels.legs[0], ball = l.ball.clone().applyQuaternion(F);
    const stood = new V(0.1, l.ball.y + 0.12, l.ball.z + 0.02), feet = [{ p: stood.clone().sub(ball).add(new V(0, Math.max(0, up - 0.5) * 0.1, 0)), q: F.clone().multiply(l.w0[2]) }, { p: new V(-0.1, 0.12, -0.02), q: heels.legs[1].w0[2].clone() }];
    pose(heels, h, new Q(), feet).forEach((L, s) => L.concat([new Q().copy(l.w0[2]).invert().multiply(l.w0[3])]).forEach((q, b) => out[s][b].push(...q.toArray()))); hp.push(...h.toArray()); hq.push(0, 0, 0, 1);
  }
  const clip = new AnimationClip('X', 1.5, [new VectorKeyframeTrack('mixamorigHips.position', t, hp), new QuaternionKeyframeTrack('mixamorigHips.quaternion', t, hq), ...out.flatMap((l, s) => l.map((v, b) => new QuaternionKeyframeTrack(`mixamorig${['Left', 'Right'][s]}${name[b]}.quaternion`, t, v)))]);
  const get = (c, e, i, size = 4) => { const v = c.tracks.find(x => x.name.endsWith(e)).values; return Array.from(v.slice(size * i, size * i + size)); }, k = sneakers.hips.y / heels.hips.y, fitted = fitLegs(clip.clone(), heels, sneakers); let bent = 0;
  assert.equal(fitted.tracks.length, clip.tracks.length);
  for (let i = 0; i < n; i++) {
    const h = new V(...get(fitted, 'Hips.position', i, 3)).sub(heels.hips).multiplyScalar(k).add(sneakers.hips);
    sneakers.legs.forEach((l, s) => {
      const L = name.map(b => new Q(...get(fitted, ['Left', 'Right'][s] + b + '.quaternion', i))), r = l.read(h, new Q(), L), F = r.q.clone().multiply(l.back[2]), T = r.q.clone().multiply(L[3]).multiply(l.back[3]); let low = 9;
      for (let j = 0; j < l.sole.length; j += 4) { const p = new V(l.sole[j], l.sole[j + 1], l.sole[j + 2]), w = l.sole[j + 3]; low = Math.min(low, r.p.y + (w ? p.sub(l.ball).applyQuaternion(T).add(l.ball.clone().applyQuaternion(F)).y : p.applyQuaternion(F).y)); }
      assert.ok(low > -0.002, `picture ${i}: nothing under the floor (${(low * 1000).toFixed(1)} mm)`); if (s) { assert.ok(low < 0.002, 'the foot that stands keeps standing'); const o = heels.legs[1].read(new V(...get(clip, 'Hips.position', i, 3)), new Q(), name.map(b => new Q(...get(clip, 'Right' + b + '.quaternion', i)))), spare = heels.legs[1].most - o.p.distanceTo(o.a), now = l.most - r.p.distanceTo(r.a); assert.ok(Math.abs(now - spare) < 0.006, `on a leg as straight as in heels (${(now * 1000).toFixed(1)} mm to spare, ${(spare * 1000).toFixed(1)} in heels)`); }
      if (!s) { const heel = Math.asin(Math.min(1, 2 * (F.x * F.w - F.y * F.z))) / DEG, toes = Math.asin(Math.min(1, 2 * (T.x * T.w - T.y * T.z))) / DEG; if (heel > 15 && low < 0.008) { bent++; assert.ok(Math.abs(toes) < 6, `heel up ${heel.toFixed(0)}, toes ${toes.toFixed(0)}`); } }
    });
  }
  assert.ok(bent > 3, 'the shoe bends at the ball of the foot');
});
test('a clip without legs is left as it is', () => { const c = new AnimationClip('Y', 1, [new VectorKeyframeTrack('mixamorigHips.position', [0, 1], [0, 1, 0, 0, 1, 0])]); assert.equal(fitLegs(c, heels, sneakers).tracks.length, 1); });

// a clip of both feet doing `ask(u)` -> { up: how far the heel comes up, turn: the foot turned out, degrees; back, down: how far her hips go, metres }, on `S`, then worn by `to`
function moved(S, to, ask, n = 31) {
  const t = Float32Array.from({ length: n }, (_, i) => i / 30), hp = [], hq = [], out = [0, 1].map(() => [[], [], [], []]), name = ['UpLeg', 'Leg', 'Foot', 'ToeBase'], both = ['Left', 'Right'];
  for (let i = 0; i < n; i++) {
    const { up = 0, turn: y = 0, back = 0, down = 0 } = ask(i / (n - 1)), h = new V(0, S.hips.y - 0.012 - down, -back), F = turn(0, 1, 0, y).multiply(turn(1, 0, 0, up)), feet = S.legs.map((l, s) => ({ p: new V(0.1 - 0.2 * s, l.ball.y + 0.12, l.ball.z - 0.02).sub(l.ball.clone().applyQuaternion(F)), q: F.clone().multiply(l.w0[2]) }));
    pose(S, h, new Q(), feet).forEach((L, s) => [...L, S.legs[s].w0[2].clone().invert().multiply(S.legs[s].w0[3])].forEach((q, b) => out[s][b].push(...q.toArray()))); hp.push(...h.toArray()); hq.push(0, 0, 0, 1);
  }
  const clip = new AnimationClip('Z', (n - 1) / 30, [new VectorKeyframeTrack('mixamorigHips.position', t, hp), new QuaternionKeyframeTrack('mixamorigHips.quaternion', t, hq), ...out.flatMap((l, s) => l.map((v, b) => new QuaternionKeyframeTrack(`mixamorig${both[s]}${name[b]}.quaternion`, t, v)))]), c = fitLegs(clip, S, to);
  return Array.from({ length: n }, (_, i) => to.legs.map((l, s) => {      // what ankle and toes do then, in degrees, and where the ball of the foot is
    const get = (e, z = 4) => Array.from(c.tracks.find(x => x.name.endsWith(e)).values.slice(z * i, z * i + z)), h = new V(...get('Hips.position', 3)).sub(S.hips).multiplyScalar(to.hips.y / S.hips.y).add(to.hips), L = name.map(b => new Q(...get(both[s] + b + '.quaternion'))), r = l.read(h, new Q(), L), F = r.q.clone().multiply(l.back[2]), T = r.q.clone().multiply(L[3]).multiply(l.back[3]);
    const knee = l.shin.clone().applyQuaternion(L[0]).add(r.a), up = q => Math.asin(Math.max(-1, Math.min(1, 2 * (q.x * q.w - q.y * q.z)))) / DEG; return { ankle: l.points(F, knee, r.p) / DEG, toes: up(F) - up(T) + l.slope / DEG, ball: l.ball.clone().applyQuaternion(F).add(r.p), out: Math.atan2(F.y, F.w) * 2 / DEG };
  }));
}
const wearing = (S, slope) => { const c = { hips: S.hips, legs: S.legs.map(l => { const n = Object.assign(Object.create(Object.getPrototypeOf(l)), l); n.wear(slope * DEG); return n; }) }; return c; }, H = HUMAN.foot, most = (r, k) => Math.max(...r.flat().map(x => x[k])), least = (r, k) => Math.min(...r.flat().map(x => x[k])), arch = u => Math.sin(Math.PI * u) ** 2;
test('standing still, her ankle is as pointed as the shoe slopes', () => { const flat = moved(heels, wearing(heels, 0), () => ({}))[0]; for (const slope of [10, 32]) moved(heels, wearing(heels, slope), () => ({})).forEach(r => r.forEach((f, s) => assert.ok(Math.abs(f.ankle - flat[s].ankle - slope) < 0.5, `${f.ankle.toFixed(1)} in a shoe of ${slope}, ${flat[s].ankle.toFixed(1)} in a flat one`))); });
test('up on her toes: in high heels foot and toes are bent already, so her heel comes up less than in flats', () => {
  const ask = u => ({ up: 62 * arch(u), down: -0.03 * arch(u) }), flat = moved(heels, wearing(heels, 0), ask), high = moved(heels, wearing(heels, 32), ask);
  for (const r of [flat, high]) { assert.ok(most(r, 'ankle') < H.point + 1.5, 'ankle ' + most(r, 'ankle')); assert.ok(most(r, 'toes') < H.toes + 1.5, 'toes ' + most(r, 'toes')); assert.ok(least(r, 'toes') > -1); }
  assert.ok(most(flat, 'toes') > 50, 'in flats she does get up there'); high.flat().forEach(f => assert.ok(f.ball.y > heels.legs[0].ball.y + 0.12 - 0.02, 'and the ball of her foot stays on the floor'));
});
test('down in a crouch: an ankle bends no further than it can, then the heel comes up', () => {
  const ask = u => ({ down: 0.42 * arch(u), back: 0.1 * arch(u) }), r = moved(heels, wearing(heels, 0), ask); assert.ok(least(r, 'ankle') > -H.up - 1.5, 'ankle ' + least(r, 'ankle')); assert.ok(most(r, 'toes') > 5, 'a heel came up'); assert.ok(least(r, 'ankle') < -20, 'it does bend');
});
test('a foot turned further than ankle and shin can turns less, on its ball', () => {
  const r = moved(heels, wearing(heels, 0), u => ({ turn: 80 * arch(u), down: 0.08 })).map(([a]) => a), far = Math.max(...r.map(x => x.out)); assert.ok(far > 25 && far < H.turn[1] + H.shin[1] + 3, 'turned ' + far); assert.ok(r.every(x => x.ball.distanceTo(r[0].ball) < 0.02), 'on its ball');
});
