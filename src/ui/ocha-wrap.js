// A narrow short skirt that wraps her legs. Skin weights alone cannot do it: they carry the cloth where it was sewn, over legs that stand apart, and when she crosses them it hangs round her like a box.
// So after her bones have moved it, every point of the skirt is laid on her thighs, as a stretched cloth lies: between the two thighs runs one sheet (from hip to knee, from the left leg to the right), and the
// cloth stands as far from it as her own leg is round there and a few millimetres more. One leg before the other, a high knee, a wide step: it goes along, and no leg comes through.
// The mesh tells it in its tint, COLOR_0: red how much a point is laid on (none at her waist, all at the hem), green how far from the sheet, 1 = a quarter of a metre.
import * as T from '../../vendor/three/three.module.min.js';

const VERTEX = `
attribute vec4 color; uniform vec3 wrapAt[ 4 ]; uniform float wrapUnit;      // her left hip and knee, her right hip and knee, in the mesh's own numbers
vec3 wrapOnto( vec3 p ) {
  float l = 0.5, t = 0.0; vec3 a, b;
  for ( int i = 0; i < 14; i ++ ) {
    a = mix( wrapAt[ 0 ], wrapAt[ 2 ], l ); b = mix( wrapAt[ 1 ], wrapAt[ 3 ], l ) - a; t = clamp( dot( p - a, b ) / max( dot( b, b ), 1e-12 ), -0.4, 1.1 );
    a = mix( wrapAt[ 0 ], wrapAt[ 1 ], t ); b = mix( wrapAt[ 2 ], wrapAt[ 3 ], t ) - a; l = clamp( dot( p - a, b ) / max( dot( b, b ), 1e-12 ), 0.0, 1.0 );
  }
  return a + b * l;
}`;

/* o: the outfit's skinned mesh; r: the outfit, standing as it was sewn; wrap: { left: [hip, knee], right: [hip, knee] } in metres; bone(name) finds a bone. Call after softLight() and roundArms(). Returns tick(). */
export function wrapped(o, r, { left, right }, bone) {
  r.updateMatrixWorld(true); const m = o.material, at = [], V = T.Vector3, inv = new T.Matrix4(), four = Array.from({ length: 4 }, () => new V());
  for (const [b, pts] of [[bone('LeftUpLeg'), left], [bone('RightUpLeg'), right]]) { const to = b.matrixWorld.clone().invert().multiply(r.matrixWorld); for (const p of pts) at.push([b, new V(...p).applyMatrix4(to)]); }
  const u = { wrapAt: { value: four }, wrapUnit: { value: 0.25 / o.scale.x } }, before = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.vertexColors = false;      // the tint is a measure, not a colour
  m.customProgramCacheKey = () => key + ':wrap';
  m.onBeforeCompile = p => {
    before(p); Object.assign(p.uniforms, u);
    p.vertexShader = p.vertexShader.replace('#include <common>', '#include <common>' + VERTEX).replace('#include <skinning_vertex>', `#include <skinning_vertex>
  if ( color.r > 0.002 ) { vec3 wrapC = wrapOnto( transformed ), wrapD = normalize( transformed - wrapC + normalize( objectNormal ) * wrapUnit * 0.12 ); transformed = mix( transformed, wrapC + wrapD * color.g * wrapUnit, color.r ); }`);
  };
  return () => { inv.copy(o.matrixWorld).invert(); at.forEach(([b, p], i) => four[i].copy(p).applyMatrix4(b.matrixWorld).applyMatrix4(inv)); };
}
