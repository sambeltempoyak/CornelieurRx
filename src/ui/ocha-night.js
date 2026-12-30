// The starry night in the black crystal gown. Like the sea in the ocean gown it is no film: every star is worked out as it is drawn, from the clock alone, so it never repeats and costs no download.
//   The sky        deep blue brush strokes that stream along a milky way and turn slowly in great whorls, after Van Gogh's night over Saint-Rémy.
//   The stars      three depths of them. As one looks past the dress the near ones shift against the far ones, so the cloth is a window and the night lies behind it. Each twinkles for itself, the great ones have rays.
//   Constellations draw themselves over the train, star by star, stand a while and fade: Orion, the Swan, Cassiopeia, the Lyre, the Plough and the Southern Cross.
//   Shooting stars one every second or two, over the skirt and the train, with a tail that dies away.
//   Star dust      rises off the train and goes out in the air round her.
// The light map (ocha-glow.js) says where on the dress the night is: its green. On the tulle it is everywhere, and where it shines the veil is thicker, so that one sees the stars and not the wall behind them.
import * as T from '../../vendor/three/three.module.min.js';

const HEAD = `
uniform float nightTime; uniform vec4 nightOf; uniform vec3 nightDeep, nightBlue, nightPale, nightStar; uniform sampler2D nightTile, nightLines;
float nightHash( vec2 p ) { vec3 a = fract( vec3( p.xyx ) * vec3( 0.1031, 0.1030, 0.0973 ) ); a += dot( a, a.yzx + 33.33 ); return fract( ( a.x + a.y ) * a.z ); }
vec3 nightStars( vec2 q, float turn, float wide, float cell, float n, float run, float px, vec2 look, float deep, float great ) {      // one depth of stars: at most one in every cell
  vec2 g = vec2( ( q.x + look.x * deep / wide ) * n + nightTime * run, ( q.y + look.y * deep ) / cell ), k = floor( g ); k.x = mod( k.x, n * turn ); float h = nightHash( k + deep * 731.0 ), h2 = nightHash( k.yx + 17.0 + deep * 313.0 );
  vec2 d = ( g - floor( g ) - 0.5 - 0.5 * ( vec2( h2, nightHash( k + 51.0 ) ) - 0.5 ) ) * vec2( wide / n, cell ); float r = length( d ), big = h * h * h, size = max( mix( 0.0011, 0.0034, big ) * great, 0.55 * px ), beat = 0.62 + 0.38 * sin( nightTime * ( 1.1 + 2.6 * h2 ) + h * 80.0 );
  float on = step( 0.30, h2 ) * mix( 0.35, 1.0, big ) * beat, s = exp( - r * r / ( size * size ) ), ray = 0.0;
  if ( h > 0.80 ) { vec2 a = abs( d ); float l = 0.20 * cell * ( 0.7 + 0.6 * beat ); ray = max( 0.0, 1.0 - a.x / l ) * exp( - a.y / ( 0.35 * size + 0.35 * px ) ) + max( 0.0, 1.0 - a.y / l ) * exp( - a.x / ( 0.35 * size + 0.35 * px ) ); ray = ray * 0.55 + 0.42 * exp( - r * r / ( l * l * 0.10 ) ); }
  return mix( nightPale, nightStar, step( 0.45, fract( h * 37.0 ) ) ) * on * ( 1.5 * s + ray );
}
float nightWhorl( vec2 d, float s, float way, float seed, inout float all ) {      // strokes that wind out of a bright middle, like water round a stone; the inner ones go faster
  float r = length( d ), w = exp( - pow( r / s, 3.0 ) ), th = atan( d.y, d.x ) / 6.28318, wind = r / s * 4.2 + th * way, lane = floor( wind ), f = wind - lane, luck = nightHash( vec2( lane, seed * 97.0 ) );
  float dash = texture2D( nightTile, vec2( th * 2.0 - nightTime * ( 0.020 + 0.030 * luck + 0.012 * s / ( r + 0.4 * s ) ) * sign( way ), luck ) ).r, stroke = smoothstep( 0.28, 0.80, dash ) * sin( f * 3.14159 ) * smoothstep( 0.10, 0.32, r / s );
  all = max( all, w ); return w * ( 1.15 * stroke + 0.9 * exp( - r * r / ( s * s * 0.018 ) ) + 0.16 * exp( - r * r / ( s * s * 0.16 ) ) );
}
vec3 nightShot( vec2 q, float wide, float every, float seed, float px ) {      // a shooting star: where it starts and which way it goes is new each time
  float c = nightTime / every + seed, k = floor( c ), f = fract( c ) * every / 1.15; if ( f > 1.6 ) return vec3( 0.0 );
  float a = nightHash( vec2( k, seed * 91.0 ) ), b = nightHash( vec2( seed * 57.0, k ) ), way = b > 0.5 ? 1.0 : -1.0; vec2 dir = normalize( vec2( way * ( 0.5 + 0.5 * a ), 0.85 ) ), from = vec2( 0.5 - way * ( 0.10 + 0.32 * a ), 0.02 + 0.40 * b );
  vec2 d = ( q - from ) * vec2( wide, 1.0 ); float along = dot( d, dir ), off = abs( dot( d, vec2( - dir.y, dir.x ) ) ), at = 0.75 * min( f, 1.0 ), back = at - along, tail = 0.30 * smoothstep( 0.0, 0.35, f );
  float t = step( 0.0, back ) * max( 0.0, 1.0 - back / max( tail, 0.01 ) ), die = 1.0 - smoothstep( 0.75, 1.6, f ), thin = max( 0.0022, 0.7 * px );
  float head = exp( - ( back * back + off * off ) / ( 0.0001 ) ) * ( 1.0 - smoothstep( 0.85, 1.05, f ) );
  return ( mix( nightPale, vec3( 1.0 ), t ) * t * t * exp( - off * off / ( thin * thin * ( 0.35 + t ) ) ) * 1.6 + nightStar * ( head * 2.2 + 0.30 * t * exp( - off * off / 0.00018 ) ) ) * die;
}
vec3 nightSky( vec2 q, float turn, float wide, vec2 look, float tulle, out float light ) {      // q: across 0 to 1, down in metres
  float px = fwidth( q.y ) + 0.0006, far = smoothstep( 0.0025, 0.0065, px );      // seen small, the dust of the faintest stars would only make her grey
  vec2 m = vec2( ( q.x - 0.5 ) * wide, q.y );
  vec4 slow = texture2D( nightTile, vec2( q.x + 0.006 * nightTime, q.y * 0.9 + 0.004 * nightTime ) ), fine = texture2D( nightTile, vec2( q.x * 2.0 - 0.010 * nightTime, q.y * 2.1 ) );
  float middle = 0.13 * sin( q.y * 6.0 + 0.10 * nightTime ) + 0.05 * sin( q.y * 13.0 - 0.17 * nightTime ) + 0.16 * ( slow.g - 0.5 ), off = m.x - middle, way = exp( - off * off / 0.022 );
  // the strokes of the open sky run down along the milky way
  float lane = off * 34.0 + 5.0 * slow.g, dash = texture2D( nightTile, vec2( floor( lane ) * 0.171, q.y * 1.1 - nightTime * ( 0.030 + 0.020 * nightHash( vec2( floor( lane ), 3.0 ) ) ) ) ).r, open = smoothstep( 0.35, 0.85, dash ) * ( 0.5 - 0.5 * cos( lane * 6.28318 ) );
  float whorls = 0.0, all = 0.0; vec2 sway = 0.02 * vec2( sin( nightTime * 0.13 ), cos( nightTime * 0.11 ) );
  if ( tulle > 0.5 ) { whorls += nightWhorl( m - vec2( -0.20, 0.36 ) - sway, 0.170, 1.0, 0.11, all ); whorls += nightWhorl( m - vec2( 0.17, 0.56 ) + sway, 0.200, -1.0, 0.43, all ); whorls += nightWhorl( m - vec2( -0.25, 0.80 ) + sway.yx, 0.230, 1.0, 0.71, all ); }
  else { whorls += nightWhorl( m - vec2( -0.075, 0.50 ) - 0.5 * sway, 0.095, 1.0, 0.27, all ); whorls += nightWhorl( m - vec2( 0.11, 0.60 ) + 0.5 * sway, 0.085, -1.0, 0.63, all ); whorls += nightWhorl( m - vec2( 0.085, 0.20 ) + 0.4 * sway, 0.070, 1.0, 0.9, all ); }
  float paint = mix( open * ( 0.35 + 0.75 * way ), whorls, all );
  float glow = way * smoothstep( 0.25, 0.85, 0.5 * fine.g + 0.5 * slow.g ); paint *= paint;
  vec3 c = nightDeep * ( 0.35 + 1.1 * slow.g * slow.g ) + mix( nightBlue, vec3( 0.42, 0.16, 0.95 ) * nightBlue.b, smoothstep( 0.45, 0.75, slow.r * 0.4 + fine.g * 0.6 ) ) * ( 0.50 * glow + 0.80 * paint + 0.07 * all ) + nightPale * ( 0.10 * paint * paint + 0.10 * glow * glow );
  vec3 s = nightStars( q, turn, wide, 0.105, 9.0, 0.020, px, look, 0.030, 1.35 ) + nightStars( q, turn, wide, 0.052, 19.0, 0.028, px, look, 0.075, 1.0 ) * mix( 0.9, 0.55, far ) + nightStars( q, turn, wide, 0.027, 37.0, 0.036, px, look, 0.130, 0.8 ) * ( 0.45 + 0.8 * way ) * ( 1.0 - 0.8 * far );
  if ( tulle > 0.5 ) { vec4 l = texture2D( nightLines, vec2( q.x, q.y / 1.02 ) ); float f = fract( nightTime / 19.0 + floor( l.b * 8.0 + 0.5 ) * 0.382 ), on = smoothstep( l.g - 0.03, l.g + 0.03, f * 3.2 - 0.05 ) * ( 1.0 - smoothstep( 0.72, 0.90, f ) ); s += on * ( nightPale * l.r * 0.85 + nightStar * l.a * 1.9 ); }
  s += nightShot( q, wide, 3.1, 0.13, px ) + nightShot( q, wide, 4.7, 0.61, px ) + nightShot( q, wide, 7.3, 0.37, px );
  c = c * nightOf.x + s * nightOf.y; light = dot( c, vec3( 0.35, 0.40, 0.45 ) ); return c;
}`;

