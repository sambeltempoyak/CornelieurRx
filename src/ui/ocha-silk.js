// Silk. Her pictures have their light painted in, so a satin dress would keep the same shine however she turns.
// This lays a live one over it, the way a window and a lamp slide over real silk: two soft bands and a rim that
// belong to where the cloth faces, not to the cloth. The folds in her picture bend them (green of the tailor's
// mask: a fold is darker than the middle tone, its crest lighter), so the shine breaks along every pleat.
// It is no reflection of the room and no ray is traced: one picture more to read and some twenty sums per pixel, only on
// an outfit the kit's sheet lists under `silk` { outfit id: strength }. The red of the mask keeps it off skin, boots and gold.
import * as T from '../../vendor/three/three.module.min.js';

const FRAG = `
uniform sampler2D silkMap; uniform float silkOn;
float silkBand( float x, float at, float wide ) { x = ( x - at ) / wide; return exp( - x * x ); }
vec3 ochaSilk( vec3 c, vec2 uv ) {
  vec2 d = texture2D( silkMap, uv ).rg;
  float on = d.r * silkOn; if ( on < 0.02 ) return c;
  vec3 n = normalize( vOlN ); if ( ! gl_FrontFacing ) n = - n;
  float fold = clamp( ( d.g - 0.5 ) * 2.2, -0.8, 0.8 );                        // a crest leans to the light, a fold away from it
  float a = dot( n, vec3( 0.55, 0.62, 0.0 ) ) + 0.34 * fold;                    // how far the cloth leans up and to the lamp
  float b = dot( n, vec3( -0.80, 0.12, 0.0 ) ) + 0.26 * fold;                   // and towards the window behind her other side
  float lamp = 0.62 * silkBand( a, 0.46, 0.20 ) + 0.55 * silkBand( a, 0.52, 0.075 ), pane = 0.42 * silkBand( b, 0.60, 0.15 );
  float rim = 1.0 - clamp( n.z, 0.0, 1.0 ); rim *= rim * 0.5;
  float open = smoothstep( 0.12, 0.62, d.g );                                   // nothing shines at the bottom of a fold
  // satin throws back its own colour with a little of the lamp's white; between the bands it is a touch deeper
  vec3 own = c / max( max( c.r, max( c.g, c.b ) ), 0.05 );
  vec3 shine = mix( own, vec3( 1.0, 0.88, 0.78 ), 0.30 ) * lamp + mix( own, vec3( 0.86, 0.80, 1.0 ), 0.30 ) * pane + own * rim;
  vec3 lit = c * ( 1.0 - 0.20 * ( 1.0 - min( lamp + pane, 1.0 ) ) );
  shine *= open * 0.34;
  return mix( c, lit + shine * ( 1.0 - lit ), on );
}`;

// Call after softLight() and dyeable(): the shine lies on top of both. Returns { set(mask picture, strength) }.
export function silky(m) {
  const u = { silkMap: { value: null }, silkOn: { value: 0 } }, before = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.customProgramCacheKey = () => key + ':silk';
  m.onBeforeCompile = p => {
    before(p); Object.assign(p.uniforms, u);
    p.fragmentShader = p.fragmentShader.replace('#include <clipping_planes_pars_fragment>', '#include <clipping_planes_pars_fragment>' + FRAG)
      .replace('outgoingLight = ochaLight( outgoingLight );', 'outgoingLight = ochaSilk( ochaLight( outgoingLight ), vMapUv );');
  };
  return { uniforms: u, set(tex, much = 1) { u.silkMap.value = tex; u.silkOn.value = tex ? much : 0; } };
}
