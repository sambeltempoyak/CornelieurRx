// The sea in the ocean gown. Nothing of it is recorded: every wave is worked out anew for each picture, from the clock alone, so it never repeats and costs no download.
//   The swell      waves run down the skirt from her waist to the floor and out over the wave on her shoulder. They lift the cloth itself, at every point of the mesh, before her bones move it:
//                  a crest rises, its top runs ahead of its foot, leans over and spills (after Gerstner, whose waves the big film seas are made of). They come in sets, and small water runs across.
//   The white      the painted foam is no paint that lies still: short rollers run through it one behind the other, in the cloth and in the colour, with water between them.
//   The spray      where a crest breaks, drops fly off it.
//   The surf       where a crest goes by, foam comes up on it, thick at its front, and tears open behind it into lace, the way it does on a beach.
//   The light      a web of light lies on the water and wanders, and the painted water sways under it.
// She stands still and the skirt hangs from still bones: only the sea in it moves. The mesh tells where (its tint, COLOR_0): red how far the cloth may rise (none at her waist and where it lies on her skin),
// green how much of the painting is foam already, alpha 1 = this cloth, 0 = her skin and her shoes. The skirt has the upper part of the picture to itself, waist above, hem below, as one plain sheet, so
// the way down the skirt is simply the way down the picture.
import * as T from '../../vendor/three/three.module.min.js';

