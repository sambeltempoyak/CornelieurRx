// Her arms, bent like arms. A mesh that simply follows its bones is wrung at the elbow: when her hand turns, the whole turn is taken by the few
// centimetres around the joint, and when the elbow bends far, its corners are averaged into a flat fold, like paper. An arm does neither: it rolls
// little by little along its length, and the elbow only bends. So, for every point of a sleeve or a bare arm (never her hand, and no joint is moved):
//   - half of the turn is spread along the upper arm, from nothing halfway down to all of it at the elbow,
//   - the other half, and part of her hand's own turn, along the forearm,
//   - and at the elbow a point goes round the joint in a circle, instead of straight across.
// Cloth that only hangs near the arm (a cape, the band of an off-shoulder dress: less than seven tenths of it follows the arm) keeps to its bones as before.
// It is worked out in the graphics chip from three angles an arm; the clips and the outfits stay as they are.
import * as T from '../../vendor/three/three.module.min.js';

const HALF = 0.5, WRIST = 0.5;
// where the turn may jump from one way round to the other, in radians: far from anything her clips do (her left arm turns inwards up to 185 degrees)
const MIDDLE = { Left: -0.7, Right: 0 };

const HEAD = `
uniform vec2 armIx[2]; uniform vec4 armP[2], armE[2], armT[2]; uniform vec3 armA[2], armF[2], armN[2];
vec3 armSpin( vec3 v, vec3 n, float a ) { float c = cos( a ); return v * c + cross( n, v ) * sin( a ) + n * ( dot( n, v ) * ( 1.0 - c ) ); }`;
// which arm this point belongs to and how much; what is left of its other bones
const BASE = `
  vec4 armW0 = vec4( equal( skinIndex, vec4( armIx[0].x ) ) ) * skinWeight, armW1 = vec4( equal( skinIndex, vec4( armIx[0].y ) ) ) * skinWeight,
       armW2 = vec4( equal( skinIndex, vec4( armIx[1].x ) ) ) * skinWeight, armW3 = vec4( equal( skinIndex, vec4( armIx[1].y ) ) ) * skinWeight;
  const vec4 one4 = vec4( 1.0 );
  int armS = dot( armW2 + armW3, one4 ) > dot( armW0 + armW1, one4 ) ? 1 : 0;
  if ( armS == 1 ) { armW0 = armW2; armW1 = armW3; }
  float armShare = dot( armW0 + armW1, one4 ), armBend = armShare > 0.0 ? dot( armW1, one4 ) / armShare : 0.0, armRoll = 0.0, armTurn = 0.0, armOn = smoothstep( 0.7, 0.95, armShare );
  armShare *= armOn; armW0 *= armOn; armW1 *= armOn;
  vec4 restW = skinWeight - armW0 - armW1; mat4 armM = mat4( 1.0 );
  if ( armShare > 0.0 ) {
    vec3 at = ( bindMatrix * vec4( position, 1.0 ) ).xyz; armM = getBoneMatrix( armIx[armS].x );
    armRoll = armT[armS].x * clamp( ( dot( at - armP[armS].xyz, armA[armS] ) / armP[armS].w - 0.5 ) / 0.5, 0.0, 1.0 );
    armTurn = armT[armS].y * armBend * clamp( dot( at - armE[armS].xyz, armF[armS] ) / armE[armS].w, 0.0, 1.0 );
  }`;
const turned = v => `armSpin( armSpin( ${v}, armF[armS], armTurn ), armN[armS], armT[armS].z * armBend )`;

const Q = () => new T.Quaternion(), V = () => new T.Vector3();
const about = (q, n) => 2 * Math.atan2(q.x * n.x + q.y * n.y + q.z * n.z, q.w);      // how far q turns round n
const near = (a, m) => a - 2 * Math.PI * Math.round((a - m) / (2 * Math.PI));