/* Two small pictures that the code makes itself when the dress is first worn. `tile`: red strokes, green slow cloud; it goes on without a seam. `lines`: the constellations, red the lines, alpha the stars,
   green how far along the drawing a place is, blue which one it belongs to. */
const SIGNS = [      // [ where on the train, how wide, stars, the lines between them ]
  { at: [0.30, 0.17], w: 0.20, p: [[.2, 0], [.8, .06], [.38, .47], [.5, .5], [.62, .53], [.12, 1], [.86, .94]], l: [[0, 2], [2, 3], [3, 4], [4, 1], [1, 0], [2, 5], [5, 6], [6, 4]] },                    // Orion: in Java the Waluku, the plough that tells when to sow
  { at: [0.70, 0.24], w: 0.22, p: [[0, .2], [.28, .55], [.5, .25], [.74, .62], [1, .3]], l: [[0, 1], [1, 2], [2, 3], [3, 4]] },                                                                         // Cassiopeia
  { at: [0.69, 0.45], w: 0.24, p: [[.5, 0], [.5, .3], [.5, .62], [.52, 1], [0, .12], [.24, .22], [.78, .36], [1, .52]], l: [[0, 1], [1, 2], [2, 3], [4, 5], [5, 1], [1, 6], [6, 7]] },                  // the Swan
  { at: [0.27, 0.50], w: 0.13, p: [[.5, 0], [.3, .3], [.72, .34], [.36, .92], [.78, .96]], l: [[0, 1], [1, 2], [2, 0], [1, 3], [3, 4], [4, 2]] },                                                       // the Lyre
  { at: [0.36, 0.72], w: 0.27, p: [[0, .1], [.2, .2], [.38, .3], [.56, .42], [.6, .72], [.92, .78], [1, .46]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]] },                         // the Plough
  { at: [0.74, 0.74], w: 0.12, p: [[.5, 0], [.46, 1], [0, .42], [1, .34]], l: [[0, 1], [2, 3]] },                                                                                                       // the Southern Cross: Gubug Penceng, the leaning hut that shows the way south
];
let made = null;
function pictures(S = 256, L = 512) {
  if (made) return made; const TAU = Math.PI * 2, d = new Uint8Array(S * S * 4), e = new Uint8Array(L * L * 4), clamp = v => Math.max(0, Math.min(255, v * 255)); let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const noise = n => { const g = Float32Array.from({ length: n * n }, rnd), s = t => t * t * (3 - 2 * t); return (x, y) => { x *= n; y *= n; const i = Math.floor(x), j = Math.floor(y), u = s(x - i), v = s(y - j), at = (a, b) => g[((b % n + n) % n) * n + (a % n + n) % n]; return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v; }; };
  const a = noise(4), b = noise(9), c = noise(19), q = noise(16), r = noise(41);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const x = i / S, y = j / S, k = (j * S + i) * 4, w = 0.03 * Math.sin(TAU * (y + x)); d[k] = clamp((0.65 * q(x, y) + 0.35 * r(x, y) - 0.5) * 1.5 + 0.5); d[k + 1] = clamp((0.55 * a(x + w, y) + 0.3 * b(x, y + w) + 0.15 * c(x, y) - 0.5) * 1.7 + 0.5); d[k + 3] = 255; }
  SIGNS.forEach((s, n) => { const P = s.p.map(([x, y]) => [(s.at[0] + (x - 0.5) * s.w) * L, (s.at[1] + (y - 0.5) * s.w * 0.9) * L]), seen = P.map(() => 9);
    s.l.forEach(([f, t], m) => { seen[f] = Math.min(seen[f], m / s.l.length); seen[t] = Math.min(seen[t], (m + 1) / s.l.length); });
    const box = (x0, y0, x1, y1, R, put) => { for (let j = Math.max(0, Math.floor(Math.min(y0, y1) - R)); j <= Math.min(L - 1, Math.max(y0, y1) + R); j++) for (let i = Math.max(0, Math.floor(Math.min(x0, x1) - R)); i <= Math.min(L - 1, Math.max(x0, x1) + R); i++) put(i, j, (j * L + i) * 4); };
    s.l.forEach(([f, t], m) => { const [x0, y0] = P[f], [x1, y1] = P[t], l = Math.hypot(x1 - x0, y1 - y0); box(x0, y0, x1, y1, 5, (i, j, k) => { const u = Math.max(0, Math.min(1, ((i - x0) * (x1 - x0) + (j - y0) * (y1 - y0)) / (l * l))), D = Math.hypot(i - x0 - u * (x1 - x0), j - y0 - u * (y1 - y0)); if (D > 5) return; const v = clamp(Math.exp(-D * D / 1.1) * (u * l < 5 || (1 - u) * l < 5 ? 0 : 1)); if (v >= e[k]) { e[k] = v; e[k + 1] = clamp((m + u) / s.l.length); e[k + 2] = n / 8 * 255; } }); });
    P.forEach(([x, y], m) => box(x, y, x, y, 7, (i, j, k) => { const D = Math.hypot(i - x, j - y); if (D > 7) return; e[k + 3] = Math.max(e[k + 3], clamp(Math.exp(-D * D / 2.6) + 0.22 * Math.exp(-D * D / 12))); e[k + 1] = clamp(seen[m]); e[k + 2] = n / 8 * 255; })); });
  const pic = (data, size, wrap) => { const t = new T.DataTexture(data, size, size); t.wrapS = t.wrapT = wrap; t.magFilter = T.LinearFilter; t.minFilter = T.LinearFilter; t.needsUpdate = true; return t; };
  return made = { tile: pic(d, S, T.RepeatWrapping), lines: pic(e, L, T.ClampToEdgeWrapping) };
}