const PACE = 0.20, WAVES = 2.0, HIGH = 3.0;      // waves that pass one spot in a second (one in five seconds), how many lie on the skirt at once, and how high a crest stands: so many times the kit's `wave`
const SHARED = `
uniform float seaTime; uniform vec4 seaOf;                                      // the height of a ripple in metres, how much surf, how much light, how far down the picture the skirt goes
float seaPhase( vec2 uv, vec3 at ) {                                          // where in its wave a place is: whole numbers are crests. Once round the skirt it comes out the same, so that the wrap moves as one
  float skirt = step( uv.y, seaOf.w ), down = uv.y / seaOf.w, bay = 0.17 * sin( uv.x * 12.5664 + 0.9 * sin( seaTime * 0.17 ) ) + 0.08 * sin( uv.x * 25.1327 - seaTime * 0.23 );
  float a = down * ${WAVES.toFixed(2)} + bay, b = at.y * 2.6 - at.x * 2.2 + 0.10 * sin( at.z * 16.0 );      // on the shoulder it rolls up and outwards
  return mix( b, a, skirt ) - seaTime * ${PACE.toFixed(3)};
}
float seaSet( vec2 uv, vec3 at ) { return 0.72 + 0.28 * sin( mix( at.x * 9.0 + at.y * 5.0, uv.x * 12.5664 + 1.4 * sin( uv.x * 6.2832 + seaTime * 0.11 ), step( uv.y, seaOf.w ) ) - seaTime * 0.41 ); }      // waves come in sets: here a high one, there a low one
float seaRoller( vec2 uv, vec3 at ) {                                         // the white water: many short rollers, one behind the other
  float a = uv.y / seaOf.w * 8.0 + 0.55 * sin( uv.x * 37.6991 + seaTime * 0.35 ) + 0.3 * sin( uv.x * 62.8319 - seaTime * 0.5 ), b = at.y * 9.0 - at.x * 8.0 + 0.5 * sin( at.z * 21.0 + at.x * 13.0 + seaTime * 0.4 );
  return mix( b, a, step( uv.y, seaOf.w ) ) - seaTime * 0.62;
}
vec2 seaCrest( float p ) {                                                    // its height, 0 to 1, and how steep it is: a long back and a short, steep front
  float x = fract( p ), b = 1.0 - x, k = exp( - 15.0 * b * b ), f = exp( - 75.0 * x * x ); return vec2( min( k + f, 1.0 ), 30.0 * b * k - 150.0 * x * f );
}`;
// How a place moves: seaMove (metres) and the normal that goes with it. Shared by the cloth and by the drops that fly off it.
const MOVE = `
  float seaSkirt = step( seaUv0.y, seaOf.w ), seaLow = smoothstep( 0.50, 0.95, seaUv0.y / seaOf.w ), seaFree = color.r * color.a * mix( 1.7 * color.r, 1.0, seaSkirt ), seaP = seaPhase( seaUv0, vSeaAt ), seaHigh = seaFree * seaOf.x * ${HIGH.toFixed(1)} * seaSet( seaUv0, vSeaAt );
  vec3 seaAway = normalize( vec3( vSeaAt.x, 0.0, vSeaAt.z ) + 1e-4 );
  vec3 seaOut = normalize( mix( seaAway + vec3( 0.0, 0.55, 0.0 ), seaAway + 0.45 * seaN + vec3( 0.0, 0.15 + 0.55 * seaLow, 0.0 ), seaSkirt ) );      // both faces of a thick edge go the same way
  vec3 seaDown = mix( vec3( -0.62, 0.78, 0.0 ), normalize( seaAway * ( 0.35 + 1.6 * seaLow ) - vec3( 0.0, 1.0 - 0.9 * seaLow, 0.0 ) ), seaSkirt );
  vec2 seaH = seaCrest( seaP ), seaW = seaCrest( seaRoller( seaUv0, vSeaAt ) );
  float seaChop = 0.5 + 0.5 * sin( mix( vSeaAt.x * 23.0 + vSeaAt.y * 15.0, seaUv0.x * 50.2655 + seaUv0.y * 24.0, seaSkirt ) - seaTime * 1.15 );      // small water that runs across
  float seaFoamy = 0.017 * color.g * seaFree;
  vec3 seaMove = seaOut * ( seaHigh * ( seaH.x + 0.20 * seaChop ) + seaFoamy * seaW.x ) + seaDown * ( seaHigh * ( 1.05 * seaH.x * seaH.x - 0.25 ) + 1.3 * seaFoamy * seaW.x * seaW.x );      // the top runs ahead of the foot: it leans over and spills
`;
const VERTEX = `
attribute vec4 color; uniform vec4 seaUnit; varying vec4 vSea; varying vec3 vSeaAt; varying vec2 vSeaH;${SHARED}`;
const FRAGMENT = `
varying vec4 vSea; varying vec3 vSeaAt; varying vec2 vSeaH; uniform vec3 seaFoam, seaWater; uniform sampler2D seaLace;${SHARED}
float seaBell( float a ) { return exp( - a * a ); }
vec2 seaPlace( vec2 uv ) { return uv.y < seaOf.w ? vec2( uv.x * 2.8, uv.y / seaOf.w * 1.2 ) : vec2( vSeaAt.x + 0.8 * vSeaAt.z, 1.0 - vSeaAt.y ); }      // in metres on the cloth
vec2 seaSway( vec2 uv ) {      // the painted water goes along with each wave, forward on its crest and back in its trough, as real water does; the edges of the sheet stay where they are
  if ( vSea.a < 0.5 || uv.y > seaOf.w ) return uv; vec2 e = vec2( uv.x, uv.y / seaOf.w ), room = smoothstep( vec2( 0.0 ), vec2( 0.08, 0.14 ), e ) * smoothstep( vec2( 0.0 ), vec2( 0.08, 0.14 ), 1.0 - e );
  vec2 q = e * vec2( 21.0, 9.0 ); float s = 6.2832 * seaPhase( uv, vSeaAt );
  return uv + room.x * room.y * ( vec2( 0.0050 * sin( q.y * 1.7 + seaTime * 0.8 + 1.3 * sin( q.x * 0.7 - seaTime * 0.3 ) ), 0.0050 * sin( q.x + seaTime * 0.7 + 1.1 * sin( q.y - seaTime * 0.45 ) ) ) + vSea.r * vec2( 0.003 * sin( s ), - 0.0125 * cos( s ) ) );
}
vec3 ochaSea( vec3 c, vec3 paint, vec2 uv ) {
  if ( vSea.a < 0.5 ) return c;
  vec2 q = seaPlace( uv ), run = vec2( 0.0, seaTime * 0.045 ); float lum = dot( c, vec3( 0.30, 0.59, 0.11 ) ), was = dot( paint, vec3( 0.30, 0.59, 0.11 ) ), painted = smoothstep( 0.36, 0.66, was ), wet = 1.0 - smoothstep( 0.55, 0.85, was );
  vec4 one = texture2D( seaLace, q * vec2( 2.6, 3.4 ) - run * 1.6 ), two = texture2D( seaLace, q * vec2( 6.5, 7.5 ) + vec2( 0.37, 0.11 ) - run * 3.2 );
  float x = fract( seaPhase( uv, vSeaAt ) + 0.10 * ( one.g - 0.5 ) + 0.04 * ( two.g - 0.5 ) ), behind = 1.0 - x, back = 0.5 + 0.5 * cos( 6.2832 * ( behind - 0.10 ) ), big = smoothstep( 0.05, 0.40, vSea.r ), set = seaSet( uv, vSeaAt );
  // light: two nets of it slide over each other and shine where they meet; the back of a wave has more of it than the trough in front
  float net = min( texture2D( seaLace, q * 2.3 + vec2( 0.024, 0.017 ) * seaTime ).b, texture2D( seaLace, q * 2.0 + vec2( 0.5, 0.2 ) - vec2( 0.018, 0.023 ) * seaTime ).b );
  vec3 own = c / max( max( c.r, max( c.g, c.b ) ), 0.08 );
  c *= 1.0 + seaOf.z * wet * big * ( 0.62 * vSeaH.x - 0.20 );                                                        // deep in the trough, bright on the crest
  c *= 1.0 - 0.38 * big * seaBell( ( x - 0.17 ) / 0.075 );                                              // the shadow under the overhang, in front of it
  c += seaOf.z * big * own * mix( vec3( 1.0 ), seaWater * 1.6, 0.5 ) * wet * 0.34 * seaBell( ( x - 0.055 ) / 0.035 );      // the light that comes through the thin top of the wave
  c += seaOf.z * mix( own, vec3( 0.80, 1.0, 0.98 ), 0.45 ) * net * wet * ( 0.10 + 0.26 * back );
  // the white: it is no paint that lies still, but rollers that run through it, water between them
  float r = fract( seaRoller( uv, vSeaAt ) + 0.55 * ( one.g - 0.5 ) + 0.30 * ( two.r - 0.4 ) ), rb = 1.0 - r, hollow = smoothstep( 0.0, 0.10, r ) * smoothstep( 0.14, 0.62, rb );
  hollow *= painted * smoothstep( 0.0, 0.25, vSea.r + 0.4 * vSea.g ) * ( 0.55 + 0.45 * ( 1.0 - vSeaH.x ) );
  c = mix( c, c * seaWater * ( 0.80 + 0.35 * two.b ), hollow * 0.80 );
  c = mix( c, seaFoam * 0.96, painted * 0.7 * exp( - rb * rb * 60.0 ) );                                            // the bright lip of each roller
  // surf: whole along the front of the crest, then holes open in it, then threads are left, then nothing
  float lace = 0.55 * one.r + 0.45 * two.r, left = seaOf.y * big * ( 0.55 + 0.55 * set ) * ( 0.62 * exp( - behind * behind * 420.0 ) + 0.86 * exp( - behind * 3.1 ) ) * ( 0.62 + 0.76 * one.g );
  left += seaOf.y * big * 1.3 * exp( - x * x * 900.0 );                                                            // it spills over the front
  float foam = smoothstep( 1.02 - left, 1.30 - left, lace + 0.16 );
  vec3 white = seaFoam * ( 0.76 + 0.14 * smoothstep( 0.05, 0.55, lum ) + 0.16 * two.r );      // the folds and the little bubbles stay readable in it
  return mix( c, white, foam * 0.94 );
}`;

