// Her bones as a body's (Ejak, 26 Dec: "do it with the correct rigging Ik bone constraint just like human bone"). Her clips come from many hands
// (keyed, recorded, posed by eye) and none of those knew what a joint can do: an elbow bent to any side, and what her hand turned was wrung in the wrist.
// Here every movement is read again as joints before she makes it, on the arms of the outfit she wears, and written back within what a body can do:
//   elbow     a hinge that belongs to the upper arm: it bends to its crease only, never backwards, never past HUMAN.elbow
//   upper arm turns round its own length so that the crease looks where the forearm goes
//   forearm   carries all that her hand turns (ocha-arm.js spreads it from elbow to wrist); the wrist itself only bends
//   hand      stays where the clip has it. Where that asks too much of a joint, her elbow gives way first (it swings round the line from shoulder to
//             wrist, her hand still in its place); only what is left over then is taken from her hand
//   neck and back    turn, nod and lean no further than a neck and a back do
// Knees and ankles have the same in ocha-knee.js. tools/bones.mjs measures all of it for every movement and outfit; docs/bones.md says how and why.
//   placeElbows(root, at)       her elbow joints where her elbows are seen; -> what an arm was before, for Body
//   new Body(root, was)         her joints as she stands at rest
//   body.keep(clip)             the same clip, by human joints; worked out once for a clip, thirty places a second
import { Vector3 as V, Quaternion as Q, Matrix4, QuaternionKeyframeTrack } from '../../vendor/three/three.module.min.js';
import { whole } from './quiet.js';

// Degrees. Forearm and elbow: women of 20 to 44, Soucie et al. 2010 (CDC Normal Joint Range of Motion Study). Upper arm (raised to the side), neck and back:
// Luttgens & Hamilton 1997. Wrist: AAOS values; ulnar 35, fingers: C. Eaton, Electronic Textbook of Hand Surgery. `ease`: what people differ by.
export const HUMAN = {
  elbow: [3, 150], turn: [-90, 90], palm: [-91, 82], wrist: [-80, 70], side: [-20, 35],      // turn: outwards, inwards. palm: up, down. wrist: bent, back. side: to the thumb, to the little finger
  neck: { turn: 80, nod: [-75, 60], lean: 45 }, back: { turn: 30, nod: [-30, 90], lean: 30 }, ease: 5,      // nod: back, forward
  foot: { up: 39, air: 19, point: 62, toes: 70, side: [-35, 20], turn: [-30, 35], shin: [-10, 30] },      // in ocha-knee.js, ankle and toes counted from the shoe. up: with her weight on it, air: without; toes: bent up at the ball; side: the sole in and out; turn: the foot under the shin, shin: under the knee, in and out
};
// how far from her shoulder to her wrist the elbow is, in hundredths, left and right: read off the resting arm of each outfit, from the dimples of a bare
// elbow or the creases of a sleeve. The joint of the files sits up to 4 cm above it. An outfit without a line keeps the place of its joint.
export const ELBOWS = {
  C001: [57, 57], C002: [51, 51], C003: [52, 52], C004: [52, 52], C005: [53, 53], C006: [52, 52], C007: [52, 51], C008: [52, 52], C009: [52, 52],
  C010: [53, 53], C011: [53, 52], C012: [57, 57], C013: [53, 54], C014: [57, 56], C015: [52, 52], C016: [53, 52], C017: [55, 55], C018: [54, 54],
  C019: [54, 52], C020: [53, 53], C021: [53, 53], C022: [53, 53], C023: [53, 53], C024: [52, 52], C025: [53, 53], C026: [53, 53], C027: [52, 52],
  C028: [56, 56], C029: [53, 53],
  C030: [55, 55], C031: [57, 55], C032: [55, 55], C033: [54, 54], C034: [54, 54], C035: [57, 55],
};

