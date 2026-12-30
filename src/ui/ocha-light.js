// A soft light laid over Ocha's baked pictures.
// Her cloth, skin and hair keep every fold and shadow from the ray-traced
// bake; this only grades them by which way each surface faces the screen:
//  - a pink-orange key from the top right, with a thin warm edge,
//  - a purple bounce from the lower left, laid on like a soft-light layer.
// Both colours are gradients across the screen (rose to apricot, violet to orchid).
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
  // each colour is a gradient, so the light never sits flat on her:
  keyCol: { value: new T.Color(1.0, 0.74, 0.76) },       // key, high on her: rose pink
  keyCol2: { value: new T.Color(1.0, 0.80, 0.52) },      // key, lower down: apricot orange
  fillCol: { value: new T.Color(0.62, 0.50, 1.0) },      // bounce, deep in the lower left: violet
  fillCol2: { value: new T.Color(0.90, 0.60, 0.96) },    // bounce, as it climbs: orchid
  // key lift, key edge, fill tint, fill edge, shade on the side away from the key
  mix: { value: new T.Vector4(0.55, 0.20, 0.80, 0.07) },
  shade: { value: 0.14 },
};

// The richer light of a laptop (ocha-rays.js) puts its questions in here while it is on; on every other device this stays empty.
export const RAYS = { on: null, trial: false };

const KEY = 'crx-light';
try { if (localStorage.getItem(KEY) === '0') LIGHT.amount.value = 0; } catch (e) { /* no storage: stay on */ }
export function lightOn(v) {
  if (v !== undefined) { LIGHT.amount.value = +v;   // true or 1 = soft, a larger number = stronger, false or 0 = off
    try { localStorage.setItem(KEY, v ? '1' : '0'); } catch (e) { /* fine */ } }
  return LIGHT.amount.value > 0;
}

const FRAG_HEAD = `
uniform float olAmount, olShade; uniform vec3 olKeyDir, olFillDir, olKeyCol, olKeyCol2, olFillCol, olFillCol2; uniform vec4 olMix;
varying vec3 vOlN; varying vec2 vOlP;
vec3 olSoft( vec3 a, vec3 b ) { return ( 1.0 - 2.0 * b ) * a * a + 2.0 * b * a; }   // the "soft light" layer blend
vec3 ochaLight( vec3 c ) {
  vec3 n = normalize( vOlN ); if ( ! gl_FrontFacing ) n = -n;
  float k = smoothstep( -0.25, 1.0, dot( n, olKeyDir ) );            // wrapped, so it never cuts a hard line
  float f = smoothstep( -0.10, 1.0, dot( n, olFillDir ) );
  #ifdef OCHA_RAYS
    k *= 1.0 - 0.7 * rtShade;      // where her arm keeps the lamp off, there is no warm light either
  #endif
  float edge = 1.0 - clamp( n.z, 0.0, 1.0 ); edge *= edge * edge;    // surfaces turning away from the player
  // where on the screen this pixel is: 1 at the top right, 0 at the lower left
  float up = clamp( 0.5 + 0.42 * vOlP.y + 0.20 * vOlP.x + 0.22 * n.y, 0.0, 1.0 );
  vec3 keyC = mix( olKeyCol2, olKeyCol, smoothstep( 0.15, 0.85, up ) );
  vec3 fillC = mix( olFillCol, olFillCol2, smoothstep( 0.10, 0.75, up ) );
  float away = ( 1.0 - k ) * f * ( 0.35 + 1.25 * ( 1.0 - up ) * ( 1.0 - up ) );   // the bounce is strongest low and left, and fades as it climbs
  // indirect light shows in the shadows, not on what is already bright: it follows the dark of her own picture
  float dark = 1.0 - smoothstep( 0.18, 0.90, dot( c, vec3( 0.30, 0.59, 0.11 ) ) );
  away = min( away * olMix.z * ( 0.22 + 0.78 * dark ), 1.0 );
  vec3 lit = c * ( 1.0 - olShade * ( 1.0 - k ) * ( 1.0 - 0.5 * f ) );  // a little less light away from the key
  // the bounce as two layers: a light multiply so white cloth takes the colour, then soft light, which bites the mid tones and leaves black and white alone
  lit *= mix( vec3( 1.0 ), fillC, away * 0.30 );
  lit = mix( lit, olSoft( lit, fillC ), away );
  // the key the same way: strongest high and right, fading down her; a light multiply for white cloth, soft light for the mid tones, then a screen layer for the glow
  float near = min( k * ( 0.40 + 1.10 * up * up ) * olMix.x * 1.2, 1.0 );
  lit *= mix( vec3( 1.0 ), keyC, near * 0.50 );
  lit = mix( lit, olSoft( lit, keyC ), near );
  lit = 1.0 - ( 1.0 - lit ) * ( 1.0 - keyC * lit * ( near * k * 0.16 ) );   // screen, by her own tone: lifts without burning out, and black stays black
  lit += keyC * ( edge * near * olMix.y ) * ( 0.06 + c );       // warm edge, top right
  lit += fillC * ( edge * away * olMix.w ) * ( 0.08 + c );            // cool edge, lower left
  return mix( c, lit, olAmount );
}`;