/* The spray: drops that a crest throws off as it breaks. Each has a place on the foam edge that it always starts from, goes with her bones as the cloth does, and flies for less than a second.
   They are little squares made here from the mesh; one more draw, nothing to download. */
const DROPS = 420, FLY = 0.95;
function spray(o, u) {
  const G = o.geometry.attributes, C = G.color, n = C.count, ok = []; for (let i = 0; i < n; i++) if (C.getW(i) > 0.5 && C.getX(i) > 0.3 && C.getY(i) > 0.45) ok.push(i);
  if (!ok.length || !G.skinIndex) return null; let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, N = DROPS, g = new T.BufferGeometry(), at = Array.from({ length: N }, () => ok[ok.length * rnd() | 0]);
  const part = (a, i, e) => (e ? e === 1 ? a.getY(i) : e === 2 ? a.getZ(i) : a.getW(i) : a.getX(i));
  const four = (k, from) => { const a = new Float32Array(N * 4 * k); at.forEach((i, d) => { for (let c = 0; c < 4; c++) for (let e = 0; e < k; e++) a[(d * 4 + c) * k + e] = from(i, e, d, c); }); return new T.BufferAttribute(a, k); }, luck = at.map(() => [rnd(), rnd(), rnd(), rnd()]);
  g.setAttribute('position', four(3, (i, e) => part(G.position, i, e))); g.setAttribute('normal', four(3, (i, e) => G.normal ? part(G.normal, i, e) : e === 1 ? 1 : 0)); g.setAttribute('uv', four(2, (i, e) => part(G.uv, i, e))); g.setAttribute('color', four(4, (i, e) => part(C, i, e)));
  g.setAttribute('skinWeight', four(4, (i, e) => part(G.skinWeight, i, e))); const J = new Uint16Array(N * 16); at.forEach((i, d) => { for (let c = 0; c < 4; c++) for (let e = 0; e < 4; e++) J[(d * 4 + c) * 4 + e] = part(G.skinIndex, i, e); }); g.setAttribute('skinIndex', new T.BufferAttribute(J, 4));
  g.setAttribute('luck', four(4, (i, e, d) => luck[d][e])); g.setAttribute('corner', four(2, (i, e, d, c) => (e ? c > 1 : c === 1 || c === 2) ? 1 : -1)); const ix = new Uint16Array(N * 6); for (let d = 0; d < N; d++) ix.set([0, 1, 2, 0, 2, 3].map(v => v + d * 4), d * 6); g.setIndex(new T.BufferAttribute(ix, 1));
  const m = new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: `#include <common>
#include <skinning_pars_vertex>
attribute vec4 color, luck; attribute vec2 corner; uniform vec4 seaUnit; varying vec2 vC; varying float vA;${SHARED}
void main() {
  vec2 seaUv0 = uv; vec3 vSeaAt = position * seaUnit.w + seaUnit.xyz, seaN = normalize( normal );${MOVE}
  float age = fract( 1.0 - fract( seaP ) + 0.10 * luck.x ) / ( ${PACE.toFixed(3)} * ${FLY.toFixed(2)} * ( 0.7 + 0.5 * luck.y ) );
  float on = step( age, 1.0 ) * step( 0.50 + 0.30 * luck.z, seaSet( uv, vSeaAt ) );
  vec3 throwTo = seaOut * ( 0.05 + 0.10 * luck.y ) + seaDown * 0.05 * luck.w + vec3( 0.05 * ( luck.w - 0.5 ), 0.09 + 0.15 * luck.z, 0.05 * ( luck.x - 0.5 ) );
  vec3 transformed = position + ( seaMove + throwTo * age - vec3( 0.0, 0.20 * age * age, 0.0 ) ) / seaUnit.w;
  #include <skinbase_vertex>
  #include <skinning_vertex>
  vec4 mvPosition = modelViewMatrix * vec4( transformed, 1.0 );
  mvPosition.xy += corner * on * ( 0.0030 + 0.0055 * luck.x * luck.x ) * ( 1.0 - 0.6 * age ) * smoothstep( 0.0, 0.10, age ); vC = corner; vA = on * ( 1.0 - age * age );
  gl_Position = projectionMatrix * mvPosition;
}`, fragmentShader: `uniform vec3 seaFoam; varying vec2 vC; varying float vA;
void main() { float r = dot( vC, vC ); if ( r > 1.0 || vA <= 0.0 ) discard; gl_FragColor = vec4( seaFoam * ( 0.86 + 0.14 * ( vC.y - vC.x ) ), vA * smoothstep( 1.0, 0.45, r ) * 0.92 );
#include <colorspace_fragment>
}` });
  const d = new T.SkinnedMesh(g, m); d.name = 'spray'; d.bind(o.skeleton, o.bindMatrix); d.frustumCulled = false; d.renderOrder = 6; d.raycast = () => {}; return d;
}

