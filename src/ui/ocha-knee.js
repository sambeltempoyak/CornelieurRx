// Her legs as legs (Ejak, 23 Dec: "why does a lot of animation has her leg broken"). A knee is a hinge that belongs to the thigh: it
// bends backwards only and never goes quite straight, the thigh turns so that the kneecap looks where the knee goes, and the shin
// follows. Before this a knee was only a place, and the shin could bend sideways over a thigh that had not turned with it.
//   new Leg([thigh, shin, foot, toes], hipsTurn, side)      one leg of one outfit, from how it stands at rest: [{ p, q }] in local terms
//   standOf(rest, soles, feet)                               both legs of a skeleton, with the points of the shoes that can touch the floor; feet: what ocha-shoes.js knows of them
//   fitLegs(clip, from, to)                                  the steps of a clip, made on `from`, walked by another pair of legs and shoes, within what an ankle and toes can do
import { Vector3 as V, Quaternion as Q, Matrix4, QuaternionKeyframeTrack, VectorKeyframeTrack } from '../../vendor/three/three.module.min.js';
import { HUMAN, soft } from './ocha-bones.js';
import { whole } from './quiet.js';

const DEG = Math.PI / 180, STRAIGHT = 3 * DEG, FRONT = new V(0, 0, 1), SIDE = new V(1, 0, 0), m = new Matrix4(), [s1, s2, s3, s4, s5, s6] = Array.from({ length: 6 }, () => new V()), [r1, r2, r3, r4] = Array.from({ length: 4 }, () => new Q());
const KNEEL = [0.13, 0.2];      // a knee this low is on the floor, one this high is not: metres, the joint itself
const square = (v, n) => v.addScaledVector(n, -v.dot(n)).normalize();      // the part of v square to n
const frame = (out, a, b) => out.setFromRotationMatrix(m.makeBasis(a, b, s6.crossVectors(a, b)));

