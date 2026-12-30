// The fire of Persephone, the burgundy satin dress. Nothing of it is recorded: every flame is worked out anew for each picture, from the clock alone, so it never repeats and costs no download.
//   In the cloth     fire climbs the skirt and the two long sleeves from their hems, over the wine-red satin: embers first, then orange, then gold where it is hottest. The heat lifts the cloth itself, at every
//                    point of the mesh, before her bones move it: folds of it run upwards, one behind the other, and the hems flicker.
//   The train        a train of flame that is no cloth at all. It is made here, sheet and bones: it leaves her hips under the gold belt, opens in front, and trails on the floor behind her. Its bones are a net as
//                    the great skirts have (ocha-net.js), so it swings, winds and opens as she turns. High up it is a breath of red silk, below it burns.
//   The flames       tongues that leap off the hems and stand upright whichever way she moves. They always face the player.
//   The sparks       glowing specks that rise and go out.
//   The light        her legs and the gold catch a little of it, and it flickers.
// Where the cloth is free to move and how far down it a place lies is read from the bones it hangs on, so the outfit's own file needs nothing new.
import * as T from '../../vendor/three/three.module.min.js';

const SHARED = `
uniform float fireTime; uniform vec4 fireOf;                                                        // how far the cloth moves in metres, how much fire, how many flames, how much light falls on her
vec3 fireCrest( float p ) {                                                                             // a fold of hot air under the cloth: its height, 0 to 1, and how steep; a soft foot and a quick top
  float x = fract( p ), a = exp( - 9.0 * ( x - 0.45 ) * ( x - 0.45 ) ), b = 0.5 + 0.5 * sin( 6.2832 * p * 2.0 + 1.3 ); return vec3( a * ( 0.8 + 0.2 * b ), - 18.0 * ( x - 0.45 ) * a, x );
}`;
// burn: how free the cloth is, how far down it (1 = the hem), and its place on the cloth in metres, across and up. fireSide: which way is out
const MOVE = `
  float fireFree = burn.x * burn.x * ( 3.0 - 2.0 * burn.x ), fireBay = 0.33 * sin( burn.z * 9.0 + 0.8 * sin( fireTime * 0.31 ) ) + 0.16 * sin( burn.z * 23.0 - fireTime * 0.9 );
  vec3 fireH = fireCrest( burn.y * 1.25 + fireBay + fireTime * 0.46 ), fireH2 = fireCrest( burn.y * 2.7 - fireBay * 1.7 + burn.z * 1.9 + fireTime * 0.83 );
  float fireLick = sin( burn.z * 41.0 + 2.1 * sin( burn.y * 5.0 + fireTime * 2.3 ) ) * sin( fireTime * 3.1 + burn.z * 13.0 );
  vec3 fireMove = fireOf.x * fireFree * ( fireSide * ( fireH.x + 0.38 * fireH2.x - 0.12 ) + vec3( 0.0, 0.42 * fireH.x * fireH.x + 0.30 * burn.y * fireLick, 0.0 ) + cross( vec3( 0.0, 1.0, 0.0 ), fireSide ) * 0.28 * burn.y * sin( burn.y * 7.0 + fireTime * 2.7 + burn.z * 6.0 ) );
`;
const LOOK = `
uniform sampler2D fireTile; uniform vec3 fireDeep, fireMid, fireHot, fireCore;
vec3 fireRamp( float h ) { vec3 c = mix( fireDeep, fireMid, smoothstep( 0.12, 0.46, h ) ); c = mix( c, fireHot, smoothstep( 0.44, 0.80, h ) ); return mix( c, fireCore, smoothstep( 0.86, 1.25, h ) ); }
float fireBody( vec2 q ) {                                                                             // the shapes of the flames on the cloth, 0 to 1: long tongues that climb, broken by smaller ones that climb faster
  vec2 w = texture2D( fireTile, q * vec2( 1.7, 0.9 ) - vec2( 0.0, fireTime * 0.16 ) ).rb - 0.5;
  float a = texture2D( fireTile, q * vec2( 3.4, 1.15 ) + w * vec2( 0.20, 0.10 ) - vec2( 0.0, fireTime * 0.42 ) ).g, b = texture2D( fireTile, q * vec2( 7.0, 2.7 ) + w * vec2( 0.34, 0.2 ) + vec2( 0.4, 0.1 ) - vec2( 0.0, fireTime * 0.95 ) ).g;
  return 0.66 * a + 0.34 * b;
}
float fireBeat() { return 0.86 + 0.09 * sin( fireTime * 7.3 ) + 0.05 * sin( fireTime * 12.7 + 1.0 ); }`;
const PASS = `
attribute vec4 burn; varying vec4 vBurn; varying vec3 vFireAt; varying float vFireH; uniform vec4 fireUnit;${SHARED}`;
const ON = `
varying vec4 vBurn; varying vec3 vFireAt; varying float vFireH;${SHARED}${LOOK}
vec2 firePlace() {                                                                                    // round a skirt the way across is an angle; where it starts again no seam may show
#ifdef FIRE_ROUND
  float a = atan( vFireAt.x, vFireAt.z + 0.03 ) / 6.2832, b = fract( a ); return vec2( fwidth( a ) <= fwidth( b ) + 1e-5 ? a : b, vFireAt.y );      // whole turns of the pattern: the tile is read 3.4 : 7 : 1.7 times, so it is stretched to whole ones below
#else
  return vBurn.zw;
#endif
}
float fireHeat( vec2 q ) {
#ifdef FIRE_ROUND
  vec2 w = texture2D( fireTile, vec2( q.x * 2.0, q.y * 0.9 - fireTime * 0.16 ) ).rb - 0.5;
  float n = 0.66 * texture2D( fireTile, vec2( q.x * 4.0, q.y * 1.5 - fireTime * 0.42 ) + w * vec2( 0.20, 0.10 ) ).g + 0.34 * texture2D( fireTile, vec2( q.x * 9.0 + 0.4, q.y * 3.0 - fireTime * 0.95 ) + w * vec2( 0.34, 0.2 ) ).g;
#else
  float n = fireBody( q );
#endif
  return mix( -0.78, 0.32, smoothstep( 0.0, 1.0, vBurn.y ) ) + 1.45 * ( n - 0.30 ) + 0.20 * vFireH;
}`;