/* The pattern of the foam, made once by code and laid side by side without a seam: red the lace (1 on the threads, 0 in the middle of a hole), green slow cloud, blue the net of light. */
let tile = null;
function pattern(S = 256) {
  if (tile) return tile; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, d = new Uint8Array(S * S * 4), TAU = Math.PI * 2;
  const cells = n => { const p = Array.from({ length: n * n }, (_, i) => [i % n + 0.12 + 0.76 * rnd(), (i / n | 0) + 0.12 + 0.76 * rnd()]);
    return (x, y) => { const i = Math.floor(x), j = Math.floor(y); let a = 9, b = 9; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { const I = i + u, J = j + v, q = p[((J % n + n) % n) * n + (I % n + n) % n], e = Math.hypot(q[0] - (I % n + n) % n + I - x, q[1] - (J % n + n) % n + J - y); if (e < a) { b = a; a = e; } else if (e < b) b = e; } return b - a; }; };
  const big = cells(5), small = cells(11), light = cells(6);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const x = i / S, y = j / S, wx = 0.030 * Math.sin(TAU * (2 * y + 0.7 * Math.sin(TAU * x))) + 0.012 * Math.sin(TAU * (5 * y + x)), wy = 0.030 * Math.sin(TAU * (2 * x + 0.6 * Math.sin(TAU * y))) + 0.012 * Math.sin(TAU * (6 * x - y)), k = (j * S + i) * 4;
    const A = big((x + wx) * 5, (y + wy) * 5), B = small((x + wx) * 11, (y + wy) * 11), L = light((x - wy * 1.4) * 6, (y + wx * 1.4) * 6), cloud = 0.5 + 0.2 * Math.sin(TAU * (x + y + 0.5 * Math.sin(TAU * y))) + 0.18 * Math.sin(TAU * (2 * x - y + 0.4 * Math.sin(TAU * x))) + 0.12 * Math.sin(TAU * (3 * y + x));
    d[k] = 255 * Math.min(1, Math.max(0, 0.62 * Math.exp(-A * 3.2) + 0.38 * Math.exp(-B * 3.0))); d[k + 1] = 255 * Math.min(1, Math.max(0, cloud)); d[k + 2] = 255 * Math.exp(-L * 6.5); d[k + 3] = 255; }
  tile = new T.DataTexture(d, S, S); tile.wrapS = tile.wrapT = T.RepeatWrapping; tile.magFilter = T.LinearFilter; tile.minFilter = T.LinearMipmapLinearFilter; tile.generateMipmaps = true; tile.anisotropy = 4; tile.needsUpdate = true; return tile;
}