const DEG = Math.PI / 180, PI2 = 2 * Math.PI, FPS = 30, SIDES = ['Left', 'Right'], ARM = ['Shoulder', 'Arm', 'ForeArm', 'Hand'], DOWN = new V(0, -1, 0), FRONT = new V(0, 0, 1), mt = new Matrix4(), v1 = new V(), v2 = new V(), v3 = new V(), q1 = new Q(), q2 = new Q();
const CREASE = 20 * DEG;      // at rest the crease of an elbow looks forward and this much towards her middle: read off the widest line through her bare elbows
const cut = (x, a, b) => Math.max(a, Math.min(b, x)), wrap = x => x - PI2 * Math.round(x / PI2), over = (x, [a, b]) => Math.max(0, a * DEG - x, x - b * DEG);
const square = (v, n) => v.addScaledVector(n, -v.dot(n)).normalize(), arc = (a, b) => new Q().setFromUnitVectors(a, b), frame = (a, b) => new Q().setFromRotationMatrix(mt.makeBasis(a, b, v3.crossVectors(a, b)));
const angle = (a, b, n) => Math.atan2(v3.crossVectors(a, b).dot(n), a.dot(b));      // from a to b round n
// stays within a..b (degrees, x in radians), and comes to rest there softly
export function soft(x, [a, b], w = 4 * DEG) { a *= DEG; b *= DEG; return x > b - w ? b - w * Math.exp(-(x - b + w) / w) : x < a + w ? a + w * Math.exp((x - a - w) / w) : x; }
const plain = o => o.name.replace(/^mixamorig:?/, ''), place = o => new V().setFromMatrixPosition(o.matrixWorld), turned = o => { const q = new Q(); o.matrixWorld.decompose(v1, q, v2); return q; };
function named(root) { const b = {}; root.updateMatrixWorld(true); root.traverse(o => { if (o.isBone) b[plain(o)] = o; }); return b; }

// Before anything else reads her: at rest, right after loading. Her skin stays where it is.
export function placeElbows(root, at) {
  const b = named(root), was = {}, skins = new Set(); root.traverse(o => { if (o.isSkinnedMesh) skins.add(o.skeleton); });
  SIDES.forEach((s, k) => {
    const [A, E, H] = ['Arm', 'ForeArm', 'Hand'].map(n => b[s + n]); if (!A || !E || !H) return; was[s] = [E.position.clone(), H.position.clone()]; if (!at) return;
    const a = place(A), e = place(E), h = place(H), all = h.clone().sub(a), bow = e.clone().sub(a), t0 = bow.dot(all) / all.lengthSq(), t = at[k] / 100; bow.addScaledVector(all, -t0);
    const to = a.clone().addScaledVector(all, t).addScaledVector(bow, t * (1 - t) / (t0 * (1 - t0))), back = turned(E).invert(), by = to.clone().sub(e).applyQuaternion(back).negate();      // along the line from shoulder to wrist, the bow of the arm kept
    E.position.copy(A.worldToLocal(to.clone())); H.position.copy(h).sub(to).applyQuaternion(back);
    for (const S of skins) { const i = S.bones.indexOf(E); if (i >= 0) S.boneInverses[i].premultiply(mt.makeTranslation(by.x, by.y, by.z)); }
  });
  root.updateMatrixWorld(true); return was;
}

