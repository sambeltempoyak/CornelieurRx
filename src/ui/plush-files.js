// The files of the soft toys and how much of the seat a page shows. No three.js here, so a page may fetch ahead without starting anything.
import { PLUSH } from '../content/plushies.js';
const file = (id, end) => new URL(`../../assets/plush/body/${PLUSH[id].art}.${end}`, import.meta.url).href;
const got = new Map();
const pic = async r => { const b = await r.blob(); if (globalThis.createImageBitmap) try { return await createImageBitmap(b); } catch (e) { /* the old way, then */ } const i = new Image(), u = URL.createObjectURL(b); i.src = u; await i.decode(); URL.revokeObjectURL(u); return i; };
const ok = r => { if (!r.ok) throw new Error(`${r.status} ${r.url}`); return r; };
// one toy's body and its cloth, unpacked: [buffer, picture]
export function toyFiles(id) {
  if (!got.has(id)) { const p = Promise.all([fetch(file(id, 'bin')).then(ok).then(r => r.arrayBuffer()), fetch(file(id, 'webp')).then(ok).then(pic)]); p.catch(() => got.delete(id)); got.set(id, p); }
  return got.get(id);
}
export function forgetToys() { got.clear(); }

export const FOOT = .62;   // the seat's height in the picture, in units (a toy is about 1.3 units tall)
const wide = n => [2.1, 2.1, 2.3, 2.5, 2.65, 2.75][n] ?? Math.min(3.05, 2.75 + (n - 5) * .045), tall = n => Math.min(4.9, 2.6 + n * .22);   // a few sit close to us, twelve have room
// pixels for one unit, on a page of W x H with n toys
export const unitFor = (W, H, n) => Math.min(W / wide(n), H / tall(n));