// mesh: a skinned piece of an outfit; call after every other change to its material. Returns () => void, to be called before each picture.
export function roundArms(mesh) {
  const { bones, boneInverses } = mesh.skeleton, ix = n => bones.findIndex(b => b.name.replace(/^mixamorig:?/, '') === n), m = mesh.material;
  const sides = ['Left', 'Right'].map(s => ['Arm', 'ForeArm', 'Hand'].map(b => ix(s + b))); if (sides.flat().some(i => i < 0)) return () => {};
  const u = { armIx: { value: sides.map(s => new T.Vector2(s[0], s[1])) }, armP: { value: [] }, armE: { value: [] }, armA: { value: [] }, armF: { value: [] }, armN: { value: [V(), V()] }, armT: { value: [new T.Vector4(), new T.Vector4()] } };
  const arms = sides.map((s, k) => {
    const M = s.map(i => boneInverses[i].clone().invert()), p = M.map(x => V().setFromMatrixPosition(x)), inv = s.map(i => { const q = Q(); boneInverses[i].decompose(V(), q, V()); return q; });
    const a = p[1].clone().sub(p[0]), f = p[2].clone().sub(p[1]), la = a.length(), lf = f.length(); a.divideScalar(la); f.divideScalar(lf);
    u.armP.value[k] = new T.Vector4(p[0].x, p[0].y, p[0].z, la); u.armE.value[k] = new T.Vector4(p[1].x, p[1].y, p[1].z, lf); u.armA.value[k] = a; u.armF.value[k] = f;
    return { a, f, fore: bones[s[1]], hand: bones[s[2]], ia: inv[0].clone().invert(), jf: inv[1], if: inv[1].clone().invert(), jh: inv[2], mid: MIDDLE[k ? 'Right' : 'Left'], n: u.armN.value[k], t: u.armT.value[k] };
  });
  const before = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.customProgramCacheKey = () => key + ':arm';
  m.onBeforeCompile = p => {
    before(p); Object.assign(p.uniforms, u);
    p.vertexShader = p.vertexShader.replace('#include <skinning_pars_vertex>', '#include <skinning_pars_vertex>' + HEAD)
      .replace('#include <skinbase_vertex>', '#include <skinbase_vertex>' + BASE)
      .replace('#include <skinnormal_vertex>', `
  mat4 restM = restW.x * boneMatX + restW.y * boneMatY + restW.z * boneMatZ + restW.w * boneMatW;
  vec3 armNo = ( bindMatrix * vec4( objectNormal, 0.0 ) ).xyz, armNr = ( restM * vec4( armNo, 0.0 ) ).xyz;
  if ( armShare > 0.0 ) armNr += armShare * ( armM * vec4( armSpin( ${turned('armNo')}, armA[armS], armRoll ), 0.0 ) ).xyz;
  objectNormal = ( bindMatrixInverse * vec4( armNr, 0.0 ) ).xyz;`)
      .replace('#include <skinning_vertex>', `
  vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 ), skinned = skinVertex.x * restM[0] + skinVertex.y * restM[1] + skinVertex.z * restM[2] + restM[3];
  if ( armShare > 0.0 ) { vec3 e = armE[armS].xyz, q = ${turned('skinVertex.xyz - e')} + e - armP[armS].xyz; skinned += armShare * ( armM * vec4( armSpin( q, armA[armS], armRoll ) + armP[armS].xyz, 1.0 ) ); }
  transformed = ( bindMatrixInverse * skinned ).xyz;`);
  };
  const E = Q(), R = Q(), S = Q(), g = V();
  // E: how the forearm's skin has turned against the upper arm's, seen from the upper arm; it is split into a bend and a turn round the forearm
  const split = f => { g.copy(f).applyQuaternion(E); S.setFromUnitVectors(f, g); return about(R.copy(S).invert().multiply(E), f); };
  return () => {
    for (const x of arms) {
      E.copy(x.ia).multiply(x.fore.quaternion).multiply(x.jf); const roll = HALF * near(split(x.f), x.mid);
      E.premultiply(R.setFromAxisAngle(x.a, -roll)); const turn = near(split(x.f), 0), bend = 2 * Math.acos(Math.min(1, Math.abs(S.w)));
      if (bend > 1e-4) x.n.set(S.x, S.y, S.z).multiplyScalar(Math.sign(S.w) || 1).normalize(); else x.n.set(1, 0, 0);
      E.copy(x.if).multiply(x.hand.quaternion).multiply(x.jh); x.t.set(roll, turn + WRIST * near(split(x.f), 0), bend, 0);
    }
  };
}
