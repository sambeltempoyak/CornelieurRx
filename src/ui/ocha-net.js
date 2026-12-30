// The great skirts: a net of small bones, twenty strands by nine joints, laid all through the cloth (net.py, outside this repository).
// The strands of ocha-cloth.js each swing alone, which suits a hem or a scarf. A gown is one sheet: here the joints also hold on to their neighbours
// across, so a knee that lifts one fold takes the next ones with it, a turn winds the skirt up and lets it fall open again, and the train lies on the
// floor and is drawn along. The way of doing it is position based dynamics (Mueller and others, 2006): every joint goes where its own speed takes it, then the
// net is put right a few times: it hangs from the joint above, it is not longer than it was sewn, it stays out of her legs and above the floor.
// What it was sewn like (the flare, the folds) is in how each joint hangs from the one above, so the drawing comes back whenever she stands still.
import * as T from '../../vendor/three/three.module.min.js';

const V = T.Vector3, M = T.Matrix4, bare = o => o.name.replace(/^mixamorig:?/, '');
const hyp = (x, y, z) => Math.sqrt(x * x + y * y + z * z);      // Math.hypot is many times slower
const soft = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// per sixtieth of a second; pairs are [at the waist, at the hem]
const FEEL = { pull: [0.5, 0.022], air: [0.16, 0.2], calm: 0.5, carry: 0.6, whirl: 0.7, still: 0.0012, swift: 0.035, show: [0.85, 0.28], step: 0.022, link: 0.12, slack: 0.55, give: 1.03, wind: 2.2, front: 0.12, thin: 0.008, press: 0.3, drag: 0.3, turn: 0.4, fly: 0, flare: 0.8, hug: 0, lap: 1, lift: 0.5, high: [0.45, 0.8], times: 2 };

/* r: the outfit's scene, standing as it was sewn. net: its entry in the sheet { s, r, tie, p, out, deep, top, cones, feel }: s strands, r joints on each, the first `tie`
   rows closed all round (below them the slit is open), p where every joint is, out which way is outwards there, deep how far the folds go in from it, top which of her bones
   the waist is sewn to, cones her legs. Or { parts: [...] }, several of these: the kebaya's skirt and the shawl over it, each later part sewn to and lying on the first.
   figure: what she stands in. -> { step(dt, wind), settle(wind), reset(), off() } as liveCloth */
