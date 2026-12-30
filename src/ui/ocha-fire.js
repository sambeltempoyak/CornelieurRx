// The fire of Persephone, the burgundy satin dress: she burns as a sheet of paper does. Thin glowing lines eat their way down the satin and the sheer sleeves, from the neckline to the hems; before and behind them the cloth is as it was painted.
// All of it is worked out anew for each picture, from the clock and from a cloud pattern made by code; there is no picture of fire.
//   The line         a white-hot thread with a narrow orange glow, ragged as paper burns. In front of it the cloth browns for a finger's breadth, behind it lies a little char with a few embers, and then the satin is whole again.
//   Its way          each line has a slant and an edge of its own, creeps on in some places and hangs back in others, and little holes begin to burn in front of it and run into it; no two are alike.
//   The aura         plasma streams off satin and sleeves, soft and thin everywhere, and flares where a line is burning, so that a bright band of it goes down her with the line.
//   Around her       small embers come off the burning cloth and float up round her like fireflies, each on a way of its own; when she walks they are left behind a little.
//   The movement     hot air rolls the free cloth outwards by up to six centimetres where a line passes, as the waves do in the ocean gown, and the satin's sheen rolls with it; then it falls back into its own folds. Nothing is cut off, nothing is made longer.
// Only cloth burns: her skin and the gold stay as they are.
import * as T from '../../vendor/three/three.module.min.js';

