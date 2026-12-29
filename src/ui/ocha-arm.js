// Her arms, bent like arms: at the shoulder, at the elbow, at the wrist, and nowhere else. A mesh that simply follows its bones is not that:
//   - how much of each point follows the forearm was painted by machine, on some outfits as far up as her sleeve, so the upper arm bent there too,
//   - what a bone turns round its own length is wrung in the few centimetres round its joint; when the elbow bends far, its corners are averaged into a flat fold.
// Her bones move as a body's do (ocha-bones.js): the upper arm turns, the elbow is a hinge, and all that her hand turns is in the hand's own joint. Here her skin
// follows as skin does, for every point of a sleeve or a bare arm (never her hand, and no joint is moved):
//   - where it lies along the arm says what it follows: the upper arm down to the elbow, the forearm after it,
//   - her shoulder does not turn with the upper arm: the turn grows along it, from nothing at the shoulder to all of it at the elbow,
//   - her hand's turn grows along the forearm, from nothing at the elbow to all of it at the wrist, as the two bones in there cross,
//   - at the elbow a point goes round the joint in a circle, instead of straight across.
// Cloth that only hangs near the arm (a cape, the band of an off-shoulder dress: less than seven tenths of it follows the arm and her hand) takes the bend, not the turn.
// It is worked out in the graphics chip from a few numbers an arm; the clips and the outfits stay as they are.
import * as T from '../../vendor/three/three.module.min.js';

// the bend is taken this far to each side of the elbow, in parts of the mean length of upper arm and forearm
const ZONE = 0.38;

const HEAD = `
uniform vec3 armIx[2]; uniform vec4 armP[2], armE[2], armT[2]; uniform vec3 armA[2], armF[2], armN[2]; uniform mat4 armU[2], armL[2];
vec3 armSpin( vec3 v, vec3 n, float a ) { float c = cos( a ); return v * c + cross( n, v ) * sin( a ) + n * ( dot( n, v ) * ( 1.0 - c ) ); }`;
// which arm this point belongs to and how much; what is left of its other bones
const BASE = `
  vec4 armW0 = vec4( equal( skinIndex, vec4( armIx[0].x ) ) ) * skinWeight + vec4( equal( skinIndex, vec4( armIx[0].y ) ) ) * skinWeight,
       armW1 = vec4( equal( skinIndex, vec4( armIx[1].x ) ) ) * skinWeight + vec4( equal( skinIndex, vec4( armIx[1].y ) ) ) * skinWeight;
  const vec4 one4 = vec4( 1.0 );
  int armS = dot( armW1, one4 ) > dot( armW0, one4 ) ? 1 : 0;
  if ( armS == 1 ) armW0 = armW1;
  float armShare = dot( armW0, one4 ), armBend = 0.0, armRoll = 0.0, armTurn = 0.0;
  vec4 restW = skinWeight - armW0; mat4 armM = mat4( 1.0 ), armB = mat4( 0.0 );
  if ( armShare > 0.0 ) {
    vec3 at = ( bindMatrix * vec4( position, 1.0 ) ).xyz - armE[armS].xyz; mat4 own = getBoneMatrix( armIx[armS].x ); armM = own * armU[armS];
    float past = dot( at, normalize( armA[armS] + armF[armS] ) ) * 2.0 / ( armP[armS].w + armE[armS].w ), on = smoothstep( 0.7, 0.95, armShare + dot( vec4( equal( skinIndex, vec4( armIx[armS].z ) ) ) * skinWeight, one4 ) );
    armBend = smoothstep( -${ZONE}, ${ZONE}, past );
    armRoll = armT[armS].x * clamp( dot( at, armA[armS] ) / armP[armS].w + 1.0, 0.0, 1.0 );
    armTurn = armT[armS].y * armBend * clamp( dot( at, armF[armS] ) / armE[armS].w, 0.0, 1.0 );
    armB = armShare * ( 1.0 - on ) * ( ( 1.0 - armBend ) * armM + armBend * own * armL[armS] ); armShare *= on;
  }`;
const turned = v => `armSpin( armSpin( ${v}, armF[armS], armTurn ), armN[armS], armT[armS].z * armBend )`;

const Q = () => new T.Quaternion(), V = () => new T.Vector3(), M = () => new T.Matrix4(), ONE = new T.Vector3(1, 1, 1);
const about = (q, n) => { const a = 2 * Math.atan2(q.x * n.x + q.y * n.y + q.z * n.z, q.w); return a - 2 * Math.PI * Math.round(a / (2 * Math.PI)); };      // how far q turns round n

