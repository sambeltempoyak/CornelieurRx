// Her legs between two moves. The mixer blends every bone on the shortest way, and from one leg pose to another that way often
// leads straight through the other leg (Ejak, 23 Dec: "there should be one normal pose before the resting pose"). The clips
// themselves step properly; this covers what no clip knows: a move that is broken off, a page that changes, a dance that begins
// from any pose. While such a blend runs, her feet are led one after the other by way of a normal stand, and the legs are solved
// to reach them. It writes the six leg bones after the mixer, and gives the mixer's own values back before its next update.
import * as T from '../../vendor/three/three.module.min.js';

const V = T.Vector3, Q = T.Quaternion, Y = new V(0, 1, 0), WIDE = 0.185, CROSS = 0.06;
const ease = x => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * x * (x * (6 * x - 15) + 10));
const SIDES = ['Left', 'Right'], PARTS = ['UpLeg', 'Leg', 'Foot'];
const heading = q => { const f = new V(0, 0, 1).applyQuaternion(q); return new Q().setFromAxisAngle(Y, Math.atan2(f.x, f.z)); };

/* The way of the feet, as a list of steps { i: 0 left 1 right, from, to, round, len }. A stance is { hips: Quaternion, feet: [{ p, q, k }, { p, q, k }] }:
   ankle, how the foot is turned, knee. Exported for the tests. */
export function plan(A, B) {
  const inA = heading(A.hips).invert(), inB = heading(B.hips), inBi = inB.clone().invert();
  const across = (s, inv) => s.feet[0].p.clone().sub(s.feet[1].p).applyQuaternion(inv);      // left ankle seen from the right one, as she faces
  const a = across(A, inA), b = across(B, inBi), now = [...A.feet], out = [];
  const far = Math.max(...[0, 1].map(i => A.feet[i].p.distanceTo(B.feet[i].p)));
  if (far < 0.05 || (a.x < CROSS && b.x < CROSS && a.z > 0 === b.z > 0 && far < 0.09)) return out;
  // the normal stand that belongs to a crossed one: the foot in front stands beside the other instead
  const beside = (s, gap, h) => {
    const i = gap.z > 0 ? 0 : 1, o = s.feet[1 - i], sg = i ? -1 : 1, p = o.p.clone().add(new V(sg * WIDE, 0, Math.max(0.03, Math.abs(gap.z) - 0.05)).applyQuaternion(h));
    p.y = Math.min(o.p.y, s.feet[i].p.y);
    return [i, { p, q: s.feet[i].q, k: p.clone().add(new V(0, 0.42, 0.1).applyQuaternion(h)) }];
  };
  if (a.x < CROSS) { const [i, f] = beside(A, a, heading(A.hips)); out.push({ i, from: now[i], to: f, round: true, len: 1.2 }); now[i] = f; }
  const goal = [...B.feet]; let last = -1;
  if (b.x < CROSS) { const [i, f] = beside(B, b, inB); goal[i] = f; last = i; }
  const side = goal[0].p.clone().add(goal[1].p).sub(now[0].p).sub(now[1].p).applyQuaternion(inA).x;
  for (const i of side > 0 ? [0, 1] : [1, 0]) if (now[i].p.distanceTo(goal[i].p) > 0.004 || Math.abs(now[i].q.dot(goal[i].q)) < 0.9995) { out.push({ i, from: now[i], to: goal[i], round: false, len: 0.7 }); now[i] = goal[i]; }
  if (last >= 0) out.push({ i: last, from: now[last], to: B.feet[last], round: true, len: 1.3 });
  return out;
}
/* Where both feet are at u (0 to 1) on that way. `fwd`: the direction she faces. */
export function along(steps, A, u, fwd) {
  const feet = A.feet.map(f => ({ p: f.p.clone(), q: f.q.clone(), k: f.k.clone() })), sum = steps.reduce((n, s) => n + s.len, 0); let t = 0;
  for (const s of steps) {
    const v = ease((u * sum - Math.max(0, t - 0.1)) / (s.len + (t > 0 ? 0.1 : 0))); t += s.len; if (v <= 0) continue;
    const f = feet[s.i], bump = Math.sin(Math.PI * v), up = s.round ? 0.085 * (1 - (2 * v - 1) ** 4) : 0.03 * bump, out = s.round ? 0.075 * (1 - (2 * v - 1) ** 4) : 0;
    f.p.lerpVectors(s.from.p, s.to.p, v).addScaledVector(Y, up).addScaledVector(fwd, out);
    f.k.lerpVectors(s.from.k, s.to.k, v).addScaledVector(fwd, out + 0.14 * bump); f.q.slerpQuaternions(s.from.q, s.to.q, v);
  }
  return feet;
}

