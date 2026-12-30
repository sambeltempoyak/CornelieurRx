// The fire of Persephone, the burgundy satin dress. No flame is added to her: the cloth itself looks as if it burns, softly. All of it is worked out anew for each picture, from the clock alone.
//   In the cloth     locks of glowing silk lie over one another, as feathers do, each dark at its root and bright along its edge. They belong to the cloth and stay where they are; they only waver and breathe.
//   At the hems      skirt and sleeves end in tongues of cloth, cut like flames, with a thin bright rim. They wave like ribbons.
//   The movement     slow folds of warm air lift the cloth at every point of the mesh, before her bones move it.
// Where the cloth is free, how far down it a place lies and how far from the hem are read from the outfit as it is, so its own file needs nothing new.
import * as T from '../../vendor/three/three.module.min.js';

const SHARED = `
uniform float fireTime; uniform vec4 fireOf;                                                        // how far the cloth moves in metres, how much it glows, how long the tongues are in metres, how much light falls on her
float fireCrest( float p ) { float x = fract( p ); return exp( - 9.0 * ( x - 0.45 ) * ( x - 0.45 ) ); }      // a fold of warm air under the cloth, 0 to 1`;
// burn: how free the cloth is, how far down it (1 = the hem), and its place in metres, across and up. fireHem: metres above the hem. fireSide: which way is out
const MOVE = `
  float fireFree = burn.x * burn.x * ( 3.0 - 2.0 * burn.x ), fireBay = 0.33 * sin( burn.z * 9.0 + 0.8 * sin( fireTime * 0.23 ) ) + 0.12 * sin( burn.z * 21.0 - fireTime * 0.6 );
  float fireH = fireCrest( burn.y * 1.1 + fireBay + fireTime * 0.27 ), fireEnd = fireFree * ( 1.0 - smoothstep( 0.0, 0.05 + 1.5 * fireOf.z, fireHem ) ), fireTurn = fireHem * 26.0 + fireTime * 3.1;
  vec3 fireMove = fireOf.x * fireFree * fireSide * ( fireH - 0.30 ) - vec3( 0.0, fireOf.z * fireEnd, 0.0 )
    + fireOf.z * fireEnd * fireEnd * ( fireSide * ( 0.35 + 0.42 * sin( fireTurn + burn.z * 17.0 ) ) + cross( vec3( 0.0, 1.0, 0.0 ), fireSide ) * 0.36 * sin( fireTurn * 0.8 + burn.z * 11.0 + 1.0 ) );
`;
const PASS = `
attribute vec4 burn; attribute float fireHem; varying vec4 vBurn; varying vec3 vFireAt; varying vec2 vFireH; uniform vec4 fireUnit;${SHARED}`;
const ON = `
varying vec4 vBurn; varying vec3 vFireAt; varying vec2 vFireH;${SHARED}
uniform sampler2D fireTile; uniform vec3 fireDeep, fireMid, fireHot, fireCore;
vec3 fireRamp( float h ) { vec3 c = mix( fireDeep, fireMid, smoothstep( 0.0, 0.42, h ) ); c = mix( c, fireHot, smoothstep( 0.40, 0.78, h ) ); return mix( c, fireCore, smoothstep( 0.78, 1.10, h ) ); }
float fireAcross() {                                                                                  // round a skirt the way across is an angle, in whole turns; where it starts again no seam may show
#ifdef FIRE_ROUND
  float a = atan( vFireAt.x, vFireAt.z + 0.03 ) / 6.2832, b = fract( a ); return ( fwidth( a ) <= fwidth( b ) + 1e-5 ? a : b ) + 0.55 * length( vFireAt.xz + vec2( 0.0, 0.03 ) );      // and a fold that stands away from her is a way across too
#else
  return vBurn.z * 1.15 + vFireAt.z * 0.5;
#endif
}
float fireSaw( float f ) { float w = max( fwidth( f ), 1e-4 ), x = fract( f ); return w > 0.6 ? 0.5 : x * ( 1.0 - smoothstep( 1.0 - max( 1.5 * w, 0.10 ), 1.0, x ) ); }      // slowly up, then a clean fall: one lock ends over the next
vec2 fireLocks( float u, float v ) {                                                                  // how bright (0 to 1) and how much there is of it here. The place is bent by one cloud, and what comes out is bent again (domain warping)
  vec2 slow = texture2D( fireTile, vec2( u * 1.0, v * 0.45 - fireTime * 0.012 ) ).rb - 0.5;
  float bend = 0.020 * sin( v * 34.0 + slow.x * 9.0 - fireTime * 1.15 ) + 0.007 * sin( v * 71.0 + slow.y * 14.0 - fireTime * 1.9 ) + 0.10 * slow.x;
  vec2 one = texture2D( fireTile, vec2( u * 3.0 + bend, v * 0.42 - fireTime * 0.014 ) ).rb - 0.5;
  float a = texture2D( fireTile, vec2( u * 6.0 + 1.9 * bend + 0.30 * one.x, v * 0.85 + 0.16 * one.y - fireTime * 0.022 ) ).r, b = texture2D( fireTile, vec2( u * 13.0 + 3.6 * bend + 0.45 * one.y + 0.3, v * 1.5 + 0.2 * one.x - fireTime * 0.04 ) ).b;
  float big = fireSaw( a * 2.6 + 0.5 * b + fireTime * 0.05 ), small = fireSaw( b * 2.6 + 0.9 * a - fireTime * 0.04 ), much = smoothstep( 0.26, 0.74, 0.5 + 1.0 * slow.y + 0.7 * one.x + 0.10 * sin( fireTime * 0.7 + slow.x * 12.0 ) );
  return vec2( 0.52 * big * big + 0.26 * small * small * ( 0.3 + 0.7 * big ) + 0.34 * smoothstep( 0.72, 0.98, big ), much );
}
float fireCut( float u, float d ) {                                                                   // above 0 there is cloth: tongues that end in points, of many lengths; d: metres from the lowest tip
  float s = d / max( fireOf.z, 1e-3 ), n = texture2D( fireTile, vec2( u * 2.0, 0.37 + d * 0.8 ) ).r - 0.5, x = u * 18.0 + n * 0.9 + 0.20 * sin( s * 3.4 + fireTime * 2.0 + n * 7.0 );
  float c = abs( fract( x ) - 0.5 ) * 2.0, l = fract( sin( floor( x ) * 12.9898 + 4.0 ) * 437.585 );
  return min( 1.0, sqrt( max( s - 0.25 - 0.8 * l, 0.0 ) / 1.15 ) - c * 0.86 - 0.10 + 1.2 * smoothstep( 1.6, 2.5, s ) );
}
float fireHeat( float u, out float edge ) {
  vec2 k = fireLocks( u, vFireAt.y ); float down = smoothstep( 0.0, 1.0, vBurn.y ), cut = vFireH.y < 2.9 * fireOf.z ? fireCut( u, vFireH.y ) : 1.0; edge = cut;
  float h = 0.05 + k.x * mix( 0.62, 1.12, k.y ) * mix( 0.62, 1.0, down ) + 0.16 * down + 0.10 * ( vFireH.x - 0.3 ) * vBurn.x;
  return h + 0.55 * ( 1.0 - smoothstep( 0.0, 0.20, cut ) ) + 0.22 * ( 1.0 - smoothstep( 0.0, 2.6, vFireH.y / max( fireOf.z, 1e-3 ) ) );
}`;

