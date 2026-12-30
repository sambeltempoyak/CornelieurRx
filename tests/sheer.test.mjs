// See-through cloth and crystals with a light of their own (src/ui/ocha-sheer.js, src/ui/ocha-glow.js): what they put into three's own material must still find its place there.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import { softLight } from '../src/ui/ocha-light.js';
import { dyeable } from '../src/ui/ocha-dye.js';
import { sheer } from '../src/ui/ocha-sheer.js';
import { glowing } from '../src/ui/ocha-glow.js';

const built = m => { const p = { uniforms: {}, vertexShader: T.ShaderLib.basic.vertexShader, fragmentShader: T.ShaderLib.basic.fragmentShader }; m.onBeforeCompile(p); return p; };
const cloth = () => { const m = softLight(new T.MeshBasicMaterial({ map: new T.Texture() })); dyeable(m, true); return m; };

test('tulle lets one see through, hides nothing behind it, and turns the lights to the player', () => {
  const m = cloth(), tick = sheer(m, { edge: 0.1, middle: 0.9 }), p = built(m); tick(3);
  assert.ok(m.transparent && !m.depthWrite && m.vertexColors); assert.deepEqual(p.uniforms.sheerOf.value.slice(0, 2), [0.1, 0.9]); assert.equal(p.uniforms.sheerTime.value, 3);
  assert.match(p.vertexShader, /color\.a < 0\.4/); assert.match(p.fragmentShader, /mix\( sheerOf\.x, sheerOf\.y, weave \)/); assert.ok(!p.fragmentShader.includes('#include <color_fragment>'), 'the tint is not laid over the cloth twice');
});
test('without the soft light it is one even veil, and no square is seen', () => { const m = new T.MeshBasicMaterial(); sheer(m, { edge: 0.2, middle: 0.8 }, true)(1); assert.equal(m.opacity, 0.5); assert.ok(!m.vertexColors); });
test('a light map shines after the light of the room, in the colour the dress has, and goes when the dress goes', () => {
  const m = cloth(), map = new T.Texture(), tick = glowing(m, map, { much: 0.8 }), p = built(m), f = p.fragmentShader; let gone = 0; map.addEventListener('dispose', () => gone++); tick(2);
  assert.equal(p.uniforms.glowMap.value, map); assert.equal(p.uniforms.glowMuch.value, 0.8); assert.equal(p.uniforms.glowTime.value, 2);
  assert.ok(f.indexOf('ochaGlow( outgoingLight') > f.indexOf('outgoingLight = ochaLight(')); assert.ok(f.indexOf('ochaDye3( diffuseColor') < f.indexOf('ochaGlow( outgoingLight')); m.dispose(); assert.equal(gone, 1);
});