export function liveNet(r, net, figure) {
  const all = []; let at = 0; for (const p of net.parts || [net]) { all.push(sheet(r, p, figure, at, p.over ? all[0] : null)); at += p.s * p.r; } if (all.length === 1) return all[0];
  return { step(dt, wind) { for (const p of all) p.step(dt, wind); }, settle(wind) { for (const p of all) p.settle(wind); }, reset() { for (const p of all) p.reset(); }, parts: all, joints: all[0].joints, shown: all[0].shown, legs: all[0].legs, off: () => Math.max(...all.map(p => p.off())) };
}
function sheet(r, net, figure, at, under) {
  const F = { ...FEEL, ...net.feel }, S = net.s, R = net.r, N = S * R, TIE = net.tie, hers = {}, bones = new Array(N); r.updateMatrixWorld(true);
  r.traverse(o => { if (!o.isBone) return; const k = /^net_(\d+)$/.exec(o.name); if (k && +k[1] >= at && +k[1] < at + N) bones[+k[1] - at] = o; else hers[bare(o)] = o; });
  for (let i = 0; i < N; i++) { if (!bones[i]) throw new Error('net bone ' + (at + i)); bones[i].matrixAutoUpdate = false; }
  const arr = n => new Float64Array(n), P = Float64Array.from(net.p), H = net.hang ? Float64Array.from(net.hang) : P, out = Float64Array.from(net.out), deep = Float64Array.from(net.deep), x = arr(3 * N), old = arr(3 * N), seg = arr(3 * N), seg0 = arr(3 * N), seg1 = arr(3 * N), way = arr(3 * N);
  const top0 = arr(3 * S), top1 = arr(3 * S), flat = arr(N).fill(1), room = arr(N), upright = arr(N), pull = arr(R), keep = arr(R), blow = arr(N);
  const mix = (l, d) => l[0] + (l[1] - l[0]) * d, d3 = (a, p, q) => hyp(a[3 * p] - a[3 * q], a[3 * p + 1] - a[3 * q + 1], a[3 * p + 2] - a[3 * q + 2]);
  const waist = P[1];
  for (let i = 0; i < N; i++) upright[i] = i < S ? 0 : soft(waist - P[3 * i + 1], 0.05, 0.4);
  for (let j = 0; j < R; j++) { const d = j / (R - 1); pull[j] = F.pull[1] * Math.pow(F.pull[0] / F.pull[1], Math.pow(1 - d, 1.5)); keep[j] = 1 - mix(F.air, d); }
  { const sum = arr(S); for (let i = S; i < N; i++) sum[i % S] += d3(P, i, i - S); for (let i = S; i < N; i++) blow[i] = d3(P, i, i - S) / sum[i % S] * (F.front + (1 - F.front) * soft(-out[3 * i + 2], -0.7, 0.4)); }      // the wind of a run takes the back of a skirt; the front it lays against her legs
  // what holds what: across, down and slantwise; [joint, joint, length, kind]
  const la = [], lb = [], ll = [], lh = [], lk = [], hold = (a, b, k) => { la.push(a); lb.push(b); ll.push(d3(P, a, b)); lh.push(d3(H, a, b)); lk.push(k); };
  for (let j = 1; j < R; j++) for (let s = 0; s < S; s++) { const i = j * S + s; hold(i - S, i, 1); if (s < S - 1) { hold(i, i + 1, 0); hold(i - S, i + 1, 2); hold(i - S + 1, i, 2); } }
  // places on the net that keep out of her legs: the joints, and half way between them, across, down and in the middle of each patch
  const spots = []; for (let j = 1; j < R; j++) for (let s = 0; s < S; s++) { const i = j * S + s; spots.push([i, i, i, i]); if (s < S - 1) spots.push([i, i + 1, i, i + 1]); spots.push([i, i - S, i, i - S]); if (s < S - 1) spots.push([i, i + 1, i - S, i - S + 1]); }
  const loose = spots.map(p => p.some(i => i >= TIE * S && (i % S < 2 || i % S > S - 3)));      // by the slit the cloth may lie on either side of the leg that shows there; the other leg stays behind it
  const slit = TIE < R ? P[3 * TIE * S] : 0, shows = net.cones.map(c => !slit || net.open || c[0].startsWith(slit > 0 ? 'Left' : 'Right'));
  const K0 = spots.flat(), K = Int16Array.from(K0), K3 = Int32Array.from(K0, i => 3 * i), nK = spots.length, nL = la.length, C = net.cones.length, ends0 = arr(6 * C), ends1 = arr(6 * C), ends = arr(6 * C), rad = arr(2 * C), near = arr(nK * C), held = new Uint8Array(nK * C), kin = arr(3 * nK), kdeep = arr(nK);
  const cones = net.cones.map((c, k) => { const b = hers[c[0]], inv = b.matrixWorld.clone().invert().multiply(r.matrixWorld); rad[2 * k] = c[7]; rad[2 * k + 1] = c[8]; return { b, a: new V(c[1], c[2], c[3]).applyMatrix4(inv), e: new V(c[4], c[5], c[6]).applyMatrix4(inv) }; });
  // a sheet that lies on another: for every place on it the joints of the one below that may come under it, and how far off it was sewn
  const nU = under ? 24 : 0, below = new Int16Array(nK * nU), on = new Int32Array(under ? nK : 0), rise = arr(nK);
  const inv = new M(), tmp = new M(), v = new V(), sewn = net.top.on.map(n => ({ b: hers[n], rest: hers[n].matrixWorld.clone().invert().multiply(r.matrixWorld), m: new M() })), hips = { b: hers.Hips, rest: hers.Hips.matrixWorld.clone().invert().multiply(r.matrixWorld), m: new M() };
  const place = to => { inv.copy(r.matrixWorld).invert(); cones.forEach((c, k) => { tmp.multiplyMatrices(inv, c.b.matrixWorld); v.copy(c.a).applyMatrix4(tmp).toArray(to, 6 * k); v.copy(c.e).applyMatrix4(tmp).toArray(to, 6 * k + 3); }); };
  // A wrap (`lap`): these joints lie on one thigh and are carried by it, so the cloth goes where the thigh goes and sways from there down. on: the thigh and the lower leg; at: for each such joint
  // [joint, how firmly it is held, how much of its place the lower leg gives, its place x, y, z on her as she was sewn]
  const lap = net.lap ? { legs: net.lap.on.map(n => ({ b: hers[n], rest: hers[n].matrixWorld.clone().invert().multiply(r.matrixWorld), m: new M() })), at: net.lap.at } : null, lap0 = arr(3 * N), lap1 = arr(3 * N);
  // `lie`: how near to the round of her leg each joint may come, in mm, where that is known from a finer cloth than this one (below nought: the round is wider there than her leg)
  const lie0 = net.lie ? Float64Array.from(spots, p => Math.min(...p.map(i => net.lie[i])) / 1000) : null;
  // how far a place on net a is from the skin of cone c, seen from its middle line
  let gx = 0, gy = 0, gz = 0, gr = 0;
  function gap(e, k, px, py, pz) {
    const o = 6 * k, ax = e[o], ay = e[o + 1], az = e[o + 2], bx = e[o + 3] - ax, by = e[o + 4] - ay, bz = e[o + 5] - az; gx = px - ax; gy = py - ay; gz = pz - az;
    let t = (gx * bx + gy * by + gz * bz) / (bx * bx + by * by + bz * bz); t = t < 0 ? 0 : t > 1 ? 1 : t; gx -= bx * t; gy -= by * t; gz -= bz * t; gr = rad[2 * k] + (rad[2 * k + 1] - rad[2 * k]) * t; return Math.sqrt(gx * gx + gy * gy + gz * gz);
  }
  place(ends0);
  for (let n = 0; n < nK; n++) { const a = K[4 * n], b = K[4 * n + 1], c = K[4 * n + 2], d = K[4 * n + 3]; for (let m = 0; m < 3; m++) kin[3 * n + m] = (P[3 * a + m] + P[3 * b + m] + P[3 * c + m] + P[3 * d + m]) / 4; kdeep[n] = (deep[a] + deep[b] + deep[c] + deep[d]) / 4; for (let k = 0; k < C; k++) near[n * C + k] = gap(ends0, k, kin[3 * n], kin[3 * n + 1], kin[3 * n + 2]) * 0.98; }
  if (lap) { const w = arr(N); for (const [i, g] of lap.at) w[i] = g; for (let n = 0; n < nK; n++) if (w[K[4 * n]] + w[K[4 * n + 1]] + w[K[4 * n + 2]] + w[K[4 * n + 3]] > 2) for (let k = 0; k < C; k++) if (net.cones[k][0] === net.lap.on[0]) held[n * C + k] = 1; }
  if (under) { const U = under.joints(), out0 = under.face(); for (let n = 0; n < nK; n++) { const px = kin[3 * n], py = kin[3 * n + 1], pz = kin[3 * n + 2], o = [...Array(U.length / 3).keys()].map(i => [i, hyp(U[3 * i] - px, U[3 * i + 1] - py, U[3 * i + 2] - pz)]).sort((a, b) => a[1] - b[1]).slice(0, nU); o.forEach((e, k) => { below[n * nU + k] = e[0]; }); const i = 3 * o[0][0]; rise[n] = net.round ? F.thin + kdeep[n] : Math.min(F.thin + kdeep[n] * F.press, (px - U[i]) * out0[i] + (py - U[i + 1]) * out0[i + 1] + (pz - U[i + 2]) * out0[i + 2]); } }
  // where the gown is cut close, the cloth may lie as near to her as it was sewn; once a thigh has left the place it stood in then, it gets its full round
  const ease = arr(C), lift = arr(C), turned = new T.Quaternion(), hipsNow = new T.Quaternion(), pivot = cones.map(c => (/^(Left|Right)/.test(c.b.name.replace(/^mixamorig:?/, '')) ? hers[bare(c.b).replace(/(UpLeg|Leg|Foot)$/, '') + 'UpLeg'] : null)), stood = pivot.map(b => b && hers.Hips.getWorldQuaternion(new T.Quaternion()).invert().multiply(b.getWorldQuaternion(new T.Quaternion())));
  const easing = () => { hers.Hips.getWorldQuaternion(hipsNow).invert(); for (let k = 0; k < C; k++) if (pivot[k]) { pivot[k].getWorldQuaternion(turned).premultiply(hipsNow); const a = turned.angleTo(stood[k]); ease[k] = 0.06 * soft(a, 0.03, 0.3); lift[k] = F.lift * ease[k] + 0.07 * soft(a, F.high[0], F.high[1]); } };
  // the net as it was sewn: which way each patch lay, to turn the bones by
  const f0 = arr(9 * N), f = arr(9), len0 = arr(2 * N); let ft = 1, fb = 1;
  // A hanging sleeve (`side`): when her arm is down, all its strands hang one behind the other, and the way across the cloth is lost. So the way it looks is told by the arm it is sewn to,
  // turned as far as can be seen to stand upright under that arm. A stole (`round`) asks the same of the arm for its first row; the rows below follow from it, see `band`
  const look = net.side ? arr(3 * S) : null; if (look) for (let k = 0; k < 3 * S; k++) look[k] = net.out[k];
  function looks() { const W = net.top.w, n = sewn.length; for (let s = 0; s < S; s++) { let X = 0, Y = 0, Z = 0; for (let k = 0; k < n; k++) { const g = W[s * n + k], e = sewn[k].m.elements, a = out[3 * s], b = out[3 * s + 1], c = out[3 * s + 2]; X += g * (e[0] * a + e[4] * b + e[8] * c); Y += g * (e[1] * a + e[5] * b + e[9] * c); Z += g * (e[2] * a + e[6] * b + e[10] * c); } const l = hyp(X, Y, Z) || 1; look[3 * s] = X / l; look[3 * s + 1] = Y / l; look[3 * s + 2] = Z / l; } }
  function frame(a, i, into, at) {      // down the strand, out of the cloth, across it
    const s = i % S, j = (i - s) / S, u = j ? i - S : i, d = j < R - 1 && !(net.seam && j === TIE - 1) ? i + S : i, closed = j < TIE; let l = s ? i - 1 : closed ? i + S - 2 : i, m = s < S - 1 ? i + 1 : closed ? i - S + 2 : i;
    let tx = a[3 * d] - a[3 * u], ty = a[3 * d + 1] - a[3 * u + 1], tz = a[3 * d + 2] - a[3 * u + 2], n = hyp(tx, ty, tz) || 1, w = 0; const tl = n; tx /= n; ty /= n; tz /= n;
    if (look && !net.round) {
      const p = 3 * (s ? s - 1 : 0), q = 3 * (s < S - 1 ? s + 1 : s); let ax = a[q] - a[p], ay = a[q + 1] - a[p + 1], az = a[q + 2] - a[p + 2]; n = hyp(ax, ay, az) || 1; ax /= n; ay /= n; az /= n;
      const lx = look[3 * s], ly = look[3 * s + 1], lz = look[3 * s + 2]; let nx = ay * tz - az * ty, ny = az * tx - ax * tz, nz = ax * ty - ay * tx; const g = nx * lx + ny * ly + nz * lz; nx = nx * g + 0.3 * lx; ny = ny * g + 0.3 * ly; nz = nz * g + 0.3 * lz;
      w = nx * tx + ny * ty + nz * tz; nx -= tx * w; ny -= ty * w; nz -= tz * w; n = hyp(nx, ny, nz) || 1; nx /= n; ny /= n; nz /= n;
      into[at] = tx; into[at + 1] = ty; into[at + 2] = tz; into[at + 3] = nx; into[at + 4] = ny; into[at + 5] = nz; into[at + 6] = ny * tz - nz * ty; into[at + 7] = nz * tx - nx * tz; into[at + 8] = nx * ty - ny * tx; ft = tl; fb = 1; return;
    }
    let bx = a[3 * m] - a[3 * l], by = a[3 * m + 1] - a[3 * l + 1], bz = a[3 * m + 2] - a[3 * l + 2]; w = bx * tx + by * ty + bz * tz; bx -= tx * w; by -= ty * w; bz -= tz * w; n = hyp(bx, by, bz) || 1; bx /= n; by /= n; bz /= n;
    into[at] = tx; into[at + 1] = ty; into[at + 2] = tz; into[at + 3] = ty * bz - tz * by; into[at + 4] = tz * bx - tx * bz; into[at + 5] = tx * by - ty * bx; into[at + 6] = bx; into[at + 7] = by; into[at + 8] = bz; ft = tl; fb = n;
  }
  // A thick band, a fur stole, is not a sheet of loose strands: left to themselves its strands change places when an arm swings, the bones there turn right about and the fur between them is crushed. So each
  // row across it is one piece, and the rows are a spine with limits as her own joints have them: from one row to the next it bends and turns so far and no further (`limits`, in radians). The first row is
  // told by the arm which way it looks, from two sides at once (across the band and out of it), so that it is never lost; when both fail, arm straight up, it keeps to the way it was
  const band = net.round ? spine() : null;
  function spine() {
    const [BEND, TWIST] = net.limits || [0.95, 0.45], wide = arr(N), long = arr(R), c = arr(3 * R), t = arr(3 * R), phi = arr(R), b = arr(3 * R), dc = arr(3 * R), dt = arr(3 * R), db = arr(3 * R);
    let known = false; const T0 = new V(P[3 * S] - P[0], P[3 * S + 1] - P[1], P[3 * S + 2] - P[2]), B0 = new V(P[3 * S - 3] - P[0], P[3 * S - 2] - P[1], P[3 * S - 1] - P[2]), sign = Math.sign(T0.cross(B0).dot(v.set(out[0], out[1], out[2]))) || 1;
    for (let j = 0; j < R; j++) for (let s = 0; s < S; s++) wide[j * S + s] = d3(j ? H : P, j * S, j * S + S - 1) * (s / (S - 1) - 0.5);
    for (let j = 1; j < R; j++) { let q = 0; for (let m = 0; m < 3; m++) { let d = 0; for (let s = 0; s < S; s++) d += P[3 * (j * S + s) + m] - P[3 * ((j - 1) * S + s) + m]; q += (d / S) ** 2; } long[j] = Math.sqrt(q); }      // how far apart the rows were sewn
    let ux = 0, uy = 0, uz = 0; const unit = (x, y, z) => { const l = hyp(x, y, z); if (l < 1e-7) return false; ux = x / l; uy = y / l; uz = z / l; return true; };
    // (vx, vy, vz) turned about the axis (ax, ay, az) by the angle a -> u
    const about = (vx, vy, vz, ax, ay, az, a) => { const co = Math.cos(a), si = Math.sin(a), d = (ax * vx + ay * vy + az * vz) * (1 - co); ux = vx * co + (ay * vz - az * vy) * si + ax * d; uy = vy * co + (az * vx - ax * vz) * si + ay * d; uz = vz * co + (ax * vy - ay * vx) * si + az * d; };
    // most: how far a row may turn since the last time. The places a moment ago go along, so that being put right throws nothing
    return { reset() { known = false; phi.fill(0); },
      fit(most) {
        const a = x, speed = old;
        for (let j = 0; j < R; j++) for (let m = 0; m < 3; m++) { let q = 0; for (let s = 0; s < S; s++) q += a[3 * (j * S + s) + m]; c[3 * j + m] = q / S; }
        // the first row stands half way between the arm and what hangs from it, and away from her when the arm is up: so the fur goes over her elbow in a round, not in a crease
        let ax = 0, ay = -1, az = 0; const mid = 3 * (S >> 1), n = sewn.length, dx = P[mid + 3 * S] - P[mid], dy = P[mid + 3 * S + 1] - P[mid + 1], dz = P[mid + 3 * S + 2] - P[mid + 2], dl = hyp(dx, dy, dz), hm = hips.m.elements, sx = Math.sign(P[mid]);
        for (let k = 0; k < n; k++) { const g = net.top.w[k] / dl, m = sewn[k].m.elements; ax += g * (m[0] * dx + m[4] * dy + m[8] * dz); ay += g * (m[1] * dx + m[5] * dy + m[9] * dz); az += g * (m[2] * dx + m[6] * dy + m[10] * dz); }
        const aw = 0.3 * sx * (ay + 2);
        unit(ax + aw * hm[0], ay + aw * hm[1], az + aw * hm[2]); t[0] = ux; t[1] = uy; t[2] = uz;
        for (let j = 1; j < R; j++) { const k = 3 * j; let sx = c[k] - c[k - 3], sy = c[k + 1] - c[k - 2], sz = c[k + 2] - c[k - 1]; const l1 = hyp(sx, sy, sz) || 1e-6, l = Math.min(1.05 * long[j], Math.max(0.92 * long[j], l1)); sx /= l1; sy /= l1; sz /= l1;
          { const px = t[k - 3], py = t[k - 2], pz = t[k - 1], q = Math.acos(Math.max(-1, Math.min(1, sx * px + sy * py + sz * pz))); if (q > BEND) { const g = (px * sx + py * sy + pz * sz); if (!unit(sx - px * g, sy - py * g, sz - pz * g)) { ux = b[k]; uy = b[k + 1]; uz = b[k + 2]; } const co = Math.cos(BEND), si = Math.sin(BEND); sx = px * co + ux * si; sy = py * co + uy * si; sz = pz * co + uz * si; } }
          c[k] = c[k - 3] + sx * l; c[k + 1] = c[k - 2] + sy * l; c[k + 2] = c[k - 1] + sz * l;
          t[k] = sx; t[k + 1] = sy; t[k + 2] = sz; }
        let bx = 0, by = 0, bz = 0;
        for (let j = 0; j < R; j++) { const k = 3 * j, i = 3 * j * S, e = i + 3 * (S - 1), tx = t[k], ty = t[k + 1], tz = t[k + 2]; let mx, my, mz;
          if (!j) { unit(top1[e] - top1[0], top1[e + 1] - top1[1], top1[e + 2] - top1[2]); const n = 3 * (S >> 1), lx = look[n] * sign, ly = look[n + 1] * sign, lz = look[n + 2] * sign, g = known ? 0.4 : 0; mx = ux + ly * tz - lz * ty + b[0] * g; my = uy + lz * tx - lx * tz + b[1] * g; mz = uz + lx * ty - ly * tx + b[2] * g; }
          else { mx = a[e] - a[i]; my = a[e + 1] - a[i + 1]; mz = a[e + 2] - a[i + 2]; const px = t[k - 3], py = t[k - 2], pz = t[k - 1], ax = py * tz - pz * ty, ay = pz * tx - px * tz, az = px * ty - py * tx, sn = hyp(ax, ay, az); if (sn > 1e-6) { about(bx, by, bz, ax / sn, ay / sn, az / sn, Math.atan2(sn, px * tx + py * ty + pz * tz)); bx = ux; by = uy; bz = uz; } }
          let g = mx * tx + my * ty + mz * tz; if (!unit(mx - tx * g, my - ty * g, mz - tz * g)) { ux = bx; uy = by; uz = bz; }
          if (j) { const cx = ty * bz - tz * by, cy = tz * bx - tx * bz, cz = tx * by - ty * bx; let q = Math.atan2(ux * cx + uy * cy + uz * cz, ux * bx + uy * by + uz * bz); if (Math.abs(q) > 2.4 && q * phi[j] < 0) q = -q; q = Math.max(-TWIST, Math.min(TWIST, q * 0.85)); phi[j] = q; about(bx, by, bz, tx, ty, tz, q); }
          if (known) { let ox = b[k], oy = b[k + 1], oz = b[k + 2]; g = ox * tx + oy * ty + oz * tz; const nx = ux, ny = uy, nz = uz; if (unit(ox - tx * g, oy - ty * g, oz - tz * g)) { ox = ux; oy = uy; oz = uz; const cx = ty * oz - tz * oy, cy = tz * ox - tx * oz, cz = tx * oy - ty * ox, q = Math.atan2(nx * cx + ny * cy + nz * cz, nx * ox + ny * oy + nz * oz); if (Math.abs(q) > most) about(ox, oy, oz, tx, ty, tz, Math.sign(q) * most); else { ux = nx; uy = ny; uz = nz; } } else { ux = nx; uy = ny; uz = nz; } }
          bx = ux; by = uy; bz = uz; b[k] = bx; b[k + 1] = by; b[k + 2] = bz;
          for (let s = 0; s < S; s++) { const q = i + 3 * s, h = wide[j * S + s], X = c[k] + bx * h, Y = c[k + 1] + by * h, Z = c[k + 2] + bz * h; speed[q] += X - a[q]; speed[q + 1] += Y - a[q + 1]; speed[q + 2] += Z - a[q + 2]; a[q] = X; a[q + 1] = Y; a[q + 2] = Z; } }
        known = true;
      },
      // What is drawn follows piece by piece, each turning towards the net's own: never place by place, for a spine drawn between two places of a swing would be crumpled
      follow(e) {
        const d = Math.atan2(Math.sin(hip1 - hip0), Math.cos(hip1 - hip0)), si = Math.sin(d), co = Math.cos(d);
        for (let j = 0; j < R; j++) { const k = 3 * j, g = e ? 1 - Math.pow(1 - rate[j], e) : 1; let l = 0; if (!j) { dc[0] = c[0]; dc[1] = c[1]; dc[2] = c[2]; for (let m = 0; m < 3; m++) dt[m] = t[m]; }
          else { const sx = c[k] - c[k - 3], sy = c[k + 1] - c[k - 2], sz = c[k + 2] - c[k - 1]; l = hyp(sx, sy, sz); let X = co * dt[k] + si * dt[k + 2], Y = dt[k + 1], Z = co * dt[k + 2] - si * dt[k]; if (!unit(X + (sx / l - X) * g, Y + (sy / l - Y) * g, Z + (sz / l - Z) * g)) unit(sx, sy, sz); dt[k] = ux; dt[k + 1] = uy; dt[k + 2] = uz; dc[k] = dc[k - 3] + ux * l; dc[k + 1] = dc[k - 2] + uy * l; dc[k + 2] = dc[k - 1] + uz * l; } }
        for (let j = 0; j < R; j++) { const k = 3 * j, g = e ? 1 - Math.pow(1 - rate[j], e) : 1, tx = dt[k], ty = dt[k + 1], tz = dt[k + 2]; let X = co * db[k] + si * db[k + 2], Y = db[k + 1], Z = co * db[k + 2] - si * db[k]; X += (b[k] - X) * g; Y += (b[k + 1] - Y) * g; Z += (b[k + 2] - Z) * g; let q = X * tx + Y * ty + Z * tz;
          if (!unit(X - tx * q, Y - ty * q, Z - tz * q)) { q = b[k] * tx + b[k + 1] * ty + b[k + 2] * tz; unit(b[k] - tx * q, b[k + 1] - ty * q, b[k + 2] - tz * q); } db[k] = ux; db[k + 1] = uy; db[k + 2] = uz; for (let s = 0; s < S; s++) { const n = 3 * (j * S + s), h = wide[j * S + s]; y[n] = dc[k] + ux * h; y[n + 1] = dc[k + 1] + uy * h; y[n + 2] = dc[k + 2] + uz * h; } }
      },
      // the bones of a row all turn alike: down the middle of the band, across it, out of it
      row(j, into) { const k = 3 * j, d = j < R - 1 ? k + 3 : k, w = db; if (!j) unit(dt[0], dt[1], dt[2]); else unit(dt[k] + dt[d], dt[k + 1] + dt[d + 1], dt[k + 2] + dt[d + 2]); const tx = ux, ty = uy, tz = uz, g = w[k] * tx + w[k + 1] * ty + w[k + 2] * tz; unit(w[k] - tx * g, w[k + 1] - ty * g, w[k + 2] - tz * g);
        into[0] = tx; into[1] = ty; into[2] = tz; into[3] = ty * uz - tz * uy; into[4] = tz * ux - tx * uz; into[5] = tx * uy - ty * ux; into[6] = ux; into[7] = uy; into[8] = uz; } };
  }
  for (let i = 0; i < N; i++) { frame(P, i, f0, 9 * i); len0[2 * i] = ft; len0[2 * i + 1] = fb; }
  const face = Float64Array.from(net.out), side0 = arr(N); x.set(P); for (let i = 0; i < N; i++) side0[i] = Math.sign(out[3 * i] * f0[9 * i + 3] + out[3 * i + 1] * f0[9 * i + 4] + out[3 * i + 2] * f0[9 * i + 5]) || 1;      // which way each patch looks now

  let knot = 0, fresh = true, clock = Math.random() * 60, yaw = 0, hip0 = 0, hip1 = 0, spin = 0, hp = 1 / 60, lx = 0, ly = 0, lz = 0, whirls = 0, fly = 0, G = H;
  // where the waist is now, and how every piece hangs from the one above when nothing pushes it: as sewn to her at the hips, upright below them
  function aims(first) {
    top0.set(top1); seg0.set(seg1); ends0.set(ends1); figure.updateMatrixWorld(true); place(ends1); easing();
    for (const e of [...sewn, hips]) e.m.multiplyMatrices(inv, e.b.matrixWorld).multiply(e.rest);
    if (look) looks();
    if (lap) { lap0.set(lap1); for (const e of lap.legs) e.m.multiplyMatrices(inv, e.b.matrixWorld).multiply(e.rest); for (const [i, , g, px, py, pz] of lap.at) { const k = 3 * i; v.set(px, py, pz).applyMatrix4(lap.legs[0].m); const X = v.x, Y = v.y, Z = v.z; v.set(px, py, pz).applyMatrix4(lap.legs[1].m); lap1[k] = X + (v.x - X) * g; lap1[k + 1] = Y + (v.y - Y) * g; lap1[k + 2] = Z + (v.z - Z) * g; } }
    const W = net.top.w, n = sewn.length;
    for (let s = 0; s < S; s++) { let X = 0, Y = 0, Z = 0; for (let k = 0; k < n; k++) { const g = W[s * n + k]; if (!g) continue; v.set(P[3 * s], P[3 * s + 1], P[3 * s + 2]).applyMatrix4(sewn[k].m); X += v.x * g; Y += v.y * g; Z += v.z * g; } top1[3 * s] = X; top1[3 * s + 1] = Y; top1[3 * s + 2] = Z; }
    if (net.round) {      // a band as thick as this lies round her arm on the outside: where the arm hangs close to her, its first row stays clear of her too
      const q = 3 * (S >> 1); let X = 0, Y = 0, Z = 0; for (let k = 0; k < C; k++) { const l = gap(ends1, k, top1[q] + X, top1[q + 1] + Y, top1[q + 2] + Z) || 1e-6, m = gr + F.thin + deep[S] - l; if (m > 0) { X += gx / l * m; Y += gy / l * m; Z += gz / l * m; } }
      for (let s = 0; s < S; s++) { top1[3 * s] += X; top1[3 * s + 1] += Y; top1[3 * s + 2] += Z; }
    }
    const h = hips.m.elements, a = Math.atan2(h[8], h[10]), c = Math.cos(a), t = Math.sin(a); hip0 = hip1; hip1 = a;
    for (let i = 0; i < N; i++) {
      const k = 3 * i, g = upright[i], ox = out[k], oz = out[k + 2]; way[k] = c * ox + t * oz; way[k + 1] = out[k + 1]; way[k + 2] = c * oz - t * ox; if (i < S) continue;
      const X = G[k] - G[k - 3 * S], Y = G[k + 1] - G[k - 3 * S + 1], Z = G[k + 2] - G[k - 3 * S + 2];
      seg1[k] = (h[0] * X + h[4] * Y + h[8] * Z) * (1 - g) + (c * X + t * Z) * g; seg1[k + 1] = (h[1] * X + h[5] * Y + h[9] * Z) * (1 - g) + Y * g; seg1[k + 2] = (h[2] * X + h[6] * Y + h[10] * Z) * (1 - g) + (c * Z - t * X) * g;
    }
    if (first) { top0.set(top1); seg0.set(seg1); ends0.set(ends1); lap0.set(lap1); hip0 = hip1; } spin = Math.atan2(Math.sin(hip1 - hip0), Math.cos(hip1 - hip0)) * F.whirl;
  }
  // A fast turn opens the skirt (`fly`): from the way it falls to the way it was drawn, wide and lifted, and rounder than that by `flare`. A slow turn, a jog or a step does not: it is the speed that
  // lasts which counts, not a shake to and fro. It rises quickly and falls slowly. The open shape is built once: every row as wide as it was drawn on its widest side, as far as its cloth reaches
  const open = F.fly ? arr(3 * N) : null, half = open && arr(3 * N); if (open) { G = half; half.set(H); open.set(P); for (let j = TIE - 1; j < R; j++) { let cx = 0, cz = 0, most = 0; for (let s = 0; s < S; s++) { cx += P[3 * s] / S; cz += P[3 * s + 2] / S; } const q = j * S; for (let s = 0; s < S; s++) most += hyp(P[3 * (q + s)] - cx, 0, P[3 * (q + s) + 2] - cz) / S;
    for (let s = 0; s < S; s++) { const k = 3 * (q + s), X = P[k] - cx, Z = P[k + 2] - cz, l = hyp(X, 0, Z) || 1, g = 1 + F.flare * Math.max(0, most / l - 1); open[k] = cx + X * g; open[k + 2] = cz + Z * g; } } }
  function flying(dt, by) {
    if (!open) return; whirls += (by / dt - whirls) * (1 - Math.exp(-dt / 0.08)); const to = F.fly * soft(Math.abs(whirls), 2.5, 6); fly += (to - fly) * (1 - Math.exp(-dt / (to > fly ? 0.11 : 0.95))); if (fly < 0.002) fly = 0;
    for (let k = 0; k < 3 * N; k++) half[k] = H[k] + (open[k] - H[k]) * fly;
  }
  function shove(o, sx, sy, sz) { for (let m = 0; m < 4; m++) { const j = K3[o + m]; if (j < 3 * S || (m > 0 && K[o + m] === K[o]) || (m > 1 && K[o + m] === K[o + 1])) continue; x[j] += sx; x[j + 1] += sy; x[j + 2] += sz;
      // a leg moves the cloth but does not throw it: of the speed this push would give it outwards a tenth is left. Cloth that only lies on her keeps none
      const vo = (x[j] - old[j]) * sx + (x[j + 1] - old[j + 1]) * sy + (x[j + 2] - old[j + 2]) * sz; if (vo > 0) { const q = 0.9 * vo / (sx * sx + sy * sy + sz * sz + 1e-12); old[j] += sx * q; old[j + 1] += sy * q; old[j + 2] += sz * q; } } }
  const mid = arr(3 * R), moved = arr(C), meet = new Int32Array(nK * C), first = new Int32Array(nK + 1), REACH = 0.1;
  const line = arr(9 * C);      // each part of her legs: where it begins, where it goes, one over its length squared, its round there and how much it changes
  function lines(e) { for (let k = 0; k < C; k++) { const o = 6 * k, l = 9 * k, bx = e[o + 3] - e[o], by = e[o + 4] - e[o + 1], bz = e[o + 5] - e[o + 2]; line[l] = e[o]; line[l + 1] = e[o + 1]; line[l + 2] = e[o + 2]; line[l + 3] = bx; line[l + 4] = by; line[l + 5] = bz; line[l + 6] = 1 / (bx * bx + by * by + bz * bz); line[l + 7] = rad[2 * k]; line[l + 8] = rad[2 * k + 1] - rad[2 * k]; } }
  function meeting() {      // which parts of her legs each place can touch before the next picture: the others are not asked again
    let m = 0; for (let k = 0; k < C; k++) { const o = 6 * k; let far = 0; for (let q = 0; q < 6; q += 3) far = Math.max(far, hyp(ends1[o + q] - ends0[o + q], ends1[o + q + 1] - ends0[o + q + 1], ends1[o + q + 2] - ends0[o + q + 2])); moved[k] = far; } lines(ends1);
    for (let n = 0; n < nK; n++) { const a = K3[4 * n], b = K3[4 * n + 1], c = K3[4 * n + 2], d = K3[4 * n + 3], px = (x[a] + x[b] + x[c] + x[d]) / 4, py = (x[a + 1] + x[b + 1] + x[c + 1] + x[d + 1]) / 4, pz = (x[a + 2] + x[b + 2] + x[c + 2] + x[d + 2]) / 4; first[n] = m;
      for (let k = 0, l = 0; k < C; k++, l += 9) { if (held[n * C + k]) continue;      // carried by it: never in its way
        const bx = line[l + 3], by = line[l + 4], bz = line[l + 5]; let qx = px - line[l], qy = py - line[l + 1], qz = pz - line[l + 2], t = (qx * bx + qy * by + qz * bz) * line[l + 6]; t = t < 0 ? 0 : t > 1 ? 1 : t; qx -= bx * t; qy -= by * t; qz -= bz * t;
        const near = line[l + 7] + line[l + 8] * t + F.thin + kdeep[n] + REACH + moved[k]; if (qx * qx + qy * qy + qz * qz < near * near) meet[m++] = k;
      } }
    first[nK] = m;
  }
  function clear(last) {      // out of her legs: every place on the net that lies inside one goes straight out of it, and the joints round it go along
    if (F.hug) for (let j = 0; j < R; j++) for (let m = 0; m < 3; m++) { let t = 0; for (let s = 1; s < S; s++) t += x[3 * (j * S + s) + m]; mid[3 * j + m] = t / (S - 1); }
    lines(ends); const thin = F.thin, press = F.press;
    for (let n = 0; n < nK; n++) {
      if (first[n] === first[n + 1]) continue; const o = 4 * n, a = K3[o], b = K3[o + 1], c = K3[o + 2], d = K3[o + 3];
      for (let q = first[n]; q < first[n + 1]; q++) {
        const k = meet[q], px = (x[a] + x[b] + x[c] + x[d]) / 4, py = (x[a + 1] + x[b + 1] + x[c + 1] + x[d + 1]) / 4, pz = (x[a + 2] + x[b + 2] + x[c + 2] + x[d + 2]) / 4, l9 = 9 * k, bx = line[l9 + 3], by = line[l9 + 4], bz = line[l9 + 5]; let gx = px - line[l9], gy = py - line[l9 + 1], gz = pz - line[l9 + 2], along = (gx * bx + gy * by + gz * bz) * line[l9 + 6]; along = along < 0 ? 0 : along > 1 ? 1 : along; gx -= bx * along; gy -= by * along; gz -= bz * along;
        const gr = line[l9 + 7] + line[l9 + 8] * along, d2 = gx * gx + gy * gy + gz * gz, full = gr + thin + kdeep[n] + 1e-4; if (d2 >= full * full) continue;      // far enough for all that follows
        const dist = Math.sqrt(d2), may = lie0 ? gr + Math.min(thin + kdeep[n] * press, lie0[n] + lift[k]) : Math.min(gr + thin + kdeep[n] * press, near[n * C + k] + ease[k]);
        if (last) { const free = lie0 ? 1 + (dist - gr - lie0[n] - lift[k]) / (kdeep[n] + 1e-4) : (dist - gr - F.thin) / (kdeep[n] + 1e-4); if (free < 1) for (let m = 0; m < 4; m++) if (free < room[K[o + m]]) room[K[o + m]] = free; }
        if (dist >= may || dist < 1e-6) continue; let push = 0;
        const wx = way[a] + way[b] + way[c] + way[d], wy = way[a + 1] + way[b + 1] + way[c + 1] + way[d + 1], wz = way[a + 2] + way[b + 2] + way[c + 2] + way[d + 2], side = gx * wx + gy * wy + gz * wz;
        if (F.hug) {      // a close skirt goes over a knee, not to both sides of it: pushed the way the cloth looks, as far as it takes to be out
          let hx = face[a] + face[b] + face[c] + face[d], hy = face[a + 1] + face[b + 1] + face[c + 1] + face[d + 1], hz = face[a + 2] + face[b + 2] + face[c + 2] + face[d + 2]; let l = hyp(hx, hy, hz) || 1; const wt = (1 - F.hug) / dist, o6 = 6 * k, j1 = 3 * ((K[o] / S) | 0), j2 = 3 * ((K[o + 2] / S) | 0);
          const cx = px - (mid[j1] + mid[j2]) / 2, cy = py - (mid[j1 + 1] + mid[j2 + 1]) / 2, cz = pz - (mid[j1 + 2] + mid[j2 + 2]) / 2, cl = hyp(cx, cy, cz) || 1; if (hx * cx + hy * cy + hz * cz < 0.15 * l * cl) { hx = cx; hy = cy; hz = cz; l = cl; }      // a patch that has turned over is no guide: away from the middle then
          hx = hx / l * F.hug + gx * wt; hy = hy / l * F.hug + gy * wt; hz = hz / l * F.hug + gz * wt; let ax = ends[o6 + 3] - ends[o6], ay = ends[o6 + 4] - ends[o6 + 1], az = ends[o6 + 5] - ends[o6 + 2]; const al = hyp(ax, ay, az) || 1; ax /= al; ay /= al; az /= al;
          const w = hx * ax + hy * ay + hz * az, ox = hx - ax * w, oy = hy - ay * w, oz = hz - az * w, oo = Math.max(0.05, ox * ox + oy * oy + oz * oz), g = gx * ox + gy * oy + gz * oz, s = Math.min(0.05, (Math.sqrt(g * g + oo * (may * may - dist * dist)) - g) / oo);
          shove(o, hx * s, hy * s, hz * s); continue;
        }
        if ((loose[n] && shows[k]) || side >= -0.7 * dist * 4) push = (may - dist) / dist; else push = -(may + dist) / dist;      // the leg has gone right through: back out on the side the cloth belongs
        let sx = gx * push, sy = gy * push, sz = gz * push; const l = hyp(sx, sy, sz); if (l > 0.05) { sx *= 0.05 / l; sy *= 0.05 / l; sz *= 0.05 / l; }
        shove(o, sx, sy, sz);
      }
    }
  }
  function lie(look) {      // off the sheet below: whatever has sunk under it is lifted back out along the way that patch looks
    const U = under.joints(), n0 = under.face();
    for (let n = 0; n < nK; n++) {
      const o = 4 * n, a = K3[o], b = K3[o + 1], c = K3[o + 2], d = K3[o + 3], px = (x[a] + x[b] + x[c] + x[d]) / 4, py = (x[a + 1] + x[b + 1] + x[c + 1] + x[d + 1]) / 4, pz = (x[a + 2] + x[b + 2] + x[c + 2] + x[d + 2]) / 4; let i = on[n], m0 = 1e9;
      if (look) { for (let k = 0; k < nU; k++) { const j = 3 * below[n * nU + k], g = (U[j] - px) ** 2 + (U[j + 1] - py) ** 2 + (U[j + 2] - pz) ** 2; if (g < m0) { m0 = g; i = j; } } on[n] = i; }
      let push = rise[n] - ((px - U[i]) * n0[i] + (py - U[i + 1]) * n0[i + 1] + (pz - U[i + 2]) * n0[i + 2]); if (push <= 0) continue; push = Math.min(push, 0.05); shove(o, n0[i] * push, n0[i + 1] * push, n0[i + 2] * push);
    }
  }
  const wide = F.wide || F.give, slowed = arr(R), drawn = arr(R), vel = arr(3 * N);
  function sub(u, h, wind, whirl = 0) {
    const e = h * 60, go = h / hp; hp = h; clock += h;
    for (let i = 0; i < 3 * S; i++) { old[i] = x[i]; x[i] = top0[i] + (top1[i] - top0[i]) * u; }
    for (let i = 0; i < 6 * C; i++) ends[i] = ends0[i] + (ends1[i] - ends0[i]) * u;
    const wx = (wind.x || 0) * F.wind, wy = (wind.y || 0) * F.wind, wz = (wind.z || 0) * F.wind, gust = (wind.gust || 0) * F.wind;
    for (let j = 0; j < R; j++) { slowed[j] = Math.pow(keep[j], e * (1 - 0.7 * fly)); drawn[j] = 1 - Math.pow(1 - pull[j], e * e); }
    // she takes the skirt with her: of every step of her hips the cloth is given a part at once, and only the rest has to be caught up with
    let hx = 0, hy = 0, hz = 0, ox = 0, oz = 0; for (let s = 1; s < S; s++) { ox += old[3 * s]; oz += old[3 * s + 2]; } ox /= S - 1; oz /= S - 1;
    if (whirl) { const s = Math.sin(whirl), c = Math.cos(whirl); for (const l of [x, old]) for (let k = 3 * S; k < 3 * N; k += 3) { const X = l[k] - ox, Z = l[k + 2] - oz; l[k] = ox + c * X + s * Z; l[k + 2] = oz + c * Z - s * X; } }      // and of every turn: a whirl opens the skirt, it does not wind it round her
    for (let s = 1; s < S; s++) { hx += x[3 * s] - old[3 * s]; hy += x[3 * s + 1] - old[3 * s + 1]; hz += x[3 * s + 2] - old[3 * s + 2]; } const c0 = F.carry / (S - 1); hx *= c0; hy *= c0; hz *= c0;
    for (let i = S; i < N; i++) {      // its own speed, held back by the air; what is hardly moving comes to rest
      const k = 3 * i, kp = slowed[(i / S) | 0]; let vx = (x[k] - old[k]) * go, vy = (x[k + 1] - old[k + 1]) * go, vz = (x[k + 2] - old[k + 2]) * go; const l = hyp(vx, vy, vz), most = F.swift * e * (1 + fly), g = kp * (l > most ? most / l : l < F.still * e ? 0.5 + 0.5 * l / (F.still * e) : 1);
      vel[k] = vx * g; vel[k + 1] = vy * g; vel[k + 2] = vz * g;
    }
    const m1 = F.calm * Math.min(1, e), m0 = 1 - m1;
    for (let i = S; i < N; i++) {      // one sheet moves as one: every joint takes half its speed from those round it, so a sway goes through the skirt and a flutter dies
      const k = 3 * i, s = i % S, j = (i / S) | 0, l = 3 * (s ? i - 1 : j < TIE ? i + S - 2 : i), r1 = 3 * (s < S - 1 ? i + 1 : j < TIE ? i - S + 2 : i), u = j > 1 ? k - 3 * S : k, d = j < R - 1 ? k + 3 * S : k;
      old[k] = x[k] + hx; old[k + 1] = x[k + 1] + hy; old[k + 2] = x[k + 2] + hz;
      x[k] = old[k] + vel[k] * m0 + (vel[l] + vel[r1] + vel[u] + vel[d]) * m1 / 4; x[k + 1] = old[k + 1] + vel[k + 1] * m0 + (vel[l + 1] + vel[r1 + 1] + vel[u + 1] + vel[d + 1]) * m1 / 4; x[k + 2] = old[k + 2] + vel[k + 2] * m0 + (vel[l + 2] + vel[r1 + 2] + vel[u + 2] + vel[d + 2]) * m1 / 4;
    }
    for (let i = S; i < N; i++) {      // it hangs from the joint above, the way it was sewn
      const k = 3 * i, g = drawn[(i / S) | 0], a = gust ? Math.atan2(way[k], way[k + 2]) : 0, b = !gust ? 0 : gust * (0.62 * Math.sin(1.55 * clock - 1.1 * a - 0.5 * ((i / S) | 0)) + 0.38 * Math.sin(2.75 * clock + 1.9 * a + 1)), w = blow[i] * (0.4 + 1.2 * ((i / S) | 0) / (R - 1));
      for (let m = 0; m < 3; m++) seg[k + m] = seg0[k + m] + (seg1[k + m] - seg0[k + m]) * u;
      x[k] += (x[k - 3 * S] + seg[k] + (wx + b * way[k]) * w - x[k]) * g; x[k + 1] += (x[k - 3 * S + 1] + seg[k + 1] + wy * w - x[k + 1]) * g; x[k + 2] += (x[k - 3 * S + 2] + seg[k + 2] + (wz + b * way[k + 2]) * w - x[k + 2]) * g;
    }
    if (lap) for (const [i, w] of lap.at) { const k = 3 * i, g = 1 - Math.pow(1 - Math.min(1, w * F.lap), e); for (let m = 0; m < 3; m++) x[k + m] += (lap0[k + m] + (lap1[k + m] - lap0[k + m]) * u - x[k + m]) * g; }
    for (let it = 0; it < F.times; it++) { const last = it === F.times - 1;
      for (let n = 0; n < nL; n++) {      // it stays one sheet: it gives a little, gathers easily, and does not grow
        const a = 3 * la[n], b = 3 * lb[n], L = ll[n], kind = lk[n], dx = x[b] - x[a], dy = x[b + 1] - x[a + 1], dz = x[b + 2] - x[a + 2], d = hyp(dx, dy, dz) || 1e-6; let c = 0;
        if (kind === 1) c = d > L * F.give ? d - L * F.give : d < L * 0.9 ? d - L * 0.9 : 0; else if (kind === 0) c = d > L * wide ? d - L * wide : d < lh[n] * F.slack ? d - lh[n] * F.slack : (d - lh[n]) * F.link * e * 0.5; else c = d > L * (wide + 0.03) ? (d - L * (wide + 0.03)) * 0.6 : 0;
        if (!c) continue; const free = a < 3 * S ? 0 : kind === 1 ? 0.2 : 0.5, s1 = c / d * free, s2 = c / d * (1 - free);
        x[a] += dx * s1; x[a + 1] += dy * s1; x[a + 2] += dz * s1; if (b >= 3 * S) { x[b] -= dx * s2; x[b + 1] -= dy * s2; x[b + 2] -= dz * s2; }
      }
      for (let j = 1; j < TIE; j++) { const a = 3 * j * S, b = a + 3 * (S - 1);  for (let m = 0; m < 3; m++) x[a + m] = x[b + m] = (x[a + m] + x[b + m]) / 2; }
      if (band) band.fit(0.2 * e);
      if (last) room.fill(1); clear(last); if (under) lie(it === 0);
    }
    if (band) band.fit(0.2 * e);
    const slow = 1 - Math.pow(1 - F.drag, e);
    for (let i = S; i < N; i++) { const k = 3 * i, low = Math.min(P[k + 1], net.floor || 0.012); if (x[k + 1] < low) { x[k + 1] = low; old[k + 1] = low; old[k] += (x[k] - old[k]) * slow; old[k + 2] += (x[k + 2] - old[k + 2]) * slow; } }
    for (let j = 0; j < TIE; j++) { const a = j * S, b = a + S - 1; room[a] = room[b] = Math.min(room[a], room[b]); }
    for (let i = 0; i < N; i++) { const to = Math.max(F.press, room[i]); flat[i] += (to - flat[i]) * (to < flat[i] ? 0.5 : 0.12) * Math.min(1, e); }      // folds drawn over a leg are pressed flat, and come back
  }
  // What is drawn follows the net a moment later and never by more than `step` a sixtieth: she may stamp or whirl, the net may be thrown from one side of her leg to the other,
  // and what one sees is still a cloth that glides there. It goes with her hips at once, so it is only the swing that is smoothed. (Her legs are hidden meanwhile: ocha-tuck.js.)
  const y = arr(3 * N), rate = arr(R); for (let j = 0; j < R; j++) rate[j] = mix(F.show, j / (R - 1));
  function glide(e) {
    if (band) { band.follow(e); return; }
    let ax = 0, az = 0, ay = 0, bx = 0, by = 0, bz = 0; for (let s = 1; s < S; s++) { const k = 3 * s; ax += y[k]; ay += y[k + 1]; az += y[k + 2]; bx += x[k]; by += x[k + 1]; bz += x[k + 2]; } const n = 1 / (S - 1); ax *= n; ay *= n; az *= n; bx *= n; by *= n; bz *= n;
    const d = Math.atan2(Math.sin(hip1 - hip0), Math.cos(hip1 - hip0)), s = Math.sin(d), c = Math.cos(d); for (let k = 0; k < 3 * S; k++) y[k] = x[k];
    for (let i = S; i < N; i++) { const k = 3 * i, X = y[k] - ax, Z = y[k + 2] - az; y[k] = bx + c * X + s * Z; y[k + 1] += by - ay; y[k + 2] = bz + c * Z - s * X;
      let g = 1 - Math.pow(1 - rate[(i / S) | 0], e); const dx = x[k] - y[k], dy = x[k + 1] - y[k + 1], dz = x[k + 2] - y[k + 2], l = hyp(dx, dy, dz) * g, most = F.step * e * (1 + fly); if (l > most) g *= most / l; y[k] += dx * g; y[k + 1] += dy * g; y[k + 2] += dz * g; }
  }
  function pose() {
    for (let i = 0; i < N; i++) {
      frame(y, i, f, 0); if (band) { band.row((i / S) | 0, f); fb = len0[2 * i + 1]; } const o = 9 * i, t = Math.min(1.12, Math.max(0.85, ft / len0[2 * i])), b = Math.min(1.12, Math.max(0.6, fb / len0[2 * i + 1])), n = flat[i], e = bones[i].matrix.elements;
      for (let c = 0; c < 3; c++) for (let m = 0; m < 3; m++) e[4 * c + m] = f[m] * f0[o + c] * t + f[3 + m] * f0[o + 3 + c] * n + f[6 + m] * f0[o + 6 + c] * b;
      for (let m = 0; m < 3; m++) face[3 * i + m] = f[3 + m] * side0[i];
      e[12] = y[3 * i]; e[13] = y[3 * i + 1]; e[14] = y[3 * i + 2]; bones[i].matrixWorldNeedsUpdate = true;
    }
  }
  function settle(wind = {}) {
    whirls = fly = 0; if (band) band.reset(); if (open) half.set(H); aims(true); for (let i = 0; i < 3 * S; i++) x[i] = top1[i]; for (let i = 3 * S; i < 3 * N; i++) x[i] = x[i - 3 * S] + seg1[i]; old.set(x); flat.fill(1); hp = 1 / 60; for (let i = 0; i < 60; i++) { if (i % 2 === 0) meeting(); sub(1, 1 / 60, wind); }
    y.set(x); if (band) band.follow(0); pose(); r.updateMatrixWorld(); yaw = figure.rotation.y; lx = top1[0]; ly = top1[1]; lz = top1[2]; fresh = false;
  }
  function step(dt, wind = {}) {
    if (dt <= 0) return; if (fresh || dt > 0.4) { settle(wind); return; }
    flying(dt, Math.atan2(Math.sin(figure.rotation.y - yaw + hip1 - hip0), Math.cos(figure.rotation.y - yaw + hip1 - hip0))); aims(false);
    // she is turned on the spot: seen from her, the skirt stays behind for a moment
    const turn = Math.atan2(Math.sin(figure.rotation.y - yaw), Math.cos(figure.rotation.y - yaw)) * (F.turn + (0.8 - F.turn) * fly); yaw = figure.rotation.y;
    if (Math.abs(turn) > 1e-5 && Math.abs(turn) < 1.2) { const s = Math.sin(-turn), c = Math.cos(-turn); for (const l of [x, old]) for (let k = 0; k < l.length; k += 3) { const X = l[k], Z = l[k + 2]; l[k] = c * X + s * Z; l[k + 2] = c * Z - s * X; } }
    // a jump no hips make (another place, another clip): the skirt goes with her
    const jx = top1[0] - top0[0], jy = top1[1] - top0[1], jz = top1[2] - top0[2]; if (hyp(jx, jy, jz) > 0.04 + 4 * dt) { settle(wind); return; }
    meeting(); const n = Math.min(6, Math.max(1, Math.round(dt * 60))); for (let i = 1; i <= n; i++) sub(i / n, dt / n, wind, Math.abs(spin) < 1.5 ? spin / n : 0);
    let torn = 0; for (let n = 0; n < nL; n++) if (lk[n] !== 2 && d3(x, la[n], lb[n]) > 2 * ll[n]) torn++; knot = torn > 0.02 * nL ? knot + 1 : 0; if (knot > 6) { knot = 0; settle(wind); return; }      // wound up beyond help (a very rare thing): hung anew
    glide(dt * 60); pose(); r.updateMatrixWorld();
  }
  return { step, settle, reset() { fresh = true; }, joints: () => x, shown: () => y, fly: () => fly, face: () => face, legs: () => ends, off: () => { let m = 0; for (let i = S; i < N; i++) m = Math.max(m, hyp(x[3 * i] - x[3 * (i - S)] - seg[3 * i], x[3 * i + 1] - x[3 * (i - S) + 1] - seg[3 * i + 1], x[3 * i + 2] - x[3 * (i - S) + 2] - seg[3 * i + 2])); return m; } };
}