/* The dust: specks that leave the train, rise, sway and go out. On the bones of the cloth, one more draw, made from the mesh. */
const SPECKS = 260;
function dust(o, u) {
  const G = o.geometry.attributes, C = G.color, ok = []; if (!C || !G.skinIndex) return null; for (let i = 0; i < C.count; i++) if (C.getW(i) > 0.55 && C.getZ(i) > 0.12) ok.push(i);
  if (!ok.length) return null; let seed = 23; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, N = SPECKS, g = new T.BufferGeometry(), at = Array.from({ length: N }, () => ok[ok.length * rnd() | 0]), luck = at.map(() => [rnd(), rnd(), rnd(), rnd()]);
  const part = (a, i, e) => (e ? e === 1 ? a.getY(i) : e === 2 ? a.getZ(i) : a.getW(i) : a.getX(i)), four = (k, from, A = Float32Array) => { const a = new A(N * 4 * k); at.forEach((i, d) => { for (let c = 0; c < 4; c++) for (let e = 0; e < k; e++) a[(d * 4 + c) * k + e] = from(i, e, d, c); }); return new T.BufferAttribute(a, k); };
  g.setAttribute('position', four(3, (i, e) => part(G.position, i, e))); g.setAttribute('skinWeight', four(4, (i, e) => part(G.skinWeight, i, e))); g.setAttribute('skinIndex', four(4, (i, e) => part(G.skinIndex, i, e), Uint16Array)); g.setAttribute('luck', four(4, (i, e, d) => luck[d][e])); g.setAttribute('corner', four(2, (i, e, d, c) => (e ? c > 1 : c === 1 || c === 2) ? 1 : -1));
  const ix = new Uint16Array(N * 6); for (let d = 0; d < N; d++) ix.set([0, 1, 2, 0, 2, 3].map(v => v + d * 4), d * 6); g.setIndex(new T.BufferAttribute(ix, 1));
  const m = new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: `#include <common>
#include <skinning_pars_vertex>
attribute vec4 luck; attribute vec2 corner; uniform float nightTime; varying vec2 vC; varying float vA, vK;
void main() {
  float age = fract( nightTime / ( 4.0 + 4.0 * luck.x ) + luck.y ); vec3 transformed = position;
  #include <skinbase_vertex>
  #include <skinning_vertex>
  vec4 at = modelMatrix * vec4( transformed, 1.0 ); float s = 6.28318 * luck.z;
  at.xyz += vec3( 0.05 * sin( nightTime * 0.7 + s ) + 0.12 * ( luck.w - 0.5 ) * age, 0.05 + 0.42 * age * ( 0.6 + 0.8 * luck.w ), 0.05 * cos( nightTime * 0.6 + s ) + 0.10 * ( luck.z - 0.5 ) * age );
  vec4 mvPosition = viewMatrix * at; float beat = 0.5 + 0.5 * sin( nightTime * ( 2.0 + 3.0 * luck.z ) + s * 3.0 ); vA = smoothstep( 0.0, 0.12, age ) * ( 1.0 - smoothstep( 0.45, 1.0, age ) ) * ( 0.25 + 0.75 * beat ); vK = step( 0.86, luck.w );
  mvPosition.xy += corner * mix( 0.005 + 0.005 * luck.x, 0.022, vK ); vC = corner; gl_Position = projectionMatrix * mvPosition;
}`, fragmentShader: `uniform vec3 nightPale, nightStar; uniform vec4 nightOf; varying vec2 vC; varying float vA, vK;
void main() { float r = dot( vC, vC ), a = exp( - r * 5.0 ) * ( 1.0 - r ); vec2 q = abs( vC ); a = max( a * ( 1.0 - 0.55 * vK ), vK * ( max( 0.0, 1.0 - q.x ) * exp( - q.y * 26.0 ) + max( 0.0, 1.0 - q.y ) * exp( - q.x * 26.0 ) ) ); if ( a <= 0.004 ) discard;
  gl_FragColor = vec4( mix( nightPale, nightStar, 0.6 ), min( a * vA * nightOf.y, 1.0 ) );
#include <colorspace_fragment>
}` });
  const d = new T.SkinnedMesh(g, m); d.name = 'stardust'; d.bind(o.skeleton, o.bindMatrix); d.frustumCulled = false; d.renderOrder = 7; d.raycast = () => {}; return d;
}

