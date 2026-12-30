// Silk. Her pictures have their light painted in, so a satin dress would keep the same shine however she turns.
// This lays a live one over it, the way a window and a lamp slide over real silk: two soft bands and a rim that
// belong to where the cloth faces, not to the cloth. The folds in her picture bend them (green of the tailor's
// mask: a fold is darker than the middle tone, its crest lighter), so the shine breaks along every pleat.
// It is no reflection of the room and no ray is traced: one picture more to read and some twenty sums per pixel, only on
// an outfit the kit's sheet lists under `shine` { outfit id: { kind, much, on } } (or, older, under `silk` { id: strength }).
// `kind` is a row of SHINE below; `on` is the channel of the tailor's mask that says where: 'r' = the cloth she can dye,
// 'b' = a mark of its own, for an outfit where another piece shines (a skirt under a knitted jumper). Skin, wool and gold stay out.
import * as T from '../../vendor/three/three.module.min.js';

// lamp, core, pane, rim: how strong the wide band, its bright middle, the window's band and the edge are
// wide: how broad those three bands are. fold: how much a fold bends them. white: how much of the lamp's own light is in the shine
// deep: how much darker the cloth goes between the bands (white cloth has no room to get lighter). gain: all of it. nacre: mother-of-pearl tint
export const SHINE = {
  satin:   { lamp: 0.62, core: 0.55, pane: 0.42, rim: 0.50, wide: [0.20, 0.075, 0.15], fold: 0.34, white: 0.30, deep: 0.20, gain: 0.34, nacre: 0 },
  evening: { lamp: 0.62, core: 0.60, pane: 0.46, rim: 0.42, wide: [0.20, 0.080, 0.15], fold: 0.34, white: 0.10, deep: 0.26, gain: 0.36, nacre: 0 },      // satin in a deep colour: with less of the lamp in it crimson stays crimson
  pearl:   { lamp: 0.70, core: 0.60, pane: 0.55, rim: 0.35, wide: [0.20, 0.085, 0.16], fold: 0.50, white: 0.55, deep: 0.32, gain: 0.75, nacre: 1 },
  leather: { lamp: 0.24, core: 0.86, pane: 0.50, rim: 0.14, wide: [0.20, 0.072, 0.105], fold: 0.44, white: 0.72, deep: 0.20, gain: 0.38, nacre: 0 },
};

const FRAG = `
uniform sampler2D silkMap; uniform float silkOn, silkMark; uniform vec4 silkBands, silkWide, silkTone;
float silkBand( float x, float at, float wide ) { x = ( x - at ) / wide; return exp( - x * x ); }
vec3 ochaSilk( vec3 c, vec2 uv ) {
  vec3 d = texture2D( silkMap, uv ).rgb;
  float on = mix( d.r, d.b, silkMark ) * silkOn; if ( on < 0.02 ) return c;
  vec3 n = normalize( vOlN ); if ( ! gl_FrontFacing ) n = - n;
  float fold = clamp( ( d.g - 0.5 ) * 2.2, -0.8, 0.8 );                        // a crest leans to the light, a fold away from it
  float a = dot( n, vec3( 0.55, 0.62, 0.0 ) ) + silkWide.w * fold;                    // how far the cloth leans up and to the lamp
  float b = dot( n, vec3( -0.80, 0.12, 0.0 ) ) + 0.765 * silkWide.w * fold;                   // and towards the window behind her other side
  float lamp = silkBands.x * silkBand( a, 0.46, silkWide.x ) + silkBands.y * silkBand( a, 0.52, silkWide.y ), pane = silkBands.z * silkBand( b, 0.60, silkWide.z );
  float rim = 1.0 - clamp( n.z, 0.0, 1.0 ); rim *= rim * silkBands.w;
  float open = smoothstep( 0.12, 0.62, d.g );                                   // nothing shines at the bottom of a fold
  // satin throws back its own colour with a little of the lamp's white; between the bands it is a touch deeper
  vec3 own = c / max( max( c.r, max( c.g, c.b ) ), 0.05 );
  vec3 shine = mix( own, vec3( 1.0, 0.88, 0.78 ), silkTone.x ) * lamp + mix( own, vec3( 0.86, 0.80, 1.0 ), silkTone.x ) * pane + own * rim;
  vec3 lit = c * ( 1.0 - silkTone.y * ( 1.0 - min( lamp + pane, 1.0 ) ) );
  lit *= mix( vec3( 1.0 ), mix( vec3( 0.955, 0.975, 1.025 ), vec3( 1.025, 0.97, 0.975 ), 0.5 + 0.5 * n.x ), silkTone.w );   // pearl turns from rose to blue round her
  shine *= open * silkTone.z * mix( 1.0, mix( 0.5, 1.0, max( c.r, max( c.g, c.b ) ) ), silkTone.w );   // dyed dark, the same dress wants half of it
  #ifdef OCHA_RAYS
    shine *= 1.0 - 0.7 * rtShade; return rtShine( mix( c, lit + shine * ( 1.0 - lit ), on ), d.g, on );
  #endif
  return mix( c, lit + shine * ( 1.0 - lit ), on );
}`;

// Call after softLight() and dyeable(): the shine lies on top of both. Returns { set(mask picture, strength) }.
export function silky(m, kind = 'satin', on = 'r') {
  const k = SHINE[kind] || SHINE.satin, four = (...v) => ({ value: new T.Vector4(...v) });
  const u = { silkMap: { value: null }, silkOn: { value: 0 }, silkMark: { value: on === 'b' ? 1 : 0 }, silkBands: four(k.lamp, k.core, k.pane, k.rim), silkWide: four(...k.wide, k.fold), silkTone: four(k.white, k.deep, k.gain, k.nacre) }, before = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.customProgramCacheKey = () => key + ':silk';
  m.onBeforeCompile = p => {
    before(p); Object.assign(p.uniforms, u);
    p.fragmentShader = p.fragmentShader.replace('#include <clipping_planes_pars_fragment>', '#include <clipping_planes_pars_fragment>' + FRAG)
      .replace('outgoingLight = ochaLight( outgoingLight );', 'outgoingLight = ochaSilk( ochaLight( outgoingLight ), vMapUv );');
  };
  return { uniforms: u, set(tex, much = 1) { u.silkMap.value = tex; u.silkOn.value = tex ? much : 0; } };
}