const SHARED = `
uniform float fireTime; uniform vec4 fireOf;                                                        // how far the cloth lifts in metres, how strongly it burns, how fast in metres a second, how much light falls beside it
const float FIRE_GAP = 0.56;                                                                          // one line follows the other at this distance
float fireSeed( float k ) { return fract( ( floor( fireTime * fireOf.z / FIRE_GAP ) - k ) * 0.618034 ) * 6.2832; }
float fireLine( float k, vec3 at ) {                                                                  // metres since line k went over this place on its way down; below 0 it has still to come
  float s = fireSeed( k );
#ifdef FIRE_SLEEVE
  float a = at.x * 5.0;
#else
  float a = atan( at.x, at.z + 0.03 );
#endif
  return at.y - 1.44 + ( fract( fireTime * fireOf.z / FIRE_GAP ) + k ) * FIRE_GAP + 0.080 * sin( a + s ) + 0.040 * sin( 2.0 * a + 2.7 * s + 0.9 * fireTime ) + 0.020 * sin( 5.0 * a + 5.1 * s - 1.6 * fireTime );
}`;
// fireRoll: the swell that goes with a line, a long back and a steep front, and how steep it is there
const MOVE = `
  vec2 fireRoll = vec2( 0.0 ); for ( int i = 0; i < 2; i ++ ) { float d = fireLine( float( i ), vFireAt ), w = d > 0.0 ? 0.13 : 0.055, h = exp( - d * d / ( w * w ) ); fireRoll += vec2( h, - 2.0 * d / ( w * w ) * h ); }
  float fireFree = burn * burn * ( 3.0 - 2.0 * burn ) * fireOf.x;
#ifdef FIRE_SLEEVE
  vec3 fireSide = vec3( 0.0, 0.0, sin( vFireAt.x * 9.0 + 0.8 * fireTime ) );
#else
  vec3 fireSide = normalize( vec3( vFireAt.x, 0.0, vFireAt.z + 0.03 ) + 1e-4 ) + vec3( 0.0, 0.15, 0.0 ); fireSide *= 1.0 - 0.65 * smoothstep( 0.55, 0.95, abs( fireSide.x ) );      // less at her sides, where her hands hang
#endif
  fireSide += 0.25 * cross( vec3( 0.0, 1.0, 0.0 ), fireSide ) * sin( vFireAt.y * 14.0 + 2.2 * fireTime );
  vec3 fireMove = fireFree * fireSide * ( fireRoll.x + 0.12 * sin( vFireAt.y * 17.0 + 2.4 * fireTime + 7.0 * vFireAt.x ) );
`;
const PASS = `
attribute float burn; varying vec3 vFireAt; uniform vec4 fireUnit;${SHARED}`;
const ON = `
varying vec3 vFireAt;${SHARED}
uniform sampler2D fireTile; uniform vec3 fireHot, fireCore;

#ifdef FIRE_SLEEVE
#define FIRE_TORN 0.13
#else
#define FIRE_TORN 0.24
#endif
float fireAcross() {                                                                                  // the way round her in whole turns; where it starts again no seam may show, and a fold that stands away from her is a way across too
  
#ifdef FIRE_SLEEVE
  return vFireAt.x * 1.15 + vFireAt.z * 0.5;
#else
  float a = atan( vFireAt.x, vFireAt.z + 0.03 ) / 6.2832, b = fract( a ); return ( fwidth( a ) <= fwidth( b ) + 1e-5 ? a : b ) + 0.55 * length( vFireAt.xz + vec2( 0.0, 0.03 ) );
#endif
}
vec4 fireBurn( float u, float v ) {                                                                   // the thread, its glow, the char, the light it throws
  vec4 sum = vec4( 0.0 );
  for ( int i = 0; i < 2; i ++ ) {
    float k = float( i ), s = fireSeed( k ), far = fireLine( k, vFireAt );
    vec2 big = texture2D( fireTile, vec2( u * 3.0 + s, v * 1.3 + 1.7 * s + 0.035 * fireTime ) ).rb - 0.5, small = texture2D( fireTile, vec2( u * 11.0 + 2.3 * s, v * 4.6 + s ) ).rb - 0.5, fine = texture2D( fireTile, vec2( u * 31.0 + s, v * 14.0 ) ).rb - 0.5;
    float d = far + FIRE_TORN * big.x - 0.075 * abs( small.x ) + 0.018 * small.y + 0.014 * fine.x, px = min( fwidth( d ), 0.02 ), w = 0.0034 + 0.0024 * small.x + 0.6 * px, after = max( d, 0.0 ), before = max( - d, 0.0 );
    float live = 0.72 + 0.28 * sin( fireTime * 9.0 + 14.0 * big.y + 8.0 * small.x );                      // the draught in the glow
    sum.x = max( sum.x, exp( - d * d / ( w * w ) ) * ( 0.75 + 0.25 * live ) );
    float ember = smoothstep( -0.02, 0.42, small.y + 0.9 * fine.y + 0.06 * sin( fireTime * 3.0 + 9.0 * big.x ) ) * step( 0.0, d ) * exp( - after / 0.045 );
    sum.y = max( sum.y, max( exp( - after / 0.014 - before / 0.008 ) * live, 0.70 * ember ) );
    sum.z = max( sum.z, 0.92 * smoothstep( -0.002, 0.004, d ) * exp( - after * after / 0.0036 ) + 0.60 * smoothstep( -0.026, 0.0, d ) * step( d, 0.0 ) );
    sum.w = max( sum.w, exp( - far * far / 0.012 ) );
  }
  return sum;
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

/* How free each point of a mesh is, from the bones it hangs on (`burn`): 0 on her body, 1 at the hem. net: the outfit's net entry */
export function burning(o, net) {
  const { skinIndex: J, skinWeight: W, position: P } = o.geometry.attributes, a = new Float32Array(P.count), rows = new Map(); let at = 0;
  for (const p of net.parts || [net]) { for (let i = 0; i < p.s * p.r; i++) rows.set('net_' + String(at + i).padStart(3, '0'), Math.floor(i / p.s) / (p.r - 1)); at += p.s * p.r; }
  const row = o.skeleton.bones.map(b => rows.get(b.name) || 0);
  for (let i = 0; i < P.count; i++) a[i] = W.getX(i) * row[J.getX(i)] + W.getY(i) * row[J.getY(i)] + W.getZ(i) * row[J.getZ(i)] + W.getW(i) * row[J.getW(i)];
  const b = new T.BufferAttribute(a, 1); o.geometry.setAttribute('burn', b); return b;
}

/* The embers round her: little squares that face the player, one draw, nothing to download. They live round `heart`, which follows her hips a little late. */
const EMBERS = 110;
function swarm(u) {
  let seed = 23; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, N = EMBERS, g = new T.BufferGeometry(), luck = Array.from({ length: N * 4 }, rnd), four = (k, f) => new T.BufferAttribute(Float32Array.from({ length: N * 4 * k }, (_, i) => f(i / (4 * k) | 0, (i / k | 0) % 4, i % k)), k);
  g.setAttribute('position', four(3, () => 0)); g.setAttribute('luck', four(4, (d, c, e) => luck[d * 4 + e])); g.setAttribute('corner', four(2, (d, c, e) => ((e ? c > 1 : c === 1 || c === 2) ? 1 : -1))); g.setIndex(Array.from({ length: N * 6 }, (_, i) => [0, 1, 2, 0, 2, 3][i % 6] + 4 * (i / 6 | 0)));
  const m = new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: `