export class Leg {
  constructor([up, shin, foot, toes], hips, side) {
    this.side = side; this.up = up.p; this.shin = shin.p; this.foot = foot.p; this.toes = toes ? toes.p : new V();
    this.w0 = [hips.clone().multiply(up.q)]; this.w0.push(this.w0[0].clone().multiply(shin.q)); this.w0.push(this.w0[1].clone().multiply(foot.q)); this.w0.push(this.w0[2].clone().multiply(toes ? toes.q : new Q()));
    this.back = this.w0.map(q => q.clone().invert());
    this.a1 = shin.p.clone().applyQuaternion(this.w0[0]); this.l1 = this.a1.length(); this.a1.normalize(); this.a2 = foot.p.clone().applyQuaternion(this.w0[1]); this.l2 = this.a2.length(); this.a2.normalize();
    this.cap = square(FRONT.clone(), this.a1); this.hinge = this.cap.clone().cross(this.a1);                       // where the kneecap looks, and the axis it bends round
    this.x = this.a2.dot(this.a1); this.y = this.a2.dot(this.cap); this.z = this.a2.dot(this.hinge); this.r = Math.hypot(this.x, this.y); this.b0 = Math.atan2(this.y, this.x);
    this.most = Math.sqrt(this.l1 ** 2 + this.l2 ** 2 + 2 * this.l1 * this.l2 * this.r * Math.cos(STRAIGHT));       // hip to ankle at the longest
    this.ball = toes ? toes.p.clone().applyQuaternion(this.w0[2]) : new V(0, 0, 0.13);
    this.wear(0);
  }
  // a shoe whose sole slopes this much from heel to ball (radians): along the foot in it, square to it, and the axis from side to side on which ankle and toes bend
  wear(slope) {
    const way = this.ball.clone().setY(0).normalize(); this.slope = slope; this.across = new V(0, 1, 0).cross(way); const down = new Q().setFromAxisAngle(this.across, slope);
    this.along = way.applyQuaternion(down); this.over = new V(0, 1, 0).applyQuaternion(down);
  }
  // how far the foot points down at the ankle, seen from the shin: F the foot's turn from its rest, knee and ankle where they are. Standing straight: 0 in a flat shoe, the slope of the shoe on a heel
  points(F, knee, ankle) { const u = s1.copy(knee).sub(ankle).applyQuaternion(r1.copy(F).invert()); return -Math.atan2(u.dot(this.along), u.dot(this.over)); }
  bend(d) { return this.b0 + Math.acos(Math.max(-1, Math.min(1, (d * d - this.l1 ** 2 - this.l2 ** 2) / (2 * this.l1 * this.l2 * this.r)))); }
  // Hips and leg bones as they are -> { a: hip joint, p: ankle, c: where the kneecap looks, out: how far that is outwards of where her hips look, tw: the shin's own turn outwards, q: the foot's turn }
  read(hipP, hipQ, [up, shin, foot], out = { a: new V(), p: new V(), c: new V(), q: new Q(), out: 0, tw: 0 }) {
    const W1 = r1.copy(hipQ).multiply(up), W2 = r2.copy(W1).multiply(shin); out.a.copy(this.up).applyQuaternion(hipQ).add(hipP); out.p.copy(this.foot).applyQuaternion(W2).add(s1.copy(this.shin).applyQuaternion(W1)).add(out.a); out.q.copy(W2).multiply(foot);
    const T = W1.multiply(this.back[0]), S = W2.multiply(this.back[1]), u = s1.copy(out.p).sub(out.a), d = u.length(); u.divideScalar(d); square(out.c.copy(this.cap).applyQuaternion(T), u); const f = square(s2.copy(FRONT).applyQuaternion(hipQ), u); out.out = Math.atan2(s3.crossVectors(out.c, f).dot(u), out.c.dot(f)) * this.side;
    const w = r3.setFromAxisAngle(this.hinge, this.bend(Math.min(d, this.most))).invert().multiply(T.invert()).multiply(S); out.tw = -2 * Math.atan2((w.x * this.a2.x + w.y * this.a2.y + w.z * this.a2.z) * Math.sign(w.w || 1), Math.abs(w.w)) * this.side; return out;
  }
  // The other way round: the three bones' own turns for an ankle at p with the foot turned q. The kneecap looks along c, or `out` outwards of where her hips look
  solve(a, hipQ, { p, c: way, out: turn = 0, q, tw = 0 }, out) {
    const u = s1.copy(p).sub(a), b = this.bend(Math.min(u.length(), this.most)), c = Math.cos(b), s = Math.sin(b); u.normalize();
    const look = way ? square(s2.copy(way), u) : square(s2.copy(FRONT).applyQuaternion(hipQ), u).applyAxisAngle(u, -turn * this.side);
    const line = s3.copy(this.a1).multiplyScalar(this.l1 + this.l2 * (this.x * c + this.y * s)).addScaledVector(this.cap, this.l2 * (this.y * c - this.x * s)).addScaledVector(this.hinge, this.l2 * this.z).normalize(), front = square(s4.copy(this.cap), line);
    const T = frame(r1, u, look).multiply(frame(r2, line, front).invert()), S = r2.copy(T).multiply(r3.setFromAxisAngle(this.hinge, b)).multiply(r4.setFromAxisAngle(this.a2, -tw * this.side));
    T.multiply(this.w0[0]); S.multiply(this.w0[1]); out[0].copy(hipQ).invert().multiply(T); out[1].copy(T).invert().multiply(S); out[2].copy(S).invert().multiply(q); return out;
  }
}

/* rest: [[place, turn] of the hips, then thigh, shin, foot, toes of the left leg and of the right]; soles: per side the few points of the shoe
   that can touch the floor, [x, y, z from the ankle in mm, how much it goes with the toes in hundredths, ...]; feet: from placeFeet, for the slope of the shoes */
