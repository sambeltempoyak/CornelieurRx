// She is given an award (screens/award.js calls it by ocha3d.js give()). The kit's clips hold what her body does; this file brings the
// thing to her: down from above into her open hands, between her palms for as long as she holds it, or over her head and round her neck.
// Which move belongs to which kind of thing, and the moments in it, come with the kit (game.award, made by awardmoves.py).
import * as T from '../../vendor/three/three.module.min.js';
import { thing, stuff } from './award-things.js';

export const GROUP = { card: 'paper', paper: 'paper', cert: 'paper', magazine: 'paper', scroll: 'paper', diploma: 'paper', medal: 'medal', cross: 'medal',
  cup: 'lift', medallion: 'lift', globe: 'lift', glass: 'lift', statuette: 'lift', gold: 'lift', mortar: 'lift', key: 'keep', plaque: 'keep', cap: 'keep', book: 'keep', case: 'keep', gavel: 'keep', sign: 'keep' };
const cut = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), soft = x => (x = cut(x)) * x * x * (x * (6 * x - 15) + 10);
const FALL = 1.05, FROM = 0.35;      // it comes from this high above her hands, and starts at this second
const OVER = 0.475;      // from the root of her head to the foot of a thing that floats over her hair
const bone = (r, name) => { let b = null; r.traverse(o => { if (o.isBone && o.name.endsWith(name)) b ||= o; }); return b; };

/* The ribbon lies on what she wears. Her clothes are read once, as they were made (arms out, looking ahead): for each place on her chest how far
   out the cloth stands. All of it then rides on her chest bone, so it moves as her chest does. */
function chest(body) {
  if (body.chest) return body.chest;
  const up = {}, at = new Map(body.rest.map(([o, p, q]) => [o, new T.Matrix4().compose(p, q, o.scale)])), rest = o => { const m = at.get(o) ? at.get(o).clone() : new T.Matrix4().compose(o.position, o.quaternion, o.scale); return o.parent && o !== body.r ? m.premultiply(up[o.parent.uuid] ||= rest(o.parent)) : m; };
  let bone = null, neck = null; body.r.traverse(o => { if (o.isBone && /Spine2$/.test(o.name)) bone = o; if (o.isBone && /Neck$/.test(o.name)) neck = o; });
  const back = rest(bone).invert(), n = new T.Vector3().setFromMatrixPosition(rest(neck)), pts = [], v = new T.Vector3(), m = new T.Matrix4();
  body.r.traverse(o => {
    if (!o.isSkinnedMesh) return; const g = o.geometry, P = g.attributes.position, J = g.attributes.skinIndex, W = g.attributes.skinWeight, on = o.skeleton.bones.map(b => /(Spine\d?|Neck|Shoulder|Head)$/.test(b.name)), put = o.skeleton.bones.map((b, i) => m.clone().multiplyMatrices(rest(b), o.skeleton.boneInverses[i]).multiply(o.bindMatrix));
    for (let i = 0; i < P.count; i++) { let k = 0, w = -1; for (let j = 0; j < 4; j++) if (W.getComponent(i, j) > w) { w = W.getComponent(i, j); k = J.getComponent(i, j); } if (!on[k]) continue; v.fromBufferAttribute(P, i).applyMatrix4(put[k]); if (v.z > n.z - 0.02 && v.y > n.y - 0.34 && v.y < n.y + 0.06 && Math.abs(v.x - n.x) < 0.14) pts.push([v.x - n.x, v.y - n.y, v.z - n.z]); }
  });
  const out = (x, y) => { let z = -1, near = [9, 0]; for (const p of pts) { const dx = p[0] - x, dy = p[1] - y; if (Math.abs(dx) < 0.020 && Math.abs(dy) < 0.020) z = Math.max(z, p[2]); const d = dx * dx + dy * dy; if (d < near[0]) near = [d, p[2]]; } return z > -1 ? z : near[1]; };
  return body.chest = { bone, back, n, out };
}
const DROP = 0.225, WIDE = 0.0105;      // from the root of her neck to where the medal hangs; half the ribbon's width
function ribbon(c, cols) {
  // one half from the nape to the point of the V, drawn tight over the highest places of the cloth; the other is its mirror
  const half = s => { const l = [], N = 26; for (let i = 0; i <= N; i++) { const u = i / N, x = s * (0.066 * (1 - u) + 0.004), y = 0.018 - (DROP + 0.018) * Math.pow(u, 0.96); l.push([x, y, Math.max(c.out(x, y), u < 0.1 ? -0.01 : -1) + 0.0035]); }
    for (let i = 0; i <= N; i++) for (let a = 0; a < i; a++) for (let b = i + 1; b <= N; b++) { const z = l[a][2] + (l[b][2] - l[a][2]) * (i - a) / (b - a); if (z > l[i][2]) l[i][2] = z; }
    return [[0, 0.040, -0.062], [s * 0.040, 0.044, -0.050], [s * 0.066, 0.036, -0.022], ...l]; };
  const g = new T.Group(), strip = (s, w, off, col) => { const l = half(s), P = [], N = [], I = [], dir = new T.Vector3(), n = new T.Vector3(), side = new T.Vector3(); l.forEach((p, i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)]; dir.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); n.set(s * 0.25, 0.35, 1).addScaledVector(dir, -dir.dot(n)).normalize(); side.crossVectors(dir, n).normalize(); for (const k of [-1, 1]) { P.push(p[0] + side.x * w * k + n.x * off, p[1] + side.y * w * k + n.y * off, p[2] + side.z * w * k + n.z * off); N.push(n.x, n.y, n.z); } if (i) { const q = i * 2; I.push(q - 2, q - 1, q, q, q - 1, q + 1); } });
    const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); o.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); o.setIndex(I); const mesh = new T.Mesh(o, stuff(col, { side: T.DoubleSide })); mesh.frustumCulled = false; g.add(mesh); };
  for (const s of [1, -1]) { strip(s, WIDE, 0, cols[0]); strip(s, WIDE * 0.30, 0.0008, cols[1]); }
  g.userData.tip = half(1).at(-1); return g;
}

