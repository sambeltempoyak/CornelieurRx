// Her legs stay under the skirt. The net of ocha-net.js moves out of the way of a knee, but it is a coarse net and she is quick: now and then a heel, a shin or a
// knee comes through the cloth. Such a piece is simply not drawn, so that the cloth is seen there, whole.
// Which piece that is, the picture itself knows, point by point: the graphics chip keeps a note beside every point (the stencil).
//   1. the dress without its skirt, then the whole skirt, for its inside (both sides in one go: told to draw backs only, three.js calls a back a front, and the lining would lose its shade and its dye)
//   2. the outside of the skirt; where that is what one sees, the note says so (see `looks`)
//   3. the back of the leg that shows in the slit: where it lies behind the outside of the skirt, the leg goes through the cloth there, and the note says that too
//   4. her legs, only where no note forbids it
// The leg on the slit's side may stand in front of the skirt when all of it is outside (a step out of the slit). For the other leg, for the back of the skirt and for a skirt
// without a slit there is no way out: there the cloth always wins. It costs five to ten draws in place of one, no picture and no sum on the phone's processor.
// Without a stencil (the mirror in the wet road) every test passes, and she is drawn as before.
import * as T from '../../vendor/three/three.module.min.js';

const OTHER = 4, OWN = 2, PLAIN = { side: T.DoubleSide, depthFunc: T.LessEqualDepth, depthWrite: true, colorWrite: true, stencilWrite: false, stencilWriteMask: 255, stencilFunc: T.AlwaysStencilFunc, stencilRef: 0, stencilFuncMask: 255, stencilZPass: T.KeepStencilOp, polygonOffset: false, polygonOffsetUnits: 0 };
const outside = ref => ({ side: T.FrontSide, stencilWrite: true, stencilRef: ref, stencilZPass: T.ReplaceStencilOp }), free = bit => ({ side: T.FrontSide, stencilWrite: true, stencilFunc: T.EqualStencilFunc, stencilFuncMask: bit });
const THROUGH = { side: T.BackSide, depthFunc: T.GreaterDepth, depthWrite: false, colorWrite: false, stencilWrite: true, stencilFunc: T.EqualStencilFunc, stencilRef: OTHER | OWN, stencilFuncMask: OTHER, stencilWriteMask: OWN, stencilZPass: T.ReplaceStencilOp, polygonOffset: true, polygonOffsetUnits: 300 };

/* o: the outfit's one skinned mesh, ready (after everything that changes its material or its points); net: its entry in the kit's sheet. Its triangles are sorted into pieces;
   the mesh itself keeps drawing what is neither skirt nor leg, a few more meshes on the same bones, points and material draw the rest. */