/* The pattern under it all, made once by code and laid side by side without a seam: two soft clouds, red and blue. */
let tile = null;
function pattern(S = 256) {
  if (tile) return tile; let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, d = new Uint8Array(S * S * 4), soft = t => t * t * t * (t * (t * 6 - 15) + 10);
  const noise = (nx, ny) => { const g = Float32Array.from({ length: nx * ny }, () => rnd() * Math.PI * 2), at = (i, j, x, y) => { const a = g[((j % ny + ny) % ny) * nx + (i % nx + nx) % nx]; return Math.cos(a) * x + Math.sin(a) * y; };
    return (x, y) => { x *= nx; y *= ny; const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = soft(u), t = soft(v); return (at(i, j, u, v) * (1 - s) + at(i + 1, j, u - 1, v) * s) * (1 - t) + (at(i, j + 1, u, v - 1) * (1 - s) + at(i + 1, j + 1, u - 1, v - 1) * s) * t; }; };
  const a = noise(4, 4), b = noise(9, 9), c = noise(5, 5), e = noise(11, 11), put = v => 255 * Math.min(1, Math.max(0, v));
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const x = i / S, y = j / S, k = (j * S + i) * 4; d[k] = put(0.5 + 0.8 * a(x, y) + 0.28 * b(x, y)); d[k + 1] = 0; d[k + 2] = put(0.5 + 0.8 * c(x, y) + 0.28 * e(x, y)); d[k + 3] = 255; }
  tile = new T.DataTexture(d, S, S); tile.wrapS = tile.wrapT = T.RepeatWrapping; tile.magFilter = T.LinearFilter; tile.minFilter = T.LinearMipmapLinearFilter; tile.generateMipmaps = true; tile.anisotropy = 4; tile.needsUpdate = true; return tile;
}

