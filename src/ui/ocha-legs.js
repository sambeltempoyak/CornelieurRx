// Her legs between two moves. The mixer blends every bone on the shortest way, and from one leg pose to another that way often
// leads straight through the other leg (Ejak, 23 Dec: "there should be one normal pose before the resting pose"). The clips
// themselves step properly; this covers what no clip knows: a move that is broken off, a page that changes, a dance that begins
// from any pose. While such a blend runs, her feet are led one after the other by way of a normal stand, and the legs are solved
// to reach them. Her weight goes with them: before a foot leaves the floor her hips are already over the other one, and they sink
// a little where a leg would not reach. It writes the six leg bones and the hips' place after the mixer, and gives the mixer's own
// values back before its next update.
import * as T from '../../vendor/three/three.module.min.js';

const V = T.Vector3, Q = T.Quaternion, Y = new V(0, 1, 0), WIDE = 0.108, CROSS = 0.06;
const ease = x => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * x * (x * (6 * x - 15) + 10));
const SIDES = ['Left', 'Right'], PARTS = ['UpLeg', 'Leg', 'Foot'];
const heading = q => { const f = new V(0, 0, 1).applyQuaternion(q); return new Q().setFromAxisAngle(Y, Math.atan2(f.x, f.z)); };

// Her normal stand: heels a hand apart, toes a little out (Ejak, 23 Dec: "she shouldnt open that leg too far"). A shoe on the floor plan
// is a short line from behind the ankle to the ball, and how close two of those lines may come.
const TOE = 9 * Math.PI / 180, BACK = -0.03, BALL = 0.125, ROOM = 0.092, PASS = [0, 0.05, -0.05, 0.1, -0.1, 0.15, -0.15], OVER = 0.3;
const flatP = p => [p.x, p.z], away = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function apart(p, py, q, qy) {      // the distance between two shoes
  const a = [p[0] + Math.sin(py) * BACK, p[1] + Math.cos(py) * BACK], b = [q[0] + Math.sin(qy) * BACK, q[1] + Math.cos(qy) * BACK], L = BALL - BACK;
  const d1 = [Math.sin(py) * L, Math.cos(py) * L], d2 = [Math.sin(qy) * L, Math.cos(qy) * L], r = [a[0] - b[0], a[1] - b[1]], dot = (u, v) => u[0] * v[0] + u[1] * v[1], cut = x => Math.max(0, Math.min(1, x));
  const A = L * L, F = dot(d2, r), C = dot(d1, r), B = dot(d1, d2), den = A * A - B * B; let s = den > 1e-9 ? cut((B * F - C * A) / den) : 0, t = (B * s + F) / A;
  if (t < 0) { t = 0; s = cut(-C / A); } else if (t > 1) { t = 1; s = cut((B - C) / A); }
  return Math.hypot(r[0] + d1[0] * s - d2[0] * t, r[1] + d1[1] * s - d2[1] * t);
}
/* The feet are planned together: she steps out of a cross with whichever foot leaves her legs closest, into a narrow normal stand, and every
   further step is as small as it can be. A, B: [left, right], each { at: [x, z], yaw }; ya, yb: which way she faces. -> [{ i, at, yaw, pass }] */
