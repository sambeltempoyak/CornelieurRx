// The richer light of a laptop (src/ui/ocha-rays.js): it must find its places in her materials, leave no trace on a device without it, and never reach a phone.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from '../vendor/three/three.module.min.js';
import { softLight, RAYS } from '../src/ui/ocha-light.js';
import { silky } from '../src/ui/ocha-silk.js';
import { rays } from '../src/ui/ocha-rays.js';

const built = m => { const p = { uniforms: {}, vertexShader: T.ShaderLib.basic.vertexShader, fragmentShader: T.ShaderLib.basic.fragmentShader }; m.onBeforeCompile(p); return p; };
const cloth = () => { const m = softLight(new T.MeshBasicMaterial({ map: new T.Texture() })); silky(m, 'satin'); return m; };
const R = { capabilities: { isWebGL2: true, maxTextures: 16 }, outputColorSpace: T.SRGBColorSpace, autoClear: true, getRenderTarget: () => null, setRenderTarget() {}, render() {} };

test('without the better quality her materials ask nothing new', () => {
  assert.equal(RAYS.on, null); const p = built(cloth()); assert.ok(!p.vertexShader.includes('rtRest') && !p.fragmentShader.includes('rtAsk(')); assert.ok(!Object.keys(p.uniforms).some(k => k.startsWith('rt')));
});
test('switched on, every material learns it, and switched off it forgets it again', () => {
  const m = cloth(), g = new T.BoxGeometry(), figure = new T.Group(), scene = new T.Scene(), glass = new T.Mesh(g, new T.MeshBasicMaterial({ transparent: true })); figure.add(new T.Mesh(g, m), glass); scene.add(figure);
  const before = built(m), r = rays(R, figure, new T.Object3D(), scene); let sewn = 0; r.wear(() => sewn++); assert.equal(sewn, 1); assert.ok(m.defines.OCHA_RAYS && m.userData.rest.value); assert.equal(glass.material.userData.rest, undefined);
  const p = built(m), f = p.fragmentShader; assert.equal(f.split('void rtAsk(').length, 2); assert.ok(f.indexOf('rtLay( outgoingLight )') > 0 && f.indexOf('rtLay( outgoingLight )') < f.indexOf('ochaSilk( ochaLight('), 'the shadow lies under the soft light and the shine'); assert.ok(p.vertexShader.includes('gl_VertexID') && p.uniforms.rtRest === m.userData.rest);
  for (const s of [f, p.vertexShader]) assert.equal(s.match(/{/g).length, s.match(/}/g).length);
  r.before(true, true, new T.Vector3()); assert.equal(r.uniforms.rtOn.value, 1); r.before(false, false, new T.Vector3()); assert.equal(r.uniforms.rtOn.value, 0);
  r.end(); assert.equal(m.defines.OCHA_RAYS, undefined); assert.equal(RAYS.on, null); assert.deepEqual(built(m).fragmentShader, before.fragmentShader); assert.equal(scene.children.length, 1);
});
test('a graphics chip that cannot do it is left alone', () => { assert.equal(rays({ capabilities: { isWebGL2: false } }, null, null, null), null); });
test('the file is only fetched when the better quality is on', () => {
  const s = readFileSync(new URL('../src/ui/ocha3d.js', import.meta.url), 'utf8'); assert.ok(!/^import .*ocha-rays/m.test(s)); assert.ok(s.indexOf('richLight() ||') > 0 && s.indexOf('richLight() ||') < s.indexOf("import('./ocha-rays.js')"));
});
