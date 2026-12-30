// Crystals with a light of their own. An outfit whose line in the kit's sheet has `glow` { map, much } brings one small picture more, its light map (emission map): white where the dress shines by itself, black
// where it does not. There the coloured light of the room (ocha-light.js) no longer dims it, and a flash runs over the facets as she turns, with a slow twinkle in between. It shines in the colour it has, so a
// tailor's colour shines too. How it spreads into the air round a crystal is drawn by ocha-sheer.js.
const FRAG = `
uniform sampler2D glowMap; uniform float glowMuch, glowTime;
vec3 ochaGlow( vec3 lit, vec3 own, vec2 uv ) {
  float e = texture2D( glowMap, uv ).r * glowMuch; if ( e < 0.02 ) return lit;
  vec3 n = normalize( vOlN ); float beat = 0.5 + 0.5 * sin( glowTime * 1.3 + dot( n, vec3( 7.0, 5.0, 3.0 ) ) );
  float flash = smoothstep( 0.90, 0.99, dot( n, vec3( 0.33, 0.37, 0.868 ) ) ) + 0.8 * smoothstep( 0.92, 0.99, dot( n, vec3( -0.50, 0.12, 0.857 ) ) );
  return mix( lit, own * ( 1.12 + 0.22 * beat ) + vec3( 1.0, 0.94, 0.95 ) * ( flash * ( 0.35 + 0.45 * beat ) ), min( e, 1.0 ) );
}`;

// Call after softLight() and dyeable(). Returns tick(seconds).
export function glowing(m, map, { much = 1 } = {}) {
  const u = { glowMap: { value: map }, glowMuch: { value: much }, glowTime: { value: 0 } }, before = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.addEventListener('dispose', () => map.dispose());
  m.customProgramCacheKey = () => key + ':glow';
  m.onBeforeCompile = p => {
    before(p); Object.assign(p.uniforms, u);
    p.fragmentShader = p.fragmentShader.replace('#include <clipping_planes_pars_fragment>', '#include <clipping_planes_pars_fragment>' + FRAG)
      .replace('#include <opaque_fragment>', 'outgoingLight = ochaGlow( outgoingLight, diffuseColor.rgb, vMapUv );\n#include <opaque_fragment>');
  };
  return t => { u.glowTime.value = t; };
}