/* o: the outfit's mesh or its tulle; call after softLight(), dyeable(), silky(), glowing() and sheer(). map: the light map, whose green is where on the dress the night lies (none = the tulle).
   sky, stars: how strong; Returns { tick(seconds), foam(second, main): the tailor's colours, spray(): the dust }, as the sea does. */
export function night(o, map, { sky = 1, stars = 1 } = {}) {
  const m = o.material, pic = pictures(), u = { nightTime: { value: 0 }, nightOf: { value: new T.Vector4(sky, stars, 0, 0) }, nightUnit: { value: new T.Vector4(o.position.x, o.position.y, o.position.z, o.scale.x) }, nightTile: { value: pic.tile }, nightLines: { value: pic.lines },
    nightDeep: { value: new T.Color() }, nightBlue: { value: new T.Color() }, nightPale: { value: new T.Color() }, nightStar: { value: new T.Color() } }, before = m.onBeforeCompile, key = m.customProgramCacheKey(); if (map) u.nightMap = { value: map };
  m.customProgramCacheKey = () => key + (map ? ':night' : ':night-tulle');
  m.onBeforeCompile = p => {
    before(p); Object.assign(p.uniforms, u);
    p.vertexShader = p.vertexShader.replace('#include <common>', '#include <common>\nuniform vec4 nightUnit; varying vec3 vNight, vNightTo;').replace('#include <project_vertex>', `#include <project_vertex>
  vNight = position * nightUnit.w + nightUnit.xyz; vNightTo = normalize( mvPosition.xyz );`);
    p.fragmentShader = p.fragmentShader.replace('#include <clipping_planes_pars_fragment>', `#include <clipping_planes_pars_fragment>\nvarying vec3 vNight, vNightTo;${map ? '\nuniform sampler2D nightMap;' : ''}${HEAD}`);
    const look = 'vec3 nightN = normalize( vOlN ); vec2 nightLook = clamp( ( vNightTo - nightN * dot( vNightTo, nightN ) ).xy, -0.7, 0.7 ) * vec2( 1.0, -1.0 );';
    p.fragmentShader = p.fragmentShader.replace('#include <opaque_fragment>', map ? `
  float nightHere = texture2D( nightMap, vMapUv ).g;
  if ( nightHere > 0.02 ) { ${look} float nightLit; vec3 c = nightSky( vec2( atan( vNight.x, vNight.z + 0.02 ) * 0.159155 + 0.5, 1.30 - vNight.y ), 1.0, 0.95, nightLook, 0.0, nightLit ); vec3 nightHue = nightBlue / max( max( nightBlue.r, nightBlue.g ), max( nightBlue.b, 1e-3 ) );
    outgoingLight = mix( outgoingLight, outgoingLight * mix( vec3( 1.0 ), nightHue * 1.15, 0.7 ), nightHere ) + ( c + nightBlue * 0.035 ) * nightHere * ( 0.75 + 0.35 * nightN.z ); }      // the satin itself takes the hue of the night, else its sheen stays a grey patch between the clouds
#include <opaque_fragment>` : `
  if ( vColor.a > 0.45 ) { ${look} float nightLit; vec3 c = nightSky( vec2( vColor.g, vColor.b * 1.02 ), 4.0, mix( 0.62, 1.45, vColor.b * vColor.b ), nightLook, 1.0, nightLit );
    float nightVeil = 0.30 + 0.70 * smoothstep( 0.0, 0.8, vColor.a * 2.0 - 1.0 ); diffuseColor.a = max( diffuseColor.a, min( nightLit * 1.5 * nightVeil + 0.0, 0.96 ) ); outgoingLight = outgoingLight * 0.55 + c * mix( 1.15, 0.95, nightVeil ); }
#include <opaque_fragment>`);
  };
  // the tailor's colours: the stars take the second one, the sky the first
  const foam = (hex, main) => { const s = u.nightStar.value, a = new T.Color();
    if (main) { a.set(main); const top = Math.max(a.r, a.g, a.b, 0.02), full = a.clone().multiplyScalar(1 / top), own = 0.35 + 0.65 * Math.min(1, top * 1.6); u.nightDeep.value.copy(full).multiplyScalar(0.05); u.nightBlue.value.copy(full).multiplyScalar(0.42 * own); u.nightPale.value.copy(full).lerp(new T.Color(1, 1, 1), 0.45); }
    else { u.nightDeep.value.setRGB(0.0045, 0.0055, 0.026); u.nightBlue.value.setRGB(0.026, 0.072, 0.31); u.nightPale.value.setRGB(0.50, 0.68, 1.0); }
    if (hex) s.set(hex).lerp(new T.Color(1, 1, 1), 0.25); else s.setRGB(1.0, 0.84, 0.52); };
  foam(null, null); return { uniforms: u, tick(t) { u.nightTime.value = t; }, foam, spray() { const d = !map && o.isSkinnedMesh ? dust(o, u) : null; if (d) o.add(d); return d; } };
}