/* o: the outfit's mesh; call after softLight(), dyeable() and silky(). wave: how high a wave stands, in metres; surf, light: how much of each; skirt: how much of the picture is the skirt.
   Returns { tick(seconds), foam(hex or null) }: the foam takes the tailor's second colour. */
export function sea(o, { wave = 0.014, surf = 0.8, light = 1, skirt = 0.46 } = {}) {
  const m = o.material, u = { seaTime: { value: 0 }, seaOf: { value: new T.Vector4(wave, surf, light, skirt) }, seaUnit: { value: new T.Vector4(o.position.x, o.position.y, o.position.z, o.scale.x) }, seaLace: { value: pattern() }, seaFoam: { value: new T.Color(0.93, 0.98, 1) }, seaWater: { value: new T.Color() } }, before = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.vertexColors = false;      // the tint is a map of the sea, not a colour
  m.customProgramCacheKey = () => key + ':sea';
  m.onBeforeCompile = p => {
    before(p); Object.assign(p.uniforms, u);
    p.vertexShader = p.vertexShader.replace('#include <common>', '#include <common>' + VERTEX)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
  vSea = color; vSeaAt = position * seaUnit.w + seaUnit.xyz; vec2 seaUv0 = vMapUv; vec3 seaN = normalize( objectNormal );${MOVE}
  vSeaH = vec2( seaH.x, seaW.x ); objectNormal = normalize( seaN - seaDown * clamp( seaHigh * seaH.y * mix( 3.4, ${(WAVES / 1.15).toFixed(3)}, seaSkirt ) + seaFoamy * seaW.y * 8.0, -1.6, 1.0 ) );`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed += seaMove / seaUnit.w;');
    p.fragmentShader = p.fragmentShader.replace('#include <common>', '#include <common>' + FRAGMENT)
      .replace('#include <map_fragment>', 'vec2 seaUv = seaSway( vMapUv ); vec4 seaPaint = texture2D( map, seaUv ); diffuseColor *= seaPaint;')
      .replace('diffuseColor.rgb, vMapUv );', 'diffuseColor.rgb, seaUv );\n  diffuseColor.rgb = ochaSea( diffuseColor.rgb, seaPaint.rgb, vMapUv );');
  };
  // the tailor's colours: the foam takes the second one, the water between the rollers the first
  const foam = (hex, water) => { if (hex) u.seaFoam.value.set(hex).lerp(new T.Color(1, 1, 1), 0.35); else u.seaFoam.value.setRGB(0.93, 0.98, 1); const w = u.seaWater.value; if (water) { w.set(water); const top = Math.max(w.r, w.g, w.b, 0.02); w.multiplyScalar(1 / top).lerp(new T.Color(1, 1, 1), 0.25).multiplyScalar(0.45 + 0.35 * Math.min(1, top)); } else w.setRGB(0.24, 0.60, 0.70); };
  foam(null); return { uniforms: u, tick(t) { u.seaTime.value = t; }, foam, spray() { const d = o.isSkinnedMesh ? spray(o, u) : null; if (d) o.add(d); return d; } };
}
