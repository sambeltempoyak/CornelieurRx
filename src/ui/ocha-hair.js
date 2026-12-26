// Her hair, moving by itself. It is made of separate locks round her head (bones, laid by locks.py in the asset repository), and each
// joint is a small weight on a spring: it wants to hang where the lock hangs at rest, comes along a little late, swings past and settles.
// So it answers whatever she does, also what no recording can know: a finger that turns her, a tap, a move broken off, the wind of a run.
// The way of doing it is learned from open projects, written anew for a phone and one head:
//   VRM spring bones (github.com/vrm-c/vrm-specification): inertia, drag, stiffness, lengths that stay, round things to keep out of;
//   TressFX (github.com/GPUOpen-Effects/TressFX): the pull to the whole hairdo's shape, and a sudden jump of the head handed on to the hair;
//   JigglePhysics (github.com/naelstrof/JigglePhysics): the air holds hair back, her own body takes it along, as two separate numbers.
// Her clothes borrow it (ocha-cloth.js): there each joint hangs from the bones its cloth was sewn to (a lock's `w`), instead of head and chest.
// A kit without `live` in its sheet keeps the recorded hair of before (ocha3d.js).
import * as T from '../../vendor/three/three.module.min.js';

const V = T.Vector3, M = T.Matrix4, Q = T.Quaternion;
const soft = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (l, d) => l[0] + (l[1] - l[0]) * d;
// per sixtieth of a second, [at the root, at the tip]; a hairdo can bring its own (sheet: hair[].live)
const FEEL = { chest: [1.0, 0.9], pull: [0.16, 0.022], air: 0.05, along: 0.04, reach: [0.02, 0.14], hang: [0.2, 0.6], link: 0.12, thick: 0.028, light: 1, turn: 1 };

/* What her hair must keep out of: her back and shoulders, both arms, measured on the outfit she wears, in the pose it was sewn in.
   -> { chest, chestInv, round: [{ bone, a, b, r, line, firm }] }: a and b in the bone's own space, line: where they are in that pose, r in metres, firm: how much of the way out per pass */
export function hairBody(r) {
  const bone = {}, meshes = []; r.updateMatrixWorld(true);
  r.traverse(o => { if (o.isBone) bone[o.name.replace(/^mixamorig:?/, '')] = o; if (o.isSkinnedMesh) meshes.push(o); });
  const chest = bone.Spine2, at = o => new V().setFromMatrixPosition(o.matrixWorld), pts = {}; if (!chest) return null;
  for (const m of meshes) {
    const g = m.geometry.attributes, n = g.position.count, step = Math.max(1, Math.round(n / 2600)), names = m.skeleton.bones.map(b => b.name.replace(/^mixamorig:?/, '')), v = new V();
    for (let i = 0; i < n; i += step) {
      let k = 0, w = -1; for (let c = 0; c < 4; c++) { const x = g.skinWeight.getComponent(i, c); if (x > w) { w = x; k = g.skinIndex.getComponent(i, c); } }
      m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld); (pts[names[k]] ||= []).push(v.clone());
    }
  }
  const round = [], add = (b, a, c, rad, firm = 1) => { const inv = b.matrixWorld.clone().invert(); round.push({ bone: b, line: new T.Line3(a, c), a: a.clone().applyMatrix4(inv), b: c.clone().applyMatrix4(inv), r: rad, firm }); };
  const part = (l, x) => { l.sort((a, b) => a - b); return l[Math.min(l.length - 1, Math.floor(l.length * x))]; };
  for (const s of ['Left', 'Right']) for (const [p, c] of [['Arm', 'ForeArm'], ['ForeArm', 'Hand']]) {
    const A = bone[s + p], B = bone[s + c], l = pts[s + p]; if (!A || !B || !l || l.length < 6) continue;
    const a = at(A), b = at(B), ax = b.clone().sub(a), L = ax.length(), d = []; ax.divideScalar(L);
    for (const q of l) { const e = q.clone().sub(a), t = e.dot(ax); if (t > 0.15 * L && t < 0.95 * L) d.push(e.addScaledVector(ax, -t).length()); }
    if (d.length > 3) add(A, a.addScaledVector(ax, p === 'Arm' ? L * 0.3 : 0), b, Math.min(0.08, part(d, 0.6)), 0.35);      // an arm parts her hair, it does not carry it: soft, and from below the shoulder on
  }
  const trunk = ['Hips', 'Spine', 'Spine1', 'Spine2', 'LeftShoulder', 'RightShoulder', 'Neck'].flatMap(k => pts[k] || []), spine = ['Spine', 'Spine1', 'Spine2'].map(k => bone[k]).filter(Boolean);
  for (let y = 1.0; y < 1.4; y += 0.09) {
    const l = trunk.filter(q => Math.abs(q.y - y) < 0.05); if (l.length < 8) continue;
    const back = part(l.map(q => q.z), 0.04), front = part(l.map(q => q.z), 0.96), wide = part(l.map(q => Math.abs(q.x)), 0.94), rad = Math.min(0.15, (front - back) / 2, wide), h = Math.max(0.01, wide - rad);
    const b = spine.reduce((p, q) => (Math.abs(at(q).y - y) < Math.abs(at(p).y - y) ? q : p)); add(b, new V(-h, y, back + rad), new V(h, y, back + rad), rad);
  }
  return { chest, chestInv: chest.matrixWorld.clone().invert(), round };
}