// One arm, seen from her chest. Angles: inwards, palm down, hand back and hand to the little finger count up; the same on both sides
class Arm {
  constructor(b, s, was) {
    this.s = s; this.sg = s === 'Left' ? 1 : -1; this.chest = turned(b.Spine2); this.w = ARM.map(n => turned(b[s + n])); this.back = this.w.map(q => q.clone().invert()); this.rest = ARM.map(n => b[s + n].quaternion.clone()); this.was = was || [b[s + 'ForeArm'].position.clone(), b[s + 'Hand'].position.clone()];
    const a = place(b[s + 'Arm']), e = place(b[s + 'ForeArm']), h = place(b[s + 'Hand']), all = h.clone().sub(a); this.at = a.sub(place(b.Spine2)); this.bow = e.clone().sub(place(b[s + 'Arm'])); this.bow.addScaledVector(all, -this.bow.dot(all) / all.lengthSq()).multiplyScalar(1e-3);
    this.a = e.clone().sub(place(b[s + 'Arm'])); this.la = this.a.length(); this.a.divideScalar(this.la); this.f = h.clone().sub(e); this.lf = this.f.length(); this.f.divideScalar(this.lf);
    this.crease = square(FRONT.clone(), this.a).applyAxisAngle(this.a, CREASE * this.sg); this.from = frame(this.a, this.crease).invert(); this.bent = arc(this.a, this.f).invert();
    this.hand = place(b[s + 'HandMiddle1']).sub(h).normalize(); this.thumb = square(place(b[s + 'HandIndex1']).sub(place(b[s + 'HandPinky1'])), this.hand);
    const reach = x => Math.sqrt(this.la ** 2 + this.lf ** 2 + 2 * this.la * this.lf * Math.cos(x * DEG)); this.least = reach(HUMAN.elbow[1]); this.most = reach(HUMAN.elbow[0]);
  }
  // where a moment has her: the line from shoulder to wrist (h, d), the side her elbow is on (o), her hand (hd, th)
  see(q) {
    const S = this.chest.clone().multiply(q[0]), A = S.clone().multiply(q[1]), F = A.clone().multiply(q[2]), H = F.clone().multiply(q[3]), e = this.was[0].clone().applyQuaternion(A), h = this.was[1].clone().applyQuaternion(F).add(e), T = H.clone().multiply(this.back[3]), D = h.length(); h.divideScalar(D);
    const o = square(e.add(v1.copy(this.bow).applyQuaternion(q1.copy(A).multiply(this.back[1]))), h), d = cut(D, this.least, this.most), c = (this.la ** 2 + d * d - this.lf ** 2) / (2 * d), cb = cut((d * d - this.la ** 2 - this.lf ** 2) / (2 * this.la * this.lf), -1, 1);
    return { S, H, T, h, d, o, x: v1.crossVectors(h, o).clone(), c, r: Math.sqrt(Math.max(0, this.la ** 2 - c * c)), cb, sb: Math.sqrt(1 - cb * cb), hd: this.hand.clone().applyQuaternion(T), th: this.thumb.clone().applyQuaternion(T), u: new V(), f: new V() };
  }
  // upper arm and forearm with the elbow swung by p round that line
  swing(m, p) { m.u.copy(m.o).multiplyScalar(Math.cos(p)).addScaledVector(m.x, Math.sin(p)).multiplyScalar(m.r).addScaledVector(m.h, m.c).divideScalar(this.la); m.f.copy(m.h).multiplyScalar(m.d).addScaledVector(m.u, -this.la).divideScalar(this.lf); }
  // how a hand lies on a forearm whose crease looks along c: [palm, wrist, side], and its thumb and back laid along the forearm
  lie(m, c, out) {
    const { f, hd, th } = m, r = out.r.copy(th).addScaledVector(v1.copy(hd).add(f), -f.dot(th) / Math.max(1e-6, 1 + hd.dot(f))).normalize(), n = out.n.crossVectors(r, f).multiplyScalar(this.sg);
    out[0] = angle(c, r, f) * this.sg; out[1] = Math.atan2(hd.dot(n), hd.dot(f)); out[2] = -Math.asin(cut(hd.dot(r), -1, 1)); return out;
  }
  // the upper arm's own turn when the crease looks along c, and how much an arm held up over her head takes from that measure
  turn(u, c) { const k = u.z / Math.max(1e-6, 1 - u.y); return angle(v2.set(-k * u.x, k * (1 - u.y), 1 - k * u.z), c, u) * this.sg; }
  // how far from what a body can do, with the elbow swung by p. A joint that is half a turn off is not mended by an elbow: what is asked of it stops at 24 degrees
  strain(m, p, base) {
    this.swing(m, p); const { u, f, cb, sb } = m, bend = Math.min(1, (sb / 0.34) ** 2), e = (x, r) => { const y = Math.min(4, over(x, r) / (6 * DEG)); return y < 3 ? y * y : 6 * y - 9; };
    this.lie(m, v2.copy(f).multiplyScalar(cb).sub(u).divideScalar(Math.max(1e-6, sb)), SPARE); let s = e(SPARE[0], HUMAN.palm) * bend + e(SPARE[1], HUMAN.wrist) + e(SPARE[2], HUMAN.side);
    s += e(this.turn(u, v1.copy(f).addScaledVector(u, -cb).divideScalar(Math.max(1e-6, sb))), HUMAN.turn) * bend * (1 - up(u));
    const x = this.at.x + u.x * this.la, y = this.at.y + u.y * this.la, z = this.at.z + u.z * this.la, inside = y < 0.12 ? Math.max(0, 1 - Math.hypot(x / 0.17, (z - 0.01) / 0.13)) : 0; if (base === undefined) return [s, inside];      // an elbow does not go into her side
    const far = (p / (30 * DEG)) ** 2; return s + (Math.max(0, inside - base) / 0.12) ** 2 + far + far * far / 4;
  }
}
const SPARE = Object.assign([0, 0, 0], { r: new V(), n: new V() }), up = u => cut((u.y - 0.5) / 0.4, 0, 1);

