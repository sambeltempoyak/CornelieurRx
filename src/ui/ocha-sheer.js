// Tulle: the see-through train of the black crystal gown. It is a mesh of its own in the outfit's file, on the same bones and with the same picture; its material is called `sheer`.
// How much one sees through it depends on two things: how close the weave is there (dense down the middle of the train, thinning to clear edges; the mesh carries it at every point), and how one looks at
// it, as with real tulle: straight on it is a breath of black, along a fold the threads stand close together and it goes dark. That is what draws the folds. Fine gathers and scattered specks of crystal are
// worked out here, so no picture is loaded for them. It is drawn after everything else and writes no depth, so her legs and the lining behind it stay seen: one draw.
// The mesh tells it all in its tint. Alpha from half up = cloth: red the light on it, green and blue where on the cloth (across, down), alpha the weave from clear to dense.
// Alpha below half = a light on a crystal: a small square that always faces the player, red and green its corner, blue its size (1 = half a metre); alpha 0 a round glow, a quarter a flare at its tip.
const HEAD = `
uniform vec4 sheerOf; uniform float sheerTime;
float sheerHash( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
float sheerGather( float x ) { float i = floor( x ), f = x - i; f = f * f * ( 3.0 - 2.0 * f ); return mix( sheerHash( vec2( i, 7.0 ) ), sheerHash( vec2( i + 1.0, 7.0 ) ), f ); }`;

// Call after softLight() (it brings the direction every place faces) and dyeable(). edge, middle: how close the weave is, seen straight on, at the edges and down the middle; glow: how strong the
// lights are; specks: how strong the scattered crystals; plain: the graphics chip gets no soft light. Returns tick(seconds), for the slow twinkle.
export function sheer(m, { edge = 0.2, middle = 0.88, glow = 0.6, specks = 0.8 } = {}, plain = false) {
  m.vertexColors = true; m.transparent = true; m.depthWrite = false; m.forceSinglePass = true;      // both sides in one go: it is one colour, so which layer comes first is not seen
  const u = { sheerOf: { value: [edge, middle, glow, specks] }, sheerTime: { value: 0 } };
  if (plain) { m.vertexColors = false; m.opacity = (edge + middle) / 2; return () => {}; }          // the squares have no width of their own, so they are not seen here
  const before = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.customProgramCacheKey = () => key + ':sheer';
  m.onBeforeCompile = p => {
    before(p); Object.assign(p.uniforms, u);
    p.vertexShader = p.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
  if ( color.a < 0.4 ) {
    float wide = color.b * 0.5;
    mvPosition.xyz += vec3( ( color.rg * 2.0 - 1.0 ) * wide, wide * 0.18 ); gl_Position = projectionMatrix * mvPosition;
  }`);
    p.fragmentShader = p.fragmentShader.replace('#include <common>', '#include <common>' + HEAD)
      .replace('#include <color_fragment>', 'if ( vColor.a > 0.45 ) diffuseColor.rgb *= vColor.r;')
      .replace('#include <opaque_fragment>', `
  if ( vColor.a < 0.45 ) {
    vec2 q = vColor.rg * 2.0 - 1.0; float r = length( q ), beat = 0.72 + 0.28 * sin( sheerTime * 1.7 + vColor.b * 91.0 + vOlP.x * 9.0 + vOlP.y * 5.0 ), a;
    if ( vColor.a < 0.12 ) a = 0.55 * pow( max( 1.0 - r, 0.0 ), 2.2 );
    else { q = abs( q ); float s = max( 0.0, 1.0 - q.x ) * exp( - q.y * 34.0 ) + max( 0.0, 1.0 - q.y * 1.5 ) * exp( - q.x * 34.0 ); a = min( 1.0, beat * ( s * s * 1.1 + 1.3 * pow( max( 1.0 - r * 2.4, 0.0 ), 3.0 ) ) ); }
    outgoingLight = mix( diffuseColor.rgb, vec3( 1.0, 0.90, 0.93 ), 0.35 ); diffuseColor.a = a * sheerOf.z;
  } else {
    float weave = vColor.a * 2.0 - 1.0, face = abs( normalize( vOlN ).z ), w = fwidth( vColor.g ), fine = 1.0 - smoothstep( 0.25, 0.8, w * 210.0 );
    weave = clamp( weave + ( sheerGather( vColor.g * 70.0 ) - 0.5 ) * 0.26 + ( sheerGather( vColor.g * 210.0 ) - 0.5 ) * 0.22 * fine, 0.0, 1.0 );
    float thick = 1.0 - pow( 1.0 - mix( sheerOf.x, sheerOf.y, weave ), 1.0 / max( pow( face, 0.7 ), 0.34 ) );
    vec2 g = vColor.gb * vec2( 150.0, 100.0 ), k = floor( g ); float h = sheerHash( k ), wide = max( fwidth( g.x ), fwidth( g.y ) );
    vec2 c = g - k - 0.5 - 0.6 * ( vec2( sheerHash( k + 3.0 ), sheerHash( k + 9.0 ) ) - 0.5 );
    float speck = step( 0.78, h ) * smoothstep( 0.13 + 0.35 * wide, 0.03, length( c ) ) * ( 0.35 + 0.65 * pow( 0.5 + 0.5 * sin( h * 700.0 + sheerTime * ( 0.6 + h ) + vOlN.x * 9.0 ), 3.0 ) ) * sheerOf.w * ( 1.0 - smoothstep( 0.5, 1.1, wide ) );
    outgoingLight = mix( outgoingLight, vec3( 1.0, 0.95, 0.97 ), speck ); diffuseColor.a = max( thick, speck );
  }
#include <opaque_fragment>`);
  };
  return t => { u.sheerTime.value = t; };
}