const four = (a, i, e) => (e ? e === 1 ? a.getY(i) : e === 2 ? a.getZ(i) : a.getW(i) : a.getX(i));
/* How free each point of a mesh is and how far down its cloth it lies, from the bones it hangs on (`burn`), and how far above the hem (`fireHem`). net: the outfit's net entry; thin: a sleeve, else a skirt */
export function burning(o, net, thin) {
  const G = o.geometry.attributes, n = G.position.count, a = new Float32Array(n * 4), h = new Float32Array(n).fill(9), parts = net.parts || [net], rows = new Map(); let at = 0;
  for (const p of parts) { for (let i = 0; i < p.s * p.r; i++) rows.set('net_' + String(at + i).padStart(3, '0'), Math.floor(i / p.s) / (p.r - 1)); at += p.s * p.r; }
  const row = o.skeleton.bones.map(b => rows.has(b.name) ? rows.get(b.name) : -1), J = G.skinIndex, W = G.skinWeight, s = o.scale.x, P = G.position;
  for (let i = 0; i < n; i++) { let free = 0, down = 0, held = 0; for (let e = 0; e < 4; e++) { const w = four(W, i, e), r = row[four(J, i, e)]; if (r >= 0) { free += w * r; down += w * r; held += w; } }
    a[i * 4] = free; a[i * 4 + 1] = held > 0.02 ? down / Math.max(held, 0.3) : 0; a[i * 4 + 2] = P.getX(i) * s + o.position.x; a[i * 4 + 3] = P.getY(i) * s + o.position.y; }
  // the hem: the lowest cloth in each direction round a skirt, or at each place along a sleeve
  const N = thin ? 80 : 96, low = new Float32Array(N).fill(9), z = i => P.getZ(i) * s + o.position.z + 0.03, bin = i => thin ? (a[i * 4 + 2] / 2 + 0.5) * N : (Math.atan2(a[i * 4 + 2], z(i)) / 6.2832 + 0.5) * N, wrap = k => thin ? Math.max(0, Math.min(N - 1, k)) : (k % N + N) % N;
  for (let i = 0; i < n; i++) if (a[i * 4] > 0.3) { const k = wrap(Math.floor(bin(i))); low[k] = Math.min(low[k], a[i * 4 + 3]); }
  const even = low.map((v, k) => { let t = 0, c = 0; for (let d = -2; d <= 2; d++) { const x = low[wrap(k + d)]; if (x < 9) { const w = 3 - Math.abs(d); t += w * x; c += w; } } return c ? t / c : 9; });
  for (let i = 0; i < n; i++) if (a[i * 4] > 0.05) { const f = bin(i) - 0.5, k = Math.floor(f), x = even[wrap(k)], y = even[wrap(k + 1)], l = x > 8 ? y : y > 8 ? x : x + (y - x) * (f - k); if (l < 8) h[i] = Math.max(0, a[i * 4 + 3] - l); }
  o.geometry.setAttribute('fireHem', new T.BufferAttribute(h, 1)); const b = new T.BufferAttribute(a, 4); o.geometry.setAttribute('burn', b); return b;
}