// how far her elbow swings aside at every moment of a clip: as little as takes the strain off, and calmly
const GRID = Array.from({ length: 13 }, (_, i) => (i - 6) * 15 * DEG), STEP = 3;
function* yielding(arm, M) {
  const at = []; for (let i = 0; i < M.length; i += STEP) at.push(i); if (at[at.length - 1] !== M.length - 1) at.push(M.length - 1); const own = [], out = new Float64Array(M.length); for (const i of at) { own.push(arm.strain(M[i], 0)); yield; } if (own.every(s => s[0] < 0.04)) return out;
  const E = []; for (const [k, i] of at.entries()) { E.push(GRID.map(p => arm.strain(M[i], p, own[k][1]))); yield; }
  const way = [], tie = (a, b) => ((a - b) * 0.7) ** 2; let A = E[0].slice();
  for (let k = 1; k < at.length; k++) { const from = [], B = GRID.map((_, j) => { let b = 1e9, w = 0; for (let i = 0; i < A.length; i++) { const c = A[i] + tie(i, j); if (c < b) { b = c; w = i; } } from.push(w); return b + E[k][j]; }); way.push(from); A = B; }
  let j = A.indexOf(Math.min(...A)); let p = [j]; for (let k = way.length - 1; k >= 0; k--) p.unshift(j = way[k][j]);
  p = p.map((g, k) => { if (g === 0 || g === GRID.length - 1) return GRID[g]; const [a, b, c] = [-1, 0, 1].map(x => E[k][g + x] + (k ? tie(p[k - 1], g + x) : 0) + (k < p.length - 1 ? tie(p[k + 1], g + x) : 0)), w = a + c - 2 * b; return GRID[g] + (w > 1e-9 ? cut((a - c) / (2 * w), -0.5, 0.5) : 0) * 15 * DEG; });
  for (let n = 0; n < 3; n++) p = p.map((x, k) => (p[Math.max(0, k - 1)] + 2 * x + p[Math.min(p.length - 1, k + 1)]) / 4);
  for (let k = 0; k < at.length - 1; k++) for (let i = at[k]; i <= at[k + 1]; i++) { const x = (i - at[k]) / (at[k + 1] - at[k]), g = t => p[cut(t, 0, p.length - 1)], [a, b, c, d] = [g(k - 1), g(k), g(k + 1), g(k + 2)]; out[i] = b + x / 2 * (c - a + x * (2 * a - 5 * b + 4 * c - d + x * (3 * (b - c) + d - a))); }
  return out;
}

/* Which way the crease of her elbow looks, at every moment. A bent arm leaves no choice: to where the forearm goes. A straight one could look anywhere: there it
   lies between where an upper arm likes to be and where her hand asks for it, and comes smoothly from the one bent moment to the next. It is counted from a
   mark carried along with the upper arm, so that no direction of the arm is special. */
