// The snow in Selene, the ivory satin gown. Like the night in Nyx it is no film: every flake is worked out as it is drawn, from the clock alone, so it never repeats and costs no download.
//   The dusk     satin this pale has no room for white flakes, so slow clouds of moonlit blue pass over it, light on the bodice and a little deeper down the skirt. The satin's own shine stays on top.
//   The flakes   four depths of them, falling down the cloth at their own pace, each with a little sway: fine far ones, soft ones, and now and then a near one that is a crystal with six arms, turning as it falls.
//   The fallen   snow gathers along the hem and glitters as she moves.
// Nothing is added to the dress and its shape is not touched. It lies where the tailor's mask says satin (the red that ocha-silk.js reads already), so her skin, the fur, the gloves and the heels stay out of it.
// A flake is round to the eye wherever it lies: its distance is measured on the screen, not on the cloth, or it would be drawn out over the wide hem and squeezed in the folds.
import * as T from '../../vendor/three/three.module.min.js';

const HEAD = `
uniform float snowTime; uniform vec4 snowOf; uniform vec3 snowDusk, snowWhite; varying vec3 vSnow, vSnowTo;
float snowHash( vec2 p ) { vec3 a = fract( vec3( p.xyx ) * vec3( 0.1031, 0.1030, 0.0973 ) ); a += dot( a, a.yzx + 33.33 ); return fract( ( a.x + a.y ) * a.z ); }
float snowSoft( vec2 p, float n ) { vec2 k = floor( p ), f = p - k; f *= f * ( 3.0 - 2.0 * f ); float a = mod( k.x, n ), b = mod( k.x + 1.0, n ); return mix( mix( snowHash( vec2( a, k.y ) ), snowHash( vec2( b, k.y ) ), f.x ), mix( snowHash( vec2( a, k.y + 1.0 ) ), snowHash( vec2( b, k.y + 1.0 ) ), f.x ), f.y ); }
float snowCrystal( vec2 d, float r, float R, float turn, float px ) {      // six arms with two pairs of twigs each
  float a = mod( atan( d.y, d.x + 1e-6 ) + turn, 1.047198 ) - 0.523599; vec2 p = r * vec2( cos( a ), abs( sin( a ) ) ); float w = max( 0.055 * R, 0.55 * px ), s = exp( - p.y * p.y / ( w * w ) ) * ( 1.0 - smoothstep( 0.86 * R, R, p.x ) );
  for ( int i = 0; i < 2; i ++ ) { float at = i == 0 ? 0.42 : 0.68, l = i == 0 ? 0.30 : 0.20; vec2 q = p - vec2( at * R, 0.0 ); float along = dot( q, vec2( 0.5, 0.866 ) ), off = dot( q, vec2( 0.866, - 0.5 ) ); s = max( s, 0.85 * exp( - off * off / ( w * w ) ) * step( 0.0, along ) * ( 1.0 - smoothstep( 0.8 * l * R, l * R, along ) ) ); }
  return max( s, exp( - r * r / ( 0.02 * R * R ) ) );
}
float snowFair( vec4 J, float det, float wide ) { return smoothstep( 0.07, 0.20, abs( det ) * wide / ( ( J.x * J.x + J.z * J.z ) * wide * wide + J.y * J.y + J.w * J.w ) ); }      // 0 where the cloth is seen from its edge: there a flake would be a splinter
float snowFall( vec2 q, vec4 J, vec2 look, vec4 lookJ, float wide, float deep, float n, float cell, float pace, float size, float gem, float px ) {      // one depth: at most one flake in a cell
  vec2 s = vec2( deep / wide, deep ); q += look * s; J += lookJ * s.xyxy; float det = J.x * J.w - J.z * J.y; if ( abs( det ) < 1e-12 ) return 0.0;
  float X = q.x * n, col = floor( X ), c = mod( col, n ), own = snowHash( vec2( c, deep * 913.0 + 3.0 ) ), Y = q.y / cell - snowTime * pace * ( 0.80 + 0.45 * own ) / cell + own * 17.0, row = floor( Y );
  vec2 k = vec2( c, row + deep * 7331.0 ); float h = snowHash( k ), h2 = snowHash( k.yx + 17.0 ), h3 = snowHash( k + 51.0 ); if ( h2 < 0.25 ) return 0.0; float fair = snowFair( J, det, wide );
  vec2 at = vec2( 0.5 + 0.34 * ( h - 0.5 ) + 0.13 * sin( snowTime * ( 0.5 + 0.5 * h3 ) + h * 40.0 ), 0.5 + 0.40 * ( h3 - 0.5 ) ), e = ( vec2( X - col, Y - row ) - at ) * vec2( 1.0 / n, cell );
  vec2 d = vec2( J.w * e.x - J.z * e.y, J.x * e.y - J.y * e.x ) / det * px; float r = length( d );      // back to the screen, in metres
  if ( gem > 0.5 && h2 > 0.82 ) { float R = size * ( 1.7 + 2.3 * h * h ); if ( r > R ) return 0.0; return fair * mix( 0.62, 1.0, h ) * ( 0.92 * snowCrystal( d, r, R, h * 6.0 + snowTime * ( h - 0.5 ) * 0.7, px ) + 0.16 * ( 1.0 - r / R ) ); }
  float z = max( size * ( 0.55 + 0.75 * h * h ), 0.62 * px ); return fair * exp( - r * r / ( z * z ) ) * mix( 0.60, 1.0, h3 ) * min( 1.0, size / ( 0.5 * px ) );
}
vec3 ochaSnow( vec3 c, float on, vec3 n ) {
  float r2 = max( dot( vSnow.xz, vSnow.xz ), 0.0025 ), r = sqrt( r2 ), wide = 6.28318 * r; vec2 q = vec2( atan( vSnow.x, vSnow.z ) * 0.159155 + 0.5, 1.34 - vSnow.y + 0.85 * max( r - 0.16, 0.0 ) );
  vec3 px3 = dFdx( vSnow ), py3 = dFdy( vSnow ); float k = 0.85 * step( 0.16, r ) / r;      // how the place on the cloth changes from one pixel to the next, without the seam at her back
  vec4 J = vec4( ( vSnow.z * px3.x - vSnow.x * px3.z ) / r2 * 0.159155, - px3.y + k * dot( vSnow.xz, px3.xz ), ( vSnow.z * py3.x - vSnow.x * py3.z ) / r2 * 0.159155, - py3.y + k * dot( vSnow.xz, py3.xz ) );
  float px = max( length( vec2( dFdx( vSnowTo.x ), dFdy( vSnowTo.x ) ) ), 1e-5 ); vec3 to = normalize( vSnowTo ); vec2 look = clamp( ( to - n * dot( to, n ) ).xy, -0.7, 0.7 ) * vec2( 1.0, -1.0 ); vec4 lookJ = vec4( dFdx( look ), dFdy( look ) );
  float cloud = 0.6 * snowSoft( vec2( q.x * 6.0 + 0.020 * snowTime, q.y * 4.0 - 0.050 * snowTime ), 6.0 ) + 0.4 * ( 0.5 + 0.25 * ( sin( q.x * 43.98 - 0.10 * snowTime + 2.0 * sin( q.y * 7.0 ) ) + sin( q.y * 17.0 - 0.15 * snowTime + 1.7 * sin( q.x * 25.13 ) ) ) );
  float low = smoothstep( 0.05, 0.75, q.y ), lie = smoothstep( 1.12, 1.50, q.y + 0.22 * ( cloud - 0.5 ) );
  vec3 dusk = mix( c, vec3( dot( c, vec3( 0.30, 0.55, 0.15 ) ) ), 0.85 * snowOf.z ) * snowDusk; c = mix( c, dusk, on * 0.9 * snowOf.y * mix( 0.22, 1.0, low ) * clamp( 0.40 + 0.95 * cloud, 0.0, 1.0 ) * ( 1.0 - 0.75 * lie ) );
  float full = smoothstep( 0.20, 0.42, r );      // where the skirt is wide its cells are wide: there more of them fall
  float f = 0.60 * snowFall( q, J, look, lookJ, wide, 0.050, 43.0, 0.034, 0.045, 0.0017, 0.0, px );
  f = max( f, 0.80 * snowFall( q, J, look, lookJ, wide, 0.022, 27.0, 0.058, 0.070, 0.0030, 0.0, px ) ); f = max( f, snowFall( q, J, look, lookJ, wide, 0.004, 13.0, 0.115, 0.100, 0.0046, 1.0, px ) );
  if ( full > 0.0 ) f = max( f, full * 0.85 * snowFall( q, J, look, lookJ, wide, 0.007, 53.0, 0.056, 0.080, 0.0033, 1.0, px ) );
  // the glitter of frost: a grain lights up when the cloth faces the one way it likes
  float det = J.x * J.w - J.z * J.y, w = 0.0, glint = 0.0;
  if ( abs( det ) > 1e-12 ) { vec2 n2 = vec2( mix( 190.0, 520.0, full ), 0.0060 ), g = vec2( q.x * n2.x, q.y / n2.y ), gk = floor( g ), e = ( g - gk - 0.5 - 0.5 * vec2( snowHash( gk + 5.0 ) - 0.5, snowHash( gk + 29.0 ) - 0.5 ) ) * vec2( 1.0 / n2.x, n2.y ); w = snowHash( gk );
    float grain = max( 0.0011, 0.55 * px ), far = length( vec2( J.w * e.x - J.z * e.y, J.x * e.y - J.y * e.x ) / det ) * px, beat = 0.5 + 0.5 * sin( dot( n, vec3( 23.0, 19.0, 11.0 ) ) + w * 90.0 + snowTime * ( 0.6 + w ) ); beat *= beat; beat *= beat; beat *= beat;
    glint = snowFair( J, det, wide ) * step( 0.5, w ) * beat * beat * exp( - far * far / ( grain * grain ) ) * ( 0.10 + 0.90 * lie ); }
  c = mix( c, snowWhite * 0.93, mix( 0.24, 0.42, snowOf.z ) * lie * on * snowOf.x ); return mix( c, snowWhite, min( ( f + 0.9 * glint ) * on * snowOf.x, 1.0 ) );
}`;

