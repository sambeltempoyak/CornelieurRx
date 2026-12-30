// The fire of Persephone (src/ui/ocha-fire.js): what it puts into three's own material must still find its place there, and its train must hang on a net that works.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import { softLight } from '../src/ui/ocha-light.js';
import { dyeable } from '../src/ui/ocha-dye.js';
import { sheer } from '../src/ui/ocha-sheer.js';
import { liveNet } from '../src/ui/ocha-net.js';
import { ignite, trainNet, burning } from '../src/ui/ocha-fire.js';

const S = 5, R = 3, P = []; for (let j = 0; j < R; j++) for (let s = 0; s < S; s++) { const a = s / (S - 1) * Math.PI * 2; P.push(0.17 * Math.sin(a), 0.92 - 0.13 * j, -0.17 * Math.cos(a)); }
const skirt = { s: S, r: R, tie: R, p: P, out: P.map((x, i) => (i % 3 === 1 ? 0 : x / 0.17)), deep: Array(S * R).fill(0.004), top: { on: ['Hips'], w: Array(S).fill(1) }, cones: [['LeftUpLeg', 0.1, 0.85, 0, 0.1, 0.55, 0, 0.09, 0.07], ['LeftLeg', 0.1, 0.55, 0, 0.1, 0.36, 0, 0.07, 0.06], ['RightUpLeg', -0.1, 0.85, 0, -0.1, 0.55, 0, 0.09, 0.07]] };
const outfit = fire => ({ id: 'X', net: { parts: [skirt] }, fire: { wave: 0.05, ...fire } });
function scene(thin) {      // a skirt of points, each on its own joint
  const r = new T.Group(), arm = new T.Group(), hips = new T.Bone(), net = new T.Group(), bones = [hips]; hips.name = 'Hips'; hips.position.y = 0.95; r.add(arm); arm.add(hips, net);
  for (const [n, x, y, up] of [['LeftUpLeg', 0.1, -0.05, hips], ['RightUpLeg', -0.1, -0.05, hips]]) { const b = new T.Bone(), k = new T.Bone(); b.name = n; b.position.set(x, y, 0); up.add(b); k.name = n.replace('Up', ''); k.position.set(0, -0.4, 0); b.add(k); }
  for (let i = 0; i < S * R; i++) { const b = new T.Bone(); b.name = 'net_' + String(i).padStart(3, '0'); b.position.set(P[3 * i], P[3 * i + 1], P[3 * i + 2]); net.add(b); bones.push(b); }
  const n = S * R + 1, g = new T.BufferGeometry(), a = (k, f, A = Float32Array) => new T.BufferAttribute(A.from({ length: n * k }, (_, i) => f(i / k | 0, i % k)), k); g.setAttribute('position', a(3, (i, e) => (i ? P[3 * i - 3 + e] : e === 1 ? 1 : 0))); g.setAttribute('uv', a(2, () => 0)); if (thin) g.setAttribute('color', a(4, () => 1)); g.setAttribute('skinIndex', a(4, (i, e) => (e ? 0 : i), Uint16Array)); g.setAttribute('skinWeight', a(4, (i, e) => +!e));
  const m = softLight(new T.MeshBasicMaterial({ map: new T.Texture() })); dyeable(m, true); if (thin) sheer(m, {}); const o = new T.SkinnedMesh(g, m); arm.add(o); r.updateMatrixWorld(true); o.bind(new T.Skeleton(bones)); return { r, o };
}
const built = m => { const p = { uniforms: {}, vertexShader: T.ShaderLib.basic.vertexShader, fragmentShader: T.ShaderLib.basic.fragmentShader }; m.onBeforeCompile(p); return p; };

test('the heat lifts the cloth before her bones move it, and the fire lies on the colour the tailor gave', () => {
  for (const thin of [false, true]) { const { o } = scene(thin), b = ignite(outfit()); b.lay(o, thin); b.tick(4.5); const p = built(o.material), v = p.vertexShader, f = p.fragmentShader;
    assert.equal(p.uniforms.fireTime.value, 4.5); assert.ok(v.indexOf('vec3 fireMove') > 0 && v.indexOf('transformed += fireMove') > v.indexOf('vec3 fireMove') && v.indexOf('transformed += fireMove') < v.indexOf('#include <skinning_vertex>'));
    assert.ok(f.lastIndexOf('fireRamp( h )') > f.indexOf('ochaDye3( diffuseColor.rgb, vMapUv )')); assert.ok(f.indexOf('float h = fireHeat') > 0 || f.includes('h = fireHeat( firePlace() )')); }
});
test('the hem moves, her body does not: read from the bones', () => { const { o } = scene(), b = burning(o, { parts: [skirt] }); assert.equal(b.getX(0), 0); assert.equal(b.getX(1), 0); assert.equal(b.getX(1 + S), 0.5); assert.equal(b.getX(1 + 2 * S), 1); });
test('the train: a net of its own from her hips to the floor, open in front, that comes to rest and stays above the floor', () => {
  const { r, o } = scene(), b = ignite(outfit()); b.lay(o); b.rise(r); const t = b.net.parts.at(-1), names = []; assert.equal(b.net.parts.length, 2); assert.ok(outfit().net.parts.length === 1);
  r.traverse(x => { names.push(x.name); }); assert.ok(names.includes('flame') && names.filter(n => n === 'flames').length === 2); assert.equal(names.filter(n => /^net_/.test(n)).length, S * R + t.s * t.r);
  const low = t.p.filter((_, i) => i % 3 === 1); assert.ok(Math.min(...low) >= 0.01 && low[0] > 0.85); assert.ok(t.p[2] > 0.05 && t.p[3 * (t.s >> 1) + 2] < -0.1, 'open in front, closed behind');
  const cloth = liveNet(r, b.net, r); cloth.settle({}); for (let i = 0; i < 40; i++) cloth.step(1 / 30, {}); const j = cloth.parts[1].joints(); assert.ok(j.every(Number.isFinite)); for (let i = 1; i < j.length; i += 3) assert.ok(j[i] > 0);
});
test('no train when the kit says so, and the dress burns in the colour of its cloth', () => { const b = ignite(outfit({ train: 0 })); assert.equal(b.net.parts.length, 1); const c = b.uniforms.fireMid.value; assert.ok(c.r > c.g * 3 && c.r > c.b * 3); b.colour('#1d5fd0'); assert.ok(c.b > c.r * 2); b.colour('#0c0c0e'); assert.ok(c.b > c.g); b.colour('#ffffff', '#c9a44a'); assert.ok(c.r > 0.3 && b.uniforms.fireHot.value.r > b.uniforms.fireHot.value.b); b.colour(null, null); assert.ok(c.r > c.g * 3); });