function creases(arm, M) {
  const n = M.length, LAZY = 10, w = new Float64Array(n), to = new Float64Array(n), a = new Float64Array(n), b = new Float64Array(n), x = new Float64Array(n), mark = []; let r = null, before = null, last = 0, seen = null; const lay = Object.assign([0, 0, 0], { r: new V(), n: new V() });
  M.forEach((m, i) => {
    r = square((before ? r.clone().applyQuaternion(arc(before, m.u)) : arm.crease.clone().applyQuaternion(arc(arm.a, m.u))), m.u); before = m.u; mark.push(r); w[i] = Math.min(300, (m.sb / 0.28) ** 5); const high = up(m.u);
    const ease = 25 * DEG - arm.turn(m.u, r), hand = arm.lie(m, r.clone().applyQuaternion(arc(m.u, m.f)), lay)[0], near = high < 0.5 || !i ? last + wrap(ease - last) : last, k = 0.5 * (1 - high); let like = near * k + (near + wrap(hand - near)) * (1 - k);
    if (i) like = last + wrap(like - last); const from = w[i] > 1 && seen !== null ? seen : like, bent = from + wrap(angle(r, v1.copy(m.f).addScaledVector(m.u, -m.cb), m.u) * arm.sg - from); seen = w[i] > 1 ? bent : null; last = seen === null ? like : bent + wrap(like - bent); to[i] = w[i] * bent + last;
  });
  for (let i = 0; i < n; i++) { let d = w[i] + 1 + LAZY * ((i ? 1 : 0) + (i < n - 1 ? 1 : 0)), t = to[i]; if (i) { d -= LAZY * LAZY / b[i - 1]; t += LAZY * a[i - 1] / b[i - 1]; } b[i] = d; a[i] = t; }
  for (let i = n - 1; i >= 0; i--) x[i] = (a[i] + (i < n - 1 ? LAZY * x[i + 1] : 0)) / b[i];
  return mark.map((v, i) => v.applyAxisAngle(M[i].u, x[i] * arm.sg));
}

// What turned too far comes to rest at the end of its range, on the side it went over. What went all the way round (in over the one end, out over the other)
// takes the short way back through the middle instead, in the same time.
function inRange(p, r) {
  const n = p.length, [a, b] = r.map(x => x * DEG), out = p.map(x => soft(x, r)), beyond = i => p[i] < a || p[i] > b, REACH = 6;
  for (let i = 0; i < n; i++) if (beyond(i)) {
    let j = i; while (j + 1 < n && beyond(j + 1)) j++; const from = i ? p[i] > b : p[j] > b, to = j < n - 1 ? p[j] > b : from, end = x => (x ? b : a);
    if (from === to) for (let k = i; k <= j; k++) out[k] = soft(from ? (p[k] < a ? p[k] + PI2 : p[k]) : p[k] > b ? p[k] - PI2 : p[k], r);
    else { const s = Math.max(0, i - REACH), e = Math.min(n - 1, j + REACH), A = i ? out[s] : end(from), B = out[e]; for (let k = s; k <= e; k++) { const x = (k - s) / (e - s || 1); out[k] = A + (B - A) * x * x * (3 - 2 * x); } }
    i = j;
  }
  return out;
}

