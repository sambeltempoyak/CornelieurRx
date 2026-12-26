// Her arms, bent like arms: at the shoulder, at the elbow, at the wrist, and nowhere else. A mesh that simply follows its bones is not that:
//   - how much of each point follows the forearm was painted by machine, on some outfits as far up as her sleeve, so the upper arm bent there too,
//   - on some outfits the elbow joint sits up to 4 cm above the elbow one sees in her skin or in the creases of the sleeve,
//   - when her hand turns, the whole turn is wrung in the few centimetres round the joint; when the elbow bends far, its corners are averaged into a flat fold.
// So, for every point of a sleeve or a bare arm (never her hand, and no joint is moved, so her hands stay where the clips put them):
//   - where it lies along the arm says what it follows: the upper arm down to the elbow, the forearm after it,
//   - the elbow is where ELBOWS says, and the arm between her shoulder and her hand is laid through it,
//   - half of the turn is spread along the upper arm, from nothing halfway down to all of it at the elbow; the other half, and part of her hand's own turn,
//     along the forearm; and at the elbow a point goes round the joint in a circle, instead of straight across.
// Cloth that only hangs near the arm (a cape, the band of an off-shoulder dress: less than seven tenths of it follows the arm) takes the bend, not the turn.
// It is worked out in the graphics chip from a few numbers an arm; the clips and the outfits stay as they are.
import * as T from '../../vendor/three/three.module.min.js';

const HALF = 0.5, WRIST = 0.5;
// the bend is taken this far to each side of the elbow, in parts of the mean length of upper arm and forearm
const ZONE = 0.38;
// an arm folded nearly shut has no room for two unequal halves: between these two angles of the elbow (radians) it goes back to its joint, else it would leap
const FOLD = [0.3, 1.1];
// where the turn may jump from one way round to the other, in radians: far from anything her clips do (her left arm turns inwards up to 185 degrees)
const MIDDLE = { Left: -0.7, Right: 0 };
// how far from her shoulder to her wrist the elbow is, in hundredths, left and right: read off the resting arm of each outfit, from the dimples of a bare
// elbow or the creases of a sleeve. An outfit without a line keeps the place of its joint.
export const ELBOWS = {
  C001: [57, 57], C002: [51, 51], C003: [52, 52], C004: [52, 52], C005: [53, 53], C006: [52, 52], C007: [52, 51], C008: [52, 52], C009: [52, 52],
  C010: [53, 53], C011: [53, 52], C012: [57, 57], C013: [53, 54], C014: [57, 56], C015: [52, 52], C016: [53, 52], C017: [55, 55], C018: [54, 54],
  C019: [54, 52], C020: [53, 53], C021: [53, 53], C022: [53, 53], C023: [53, 53], C024: [52, 52], C025: [53, 53], C026: [53, 53], C027: [52, 52],
};

const HEAD = `
uniform vec2 armIx[2]; uniform vec4 armP[2], armE[2], armT[2]; uniform vec3 armA[2], armF[2], armN[2]; uniform mat4 armU[2], armL[2];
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
    float past = dot( at, normalize( armA[armS] + armF[armS] ) ) * 2.0 / ( armP[armS].w + armE[armS].w ), on = smoothstep( 0.7, 0.95, armShare );
    armBend = smoothstep( -${ZONE}, ${ZONE}, past );
    armRoll = armT[armS].x * clamp( dot( at, armA[armS] ) / armP[armS].w * 2.0 + 1.0, 0.0, 1.0 );
    armTurn = armT[armS].y * armBend * clamp( dot( at, armF[armS] ) / armE[armS].w, 0.0, 1.0 );
    armB = armShare * ( 1.0 - on ) * ( ( 1.0 - armBend ) * armM + armBend * own * armL[armS] ); armShare *= on;
  }`;
const turned = v => `armSpin( armSpin( ${v}, armF[armS], armTurn ), armN[armS], armT[armS].z * armBend )`;

const Q = () => new T.Quaternion(), V = () => new T.Vector3(), M = () => new T.Matrix4(), ONE = new T.Vector3(1, 1, 1);
const about = (q, n) => 2 * Math.atan2(q.x * n.x + q.y * n.y + q.z * n.z, q.w);      // how far q turns round n
const near = (a, m) => a - 2 * Math.PI * Math.round((a - m) / (2 * Math.PI));
const across = (v, u) => v.addScaledVector(u, -v.dot(u));                             // what is left of v at right angles to u

