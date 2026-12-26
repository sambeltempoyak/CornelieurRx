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
const X = new T.Vector3(1, 0, 0), Z = new T.Vector3(0, 0, 1), near = (a, b, why, by = 1e-3) => assert.ok(Math.abs(a - b) < by, `${why}: ${a}, not ${b}`);
test('each turn grows along the piece that carries it; a bend stays at the elbow', () => {
  const { m, arm } = figure(), run = roundArms(m), { uniforms } = compiled(m), t = uniforms.armT.value[0];
  run(); near(t.x, 0, 'at rest'); near(t.y, 0, 'at rest'); near(t.z, 0, 'at rest');
  arm.LeftArm.quaternion.setFromAxisAngle(X, .7); run(); near(t.x, .7, 'all her upper arm turns'); near(t.y, 0, 'the forearm only goes along'); near(t.z, 0, 'no bend');
  arm.LeftForeArm.quaternion.setFromAxisAngle(Z, 1.2); run(); near(t.x, .7, 'the upper arm stays'); near(t.y, 0, 'a hinge turns nothing'); near(t.z, 1.2, 'the bend');
  arm.LeftHand.quaternion.setFromAxisAngle(X, .8); run(); near(t.x, .7, 'the upper arm stays'); near(t.y, .8, 'all her hand turns is carried by the forearm');
});
test('her skin meets her hand: elbow and wrist lie where the bones have them', () => {
  const { m, arm } = figure(), run = roundArms(m), { uniforms: u } = compiled(m), E = u.armE.value[0], T0 = u.armT.value[0], spin = (v, n, a) => v.applyAxisAngle(n, a);
  for (const [turn, bend] of [[0, .3], [1.1, 1.2], [-1.4, 2.3]]) {
    arm.LeftArm.quaternion.setFromAxisAngle(X, turn); arm.LeftForeArm.quaternion.setFromAxisAngle(Z, bend); run(); m.updateMatrixWorld(true);
    // as the graphics program does it for a point at the wrist: bent round the elbow, turned with the upper arm, carried by its bone without that turn
    const q = spin(new T.Vector3(1, 0, 0), u.armN.value[0], T0.z).add(new T.Vector3(E.x, E.y, E.z)), own = arm.LeftArm.matrixWorld.clone().multiply(m.skeleton.boneInverses[1]).multiply(u.armU.value[0]);
    const wrist = spin(q, u.armA.value[0], T0.x).applyMatrix4(own), hand = new T.Vector3().setFromMatrixPosition(arm.LeftHand.matrixWorld); near(wrist.distanceTo(hand), 0, `turned ${turn}, bent ${bend}`);
  }
});
test('what a point follows is read from its place, not from what was painted', () => {
  const { m } = figure(); roundArms(m); const { vertexShader: s } = compiled(m); assert.match(s, /armBend = smoothstep\( -0\.\d+, 0\.\d+, past \)/);
});
test('an outfit without those joints is left alone', () => { const m = new T.SkinnedMesh(new T.BufferGeometry(), new T.MeshBasicMaterial()); m.bind(new T.Skeleton([new T.Bone()])); assert.doesNotThrow(() => roundArms(m)()); });