// An upper arm that would still have to turn too far (a forearm behind her shoulder: recordings do that) stops where a shoulder stops, and forearm and hand
// stay with it. Read only where it can be read, in a bent arm no higher than her shoulder; in between it is eased. An arm that swings round over her head
// passes such a place for a blink, as any arm does, and is left alone.
function shoulders(arm, M) {
  const n = M.length, can = M.map(m => m.sb > 0.26 && m.u.y < 0.17), p = M.map((m, i) => (can[i] ? arm.turn(m.u, v1.copy(m.f).addScaledVector(m.u, -m.cb).divideScalar(m.sb)) : NaN)); if (p.filter(x => over(x, HUMAN.turn) > 0).length < FPS / 2) return;
  const [a, b] = HUMAN.turn.map(x => x * DEG); let last = p.find(x => x === x); const all = p.map(x => cut(last = x === x ? x : last, x === x ? -9 : a, x === x ? 9 : b)), to = inRange(all, HUMAN.turn); let d = to.map((x, i) => (can[i] ? wrap(x - all[i]) : NaN));
  for (let i = 0; i < n; i++) if (!can[i]) { let j = i; while (j < n && !can[j]) j++; const A = i ? d[i - 1] : 0, B = j < n ? d[j] : 0; for (let k = i; k < j; k++) d[k] = A + wrap(B - A) * (k - i + 1) / (j - i + 1); i = j; }
  for (let t = 0; t < 6; t++) d = d.map((x, i) => (i && i < n - 1 ? x + (wrap(d[i - 1] - x) + wrap(d[i + 1] - x)) / 4 : x));
  M.forEach((m, i) => { if (Math.abs(d[i]) < 1e-4) return; q1.setFromAxisAngle(m.u, d[i] * arm.sg); m.f.applyQuaternion(q1); m.hd.applyQuaternion(q1); m.th.applyQuaternion(q1); m.T.premultiply(q1); });
}