/* The fire's own pattern, made once by code and laid side by side without a seam: red slow cloud, green flames (sharp above, soft below), blue another cloud, alpha fine grain. */
let tile = null;
function pattern(S = 256) {
  if (tile) return tile; let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, d = new Uint8Array(S * S * 4), soft = t => t * t * t * (t * (t * 6 - 15) + 10);
  const noise = (nx, ny) => { const g = Float32Array.from({ length: nx * ny }, () => rnd() * Math.PI * 2), at = (i, j, x, y) => { const a = g[((j % ny + ny) % ny) * nx + (i % nx + nx) % nx]; return Math.cos(a) * x + Math.sin(a) * y; };
    return (x, y) => { x *= nx; y *= ny; const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = soft(u), t = soft(v); return 0.7 * ((at(i, j, u, v) * (1 - s) + at(i + 1, j, u - 1, v) * s) * (1 - t) + (at(i, j + 1, u, v - 1) * (1 - s) + at(i + 1, j + 1, u - 1, v - 1) * s) * t); }; };
  const a = noise(4, 4), b = noise(9, 9), c = noise(5, 5), e = noise(11, 11), f1 = noise(6, 5), f2 = noise(13, 10), f3 = noise(29, 21), put = v => 255 * Math.min(1, Math.max(0, v));
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const x = i / S, y = j / S, k = (j * S + i) * 4, wx = x + 0.10 * a(x, y), wy = y + 0.05 * c(x, y);
    const ridge = 1 - Math.abs(f1(wx, wy)) * 3.4, small = 1 - Math.abs(f2(wx, wy)) * 3.0;
    d[k] = put(0.5 + 1.1 * a(x, y) + 0.5 * b(x, y)); d[k + 1] = put(0.10 + 0.52 * Math.max(0, ridge) + 0.24 * Math.max(0, small) + 0.75 * f1(x + 0.37, y) + 0.35 * f3(x, y)); d[k + 2] = put(0.5 + 1.1 * c(x, y) + 0.5 * e(x, y)); d[k + 3] = put(0.5 + 1.4 * f3(x, y)); }
  tile = new T.DataTexture(d, S, S); tile.wrapS = tile.wrapT = T.RepeatWrapping; tile.magFilter = T.LinearFilter; tile.minFilter = T.LinearMipmapLinearFilter; tile.generateMipmaps = true; tile.anisotropy = 4; tile.needsUpdate = true; return tile;
}