export function legGuard(body, hipName = 'Hips') {
  const find = n => { let b = null; body.r.traverse(o => { if (!b && o.isBone && o.name.replace(/^mixamorig:?/, '') === n) b = o; }); return b; };
  const hips = find(hipName), legs = SIDES.map(s => PARTS.map(p => find(s + p))); if (!hips || legs.flat().some(b => !b)) return null;
  const all = [hips, ...legs.flat()], len = legs.map(l => [l[1].position.length(), l[2].position.length()]);
  // a stance read from local turns: hips' place and turn, then the six leg bones'
  const stance = (hp, hq, ql) => ({ hips: hq.clone(), feet: legs.map((l, i) => {
    const q = hq.clone().multiply(ql[i * 3]), a = l[0].position.clone().applyQuaternion(hq).add(hp), k = l[1].position.clone().applyQuaternion(q).add(a);
    q.multiply(ql[i * 3 + 1]); const p = l[2].position.clone().applyQuaternion(q).add(k); return { p, k, q: q.multiply(ql[i * 3 + 2]) };
  }) });
  const live = () => stance(hips.position, hips.quaternion, legs.flat().map(b => b.quaternion));
  // the same out of a clip at a moment, without playing it
  function reader(clip) {
    const get = (b, what) => { const t = clip.tracks.find(x => x.name === `${b.name}.${what}`); if (!t) return () => b[what].toArray(); const f = t.createInterpolant(); return at => f.evaluate(Math.min(at, clip.duration)); };
    const hp = get(hips, 'position'), qs = all.map(b => get(b, 'quaternion'));
    return at => { const [h, ...l] = qs.map(f => new Q().fromArray(f(at)).normalize()); return stance(new V().fromArray(hp(at)), h, l); };
  }
  let run = null, kept = null;
  const turnTo = (from, to, world) => new Q().setFromUnitVectors(from.normalize(), to.normalize()).multiply(world);
  function solve(i, hp, hq, f) {
    const [U, M, F] = legs[i], [l1, l2] = len[i], a = U.position.clone().applyQuaternion(hq).add(hp), d = f.p.clone().sub(a), D = Math.min(Math.max(d.length(), 0.02), (l1 + l2) * 0.9995), n = d.normalize();
    const h = f.k.clone().sub(a); h.addScaledVector(n, -h.dot(n)); if (h.length() < 1e-4) h.set(0, 0, 1).applyQuaternion(hq); h.normalize();
    const c = Math.max(-1, Math.min(1, (l1 * l1 + D * D - l2 * l2) / (2 * l1 * D))), m = a.clone().addScaledVector(n, l1 * c).addScaledVector(h, l1 * Math.sqrt(1 - c * c));
    let w = hq.clone().multiply(U.quaternion); w = turnTo(M.position.clone().applyQuaternion(w), m.clone().sub(a), w); U.quaternion.copy(hq.clone().invert().multiply(w));
    let v = w.clone().multiply(M.quaternion); v = turnTo(F.position.clone().applyQuaternion(v), a.clone().addScaledVector(n, D).sub(m), v); M.quaternion.copy(w.clone().invert().multiply(v));
    F.quaternion.copy(v.invert().multiply(f.q));
  }
  return {
    get busy() { return !!run; },
    /* a blend into `action` begins; `fade` in seconds. Call before the mixer's next update. */
    begin(action, fade) {
      const A = live(), clip = action.getClip(), read = reader(clip), quick = fade < 0.25, at = s => action.time + s * action.timeScale;      // `live` still includes what this guard wrote
      const S = read(action.time); if (Math.max(...[0, 1].map(i => A.feet[i].p.distanceTo(S.feet[i].p))) < 0.05) { run = null; return; }      // the clip starts where she stands: it knows the way
      let secs = Math.max(fade, 0.3), steps = [], B = null;
      for (let n = 0; n < 2; n++) { B = read(at(secs)); steps = plan(A, B); const want = quick ? 0.3 : Math.max(fade, 0.3 * steps.length); if (!steps.length || Math.abs(want - secs) < 0.02) break; secs = want; }
      run = steps.length ? { A, B, steps, secs, t: 0, read, action } : null;
    },
    stop() { run = null; kept = null; },
    // before the mixer's update: its own values back
    before() { if (kept) { kept.forEach((q, i) => legs[(i / 3) | 0][i % 3].quaternion.copy(q)); kept = null; } },
    // after it: the feet on their way
    after(dt) {
      if (!run) return; run.t += dt; const u = run.t / run.secs; if (u >= 1) { run = null; return; }
      kept = legs.flat().map(b => b.quaternion.clone());
      const now = run.read(run.action.time), fwd = new V(0, 0, 1).applyQuaternion(heading(hips.quaternion)), feet = along(run.steps, run.A, u, fwd), w = u ** 5;
      feet.forEach((f, i) => { const g = now.feet[i], e = run.B.feet[i]; f.p.addScaledVector(g.p, w).addScaledVector(e.p, -w); f.k.addScaledVector(g.k, w).addScaledVector(e.k, -w); f.q.slerp(g.q, w); solve(i, hips.position, hips.quaternion, f); });
    },
  };
}
