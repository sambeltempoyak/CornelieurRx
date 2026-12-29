// What she wears besides her clothes: glasses, earrings, a necklace, a bracelet and a ring (jewel-things.js makes them, content/jewels.js sells them).
// Each hangs on her where it does on anybody, and none of it touches her bones or her moves:
//   glasses   on the bridge of her nose and over both ears        a part of her head
//   earrings  through the lobes; what dangles is pulled by gravity and by her head
//   necklace  a chain that was let fall on her in each outfit (tools/jewels/fit.cjs): every link follows the skin or cloth it lies on
//   bracelet  round her right wrist, over the cuff where a sleeve ends there; it turns with her skin (ocha-arm.js)
//   ring      on her right ring finger
// Where all that is, outfit by outfit, comes with her kit (game.jewels, a small file). Without it she wears glasses and earrings only: her head is always the same.
import * as T from '../../vendor/three/three.module.min.js';
import { eyewear, earring, necklace, bracelet, ring, slotOf, has, matter, Heap } from './jewel-things.js';
import { onWake } from './wake.js';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Q = () => new T.Quaternion(), M = () => new T.Matrix4(), PI = Math.PI, cut = (x, a, b) => Math.max(a, Math.min(b, x));
// her lobes, in the space of her head file: where the wire goes through, and which way that skin faces
const LOBE = { at: [.1790, 1.5475, -.0260], out: [.70, -.05, .71], hook: .0030 };
const short = n => n.replace(/^mixamorig:?/, '');