function ways(A, B, ya, yb) {
  const y = (ya + yb) / 2, lat = [Math.cos(y), -Math.sin(y)], fw = [Math.sin(y), Math.cos(y)], on = (v, d) => v[0] * d[0] + v[1] * d[1], sg = [1, -1], mid = S => [(S[0].at[0] + S[1].at[0]) / 2, (S[0].at[1] + S[1].at[1]) / 2];
  const gap = (S, a) => (S[0].at[0] - S[1].at[0]) * Math.cos(a) - (S[0].at[1] - S[1].at[1]) * Math.sin(a), need = gap(A, ya) < CROSS || gap(B, yb) < CROSS, hA = mid(A), hB = mid(B); let best = 1e9, out = [];
  function past(S, k, p, yaw) {      // the cheapest way past the foot that stands: [cost, how far it swings to the front]
    const a = S[k], b = S[1 - k], side = q => ((q[0] - b.at[0]) * lat[0] + (q[1] - b.at[1]) * lat[1]) * sg[k], swap = side(a.at) > 0.04 !== side(p) > 0.04, ahead = on(a.at, fw) + on(p, fw) - 2 * on(b.at, fw); let r = [9, 0];
    for (const c of PASS) {
      if (0.5 * Math.abs(c) >= r[0] - 1e-6 || (swap && c * ahead < -1e-6 && Math.abs(ahead) > 0.05)) continue;      // in front of the other when it stood in front, behind it when behind
      let w = 0; for (const v of [0.12, 0.31, 0.5, 0.69, 0.88]) { const e = c * Math.sin(Math.PI * v); w = Math.max(w, ROOM * 0.92 - apart([a.at[0] + (p[0] - a.at[0]) * v + fw[0] * e, a.at[1] + (p[1] - a.at[1]) * v + fw[1] * e], a.yaw + (yaw - a.yaw) * v, b.at, b.yaw)); }
      const cost = 14 * w + 0.5 * Math.abs(c); if (cost < r[0] - 1e-6) r = [cost, c];
    }
    return r;
  }
  function go(S, seq, cost, normal, left) {
    if (cost >= best) return; if (!left.length) { if (normal || !need) { best = cost; out = seq; } return; }
    const [[k, goal], ...rest] = left, o = 1 - k, opts = [], last = !rest.length;
    if (goal) opts.push(goal);
    else {      // beside where the other foot is, and where it goes next
      const oz = rest.some(f => f[0] === o) ? [B[o].at, S[o].at] : [S[o].at], xs = oz.map(q => on(q, lat)), x = (k ? Math.min(...xs) : Math.max(...xs)) + sg[k] * WIDE;
      for (const q of oz) for (const dz of [-0.05, 0, 0.05, 0.09]) { const z = on(q, fw) + dz; opts.push({ at: [lat[0] * x + fw[0] * z, lat[1] * x + fw[1] * z], yaw: y + sg[k] * TOE }); }
    }
    for (const g of opts) {
      const L = away(g.at, S[k].at), T = k ? [S[0], g] : [g, S[1]]; if (L < 0.004 && Math.abs(g.yaw - S[k].yaw) < 0.03) { go(S, seq, cost, normal, rest); continue; }
      const w = gap(T, y), ok = w >= WIDE - 0.015 && w <= 0.19 && Math.abs(on(T[0].at, fw) - on(T[1].at, fw)) < 0.17; let c = 0.1 + 0.55 * L + 2.2 * Math.max(0, L - 0.26) + (ok || !need || normal ? 0 : 0.05);
      if (!last) { const m = mid(T), f = (seq.length + 1) / (seq.length + left.length); c += 12 * Math.max(0, ROOM - apart(T[0].at, T[0].yaw, T[1].at, T[1].yaw)) + 3.2 * Math.max(0, w - 0.14) + 0.6 * Math.max(0, WIDE - 0.02 - w) + 0.5 * away(m, [hA[0] + (hB[0] - hA[0]) * f, hA[1] + (hB[1] - hA[1]) * f]); }
      if (cost + c >= best) continue; const [more, pass] = past(S, k, g.at, g.yaw); go(T, [...seq, { i: k, at: g.at, yaw: g.yaw, pass }], cost + c + more, normal || (ok && !last), rest);
    }
  }
  for (const f of [0, 1]) { const o = 1 - f, F = [f, B[f]], O = [o, B[o]], G = [f, null], H = [o, null]; for (const l of [[F, O], [G, O, F], [G, H, F, O], [G, H, O, F]]) go(A, [], 0.06 * Math.max(0, l.length - 3), false, l); }
  return out;
}

/* The way of the feet, as a list of steps { i: 0 left 1 right, from, to, pass, len: seconds, last }. A stance is { hips: Quaternion, feet: [{ p, q, k }, { p, q, k }] }:
   ankle, how the foot is turned, knee. shoe: { toes: [from each ankle to the ball of the foot, in the foot's own turn], flat: [each foot's turn when it stands flat, facing front] }. Exported for the tests. */
