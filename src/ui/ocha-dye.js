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
//
// The couture dresses have three colours of their own: the main cloth as above, a second cloth and the shoes. For those the
// kit brings a third picture: red the second cloth, green the shoes, blue the light of both. Where the second cloth is the
// lining (`inside`), it is simply the back of the main one. Only these dresses pay for the extra reading.
import * as T from '../../vendor/three/three.module.min.js';

const FRAG = `
uniform sampler2D dyeMap; uniform vec3 dyeCol; uniform float dyeOn, dyeSoft;
vec3 ochaCloth( vec3 col, float g, float soft ) {
  float light = pow( 4.0 * g * g, soft );
  // a fold deepens the colour; a highlight brightens it, with a trace of white, and eases off before it burns out
  vec3 cloth = col * light + vec3( 0.05 ) * max( light - 1.0, 0.0 );
  return mix( cloth, 1.0 - 0.3 * exp( ( 0.7 - cloth ) / 0.3 ), step( 0.7, cloth ) );
}
vec3 ochaDye( vec3 c, vec2 uv ) {
  vec2 d = texture2D( dyeMap, uv ).rg;
  return mix( c, ochaCloth( dyeCol, d.g, dyeSoft ), d.r * dyeOn );
}`;
const MORE = `
uniform sampler2D dyeMap2; uniform vec3 dyeSecond, dyeShoes, dyeOn2; uniform vec2 dyeSoft2; uniform float dyeGlint;
vec3 ochaDye3( vec3 c, vec2 uv ) {
  vec2 d = texture2D( dyeMap, uv ).rg; vec3 e = texture2D( dyeMap2, uv ).rgb, glint = vec3( dyeGlint * max( min( c.g, c.b ) - 0.03, 0.0 ) );   // sequins: what shines white on them goes on shining
  c = mix( c, ochaCloth( dyeCol, d.g, dyeSoft ), d.r * dyeOn );
  c = mix( c, ochaCloth( dyeSecond, e.b, dyeSoft2.x ) + glint, e.r * dyeOn2.x );
  if ( ! gl_FrontFacing ) c = mix( c, ochaCloth( dyeSecond, d.g, dyeSoft2.x ), d.r * dyeOn2.z );
  return mix( c, ochaCloth( dyeShoes, e.b, dyeSoft2.y ), e.g * dyeOn2.y );
}`;

// Give an outfit's material a dye. Call after softLight(): the light falls on the new colour too. three: it has a second cloth and shoes to dye as well.
// Returns { set(hex or null, picture, soft), more({ second, shoes, soft, inside, glint }, picture) }.
export function dyeable(m, three = false) {
  const u = { dyeMap: { value: null }, dyeCol: { value: new T.Color() }, dyeOn: { value: 0 }, dyeSoft: { value: 1 } };
  if (three) Object.assign(u, { dyeMap2: { value: null }, dyeSecond: { value: new T.Color() }, dyeShoes: { value: new T.Color() }, dyeOn2: { value: new T.Vector3() }, dyeSoft2: { value: new T.Vector2(1, 1) }, dyeGlint: { value: 0 } });
  const before = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.customProgramCacheKey = () => key + (three ? ':dye3' : ':dye');
  m.onBeforeCompile = p => {
    before(p); Object.assign(p.uniforms, u);
    p.fragmentShader = p.fragmentShader.replace('#include <common>', '#include <common>' + FRAG + (three ? MORE : ''))
      .replace('#include <map_fragment>', `#include <map_fragment>\n  diffuseColor.rgb = ${three ? 'ochaDye3' : 'ochaDye'}( diffuseColor.rgb, vMapUv );`);
  };
  // the soft light lifts every colour a little; dyed slightly deeper, it lands on the one that was picked
  const pour = (c, hex) => { if (hex) c.value.set(hex).multiplyScalar(0.78); };
  return {
    uniforms: u,
    set(hex, tex, soft = 1) { u.dyeOn.value = hex && tex ? 1 : 0; pour(u.dyeCol, hex); if (tex) u.dyeMap.value = tex; u.dyeSoft.value = soft; },
    more({ second, shoes, soft = [1, 1], inside, glint = 0 }, tex) {
      if (!three) return; pour(u.dyeSecond, second); pour(u.dyeShoes, shoes); if (tex) u.dyeMap2.value = tex; u.dyeSoft2.value.fromArray(soft); u.dyeGlint.value = glint;
      if (second && inside) u.dyeSecond.value.multiplyScalar(1.3);      // the inside of a skirt lies in its own shade
      u.dyeOn2.value.set(second && tex && !inside ? 1 : 0, shoes && tex ? 1 : 0, second && inside && u.dyeMap.value ? 1 : 0);
    },
  };
}
