// The tailor's dye. Each outfit has one picture with its light already in it,
// so a new colour cannot simply be laid over it: black would stay black and
// white would go flat. The kit brings a second small picture per outfit
// (dyemask.py) that says two things about every spot:
//   red    how much of it is the cloth that can be dyed (skin, buttons, belts,
//          shoes and prints are not)
//   green  how its light compares with the cloth's own middle tone, as
//          sqrt(ratio / 4): 0.5 is the middle, less is a fold, more a highlight
// The new cloth is the chosen colour times that light. Folds, seams and knit
// come from the outfit itself; only the colour is new.
import * as T from '../../vendor/three/three.module.min.js';

const FRAG = `
uniform sampler2D dyeMap; uniform vec3 dyeCol; uniform float dyeOn, dyeSoft;
vec3 ochaDye( vec3 c, vec2 uv ) {
  vec2 d = texture2D( dyeMap, uv ).rg;
  float light = pow( 4.0 * d.g * d.g, dyeSoft );
  // a fold deepens the colour; a highlight brightens it, with a trace of white, and eases off before it burns out
  vec3 cloth = dyeCol * light + vec3( 0.05 ) * max( light - 1.0, 0.0 );
  cloth = mix( cloth, 1.0 - 0.3 * exp( ( 0.7 - cloth ) / 0.3 ), step( 0.7, cloth ) );
  return mix( c, cloth, d.r * dyeOn );
}`;

// Give an outfit's material a dye. Call after softLight(): the light falls on the new colour too.
// Returns { set(hex or null) }.
export function dyeable(m) {
  const u = { dyeMap: { value: null }, dyeCol: { value: new T.Color() }, dyeOn: { value: 0 }, dyeSoft: { value: 1 } };
  const before = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.customProgramCacheKey = () => key + ':dye';
  m.onBeforeCompile = p => {
    before(p); Object.assign(p.uniforms, u);
    p.fragmentShader = p.fragmentShader.replace('#include <common>', '#include <common>' + FRAG)
      .replace('#include <map_fragment>', '#include <map_fragment>\n  diffuseColor.rgb = ochaDye( diffuseColor.rgb, vMapUv );');
  };
  // the soft light lifts every colour a little; dyed slightly deeper, it lands on the one that was picked
  return {
    uniforms: u,
    set(hex, tex, soft = 1) { u.dyeOn.value = hex && tex ? 1 : 0; if (hex) u.dyeCol.value.set(hex).multiplyScalar(0.78); if (tex) u.dyeMap.value = tex; u.dyeSoft.value = soft; },
  };
}