/* f: the outfit's entry, with `fire: { wave, much, flames, light }`. Call ignite() once per outfit, then lay(mesh, thin) on each of its meshes after every other material change. */
export function ignite(f) {
  const { wave = 0.055, much = 1, flames = 1, light = 1 } = f.fire, u = { fireTime: { value: 0 }, fireOf: { value: new T.Vector4(wave * 0.6, much, 0.055 * flames, light) }, fireTile: { value: pattern() }, fireDeep: { value: new T.Color() }, fireMid: { value: new T.Color() }, fireHot: { value: new T.Color() }, fireCore: { value: new T.Color() } };
  const sideOf = thin => thin ? 'vec3 fireSide = vec3( 0.0, 0.0, 1.0 );' : 'vec3 fireSide = normalize( vec3( vFireAt.x, 0.0, vFireAt.z + 0.03 ) + 1e-4 );';      // a sleeve swings to and fro, a skirt out and in; both faces of a thick edge go the same way
  function lay(o, thin) {
    if (!o.isSkinnedMesh) return; burning(o, f.net, thin); const m = o.material, unit = { value: new T.Vector4(o.position.x, o.position.y, o.position.z, o.scale.x) }, before = m.onBeforeCompile, key = m.customProgramCacheKey();
    m.customProgramCacheKey = () => key + ':fire' + (thin ? 1 : 0);
    m.onBeforeCompile = p => {
      before(p); Object.assign(p.uniforms, u, { fireUnit: unit });
      p.vertexShader = p.vertexShader.replace('#include <common>', '#include <common>' + PASS)
        .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n  vBurn = burn; vFireAt = position * fireUnit.w + fireUnit.xyz; ${sideOf(thin)}${MOVE}\n  vFireH = vec2( fireH, fireHem );`)
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed += fireMove / fireUnit.w;');
      p.fragmentShader = p.fragmentShader.replace('#include <common>', (thin ? '' : '#define FIRE_ROUND\n') + '#include <common>' + ON)
        .replace('#include <map_fragment>', '#include <map_fragment>\n  vec3 firePaint = texture2D( map, vMapUv ).rgb;')
        .replace('#include <opaque_fragment>', thin ? `
  { float cut, h = fireHeat( fireAcross(), cut ), on = smoothstep( 0.0, 0.5, vBurn.y + 0.25 * h ) * fireOf.y; outgoingLight = mix( outgoingLight, fireRamp( h ), on );
    // lower down the darker cloth thins away, as if it had burnt
    diffuseColor.a = max( diffuseColor.a, on * mix( 0.45, 0.92, smoothstep( 0.1, 0.6, h ) ) ) * smoothstep( 0.0, 0.16, cut ) * mix( 1.0, smoothstep( 0.06, 0.40, h ), 0.85 * smoothstep( 0.35, 0.95, vBurn.y ) ); if ( diffuseColor.a < 0.02 ) discard; }
#include <opaque_fragment>` : `
  { float top = max( firePaint.r, 0.02 ), red = 1.0 - smoothstep( 0.20, 0.36, firePaint.g / top ), cut, h = fireHeat( fireAcross(), cut ), lum = dot( outgoingLight, vec3( 0.30, 0.59, 0.11 ) );      // what is painted red burns; skin and gold do not
    if ( cut < 0.0 ) discard;
    outgoingLight = mix( outgoingLight, fireRamp( h ) * ( 0.62 + 0.55 * smoothstep( 0.0, 0.11, lum ) ), red * fireOf.y );
    outgoingLight *= 1.0 + fireOf.w * ( 1.0 - red ) * 0.12 * smoothstep( 1.12, 0.62, vFireAt.y ) * smoothstep( 0.02, 0.45, vFireAt.y ) * fireMid; }
#include <opaque_fragment>`);
    };
  }
  // the tailor's colours: the main cloth's colour is the colour of the glow, the second one its bright edges
  const colour = (main, second) => {
    const set = (k, hex) => u[k].value.set(hex); set('fireDeep', '#5c0713'); set('fireMid', '#bd1c0a'); set('fireHot', '#f0640f'); set('fireCore', '#ffbe55');
    const see = T.SRGBColorSpace, put = (k, h, sat, l) => u[k].value.setHSL(h, Math.min(1, sat), Math.min(0.94, l), see);      // light and dark as the eye sees them: in three's own measure a deep green counts as black
    if (main) { const h = new T.Color(main).getHSL({}, see); if (h.l > 0.12) { put('fireDeep', h.h, h.s, h.l * 0.42); put('fireMid', h.h, h.s * 1.15, Math.min(0.80, Math.max(0.34, h.l))); put('fireHot', h.h, h.s * 1.2, Math.min(0.90, Math.max(0.56, h.l * 1.2))); put('fireCore', h.h, h.s * 1.2, Math.max(0.84, h.l)); } else { set('fireDeep', '#160d1c'); set('fireMid', '#5b2a86'); set('fireHot', '#c48cff'); set('fireCore', '#f4e8ff'); } }
    if (second) { const h = new T.Color(second).getHSL({}, see); put('fireHot', h.h, h.s * 1.2, Math.min(0.84, Math.max(0.56, h.l))); put('fireCore', h.h, h.s, 0.88); }
  };
  colour(); return { uniforms: u, net: f.net, lay, colour, tick(t) { u.fireTime.value = t; } };
}
