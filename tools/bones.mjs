// Measures her joints in every movement and every outfit, as a doctor would read them, and says where one goes further than a body's does (docs/bones.md).
// It reads the bones only after the game has done all it does to a clip, with rulers of its own, so it also finds what ocha-bones.js itself gets wrong.
//   node tools/bones.mjs FOLDER [C001,C013] [all]
// FOLDER holds her files (kit.json, the outfits, the clips). They are private and never in this repository. `all` lists every movement that is outside.
// Ends with an error when a joint is out of its range: nothing about her body goes live then.
import fs from 'node:fs';
import path from 'node:path';
import * as T from '../vendor/three/three.module.min.js';
import { openMoves, openFit, turnArm } from '../src/ui/moves-pack.js';
import { standOf, fitLegs } from '../src/ui/ocha-knee.js';
import { Body, placeElbows, ELBOWS, HUMAN } from '../src/ui/ocha-bones.js';
import { SHOES, placeFeet, soled } from '../src/ui/ocha-shoes.js';

const [folder, only, every] = process.argv.slice(2); if (!folder) { console.log('node tools/bones.mjs FOLDER [C001,C013] [all]'); process.exit(2); }
const file = f => { const b = fs.readFileSync(path.join(folder, f)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); }, sheet = JSON.parse(fs.readFileSync(path.join(folder, 'kit.json'))), game = sheet.game;
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Q = () => new T.Quaternion(), D = 180 / Math.PI, cut = x => Math.max(-1, Math.min(1, x)), FRONT = V(0, 0, 1), DOWN = V(0, -1, 0), FPS = 15, SIDES = [['Left', 1], ['Right', -1]];
const square = (v, n) => v.clone().addScaledVector(n, -v.dot(n)).normalize(), signed = (a, b, n) => Math.atan2(V().crossVectors(a, b).dot(n), a.dot(b)) * D, about = (q, n) => { const a = 2 * Math.atan2(q.x * n.x + q.y * n.y + q.z * n.z, q.w) * D; return a - 360 * Math.round(a / 360); };
const place = o => V().setFromMatrixPosition(o.matrixWorld), turned = o => { const q = Q(); o.matrixWorld.decompose(V(), q, V()); return q; };

/* What is allowed, in degrees: [from, to]. Arms, neck and back as in ocha-bones.js; the rest from the sources in docs/bones.md. SLACK is what a limit reached softly
   and a measure between two pictures may be off. NOTED is told but not judged: an arm that swings round over her head passes such a turn for a blink, as any arm
   does. Ankle and toes are counted from the shoe she wears (ocha-shoes.js). */
const SLACK = 4, NOTED = { 'upper arm turns (- out, + in)': 20 }, span = (r, e = 0) => [r[0] - e, r[1] + e], N = HUMAN.neck, B = HUMAN.back, e = HUMAN.ease;
const RANGE = {
  'elbow bends': HUMAN.elbow, 'elbow sideways': [-6, 6], 'upper arm turns (- out, + in)': HUMAN.turn, 'forearm turns (- palm up, + down)': HUMAN.palm, 'wrist (- bent, + back)': HUMAN.wrist, 'wrist sideways (- thumb, + little finger)': HUMAN.side,
  'neck turns': span([-N.turn, N.turn], e), 'neck nods': span(N.nod, e), 'neck leans': span([-N.lean, N.lean], e), 'back turns': span([-B.turn, B.turn], e), 'back bends': span(B.nod, e), 'back leans': span([-B.lean, B.lean], e),
  'knee bends': [-3, 150], 'knee sideways': [-6, 6], 'ankle (- up, + pointed)': [-HUMAN.foot.up, HUMAN.foot.point], 'ankle sideways (- in, + out)': HUMAN.foot.side, 'foot turns (- in, + out)': HUMAN.foot.turn, 'shin turns (- in, + out)': HUMAN.foot.shin, 'toes (- down, + up)': [-20, HUMAN.foot.toes], 'finger root bends': [-45, 95], 'finger middle bends': [-10, 110], 'finger tip bends': [-15, 85], 'finger twists': [-15, 15],
};