// k: { scene, body(), palm(side, out), act(), tall() } of ocha3d.js
export function award(k) {
  let g = null; const L = new T.Vector3(), R = new T.Vector3(), C = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), P = new T.Vector3(), S = new T.Vector3(), last = { v: 0 };
  function end() { if (!g) return; g.t.free(); if (g.rib) { g.rib.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); g.rib.removeFromParent(); } g = null; }
  return {
    // honour: { kind, tint, word, … } of content/honours.js; row: the kit's own times for this move. Its clip must have been started
    begin(honour, name, row) {
      end(); const t = thing(honour, name); t.mesh.visible = false; k.scene.add(t.mesh); g = { t, row, m: row.marks, grow: honour.grow, sw: 0, drop: new T.Box3().setFromObject(t.mesh).max.y, low: -new T.Box3().setFromObject(t.mesh).min.y };
      if (t.neck) { g.c = chest(k.body()); g.b = k.body(); g.rib = ribbon(g.c, t.ribbon); g.rib.visible = false; k.scene.add(g.rib); g.rib.matrixAutoUpdate = false; }
    },
    end, get on() { return g; },
    // after her bones have moved, before the picture. `time`: seconds into the clip; 99 once she stands with it
    tick(time, dt) {
      if (!g) return; if (g.gone !== undefined) return leave(dt); const { t, m } = g, s = k.tall(), fall = soft((time - FROM) / (m.give - FROM)), left = 1 - fall; t.mesh.visible = time > FROM; const show = cut((time - FROM) / 0.25);
      if (t.neck) return neck(time, dt, fall, show);
      k.palm('Left', L); k.palm('Right', R); const gap = L.distanceTo(R), lean = Math.atan2(L.y - R.y, Math.max(0.03, L.x - R.x)), near = soft((time - m.give) / 0.3), heart = m.heart ? soft((time - m.heart + 0.6) / 0.6) * (1 - soft((time - m.leave) / 0.5)) : 0;
      P.addVectors(L, R).multiplyScalar(0.5); P.y += (t.up || 0) * s + left * FALL * (0.55 + 0.45 * left); P.z += (t.paper ? 0.004 : 0.012) * s;
      // her arms reach only to her brow, so a thing she lifts leaves her hands there: it floats over her hair, turns once in the light and comes back into them
      // (`grow`: how much larger it is up there, where she is drawn small)
      const fly = m.high ? soft((time - m.high + 0.10) / 0.85) * (1 - soft((time - m.down + 1.05) / 0.90)) : 0, big = 1 + (g.grow || 0) * fly; if (fly) { g.head ||= bone(k.body().r, 'Head'); g.head.getWorldPosition(S); P.lerp(S.set(S.x * 0.6 + P.x * 0.4, S.y + (OVER + 0.012 * Math.sin(time * 2.6)) * s + g.low * big * s, P.z - 0.05 * s), fly); P.z += 0.05 * s * Math.sin(Math.PI * fly); }
      if (t.paper) {
        // it floats down with its written side to you, turns to her for the reading, and she turns it round at the end
        const read = soft((time - m.give + 0.75) / 0.85), show_ = soft((time - m.leave - 0.10) / 0.70), turn = Math.PI * (read - show_) , tilt = near * (1 - heart) * (1 - show_);
        e.set(-0.62 * tilt - 0.06 * heart + 0.16 * show_ * near * -1 + left * 0.16 * Math.sin(time * 5), -turn + left * 0.35 * Math.sin(time * 3.1), cut(lean, -0.5, 0.5) * 0.8 * near + left * 0.12 * Math.sin(time * 4.2)); P.x += left * 0.07 * Math.sin(time * 3.4); P.z += 0.018 * s * heart; P.y += (0.072 * show_ - 0.010 * heart) * s;
      } else e.set((t.tip || 0) * (1 - 0.5 * heart) - 0.05 * heart, left * 2.6 * Math.PI * left + 2 * Math.PI * (m.high ? soft((time - m.high) / (m.down - m.high - 0.35)) : 0), cut(lean, -0.5, 0.5) * 0.8 * near);      // a thing turns slowly as it comes, so the light runs over it
      t.mesh.position.copy(P); t.mesh.quaternion.setFromEuler(e); const w = near ? 1 + (cut(gap / (t.w * s), 0.94, 1.06) - 1) * near : 1; t.mesh.scale.setScalar(s * w * big * (0.6 + 0.4 * show));
    },
    away() { if (g) g.gone = 0; },
  };
  // it goes up to her shelf, smaller and smaller
  function leave(dt) { const was = g.gone; g.gone += dt / 0.5; if (g.gone >= 1) return end(); const f = (1 - soft(g.gone)) / (1 - soft(was)); g.t.mesh.scale.multiplyScalar(f); g.t.mesh.position.y += dt * 0.9 * soft(g.gone * 1.5); }
  function neck(time, dt, fall, show) {
    const { t, c, rib } = g; c.bone.updateWorldMatrix(true, false); const left = 1 - fall, wide = 1 + 1.15 * soft(left * 2.4);      // wide enough for her head and hair on its way down
    C.multiplyMatrices(c.bone.matrixWorld, c.back); rib.matrix.copy(C).multiply(new T.Matrix4().makeTranslation(c.n.x, c.n.y + left * 0.95, c.n.z + left * 0.03)).multiply(new T.Matrix4().makeScale(wide * show, show, wide * show)); rib.matrixWorldNeedsUpdate = true; rib.visible = time > FROM;
    // the medal hangs straight down from the point of the ribbon while she leans forward, and lies on her when she stands
    const tip = rib.userData.tip; P.set(0, tip[1], tip[2]).applyMatrix4(rib.matrix); C.decompose(L, q, S); e.setFromQuaternion(q, 'YXZ'); const acc = (P.x - (last.x ?? P.x)) / Math.max(dt, 0.008); last.x = P.x;
    last.v += ((-acc * 0.5 - g.sw * 26) - last.v * 5) * dt; g.sw = cut(g.sw + last.v * dt, -0.3, 0.3);
    const f = e.x; e.set(f > 0 ? 0.02 : f, e.y, g.sw); t.mesh.quaternion.setFromEuler(e); const s = k.tall() * show; P.y += 0.004; t.mesh.position.set(0, -g.drop * s, 0.004).applyQuaternion(t.mesh.quaternion).add(P); t.mesh.scale.setScalar(s);
  }
}