const AHEAD = { toes: [new V(0, -0.1, 0.13), new V(0, -0.1, 0.13)], flat: [new Q(), new Q()] };
export function plan(A, B, shoe = AHEAD) {
  const face = q => { const f = new V(0, 0, 1).applyQuaternion(q); return Math.atan2(f.x, f.z); }, ya = face(A.hips); let yb = face(B.hips); yb = ya + Math.atan2(Math.sin(yb - ya), Math.cos(yb - ya));
  const across = (s, y) => { const d = s.feet[0].p.clone().sub(s.feet[1].p); return [d.x * Math.cos(y) - d.z * Math.sin(y), d.x * Math.sin(y) + d.z * Math.cos(y)]; }, a = across(A, ya), b = across(B, yb), out = [];
  const far = Math.max(...[0, 1].map(i => A.feet[i].p.distanceTo(B.feet[i].p))); if (far < 0.05 || (a[0] < CROSS && b[0] < CROSS && a[1] > 0 === b[1] > 0 && far < 0.09)) return out;
  const foot = (s, y) => s.feet.map((f, i) => { const t = shoe.toes[i].clone().applyQuaternion(f.q), w = Math.hypot(t.x, t.z) > 0.03 ? Math.atan2(t.x, t.z) : y + (i ? -TOE : TOE); return { at: flatP(f.p), yaw: y + Math.atan2(Math.sin(w - y), Math.cos(w - y)) }; });
  const W = ways(foot(A, ya), foot(B, yb), ya, yb), now = [...A.feet], lastOf = [0, 1].map(i => W.map(w => w.i).lastIndexOf(i)), floor = Math.min(...A.feet.map(f => f.p.y), ...B.feet.map(f => f.p.y));
  W.forEach((w, n) => {
    let to = B.feet[w.i]; const last = n === lastOf[w.i];
    if (!last) { const h = new Q().setFromAxisAngle(Y, w.yaw), p = new V(w.at[0], floor, w.at[1]); to = { p, q: h.clone().multiply(shoe.flat[w.i]), k: new V(w.i ? 0.022 : -0.022, 0.42, 0.12).applyQuaternion(h).add(p) }; }
    out.push({ i: w.i, from: now[w.i], to, pass: w.pass, last, len: Math.min(0.86, 0.5 + 1.05 * now[w.i].p.distanceTo(to.p) + 0.5 * Math.abs(w.pass)) }); now[w.i] = to;
  });
  // a foot that hardly moves is not a step, but it still turns into its place
  for (const i of [0, 1]) if (lastOf[i] < 0 && (now[i].p.distanceTo(B.feet[i].p) > 1e-4 || Math.abs(now[i].q.dot(B.feet[i].q)) < 0.99999)) out.push({ i, from: now[i], to: B.feet[i], pass: 0, last: true, len: 0.4 });
  return out;
}
// when each step runs, in seconds: the next one begins while the last is coming to rest. Both ends of a step are nearly still, so one foot always stands
export function times(steps) { let t = 0; const l = steps.map(s => { const r = [t, t + s.len]; t += s.len * (1 - OVER); return r; }); return { l, all: l.length ? l[l.length - 1][1] : 1 }; }
/* Where both feet are at u (0 to 1) on that way. `fwd`: the direction she faces. The travelling foot points, passes close to the ankle that
   stands and comes down on the ball first; its knee goes forward and in, never out. */
export function along(steps, A, u, fwd, shoe = AHEAD) {
  const feet = A.feet.map(f => ({ p: f.p.clone(), q: f.q.clone(), k: f.k.clone() })), { l, all } = times(steps), side = new V(fwd.z, 0, -fwd.x);
  steps.forEach((s, n) => {
    const x = (u * all - l[n][0]) / (l[n][1] - l[n][0]); if (x <= 0) return;
    const v = ease(x), f = feet[s.i], e = Math.sin(Math.PI * v), L = s.from.p.distanceTo(s.to.p);
    f.p.lerpVectors(s.from.p, s.to.p, v).addScaledVector(Y, Math.min(0.04, 0.012 + 0.1 * L + 0.1 * Math.abs(s.pass)) * e ** 0.8).addScaledVector(fwd, s.pass * e);
    f.k.lerpVectors(s.from.k, s.to.k, v).addScaledVector(fwd, (0.8 * s.pass + 0.13) * e).addScaledVector(side, s.last ? 0 : (s.i ? 0.03 : -0.03) * e); f.q.slerpQuaternions(s.from.q, s.to.q, v);
    const point = L > 0.015 ? 24 * Math.min(1, L / 0.1) * (x < 0.34 ? ease(x / 0.34) : x > 0.6 ? 1 - ease((x - 0.6) / (n === steps.length - 1 ? 0.4 : 0.46)) : 1) : 0;
    if (point > 0.05) { const t = shoe.toes[s.i].clone().applyQuaternion(f.q), ax = new V(t.z, 0, -t.x).normalize(), r = new Q().setFromAxisAngle(ax, point * Math.PI / 180), d = t.clone().sub(t.clone().applyQuaternion(r)); f.p.add(d); f.q.premultiply(r); f.k.addScaledVector(d, 0.5); }      // the heel comes up over the ball of the foot
  });
  return feet;
}