/* The look of a one-sheet skirt: its inside is darker than its outside, as the inside of a skirt is. Where the outfit also has something thick with a skin all round (a fur stole), only the skirt may
   be darkened: `inside` tells where the skirt lies in the picture, [its middle, its lowest edge, then half its width at nine even heights from the top down to that edge]. (Its light is in its picture, like everything she wears.) Call after softLight, before dyeable. */
export function netCloth(m, net) {
  if (m.map) m.map.anisotropy = 8;      // the skirt's picture is drawn out along the hem: read slantwise, or its sequins run into stripes
  const before = m.onBeforeCompile, key = m.customProgramCacheKey && m.customProgramCacheKey.bind(m), lining = { value: net.lining || 0.55 }, where = net.inside ? { value: net.inside } : null;
  m.onBeforeCompile = (p, g) => { before.call(m, p, g); p.uniforms.netLining = lining; if (where) p.uniforms.netInside = where; p.fragmentShader = p.fragmentShader.replace('#include <common>', '#include <common>\nuniform float netLining;' + (where ? '\nuniform float netInside[ 11 ];\nbool netIsIn( vec2 u ) { float a = u.y / netInside[ 1 ] * 8.; if ( a < 0. || a > 8. ) return false; int i = int( min( a, 7.99 ) ); return abs( u.x - netInside[ 0 ] ) < mix( netInside[ i + 2 ], netInside[ i + 3 ], a - float( i ) ); }' : '')).replace('#include <map_fragment>', '#include <map_fragment>\n  if ( ! gl_FrontFacing' + (where ? ' && netIsIn( vMapUv )' : '') + ' ) diffuseColor.rgb *= netLining;'); };
  m.customProgramCacheKey = () => (key ? key() : '') + ':net' + (where ? 'in' : ''); return m;
}