const four = (a, i, e) => (e ? e === 1 ? a.getY(i) : e === 2 ? a.getZ(i) : a.getW(i) : a.getX(i));
/* How free each point of a mesh is and how far down its cloth it lies, from the bones it hangs on. net: the outfit's net entry */
export function burning(o, net) {
  const G = o.geometry.attributes, n = G.position.count, a = new Float32Array(n * 4), parts = net.parts || [net], rows = new Map(); let at = 0;
  for (const p of parts) { for (let i = 0; i < p.s * p.r; i++) rows.set('net_' + String(at + i).padStart(3, '0'), Math.floor(i / p.s) / (p.r - 1)); at += p.s * p.r; }
  const row = o.skeleton.bones.map(b => rows.has(b.name) ? rows.get(b.name) : -1), J = G.skinIndex, W = G.skinWeight, s = o.scale.x, P = G.position;
  for (let i = 0; i < n; i++) { let free = 0, down = 0, held = 0; for (let e = 0; e < 4; e++) { const w = four(W, i, e), r = row[four(J, i, e)]; if (r >= 0) { free += w * r; down += w * r; held += w; } }
    a[i * 4] = free; a[i * 4 + 1] = held > 0.02 ? down / Math.max(held, 0.3) : 0; a[i * 4 + 2] = P.getX(i) * s + o.position.x; a[i * 4 + 3] = P.getY(i) * s + o.position.y; }
  const b = new T.BufferAttribute(a, 4); o.geometry.setAttribute('burn', b); return b;
}

