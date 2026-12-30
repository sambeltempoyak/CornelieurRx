// The sea in the ocean gown (src/ui/ocha-sea.js): what it puts into three's own material must still find its place there.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import { softLight } from '../src/ui/ocha-light.js';
import { dyeable } from '../src/ui/ocha-dye.js';
import { sea } from '../src/ui/ocha-sea.js';

const gown = () => { const g = new T.BufferGeometry(); for (const [n, k] of [['position', 3], ['color', 4]]) g.setAttribute(n, new T.BufferAttribute(new Float32Array(3 * k), k)); const m = softLight(new T.MeshBasicMaterial({ map: new T.Texture(), vertexColors: true })); dyeable(m, true); const o = new T.Mesh(g, m); o.scale.setScalar(0.5); return o; };
const built = m => { const p = { uniforms: {}, vertexShader: T.ShaderLib.basic.vertexShader, fragmentShader: T.ShaderLib.basic.fragmentShader }; m.onBeforeCompile(p); return p; };

test('the waves lift the cloth before her bones move it, and lie on the colour the tailor gave', () => {
  const o = gown(), s = sea(o, { wave: 0.02, skirt: 0.4 }), p = built(o.material), v = p.vertexShader, f = p.fragmentShader; s.tick(12.5);
  assert.equal(p.uniforms.seaTime.value, 12.5); assert.equal(p.uniforms.seaOf.value.x, 0.02); assert.equal(p.uniforms.seaOf.value.w, 0.4); assert.equal(p.uniforms.seaUnit.value.w, 0.5);
  assert.ok(v.indexOf('vec3 seaMove') > 0 && v.indexOf('transformed += seaMove') > v.indexOf('vec3 seaMove') && v.indexOf('transformed += seaMove') < v.indexOf('#include <skinning_vertex>'));
  assert.ok(f.indexOf('ochaDye3( diffuseColor.rgb, seaUv )') > 0 && f.indexOf('ochaDye3( diffuseColor.rgb, seaUv )') < f.indexOf('ochaSea( diffuseColor.rgb, seaPaint')); assert.ok(!o.material.vertexColors, 'where the sea may move is not a colour');
});
test('the foam is white until the tailor dyes it', () => { const s = sea(gown()), c = s.uniforms.seaFoam.value; assert.ok(c.r > 0.9); s.foam('#801020'); assert.ok(c.r > c.g + 0.1); s.foam(null); assert.ok(c.g > 0.9); });
test('the water between the rollers has the colour of the dress', () => { const s = sea(gown()), w = s.uniforms.seaWater.value; assert.ok(w.b > w.r * 2); s.foam(null, '#5a0f22'); assert.ok(w.r > w.g * 1.5); s.foam(null, '#000000'); assert.ok([w.r, w.g, w.b].every(Number.isFinite)); s.foam(null, null); assert.ok(w.b > w.r * 2); });
test('drops fly off the foam, on the bones of the cloth', () => { const n = 12, g = new T.BufferGeometry(), a = (k, f, A = Float32Array) => new T.BufferAttribute(A.from({ length: n * k }, (_, i) => f(i / k | 0, i % k)), k);
  g.setAttribute('position', a(3, (i, e) => i + e)); g.setAttribute('normal', a(3, (i, e) => +(e === 1))); g.setAttribute('uv', a(2, () => 0.2)); g.setAttribute('color', a(4, i => +(i < 6))); g.setAttribute('skinIndex', a(4, () => 0, Uint16Array)); g.setAttribute('skinWeight', a(4, (i, e) => +!e));
  const o = new T.SkinnedMesh(g, gown().material), bone = new T.Bone(); o.add(bone); o.bind(new T.Skeleton([bone])); const d = sea(o).spray(); assert.equal(d.parent, o); assert.equal(d.skeleton, o.skeleton);
  const P = d.geometry.attributes.position; for (let i = 0; i < P.count; i++) assert.ok(P.getX(i) < 6, 'only from the foam'); assert.ok(d.geometry.index.count / 3 < 1000); assert.equal(sea(gown()).spray(), null); });
test('one pattern of foam for every ocean, without a seam', () => { const a = sea(gown()).uniforms.seaLace.value, b = sea(gown()).uniforms.seaLace.value; assert.equal(a, b); assert.equal(a.wrapS, T.RepeatWrapping);
  const { data, width: S } = a.image; let edge = 0, inner = 0; for (let j = 0; j < S; j++) { edge += Math.abs(data[j * S * 4] - data[(j * S + S - 1) * 4]); inner += Math.abs(data[(j * S + 100) * 4] - data[(j * S + 101) * 4]); } assert.ok(edge < inner * 2 + S); });