function skeleton(f) {      // the bones of a .glb, without its skin
  const b = fs.readFileSync(path.join(folder, f)), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12))), skin = new Set((j.skins || []).flatMap(s => s.joints));
  const make = i => { const d = j.nodes[i], o = skin.has(i) ? new T.Bone() : new T.Group(); o.name = (d.name || '').replace(/[\[\].:/]/g, ''); if (d.translation) o.position.fromArray(d.translation); if (d.rotation) o.quaternion.fromArray(d.rotation); if (d.scale) o.scale.fromArray(d.scale); for (const c of d.children || []) o.add(make(c)); return o; };
  const r = new T.Group(); for (const i of j.scenes[j.scene || 0].nodes) r.add(make(i)); r.updateMatrixWorld(true); return r;
}
const packs = [game.clips, ...[].concat(game.more || [], game.later || []).map(x => x.clips)].filter(Boolean), clips = []; for (const f of packs) clips.push(...await openMoves(file(f)));
const fits = game.fit ? await openFit(file(game.fit)) : null, walk = game.legs, madeOn = walk && standOf(walk.rest, walk.soles[walk.of]);

function dressed(f) {      // one outfit's bones, and how the game fits a clip to them (clipFor in ocha3d.js)
  const r = skeleton(f.glb), was = placeElbows(r, ELBOWS[f.id]), feet = placeFeet(r, SHOES[f.id]), human = new Body(r, was), b = {}, rest = []; r.traverse(o => { if (o.isBone) { b[o.name.replace(/^mixamorig:?/, '')] = o; rest.push([o, o.position.clone(), o.quaternion.clone()]); } });
  const at = n => [b[n].position.toArray(), b[n].quaternion.toArray()], stand = walk && walk.soles[f.id] ? standOf([at('Hips'), ...['Left', 'Right'].flatMap(s => ['UpLeg', 'Leg', 'Foot', 'ToeBase'].map(x => at(s + x)))], soled(walk.soles[f.id], feet), feet) : null;
  const fit = a => { const c = a.clone(), own = ((fits && fits.outfits[f.id]) || {})[a.name.split(' ')[0]]; if (stand) fitLegs(c, madeOn, stand); c.tracks = c.tracks.map(t => { const k = /(Left|Right)Arm\.quaternion$/.exec(t.name); return own && k && own[k[1][0]] ? turnArm(t, own[k[1][0]], fits.fps) : t; }); return human.keep(c); };
  const back = () => { for (const [o, p, q] of rest) { o.position.copy(p); o.quaternion.copy(q); } }; return { r, b, stand, fit, back, slope: (SHOES[f.id] || { slope: 0 }).slope };
}

