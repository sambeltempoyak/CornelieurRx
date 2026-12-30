// What she has on her feet (Ejak, 26 Dec: "identify all the outfits shoes whether she's wearing heels or flats so the bones rigging act accordingly").
// The bones of an outfit do not tell: her trainers in C006 have the same ankle as her sandals in C001. So every shoe was measured on its own shape, and
//   - its joints are put where that foot has them: the ankle above the heel, the ball where the shoe bends; a shoe that hung on its toes or its heel stands on both,
//   - ocha-knee.js counts her ankle and her toes from the slope of the shoe. In heels a foot is already pointed and its toes already bent, so less of both is
//     left for the step; in flats her heel has to come up sooner when she crouches.
//   placeFeet(root, shoe)       at rest, before anything reads her; -> what was moved, for the next two
//   soled(points, feet)         the points of her shoes that can touch the floor (kit sheet), from where the ankle is now
//   bendShoes(mesh, feet)       the front of a shoe goes with the toes from the ball that was moved
import { Vector3 as V, Quaternion as Q, Matrix4 } from '../../vendor/three/three.module.min.js';

// heel: how much higher her heel stands than the ball of her foot, mm. slope: of her sole for it, in degrees. Both from the underside of the shoe.
// tip: how far the shoe has to turn to stand on heel and ball, left and right, degrees, + heel down. ball: the joint of her toes moves this far along the shoe, ankle: hers this far up, mm.
const shoe = (kind, heel, slope, { tip = [0, 0], ball = 0, ankle = 0 } = {}) => ({ kind, heel, slope, tip, ball, ankle });
export const SHOES = {
  C001: shoe('high sandals', 76, 29, { ankle: 28 }), C002: shoe('trainers', 0, 0, { ankle: -20 }), C003: shoe('heeled boots', 65, 30, { ball: -62, ankle: 22 }),
  C004: shoe('high pumps', 81, 32), C005: shoe('high sandals', 92, 38, { ball: -14, ankle: 40 }), C006: shoe('trainers', 0, 0, { tip: [-2.5, -2.5], ball: 34 }),
  C007: shoe('trainers', 0, 0, { ball: -20, ankle: 26 }), C008: shoe('trainers', 0, 0, { ball: -22, ankle: 26 }), C009: shoe('heeled boots', 60, 28, { tip: [2.9, 2.9] }),
  C010: shoe('high sandals', 80, 33, { tip: [2.1, 2.1] }), C011: shoe('high-top trainers', 0, 0, { ball: -28 }), C012: shoe('high pumps', 65, 29, { ankle: 25 }),
  C013: shoe('high pumps', 75, 32, { tip: [-5.5, -4], ankle: 18 }), C014: shoe('platform trainers', 0, 0, { ball: -32 }), C015: shoe('high sandals', 72, 31, { ankle: 15 }),
  C016: shoe('heeled boots', 50, 20, { ankle: 17 }), C017: shoe('high sandals', 78, 33, { tip: [4, 4] }), C018: shoe('lace-up boots', 25, 10, { ball: -26 }),
  C019: shoe('low heels', 30, 11, { tip: [9, 12] }), C020: shoe('heeled sandals', 58, 24), C021: shoe('heeled pumps', 52, 20),
  C022: shoe('walking boots', 20, 8, { ball: -32 }), C023: shoe('high ankle boots', 76, 31, { ankle: 20 }), C024: shoe('high pumps', 68, 30, { ball: -34 }),
  C025: shoe('platform trainers', 0, 0, { ball: -28 }), C026: shoe('loafers', 15, 6, { tip: [-1.5, -1.5], ball: -28 }), C027: shoe('pointed flats', 9, 4, { ankle: -16 }),
  C028: shoe('heeled ankle boots', 50, 19, { ankle: 12 }), C029: shoe('heeled boots', 62, 28, { ankle: 22 }),
  C030: shoe('low block-heeled sandals', 20, 7), C031: shoe('high sandals', 89, 35), C032: shoe('high pumps', 86, 36, { ball: -45 }),
  C033: shoe('high sandals', 80, 36, { ball: -22 }), C034: shoe('high sandals', 89, 35), C035: shoe('high sandals', 89, 35),
};

const DEG = Math.PI / 180, UP = new V(0, 1, 0), mt = new Matrix4(), v1 = new V(), v2 = new V(), place = o => new V().setFromMatrixPosition(o.matrixWorld), turned = o => { const q = new Q(); o.matrixWorld.decompose(v1, q, v2); return q; };
const toes = x => { x = Math.max(0, Math.min(1, (x + 0.03) / 0.05)); return x * x * (3 - 2 * x); };      // how much a point goes with the toes, by how far it lies past the ball: from 3 cm behind it to 2 cm past it

