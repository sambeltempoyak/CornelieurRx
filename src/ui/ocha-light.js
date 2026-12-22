// A soft light laid over Ocha's baked pictures.
// Her cloth, skin and hair keep every fold and shadow from the ray-traced
// bake; this only grades them by which way each surface faces the screen:
//  - a pink-orange key from the top right, with a thin warm edge,
//  - a purple bounce from the lower left.
// It is not ray tracing. The cost is two dot products and one edge term per
// pixel, no extra pictures, no shadow pass, and no bytes in the download:
// the normals it needs are worked out from the mesh when a model loads.
import * as T from '../../vendor/three/three.module.min.js';

const dir = (x, y, z) => new T.Vector3(x, y, z).normalize();
// One set of values for every piece she wears, so a switch moves them all at once.
// Directions are in the camera's space: +x screen right, +y up, +z toward the player.
export const LIGHT = {
  amount: { value: 1 },                                  // 0 = the plain baked picture
  keyDir: { value: dir(0.62, 0.58, 0.52) },
  fillDir: { value: dir(-0.66, -0.52, 0.54) },
  keyCol: { value: new T.Color(1.0, 0.80, 0.66) },       // pink-orange
  fillCol: { value: new T.Color(0.74, 0.62, 1.0) },     // purple
  // key lift, key edge, fill tint, fill edge, shade on the side away from the key
  mix: { value: new T.Vector4(0.55, 0.22, 0.85, 0.20) },
  shade: { value: 0.14 },
};

const KEY = 'crx-light';
try { if (localStorage.getItem(KEY) === '0') LIGHT.amount.value = 0; } catch (e) { /* no storage: stay on */ }
export function lightOn(v) {
  if (v !== undefined) { LIGHT.amount.value = +v;   // true or 1 = soft, a larger number = stronger, false or 0 = off
    try { localStorage.setItem(KEY, v ? '1' : '0'); } catch (e) { /* fine */ } }
  return LIGHT.amount.value > 0;
}

const FRAG_HEAD = `
uniform float olAmount, olShade; uniform vec3 olKeyDir, olFillDir, olKeyCol, olFillCol; uniform vec4 olMix;
varying vec3 vOlN;
vec3 ochaLight( vec3 c ) {
  vec3 n = normalize( vOlN ); if ( ! gl_FrontFacing ) n = -n;
  float k = smoothstep( -0.25, 1.0, dot( n, olKeyDir ) );            // wrapped, so it never cuts a hard line
  float f = smoothstep( -0.10, 1.0, dot( n, olFillDir ) );
  float edge = 1.0 - clamp( n.z, 0.0, 1.0 ); edge *= edge * edge;    // surfaces turning away from the player
  float away = ( 1.0 - k ) * f;                                       // the bounce only reaches where the key does not
  vec3 lit = c * ( 1.0 - olShade * ( 1.0 - k ) * ( 1.0 - 0.5 * f ) );  // a little less light away from the key
  lit *= mix( vec3( 1.0 ), olFillCol, away * olMix.z );               // the bounce tints what it reaches
  lit *= mix( vec3( 1.0 ), olKeyCol, k * olMix.x );                   // the key warms what it reaches, white cloth too
  lit *= 1.0 + k * k * olMix.x * 0.55;                                // and lifts it a little
  lit += olKeyCol * ( edge * k * olMix.y ) * ( 0.30 + c );            // warm edge, top right
  lit += olFillCol * ( edge * away * olMix.w ) * ( 0.30 + c );        // cool edge, lower left
  return mix( c, lit, olAmount );
}`;

// Give a material the light. Call before any other onBeforeCompile is set on it, and chain that one after.
export function softLight(m) {
  m.onBeforeCompile = p => {
    Object.assign(p.uniforms, { olAmount: LIGHT.amount, olShade: LIGHT.shade, olKeyDir: LIGHT.keyDir, olFillDir: LIGHT.fillDir, olKeyCol: LIGHT.keyCol, olFillCol: LIGHT.fillCol, olMix: LIGHT.mix });
    // skinned pieces already carry a skinned normal in this shader; rigid ones get theirs here
    p.vertexShader = p.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOlN;')
      .replace('#include <begin_vertex>', '#ifndef USE_SKINNING\n  vec3 transformedNormal = normalMatrix * vec3( normal );\n#endif\n  vOlN = transformedNormal;\n#include <begin_vertex>');
    p.fragmentShader = p.fragmentShader.replace('#include <common>', '#include <common>' + FRAG_HEAD)
      .replace('#include <opaque_fragment>', 'outgoingLight = ochaLight( outgoingLight );\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'ocha-light:' + m.name;
  return m;
}

// Smooth normals for a packed mesh that was saved without any. Corners that sit
// on the same point share one normal, so picture seams do not show as creases.
export function addNormals(g) {
  if (!g || g.attributes.normal || !g.attributes.position) return;
  const pos = g.attributes.position, ix = g.index, n = pos.count, id = new Uint32Array(n), seen = new Map();
  let groups = 0;
  for (let i = 0; i < n; i++) {
    const key = pos.getX(i) + ',' + pos.getY(i) + ',' + pos.getZ(i);
    let j = seen.get(key); if (j === undefined) { j = groups++; seen.set(key, j); } id[i] = j;
  }
  const acc = new Float32Array(groups * 3), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
  const tris = ix ? ix.count : n;
  for (let t = 0; t < tris; t += 3) {
    const i0 = ix ? ix.getX(t) : t, i1 = ix ? ix.getX(t + 1) : t + 1, i2 = ix ? ix.getX(t + 2) : t + 2;
    a.fromBufferAttribute(pos, i0); b.fromBufferAttribute(pos, i1).sub(a); c.fromBufferAttribute(pos, i2).sub(a); b.cross(c);   // length = area, so big faces count more
    for (const i of [i0, i1, i2]) { const j = id[i] * 3; acc[j] += b.x; acc[j + 1] += b.y; acc[j + 2] += b.z; }
  }
  const out = new Int8Array(n * 4);
  for (let i = 0; i < n; i++) {
    const j = id[i] * 3, l = Math.hypot(acc[j], acc[j + 1], acc[j + 2]) || 1;
    out[i * 4] = Math.round(acc[j] / l * 127); out[i * 4 + 1] = Math.round(acc[j + 1] / l * 127); out[i * 4 + 2] = Math.round(acc[j + 2] / l * 127);
  }
  g.setAttribute('normal', new T.BufferAttribute(out, 4, true).setUsage(T.StaticDrawUsage));   // one byte an axis is plenty for a soft grade
}