attribute vec4 luck; attribute vec2 corner; uniform float fireTime; uniform vec3 fireHeart; varying vec2 vC; varying vec3 vL;
void main() {
  float turn = fireTime * mix( 0.20, 0.34, luck.y ) + luck.x, age = fract( turn ), own = fract( luck.z * 7.0 + floor( turn ) * 0.618034 ), a = 6.2832 * own + ( luck.w - 0.5 ) * 2.4 * age + 0.30 * sin( fireTime * 1.3 + 20.0 * luck.x );
  float out1 = 0.17 + 0.10 * luck.w + 0.24 * age * ( 0.4 + luck.z ) + 0.03 * sin( fireTime * 2.1 + 30.0 * luck.y );
  vec3 at = fireHeart + vec3( out1 * sin( a ), -0.42 + 0.30 * luck.z + 0.72 * age * ( 0.65 + 0.5 * luck.y ) + 0.025 * sin( fireTime * 1.7 + 40.0 * luck.w ), out1 * cos( a ) );
  float blink = 0.55 + 0.45 * sin( fireTime * ( 3.0 + 5.0 * luck.y ) + 50.0 * luck.x ); vL = vec3( smoothstep( 0.0, 0.10, age ) * ( 1.0 - smoothstep( 0.62, 1.0, age ) ), blink, age );
  vec4 mvPosition = modelViewMatrix * vec4( at, 1.0 ); mvPosition.xy += corner * mix( 0.013, 0.034, luck.z * luck.z ) * ( 1.0 - 0.45 * age ) * ( 0.8 + 0.2 * blink ); vC = corner; gl_Position = projectionMatrix * mvPosition;
}`, fragmentShader: `uniform vec3 fireHot, fireCore; varying vec2 vC; varying vec3 vL;
void main() {
  float r = length( vC ); if ( r > 1.0 ) discard; float heart = 1.0 - smoothstep( 0.20, 0.36, r ), halo = pow( 1.0 - r, 2.2 );
  gl_FragColor = vec4( mix( fireHot, mix( fireCore, fireHot, 0.7 * vL.z ), heart ), vL.x * max( heart * ( 0.55 + 0.45 * vL.y ), halo * ( 0.50 + 0.45 * vL.y ) ) );
#include <colorspace_fragment>
}` });
  const d = new T.Mesh(g, m); d.name = 'embers'; d.frustumCulled = false; d.renderOrder = 6; d.raycast = () => {}; return d;
}

/* The aura: soft tufts of light that hang on points of the cloth and stretch away from it. They are drawn a little behind her, so that they stand round her outline and never lie over the dress.
   One draw for the satin and one for the sleeves; the threads in it come from the same cloud pattern as the burning. */
const TUFTS = 150;
function aura(o, u, unit, thin) {
  const G = o.geometry.attributes, P = G.position, part = (a, i, e) => (e ? e === 1 ? a.getY(i) : e === 2 ? a.getZ(i) : a.getW(i) : a.getX(i)), name = o.skeleton.bones.map(b => b.name), ok = []; if (!G.normal) return null;
  for (let i = 0; i < P.count; i++) { let k = 0; for (let e = 1; e < 4; e++) if (part(G.skinWeight, i, e) > part(G.skinWeight, i, k)) k = e; if ((thin || /^net_|Hips$|Spine\d?$/.test(name[part(G.skinIndex, i, k)])) && P.getY(i) * o.scale.x + o.position.y < 1.36) ok.push(i); }
  if (!ok.length) return null; let seed = thin ? 31 : 17; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // spread evenly: of a few places tried by chance, the one farthest from those there are already
  const at = [], far = (i, j) => (P.getX(i) - P.getX(j)) ** 2 + (P.getY(i) - P.getY(j)) ** 2 + (P.getZ(i) - P.getZ(j)) ** 2;
  for (let n = 0; n < TUFTS; n++) { let best = ok[ok.length * rnd() | 0], d = -1; for (let q = 0; q < 6; q++) { const i = ok[ok.length * rnd() | 0]; let m = 9e9; for (const j of at) m = Math.min(m, far(i, j)); if (m > d) { d = m; best = i; } } at.push(best); }
  const N = TUFTS, g = new T.BufferGeometry(), luck = at.map(() => [rnd(), rnd()]), four = (k, f, A = Float32Array) => new T.BufferAttribute(A.from({ length: N * 4 * k }, (_, i) => f(i / (4 * k) | 0, (i / k | 0) % 4, i % k)), k);
  g.setAttribute('position', four(3, (d, c, e) => part(P, at[d], e))); g.setAttribute('normal', four(3, (d, c, e) => part(G.normal, at[d], e))); g.setAttribute('skinIndex', four(4, (d, c, e) => part(G.skinIndex, at[d], e), Uint16Array)); g.setAttribute('skinWeight', four(4, (d, c, e) => part(G.skinWeight, at[d], e)));
  g.setAttribute('luck', four(2, (d, c, e) => luck[d][e])); g.setAttribute('corner', four(2, (d, c, e) => ((e ? c > 1 : c === 1 || c === 2) ? 1 : -1))); g.setIndex(Array.from({ length: N * 6 }, (_, i) => [0, 1, 2, 0, 2, 3][i % 6] + 4 * (i / 6 | 0)));
  const m = new T.ShaderMaterial({ uniforms: { ...u, fireUnit: unit }, transparent: true, depthWrite: false, vertexShader: `${thin ? '#define FIRE_SLEEVE\n' : ''}#include <common>