export class Body {
  constructor(root, was = {}) {
    const b = named(root), has = n => n.every(x => b[x]); this.arms = SIDES.filter(s => has(['Spine2', ...ARM.map(n => s + n), s + 'HandIndex1', s + 'HandMiddle1', s + 'HandPinky1'])).map(s => new Arm(b, s, was[s]));
    this.lines = [[['Neck', 'Head'], 'neck'], [['Spine', 'Spine1', 'Spine2'], 'back']].filter(([l]) => has(l)).map(([l, limit]) => ({ limit: HUMAN[limit], names: l, rest: l.map(n => b[n].quaternion.clone()), w: l.map(n => turned(b[n])), root: turned(b[l[0]].parent) }));
  }
  // a line of bones (neck and head, or the back) that together turn, nod or lean too far: each gives back its share
  *line({ limit, names, rest, w, root }, track, n, at) {
    const T = names.map(b => track(b)); if (T.every(t => !t)) return; const read = T.map(t => t && t.createInterpolant()), out = names.map(() => new Float32Array(n * 4)), e = HUMAN.ease, B = w.map(q => q.clone().invert()), k = 1 / names.length; let any = false;
    const own = names.map(() => new Q()), R = (x, r) => (over(x, r) > 0 ? soft(x, [r[0], r[1]]) - x : 0), first = root.clone().invert();
    for (let i = 0; i < n; i++) {
      const all = root.clone(); own.forEach((q, j) => { if (read[j]) q.fromArray(read[j].evaluate(at(i))).normalize(); else q.copy(rest[j]); all.multiply(q); }); all.multiply(B[names.length - 1]);      // the last against the first, both from their rest
      const { x, y, z, w: c } = all, nod = Math.asin(cut(-2 * (y * z - x * c), -1, 1)), turn = Math.atan2(2 * (x * z + y * c), 1 - 2 * (x * x + y * y)), lean = Math.atan2(2 * (x * y + z * c), 1 - 2 * (x * x + z * z));
      const dt = R(turn, [-limit.turn - e, limit.turn + e]), dn = R(nod, [limit.nod[0] - e, limit.nod[1] + e]), dl = R(lean, [-limit.lean - e, limit.lean + e]);
      if (dt || dn || dl) { any = true; let W = root.clone(); own.forEach((q, j) => { const N = W.clone().multiply(q); W = q1.setFromAxisAngle(v1.set(0, 1, 0), dt * k).multiply(q2.setFromAxisAngle(v1.set(1, 0, 0), dn * k)).multiply(new Q().setFromAxisAngle(v1.set(0, 0, 1), dl * k)).multiply(N).clone(); own[j] = N; own[j].turned = W; }); let P = first; own.forEach((q, j) => { const t = q.turned.clone(); own[j] = P.clone().multiply(t); P = t.invert(); }); }
      own.forEach((q, j) => { if (i && q.dot(q1.fromArray(out[j], 4 * i - 4)) < 0) q.set(-q.x, -q.y, -q.z, -q.w); q.toArray(out[j], 4 * i); }); yield;
    }
    return any ? out : null;
  }
  keep(clip) { return whole(this.keepBy(clip)); }
  // the same a little at a time: every yield is a place where it can be laid down (ui/quiet.js)
  *keepBy(clip) {
    const n = Math.max(2, Math.round(clip.duration * FPS) + 1), at = i => i * clip.duration / (n - 1), track = b => clip.tracks.find(t => t.name === 'mixamorig' + b + '.quaternion' || t.name === b + '.quaternion' || t.name === 'mixamorig:' + b + '.quaternion'), times = Float32Array.from({ length: n }, (_, i) => at(i)), fresh = new Map();
    const put = (b, values) => { const t = track(b); fresh.set(b, new QuaternionKeyframeTrack(t ? t.name : 'mixamorig' + b + '.quaternion', times, values)); };
    for (const l of this.lines) { const out = yield* this.line(l, track, n, at); if (out) l.names.forEach((b, j) => put(b, out[j])); }
    for (const arm of this.arms) {
      const T = ARM.map(b => track(arm.s + b)); if (!T.slice(1).some(Boolean)) continue; const read = T.map(t => t && t.createInterpolant()), M = []; for (let i = 0; i < n; i++) { M.push(arm.see(read.map((r, j) => (r ? new Q().fromArray(r.evaluate(at(i))).normalize() : arm.rest[j])))); yield; }
      for (const m of M) arm.swing(m, 0); (yield* yielding(arm, M)).forEach((p, i) => arm.swing(M[i], p)); yield; shoulders(arm, M); yield; const look = creases(arm, M), out = [0, 1, 2].map(() => new Float32Array(n * 4)), lay = Object.assign([0, 0, 0], { r: new V(), n: new V() });
      const palm = inRange(M.map((m, i) => arm.lie(m, look[i].clone().applyQuaternion(arc(m.u, m.f)), lay)[0]), HUMAN.palm);
      yield; for (const [i, m] of M.entries()) {
        const to = arc(m.u, m.f), c = look[i], U = frame(m.u, c).multiply(arm.from), F = to.clone().multiply(U).multiply(arm.bent); arm.lie(m, c.clone().applyQuaternion(to), lay); const H = m.T.clone(), dp = wrap(palm[i] - lay[0]), bk = soft(lay[1], HUMAN.wrist), sd = soft(lay[2], HUMAN.side);
        if (Math.abs(dp) + Math.abs(bk - lay[1]) + Math.abs(sd - lay[2]) > 1e-4) {      // what is still too much, taken from her hand: laid along the forearm, turned, and bent again as far as it may
          const r = lay.r.applyAxisAngle(m.f, dp * arm.sg), b = v2.crossVectors(r, m.f).multiplyScalar(arm.sg), hd = new V().addScaledVector(m.f, Math.cos(sd) * Math.cos(bk)).addScaledVector(b, Math.cos(sd) * Math.sin(bk)).addScaledVector(r, -Math.sin(sd)).normalize(); H.premultiply(arc(m.hd, m.f)).premultiply(q1.setFromAxisAngle(m.f, dp * arm.sg)).premultiply(arc(m.f, hd));
        }
        const A = U.multiply(arm.w[1]), E = F.multiply(arm.w[2]); H.multiply(arm.w[3]); [m.S.invert().multiply(A), A.clone().invert().multiply(E), E.clone().invert().multiply(H)].forEach((q, j) => { if (i && q.dot(q1.fromArray(out[j], 4 * i - 4)) < 0) q.set(-q.x, -q.y, -q.z, -q.w); q.toArray(out[j], 4 * i); });
        yield;
      }
      out.forEach((v, j) => put(arm.s + ARM[j + 1], v));
    }
    clip.tracks = clip.tracks.filter(t => ![...fresh.values()].some(f => f.name === t.name)).concat([...fresh.values()]); return clip;
  }
}
