// The animals of the jog: flat pictures, a few to a round of steps (assets/walk/, made by tools/jog/walk.cjs). One drawImage each, nothing else.
//   draw(cx, kind, x, groundY, pxPerMetre, seconds, { move, view, flip, speed }): its feet stand on groundY, x is its middle; it looks right.
//   move: walk, stand (dogs), sit and happy (the ginger cat), fly (the pigeon); view: front (large, close to us) or path (small, across the river path)
import { SHEETS } from './critter-sheets.js';

export const EVERYDAY = ['corgi', 'spaniel', 'cat', 'ginger', 'pigeon', 'husky'], KINDS = Object.keys(SHEETS);
const SLOW = { sit: 1, happy: 1 }, got = {}, asked = {}, dark = {};
export const has = kind => !!got[kind];
export const size = kind => { const s = SHEETS[kind]; return s ? { w: s.long, h: s.tall } : null; };   // metres
export const can = (kind, move, view = 'front') => !!SHEETS[kind]?.[view]?.[move];
export function load(kind) {
  if (!SHEETS[kind]) return Promise.resolve(false);
  return asked[kind] ||= fetch(new URL(`../../assets/walk/${kind}.webp`, import.meta.url)).then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); }).then(open).then(b => { if (!asked[kind]) { b.close?.(); return false; } got[kind] = b; return true; }).catch(() => { delete asked[kind]; return false; });
}
const open = blob => globalThis.createImageBitmap ? createImageBitmap(blob) : new Promise((ok, no) => { const i = new Image(); i.onload = () => { URL.revokeObjectURL(i.src); ok(i); }; i.onerror = no; i.src = URL.createObjectURL(blob); });
// Their shadows are kept on canvases: after a loss (ui/wake.js) they are cut out again.
export function forgetShades() { for (const k of Object.keys(dark)) delete dark[k]; }
// Give the memory back: all of them, or all but these
export function forget(keep = []) { for (const k of Object.keys(asked)) if (!keep.includes(k)) { got[k]?.close?.(); delete got[k]; delete asked[k]; delete dark[k]; } }

const sheet = (kind, o) => { const s = SHEETS[kind], v = s && (s[o.view] || s.front); return v && (v[o.move] || v.walk || v.sit); };
const beat = (kind, r, t, o) => { const k = o.speed && SHEETS[kind].v && r === sheet(kind, { ...o, move: 'walk' }) ? Math.max(.55, Math.min(1.5, o.speed / SHEETS[kind].v)) : 1, f = t * k / r[8] * r[4]; return ((f % r[4]) + r[4]) % r[4]; };
const none = {};
export function draw(cx, kind, x, y, ppm, t, o = none) {
  const im = got[kind], r = im && sheet(kind, o); if (!r) return false;
  const f = beat(kind, r, t, o), i = Math.floor(f), k = ppm / r[7], w = r[2] * k, h = r[3] * k;
  if (o.flip) { cx.save(); cx.translate(x, 0); cx.scale(-1, 1); cx.translate(-x, 0); }
  cx.drawImage(im, r[0] + i * r[2], r[1], r[2], r[3], x - r[5] * k, y - r[6] * k, w, h);
  if (SLOW[o.move]) { const a = cx.globalAlpha; cx.globalAlpha = a * (f - i); cx.drawImage(im, r[0] + (i + 1) % r[4] * r[2], r[1], r[2], r[3], x - r[5] * k, y - r[6] * k, w, h); cx.globalAlpha = a; }   // slow moves melt from one picture into the next
  if (o.flip) cx.restore(); return true;
}
// Its shadow, laid flat to the left whichever way it goes. A quarter-size violet cut-out of the whole sheet, made at the first call.
export function shade(cx, kind, x, y, ppm, t, o = none) {
  const im = got[kind], r = im && sheet(kind, o); if (!r) return false; const Q = 4;
  const d = dark[kind] ||= (() => { const c = document.createElement('canvas'); c.width = Math.ceil(im.width / Q); c.height = Math.ceil(im.height / Q); const g = c.getContext('2d'); g.drawImage(im, 0, 0, c.width, c.height); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#5A4478'; g.fillRect(0, 0, c.width, c.height); return c; })();
  const i = Math.floor(beat(kind, r, t, o)), k = ppm / r[7], m = .5; cx.save(); cx.translate(x, y); cx.transform(1, 0, .95, .30, 0, 0); if (o.flip) cx.scale(-1, 1); cx.globalAlpha *= .30;   // leaning left, a third as tall
  cx.drawImage(d, (r[0] + i * r[2] + m) / Q, (r[1] + m) / Q, (r[2] - 2 * m) / Q, (r[3] - 2 * m) / Q, -r[5] * k, -r[6] * k, r[2] * k, r[3] * k); cx.restore(); return true;
}