export function tuckLegs(o, net) {
  const g = o.geometry, ix = g.index, P = g.attributes.position, J = g.attributes.skinIndex, W = g.attributes.skinWeight, n = P.count, names = o.skeleton.bones.map(b => b.name.replace(/^mixamorig:?/, '')), most = new Uint16Array(n); if (!ix) return [];
  for (let i = 0; i < n; i++) { let w = -1; for (let k = 0; k < 4; k++) { const x = W.getComponent(i, k); if (x > w) { w = x; most[i] = J.getComponent(i, k); } } }
  // which points hang together: joined through the triangles, and where two points are one place
  const up = new Int32Array(n), root = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, join = (a, b) => { a = root(a); b = root(b); if (a !== b) up[b] = a; }, spot = new Map();
  for (let i = 0; i < n; i++) { up[i] = i; const k = P.getX(i) + ',' + P.getY(i) + ',' + P.getZ(i), was = spot.get(k); if (was === undefined) spot.set(k, i); else join(was, i); }
  for (let t = 0; t < ix.count; t += 3) { join(ix.getX(t), ix.getX(t + 1)); join(ix.getX(t), ix.getX(t + 2)); }
  const kind = names.map(b => (/^net_/.test(b) ? 1 : /^(Left|Right)(Leg|Foot|ToeBase)$/.test(b) ? 2 : 0)), cloth = new Set(), low = new Set(); for (let i = 0; i < n; i++) { if (kind[most[i]] === 1) cloth.add(root(i)); else if (kind[most[i]] === 2) low.add(root(i)); }
  // The slit: on which side it opens. A skirt with one is taken in sectors of a few strands. A sector whose outside looks away from the eye makes no note: what one sees of it through the
  // slit is its inside, and the turned edge of a fold there says nothing about her legs. Beside the slit and in front a leg may step out; at the back it may not.
  const parts = net.parts || [net], sector = new Int8Array(names.length).fill(-1), round = [], EACH = 4; let at = 0, own = null;
  for (const p of parts) {
    if (p.side) { at += p.s * p.r; continue; }      // a stole or a sleeve hangs from her arms: it says nothing about her legs
    const slit = p.tie && p.tie < p.r, first = round.length, many = slit ? Math.ceil(p.s / EACH) : 1; if (slit) own = p.p[3 * p.tie * p.s] > 0 ? 'Left' : 'Right';
    for (let k = 0; k < many; k++) round.push({ rows: [], see: slit ? [] : null, ref: slit && (k === 0 || k >= many - 2) ? OTHER : OTHER | OWN });
    for (let i = 0; i < p.s * p.r; i++) { const b = names.indexOf('net_' + String(at + i).padStart(3, '0')), q = round[first + (slit ? Math.floor(i % p.s / EACH) : 0)]; sector[b] = round.indexOf(q); const j = Math.floor(i / p.s); if (q.see && j > 1 && j < p.r - 2) q.see.push([o.skeleton.bones[b], new T.Vector3(p.out[3 * i], p.out[3 * i + 1], p.out[3 * i + 2])]); }
    at += p.s * p.r;
  }
  const heap = { rest: [], own: [], other: [] };
  for (let t = 0; t < ix.count; t += 3) {
    const a = ix.getX(t), r = root(a), b = names[most[a]], l = [a, ix.getX(t + 1), ix.getX(t + 2)];
    (low.has(r) && !cloth.has(r) ? (own && b.startsWith(own) ? heap.own : heap.other) : l.every(i => sector[most[i]] >= 0) ? round[sector[most[a]]].rows : heap.rest).push(...l);
  }
  const skirt = round.flatMap(q => q.rows);
  if (!skirt.length || !(heap.own.length + heap.other.length)) return [];
  const Row = n > 65535 ? Uint32Array : Uint16Array, all = [], eye = new T.Vector3(), here = new T.Vector3(), way = new T.Vector3(), looks = (see, c) => { let sum = 0; eye.setFromMatrixPosition(c.matrixWorld); for (const [b, v] of see) sum += way.copy(v).transformDirection(b.matrixWorld).dot(here.setFromMatrixPosition(b.matrixWorld).sub(eye).normalize()); return sum < -0.12 * see.length; };
  const look = (m, how, see) => { const l = { ...PLAIN, ...how }, mute = { ...l, stencilRef: 0 }; m.onBeforeRender = (R, s, c, x, mat) => { Object.assign(mat, see && !looks(see, c) ? mute : l); }; m.onAfterRender = (R, s, c, x, mat) => { Object.assign(mat, PLAIN); }; };
  const piece = (name, rows, how, see) => {
    if (!rows.length) return; const x = new T.BufferGeometry(); for (const k in g.attributes) x.setAttribute(k, g.attributes[k]); x.setIndex(new T.BufferAttribute(new Row(rows), 1)); x.boundingSphere = g.boundingSphere;
    const m = new T.SkinnedMesh(x, o.material); m.name = o.name + '_' + name; m.position.copy(o.position); m.quaternion.copy(o.quaternion); m.scale.copy(o.scale); m.bind(o.skeleton, o.bindMatrix); m.bindMode = o.bindMode; m.frustumCulled = false; m.renderOrder = 0.1 + all.length / 100; look(m, how, see); all.push(m);
  };
  piece('inside', skirt, {}); for (const q of round) piece('outside', q.rows, outside(q.ref), q.see); piece('through', heap.own, THROUGH); piece('leg', heap.own, free(OWN)); piece('leg', heap.other, free(OTHER));
  g.setIndex(new T.BufferAttribute(new Row([...heap.rest, ...skirt, ...heap.own, ...heap.other]), 1)); g.setDrawRange(0, heap.rest.length); all.forEach(m => o.parent.add(m)); return all;
}