/* The train, as an entry for the net (ocha-net.js): S strands from one side of her round the back to the other, R joints down each. waist: the skirt's own net, whose cones are her legs */
export function trainNet(skirt, S = 15, R = 8) {
  const p = [], hang = [], out = [], r4 = x => Math.round(x * 1e4) / 1e4, wide = [0.172, 0.194, 0.250, 0.300, 0.345, 0.41, 0.49, 0.60], low = [0, 0.13, 0.27, 0.42, 0.58, 0.74, 0.89, 1];
  for (let j = 0; j < R; j++) for (let s = 0; s < S; s++) {
    const a = (s / (S - 1) - 0.5) * 2 * 2.12, back = 0.5 + 0.5 * Math.cos(a), d = j / (R - 1), hem = 0.015 + 0.34 * Math.pow(1 - back, 1.5), fold = 0.045 * d * Math.cos(s * Math.PI * 0.86), k = low[j];
    const at = (open, f) => { const rad = 0.168 + (wide[j] - 0.172) * open * (0.62 + 0.75 * back) + fold * f; return [Math.sin(a) * rad, 0.915 - (0.915 - hem) * k, -0.012 - Math.cos(a) * rad * (0.88 + 0.12 * d)]; };
    p.push(...at(1, 0.6).map(r4)); hang.push(...at(0.93, 1).map(r4)); out.push(r4(Math.sin(a)), 0, r4(-Math.cos(a)));
  }
  const legs = skirt.cones.map(c => c.slice()), more = legs.filter(c => /Leg$/.test(c[0]) && !/UpLeg$/.test(c[0])).map(c => { const [b, , , , x, y, z, , r] = c; return [b, x, y, z, x, 0.10, z - 0.01, r, 0.05]; });
  return { s: S, r: R, tie: 0, open: 1, p, hang, out, deep: Array(S * R).fill(0.004), top: { on: ['Hips'], w: Array(S).fill(1) }, cones: [...legs, ...more], feel: { fly: 0.5, pull: [0.5, 0.03], air: [0.18, 0.22], calm: 0.6 } };
}
const ACROSS = 84, DOWN = 46;
/* its bones and its sheet. r: the outfit's scene, as it was sewn; at: how many net bones there are already */
function train(r, t, at, u) {
  let home = null; r.traverse(o => { if (o.name === 'net_000') home = o.parent; }); if (!home) return null;
  const { s: S, r: R, p } = t, N = S * R, bones = Array.from({ length: N }, (_, i) => { const b = new T.Bone(); b.name = 'net_' + String(at + i).padStart(3, '0'); b.position.set(p[3 * i], p[3 * i + 1], p[3 * i + 2]); home.add(b); return b; }), inv = bones.map(b => new T.Matrix4().makeTranslation(-b.position.x, -b.position.y, -b.position.z));
  const n = (ACROSS + 1) * (DOWN + 1), P = new Float32Array(n * 3), B = new Float32Array(n * 4), J = new Uint16Array(n * 4), W = new Float32Array(n * 4), O = new Float32Array(n * 3), ix = new Uint16Array(ACROSS * DOWN * 6), g = new T.BufferGeometry();
  const cr = (a, b, c, d, t2) => 0.5 * (2 * b + (c - a) * t2 + (2 * a - 5 * b + 4 * c - d) * t2 * t2 + (3 * b - a - 3 * c + d) * t2 * t2 * t2), cl = (x, m) => Math.max(0, Math.min(m, x)), pt = (j, s, m) => p[3 * (cl(j, R - 1) * S + cl(s, S - 1)) + m];
  for (let v = 0, i = 0; v <= DOWN; v++) for (let h = 0; h <= ACROSS; h++, i++) {
    const fs = h / ACROSS * (S - 1), fr = v / DOWN * (R - 1), s = Math.min(S - 2, Math.floor(fs)), j = Math.min(R - 2, Math.floor(fr)), a = fs - s, b = fr - j;
    for (let m = 0; m < 3; m++) { const line = q => cr(pt(q, s - 1, m), pt(q, s, m), pt(q, s + 1, m), pt(q, s + 2, m), a); P[3 * i + m] = cr(line(j - 1), line(j), line(j + 1), line(j + 2), b); }
    J.set([j * S + s, j * S + s + 1, (j + 1) * S + s, (j + 1) * S + s + 1], 4 * i); W.set([(1 - a) * (1 - b), a * (1 - b), (1 - a) * b, a * b], 4 * i);
    const an = (h / ACROSS - 0.5) * 4.24; O.set([Math.sin(an), 0, -Math.cos(an)], 3 * i); B.set([v / DOWN, v / DOWN, (h / ACROSS - 0.5) * 1.5, -v / DOWN * 0.95], 4 * i);
    if (v < DOWN && h < ACROSS) ix.set([i, i + ACROSS + 1, i + 1, i + 1, i + ACROSS + 1, i + ACROSS + 2], (v * ACROSS + h) * 6);
  }
  for (const [k, a, e] of [['position', P, 3], ['burn', B, 4], ['skinIndex', J, 4], ['skinWeight', W, 4], ['normal', O, 3]]) g.setAttribute(k, new T.BufferAttribute(a, e)); g.setIndex(new T.BufferAttribute(ix, 1));
  const m = new T.ShaderMaterial({ uniforms: u, side: T.DoubleSide, transparent: true, forceSinglePass: true, vertexShader: `#include <common>
#include <skinning_pars_vertex>
varying vec3 vView; varying vec2 vEdge;${PASS}
void main() {
  vec3 fireSide = normal;${MOVE}
  vec3 transformed = position + fireMove * 1.35; vBurn = burn; vFireAt = position; vFireH = fireH.x; vEdge = vec2( abs( burn.z ) / 0.75, burn.y );
  #include <skinbase_vertex>
  #include <skinning_vertex>
  vec4 mvPosition = modelViewMatrix * vec4( transformed, 1.0 ); vView = mvPosition.xyz; gl_Position = projectionMatrix * mvPosition;
}`, fragmentShader: `#include <common>
varying vec3 vView; varying vec2 vEdge;${ON}
void main() {
  vec3 n = normalize( cross( dFdx( vView ), dFdy( vView ) ) ); float face = abs( n.z ), h = fireHeat( vBurn.zw ), d = vBurn.y;
  float grain = texture2D( fireTile, vBurn.zw * vec2( 4.0, 2.2 ) - vec2( 0.0, fireTime * 0.5 ) ).r;
  float side = 1.0 - smoothstep( 0.80, 1.0, vEdge.x + 0.42 * ( grain - 0.5 ) ), hem = 1.0 - smoothstep( 0.90, 0.99, d + 0.20 * ( grain - 0.5 ) );      // it has no hem: it frays into flame
  float fire = smoothstep( 0.10, 0.42, h ), silk = ( 0.80 + 0.18 * ( 1.0 - face ) ) * smoothstep( 0.07, 0.30, d );
  float a = max( fire * smoothstep( 0.16, 0.44, d + 0.3 * ( grain - 0.5 ) ), silk ) * side * hem;
#ifdef FIRST
  if ( a < 0.06 || side * hem < 0.75 ) discard; gl_FragColor = vec4( 0.0 ); return;
#endif
  if ( a < 0.02 ) discard;
  vec3 c = mix( fireDeep * ( 0.55 + 1.1 * face * face ), fireRamp( h ) * ( 0.52 + 0.55 * face ) * fireBeat(), fire );
  gl_FragColor = vec4( c, a );
#include <colorspace_fragment>
}` });
  const o = new T.SkinnedMesh(g, m); o.name = 'flame'; home.add(o); o.bind(new T.Skeleton(bones, inv), new T.Matrix4()); o.frustumCulled = false; o.renderOrder = 4; o.raycast = () => {};
  const m0 = m.clone(); m0.uniforms = u; m0.defines = { FIRST: 1 }; m0.colorWrite = false;      // first only how far off it is: where it lies in folds the nearest one is drawn, not stripes of several
  const o0 = new T.SkinnedMesh(g, m0); o0.name = 'flame first'; home.add(o0); o0.bind(o.skeleton, new T.Matrix4()); o0.frustumCulled = false; o0.renderOrder = 3; o0.raycast = () => {}; return o;
}