function rulers({ r, b, stand, back, slope }) {      // everything is read against how she stands at rest
  back(); r.updateMatrixWorld(true); const W = {}, P = {}; for (const n in b) { W[n] = turned(b[n]).invert(); P[n] = place(b[n]); } const from = (a, z) => P[z].clone().sub(P[a]).normalize(), rel = (z, a) => turned(b[a]).multiply(W[a]).invert().multiply(turned(b[z]).multiply(W[z]));
  const three = q => { const x = new T.Euler().setFromQuaternion(q, 'YXZ'); return [x.y * D, x.x * D, x.z * D]; };
  const S = SIDES.map(([s, sg]) => { const u = from(s + 'Arm', s + 'ForeArm'), h = from(s + 'Hand', s + 'HandMiddle1'), thumb = square(from(s + 'HandPinky1', s + 'HandIndex1'), h); return { s, sg, u, h, thumb, crease: square(FRONT, u).applyAxisAngle(u, 20 / D * sg), palm: V().crossVectors(thumb, h).multiplyScalar(sg) }; });
  const fingers = S.flatMap(({ s, sg, h, thumb }) => ['Index', 'Middle', 'Ring', 'Pinky'].flatMap(f => { let along = from(s + 'Hand', s + 'Hand' + f + '1'), under = s + 'Hand'; return [1, 2, 3].map(i => { const n = s + 'Hand' + f + i, d = i < 3 ? from(n, s + 'Hand' + f + (i + 1)) : along, x = { n, under, d, along, down: V().crossVectors(square(thumb, along), along).multiplyScalar(-sg), name: ['root', 'middle', 'tip'][i - 1] }; along = d; under = n; return x; }); }));
  // a foot, from its shoe: along the sole under her heel and square to it. Standing straight in a flat shoe her ankle is at 0, on a heel it is at the slope of the shoe
  const F = SIDES.map(([s, sg]) => { const way = P[s + 'ToeBase'].clone().sub(P[s + 'Foot']).setY(0).normalize(), across = V(0, 1, 0).cross(way), down = Q().setFromAxisAngle(across, slope / D); return { s, sg, across, along: way.clone().applyQuaternion(down), over: V(0, 1, 0).applyQuaternion(down), at: square(FRONT, from(s + 'Foot', s + 'Leg')) }; });
  return put => {
    const out = [], say = (k, x) => out.push([k, x]); r.updateMatrixWorld(true);
    three(rel('Head', 'Spine2')).forEach((x, i) => say(['neck turns', 'neck nods', 'neck leans'][i], x)); three(rel('Spine2', 'Hips')).forEach((x, i) => say(['back turns', 'back bends', 'back leans'][i], x));
    for (const { s, sg, u: u0, h, thumb, crease } of S) {
      const chest = turned(b.Spine2).multiply(W.Spine2).invert(), own = n => chest.clone().multiply(turned(b[n])).multiply(W[n]), way = (a, z) => place(b[z]).sub(place(b[a])).normalize().applyQuaternion(chest), u = way(s + 'Arm', s + 'ForeArm'), f = way(s + 'ForeArm', s + 'Hand'), bend = Math.acos(cut(u.dot(f))) * D;
      const looks = square(crease.clone().applyQuaternion(own(s + 'Arm')), u), n = V().crossVectors(u, looks), hinged = looks.clone().applyQuaternion(Q().setFromUnitVectors(u, f)), hand = h.clone().applyQuaternion(own(s + 'Hand')), t = thumb.clone().applyQuaternion(own(s + 'Hand')), flat = square(t.clone().applyQuaternion(Q().setFromUnitVectors(hand, f)), f), back = V().crossVectors(flat, f).multiplyScalar(sg);
      say('elbow bends', bend); if (bend > 25) say('elbow sideways', Math.asin(cut(f.dot(n))) * D); if (u.y < 0) say('upper arm turns (- out, + in)', signed(FRONT.clone().applyQuaternion(Q().setFromUnitVectors(DOWN, u)), looks, u) * sg);
      say('forearm turns (- palm up, + down)', signed(hinged, flat, f) * sg); say('wrist (- bent, + back)', Math.atan2(hand.dot(back), hand.dot(f)) * D); say('wrist sideways (- thumb, + little finger)', -Math.asin(cut(hand.dot(flat))) * D);
    }
    for (const { n, under, d, along, down, name } of fingers) { const q = rel(n, under), x = d.clone().applyQuaternion(q); say(`finger ${name} bends`, Math.atan2(x.dot(down), x.dot(along)) * D); say('finger twists', about(q, d)); }
    if (stand) stand.legs.forEach((l, i) => {
      const L = ['UpLeg', 'Leg', 'Foot'].map(x => b[(i ? 'Right' : 'Left') + x].quaternion), hips = b.Hips.quaternion, p = l.read(b.Hips.position, hips, L), up = hips.clone().multiply(L[0]), thigh = up.clone().multiply(l.back[0]), shin = up.clone().multiply(L[1]).multiply(l.back[1]), side = i ? 'Right' : 'Left', { along, over, across, sg } = F[i], foot = turned(b[side + 'Foot']).multiply(W[side + 'Foot']), u = place(b[side + 'Leg']).sub(place(b[side + 'Foot'])).normalize().applyQuaternion(foot.invert());
      say('knee bends', (l.bend(Math.min(p.p.distanceTo(p.a), l.most)) - l.b0) * D); say('knee sideways', (Math.asin(l.a2.clone().applyQuaternion(thigh.invert().multiply(shin)).dot(l.hinge)) - Math.asin(l.z)) * D);
      say('ankle (- up, + pointed)', -Math.atan2(u.dot(along), u.dot(over)) * D); say('ankle sideways (- in, + out)', Math.asin(cut(u.dot(across))) * sg * D); say('toes (- down, + up)', slope - about(rel(side + 'ToeBase', side + 'Foot'), across));
      const cap = square(FRONT.clone().applyQuaternion(turned(b[side + 'Leg']).multiply(W[side + 'Leg'])).applyQuaternion(foot), u); say('foot turns (- in, + out)', signed(cap, square(along, u), u) * sg); say('shin turns (- in, + out)', p.tw * D);
    });
    return out;
  };
}