// headRig: what her head hangs on. picture(file): a picture of her kit, as a texture. again(body): the tailor's colour is laid on once more
export function jewels({ headRig, picture, again }) {
  let table = null, want = {}, perch = {}, body = null, hands = null; const on = {}, drops = [];      // on: slot -> { id, of, parts: [objects], free() }
  const off = slot => { const x = on[slot]; if (!x) return; delete on[slot]; for (const o of x.parts) { o.removeFromParent(); o.traverse(m => { if (m.isMesh) m.geometry.dispose(); }); } if (slot === 'ears') drops.length = 0; if (slot === 'wrist') hands = null; };
  const undress = b => { if (b && (b !== body || !on.neck)) clean(b); };
  const put = (slot, id, of, parts) => { on[slot] = { id, of, parts }; };
  const spot = slot => (table && body && table.outfits[body.f.id] || {})[slot] || null;

  const seat = (slot, id) => (slot === 'eyes' ? String(perch[id] || 0) : slot === 'ears' ? '' : body && body.f.id);      // a piece is made again when this changes
  function eyes(id) { const { frame, glass } = eyewear(id, perch[id]), g = new T.Group(); g.add(frame.mesh()); if (!glass.empty) { const m = glass.mesh('GLASS'); m.renderOrder = 3; g.add(m); } headRig.add(g); put('eyes', id, seat('eyes', id), [g]); }
  function ears(id) {
    const parts = []; for (const s of [1, -1]) {
      const { stud, drop } = earring(id), g = new T.Group(), z = V(...LOBE.out).normalize(), x = V().crossVectors(V(0, 1, 0), z).normalize(), y = V().crossVectors(z, x);
      const lobe = M().makeBasis(x, y, z).setPosition(...LOBE.at); if (s < 0) lobe.premultiply(M().makeScale(-1, 1, 1)); g.matrixAutoUpdate = false; g.matrix.copy(lobe); g.add(stud.mesh());
      if (!drop.empty) { const d = drop.mesh(); d.position.z = LOBE.hook; g.add(d); drops.push({ d, g, s, a: V(), v: V(), p: null, w: V() }); } headRig.add(g); parts.push(g);
    } put('ears', id, '', parts);
  }

  /* Many of her clothes come with a necklace painted on. When she wears one of her own, a small patch is laid over the painted one, in a copy of the picture that is
     thrown away again afterwards: without a necklace of her own everything is as it was made. */
  const laid = (base, patch) => { const c = document.createElement('canvas'), w = c.width = base.image.width, h = c.height = base.image.height, x = c.getContext('2d'), t = base.clone(); t.source = new T.Source(c);
    (t.paint = () => { x.clearRect(0, 0, w, h); x.drawImage(base.image, 0, 0); x.drawImage(patch.image, 0, 0, w, h); t.needsUpdate = true; })(); return t; };
  onWake(() => { const x = body && body.bare; if (x) { for (const [m] of x.maps) m.map.paint(); if (x.dye) x.dye.to.paint(); } });      // a phone may have emptied the copy in the background (docs/wake.md)
  const clean = b => { if (!b || !b.bare) return; for (const [m, was] of b.bare.maps) { m.map.dispose(); m.map = was; } if (b.bare.dye) b.bare.dye.to.dispose(); b.bare = null; again(b); };
  async function strip(b, r) { const [patch, dye] = await Promise.all([picture(r.bare), r.bareDye ? picture(r.bareDye).catch(() => null) : null]); return () => { b.bare = { patch: dye, maps: b.skins.map(s => { const m = s.material, was = m.map; m.map = laid(was, patch); was.dispose(); return [m, was]; }) }; patch.dispose(); again(b); }; }

  /* the necklace */
  const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  // a measured chain: points from her middle to her left all the way round, each with the way out of what it lies on and what it follows
  function strand(row, names, skeleton) {
    const b = new DataView(bytes(row.pts).buffer), n = row.n, ix = names.map(x => skeleton.bones.findIndex(o => short(o.name) === x)), pts = []; let o = 0; const i16 = k => { const v = b.getInt16(o, true) * k; o += 2; return v; }, u8 = () => b.getUint8(o++);
    for (let i = 0; i < n; i++) { const p = V(i16(1e-4), i16(1e-4), i16(1e-4)), out = V(i16(1 / 32000), i16(1 / 32000), i16(1 / 32000)).normalize(), j = [u8(), u8(), u8(), u8()].map(x => Math.max(0, ix[x] ?? 0)), w = [u8(), u8(), u8(), u8()], s = w[0] + w[1] + w[2] + w[3] || 1; pts.push({ p, out, j, w: w.map(x => x / s) }); }
    const s = [0]; for (let i = 0; i < n; i++) s.push(s[i] + pts[i].p.distanceTo(pts[(i + 1) % n].p)); return { pts, s, long: s[n], n };
  }
  const at = (c, x) => { x = ((x % c.long) + c.long) % c.long; let i = 0; while (i < c.n - 1 && c.s[i + 1] < x) i++; return [i, (i + 1) % c.n, (x - c.s[i]) / (c.s[i + 1] - c.s[i] || 1)]; };
  function follow(c, x) { const [a, b, u] = at(c, x), w = new Map(); for (const [q, k] of [[c.pts[a], 1 - u], [c.pts[b], u]]) q.j.forEach((j, i) => { if (q.w[i]) w.set(j, (w.get(j) || 0) + q.w[i] * k); }); const l = [...w].sort((p, q) => q[1] - p[1]).slice(0, 4), s = l.reduce((t, q) => t + q[1], 0) || 1; return l.map(([j, k]) => [j, k / s]); }
  function neck(id) {
    const r = spot('neck'); if (!r || r.under) return; const b = body; put('neck', id, b.f.id, []);
    if (r.bare && !b.bare) { const mine = on.neck; strip(b, r).catch(() => () => {}).then(lay => { if (on.neck !== mine || body !== b) return; lay(); string(id); }); } else string(id);
  }
  function string(id) {
    const r = spot('neck'), what = necklace(id); const row = r.chains[what.drop], mesh = body.skins[0]; if (!row || !mesh) return;
    const c = strand(row, table.bones, mesh.skeleton), h = new Heap(), dark = new Heap(), P = i => c.pts[(i + c.n) % c.n], half = c.long / 2;
    const curve = (x, k) => { const [a, , u] = at(c, x), [p0, p1, p2, p3] = [P(a - 1)[k], P(a)[k], P(a + 1)[k], P(a + 2)[k]], u2 = u * u, u3 = u2 * u, f = n => .5 * (2 * p1[n] + (p2[n] - p0[n]) * u + (2 * p0[n] - 5 * p1[n] + 4 * p2[n] - p3[n]) * u2 + (3 * p1[n] - p0[n] - 3 * p2[n] + p3[n]) * u3); return V(f('x'), f('y'), f('z')); };
    // x along the chain towards her left, z out of what it lies on. thick: half of what lies there, so that a pearl rests on her and not in her
    const place = (x, thick = 0) => { const p = curve(x, 'p'), z = curve(x, 'out').normalize(), t = curve(x + .002, 'p').sub(curve(x - .002, 'p')).normalize(); z.addScaledVector(t, -z.dot(t)).normalize(); return M().makeBasis(t, V().crossVectors(z, t), z).setPosition(p.addScaledVector(z, Math.max(-.0006, thick - table.off))); };
    what.along(h, place, half);
    // what hangs: straight down from its place, leaning out as far as what is under it asks
    const hang = (x, make) => { const p = place(x, .0012), q = V().setFromMatrixPosition(p), z = V().setFromMatrixColumn(p, 2), y = V(0, 1, 0), f = V(z.x * .8, 0, z.z).normalize(), side = V().crossVectors(y, f), part = new Heap(); make(part); let low = 0; for (let i = 1; i < part.P.length; i += 3) low = Math.min(low, part.P[i]);
      const k = cut(-low / .02, 0, 3), read = l => l[Math.floor(k)] + (l[Math.ceil(k)] - l[Math.floor(k)]) * (k % 1), a = read(row.lean), g = part.geometry(), m = M().makeBasis(side, y, f).multiply(M().makeRotationX(-a)).setPosition(q.add(V(0, 0, read(row.push)))); part.at.fill(x);
      const nm = new T.Matrix3().getNormalMatrix(m); for (let i = 0; i < part.P.length; i += 3) { const v = V(part.P[i], part.P[i + 1], part.P[i + 2]).applyMatrix4(m), n = V(part.N[i], part.N[i + 1], part.N[i + 2]).applyMatrix3(nm).normalize(); h.P.push(v.x, v.y, v.z); h.N.push(n.x, n.y, n.z); } const base = h.P.length / 3 - part.P.length / 3; h.C.push(...part.C); h.K.push(...part.K); h.A.push(...part.A); h.at.push(...part.at); h.I.push(...part.I.map(i => i + base)); g.dispose(); };
    if (what.hang) hang(0, what.hang); for (const [x, make] of what.more || []) hang(x, make);
    // the soft shadow of it on her: the light comes from her upper left
    { const n = 160, l = []; for (let i = 0; i <= n; i++) l.push(-half + 2 * half * i / n); const wide = !what.hang ? .0085 : .0042, rows = [-1, -.35, .35, 1]; l.forEach((x, i) => { const f = place(x, table.off + .0005); for (const y of rows) { const v = V(-.0014, y * wide - .0016, 0).applyMatrix4(f); dark.P.push(v.x, v.y, v.z); dark.N.push(0, 0, 1); dark.C.push(.20, .05, .08); dark.K.push(0); dark.A.push(Math.abs(y) === 1 ? 0 : .30); dark.at.push(x); } if (i) for (let j = 0; j < 3; j++) { const a = (i - 1) * 4 + j; dark.I.push(a, a + 4, a + 1, a + 1, a + 4, a + 5); } }); }
    const known = new Map(), wear = (heap, type) => { const g = heap.geometry(), J = new Uint16Array(heap.at.length * 4), W = new Float32Array(heap.at.length * 4); heap.at.forEach((x, i) => { let l = known.get(x); if (!l) known.set(x, l = follow(c, x)); l.forEach(([j, w], k) => { J[i * 4 + k] = j; W[i * 4 + k] = w; }); }); g.setAttribute('skinIndex', new T.BufferAttribute(J, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(W, 4)); const m = new T.SkinnedMesh(g, matter(type)); m.frustumCulled = false; body.r.add(m); m.bind(mesh.skeleton, body.own.clone()); return m; };
    const s = wear(dark, 'SHADE'); s.renderOrder = 1; on.neck.parts.push(s, wear(h, ''));
  }

  /* the wrist and the finger: a way round (how far out her skin or cuff is, in 32 directions), and which bone it goes with */
  const local = name => { const s = body.skins[0].skeleton, i = s.bones.findIndex(b => short(b.name) === name); return { bone: s.bones[i], m: s.boneInverses[i].clone().multiply(body.own) }; };
  function wrist(id) {
    const r = spot('wrist'); if (!r || r.under) return; const n = r.r.length / 2, mid = V(...r.mid), y = V(...r.way), z = V(...r.back), x = V().crossVectors(y, z), far = (a, k) => { const u = ((a / (2 * PI)) % 1 + 1) % 1 * n, i = Math.floor(u) % n, f = u - Math.floor(u); return r.r[k * n + i] * (1 - f) + r.r[k * n + (i + 1) % n] * f; };
    const p = (a, out, along) => { const k = cut(.5 + along / r.step, -.3, 1.3), R = far(a, 0) * (1 - k) + far(a, 1) * k + out; return V().copy(mid).addScaledVector(y, along).addScaledVector(z, Math.cos(a) * R).addScaledVector(x, Math.sin(a) * R); };
    const round = (a, out = 0, along = 0) => { const q = p(a, out, along), t = p(a + .05, out, along).sub(p(a - .05, out, along)).normalize(), w = V().copy(y).addScaledVector(t, -y.dot(t)).normalize(), o = V().crossVectors(t, w); return M().makeBasis(t, w, o).setPosition(q); };
    let size = 0; for (let i = 0; i < 64; i++) size += p(i / 64 * 2 * PI, .0025, 0).distanceTo(p((i + 1) / 64 * 2 * PI, .0025, 0));
    const b = bracelet(id, round, size), { bone, m } = local('RightForeArm'), g = new T.Group(); g.matrixAutoUpdate = false; g.add(b.body.mesh()); if (b.hands) { hands = {}; for (const n of ['hour', 'minute', 'second']) { const o = b.hands[n].mesh(), at_ = new T.Group(); at_.matrixAutoUpdate = false; at_.matrix.copy(b.hands.frame); at_.add(o); g.add(at_); hands[n] = o; } }
    bone.add(g); put('wrist', id, body.f.id, [g]); Object.assign(on.wrist, { m, e: V(...r.elbow), f: y.clone(), share: r.share });
  }
  function finger(id) { const r = spot('finger'); if (!r || r.under) return; const { bone, m } = local('RightHandRing1'), y = V(...r.way), z = V(...r.back), x = V().crossVectors(y, z), o = ring(id, r.R).mesh(); o.matrixAutoUpdate = false; o.matrix.copy(m).multiply(M().makeBasis(x, y, z).setPosition(...r.mid)); bone.add(o); put('finger', id, body.f.id, [o]); }
  const make = { eyes, ears, neck, wrist, finger };

  function dressUp() {
    for (const slot in make) { const id = want[slot] && has(want[slot]) && slotOf(want[slot]) === slot ? want[slot] : null, of = seat(slot, id), head = slot === 'eyes' || slot === 'ears'; if (on[slot] && on[slot].id === id && on[slot].of === of) continue; off(slot); if (id && (head || body)) make[slot](id); }
    undress(body); turn();
  }
  const spin = Q(), go = M(), gone = V();
  function turn() { const w = on.wrist; if (!w || !body) return; const a = body.arms.find(x => x.twist), by = a ? a.twist(1, w.share) : 0; spin.setFromAxisAngle(w.f, by); go.compose(gone.copy(w.e).applyQuaternion(spin).negate().add(w.e), spin, V(1, 1, 1)); w.parts[0].matrix.multiplyMatrices(w.m, go); w.parts[0].matrixWorldNeedsUpdate = true; }

  const q = Q(), dn = V(), p = V(), acc = V(); let clock = 0;
  return {
    table(t) { table = t; dressUp(); },
    // list: { eyes, ears, neck, wrist, finger } with ids of content/jewels.js, any of them missing. low: where she has put her glasses, by id (-1 to 1, 0 = where they rest)
    wear(list, low) { want = { ...list }; perch = { ...low }; dressUp(); },
    fit(b) { const was = body; body = b; if (was !== b) undress(was); dressUp(); },
    // the tailor's mask of these clothes, with the patch in it while the painted necklace is covered
    dyeMap(b, map) { const x = b.bare; if (!x || !x.patch || !map) return map; if (!x.dye || x.dye.from !== map) { if (x.dye) x.dye.to.dispose(); x.dye = { from: map, to: laid(map, x.patch) }; } return x.dye.to; },
    get worn() { return want; },
    // does this place of hers show in these clothes (id: an outfit, none = what she wears)? '' yes; else what covers it (content/jewels.js has the words); null: her kit has not measured it
    under(slot, id) { if (slot === 'eyes' || slot === 'ears') return ''; const o = table && (id ? table.outfits[id] : body && table.outfits[body.f.id]), r = o && o[slot]; return r ? r.under || '' : null; },
    // before each picture: the bracelet turns with her skin, the watch tells the time
    place() { turn(); if (hands && performance.now() - clock > 200) { clock = performance.now(); const d = new Date(), s = d.getSeconds(), m = d.getMinutes() + s / 60, h = d.getHours() % 12 + m / 60; hands.second.rotation.z = -s * PI / 30; hands.minute.rotation.z = -m * PI / 30; hands.hour.rotation.z = -h * PI / 6; } },
    // what dangles from her ears: a small weight on a wire
    swing(dt) {
      for (const x of drops) {
        x.g.updateWorldMatrix(true, false); x.g.matrixWorld.decompose(p, q, acc); dn.set(0, -1, 0).applyQuaternion(q.invert()); if (acc.x < 0) dn.x = -dn.x;
        const tx = cut(Math.atan2(-dn.z, -dn.y), -.5, .5), tz = cut(Math.atan2(dn.x, -dn.y), -.5, .5);
        if (dt && x.p) { const k = Math.max(dt, .008), v = V().subVectors(p, x.p).divideScalar(k), a = v.clone().sub(x.w).divideScalar(k).clampLength(0, 30).applyQuaternion(q); x.w.copy(v); const h = Math.min(dt, .04); x.v.x += (-(x.a.x - tx) * 190 - x.v.x * 5 + a.z * 7) * h; x.v.z += (-(x.a.z - tz) * 190 - x.v.z * 5 - a.x * 7 * x.s) * h; x.a.x = cut(x.a.x + x.v.x * h, -.7, .7); x.a.z = cut(x.a.z + x.v.z * h, -.7, .7); } else { x.a.set(tx, 0, tz); x.v.set(0, 0, 0); x.w.set(0, 0, 0); }
        (x.p ||= V()).copy(p); x.d.rotation.set(x.a.x, 0, x.a.z);
      }
    },
  };
}