/* The tongues and the sparks, made from points of a mesh. o: the mesh they leap off (it has `burn`); pick: which of its points; each is a strip that faces the player and stands upright. */
function flames(o, u, count, sparks, unit, side, from = 0.45, high = 1) {
  const G = o.geometry.attributes, n = G.position.count, ok = []; for (let i = 0; i < n; i++) if (G.burn.getX(i) > from) ok.push(i); if (!ok.length) return null;
  let seed = 23; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, N = count + sparks, K = 6, V = K * 2, at = [];
  while (at.length < N) { const i = ok[ok.length * rnd() | 0], d = G.burn.getY(i); if (rnd() < 0.10 + 0.9 * Math.pow(d, 5)) at.push(i); }      // most of them at the hem
  const luck = at.map((_, d) => [rnd(), rnd(), rnd() * (d < count ? high : 1), d < count ? 0 : 1]), g = new T.BufferGeometry(), make = (k, f, A = Float32Array) => { const a = new A(N * V * k); at.forEach((i, d) => { for (let c = 0; c < V; c++) for (let e = 0; e < k; e++) a[(d * V + c) * k + e] = f(i, e, d, c); }); return new T.BufferAttribute(a, k); };
  g.setAttribute('position', make(3, (i, e) => four(G.position, i, e))); g.setAttribute('normal', make(3, (i, e) => side(i, e))); g.setAttribute('burn', make(4, (i, e) => four(G.burn, i, e))); g.setAttribute('skinIndex', make(4, (i, e) => four(G.skinIndex, i, e), Uint16Array)); g.setAttribute('skinWeight', make(4, (i, e) => four(G.skinWeight, i, e)));
  g.setAttribute('luck', make(4, (i, e, d) => luck[d][e])); g.setAttribute('corner', make(2, (i, e, d, c) => (e ? (c >> 1) / (K - 1) : c & 1 ? 1 : -1)));
  const ix = new Uint16Array(N * (K - 1) * 6); let q = 0; for (let d = 0; d < N; d++) for (let k = 0; k < K - 1; k++) { const a = d * V + k * 2; ix.set([a, a + 1, a + 2, a + 2, a + 1, a + 3], q); q += 6; } g.setIndex(new T.BufferAttribute(ix, 1));
  const m = new T.ShaderMaterial({ uniforms: { ...u, fireUnit: unit }, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor, vertexShader: `#include <common>
#include <skinning_pars_vertex>
attribute vec4 luck; attribute vec2 corner; varying vec2 vC; varying vec4 vL; varying float vAge;${PASS}
void main() {
  vec3 fireSide = normal;${MOVE}
  vec3 transformed = position + fireMove / fireUnit.w;
  #include <skinbase_vertex>
  #include <skinning_vertex>
  vec4 mvPosition = modelViewMatrix * vec4( transformed, 1.0 ); vec3 up = normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz ), across = vec3( 1.0, 0.0, 0.0 );
  float span = mix( 0.75 + 0.75 * luck.y, 1.4 + 1.3 * luck.y, luck.w ), turn = fireTime / span + luck.x * 7.0, age = fract( turn ), k = corner.y; vC = corner; vL = luck; vAge = age;
  float swing = sin( fireTime * ( 2.2 + luck.z ) + luck.x * 40.0 );
  if ( luck.w < 0.5 ) {
    float grow = smoothstep( 0.0, 0.35, age ) * ( 1.0 - 0.55 * smoothstep( 0.55, 1.0, age ) ), tall = ( 0.10 + 0.26 * luck.z * luck.z ) * grow * fireOf.z, wide = ( 0.026 + 0.016 * luck.y + 0.034 * luck.z * luck.z ) * ( 0.6 + 0.4 * grow );
    mvPosition.xyz += up * ( tall * k - 0.012 + 0.10 * age * age ) + across * ( corner.x * wide + ( 0.018 * swing + 0.022 * sin( k * 5.0 - fireTime * 6.0 + luck.x * 20.0 ) ) * k ) + vec3( 0.0, 0.0, 0.012 );
  } else {
    float rise = 0.55 * ( 0.5 + luck.z ) * age, s = ( 0.0022 + 0.0030 * luck.y * luck.y ) * ( 1.0 - 0.5 * age );
    mvPosition.xyz += up * ( rise + ( k * 2.0 - 1.0 ) * s * 1.6 ) + across * ( corner.x * s + 0.05 * age * swing + 0.10 * ( luck.x - 0.5 ) * age ) + vec3( 0.0, 0.0, 0.02 + 0.05 * age );
  }
  vBurn = burn; vFireAt = position; vFireH = 0.0; gl_Position = projectionMatrix * mvPosition;
}`, fragmentShader: `#include <common>
varying vec2 vC; varying vec4 vL; varying float vAge;${SHARED}${LOOK}
void main() {
  float a, h;
  if ( vL.w > 0.5 ) { float r = length( vec2( vC.x, vC.y * 2.0 - 1.0 ) ); a = ( 1.0 - smoothstep( 0.35, 1.0, r ) ) * ( 1.0 - vAge * vAge ) * ( 0.65 + 0.35 * sin( fireTime * 21.0 + vL.x * 60.0 ) ); h = 1.25 - 0.8 * vAge; }
  else {
    float k = vC.y; vec2 n = texture2D( fireTile, vec2( vC.x * 0.14 + vL.x * 5.0, k * 0.50 - fireTime * 0.62 + vL.y * 3.0 ) ).rg;
    float x = vC.x * 1.15 + ( n.x - 0.5 ) * 2.4 * k, w = pow( max( 1.0 - k, 0.0 ), 0.75 ) * ( 0.40 + 0.60 * smoothstep( 0.0, 0.22, k ) ), f = 1.0 - abs( x ) / max( w, 0.02 ); f += ( n.y - 0.45 ) * 1.3 * k;
    a = smoothstep( 0.0, 0.75, f ) * smoothstep( 0.0, 0.30, k ) * ( 1.0 - 0.45 * k ) * ( 1.0 - smoothstep( 0.62, 1.0, vAge ) ); h = 0.26 + 0.72 * clamp( f, 0.0, 1.0 ) * ( 1.25 - 0.85 * k ) - 0.12 * vAge + 0.22 * ( vL.y - 0.5 );
  }
  if ( a < 0.01 ) discard; vec3 c = fireRamp( h );
  gl_FragColor = vec4( c, 1.0 );
#include <colorspace_fragment>
  gl_FragColor = vec4( gl_FragColor.rgb * a, a * mix( 0.85, 0.55, smoothstep( 0.4, 1.0, h ) ) );      // partly light, partly body: it glows, and still reads on a pale page
}` });
  const d = new T.SkinnedMesh(g, m); d.name = 'flames'; d.bind(o.skeleton, o.bindMatrix); d.frustumCulled = false; d.renderOrder = 6; d.raycast = () => {}; return d;
}

