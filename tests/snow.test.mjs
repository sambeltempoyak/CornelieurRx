// The snow in Selene (src/ui/ocha-snow.js): it must find its place in three's own material behind the shine it reads its mask from, move with the clock alone, and take the tailor's colours and give them back.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import { softLight } from '../src/ui/ocha-light.js';
import { dyeable } from '../src/ui/ocha-dye.js';
import { silky } from '../src/ui/ocha-silk.js';
import { snow } from '../src/ui/ocha-snow.js';

const part = () => { const m = softLight(new T.MeshBasicMaterial({ map: new T.Texture() })); dyeable(m, true); const s = silky(m, 'satin'); return { o: new T.Mesh(new T.BufferGeometry(), m), silk: s }; };
const built = m => { const p = { uniforms: {}, vertexShader: T.ShaderLib.basic.vertexShader, fragmentShader: T.ShaderLib.basic.fragmentShader }; m.onBeforeCompile(p); return p; };

test('the snow lies on the satin, after its shine, and nowhere else', () => {
  const { o } = part(), plain = o.material.customProgramCacheKey(); snow(o, {}); const p = built(o.material), f = p.fragmentShader;
  assert.notEqual(o.material.customProgramCacheKey(), plain); assert.ok(p.vertexShader.includes('vSnow = position * snowUnit.w')); assert.equal(f.split('vec3 ochaSnow(').length, 2);
  assert.ok(f.indexOf('uniform sampler2D silkMap') < f.indexOf('texture2D( silkMap, vMapUv ).r ) * step( 0.001, silkOn )'), 'the mask is the one of the shine; without it no snow');
  assert.ok(f.indexOf('ochaSilk( ochaLight(') < f.lastIndexOf('ochaSnow( outgoingLight') && f.lastIndexOf('ochaSnow( outgoingLight') < f.indexOf('#include <opaque_fragment>')); assert.equal((f.match(/{/g)).length, f.match(/}/g).length);
});
test('it falls by the clock, down the cloth, and adds nothing to the dress', () => { const { o } = part(), s = snow(o, {}); s.tick(12.5); assert.equal(s.uniforms.snowTime.value, 12.5); assert.equal(s.spray(), null); assert.equal(o.children.length, 0);
  const f = built(o.material).fragmentShader; assert.ok(f.includes('q.y / cell - snowTime * pace') && f.includes('1.34 - vSnow.y'), 'down the dress is up in q, and the pattern moves that way'); });
test('the tailor may dye the satin and the fur, and take it back', () => { const s = snow(part().o, {}), all = () => JSON.stringify(s.uniforms), first = all(); s.foam('#C9A24E', '#7A1020'); assert.notEqual(all(), first); s.foam(null, null); assert.equal(all(), first); });