export function placeFeet(root, s) {
  const b = {}, skins = new Set(); root.updateMatrixWorld(true); root.traverse(o => { if (o.isBone) b[o.name.replace(/^mixamorig:?/, '')] = o; if (o.isSkinnedMesh) skins.add(o.skeleton); });
  return ['Left', 'Right'].map((side, k) => {
    const [L, F, T] = ['Leg', 'Foot', 'ToeBase'].map(n => b[side + n]); if (!L || !F || !T || !s) return null;
    const a = place(F), t = place(T), way = t.clone().sub(a).setY(0).normalize(), up = new V(0, s.ankle / 1000, 0), on = way.clone().multiplyScalar(s.ball / 1000), qf = turned(F), qt = turned(T), tail = T.children.map(c => place(c).add(on));
    F.position.copy(L.worldToLocal(a.clone().add(up))); F.updateMatrixWorld(true); T.position.copy(F.worldToLocal(t.clone().add(on))); T.updateMatrixWorld(true); T.children.forEach((c, i) => c.position.copy(T.worldToLocal(tail[i])));
    for (const S of skins) for (const [o, by, q] of [[F, up, qf], [T, on, qt]]) { const i = S.bones.indexOf(o); if (i >= 0) { const v = by.clone().applyQuaternion(q.clone().invert()).negate(); S.boneInverses[i].premultiply(mt.makeTranslation(v.x, v.y, v.z)); } }      // her skin stays where it is
    const across = new V().crossVectors(UP, way), tip = new Q().setFromAxisAngle(across, -s.tip[k] * DEG);      // heel and ball both on the floor, her toes flat as they were
    F.quaternion.copy(turned(L).invert().multiply(tip).multiply(qf)); T.quaternion.copy(tip.clone().multiply(qf).invert().multiply(qt)); F.updateMatrixWorld(true);
    const at = t.sub(a).add(on).sub(up); return { up, on, way, tip, at, ball: at.dot(way), names: [F.name, T.name], stood: qf, slope: s.slope * DEG };
  });
}

// points: per side [x, y, z from the ankle of the file in mm, how much it goes with the toes in hundredths, ...]
export const soled = (points, feet) => points.map((p, k) => {
  const f = feet && feet[k]; if (!f) return p; const out = [];
  for (let i = 0; i < p.length; i += 4) {      // from the ankle as it is now; the foot turns with the tip, the front lies as flat as before, from the ball on
    const v = new V(p[i], p[i + 1], p[i + 2]).divideScalar(1000), w = f.on.lengthSq() ? toes(v.dot(f.way) - f.ball) : p[i + 3] / 100; v.sub(f.up);
    const front = v.clone().sub(f.at).add(f.at.clone().applyQuaternion(f.tip)); v.applyQuaternion(f.tip).lerp(front, w); out.push(v.x * 1000, v.y * 1000, v.z * 1000, w * 100);
  }
  return out;
});

export function bendShoes(mesh, feet) {
  const { bones, boneInverses } = mesh.skeleton, g = mesh.geometry.attributes, ix = g.skinIndex, sw = g.skinWeight, v = new V();
  for (const f of feet || []) {
    if (!f || !f.on.lengthSq()) continue; const [F, T] = f.names.map(n => bones.findIndex(b => b.name === n)); if (F < 0 || T < 0) continue; const own = mt.copy(boneInverses[F]).multiply(mesh.bindMatrix);
    for (let i = 0; i < ix.count; i++) {
      let all = 0, a = -1, b = -1, free = -1; for (let j = 0; j < 4; j++) { const n = ix.getComponent(i, j), w = sw.getComponent(i, j); if (!w) free = j; else if (n === F) { a = j; all += w; } else if (n === T) { b = j; all += w; } }
      if (!all) continue; v.fromBufferAttribute(g.position, i).applyMatrix4(own).applyQuaternion(f.stood); if (v.y > -0.02) continue;      // from the ankle, in metres
      const t = Math.round(255 * all * toes(v.dot(f.way) - f.ball)) / 255; if (a < 0 && t < all) { a = free; free = -1; } if (b < 0 && t > 0) { b = free; free = -1; }
      if ((a < 0 && t < all) || (b < 0 && t > 0)) continue;      // no room for a second bone: it stays with the one it has
      if (a >= 0) { ix.setComponent(i, a, F); sw.setComponent(i, a, all - t); } if (b >= 0) { ix.setComponent(i, b, T); sw.setComponent(i, b, t); }
    }
  }
}