export function standOf(rest, soles, feet) {
  const j = rest.map(([p, q]) => ({ p: new V(...p), q: new Q(...q).normalize() })), legs = [0, 1].map(i => new Leg(j.slice(1 + 4 * i, 5 + 4 * i), j[0].q, i ? -1 : 1));
  legs.forEach((l, i) => {
    const p = l.sole = Float32Array.from(soles[i], (x, k) => x / (k % 4 < 3 ? 1000 : 100)), span = c => { let a = 9, b = -9; for (let k = c; k < p.length; k += 4) { a = Math.min(a, p[k]); b = Math.max(b, p[k]); } return (a + b) / 2; }; l.mid = new V(span(0), 0, span(2)); if (feet && feet[i]) l.wear(feet[i].slope);      // mid: the middle of the shoe on the floor
  });
  return { hips: j[0].p, legs };
}
// the lowest point of a shoe, from its ankle: F how the foot is turned from its rest, toe how the toes are
function under({ sole: p, ball }, F, toe) {
  const row = q => [2 * (q.x * q.y + q.z * q.w), 1 - 2 * (q.x * q.x + q.z * q.z), 2 * (q.y * q.z - q.x * q.w)], a = row(F), b = row(toe), c = (a[0] - b[0]) * ball.x + (a[1] - b[1]) * ball.y + (a[2] - b[2]) * ball.z; let l = 9;
  for (let i = 0; i < p.length; i += 4) { const w = p[i + 3], at = r => r[0] * p[i] + r[1] * p[i + 1] + r[2] * p[i + 2]; l = Math.min(l, w < 0.01 ? at(a) : (1 - w) * at(a) + w * (at(b) + c)); }
  return l;
}

/* The same steps for another pair of legs. Every shoe stands where the shoe of the clip stands, middle on middle, its sole as high above the
   floor and turned the same way; the kneecaps look the same way; the bend comes from her own thigh and shin. Where a leg would not reach, her
   hips sink a little (in the air the foot comes up instead). A shoe that is up on its ball bends there, its toes flat on the floor.
   Ankle and toes go no further than HUMAN.foot, counted from the shoe: on a high heel the foot is pointed and the toes are bent before she
   moves, so her heel comes up less than in the clip; in flat shoes it comes up sooner when her knee goes far forward. The ball of her foot
   stays where it is, and knee and hips follow. Worked out once for a clip, thirty places a second; replaces its leg tracks. */
