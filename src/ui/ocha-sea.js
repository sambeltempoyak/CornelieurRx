// The sea in the ocean gown. Nothing of it is recorded: every wave is worked out anew for each picture, from the clock alone, so it never repeats and costs no download.
//   The swell      long low waves run down the skirt from her waist to the floor and out over the wave on her shoulder. They lift the cloth itself, at every point of the mesh, before her bones
//                  move it: a crest rises, leans over and goes by (after Gerstner, whose waves the big film seas are made of, kept low and slow, as if the sea were far off).
//   The surf       where a crest goes by, foam comes up on it, thick at its front, and tears open behind it into lace, the way it does on a beach.
//   The light      a web of light lies on the water and wanders, and the painted water sways under it.
// She stands still and the dress falls still: only the sea in it moves. The mesh tells where (its tint, COLOR_0): red how far the cloth may rise (none at her waist and where it lies on her skin),
// green how much of the painting is foam already, alpha 1 = this cloth, 0 = her skin and her shoes. The skirt has the upper part of the picture to itself, waist above, hem below, as one plain sheet, so
// the way down the skirt is simply the way down the picture.
import * as T from '../../vendor/three/three.module.min.js';

const PACE = 0.105, WAVES = 2.15;      // waves that pass one spot in a second (one in nine and a half seconds), and how many lie on the skirt at once
const SHARED = `
uniform float seaTime; uniform vec4 seaOf;                                      // how high the waves are in metres, how much surf, how much light, how far down the picture the skirt goes
float seaPhase( vec2 uv, vec3 at ) {                                          // where in its wave a place is: whole numbers are crests
  float skirt = step( uv.y, seaOf.w ), down = uv.y / seaOf.w, bay = 0.16 * sin( uv.x * 11.0 + 0.6 * sin( seaTime * 0.11 ) ) + 0.07 * sin( uv.x * 27.0 - seaTime * 0.13 );
  float a = down * ${WAVES.toFixed(2)} + bay, b = at.y * 2.6 - at.x * 2.2 + 0.10 * sin( at.z * 16.0 );      // on the shoulder it rolls up and outwards
  return mix( b, a, skirt ) - seaTime * ${PACE.toFixed(3)};
}`;
const VERTEX = `
attribute vec4 color; uniform vec4 seaUnit; varying vec4 vSea; varying vec3 vSeaAt;${SHARED}
vec2 seaSwell( float p ) { float s = 6.2832 * p, c = 0.5 + 0.5 * cos( s ); return vec2( c * sqrt( c ), -sin( s ) * sqrt( c ) ); }      // its height, 0 to 1, and how steep it is there`;
const FRAGMENT = `
varying vec4 vSea; varying vec3 vSeaAt; uniform vec3 seaFoam; uniform sampler2D seaLace;${SHARED}
vec2 seaPlace( vec2 uv ) { return uv.y < seaOf.w ? vec2( uv.x * 2.8, uv.y / seaOf.w * 1.2 ) : vec2( vSeaAt.x + 0.8 * vSeaAt.z, 1.0 - vSeaAt.y ); }      // in metres on the cloth
vec2 seaSway( vec2 uv ) {      // the painted water sways; the edges of the sheet stay where they are
  if ( vSea.a < 0.5 || uv.y > seaOf.w ) return uv; vec2 e = vec2( uv.x, uv.y / seaOf.w ), room = smoothstep( vec2( 0.0 ), vec2( 0.06, 0.12 ), e ) * smoothstep( vec2( 0.0 ), vec2( 0.06, 0.12 ), 1.0 - e );
  vec2 q = e * vec2( 21.0, 9.0 ); return uv + room.x * room.y * vec2( 0.0034 * sin( q.y * 1.7 + seaTime * 0.62 + 1.3 * sin( q.x * 0.7 - seaTime * 0.21 ) ), 0.0042 * sin( q.x + seaTime * 0.47 + 1.1 * sin( q.y - seaTime * 0.33 ) ) );
}
vec3 ochaSea( vec3 c, vec2 uv ) {
  if ( vSea.a < 0.5 ) return c;
  vec2 q = seaPlace( uv ), run = vec2( 0.0, seaTime * 0.022 ); float lum = dot( c, vec3( 0.30, 0.59, 0.11 ) ), wet = 1.0 - smoothstep( 0.55, 0.85, lum );
  vec4 one = texture2D( seaLace, q * vec2( 2.6, 3.4 ) - run * 1.6 ), two = texture2D( seaLace, q * vec2( 6.5, 7.5 ) + vec2( 0.37, 0.11 ) - run * 3.2 );
  float x = fract( seaPhase( uv, vSeaAt ) + 0.16 * ( one.g - 0.5 ) + 0.05 * ( two.g - 0.5 ) ), behind = 1.0 - x, back = 0.5 + 0.5 * cos( 6.2832 * ( behind - 0.10 ) );
  // light: two nets of it slide over each other and shine where they meet; the back of a wave has more of it than the trough in front
  float net = min( texture2D( seaLace, q * 2.3 + vec2( 0.016, 0.011 ) * seaTime ).b, texture2D( seaLace, q * 2.0 + vec2( 0.5, 0.2 ) - vec2( 0.012, 0.015 ) * seaTime ).b );
  vec3 own = c / max( max( c.r, max( c.g, c.b ) ), 0.08 );
  c *= 1.0 + seaOf.z * wet * ( 0.24 * back - 0.13 );
  c += seaOf.z * mix( own, vec3( 0.80, 1.0, 0.98 ), 0.45 ) * net * wet * ( 0.10 + 0.26 * back );
  // surf: whole along the front of the crest, then holes open in it, then threads are left, then nothing
  float lace = 0.55 * one.r + 0.45 * two.r, left = seaOf.y * smoothstep( 0.05, 0.40, vSea.r ) * smoothstep( 0.0, 0.015, behind ) * ( 0.42 * exp( - behind * behind * 900.0 ) + 0.80 * exp( - behind * 2.9 ) ) * ( 0.62 + 0.76 * one.g );
  float foam = smoothstep( 1.02 - left, 1.34 - left, lace + 0.16 );
  vec3 white = seaFoam * ( 0.70 + 0.16 * smoothstep( 0.05, 0.55, lum ) + 0.16 * two.r );      // the folds and the little bubbles stay readable in it
  return mix( c, white, foam * 0.92 );
}`;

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
  const m = o.material, u = { seaTime: { value: 0 }, seaOf: { value: new T.Vector4(wave, surf, light, skirt) }, seaUnit: { value: new T.Vector4(o.position.x, o.position.y, o.position.z, o.scale.x) }, seaLace: { value: pattern() }, seaFoam: { value: new T.Color(0.93, 0.98, 1) } }, before = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.vertexColors = false;      // the tint is a map of the sea, not a colour
  m.customProgramCacheKey = () => key + ':sea';
  m.onBeforeCompile = p => {
    before(p); Object.assign(p.uniforms, u);
    p.vertexShader = p.vertexShader.replace('#include <common>', '#include <common>' + VERTEX)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
  vSea = color; vSeaAt = position * seaUnit.w + seaUnit.xyz; float seaP = seaPhase( vMapUv, vSeaAt ); vec2 seaH = seaSwell( seaP ); vec3 seaN = normalize( objectNormal );
  vec3 seaDown = mix( vec3( -0.62, 0.78, 0.0 ), normalize( vec3( vSeaAt.x * 0.7, -1.0, vSeaAt.z * 0.7 ) ), step( vMapUv.y, seaOf.w ) ); seaDown = normalize( seaDown - seaN * dot( seaN, seaDown ) );
  float seaR = 0.22 * sin( vSeaAt.x * 23.0 + vSeaAt.y * 11.0 - seaTime * 0.55 ) + 0.16 * sin( vSeaAt.z * 27.0 - vSeaAt.y * 17.0 - seaTime * 0.71 );      // small water between the waves
  vec3 seaMove = color.r * color.a * seaOf.x * ( seaN * ( seaH.x + seaR ) + seaDown * ( 0.55 * seaH.y ) );
  objectNormal = normalize( seaN - seaDown * ( seaH.y * color.r * color.a * seaOf.x * 21.0 ) );`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed += seaMove / seaUnit.w;');
    p.fragmentShader = p.fragmentShader.replace('#include <common>', '#include <common>' + FRAGMENT)
      .replace('#include <map_fragment>', 'vec2 seaUv = seaSway( vMapUv ); diffuseColor *= texture2D( map, seaUv );')
      .replace('diffuseColor.rgb, vMapUv );', 'diffuseColor.rgb, seaUv );\n  diffuseColor.rgb = ochaSea( diffuseColor.rgb, vMapUv );');
  };
  return { uniforms: u, tick(t) { u.seaTime.value = t; }, foam(hex) { if (hex) u.seaFoam.value.set(hex).lerp(new T.Color(1, 1, 1), 0.35); else u.seaFoam.value.setRGB(0.93, 0.98, 1); } };
}