/* Her weight on that way. `path`: where her hips would go by themselves, thirty places a second ([x, z] each); `steps`, `A` as above;
   high: her centre of mass above the floor. Answers how far the hips have to be moved at each of those moments, [x, z], so that the
   point where the floor pushes back (her place minus height / gravity x acceleration) stays inside the shoes that stand. It is solved
   for the whole way at once, so she leans over the foot that stays before the other one lifts, as people do. Nothing at either end. */
export function lean(path, steps, A, fwd, high = 0.95) {
  const n = path.length, { l: when, all } = times(steps), k = high / 9.81, F = 30; if (n < 9) return path.map(() => [0, 0]);
  const spans = steps.map((s, i) => ({ s, a: when[i][0] / all, b: when[i][1] / all }));
  const ground = path.map((_, i) => {
    const u = i / (n - 1), at = A.feet.map(f => f.p.clone()), up = [false, false];
    for (const q of spans) { const v = ease((u - q.a) / (q.b - q.a)); if (v > 0) at[q.s.i].lerpVectors(q.s.from.p, q.s.to.p, v); if (v > 0.02 && v < 0.985) up[q.s.i] = true; }
    return hull(at.flatMap((p, j) => (up[j] ? [] : [[-0.025, 0.022], [-0.025, -0.022], [0.12, 0.022], [0.12, -0.022]].map(([l, w]) => [p.x + fwd.x * l + fwd.z * w, p.z + fwd.z * l - fwd.x * w]))));
  });
  const g = [0.05, 0.24, 0.42, 0.24, 0.05], at = (l, i) => l[Math.max(0, Math.min(n - 1, i))], soft = path.map((_, i) => [0, 1].map(c => g.reduce((m, w, j) => m + w * at(path, i + j - 2)[c], 0)));
  const second = i => (i > 0 && i < n - 1 ? [[i - 1, 1], [i, -2], [i + 1, 1]] : []), base = soft.map((p, i) => [0, 1].map(c => p[c] - k * second(i).reduce((m, [j, w]) => m + w * soft[j][c], 0) * F * F));
  // least squares: stay inside, move her little, move her softly
  const f = n - 4, N = Array.from({ length: f }, () => new Float64Array(f)), M = Array.from({ length: n }, () => new Float64Array(n)), J = F ** 3;
  for (let i = 0; i < n; i++) { M[i][i] = 1; for (const [j, w] of second(i)) M[i][j] -= k * w * F * F; }
  const add = (row, w) => { for (const [i, x] of row) if (i > 1 && i < n - 2) for (const [j, y] of row) if (j > 1 && j < n - 2) N[i - 2][j - 2] += w * x * y; };
  for (let i = 0; i < n; i++) { const r = []; for (let j = Math.max(0, i - 1); j <= Math.min(n - 1, i + 1); j++) r.push([j, M[i][j]]); add(r, 1); add([[i, 1]], 0.006); if (i < n - 3) add([[i, -J], [i + 1, 3 * J], [i + 2, -3 * J], [i + 3, J]], 1.2e-7); }
  for (let j = 0; j < f; j++) for (let i = j; i < f; i++) { let v = N[i][j]; for (let q = 0; q < j; q++) v -= N[i][q] * N[j][q]; N[i][j] = i === j ? Math.sqrt(v) : v / N[j][j]; }
  const d = path.map(() => [0, 0]), y = new Float64Array(f);
  for (let round = 0; round < 40; round++) {
    const aim = base.map((b, i) => { const p = [0, 1].map(c => { let v = b[c]; for (let j = Math.max(0, i - 1); j <= Math.min(n - 1, i + 1); j++) v += M[i][j] * d[j][c]; return v; }), q = inside(p, ground[i]); return [q[0] - b[0], q[1] - b[1]]; });
    for (const c of [0, 1]) {
      for (let i = 0; i < f; i++) { let v = 0; for (let j = i + 1; j <= i + 3; j++) v += M[j][i + 2] * aim[j][c]; for (let q = 0; q < i; q++) v -= N[i][q] * y[q]; y[i] = v / N[i][i]; }
      for (let i = f - 1; i >= 0; i--) { let v = y[i]; for (let q = i + 1; q < f; q++) v -= N[q][i] * y[q]; y[i] = v / N[i][i]; d[i + 2][c] = y[i]; }
    }
  }
  return d;
}
// the outline of some points, and the place in it nearest to p
function hull(pts) {
  const l = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = list => { const h = []; for (const p of list) { while (h.length > 1 && turn(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); } h.pop(); return h; };
  return [...half(l), ...half(l.reverse())];
}
function inside(p, h) {
  if (!h.length) return p; let best = 1e9, out = p, all = true;
  h.forEach((a, i) => {
    const b = h[(i + 1) % h.length], ex = b[0] - a[0], ez = b[1] - a[1], px = p[0] - a[0], pz = p[1] - a[1]; if (ex * pz - ez * px < 0) all = false;
    const u = Math.max(0, Math.min(1, (px * ex + pz * ez) / (ex * ex + ez * ez || 1))), q = [a[0] + ex * u, a[1] + ez * u], m = Math.hypot(p[0] - q[0], p[1] - q[1]); if (m < best) { best = m; out = q; }
  });
  return all ? p : out;
}

export function legGuard(body, hipName = 'Hips') {
  const find = n => { let b = null; body.r.traverse(o => { if (!b && o.isBone && o.name.replace(/^mixamorig:?/, '') === n) b = o; }); return b; };
  const hips = find(hipName), legs = SIDES.map(s => PARTS.map(p => find(s + p))); if (!hips || legs.flat().some(b => !b)) return null;
  const toes = legs.map(l => { const t = l[2].children.find(o => o.isBone); return t ? t.position.clone() : new V(); });
  const shoe = { toes, flat: null };
  const tip = (f, i) => Math.min(...[1, 1.75].map(k => toes[i].clone().multiplyScalar(k).applyQuaternion(f.q).y)) + f.p.y;      // how high the front of a shoe is
  const all = [hips, ...legs.flat()], len = legs.map(l => [l[1].position.length(), l[2].position.length()]);
  // a stance read from local turns: hips' place and turn, then the six leg bones'
  const joins = new Map(), stance = (hp, hq, ql) => ({ at: hp.clone(), hips: hq.clone(), feet: legs.map((l, i) => {
    const q = hq.clone().multiply(ql[i * 3]), a = l[0].position.clone().applyQuaternion(hq).add(hp), k = l[1].position.clone().applyQuaternion(q).add(a);
    q.multiply(ql[i * 3 + 1]); const p = l[2].position.clone().applyQuaternion(q).add(k); return { p, k, q: q.multiply(ql[i * 3 + 2]) };
  }) });
  const live = () => stance(hips.position, hips.quaternion, legs.flat().map(b => b.quaternion));
  // the same out of a clip at a moment, without playing it
  function reader(clip) {
    const tracks = clip.tracks, get = (b, what) => { const t = tracks.find(x => x.name === `${b.name}.${what}`); if (!t) return () => b[what].toArray(); const f = t.createInterpolant(); return at => f.evaluate(Math.min(at, clip.duration)); };
    const hp = get(hips, 'position'), qs = all.map(b => get(b, 'quaternion'));
    const go = at => { const [h, ...l] = qs.map(f => new Q().fromArray(f(at)).normalize()); return stance(new V().fromArray(hp(at)), h, l); }; go.hips = at => new V().fromArray(hp(at)); return go;
  }
  shoe.flat = live().feet.map(f => f.q);      // read before anything plays: she stands as she was made, both feet flat
  let run = null, kept = null, place = null;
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
    /* a blend into `action` begins; `fade` in seconds, `from`: what she was doing, `most`: the seconds her feet may take at the most.
       Answers how long they take. Call before the mixer's next update. */
    begin(action, fade, from, most = 9) {
      const A = live(), clip = action.getClip(), read = reader(clip), quick = fade < 0.25, at = s => action.time + s * action.timeScale;      // `live` still includes what this guard wrote
      const S = read(action.time); if (Math.max(...[0, 1].map(i => A.feet[i].p.distanceTo(S.feet[i].p))) < 0.05) { run = null; return 0; }      // the clip starts where she stands: it knows the way
      let secs = Math.max(fade, 0.3), steps = [], B = null;
      for (let n = 0; n < 2; n++) { B = read(at(secs)); steps = plan(A, B, shoe); const want = quick ? 0.34 : Math.min(most, Math.max(fade, times(steps).all)); if (!steps.length || Math.abs(want - secs) < 0.02) break; secs = want; }
      run = steps.length ? { A, B, steps, secs, t: 0, read, action } : null;
      if (!run || secs < 0.6) return run ? secs : 0;          // a leap has no time for it
      const old = from ? reader(from.getClip()) : null, n = Math.round(secs * 30) + 1, path = [];
      for (let i = 0; i < n; i++) { const s = i / 30, w = Math.min(1, s / fade), h = read.hips(at(s)); if (old && w < 1) h.lerp(old.hips(from.time + s * from.timeScale), 1 - w); path.push([h.x, h.z]); }
      run.lean = lean(path, steps, A, new V(0, 0, 1).applyQuaternion(heading(B.hips))); return secs;
    },
    // how far she is from where a clip begins, in metres: { hips, feet }
    far(action) { const S = reader(action.getClip())(action.time), A = live(); return { hips: S.at.distanceTo(hips.position), feet: Math.max(...[0, 1].map(i => S.feet[i].p.distanceTo(A.feet[i].p))) }; },
    /* The quietest early moment of a clip with her feet side by side, before any leap, in seconds: most moves begin in his crossed pose and uncross
       first. Coming from any other pose she joins the move there, and never crosses her legs only to open them again. 0 when there is none. */
    ready(clip) {
      if (joins.has(clip)) return joins.get(clip);
      const read = reader(clip), at = [], F = 30; for (let t = 0; t < Math.min(1.5, clip.duration / 2); t += 1 / F) at.push(read(t));
      const floor = [0, 1].map(i => Math.min(...at.map(s => s.feet[i].p.y))); let best = 0, least = 1e9;
      for (let j = 0; j + 1 < at.length; j++) {
        const s = at[j], n = at[j + 1], open = s.feet[0].p.clone().sub(s.feet[1].p).applyQuaternion(heading(s.hips).invert()).x > CROSS + 0.05, up = [0, 1].map(i => s.feet[i].p.y - floor[i]);
        if (j === 0 && open) break; if (Math.min(...up) > 0.04) break;      // she stands open from the start, or here she leaves the floor
        const cost = 8 * Math.max(0, up[0] + up[1]) + s.at.distanceTo(n.at) * F + 0.5 * (s.feet[0].p.distanceTo(n.feet[0].p) + s.feet[1].p.distanceTo(n.feet[1].p)) * F + 0.3 * j / F;
        if (open && cost < least) { least = cost; best = j / F; }
      }
      joins.set(clip, best); return best;
    },
    stop() { run = null; kept = place = null; },
    // before the mixer's update: its own values back
    before() { if (kept) { kept.forEach((q, i) => legs[(i / 3) | 0][i % 3].quaternion.copy(q)); hips.position.copy(place); kept = null; } },
    // after it: the feet on their way
    after(dt) {
      if (!run) return; run.t += dt; const u = run.t / run.secs; if (u >= 1) { run = null; return; }
      kept = legs.flat().map(b => b.quaternion.clone()); place = hips.position.clone();
      const now = run.read(run.action.time), fwd = new V(0, 0, 1).applyQuaternion(heading(hips.quaternion)), feet = along(run.steps, run.A, u, fwd, shoe), w = u ** 5;
      feet.forEach((f, i) => { const g = now.feet[i], e = run.B.feet[i]; f.p.addScaledVector(g.p, w).addScaledVector(e.p, -w); f.k.addScaledVector(g.k, w).addScaledVector(e.k, -w); f.q.slerp(g.q, w); f.p.y += Math.max(0, Math.min(tip(run.A.feet[i], i), tip(e, i)) - tip(f, i)); });      // a foot that comes down from its toes does not dip under the floor
      // her weight over the foot that stays, and her hips a little lower where a leg would not reach
      if (run.lean) { const x = Math.min(run.lean.length - 1.001, run.t * 30), i = Math.floor(x), [p, q] = [run.lean[i], run.lean[i + 1]]; hips.position.x += p[0] + (q[0] - p[0]) * (x - i); hips.position.z += p[1] + (q[1] - p[1]) * (x - i); }
      let low = 0; feet.forEach((f, i) => { const a = legs[i][0].position.clone().applyQuaternion(hips.quaternion).add(hips.position).sub(f.p), full = (len[i][0] + len[i][1]) * 0.997; low = Math.max(low, a.y - Math.sqrt(Math.max(1e-4, full * full - a.x * a.x - a.z * a.z))); });
      hips.position.y -= Math.min(0.08, Math.max(0, low)) * ease(u / 0.12) * ease((1 - u) / 0.12);
      feet.forEach((f, i) => solve(i, hips.position, hips.quaternion, f));
    },
  };
}