// mesh: a skinned piece of an outfit; call after every other change to its material. at: its line of ELBOWS. Returns () => void, to be called before each picture.
export function roundArms(mesh, at) {
  const { bones, boneInverses } = mesh.skeleton, ix = n => bones.findIndex(b => b.name.replace(/^mixamorig:?/, '') === n), m = mesh.material;
  const sides = ['Left', 'Right'].map(s => ['Arm', 'ForeArm', 'Hand'].map(b => ix(s + b))); if (sides.flat().some(i => i < 0)) return () => {};
  const two = make => ({ value: [make(), make()] });
  const u = { armIx: { value: sides.map(s => new T.Vector2(s[0], s[1])) }, armP: two(() => new T.Vector4()), armE: two(() => new T.Vector4()), armA: two(V), armF: two(V), armN: two(V), armT: two(() => new T.Vector4()), armU: two(M), armL: two(M) };
  const arms = sides.map((s, k) => {
    const [p, joint, hand] = s.map(i => V().setFromMatrixPosition(boneInverses[i].clone().invert())), inv = s.map(i => { const q = Q(); boneInverses[i].decompose(V(), q, V()); return q; });
    // the elbow at rest: along the straight line from her shoulder to her wrist, and as far beside it as the joint is, the bow of the arm kept
    const all = hand.clone().sub(p), t0 = joint.clone().sub(p).dot(all) / all.lengthSq(), side = joint.clone().sub(p).addScaledVector(all, -t0), e = V(), a = u.armA.value[k], f = u.armF.value[k];
    const x = { p, joint, e, a, f, t0, t: at ? at[k] / 100 : t0, reach: hand.clone().sub(joint), out: side.clone(), fore: bones[s[1]], hand: bones[s[2]], ia: inv[0].clone().invert(), jf: inv[1], if: inv[1].clone().invert(), jh: inv[2], mid: MIDDLE[k ? 'Right' : 'Left'], n: u.armN.value[k], T: u.armT.value[k], U: u.armU.value[k], L: u.armL.value[k] };
    x.place = t => {
      e.copy(p).addScaledVector(all, t).addScaledVector(side, t * (1 - t) / (t0 * (1 - t0))); a.subVectors(e, p); f.subVectors(hand, e); x.la = a.length(); x.lf = f.length(); a.divideScalar(x.la); f.divideScalar(x.lf);
      u.armP.value[k].set(p.x, p.y, p.z, x.la); u.armE.value[k].set(e.x, e.y, e.z, x.lf);
    };
    x.place(x.t); return x;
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
  const E = Q(), R = Q(), S = Q(), Ua = Q(), Fo = Q(), Ha = Q(), g = V(), h = V(), o = V(), b = V();
  // how q has turned one piece of the arm against the one before it is split into a bend (left in S) and a turn round f
  const split = (q, f) => { g.copy(f).applyQuaternion(q); S.setFromUnitVectors(f, g); return about(R.copy(S).invert().multiply(q), f); };
  // a turn q round the point c, that also moves c to d
  const round = (to, q, c, d) => to.compose(g.copy(c).applyQuaternion(q).negate().add(d), q, ONE);
  return () => {
    for (const x of arms) {          // all of it as seen from the upper arm's own bone, at rest
      E.copy(x.ia).multiply(x.fore.quaternion).multiply(x.jf); Ha.copy(x.if).multiply(x.hand.quaternion).multiply(x.jh).premultiply(E);
      // her hand stays where it is; the elbow goes to the side the joint is on, as far out as the two lengths ask
      h.copy(x.reach).applyQuaternion(E); x.place(x.t0 + (x.t - x.t0) * T.MathUtils.smoothstep(Math.PI - h.angleTo(o.subVectors(x.joint, x.p)), ...FOLD)); h.add(x.joint).sub(x.p); const d = h.length(); h.divideScalar(d);
      across(o.subVectors(x.joint, x.p), h).addScaledVector(x.out, 1e-3); across(o, h).normalize();
      const c = Math.min(x.la, (x.la * x.la + d * d - x.lf * x.lf) / (2 * d)); b.copy(h).multiplyScalar(c).addScaledVector(o, Math.sqrt(x.la * x.la - c * c));
      Ua.setFromUnitVectors(x.a, o.copy(b).divideScalar(x.la)); round(x.U, Ua, x.p, x.p);
      Fo.setFromUnitVectors(g.copy(x.f).applyQuaternion(E), h.multiplyScalar(d).sub(b).normalize()).multiply(E); round(x.L, Fo, x.e, b.add(x.p));
      E.copy(Ua).invert().multiply(Fo); const roll = HALF * near(split(E, x.f), x.mid);
      E.premultiply(R.setFromAxisAngle(x.a, -roll)); const turn = near(split(E, x.f), 0), bend = 2 * Math.acos(Math.min(1, Math.abs(S.w)));
      if (bend > 1e-4) x.n.set(S.x, S.y, S.z).multiplyScalar(Math.sign(S.w) || 1).normalize(); else x.n.set(1, 0, 0);
      E.copy(Fo).invert().multiply(Ha); x.T.set(roll, turn + WRIST * near(split(E, x.f), 0), bend, 0);
    }
  };
}