export const fitLegs = (clip, from, to) => whole(fitLegsBy(clip, from, to));      // By: a little at a time (ui/quiet.js)
export function* fitLegsBy(clip, from, to) {
  const n = Math.max(2, Math.round(clip.duration * 30) + 1), at = i => i * clip.duration / (n - 1), k = to.hips.y / from.hips.y, names = ['Left', 'Right'].map(s => ['UpLeg', 'Leg', 'Foot', 'ToeBase'].map(b => s + b + '.quaternion'));
  const find = e => clip.tracks.find(t => t.name.endsWith(e)), hp = find('Hips.position'), hq = find('Hips.quaternion'), ts = names.map(l => l.map(find)); if (!hp || !hq || ts.some(l => l.slice(0, 3).some(t => !t))) return clip;
  const read = [hp, hq, ...ts.flat()].map(t => t && t.createInterpolant()), hipP = new V(), L = [new Q(), new Q(), new Q()], toe = new Q(), F = new Q(), yaw = new Q(), v = new V(), off = new V(), shift = new Float32Array(n), up = new Float32Array(n), all = [];
  const stands = from.legs.map((l, i) => off.clone().set(to.legs[i].ball.x - to.legs[i].mid.x - k * (l.ball.x - l.mid.x), 0, to.legs[i].ball.z - to.legs[i].mid.z - k * (l.ball.z - l.mid.z)));      // ball to ball, so that both shoes have the same middle
  const stiff = ts.map(l => !l[3] || l[3].values.every((x, i, v) => Math.abs(x - v[i % 4]) < 1e-3));      // only the jog bends its shoes by itself
  const heelUp = q => Math.asin(Math.max(-1, Math.min(1, 2 * (q.x * q.w - q.y * q.z)))), bends = (q, n) => 2 * Math.atan2(-(q.x * n.x + q.y * n.y + q.z * n.z) * Math.sign(q.w || 1), Math.abs(q.w)), { up: UP, air, point, toes, turn, side, shin } = HUMAN.foot;
  // what the clip does: hips, and of every foot its turn, how high its sole is (low), and where its ball belongs
  for (let i = 0; i < n; i++) {
    const t = at(i), g = { h: new V().fromArray(read[0].evaluate(t)), q: new Q().fromArray(read[1].evaluate(t)).normalize(), feet: [], knee: 9, want: 0 }; hipP.copy(g.h).sub(from.hips).multiplyScalar(k).add(to.hips);
    from.legs.forEach((leg, s) => {
      const me = to.legs[s], j = 2 + 4 * s; L.forEach((q, b) => q.fromArray(read[j + b].evaluate(t)).normalize()); const f = leg.read(g.h, g.q, L); g.knee = Math.min(g.knee, off.copy(leg.shin).applyQuaternion(r1.copy(g.q).multiply(L[0])).add(f.a).y);
      f.F = f.q.clone().multiply(leg.back[2]); if (read[j + 3]) toe.copy(f.q).multiply(r4.fromArray(read[j + 3].evaluate(t)).normalize()).multiply(leg.back[3]); else toe.copy(f.F);
      f.low = Math.max(0, f.p.y + under(leg, f.F, toe)); f.near = Math.max(0, Math.min(1, (0.05 - f.low) / 0.04)); f.bent = stiff[s] ? null : bends(r1.copy(f.F).invert().multiply(toe), me.across); f.spare = Math.max(0, leg.most - f.p.distanceTo(f.a)) * k; f.tw = soft(f.tw, shin); f.gave = f.by = f.roll = 0;
      yaw.set(0, f.F.y, 0, f.F.w); if (yaw.lengthSq() < 1e-6) yaw.identity(); else yaw.normalize();
      // ball of the foot on ball of the foot, so that a heel that comes up turns over the same place
      f.ball = leg.ball.clone().applyQuaternion(f.F).add(f.p).sub(from.hips).multiplyScalar(k).add(to.hips).add(off.copy(stands[s]).applyQuaternion(yaw)); f.a.copy(me.up).applyQuaternion(g.q).add(hipP);
      g.feet.push(f);
    });
    all.push(g); yield;
  }
  // up on her toes no higher than toes can bend; a foot that comes down or goes up begins with it a little before
  all.forEach((g, i) => g.feet.forEach((f, s) => {
    let on = 0; for (let j = -5; j <= 5; j++) { const o = all[i + j]; if (o) on = Math.max(on, o.feet[s].near * (1 - Math.abs(j) / 6)); }
    const h = heelUp(f.F); f.give = -on * on * (3 - 2 * on) * Math.max(0, h - soft(h, [-90, toes - to.legs[s].slope / DEG]));
  }));
  // the foot with its heel `give` further up than in the clip (radians), over the ball of the foot on the floor, over the ankle in the air
  const put = (f, me) => {
    F.copy(f.F).multiply(r4.setFromAxisAngle(me.across, f.give)); const bend = f.bent === null ? Math.max(0, heelUp(F)) * f.near : f.bent + f.give * f.near; toe.copy(F).multiply(r4.setFromAxisAngle(me.across, -Math.min(bend, toes * DEG - me.slope)));
    f.p.copy(f.ball).sub(off.copy(me.ball).applyQuaternion(F).lerp(v.copy(me.ball).applyQuaternion(f.F), 1 - f.near)); const u = -under(me, F, toe); f.p.y = f.low * k + u; if (f.high === undefined) f.high = f.p.y; f.p.y = Math.max(u, f.high + (f.p.y - f.high) * f.near); f.q.copy(F).multiply(me.w0[2]);
  };
  for (const g of all) { g.feet.forEach((f, s) => { const x = f.give; f.give = 0; put(f, to.legs[s]); f.give = x; }); yield; }      // high: her ankle in the air stays as high as if nothing had been given
  const R = 4;
  for (let round = 0; ; round++) {
    for (const [i, g] of all.entries()) {      // how high her hips have to be for a leg to be as straight as it is in the clip, and how high they may be. The leg that stands straightest decides
      let sum = 0, share = 0, lift = 1, most = 1;
      g.feet.forEach((f, s) => {
        const me = to.legs[s]; put(f, me); const long = me.most - f.spare, d = off.copy(f.a).sub(f.p), flat = d.x * d.x + d.z * d.z, w = Math.exp(-(3 * f.low + f.spare) / 0.008) + 1e-9, high = l => Math.sqrt(Math.max(1e-4, l * l - flat)) - d.y;
        sum += w * high(long); share += w; lift = Math.min(lift, f.low); most = Math.min(most, high(me.most) + 2 * Math.max(0, f.low - 0.005));
      });
      shift[i] = Math.min(sum / share * Math.max(0, Math.min(1, (0.065 - lift) / 0.05)), most);
      if (g.knee < KNEEL[1]) { const x = Math.max(0, Math.min(1, (KNEEL[1] - g.knee) / (KNEEL[1] - KNEEL[0]))); shift[i] += (g.want - shift[i]) * x * x * (3 - 2 * x); }      // on her knees it is they that carry her, not the tips of her shoes
      yield;
    }
    for (let i = 0; i < n; i++) { let x = 0, w = 0; for (let j = -R; j <= R; j++) { const c = R + 1 - Math.abs(j); x += c * shift[Math.max(0, Math.min(n - 1, i + j))]; w += c; } up[i] = x / w; }      // she sinks and rises softly
    if (round === 8) break; let off_ = 0, low = [];
    for (const [i, g] of all.entries()) { low[i] = 9; g.feet.forEach((f, s) => {      // what her ankle would have to do for it, and what it can
      const me = to.legs[s], a = v.copy(f.a); a.y += up[i]; F.copy(f.q).multiply(me.back[2]); me.solve(a, g.q, f, L); const knee = off.copy(me.shin).applyQuaternion(L[0].premultiply(g.q)).add(a); low[i] = Math.min(low[i], knee.y);
      // each is counted from where it would be if nothing had been given yet, so that every round comes to the same place
      const x = me.points(F, knee, f.p), more = soft(x - f.gave, [-(air + (UP - air) * Math.max(0, Math.min(1, (0.3 - f.low) / 0.25))), point]) - x, step = more / (f.step ? Math.max(0.5, Math.min(3, (x - f.was) / f.step)) : 1);      // high in the air the ankle bends her foot up less than her weight does
      f.gave += step; f.give += step; f.step = step; f.was = x;      // hips and shin move with the foot: the next step is measured by what the last one did
      off_ = Math.max(off_, Math.abs(more)); if (Math.abs(more) > 0.2) return;      // a foot that points straight away from the shin has no turn to read
      // a foot that stays while she turns round it: what is too much for ankle and shin, the foot turns along on its ball, or comes up on its edge
      const u = knee.sub(f.p).normalize(), cap = square(s1.copy(FRONT).applyQuaternion(r1.copy(L[0]).multiply(L[1]).multiply(me.back[1])), u), way = square(s2.copy(me.along).applyQuaternion(F), u), y = Math.atan2(s3.crossVectors(cap, way).dot(u), cap.dot(way)) * me.side, by = soft(y - f.by, turn) - y;
      const out = s3.copy(me.across).applyQuaternion(F), z = Math.asin(Math.max(-1, Math.min(1, out.dot(u)))) * me.side, roll = soft(z - f.roll, side) - z; f.by += by; f.roll += roll;
      if (roll) f.F.premultiply(r1.setFromAxisAngle(s4.crossVectors(u, out).normalize(), -roll * me.side)); if (by) f.F.premultiply(r1.setFromAxisAngle(u, by * me.side));
      off_ = Math.max(off_, Math.abs(by), Math.abs(roll));
    }); if (g.knee < KNEEL[1]) { const x = up[i] + g.knee - low[i]; if (g.knee < KNEEL[0]) off_ = Math.max(off_, Math.abs(x - g.want)); g.want = x; } yield; }
    if (off_ < 0.3 * DEG) break;
  }
  const times = new Float32Array(n), place = new Float32Array(n * 3), turns = names.map(l => l.map(() => new Float32Array(n * 4))), last = turns.map(l => l.map(() => new Q()));
  for (const [i, g] of all.entries()) {
    times[i] = at(i); g.h.y += up[i] / k; g.h.toArray(place, 3 * i);
    g.feet.forEach((f, s) => { const me = to.legs[s]; put(f, me); f.a.y += up[i]; me.solve(f.a, g.q, f, L); [...L, r2.copy(f.q).invert().multiply(toe).multiply(me.w0[3])].forEach((q, b) => { const o = last[s][b]; if (i && q.dot(o) < 0) q.set(-q.x, -q.y, -q.z, -q.w); o.copy(q).toArray(turns[s][b], 4 * i); }); }); yield;
  }
  const mine = new Map([[hp, new VectorKeyframeTrack(hp.name, times, place)]]); ts.forEach((l, s) => l.forEach((t, b) => t && mine.set(t, new QuaternionKeyframeTrack(t.name, times, turns[s][b]))));
  clip.tracks = clip.tracks.map(t => mine.get(t) || t); return clip;
}
