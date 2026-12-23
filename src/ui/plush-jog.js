// What the jog needs of the soft toys: the toy itself, sitting on the paving, in the form ui/jog-fore.js draws its animals in;
// the live animals of the toys she owns, one small file each; and a picture for the card (tools/plush/pictures.html makes them).
import { sewn } from './plush-made.js';
const TALL = .74;   // metres: a big toy, so it is seen in passing
export const plushPic = id => new URL(`../../assets/plush/${id}.webp`, import.meta.url).href;
export async function toyForJog(id) {
  const s = await sewn(id), n = s.n, P = new Int16Array(n * 3); let top = 0; for (let i = 0; i < n; i++) { const y = (s.position[i * 3 + 1] + s.foot) * TALL; top = Math.max(top, y); P[i * 3] = Math.round(s.position[i * 3] * TALL * 20000); P[i * 3 + 1] = Math.round(y * 20000); P[i * 3 + 2] = Math.round(s.position[i * 3 + 2] * TALL * 20000); }
  return { n, position: P, nn: s.normal, col: s.col, bi: new Uint8Array(n * 2), bw: new Uint8Array(n).fill(255), fur: s.fur.map(f => (f < 0 ? -1 : Math.min(127, Math.round(f * TALL)))), index: s.index, height: top + .02 };
}
const files = {}, HERE = new Set(['husky', 'corgi', 'cat']);   // these are in the file everybody has
export const friendFile = kind => HERE.has(kind) ? Promise.resolve(null) : files[kind] ||= fetch(new URL(`../../assets/jog/${kind}.bin`, import.meta.url)).then(r => { if (!r.ok) throw new Error(kind); return r.arrayBuffer(); }).catch(() => { delete files[kind]; return null; });
