// The live shine of a couture dress's second cloth: the sequins of the crimson gown, the batik silk of the kebaya. The main cloth has ocha-silk.js;
// the second one lies in the third picture of the tailor (ocha-dye.js: red = where it is, blue = its folds), so nothing new is loaded but that one.
// The bands slide over the folds as they do on silk. With `sparks`, sequins flash on top of them: every sequin sits a little askew,
// each at its own angle, and lights up for the moment she turns it between the lamp and the one who looks. Seen from far they melt into a glow, so that nothing crackles.
// Only an outfit the kit's sheet lists under `spark` { outfit id: { much, sparks, fine, row } } pays for it.
const FRAG = `
uniform sampler2D sparkMap; uniform vec2 sparkOn; uniform vec4 sparkRow; uniform float sparkFine;
float sparkBand( float x, float at, float wide ) { x = ( x - at ) / wide; return exp( - x * x ); }
vec3 ochaSpark( vec3 c, vec2 uv ) {
  vec3 d = texture2D( sparkMap, uv ).rgb; float on = d.r * sparkOn.x; if ( on < 0.02 ) return c;
  vec3 n = normalize( vOlN ); if ( ! gl_FrontFacing ) n = - n;
  float fold = clamp( ( d.b - 0.5 ) * 2.0, -0.7, 0.7 ), a = dot( n, vec3( 0.55, 0.62, 0.0 ) ) + 0.24 * fold, b = dot( n, vec3( -0.80, 0.12, 0.0 ) ) + 0.18 * fold;
  float lamp = 0.62 * sparkBand( a, 0.46, 0.20 ) + 0.55 * sparkBand( a, 0.52, 0.08 ), pane = 0.42 * sparkBand( b, 0.60, 0.15 ), rim = 1.0 - clamp( n.z, 0.0, 1.0 ); rim *= rim * 0.4;
  // a deep cloth throws back a deeper version of itself: only a pale one gets the white of the lamp, else the crimson would go pink
  float top = max( c.r, max( c.g, c.b ) ), pale = min( c.r, min( c.g, c.b ) ) / max( top, 0.05 ); vec3 own = pow( c / max( top, 0.05 ), vec3( 1.6 ) ); float white = 0.06 + 0.26 * smoothstep( 0.25, 0.75, pale );
  vec3 shine = ( mix( own, vec3( 1.0, 0.88, 0.78 ), white ) * lamp + mix( own, vec3( 0.86, 0.80, 1.0 ), white ) * pane + own * rim ) * smoothstep( 0.10, 0.55, d.b ) * 0.34;
  if ( sparkOn.y > 0.0 ) {
    // sequins of one size all over: the skirt lies in the picture as two long strips, narrow at the waist, so its rows hold fewer or more of them
    vec2 g = vec2( sparkFine ); if ( uv.y < sparkRow.w ) { g.y = sparkRow.z; g.x = mix( sparkRow.x, sparkRow.y, min( fract( 2.0 * floor( uv.y * g.y ) / ( g.y * sparkRow.w ) ) / 0.7, 1.0 ) ); }
    vec2 q = uv * g, w = fwidth( uv ) * g, k = floor( q ), p = q - k - 0.5; float far = smoothstep( 0.5, 1.1, max( w.x, w.y ) );
    vec3 h = fract( sin( vec3( dot( k, vec2( 127.1, 311.7 ) ), dot( k, vec2( 269.5, 183.3 ) ), dot( k, vec2( 419.2, 371.9 ) ) ) ) * 43758.5453 );
    vec3 s = normalize( n + vec3( ( h.xy * 2.0 - 1.0 ) * 0.55, 0.0 ) );       // this one sequin's own way of facing
    float flash = smoothstep( 0.965, 0.995, dot( s, vec3( 0.33, 0.37, 0.868 ) ) ) + 0.7 * smoothstep( 0.965, 0.995, dot( s, vec3( -0.50, 0.12, 0.857 ) ) );
    flash *= smoothstep( 0.46, 0.20, length( p - ( h.zx - 0.5 ) * 0.3 ) );
    shine += mix( own, vec3( 1.0, 0.95, 0.90 ), 0.55 ) * mix( flash, 0.03, far ) * sparkOn.y;
  }
  shine = min( shine, vec3( 1.0 ) ); vec3 lit = c * ( 1.0 - 0.16 * ( 1.0 - min( lamp + pane, 1.0 ) ) );
  #ifdef OCHA_RAYS
    shine *= 1.0 - 0.7 * rtShade; return rtShine( mix( c, lit + shine * ( 1.0 - lit ), on ), d.b, on * 0.6 );
  #endif
  return mix( c, lit + shine * ( 1.0 - lit ), on );
}`;

// Call after softLight() and dyeable(). Returns { set(the tailor's third picture, { much, sparks, fine, row }) }:
// fine = sequins across the whole picture; row = how many across the skirt's strips at the waist and low down, how many rows, and where the strips end.
export function sparkly(m) {
  const u = { sparkMap: { value: null }, sparkOn: { value: [0, 0] }, sparkRow: { value: [0, 0, 0, 0] }, sparkFine: { value: 300 } }, before = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.customProgramCacheKey = () => key + ':spark';
  m.onBeforeCompile = p => {
    before(p); Object.assign(p.uniforms, u);
    p.fragmentShader = p.fragmentShader.replace('#include <clipping_planes_pars_fragment>', '#include <clipping_planes_pars_fragment>' + FRAG)
      .replace('#include <opaque_fragment>', 'outgoingLight = ochaSpark( outgoingLight, vMapUv );\n#include <opaque_fragment>');
  };
  return { uniforms: u, set(tex, { much = 1, sparks = 0, fine = 300, row = [0, 0, 0, 0] }) { u.sparkMap.value = tex; u.sparkOn.value = tex ? [much, sparks] : [0, 0]; u.sparkFine.value = fine; u.sparkRow.value = row; } };
}