// Give a material the light. Call before any other onBeforeCompile is set on it, and chain that one after.
export function softLight(m) {
  m.userData.soft = true;
  m.onBeforeCompile = p => {
    Object.assign(p.uniforms, { olAmount: LIGHT.amount, olShade: LIGHT.shade, olKeyDir: LIGHT.keyDir, olFillDir: LIGHT.fillDir, olKeyCol: LIGHT.keyCol, olKeyCol2: LIGHT.keyCol2, olFillCol: LIGHT.fillCol, olFillCol2: LIGHT.fillCol2, olMix: LIGHT.mix });
    // skinned pieces already carry a skinned normal in this shader; rigid ones get theirs here
    p.vertexShader = p.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOlN; varying vec2 vOlP;')
      .replace('#include <project_vertex>', '#include <project_vertex>\n  vOlP = gl_Position.xy / gl_Position.w;')
      .replace('#include <begin_vertex>', '#ifndef USE_SKINNING\n  vec3 transformedNormal = normalMatrix * vec3( normal );\n#endif\n  vOlN = transformedNormal;\n#include <begin_vertex>');
    p.fragmentShader = p.fragmentShader.replace('#include <common>', '#include <common>' + FRAG_HEAD)
      .replace('#include <opaque_fragment>', 'outgoingLight = ochaLight( outgoingLight );\n#include <opaque_fragment>');
    const r = (RAYS.trial || (m.defines && m.defines.OCHA_RAYS)) && RAYS.on; if (!r) return;
    Object.assign(p.uniforms, r.uniforms, { rtRest: m.userData.rest });
    p.vertexShader = p.vertexShader.replace('#include <common>', '#include <common>' + r.vert).replace('#include <project_vertex>', '#include <project_vertex>' + r.at);
    p.fragmentShader = p.fragmentShader.replace('varying vec3 vOlN; varying vec2 vOlP;', 'varying vec3 vOlN; varying vec2 vOlP;' + r.frag).replace('void main() {', 'void main() {\n  if ( rtOn < - 0.5 ) { gl_FragColor = vec4( 0.0 ); return; }')
      .replace('outgoingLight = ochaLight( outgoingLight );', 'rtAsk( normalize( vOlN ) * ( gl_FrontFacing ? 1.0 : - 1.0 ) ); outgoingLight = rtLay( outgoingLight );\noutgoingLight = ochaLight( outgoingLight );');
  };
  m.customProgramCacheKey = () => 'ocha-light:' + m.name;
  return m;
}

// Smooth normals for a packed mesh that was saved without any. Corners that sit
// on the same point share one normal, so picture seams do not show as creases.
// Thin cloth may be there twice, once facing out and once in: of such a pair only
// the side away from her middle counts, or the two would cancel each other.
export function addNormals(g) {
  if (!g || g.attributes.normal || !g.attributes.position) return;
  const pos = g.attributes.position, ix = g.index, n = pos.count, id = new Uint32Array(n), seen = new Map();
  let groups = 0;
  for (let i = 0; i < n; i++) {
    const key = pos.getX(i) + ',' + pos.getY(i) + ',' + pos.getZ(i);
    let j = seen.get(key); if (j === undefined) { j = groups++; seen.set(key, j); } id[i] = j;
  }
  const acc = new Float32Array(groups * 3), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
  const tris = ix ? ix.count : n, faces = new Set(), key = (i, j, k) => i < j && i < k ? (i * groups + j) * groups + k : j < k ? (j * groups + k) * groups + i : (k * groups + i) * groups + j;
  const corners = t => (ix ? [ix.getX(t), ix.getX(t + 1), ix.getX(t + 2)] : [t, t + 1, t + 2]);
  for (let t = 0; t < tris; t += 3) { const [i, j, k] = corners(t); faces.add(key(id[i], id[j], id[k])); }
  g.computeBoundingBox(); const mid = g.boundingBox.getCenter(new T.Vector3());
  for (let t = 0; t < tris; t += 3) {
    const f = corners(t), [i0, i1, i2] = f;
    a.fromBufferAttribute(pos, i0); b.fromBufferAttribute(pos, i1).sub(a); c.fromBufferAttribute(pos, i2).sub(a); b.cross(c);   // length = area, so big faces count more
    if (faces.has(key(id[i0], id[i2], id[i1])) && b.x * (a.x - mid.x) + b.z * (a.z - mid.z) < 0) continue;
    for (const i of f) { const j = id[i] * 3; acc[j] += b.x; acc[j + 1] += b.y; acc[j + 2] += b.z; }
  }
  const out = new Int8Array(n * 4);
  for (let i = 0; i < n; i++) {
    const j = id[i] * 3, l = Math.hypot(acc[j], acc[j + 1], acc[j + 2]) || 1;
    out[i * 4] = Math.round(acc[j] / l * 127); out[i * 4 + 1] = Math.round(acc[j + 1] / l * 127); out[i * 4 + 2] = Math.round(acc[j + 2] / l * 127);
  }
  g.setAttribute('normal', new T.BufferAttribute(out, 4, true).setUsage(T.StaticDrawUsage));   // one byte an axis is plenty for a soft grade
}
