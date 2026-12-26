// Skirts, open coats and scarves, moving by themselves. An outfit is one closed skin that follows her bones; where it hangs free it has small
// bones of its own (laid by cloth.mjs, outside this repository), in strands from the waist or the neck down. Each joint wants to be where the
// cloth would be if it only followed her, legs and all, comes along a little late, swings past and settles: the way of her hair (ocha-hair.js).
// Following her legs first is what keeps her thighs inside the skirt; the swing comes on top. An outfit without `cloth` in the sheet stays as it was.
import * as T from '../../vendor/three/three.module.min.js';
import { hairBody, liveHair } from './ocha-hair.js';

const V = T.Vector3, bare = o => o.name.replace(/^mixamorig:?/, '');
// how each kind of cloth moves; numbers as in ocha-hair.js. light: how much of the wind it takes
const FEEL = {
  ring: { pull: [0.14, 0.03], air: 0.05, along: 0.03, reach: [0.03, 0.13], hang: [0, 0], link: 0.25, thick: 0.012, light: 0.6 },
  strip: { pull: [0.12, 0.02], air: 0.05, along: 0.03, reach: [0.02, 0.11], hang: [0.2, 0.6], link: 0.1, thick: 0.012, light: 0.8 },
};

/* r: the outfit's scene, standing as it was sewn, cloth: its pieces from the sheet [{ root, kind, locks, feel }], figure: what she stands in.
   -> { step(dt, wind), settle(wind), reset(), off() } */
export function liveCloth(r, cloth, figure) {
  const hers = {}, at = n => new V().setFromMatrixPosition(hers[n].matrixWorld); r.updateMatrixWorld(true); r.traverse(o => { if (o.isBone) hers[bare(o)] = o; });
  const body = hairBody(r); if (!body) return null;
  // her legs, too: her hair never comes near them. A little wider than her boots (8 cm at the calf): the cloth between two strands lies closer in than the strands
  const add = (n, a, b, rad) => { const inv = hers[n].matrixWorld.clone().invert(); body.round.push({ bone: hers[n], line: new T.Line3(a, b), a: a.clone().applyMatrix4(inv), b: b.clone().applyMatrix4(inv), r: rad, firm: 0.999 }); };
  for (const s of ['Left', 'Right']) { const knee = at(s + 'Leg'); add(s + 'UpLeg', at(s + 'UpLeg'), knee, 0.1); add(s + 'Leg', knee, knee.clone().lerp(at(s + 'Foot'), 0.6), 0.11); }
  const pieces = cloth.map(c => { let o = null; r.traverse(x => { if (x.name === c.root) o = x; }); if (!o) throw new Error('cloth ' + c.root); const l = liveHair(o, { name: 'cloth_', chest: [-9, -10], ...FEEL[c.kind], ...c.feel, locks: c.locks }, figure, hers); l.wear(body); return l; });
  const all = f => (...a) => { for (const p of pieces) p[f](...a); };
  return { step: all('step'), settle: all('settle'), reset: all('reset'), off: () => Math.max(...pieces.map(p => p.off())) };
}