const seen = Object.fromEntries(Object.keys(RANGE).map(k => [k, { lo: 1e9, hi: -1e9, out: new Map() }])), worn = sheet.outfits.filter(o => !only || only === 'all' || only.split(',').includes(o.id)); let pairs = 0;
for (const f of worn) {
  const her = dressed(f), read = rulers(her);
  for (const a of clips) {
    pairs++; const c = her.fit(a), tracks = c.tracks.map(t => { const i = t.name.lastIndexOf('.'), o = her.b[t.name.slice(0, i).replace(/^mixamorig:?/, '')]; return o && [o, t.name.slice(i + 1), t.createInterpolant()]; }).filter(Boolean);
    for (let i = 0; i <= Math.round(c.duration * FPS); i++) {
      her.back(); for (const [o, p, t] of tracks) { o[p].fromArray(t.evaluate(Math.min(c.duration, i / FPS))); if (p === 'quaternion') o.quaternion.normalize(); }
      for (const [k, x] of read()) { const s = seen[k], [lo, hi] = RANGE[k], off = Math.max(lo - x, x - hi) - SLACK - (NOTED[k] || 0); if (x < s.lo) s.lo = x; if (x > s.hi) s.hi = x; if (off > 0) { const w = s.out.get(a.name) || { off: 0, worn: new Set() }; if (off > w.off) Object.assign(w, { off, x, at: i / FPS, in: f.id }); w.worn.add(f.id); s.out.set(a.name, w); } }
    }
  }
}
console.log(`${clips.length} movements, ${worn.length} outfits, ${pairs} together. Degrees; ${SLACK} of slack`); let bad = 0;
for (const [k, { lo, hi, out }] of Object.entries(seen)) {
  bad += out.size; console.log(k.padEnd(44), `may ${RANGE[k].join(' to ')}`.padEnd(18), `does ${lo.toFixed(0)} to ${hi.toFixed(0)}`.padEnd(20), out.size ? `outside in ${out.size} movements` : NOTED[k] && Math.max(RANGE[k][0] - lo, hi - RANGE[k][1]) > SLACK ? 'noted, see NOTED' : 'within');
  for (const [n, w] of [...out].sort((a, b) => b[1].off - a[1].off).slice(0, every ? 999 : 4)) console.log('    ', n.slice(0, 34).padEnd(36), `${w.x.toFixed(0)} at ${w.at.toFixed(2)} s in ${w.in}, in ${w.worn.size} outfits`);
}
process.exit(bad ? 1 : 0);