#include <skinning_pars_vertex>
attribute vec2 luck, corner; uniform vec4 fireUnit; varying vec2 vC, vP; varying float vA, vHot;${SHARED}
void main() {
  vec3 vFireAt = position * fireUnit.w + fireUnit.xyz, objectNormal = normal, transformed = position; float near = 0.0;
  for ( int i = 0; i < 2; i ++ ) { float d = fireLine( float( i ), vFireAt ), w = d > 0.0 ? 0.15 : 0.06; near = max( near, exp( - d * d / ( w * w ) ) ); }
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  vec4 mvPosition = modelViewMatrix * vec4( transformed, 1.0 ); vec3 n = normalize( normalMatrix * objectNormal );
  float breath = 0.5 + 0.5 * sin( fireTime * ( 1.1 + luck.x ) + 40.0 * luck.y ), high = ${thin ? '0.0' : 'smoothstep( 0.92, 1.10, vFireAt.y )'}, long1 = mix( 0.060, 0.135, near ) * ( 1.0 - 0.38 * high ) * ( 0.8 + 0.4 * luck.x ) * ( 0.88 + 0.24 * breath ), wide = long1 * 0.72;
  vec2 way = normalize( n.xy + vec2( 0.0, 0.45 ) + 1e-4 ), side = vec2( way.y, - way.x );                            // away from the cloth, and up a little as heat goes
  float seen = step( n.z, 0.80 ); vHot = near; vA = fireOf.w * mix( 0.15, 0.60, near ) * ( 1.0 - 0.45 * high ) * ( 0.75 + 0.25 * breath );
  mvPosition.xy += seen * ( way * ( corner.y * long1 + 0.45 * long1 ) + side * corner.x * wide ); mvPosition.z -= ${thin ? '0.34' : '0.14'}; vC = corner; vP = mvPosition.xy;
  gl_Position = projectionMatrix * mvPosition;
}`, fragmentShader: `uniform sampler2D fireTile; uniform vec3 fireHot, fireCore; uniform float fireTime; varying vec2 vC, vP; varying float vA, vHot;
void main() {
  float r = dot( vC, vC ); if ( r > 1.0 ) discard; float soft1 = ( 1.0 - r ) * ( 1.0 - r );
  vec2 slow = texture2D( fireTile, vP * 0.9 - vec2( 0.03, 0.10 ) * fireTime ).rb - 0.5, fast = texture2D( fireTile, vP * vec2( 2.6, 1.7 ) + 0.55 * slow - vec2( 0.0, 0.34 * fireTime ) ).rb - 0.5;
  vec2 fine = texture2D( fireTile, vP * vec2( 5.6, 3.4 ) + 0.9 * slow + 0.25 * fast - vec2( 0.0, 0.62 * fireTime ) ).rb - 0.5;
  float thread = max( exp( - 1500.0 * fast.x * fast.x ) * smoothstep( -0.05, 0.20, slow.x + fast.y ), 0.75 * exp( - 700.0 * fine.x * fine.x ) * smoothstep( 0.0, 0.25, fine.y - slow.y ) ), veil = smoothstep( -0.30, 0.30, fast.y + slow.y ), heat = clamp( thread * ( 0.35 + 0.65 * vHot ) + 0.45 * vHot * soft1, 0.0, 1.0 );
  vec3 c = mix( vec3( 0.86, 0.085, 0.040 ), fireHot, smoothstep( 0.0, 0.5, heat ) ); c = mix( c, fireCore, smoothstep( 0.55, 1.0, heat ) );
  gl_FragColor = vec4( c, vA * soft1 * ( 0.26 + 0.62 * veil * ( 0.7 + 1.2 * abs( fine.y ) ) + 0.55 * thread ) );
#include <colorspace_fragment>
}` });
  const d = new T.SkinnedMesh(g, m); d.name = 'aura'; d.bind(o.skeleton, o.bindMatrix); d.frustumCulled = false; d.renderOrder = -1; d.raycast = () => {}; return d;
}

/* f: the outfit's entry, with `fire: { wave, much, fast, light }`. Call ignite() once per outfit, then lay(mesh, thin) on its satin and its sheer cloth (thin) after every other material change. */
export function ignite(f) {
  const { wave = 0.055, much = 1, fast = 0.24, light = 1 } = f.fire, u = { fireTime: { value: 0 }, fireOf: { value: new T.Vector4(wave * 1.2, much, fast, light) }, fireHeart: { value: new T.Vector3() }, fireTile: { value: pattern() }, fireHot: { value: new T.Color('#ff4d06') }, fireCore: { value: new T.Color('#ffd27a') } };
  const lit = [];
  function lay(o, thin) {
    if (!o.isSkinnedMesh) return; burning(o, f.net); const m = o.material, unit = { value: new T.Vector4(o.position.x, o.position.y, o.position.z, o.scale.x) }, before = m.onBeforeCompile, key = m.customProgramCacheKey(); lit.push([o, unit, thin]);
    m.customProgramCacheKey = () => key + ':fire' + (thin ? 1 : 0); const kind = thin ? '#define FIRE_SLEEVE\n' : '';
    m.onBeforeCompile = p => {
      before(p); Object.assign(p.uniforms, u, { fireUnit: unit });
      p.vertexShader = kind + p.vertexShader.replace('#include <common>', '#include <common>' + PASS)
        .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n  vFireAt = position * fireUnit.w + fireUnit.xyz;${MOVE}  objectNormal = normalize( normalize( objectNormal ) - vec3( 0.0, 1.0, 0.0 ) * clamp( fireFree * fireRoll.y, -0.8, 0.8 ) );`)
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed += fireMove / fireUnit.w;');
      p.fragmentShader = kind + p.fragmentShader.replace('#include <common>', '#include <common>' + ON)
        .replace('#include <map_fragment>', '#include <map_fragment>\n  vec3 firePaint = texture2D( map, vMapUv ).rgb;')
        .replace('#include <opaque_fragment>', `
  { float top = max( firePaint.r, 0.02 ), red = ${thin ? '1.0' : '( 1.0 - smoothstep( 0.20, 0.36, firePaint.g / top ) )'} * fireOf.y; vec4 k = fireBurn( fireAcross(), vFireAt.y );      // what is painted red burns; skin and gold do not
    outgoingLight *= 1.0 + fireOf.w * k.w * ( 0.25 - 0.10 * red ) * vec3( 1.0, 0.42, 0.12 );
    outgoingLight = mix( outgoingLight, outgoingLight * 0.10 + vec3( 0.006, 0.003, 0.002 ), red * k.z );
    outgoingLight = mix( outgoingLight, fireHot, red * min( k.y, 1.0 ) ); outgoingLight = mix( outgoingLight, fireCore, red * min( k.x, 1.0 ) );${thin ? ' diffuseColor.a = max( diffuseColor.a, red * min( 1.0, max( k.x, max( 0.9 * k.y, 0.72 * k.z ) ) ) );' : ''} }
#include <opaque_fragment>`);
    };
  }
  // r: the outfit; its embers follow her hips softly and are never thrown across the room when she is put somewhere else
  function embers(r) {
    let hips = null; r.traverse(b => { if (!hips && b.isBone && /Hips$/.test(b.name)) hips = b; }); if (!hips) return null; const d = swarm(u), heart = u.fireHeart.value, now = new T.Vector3(); let last = null;
    d.onBeforeRender = () => { r.worldToLocal(hips.getWorldPosition(now)); const t = u.fireTime.value, dt = last === null ? 9 : Math.abs(t - last); last = t; if (dt > 0.5 || now.distanceTo(heart) > 0.6) heart.copy(now); else heart.lerp(now, 1 - Math.exp(-5 * dt)); };
    r.add(d); return d;
  }
  // plasma(): hangs the aura on the meshes that were laid; call when the round through her meshes is over
  const plasma = () => lit.map(([o, unit, thin]) => { const d = aura(o, u, unit, thin); if (d) o.add(d); return d; });
  return { uniforms: u, net: f.net, lay, embers, plasma, tick(t) { u.fireTime.value = t; } };
}
