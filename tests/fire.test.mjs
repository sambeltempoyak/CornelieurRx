// The fire of Persephone (src/ui/ocha-fire.js): what it puts into three's own material must still find its place there, and nothing may be added to the dress.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import { softLight } from '../src/ui/ocha-light.js';
import { dyeable } from '../src/ui/ocha-dye.js';
import { sheer } from '../src/ui/ocha-sheer.js';
import { ignite, burning } from '../src/ui/ocha-fire.js';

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

test('the cloth lifts before her bones move it, and the line burns on the colour the tailor gave', () => {
  for (const thin of [false, true]) { const { o } = scene(thin), b = ignite(outfit()); b.lay(o, thin); b.tick(4.5); const p = built(o.material), v = p.vertexShader, f = p.fragmentShader, put = f.lastIndexOf('fireBurn( fireAcross()');
  assert.equal(p.uniforms.fireTime.value, 4.5); assert.ok(v.indexOf('vec3 fireMove') > 0 && v.indexOf('transformed += fireMove') > v.indexOf('vec3 fireMove') && v.indexOf('transformed += fireMove') < v.indexOf('#include <skinning_vertex>'));
  assert.ok(put > f.indexOf('ochaDye3( diffuseColor.rgb, vMapUv )')); assert.ok(!/\/\/[^\n]*\}\s*$/m.test(f.slice(put, f.indexOf('#include <opaque_fragment>'))), 'no remark swallows the end of the block');
    assert.equal(f.startsWith('#define FIRE_SLEEVE'), thin); assert.equal(f.slice(put).includes('diffuseColor.a = max'), thin, 'only sheer cloth gets denser where it burns'); }
});
test('the skirt lifts, her body does not: read from the bones', () => { const { o } = scene(), b = burning(o, { parts: [skirt] }); assert.equal(b.getX(0), 0); assert.equal(b.getX(1), 0); assert.equal(b.getX(1 + S), 0.5); assert.equal(b.getX(1 + 2 * S), 1); });
test('the dress keeps its shape: nothing is cut away and nothing moves by more than a few centimetres', () => {
  const cuts = m => built(m).fragmentShader.split('discard;').length, { o } = scene(), was = cuts(scene().o.material), b = ignite(outfit()); b.lay(o); assert.equal(cuts(o.material), was); assert.ok(b.uniforms.fireOf.value.x < 0.07); assert.equal(b.net.parts.length, 1); });
test('only the embers are added, one mesh round her hips, and she is not thrown off by a jump', () => {
  const { r } = scene(), count = () => { let n = 0; r.traverse(() => n++); return n; }, was = count(), b = ignite(outfit()), d = b.embers(r), heart = b.uniforms.fireHeart.value; assert.equal(count(), was + 1); b.tick(1); d.onBeforeRender(); assert.ok(Math.abs(heart.y - 0.95) < 1e-6);
  const hips = r.getObjectByName('Hips'); hips.position.x = 0.2; r.updateMatrixWorld(true); b.tick(1.03); d.onBeforeRender(); assert.ok(heart.x > 0 && heart.x < 0.1, 'they follow late'); hips.position.x = 5; r.updateMatrixWorld(true); b.tick(1.06); d.onBeforeRender(); assert.equal(heart.x, 5); });
test('the lines run down: a place low on the dress is reached later', () => { const src = built((() => { const { o } = scene(), b = ignite(outfit()); b.lay(o); return o.material; })()).vertexShader; assert.ok(/return at\.y - [\d.]+ \+ \( fract\( fireTime/.test(src)); });
test('the aura hangs on the cloth: the same bones, drawn before the dress, with the line that is burning there', () => {
  for (const thin of [false, true]) { const { o } = scene(thin); o.geometry.setAttribute('normal', new T.BufferAttribute(new Float32Array(o.geometry.attributes.position.count * 3).fill(0.577), 3)); const b = ignite(outfit()); b.lay(o, thin); const [d] = b.plasma(); assert.equal(d.parent, o); assert.equal(d.skeleton, o.skeleton); assert.ok(d.renderOrder < 0);
    b.tick(7); assert.equal(d.material.uniforms.fireTime.value, 7); assert.equal(d.material.vertexShader.startsWith('#define FIRE_SLEEVE'), thin); assert.ok(d.geometry.index.count / 3 <= 400); }
});