/* o: the outfit's mesh; call after softLight(), dyeable() and silky(), whose mask it reads. flakes, dusk: how strong. Returns { tick(seconds), foam(second, main): the tailor's colours, spray() }, as the night does. */
export function snow(o, { flakes = 1, dusk = 1 } = {}) {
  const m = o.material, u = { snowTime: { value: 0 }, snowOf: { value: new T.Vector4(flakes, dusk, 0, 0) }, snowUnit: { value: new T.Vector4(o.position.x, o.position.y, o.position.z, o.scale.x) }, snowDusk: { value: new T.Color() }, snowWhite: { value: new T.Color() } }, before = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.customProgramCacheKey = () => key + ':snow';
  m.onBeforeCompile = p => {
    before(p); Object.assign(p.uniforms, u);
    p.vertexShader = p.vertexShader.replace('#include <common>', '#include <common>\nuniform vec4 snowUnit; varying vec3 vSnow, vSnowTo;').replace('#include <project_vertex>', `#include <project_vertex>
  vSnow = position * snowUnit.w + snowUnit.xyz; vSnowTo = mvPosition.xyz;`);
    p.fragmentShader = p.fragmentShader.replace('#include <clipping_planes_pars_fragment>', '#include <clipping_planes_pars_fragment>' + HEAD).replace('#include <opaque_fragment>', `{ float snowOn = smoothstep( 0.35, 0.85, texture2D( silkMap, vMapUv ).r ) * step( 0.001, silkOn ); if ( snowOn > 0.0 ) outgoingLight = ochaSnow( outgoingLight, snowOn, normalize( gl_FrontFacing ? vOlN : - vOlN ) ); }
#include <opaque_fragment>`);
  };
  // the tailor's colours: the flakes keep a breath of the second one (the fur's); the dusk is bluest on the ivory she comes in and quieter on a dyed satin, which has a colour of its own to show
  const foam = (hex, main) => { u.snowWhite.value.setRGB(1, 1, 1); if (hex) u.snowWhite.value.lerp(new T.Color(hex), 0.18); if (main) u.snowDusk.value.setRGB(0.60, 0.66, 0.80); else u.snowDusk.value.setRGB(0.40, 0.55, 0.86); u.snowOf.value.z = main ? 0 : 1; };
  foam(null, null); return { uniforms: u, tick(t) { u.snowTime.value = t; }, foam, spray() { return null; } };
}
