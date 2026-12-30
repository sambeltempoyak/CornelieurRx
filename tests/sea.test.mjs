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
  assert.ok(f.indexOf('ochaDye3( diffuseColor.rgb, seaUv )') > 0 && f.indexOf('ochaDye3( diffuseColor.rgb, seaUv )') < f.indexOf('ochaSea( diffuseColor.rgb')); assert.ok(!o.material.vertexColors, 'where the sea may move is not a colour');
});
test('the foam is white until the tailor dyes it', () => { const s = sea(gown()), c = s.uniforms.seaFoam.value; assert.ok(c.r > 0.9); s.foam('#801020'); assert.ok(c.r > c.g + 0.1); s.foam(null); assert.ok(c.g > 0.9); });
test('one pattern of foam for every ocean, without a seam', () => { const a = sea(gown()).uniforms.seaLace.value, b = sea(gown()).uniforms.seaLace.value; assert.equal(a, b); assert.equal(a.wrapS, T.RepeatWrapping);
  const { data, width: S } = a.image; let edge = 0, inner = 0; for (let j = 0; j < S; j++) { edge += Math.abs(data[j * S * 4] - data[(j * S + S - 1) * 4]); inner += Math.abs(data[(j * S + 100) * 4] - data[(j * S + 101) * 4]); } assert.ok(edge < inner * 2 + S); });