/* One hairdo. o: its scene (hangs on her head), live: the locks from the sheet, figure: what she stands in, bones: hers by name, at rest (only for locks with `w`).
   wear(body) after an outfit change, step(dt, wind) after her bones have moved, settle() when time has jumped. */
export function liveHair(o, live, figure, hers = {}) {
  const F = { ...FEEL, ...live }, bones = {}; o.traverse(b => { if (b.isBone) bones[b.name] = b; });
  let N = 0; const locks = [], nm = b => bones[(live.name || 'hair_') + b];
  for (const l of live.locks) {
    const n = l.j.length / 3, c = { at: N, n, near: l.near || [], ease: l.soft || 1, sewn: l.w || null, bones: [], turn: Math.atan2(l.j[0], l.j[2]) };
    for (let i = 1; i < n; i++) { const b = nm(l.b + '_' + String(i).padStart(2, '0')); if (!b) throw new Error('hair bone ' + l.b); c.bones.push(b); }
    locks.push(c); N += n;
  }
  // the bones that carry the cloth: where each is in this picture, seen from how it was at rest
  const carry = {}; for (const c of locks) for (const p of c.sewn || []) for (const [n] of p) if (!carry[n]) { if (!hers[n]) throw new Error('cloth on ' + n); carry[n] = { bone: hers[n], rest: hers[n].matrixWorld.clone().invert(), m: new M() }; }
  // J: at rest; now, was: where each joint would hang without weight, in this picture and the last; to: the same for the moment being worked out; x, old: where it is
  const arr = () => new Float64Array(3 * N), J = arr(), now = arr(), was = arr(), to = arr(), x = arr(), old = arr(), push = arr(), sewnAt = arr(), side = arr(), len = new Float64Array(N), long = new Float64Array(N), deep = new Float64Array(N), chestly = new Float64Array(N);
  live.locks.forEach((l, k) => {
    const c = locks[k]; J.set(l.j, 3 * c.at);
    for (let i = 0; i < c.n; i++) { const a = c.at + i; deep[a] = i / (c.n - 1); chestly[a] = 1 - soft(J[3 * a + 1], F.chest[1], F.chest[0]); if (i) len[a] = Math.hypot(J[3 * a] - J[3 * a - 3], J[3 * a + 1] - J[3 * a - 2], J[3 * a + 2] - J[3 * a - 1]); long[a] = len[a]; }
  });
  const headTurn = new M(), chestTurn = new M(), inv = new M(), tmp = new M(), before = new M(), v = new V(), a = new V(), b = new V(), q = new Q(), rq = new Q(), uq = new Q(), d0 = new V(), d1 = new V();
  let body = null, room = null, near = null, ends = null, fresh = true, hp = 1 / 60, clock = Math.random() * 60, yaw = null, span = 1 / 60;

  // the nearest point of a rounded bone to p: pushes p out when it is closer than it may be
  function out(k, p, may, firm) {
    const e = 6 * k, ax = ends[e], ay = ends[e + 1], az = ends[e + 2], bx = ends[e + 3] - ax, by = ends[e + 4] - ay, bz = ends[e + 5] - az, px = x[p], py = x[p + 1], pz = x[p + 2];
    const t = Math.min(1, Math.max(0, ((px - ax) * bx + (py - ay) * by + (pz - az) * bz) / (bx * bx + by * by + bz * bz + 1e-9))), dx = px - ax - bx * t, dy = py - ay - by * t, dz = pz - az - bz * t, d = Math.hypot(dx, dy, dz);
    if (d >= may || d < 1e-6) return; const s = (may - d) / d * firm;
    x[p] += dx * s; x[p + 1] += dy * s; x[p + 2] += dz * s; old[p] += dx * s * 0.9; old[p + 1] += dy * s * 0.9; old[p + 2] += dz * s * 0.9;      // pushed, not thrown
  }
  // how far p of a is from the line of round thing k
  function gap(k, a, p) {
    const e = 6 * k, ax = ends[e], ay = ends[e + 1], az = ends[e + 2], bx = ends[e + 3] - ax, by = ends[e + 4] - ay, bz = ends[e + 5] - az, dx = a[p] - ax, dy = a[p + 1] - ay, dz = a[p + 2] - az;
    const t = Math.min(1, Math.max(0, (dx * bx + dy * by + dz * bz) / (bx * bx + by * by + bz * bz + 1e-9))); return Math.hypot(dx - bx * t, dy - by * t, dz - bz * t);
  }
  function wear(w) {
    body = w; fresh = true; room = near = null; if (!w) return;
    // how close each joint may come to each round thing: as close as it hangs at rest, but where the cloth is wide, on top of it
    room = new Float64Array(N * w.round.length); ends = new Float64Array(6 * w.round.length); const c = new V(), p = new V();
    w.round.forEach((r, k) => { for (let i = 0; i < N; i++) { p.fromArray(J, 3 * i); r.line.closestPointToPoint(p, true, c); room[i * w.round.length + k] = Math.min(r.r + F.thick * r.firm, Math.max(p.distanceTo(c) * 0.98, r.firm === 1 && p.z < r.line.start.z ? r.r + 0.012 : 0)); } });
    near = live.locks.some(l => l.w) ? room.slice() : room;
  }
  // where every joint would hang, were the hair without weight: by the head above, by the chest below, always more or less downward
  function places() {
    o.updateWorldMatrix(true, false); inv.copy(figure.matrixWorld).invert(); headTurn.multiplyMatrices(inv, o.matrixWorld);
    chestTurn.multiplyMatrices(inv, body.chest.matrixWorld).multiply(body.chestInv);
    const h = headTurn.elements, c = chestTurn.elements, hy = Math.atan2(h[8], h[10]), cy = Math.atan2(c[8], c[10]), hs = Math.sin(hy), hc = Math.cos(hy), cs = Math.sin(cy), cc = Math.cos(cy);
    for (const n in carry) { const e = carry[n]; e.m.multiplyMatrices(inv, e.bone.matrixWorld).multiply(e.rest); }
    for (const l of locks) for (let i = 0; i < l.n; i++) {
      const p = l.at + i, k = 3 * p, X = J[k], Y = J[k + 1], Z = J[k + 2], w = chestly[p];
      if (l.sewn) { v.set(0, 0, 0); for (const [n, g] of l.sewn[i]) v.addScaledVector(a.set(X, Y, Z).applyMatrix4(carry[n].m), g); v.toArray(now, k); v.toArray(sewnAt, k);
        // which way is outwards here, away from her
        if (F.inward) { const far = Math.hypot(X, Z) || 1; b.set(0, 0, 0); for (const [n, g] of l.sewn[i]) b.addScaledVector(a.set(X / far, 0, Z / far).transformDirection(carry[n].m), g); b.normalize().toArray(side, k); }
        // cloth drawn over a bent knee is longer than at rest: a strand stretches as the skin under it does, or the knee would come through
        if (i) len[p] = Math.min(3, Math.max(0.3, Math.hypot(v.x - sewnAt[k - 3], v.y - sewnAt[k - 2], v.z - sewnAt[k - 1]) / long[p])) * long[p]; }
      else for (let m = 0; m < 3; m++) now[k + m] = (h[m] * X + h[m + 4] * Y + h[m + 8] * Z + h[m + 12]) * (1 - w) + (w ? (c[m] * X + c[m + 4] * Y + c[m + 8] * Z + c[m + 12]) * w : 0);
      if (!i) continue;
      let dx = now[k] - now[k - 3], dy = now[k + 1] - now[k - 2], dz = now[k + 2] - now[k - 1]; const s = w > 0.5 ? cs : hs, e = w > 0.5 ? cc : hc, g = mix(F.hang, deep[p]), rx = X - J[k - 3], ry = Y - J[k - 2], rz = Z - J[k - 1], n = Math.hypot(dx, dy, dz) || 1;
      dx = dx / n * (1 - g) + (e * rx + s * rz) / long[p] * g; dy = dy / n * (1 - g) + ry / long[p] * g; dz = dz / n * (1 - g) + (e * rz - s * rx) / long[p] * g;
      const f = len[p] / (Math.hypot(dx, dy, dz) || 1); now[k] = now[k - 3] + dx * f; now[k + 1] = now[k - 2] + dy * f; now[k + 2] = now[k - 1] + dz * f;
    }
    body.round.forEach((r, k) => { tmp.multiplyMatrices(inv, r.bone.matrixWorld); a.copy(r.a).applyMatrix4(tmp).toArray(ends, 6 * k); b.copy(r.b).applyMatrix4(tmp).toArray(ends, 6 * k + 3); });
    // cloth lies on a bent leg closer than at rest: it is never pushed further out than where it would lie, or it slides off to the wrong side of her knee; a finger's breadth more, for a leg that is stretched out behind her
    if (near !== room) for (let i = 0, R = body.round.length; i < N; i++) for (let k = 0; k < R; k++) near[i * R + k] = Math.min(room[i * R + k], gap(k, now, 3 * i) * 0.98 + 0.012);
  }
  const shape = () => {      // every lock its own length again, from the root down, and out of her body
    const R = body.round.length;
    for (let it = 0; it < 2; it++) for (const l of locks) for (let i = 1; i < l.n; i++) {
      const p = l.at + i, k = 3 * p, dx = x[k] - x[k - 3], dy = x[k + 1] - x[k - 2], dz = x[k + 2] - x[k - 1], f = len[p] / (Math.hypot(dx, dy, dz) || 1);
      x[k] = x[k - 3] + dx * f; x[k + 1] = x[k - 2] + dy * f; x[k + 2] = x[k - 1] + dz * f;
      for (let c = 0; c < R; c++) out(c, k, near[p * R + c], body.round[c].firm);
    }
  };
  function sub(u, h, wind) {
    const e = h * 60, keep = Math.pow(1 - F.air, e) * (h / hp), along = 1 - Math.pow(1 - F.along, e); hp = h; clock += h;
    for (const l of locks) {
      // the air: a steady stream and a slow breath that wanders round her head from lock to lock
      const g = (wind.gust || 0) * (0.62 * Math.sin(1.55 * clock - 1.1 * l.turn) + 0.38 * Math.sin(2.75 * clock + 1.9 * l.turn + 1)), s = l.ease * F.light, wx = (wind.x || 0) * s + g * s * 0.8, wy = (wind.y || 0) * s, wz = (wind.z || 0) * s + g * s * 0.55;
      for (let i = 0; i < l.n; i++) {
        const p = l.at + i, k = 3 * p, d = deep[p], w = d * Math.sqrt(d), tx = was[k] + (now[k] - was[k]) * u + wx * w, ty = was[k + 1] + (now[k + 1] - was[k + 1]) * u + wy * w, tz = was[k + 2] + (now[k + 2] - was[k + 2]) * u + wz * w;
        if (!i) { x[k] = old[k] = tx; x[k + 1] = old[k + 1] = ty; x[k + 2] = old[k + 2] = tz; continue; }
        const pull = mix(F.pull, d) * e * e, go = h / span;
        let vx = (x[k] - old[k]) * keep, vy = (x[k + 1] - old[k + 1]) * keep, vz = (x[k + 2] - old[k + 2]) * keep;
        vx += ((now[k] - was[k]) * go - vx) * along; vy += ((now[k + 1] - was[k + 1]) * go - vy) * along; vz += ((now[k + 2] - was[k + 2]) * go - vz) * along;
        old[k] = x[k]; old[k + 1] = x[k + 1]; old[k + 2] = x[k + 2];
        let dx = x[k] + vx - tx, dy = x[k + 1] + vy - ty, dz = x[k + 2] + vz - tz; dx -= dx * pull; dy -= dy * pull; dz -= dz * pull;
        const m = Math.hypot(dx, dy, dz), most = mix(F.reach, d) * l.ease, f = m > most * 0.5 ? most * (0.5 + 0.5 * Math.tanh(m / most * 2 - 1)) / m : 1;      // never far from its place, and never stopped with a jerk
        x[k] = tx + dx * f; x[k + 1] = ty + dy * f; x[k + 2] = tz + dz * f; to[k] = tx; to[k + 1] = ty; to[k + 2] = tz;
      }
    }
    // a lock takes its neighbours along, so the hair stays one head of hair
    for (const l of locks) if (l.near.length) for (let i = 1; i < l.n; i++) {
      const k = 3 * (l.at + i); for (let m = 0; m < 3; m++) { let s = 0, n = 0; for (const o2 of l.near) { const c = locks[o2]; if (i < c.n) { const j = 3 * (c.at + i) + m; s += x[j] - to[j]; n++; } } if (n) push[k + m] = (s / n - (x[k + m] - to[k + m])) * F.link; }
    }
    for (const l of locks) if (l.near.length) for (let k = 3 * l.at + 3; k < 3 * (l.at + l.n); k++) x[k] += push[k];
    shape();
    // an open layer hangs close over another one: it may swing out, but hardly inwards, or the shorts would come through the shirt
    if (F.inward) for (const l of locks) if (l.sewn) for (let i = 1; i < l.n; i++) {
      const p = l.at + i, k = 3 * p, d = (x[k] - to[k]) * side[k] + (x[k + 1] - to[k + 1]) * side[k + 1] + (x[k + 2] - to[k + 2]) * side[k + 2] + mix(F.inward, deep[p]);
      if (d < 0) for (let m = 0; m < 3; m++) { x[k + m] -= d * side[k + m]; old[k + m] -= d * side[k + m] * 0.9; }
    }
  }
  function pose() {      // joints -> bones, each turned the shortest way from how it hangs at rest
    headTurn.decompose(v, q, a); tmp.copy(headTurn).invert();
    for (const l of locks) { rq.copy(q); if (l.sewn) { l.bones[0].position.fromArray(x, 3 * l.at).applyMatrix4(tmp); for (let i = 1; i < l.n - 1; i++) { const k = 3 * (l.at + i); l.bones[i].position.set(J[k] - J[k - 3], J[k + 1] - J[k - 2], J[k + 2] - J[k - 1]).multiplyScalar(len[l.at + i] / long[l.at + i]); } } for (let i = 0; i < l.n - 1; i++) {
      const k = 3 * (l.at + i); d0.set(J[k + 3] - J[k], J[k + 4] - J[k + 1], J[k + 5] - J[k + 2]).normalize(); d1.set(x[k + 3] - x[k], x[k + 4] - x[k + 1], x[k + 5] - x[k + 2]).normalize().applyQuaternion(uq.copy(rq).invert());
      const t = l.bones[i].quaternion.setFromUnitVectors(d0, d1); rq.multiply(t);
    } }
  }
  function settle(wind = {}) { if (!body) return; figure.updateMatrixWorld(true); places(); was.set(now); x.set(now); old.set(now); to.set(now); span = 1 / 60; for (let i = 0; i < 90; i++) sub(1, 1 / 60, wind); pose(); before.copy(headTurn); yaw = figure.rotation.y; fresh = false; }
  function step(dt, wind = {}) {
    if (!body || dt <= 0) return; if (fresh || dt > 0.4) { settle(wind); return; }
    was.set(now); figure.updateMatrixWorld(true); places();
    // she is turned on the spot: seen from her, the hair stays behind for a moment
    const turn = Math.atan2(Math.sin(figure.rotation.y - yaw), Math.cos(figure.rotation.y - yaw)) * F.turn; yaw = figure.rotation.y;
    if (Math.abs(turn) > 1e-5 && Math.abs(turn) < 1.2) { const s = Math.sin(-turn), c = Math.cos(-turn); for (const l of [x, old]) for (let k = 0; k < l.length; k += 3) { const X = l[k], Z = l[k + 2]; l[k] = c * X + s * Z; l[k + 2] = c * Z - s * X; } }
    // a jump no neck makes (another place, another clip): the hair goes with it
    const jx = now[0] - was[0], jy = now[1] - was[1], jz = now[2] - was[2];
    if (Math.hypot(jx, jy, jz) > 0.03 + 3 * dt) { tmp.copy(before).invert().premultiply(headTurn); for (const l of [x, old, was]) for (let k = 0; k < l.length; k += 3) v.fromArray(l, k).applyMatrix4(tmp).toArray(l, k); }
    before.copy(headTurn);
    const n = Math.min(6, Math.max(1, Math.round(dt * 60))); span = dt; for (let i = 1; i <= n; i++) sub(i / n, dt / n, wind);
    pose();
  }
  return { wear, step, settle, reset() { fresh = true; }, /* for checks: how far the ends are from their places, in metres */ off: () => { let m = 0; for (let k = 0; k < x.length; k += 3) m = Math.max(m, Math.hypot(x[k] - now[k], x[k + 1] - now[k + 1], x[k + 2] - now[k + 2])); return m; } };
}
