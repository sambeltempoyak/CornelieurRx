// Her elbow is a round bend, not a wrung cloth (src/ui/ocha-arm.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import { roundArms } from '../src/ui/ocha-arm.js';

// an arm along x: shoulder at 0, elbow at 1, wrist at 2, on both sides
function figure() {
  const root = new T.Bone(), bones = [root], arm = {};
  for (const [s, k] of [['Left', 1], ['Right', -1]]) { let at = root; for (const [i, n] of ['Arm', 'ForeArm', 'Hand'].entries()) { const b = new T.Bone(); b.name = 'mixamorig' + s + n; b.position.set(i ? k : 0, 0, 0); at.add(b); at = b; bones.push(b); arm[s + n] = b; } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0], 3)); g.setAttribute('skinIndex', new T.Uint16BufferAttribute([1, 0, 0, 0], 4)); g.setAttribute('skinWeight', new T.Float32BufferAttribute([1, 0, 0, 0], 4));
  const m = new T.SkinnedMesh(g, new T.MeshBasicMaterial()); m.add(root); root.updateMatrixWorld(true); m.bind(new T.Skeleton(bones)); return { m, arm };
}
const compiled = m => { const p = { uniforms: {}, vertexShader: T.ShaderLib.basic.vertexShader }; m.material.onBeforeCompile(p); return p; };

test('the places in the graphics program it writes to are still there', () => {
  const { m } = figure(); roundArms(m); const { vertexShader: s } = compiled(m);
  for (const word of ['armSpin(', 'armShare =', 'armNr', 'armShare * ( armM * vec4( armSpin( q']) assert.ok(s.includes(word), word);
  assert.ok(!s.includes('#include <skinning_vertex>') && !s.includes('#include <skinnormal_vertex>'));
  assert.match(T.ShaderChunk.skinbase_vertex, /mat4 boneMatX/); assert.match(T.ShaderChunk.skinning_pars_vertex, /getBoneMatrix/);
});
test('a turn of the forearm is shared with the upper arm; a bend stays at the elbow', () => {
  const { m, arm } = figure(), run = roundArms(m), { uniforms } = compiled(m), t = uniforms.armT.value[0], near = (a, b, why) => assert.ok(Math.abs(a - b) < 1e-3, `${why}: ${a}, not ${b}`);
  run(); near(t.x, 0, 'at rest'); near(t.y, 0, 'at rest'); near(t.z, 0, 'at rest');
  arm.LeftForeArm.quaternion.setFromAxisAngle(new T.Vector3(1, 0, 0), 1); run(); near(t.x, .5, 'half along the upper arm'); near(t.y, .5, 'half along the forearm'); near(t.z, 0, 'no bend');
  arm.LeftForeArm.quaternion.setFromAxisAngle(new T.Vector3(0, 0, 1), 1.2); run(); near(t.x, 0, 'no turn'); near(t.z, 1.2, 'the bend');
  arm.LeftForeArm.quaternion.identity(); arm.LeftHand.quaternion.setFromAxisAngle(new T.Vector3(1, 0, 0), .8); run(); near(t.x, 0, 'the upper arm stays'); near(t.y, .4, 'half of what her hand turns');
});
test('an outfit without those joints is left alone', () => { const m = new T.SkinnedMesh(new T.BufferGeometry(), new T.MeshBasicMaterial()); m.bind(new T.Skeleton([new T.Bone()])); assert.doesNotThrow(() => roundArms(m)()); });