// mesh: a skinned piece of an outfit, at rest; call after every other change to its material. Returns () => void, to be called before each picture.
export function roundArms(mesh) {
  const { bones, boneInverses } = mesh.skeleton, ix = n => bones.findIndex(b => b.name.replace(/^mixamorig:?/, '') === n), m = mesh.material;
  const sides = ['Left', 'Right'].map(s => ['Arm', 'ForeArm', 'Hand'].map(b => ix(s + b))); if (sides.flat().some(i => i < 0)) return () => {};
  const two = make => ({ value: [make(), make()] });
  const u = { armIx: { value: sides.map(s => new T.Vector3(...s)) }, armP: two(() => new T.Vector4()), armE: two(() => new T.Vector4()), armA: two(V), armF: two(V), armN: two(V), armT: two(() => new T.Vector4()), armU: two(M), armL: two(M) };
  const arms = sides.map((s, k) => {
    const [p, e, hand] = s.map(i => V().setFromMatrixPosition(boneInverses[i].clone().invert())), inv = s.map(i => { const q = Q(); boneInverses[i].decompose(V(), q, V()); return q; });
    const a = u.armA.value[k].subVectors(e, p), f = u.armF.value[k].subVectors(hand, e), la = a.length(), lf = f.length(); a.divideScalar(la); f.divideScalar(lf); u.armP.value[k].set(p.x, p.y, p.z, la); u.armE.value[k].set(e.x, e.y, e.z, lf);
    const arm = bones[s[0]], own = inv[0].clone().invert();      // own: the upper arm's bone at rest, in the outfit's own space
    return { p, e, a, f, arm, fore: bones[s[1]], hand: bones[s[2]], up: own.clone().multiply(arm.quaternion.clone().invert()), ia: inv[0].clone().invert(), jf: inv[1], if: inv[1].clone().invert(), jh: inv[2], ja: inv[0], n: u.armN.value[k], T: u.armT.value[k], U: u.armU.value[k], L: u.armL.value[k] };
  });
  const before = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.customProgramCacheKey = () => key + ':arm';
  m.onBeforeCompile = p => {
    before(p); Object.assign(p.uniforms, u);
    p.vertexShader = p.vertexShader.replace('#include <skinning_pars_vertex>', '#include <skinning_pars_vertex>' + HEAD)
      .replace('#include <skinbase_vertex>', '#include <skinbase_vertex>' + BASE)
      .replace('#include <skinnormal_vertex>', `
  mat4 restM = restW.x * boneMatX + restW.y * boneMatY + restW.z * boneMatZ + restW.w * boneMatW + armB;
  vec3 armNo = ( bindMatrix * vec4( objectNormal, 0.0 ) ).xyz, armNr = ( restM * vec4( armNo, 0.0 ) ).xyz;
  if ( armShare > 0.0 ) armNr += armShare * ( armM * vec4( armSpin( ${turned('armNo')}, armA[armS], armRoll ), 0.0 ) ).xyz;
  objectNormal = ( bindMatrixInverse * vec4( armNr, 0.0 ) ).xyz;`)
      .replace('#include <skinning_vertex>', `
  vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 ), skinned = skinVertex.x * restM[0] + skinVertex.y * restM[1] + skinVertex.z * restM[2] + restM[3];
  if ( armShare > 0.0 ) { vec3 e = armE[armS].xyz, q = ${turned('skinVertex.xyz - e')} + e - armP[armS].xyz; skinned += armShare * ( armM * vec4( armSpin( q, armA[armS], armRoll ) + armP[armS].xyz, 1.0 ) ); }
  transformed = ( bindMatrixInverse * skinned ).xyz;`);
  };
  const E = Q(), R = Q(), S = Q(), K = Q(), g = V();
  // how q has turned one piece of the arm against the one before it is split into a bend (left in S) and a turn round f
  const split = (q, f) => { g.copy(f).applyQuaternion(q); S.setFromUnitVectors(f, g); return about(R.copy(S).invert().multiply(q), f); };
  const tick = () => {
    for (const x of arms) {          // each piece against the one it hangs on, both from their rest, in the outfit's own space
      const roll = split(E.copy(x.up).multiply(x.arm.quaternion).multiply(x.ja), x.a); K.setFromAxisAngle(x.a, -roll); x.U.compose(g.copy(x.p).applyQuaternion(K).negate().add(x.p), K, ONE);      // her shoulder without the turn
      E.copy(x.ia).multiply(x.fore.quaternion).multiply(x.jf); const turn = x.own = split(E, x.f), bend = 2 * Math.acos(Math.min(1, Math.abs(S.w)));
      if (bend > 1e-4) x.n.set(S.x, S.y, S.z).multiplyScalar(Math.sign(S.w) || 1).normalize(); else x.n.set(1, 0, 0);
      E.multiply(K); x.L.compose(g.copy(x.e).applyQuaternion(E).negate().add(x.e), E, ONE);
      x.T.set(roll, turn + split(E.copy(x.if).multiply(x.hand.quaternion).multiply(x.jh), x.f), bend, 0);
    }
  };
  // how far her skin has turned round the forearm against the bone in it, at `share` of the way from elbow to wrist: what a bracelet turns with (ocha-jewels.js). k: 0 left, 1 right
  tick.twist = (k, share) => arms[k].T.y * share - (arms[k].own || 0);
  return tick;
}