/* f: the outfit's entry, with `fire: { wave, much, flames, light, train }`. Call ignite() once per outfit, then lay(mesh, thin) on each of its meshes after every other material change, then rise(r) when all are laid. */
export function ignite(f) {
  const { wave = 0.055, much = 1, flames: tall = 1, light = 1 } = f.fire, u = { fireTime: { value: 0 }, fireOf: { value: new T.Vector4(wave, much, tall, light) }, fireTile: { value: pattern() }, fireDeep: { value: new T.Color() }, fireMid: { value: new T.Color() }, fireHot: { value: new T.Color() }, fireCore: { value: new T.Color() } }, laid = [];
  const sideOf = thin => thin ? 'vec3 fireSide = vec3( 0.0, 0.0, 1.0 );' : 'vec3 fireSide = normalize( vec3( vFireAt.x, 0.0, vFireAt.z + 0.03 ) + 1e-4 );';      // a sleeve swings to and fro, a skirt out and in; both faces of a thick edge go the same way
  function lay(o, thin) {
    if (!o.isSkinnedMesh) return; burning(o, f.net); const m = o.material, unit = { value: new T.Vector4(o.position.x, o.position.y, o.position.z, o.scale.x) }, before = m.onBeforeCompile, key = m.customProgramCacheKey(); laid.push([o, thin, unit]);
    m.customProgramCacheKey = () => key + ':fire' + (thin ? 1 : 0);
    m.onBeforeCompile = p => {
      before(p); Object.assign(p.uniforms, u, { fireUnit: unit });
      p.vertexShader = p.vertexShader.replace('#include <common>', '#include <common>' + PASS)
        .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n  vBurn = burn; vFireAt = position * fireUnit.w + fireUnit.xyz; ${sideOf(thin)}${MOVE}\n  vFireH = fireH.x; objectNormal = normalize( normalize( objectNormal ) - vec3( 0.0, 1.0, 0.0 ) * clamp( fireOf.x * fireFree * fireH.y * 1.8, -0.8, 0.8 ) );`)
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed += fireMove / fireUnit.w;');
      p.fragmentShader = p.fragmentShader.replace('#include <common>', (thin ? '' : '#define FIRE_ROUND\n') + '#include <common>' + ON)
        .replace('#include <map_fragment>', '#include <map_fragment>\n  vec3 firePaint = texture2D( map, vMapUv ).rgb;')
        .replace('#include <opaque_fragment>', thin ? `
  { float h = fireHeat( firePlace() ), on = smoothstep( 0.08, 0.42, h ) * fireOf.y; outgoingLight = mix( outgoingLight, fireRamp( h ) * fireBeat(), on ); diffuseColor.a = max( diffuseColor.a, on * 0.94 ); }
#include <opaque_fragment>` : `
  { float top = max( firePaint.r, 0.02 ), red = 1.0 - smoothstep( 0.20, 0.36, firePaint.g / top ), h = fireHeat( firePlace() ), lum = dot( outgoingLight, vec3( 0.30, 0.59, 0.11 ) );      // what is painted red burns; skin and gold do not
    float held = smoothstep( 0.0, 0.10, vBurn.x ), on = smoothstep( 0.10, 0.45, h ) * red * held * fireOf.y;
    outgoingLight = mix( outgoingLight, fireRamp( h ) * fireBeat() * ( 0.74 + 0.34 * smoothstep( 0.0, 0.12, lum ) ), on );
    float glow = fireOf.w * ( 1.0 - red ) * ( 0.75 + 0.5 * texture2D( fireTile, vec2( vFireAt.x * 1.3, vFireAt.y * 0.8 - fireTime * 0.5 ) ).r ) * fireBeat() * smoothstep( 1.12, 0.62, vFireAt.y ) * smoothstep( 0.02, 0.45, vFireAt.y );
    outgoingLight *= 1.0 + glow * ( fireMid * 0.30 + fireHot * 0.16 ); }
#include <opaque_fragment>`);
    };
  }
  let sheet = null;
  function rise(r) {
    const add = (o, unit, n, s, side, from, high) => { const d = flames(o, u, n, s, unit, side, from, high); if (d) o.parent.add(d), d.position.copy(o.position), d.quaternion.copy(o.quaternion), d.scale.copy(o.scale); return d; };
    if (net.parts.length > f.net.parts.length) { sheet = train(r, net.parts.at(-1), f.net.parts.reduce((n, p) => n + p.s * p.r, 0), u); if (sheet) add(sheet, { value: new T.Vector4(0, 0, 0, 1) }, 190, 90, (i, e) => four(sheet.geometry.attributes.normal, i, e)); }
    for (const [o, thin, unit] of laid) { const P = o.geometry.attributes.position, out = i => { const x = P.getX(i) * unit.value.w + unit.value.x, z = P.getZ(i) * unit.value.w + unit.value.z + 0.03, l = Math.hypot(x, z) || 1; return [x / l, 0, z / l]; }; add(o, unit, thin ? 110 : 80, thin ? 40 : 30, (i, e) => (thin ? +(e === 2) : out(i)[e]), thin ? 0.45 : 0.78, thin ? 0.75 : 0.6); }
  }
  const net = f.fire.train === 0 ? f.net : { ...f.net, parts: [...f.net.parts, trainNet(f.net.parts[0])] };
  // the tailor's colours: the main cloth's colour is the colour of the fire, the second one its hottest part
  const colour = (main, second) => {
    const set = (k, hex) => u[k].value.set(hex); set('fireDeep', '#5c0713'); set('fireMid', '#cf2208'); set('fireHot', '#ff7d12'); set('fireCore', '#ffd873');
    if (main) { const c = new T.Color(main), h = c.getHSL({}); if (h.l > 0.12) { const s = Math.min(1, h.s * 1.25); u.fireDeep.value.setHSL(h.h, s * 0.9, h.l * 0.42); u.fireMid.value.setHSL(h.h, s, Math.min(0.80, Math.max(0.42, h.l))); u.fireHot.value.setHSL(h.h, s, Math.min(0.92, Math.max(0.62, h.l * 1.15))); u.fireCore.value.setHSL(h.h, s, 0.94); } else { set('fireDeep', '#160d1c'); set('fireMid', '#5b2a86'); set('fireHot', '#c48cff'); set('fireCore', '#f4e8ff'); } }
    if (second) { const h = new T.Color(second).getHSL({}); u.fireHot.value.setHSL(h.h, Math.min(1, h.s * 1.2), Math.min(0.86, Math.max(0.58, h.l))); u.fireCore.value.setHSL(h.h, h.s, 0.92); }
  };
  colour(); return { uniforms: u, net, lay, rise, colour, tick(t) { u.fireTime.value = t; } };
}
