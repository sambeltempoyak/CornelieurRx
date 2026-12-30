// The night in Nyx (src/ui/ocha-night.js) and the skirt that wraps her legs (src/ui/ocha-wrap.js): what they put into three's own material must still find its place there, together.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import { softLight } from '../src/ui/ocha-light.js';
import { dyeable } from '../src/ui/ocha-dye.js';
import { night } from '../src/ui/ocha-night.js';
import { wrapped } from '../src/ui/ocha-wrap.js';

const part = (dye = true) => { const n = 24, g = new T.BufferGeometry(), a = (k, f, A = Float32Array) => new T.BufferAttribute(A.from({ length: n * k }, (_, i) => f(i / k | 0, i % k)), k);
  g.setAttribute('position', a(3, (i, e) => i * 0.01 + e)); g.setAttribute('normal', a(3, (i, e) => +(e === 1))); g.setAttribute('uv', a(2, () => 0.3)); g.setAttribute('color', a(4, () => 1));
  g.setAttribute('skinIndex', a(4, () => 0, Uint16Array)); g.setAttribute('skinWeight', a(4, (i, e) => +(e === 0))); g.setIndex([...Array(n).keys()]);
  const m = softLight(new T.MeshBasicMaterial({ map: new T.Texture(), vertexColors: true })); if (dye) dyeable(m, new T.Texture(), new T.Texture()); return new T.SkinnedMesh(g, m); };
const built = m => { const p = { uniforms: {}, vertexShader: T.ShaderLib.basic.vertexShader, fragmentShader: T.ShaderLib.basic.fragmentShader }; m.onBeforeCompile(p); return p; };
const legs = () => { const r = new T.Group(), o = part(), b = { LeftUpLeg: new T.Bone(), RightUpLeg: new T.Bone() }; b.LeftUpLeg.position.set(0.1, 0.9, 0); b.RightUpLeg.position.set(-0.1, 0.9, 0); r.add(o, b.LeftUpLeg, b.RightUpLeg);
  o.bind(new T.Skeleton(Object.values(b))); return { r, o, b, tick: wrapped(o, r, { left: [[0.1, 0.9, 0], [0.12, 0.55, 0]], right: [[-0.1, 0.9, 0], [-0.12, 0.55, 0]] }, n => b[n]) }; };

test('the sky moves with the clock and lies on the colour the tailor gave', () => {
  const o = part(), s = night(o, new T.Texture(), { sky: 1, stars: 1 }), p = built(o.material), before = JSON.stringify(Object.values(p.uniforms).map(u => typeof u.value === 'number' ? u.value : 0)); s.tick(12.5);
  assert.notEqual(JSON.stringify(Object.values(p.uniforms).map(u => typeof u.value === 'number' ? u.value : 0)), before);
  assert.ok(p.fragmentShader.length > built(part().material).fragmentShader.length + 1000); assert.notEqual(o.material.customProgramCacheKey(), part().material.customProgramCacheKey());
});
test('the tailor may dye the sky and the stars, and take it back', () => { const s = night(part(), new T.Texture(), { sky: 1, stars: 1 }), all = () => JSON.stringify(s.uniforms, (k, v) => v?.isTexture ? 0 : v), first = all();
  s.foam('#C9A24E', '#7A1020'); assert.notEqual(all(), first); s.foam(null, null); assert.equal(all(), first); });
test('the skirt is laid on her thighs after her bones have moved it', () => {
  const { r, o, b, tick } = legs(), p = built(o.material), v = p.vertexShader; tick(); const [hip, knee] = p.uniforms.wrapAt.value; assert.ok(hip.distanceTo(new T.Vector3(0.1, 0.9, 0)) < 1e-5 && knee.distanceTo(new T.Vector3(0.12, 0.55, 0)) < 1e-5);
  b.LeftUpLeg.rotation.x = -1; r.updateMatrixWorld(true); tick(); assert.ok(hip.distanceTo(new T.Vector3(0.1, 0.9, 0)) < 1e-5 && knee.z > 0.2, 'a lifted knee takes the sheet along');
  assert.ok(v.indexOf('wrapOnto( transformed )') > v.indexOf('#include <skinning_vertex>')); assert.ok(!o.material.vertexColors, 'how much it is laid on is not a colour');
});
test('night and wrap go on one skirt', () => { const { o } = legs(); night(o, new T.Texture(), { sky: 1, stars: 1 }); const p = built(o.material); assert.ok(p.uniforms.wrapAt && p.vertexShader.includes('wrapOnto( transformed )')); assert.equal(p.vertexShader.split('attribute vec4 color;').length, 2); });
