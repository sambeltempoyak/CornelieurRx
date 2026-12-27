// The animals of the jog's promenade, sculpted in code: node tools/jog/pets.mjs writes tools/jog/shapes/, and tools/jog/walk.html
// photographs them walking, for assets/walk/. The game itself only has the pictures.
// Each one is a list of round limbs (a thick line from one point to another, each end with its own radius) melted into one body.
// Every limb belongs to a bone, so the skin knows what to follow. The surface is then cut out of a fine grid (surface nets).
// Metres; the animal faces +x, up is +y, its right side is +z. ui/jog-fore.js reads the file and moves the bones.
import { writeFileSync } from 'node:fs';

const add = (a, b) => a.map((v, i) => v + b[i]), sub = (a, b) => a.map((v, i) => v - b[i]), mul = (a, k) => a.map(v => v * k), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), blend = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
const cone = (p, l) => { const pa = sub(p, l.a), ba = sub(l.b, l.a), h = clamp(dot(pa, ba) / (dot(ba, ba) || 1)), q = sub(pa, mul(ba, h)); q[2] /= l.flat || 1; return (Math.hypot(...q) - mix(l.ra, l.rb, h)) * Math.min(1, l.flat || 1); };

/* ---------- the bodies ---------- */
// bones, in this order: 0 hips 1 chest 2 neck 3 head 4 5 6 tail 7 8 ears, then upper, lower, paw for each leg: near front, far front, near back, far back
const PARENT = [-1, 0, 1, 2, 0, 4, 5, 3, 3, 1, 9, 10, 1, 12, 13, 0, 15, 16, 0, 18, 19];
function walker(o) {
  const { leg, len, r, chest = r * 1.18, waist = r * .86, neck, head, hr, muz, mr, ear, tail, paw, lr, furl, cell } = o;
  const top = leg + r, L = [], J = [];
  const hip = [-len / 2, top, 0], che = [len / 2, top + (o.slope || 0), 0], nk = add(che, [r * .35, r * .55, 0]), hd = add(nk, [neck[0], neck[1], 0]);
  J[0] = hip; J[1] = [len * .12, top, 0]; J[2] = nk; J[3] = hd;
  const P = (bone, a, b, ra, rb, x = {}) => L.push({ bone, a, b, ra, rb, ...x });
  P(0, add(hip, [.0, 0, 0]), [0, top - r * .02, 0], r * .98, waist, { k: .05 });
  P(1, [0, top - r * .02, 0], che, waist, chest, { k: .05 });
  P(1, add(che, [0, -r * .3, 0]), add(che, [r * .42, -r * .1, 0]), chest * .85, chest * .66, { k: .05 });                       // the breast
  P(2, add(nk, [-r * .3, -r * .35, 0]), add(hd, [-hr * .35, -hr * .3, 0]), o.nr[0], o.nr[1], { k: .05 });
  P(3, add(hd, [-hr * .15, 0, 0]), add(hd, [hr * .35, -hr * .05, 0]), hr, hr * .86, { k: .03 });
  P(3, add(hd, [hr * .6, -hr * .32, 0]), add(hd, [hr * .6 + muz, -hr * .42, 0]), mr * 1.12, mr * .8, { k: .022 });                                        // the muzzle
  P(3, add(hd, [hr * .5, -hr * .62, 0]), add(hd, [hr * .5 + muz * .86, -hr * .72, 0]), mr * .7, mr * .5, { k: .014 });                                     // the jaw
  for (const s of [1, -1]) {
    const e = add(hd, [ear.x * hr, ear.y * hr, s * ear.z * hr]); J[s > 0 ? 7 : 8] = e;
    if (ear.flop) { const m = add(e, [-.006, -ear.l * .5, s * ear.l * .22]); P(s > 0 ? 7 : 8, e, m, ear.r * .8, ear.r, { k: .012, flat: .62 }); P(s > 0 ? 7 : 8, m, add(e, [.004, -ear.l, s * ear.l * .2]), ear.r, ear.r * .85, { k: .012, flat: .62 }); }
    else P(s > 0 ? 7 : 8, e, add(e, [-ear.l * .12, ear.l, s * ear.l * .22]), ear.r, ear.tip || .004, { k: .01, flat: .62 });
    if (o.cheek) P(3, add(hd, [hr * .1, -hr * .42, s * hr * .42]), add(hd, [hr * .4, -hr * .45, s * hr * .3]), hr * o.cheek, hr * o.cheek * .8, { k: .03 });
  }
  J[4] = add(hip, [-r * .7, r * .5, 0]); let at = J[4];
  tail.forEach((t, i) => { const b = add(at, t.v); if (i < 3) J[4 + i] = at; P(Math.min(6, 4 + i), at, b, t.r, tail[i + 1] ? tail[i + 1].r : t.e, { k: .02 }); at = b; });
  for (const [i, front, s] of [[0, 1, 1], [1, 1, -1], [2, 0, 1], [3, 0, -1]]) {
    const b = 9 + i * 3, z = s * r * .56, T = front ? [len / 2 + r * .1, top - r * .2, z] : [-len / 2 - r * .1, top - r * .05, z];
    const K = front ? [T[0] - leg * .05, leg * .56, z] : [T[0] + leg * .1, leg * .62, z], W = front ? [T[0] - leg * .02, leg * .16, z] : [T[0] - leg * .22, leg * .26, z], F = front ? [W[0] + .008, paw * .7, z] : [T[0] - leg * .16, paw * .7, z];
    J[b] = T; J[b + 1] = K; J[b + 2] = W;
    P(b, T, K, front ? lr * 1.75 : lr * 2.35, front ? lr * 1.15 : lr * 1.45, { k: .035 }); P(b + 1, K, W, front ? lr * 1.12 : lr * 1.2, lr * .86, { k: .014 }); P(b + 2, W, F, lr * .84, lr * .84, { k: .01 }); P(b + 2, F, add(F, [paw * 1.15, -paw * .06, 0]), paw * .86, paw * .74, { k: .012 });
  }
  if (o.more) o.more(P, { hd, nk, che, hip, hr, top, r, len, leg }, J);
  const eyes = [1, -1].map(s => ({ at: add(hd, [hr * o.eye[0], hr * o.eye[1], s * hr * o.eye[2]]), r: o.eyeR, col: o.eyeCol, pupil: o.pupil })), nose = { at: add(hd, [hr * .6 + muz + mr * .72, -hr * .32, 0]), r: mr * .42, col: o.nose };
  return { name: o.name, L, J, parent: PARENT, eyes, nose, cell, paint: o.paint, hd, hr, top, r, len, leg, fur: o.fur, furl };
}
// A cat that sits: a pear with a head, front legs together, tail round to the side
function sitter(o) {
  const L = [], P = (bone, a, b, ra, rb, x = {}) => L.push({ bone, a, b, ra, rb, ...x }), hd = [.075, .315, 0], hr = .05, J = [[-.04, .08, 0], [.0, .17, 0], [.045, .25, 0], hd, [-.115, .035, 0], [-.15, .03, .07], [-.11, .03, .14], [.06, .35, .03], [.06, .35, -.03]];
  P(0, [-.055, .085, 0], [-.01, .15, 0], .085, .072, { k: .04 }); P(1, [-.01, .15, 0], [.035, .23, 0], .07, .05, { k: .04 }); P(2, [.03, .22, 0], [.06, .285, 0], .046, .04, { k: .03 });
  P(3, add(hd, [-.006, 0, 0]), add(hd, [.012, 0, 0]), hr, hr * .92, { k: .02 }); P(3, add(hd, [.036, -.014, 0]), add(hd, [.05, -.017, 0]), .021, .018, { k: .012 });
  for (const s of [1, -1]) {
    P(3, add(hd, [.016, -.018, s * .02]), add(hd, [.03, -.018, s * .016]), .025, .02, { k: .015 }); P(s > 0 ? 7 : 8, add(hd, [-.004, .036, s * .029]), add(hd, [-.006, .082, s * .041]), .021, .003, { k: .008, flat: .6 });
    P(1, [.05, .17, s * .03], [.075, .03, s * .028], .032, .017, { k: .02 }); P(0, [.075, .016, s * .028], [.097, .014, s * .029], .017, .015, { k: .01 });
    P(0, [-.045, .07, s * .055], [.03, .05, s * .065], .058, .036, { k: .025 }); P(0, [.02, .016, s * .068], [.062, .014, s * .068], .018, .016, { k: .012 });
  }
  const t = [[-.115, .035, 0], [-.155, .028, .07], [-.115, .026, .145], [-.03, .024, .165], [.04, .022, .15]]; for (let i = 0; i < 4; i++) P(4 + Math.min(2, i), t[i], t[i + 1], .021 - i * .001, .02 - i * .001, { k: .015 });
  return { name: o.name, L, J, parent: [-1, 0, 1, 2, 0, 4, 5, 3, 3], eyes: [1, -1].map(s => ({ at: add(hd, [.041, .009, s * .021]), r: .0098, col: '#C9B24A', pupil: .5 })), nose: { at: add(hd, [.068, -.009, 0]), r: .0055, col: '#D98A86' }, cell: .0112, paint: o.paint, hd, hr, top: .2, r: .07, len: .2, leg: .1, fur: () => .011 };
}

// A bird: an egg on two legs. Bones 7 and 8 are its wings, 9 to 14 its legs.
function bird(o) {
  const L = [], P = (bone, a, b, ra, rb, x = {}) => L.push({ bone, a, b, ra, rb, ...x }), { leg, r, hr } = o, top = leg + r, body = [0, top, 0], hd = add(body, [o.neck[0], o.neck[1], 0]), J = [body, [r * .3, top + r * .2, 0], [r * .55, top + r * .55, 0], hd, [-r * 1.1, top - r * .1, 0], [-r * 1.5, top - r * .2, 0], [-r * 1.9, top - r * .3, 0]];
  P(0, [-r * .75, top - r * .12, 0], [r * .15, top, 0], r * .74, r, { k: .05 }); P(1, [r * .15, top, 0], [r * .5, top + r * .35, 0], r * .96, r * .7, { k: .05 }); const mid = add(J[2], [o.neck[0] * .12 + (o.bend || 0), (o.neck[1] - r * .55) * .5, 0]); P(2, J[2], mid, r * .6, o.nr, { k: .05 }); P(2, mid, add(hd, [-hr * .2, -hr * .1, 0]), o.nr, o.nr * .95, { k: .04 }); P(3, hd, add(hd, [hr * .3, -hr * .04, 0]), hr, hr * .86, { k: .03 });
  for (const [a, b, ra, rb, f] of o.bill) P(3, add(hd, [a[0], a[1], 0]), add(hd, [b[0], b[1], 0]), ra, rb, { k: .008, flat: f || 1, horn: 1 });
  P(4, J[4], J[5], r * .5, r * .42, { k: .04, flat: 1.3 }); P(5, J[5], add(J[6], [-r * o.tail, -r * .1, 0]), r * .4, r * .24, { k: .03, flat: 1.4 });
  for (const s of [1, -1]) { const w = s > 0 ? 7 : 8, b = s > 0 ? 9 : 12, z = s * r * .42; J[w] = [r * .4, top + r * .35, s * r * .72]; if (o.spread) for (let k = 0; k < 1.3; k += .22) P(w, add(J[w], [-r * k * .9, -r * k * .12, 0]), [r * (.1 - k * 1.05), top + r * .5, s * r * (2.7 - k * k * .75)], r * .24, r * .17, { k: .05 }); else { P(w, J[w], [-r * .9, top - r * .1, s * r * .86], r * .42, r * .3, { k: .02, flat: .55 }); P(w, [-r * .9, top - r * .1, s * r * .86], [-r * 1.7, top - r * .25, s * r * .5], r * .3, r * .1, { k: .02, flat: .55 }); } J[b] = [0, top - r * .5, z]; J[b + 1] = [-r * .06, leg * .62, z]; J[b + 2] = [0, .02, z]; P(b, J[b], J[b + 1], o.lr * 2.1, o.lr * 1.2, { k: .02 }); P(b + 1, J[b + 1], J[b + 2], o.lr, o.lr * .9, { k: .006, horn: 1 }); for (const a of [-.5, 0, .5]) P(b + 2, [0, .013, z], [Math.cos(a) * o.foot, .011, z + Math.sin(a) * o.foot], .0125, .0105, { k: o.web ? .03 : .008, horn: 1 }); }
  if (o.more) o.more(P, { hd, hr, top, r });
  return { name: o.name, L, J, parent: [-1, 0, 1, 2, 0, 4, 5, 1, 1, 0, 9, 10, 0, 12, 13], eyes: [1, -1].map(s => ({ at: add(hd, [hr * .62, hr * .2, s * hr * .66]), r: o.eyeR, col: o.eyeCol, pupil: .7 })), nose: { at: add(hd, [hr * .9, hr * .3, 0]), r: .001, col: '#333' }, cell: o.cell, paint: o.paint, hd, hr, top, r, len: r * 2, leg, fur: o.fur, horn: o.horn };
}

// An owl stands upright: an egg on end, a flat round head without a neck. The same bones as a bird.
function owl(o) {
  const L = [], P = (bone, a, b, ra, rb, x = {}) => L.push({ bone, a, b, ra, rb, ...x }), hd = [.018, .3, 0], hr = .08, J = [[-.012, .13, 0], [0, .19, 0], [.006, .235, 0], hd, [-.055, .1, 0], [-.08, .07, 0], [-.1, .045, 0]];
  P(0, [-.02, .125, 0], [-.006, .175, 0], .076, .082, { k: .04 }); P(1, [-.006, .175, 0], [.006, .23, 0], .082, .07, { k: .04 }); P(2, [.004, .225, 0], [.012, .27, 0], .068, .068, { k: .04 });
  for (const s of [1, -1]) P(3, add(hd, [-.006, 0, s * .012]), add(hd, [.012, -.004, s * .016]), hr * .86, hr * .8, { k: .02 }); P(3, add(hd, [.074, -.012, 0]), add(hd, [.09, -.04, 0]), .0135, .005, { k: .004, horn: 1 });
  P(4, J[4], J[5], .034, .028, { k: .02, flat: 1.2 }); P(5, J[5], J[6], .026, .02, { k: .02, flat: 1.4 }); P(6, J[6], [-.112, .03, 0], .02, .014, { k: .02, flat: 1.5 });
  for (const s of [1, -1]) { const w = s > 0 ? 7 : 8, b = s > 0 ? 9 : 12, z = s * .034; J[w] = [.004, .235, s * .062]; P(w, J[w], [-.045, .13, s * .072], .034, .034, { k: .012, flat: .6 }); P(w, [-.045, .13, s * .072], [-.092, .062, s * .04], .03, .012, { k: .012, flat: .6 });
    J[b] = [.006, .1, z]; J[b + 1] = [.004, .055, z]; J[b + 2] = [.006, .018, z]; P(b, J[b], J[b + 1], .036, .026, { k: .02 }); P(b + 1, J[b + 1], J[b + 2], .022, .018, { k: .01 }); for (const a of [-.45, .05, .55]) P(b + 2, [.008, .013, z], [.008 + Math.cos(a) * .038, .011, z + Math.sin(a) * .034], .0115, .0095, { k: .003, horn: 1 }); }
  return { name: o.name, L, J, parent: [-1, 0, 1, 2, 0, 4, 5, 1, 1, 0, 9, 10, 0, 12, 13], eyes: [1, -1].map(s => ({ at: add(hd, [.06, .008, s * .036]), r: .019, col: '#F6CB3C', pupil: .55 })), nose: { at: add(hd, [.07, .0, 0]), r: .001, col: '#333' }, cell: .0125, paint: o.paint, hd, hr, top: .19, r: .08, len: .16, leg: .06, fur: b => (b === 3 ? .009 : b > 8 ? .007 : .013), horn: '#E9AE46' };
}

/* ---------- the coats: position, what it stands for, and the head's own place give a colour ---------- */
const nz = p => { const s = Math.sin(p[0] * 61 + p[1] * 33) + Math.sin(p[1] * 71 - p[2] * 47) + Math.sin(p[2] * 83 + p[0] * 29); return s / 3; };
const W = hex('#FBF7F1'), PINK = hex('#E9B7A8');
const inEar = (m, p, bone, n) => (bone === 7 || bone === 8) && n[0] > .45;
const COATS = {
  // Viola: white, a copper saddle from behind the shoulder to the hip, copper ears, a white plume
  husky: (p, bone, n, m) => { const h = sub(p, m.hd), C = blend(hex('#B87650'), hex('#955735'), .4 + .5 * nz(p)); let c = blend(W, hex('#EFE6DF'), .3 + .3 * nz(p)); if (bone < 2) c = blend(c, C, smooth(m.top - m.r * .5, m.top - m.r * .05, p[1] + nz(p) * .03) * smooth(m.len * .4, m.len * .22, p[0] + nz(p) * .02)); if (bone === 15 || bone === 18) c = blend(c, C, smooth(m.leg * .82, m.leg * 1.02, p[1] + nz(p) * .02) * .95);
    if (bone === 3) c = blend(c, hex('#E8C6A4'), .75 * smooth(m.hr * .45, m.hr * .8, h[1] + nz(p) * .006) * smooth(m.hr * .9, m.hr * .4, h[0])); if (bone > 6 && bone < 9) c = hex('#C68F69'); if (inEar(m, p, bone, n)) c = blend(c, PINK, .7); return c; },
  corgi: (p, bone, n, m) => { const h = sub(p, m.hd), T = hex('#D98B4A'); let w = Math.max(smooth(m.leg * .9 + .035, m.leg * .9, p[1]), smooth(m.len / 2 + .015, m.len / 2 + .06, p[0]) * (bone === 3 || bone > 6 ? 0 : 1) * smooth(m.top + m.r * 1.15, m.top + m.r * .6, p[1]), bone === 2 ? smooth(-.005, .02, p[0] - m.len / 2 - .05) : 0);
    if (bone === 3) w = Math.max(smooth(m.hr * .62, m.hr * .85, h[0]) * .98, smooth(m.hr * .24, m.hr * .1, Math.abs(h[2])) * smooth(0, .02, h[0]), smooth(-m.hr * .45, -m.hr * .7, h[1])); let c = blend(blend(T, hex('#B96C34'), .4 + .4 * nz(p)), W, clamp(w)); if (inEar(m, p, bone, n)) c = blend(c, PINK, .6); return c; },
  spaniel: (p, bone, n, m) => { const T = hex('#A8562E'), D = hex('#8A4122'); let c = blend(T, D, .5 + .5 * nz(p)); const h = sub(p, m.hd); if (bone > 6 && bone < 9) c = blend(D, hex('#6F3219'), .4); if (bone < 3 && p[1] < m.top - m.r * .55) c = blend(c, hex('#D79A66'), .6); if (bone === 3 && h[0] > m.hr * .8) c = blend(c, hex('#C98652'), .6); return c; },
  ginger: (p, bone, n, m) => { const A = hex('#E8A15C'), B = hex('#C4732F'), h = sub(p, m.hd); const s = Math.sin((p[0] * 1.0 + Math.abs(p[2]) * .6 + (bone === 3 ? 0 : p[1] * .25)) * 210 + nz(p) * 1.6); let c = blend(A, B, smooth(.1, .75, s) * (p[1] > m.top - .02 || bone > 3 ? .85 : .5)); if (bone === 3 && (h[0] > .032 || h[1] < -.03)) c = blend(c, W, .85); if (bone > 8 && p[1] < .05) c = W; if (bone < 3 && p[0] > .05 && p[1] > m.top - .12 && n[0] > .4) c = blend(c, W, .8); if (inEar(m, p, bone, n)) c = blend(c, PINK, .7); return c; },
  tuxedo: (p, bone, n, m) => { const K = hex('#4A4450'), h = sub(p, m.hd); let c = blend(K, hex('#5E5664'), .5 + .5 * nz(p)); if (bone === 3 && h[0] > .03 && h[1] < .0) c = W; if (bone > 8 && p[1] < .055) c = W; if (bone < 3 && n[0] > .35 && p[0] > .04) c = W; if (inEar(m, p, bone, n)) c = blend(c, PINK, .5); return c; },
  // the friends
  tabby: (p, bone, n, m) => { const A = hex('#A8927C'), B = hex('#5F4E44'), h = sub(p, m.hd); const s = Math.sin((p[0] + Math.abs(p[2]) * .6 + (bone === 3 ? 0 : p[1] * .25)) * 170 + nz(p) * 1.6); let c = blend(A, B, smooth(.0, .6, s) * .9); if (bone === 3 && h[0] > .026 && (h[1] < .012 || Math.abs(h[2]) < .008)) c = W; if (bone > 8 && p[1] < .075) c = W; if (bone < 3 && n[0] > .3 && p[0] > .04) c = W; if (inEar(m, p, bone, n)) c = blend(c, PINK, .7); return c; },
  fox: (p, bone, n, m) => { const A = hex('#DB7436'), K = hex('#42302F'), h = sub(p, m.hd); let c = blend(A, hex('#C25F28'), .4 + .4 * nz(p)); if (bone === 3 && (h[1] < -m.hr * .3 - Math.max(0, h[0] - m.hr) * .15 || (Math.abs(h[2]) > m.hr * .5 && h[1] < m.hr * .05))) c = W; if ((bone === 1 || bone === 2) && n[0] > .25 && p[0] > m.len * .4) c = W; if (bone < 2 && n[1] < -.7) c = blend(c, W, .8); if (bone > 8) c = blend(c, K, smooth(m.leg * .72, m.leg * .5, p[1])); if (bone === 6) c = blend(c, W, smooth(-m.len / 2 - .33, -m.len / 2 - .38, p[0])); if (bone > 6 && bone < 9) c = blend(c, K, .8); return c; },
  // Hamish: long red hair, a pale nose, dark feet
  highland: (p, bone, n, m) => { const h = sub(p, m.hd); let c = blend(hex('#C56A30'), hex('#8E431C'), clamp(.35 + .75 * nz(p) + .35 * smooth(m.top, m.top - m.r * 1.2, p[1]))); if (bone === 3) c = blend(c, hex('#EDBBA4'), smooth(m.hr * 1.5, m.hr * 1.85, h[0])); if (bone > 6 && bone < 9) c = blend(c, hex('#DB8A47'), .6); if (bone > 8) { c = blend(c, hex('#7A3A1C'), smooth(m.leg * .5, m.leg * .15, p[1]) * .6); if (p[1] < .055) c = hex('#4A342E'); } if (bone === 6) c = blend(c, hex('#DB8A47'), .6); return c; },
  // Togo: dark brown, cream below, a black brow, his harness
  sled: (p, bone, n, m) => { const h = sub(p, m.hd), C = hex('#EADBC4'), K = hex('#3A2E2F'), B = hex('#3B77B0'); let c = blend(hex('#6A5248'), hex('#4C3A34'), .4 + .6 * nz(p)); if (bone < 3 && (p[1] < m.top - m.r * .5 + nz(p) * .01 || (n[0] > .45 && p[0] > m.len * .4 && p[1] < m.top + m.r * .9))) c = C; if (bone > 8) c = blend(c, C, smooth(m.leg * .86, m.leg * .7, p[1] + nz(p) * .01));
    if (bone === 3) { c = K; if (h[1] < m.hr * .12 - Math.max(0, .3 - Math.abs(h[2]) / m.hr) * .5 * m.hr || h[0] > m.hr * .98) c = C; else if (Math.abs(h[2]) > m.hr * .42) c = hex('#6A5248'); } if (bone > 6 && bone < 9) c = K; if (bone === 6) c = blend(c, hex('#A79D99'), .8);
    if (bone < 2 && (Math.abs(p[0] - m.len * .2) < .02 || (n[1] > .86 && Math.abs(p[2]) < .02 && p[0] < m.len * .3 && p[0] > -m.len * .5))) c = B; if ((bone === 2 || bone === 1) && Math.abs((p[0] - m.len * .5) * .7 + (p[1] - m.top - m.r * .35)) < .019) c = B; if (inEar(m, p, bone, n)) c = blend(c, PINK, .6); return c; },
  // Athena: brown with white drops, pale rings round her eyes, a streaked breast
  owl: (p, bone, n, m) => { const h = sub(p, m.hd), A = blend(hex('#8C694D'), hex('#6E503B'), .4 + .5 * nz(p)), D = hex('#E9D8BE'), u = Math.atan2(p[2], p[0] + .02) * 6.5, v = p[1] * 62; let c = Math.sin(u) * Math.sin(v) > .62 ? W : A;
    if (bone < 3 && n[0] > .3) c = Math.sin(p[2] * 230 + Math.floor(v / 3.14) * 3.14) > .55 && Math.sin(v) > -.2 ? A : W; if (bone > 8) c = blend(W, D, .4); if (bone > 3 && bone < 7) c = Math.sin(p[0] * 190) > .5 ? W : A;
    if (bone === 3 && h[0] > .025) { const e = Math.hypot(h[1] - .006, Math.abs(h[2]) - .036); if (e < .034 || (Math.abs(h[2]) < .02 && h[1] < 0)) c = D; if (Math.abs(h[1] - .036 - Math.abs(h[2]) * .35) < .011) c = W; } return c; },
  // Wallace: white, a black mask to the bill
  swan: (p, bone, n, m) => { const h = sub(p, m.hd); let c = blend(W, hex('#E6DCE4'), .25 + .35 * nz(p) + (bone > 6 && bone < 9 ? .2 : 0)); if (bone === 3 && h[0] > m.hr * .55 && h[1] < m.hr * .35 && h[1] > -m.hr * .35) c = hex('#352D35'); return c; },
  // Winter: brown wool, a darker face and feet
  llama: (p, bone, n, m) => { const h = sub(p, m.hd); let c = blend(hex('#A06A48'), hex('#7A4C35'), clamp(.4 + .6 * nz(p))); if (bone < 2) c = blend(c, hex('#C79A74'), .6 * smooth(m.top - m.r * .35, m.top - m.r * .95, p[1])); if (bone === 3) { c = blend(c, hex('#6A4433'), .45 * smooth(m.hr * .1, m.hr * .7, h[0])); c = blend(c, hex('#C79A74'), smooth(m.hr * 1.2, m.hr * 1.6, h[0])); } if (bone > 6 && bone < 9) c = hex('#6A4433'); if (bone > 8) { c = blend(c, hex('#6A4433'), smooth(m.leg * .75, m.leg * .45, p[1]) * .8); if (p[1] < .05) c = hex('#43302B'); } if (inEar(m, p, bone, n)) c = blend(c, PINK, .7); return c; },
  // Sefton: black, a crooked white blaze, four white socks
  trooper: (p, bone, n, m) => { const h = sub(p, m.hd); let c = blend(hex('#453B43'), hex('#2F272E'), clamp(.4 + .4 * nz(p) + .3 * smooth(m.top, m.top - m.r, p[1]) - (n[1] > .5 ? .35 : 0))); if (bone === 3) { const z = Math.abs(h[2] - .006 * Math.sin(h[0] * 40)); c = blend(c, W, smooth(m.hr * .4, m.hr * .3, z) * smooth(m.hr * .3, m.hr * .55, h[0]) * (n[1] > -.2 ? 1 : 0)); c = blend(c, PINK, .8 * smooth(m.hr * 2.05, m.hr * 2.3, h[0])); } if (bone > 8) { c = blend(c, W, smooth(m.leg * .36, m.leg * .32, p[1] + nz(p) * .008)); if (p[1] < .062) c = hex('#4B4046'); } if (bone > 3 && bone < 7) c = hex('#2C252B'); return c; },
  // Punch: grey-brown fur, a bare pink face
  macaque: (p, bone, n, m) => { const h = sub(p, m.hd); let c = blend(hex('#B7A48E'), hex('#97846F'), clamp(.35 + .6 * nz(p))); if (bone < 3 && (n[1] < -.5 || (n[0] > .5 && p[0] > m.len * .4))) c = blend(c, hex('#EEE0CC'), .8); if (bone === 3) { const e = Math.hypot((Math.abs(h[2]) - m.hr * .3) * .9, h[1] - m.hr * .12); if (h[0] > m.hr * .42 && (e < m.hr * .46 || (h[1] < m.hr * .1 && Math.abs(h[2]) < m.hr * .55))) c = hex('#F0B8A4'); else if (h[1] > m.hr * .6) c = blend(c, hex('#8F7C69'), .5); } if (bone > 6 && bone < 9) c = hex('#EDB5A2'); if (bone > 8 && p[1] < .03) c = hex('#E3A794'); return c; },
  pigeon: (p, bone, n, m) => { const h = sub(p, m.hd), g = blend(hex('#A9ABBA'), hex('#C3C4CF'), .5 + .5 * nz(p)); if (bone === 3) return hex('#6F7389'); if (bone === 2) return blend(hex('#5F8F86'), hex('#8E6FA0'), smooth(-.06, -.02, h[1])); if (bone > 8) return hex('#D98A86'); if (bone > 3 && bone < 7) return blend(g, hex('#565A70'), smooth(-m.r * 1.9, -m.r * 2.3, p[0])); if (bone === 7 || bone === 8) { const x = p[0] / m.r; return Math.abs(x + .75) < .1 || Math.abs(x + 1.15) < .1 ? hex('#565A70') : blend(g, hex('#D9D9E0'), .4); } return g; },
  // Winnie: black, a brown muzzle, a leather collar
  bear: (p, bone, n, m) => { const h = sub(p, m.hd); let c = blend(hex('#453A3E'), hex('#2F272B'), clamp(.35 + .5 * nz(p) + .3 * smooth(m.top, m.top - m.r, p[1]))); if (bone === 3) c = blend(c, hex('#C1946A'), smooth(m.hr * .78, m.hr * .98, h[0] - Math.max(0, h[1]) * .55)); if (bone > 6 && bone < 9) c = n[0] > .4 ? hex('#7A5A4E') : hex('#3A3034'); if (bone > 8 && p[1] < .03) c = hex('#5A4A48'); return c; },
  // The unicorn of the apothecaries' arms: gold, with silver hooves and tail
  unicorn: (p, bone, n, m) => { const h = sub(p, m.hd), S = hex('#E9E6F0'); let c = blend(hex('#EBC477'), hex('#CF9E48'), clamp(.3 + .5 * nz(p) + .3 * smooth(m.top, m.top - m.r, p[1]) - (n[1] > .5 ? .25 : 0))); if (bone === 3) c = blend(c, hex('#F4DBA8'), smooth(m.hr * 1.5, m.hr * 2.0, h[0])); if (bone > 8 && p[1] < .062) c = hex('#B9BFD2'); if (bone > 3 && bone < 7) c = S; if (inEar(m, p, bone, n)) c = blend(c, PINK, .8); return c; },
  // The rabbit of the moon: white all over
  moonrabbit: (p, bone, n, m) => { let c = blend(W, hex('#E4DCDF'), clamp(.2 + .4 * nz(p) + .35 * smooth(m.top, m.top - m.r * 1.1, p[1]))); if (inEar(m, p, bone, n)) c = hex('#F0B4B2'); return c; },
};
const PETS = [
  walker({ name: 'husky', leg: .33, len: .43, r: .115, chest: .142, waist: .108, slope: .012, neck: [.085, .125], nr: [.115, .088], head: 1, hr: .082, cheek: .46, muz: .078, mr: .039, ear: { x: -.22, y: .66, z: .56, l: .112, r: .037 }, paw: .03, lr: .031, cell: .021,
    tail: [{ v: [-.075, .1, 0], r: .042 }, { v: [.01, .11, 0], r: .055 }, { v: [.105, .055, .0], r: .06 }, { v: [.075, -.03, .0], r: .05, e: .024 }], eye: [.86, .1, .43], eyeR: .0145, eyeCol: '#93CDF3', pupil: .4, nose: '#A9776C', paint: COATS.husky, fur: b => (b > 3 && b < 7 ? .036 : b === 2 || b === 1 ? .026 : b === 3 ? .009 : b > 8 ? .009 : b > 6 ? .005 : .021) }),
  walker({ name: 'corgi', leg: .125, len: .42, r: .1, chest: .118, waist: .1, neck: [.07, .115], nr: [.092, .07], hr: .073, cheek: .5, muz: .066, mr: .035, ear: { x: -.2, y: .6, z: .56, l: .1, r: .034 }, paw: .026, lr: .029, cell: .0195,
    tail: [{ v: [-.03, .02, 0], r: .036 }, { v: [-.03, .012, 0], r: .036 }, { v: [-.02, .0, 0], r: .03, e: .02 }], eye: [.86, .12, .44], eyeR: .0115, eyeCol: '#3A2620', pupil: .9, nose: '#2E262A', paint: COATS.corgi, fur: b => (b > 3 && b < 7 ? .024 : b < 3 ? .017 : b === 3 ? .007 : b > 8 ? .008 : .004) }),
  walker({ name: 'spaniel', leg: .235, len: .33, r: .092, chest: .11, waist: .086, neck: [.075, .12], nr: [.082, .06], hr: .066, muz: .072, mr: .031, ear: { flop: 1, x: -.2, y: .22, z: .86, l: .15, r: .038 }, paw: .028, lr: .027, cell: .019,
    tail: [{ v: [-.06, .03, 0], r: .024 }, { v: [-.055, .035, 0], r: .022 }, { v: [-.04, .035, 0], r: .018, e: .01 }], eye: [.84, .14, .46], eyeR: .0112, eyeCol: '#4A2A1C', pupil: .9, nose: '#3A2320', paint: COATS.spaniel, fur: b => (b > 6 && b < 9 ? .026 : b < 3 ? .015 : b === 3 ? .006 : b > 8 ? .017 : .02) }),
  walker({ name: 'cat', leg: .16, len: .24, r: .056, chest: .06, waist: .056, neck: [.05, .06], nr: [.045, .037], hr: .047, cheek: .5, muz: .014, mr: .021, ear: { x: -.1, y: .72, z: .6, l: .046, r: .021 }, paw: .0165, lr: .0165, cell: .0128,
    tail: [{ v: [-.045, .05, 0], r: .02 }, { v: [-.02, .09, 0], r: .019 }, { v: [.0, .07, 0], r: .018 }, { v: [.035, .035, 0], r: .017, e: .013 }], eye: [.82, .16, .46], eyeR: .0098, eyeCol: '#9DB860', pupil: .5, nose: '#D98A86', paint: COATS.tuxedo, fur: b => (b < 3 ? .012 : b === 3 ? .006 : b > 8 ? .005 : .012) }),
  sitter({ name: 'sitcat', paint: COATS.ginger }),
];
const CAT = { leg: .16, len: .24, r: .056, chest: .06, waist: .056, neck: [.05, .06], nr: [.045, .037], hr: .047, cheek: .5, muz: .014, mr: .021, ear: { x: -.1, y: .72, z: .6, l: .046, r: .021 }, paw: .0165, lr: .0165, cell: .0128, tail: [{ v: [-.045, .05, 0], r: .02 }, { v: [-.02, .09, 0], r: .019 }, { v: [.0, .07, 0], r: .018 }, { v: [.035, .035, 0], r: .017, e: .013 }], eye: [.82, .16, .46], eyeR: .0098, pupil: .5, nose: '#D98A86', fur: b => (b < 3 ? .012 : b === 3 ? .006 : b > 8 ? .005 : .012) };
const mane = (P, m, bone, col, n, w, back) => { for (let i = 0; i < n; i++) { const t = i / (n - 1), a = add(m.hd, [mix(m.hr * .35, back[0], t), mix(m.hr * .95, back[1], t), 0]); P(t < .3 ? 3 : bone, a, add(a, [-w * .5, w * .5, 0]), w, w * .6, { k: .012, flat: .5, col, pile: .02 }); } };
const FRIENDS = [
  walker({ ...CAT, name: 'tabby', eyeCol: '#B9C46A', paint: COATS.tabby }),
  walker({ name: 'highland', leg: .4, len: .62, r: .205, chest: .235, waist: .21, slope: .015, neck: [.2, .1], nr: [.18, .125], hr: .125, cheek: .5, muz: .115, mr: .078, ear: { flop: 1, x: -.25, y: .5, z: 1.02, l: .12, r: .034 }, paw: .046, lr: .044, cell: .0335, tail: [{ v: [-.06, -.06, 0], r: .036 }, { v: [-.02, -.2, 0], r: .03 }, { v: [-.0, -.2, 0], r: .05, e: .03 }], eye: [.8, .06, .62], eyeR: .0185, eyeCol: '#2C1C18', pupil: .95, nose: '#D79C8A', paint: COATS.highland, fur: b => (b < 3 ? .06 : b === 3 ? .022 : b > 6 && b < 9 ? .05 : b === 6 ? .05 : .034),
    more: (P, m) => { for (const s of [1, -1]) { const H = [[-.02, m.hr * .72, s * m.hr * .55], [-.01, m.hr * .85, s * m.hr * 1.75], [.03, m.hr * 1.25, s * m.hr * 2.45], [.05, m.hr * 2.0, s * m.hr * 2.6]].map(q => add(m.hd, q)); for (let i = 0; i < 3; i++) P(3, H[i], H[i + 1], [.036, .032, .024][i], [.032, .024, .008][i], { k: .006, col: i > 1 ? '#7A6152' : '#F1E2C8', pile: 0 }); }
      for (let i = -3; i <= 3; i++) { const z = i * m.hr * .24, top = add(m.hd, [m.hr * .1, m.hr * 1.02, z * .8]), mid = add(m.hd, [m.hr * .98, m.hr * .66, z * 1.1]); P(3, top, mid, .04, .036, { k: .01, col: i & 1 ? '#E09A5A' : '#C56A30', pile: .05 }); P(3, mid, add(m.hd, [m.hr * 1.34, -m.hr * (.12 - .05 * Math.abs(i)), z * 1.35]), .034, .012, { k: .008, col: i & 1 ? '#E09A5A' : '#C56A30', pile: .05 }); }
      for (let i = 0; i < 6; i++) for (const s of [1, -1]) { const x = -.3 + i * .125; P(i < 3 ? 0 : 1, [x, m.top - m.r * .35, s * m.r * .7], [x - .03, m.leg * .72, s * m.r * .62], .07, .022, { k: .02, col: i & 1 ? '#A9541F' : '#8E431C', pile: .06 }); } } }),
  walker({ name: 'sled', leg: .29, len: .39, r: .102, chest: .126, waist: .096, slope: .01, neck: [.08, .115], nr: [.102, .078], hr: .075, cheek: .46, muz: .074, mr: .035, ear: { x: -.22, y: .66, z: .56, l: .1, r: .034 }, paw: .028, lr: .028, cell: .0195, tail: [{ v: [-.07, .085, 0], r: .036 }, { v: [.005, .1, 0], r: .046 }, { v: [.09, .055, .0], r: .05 }, { v: [.065, -.02, .0], r: .042, e: .02 }], eye: [.86, .1, .43], eyeR: .013, eyeCol: '#7A4A26', pupil: .8, nose: '#241C1E', paint: COATS.sled, fur: b => (b > 3 && b < 7 ? .032 : b === 2 || b === 1 ? .022 : b === 3 ? .008 : b > 8 ? .008 : b > 6 ? .005 : .018) }),
  owl({ name: 'owl', paint: COATS.owl }),
  walker({ name: 'fox', leg: .25, len: .36, r: .082, chest: .096, waist: .076, neck: [.08, .1], nr: [.078, .058], hr: .064, cheek: .56, muz: .085, mr: .027, ear: { x: -.15, y: .7, z: .56, l: .095, r: .034 }, paw: .023, lr: .022, cell: .0185, tail: [{ v: [-.07, -.03, 0], r: .036 }, { v: [-.11, -.05, 0], r: .056 }, { v: [-.11, .0, 0], r: .06 }, { v: [-.09, .02, 0], r: .046, e: .014 }], eye: [.84, .14, .46], eyeR: .0115, eyeCol: '#C98A35', pupil: .6, nose: '#2A2024', paint: COATS.fox, fur: b => (b > 3 && b < 7 ? .034 : b < 3 ? .018 : b === 3 ? .008 : .005) }),
  walker({ name: 'llama', leg: .48, len: .48, r: .178, chest: .188, waist: .178, neck: [.1, .55], nr: [.135, .092], hr: .1, cheek: .4, muz: .085, mr: .056, ear: { x: -.42, y: .82, z: .62, l: .17, r: .047, tip: .024 }, paw: .034, lr: .036, cell: .03, tail: [{ v: [-.05, .05, 0], r: .05 }, { v: [-.045, -.01, 0], r: .055 }, { v: [-.02, -.05, 0], r: .045, e: .025 }], eye: [.76, .16, .66], eyeR: .018, eyeCol: '#2C1B18', pupil: .95, nose: '#5A3630', paint: COATS.llama, fur: b => (b < 3 ? .05 : b === 3 ? .014 : b > 8 ? .02 : b > 6 ? .008 : .045),
    more: (P, m) => { for (const [x, y, z] of [[.2, .92, 0], [-.15, .92, 0], [.4, .78, .22], [.4, .78, -.22]]) P(3, add(m.hd, [m.hr * x, m.hr * y, m.hr * z]), add(m.hd, [m.hr * x, m.hr * (y + .1), m.hr * z]), .05, .05, { k: .015, col: '#C79A74', pile: .045 }); for (let i = 0; i < 6; i++) for (const s of [1, -1]) { const x = -.27 + i * .11; P(i < 3 ? 0 : 1, [x, m.top - m.r * .4, s * m.r * .62], [x - .01, m.top - m.r * .95, s * m.r * .55], .075, .045, { k: .03, col: i & 1 ? '#A06A48' : '#87563C', pile: .055 }); }
      const n = add(m.hd, [-.07, -.32, 0]); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832, b = (i + 1) / 14 * 6.2832, q = u => add(n, [Math.cos(u) * .142, Math.cos(u) * -.03, Math.sin(u) * .135]); P(2, q(a), q(b), .03, .03, { k: .006, col: i % 7 === 3 ? '#F2C46B' : '#3F9C9A', pile: 0 }); } } }),
  walker({ name: 'trooper', leg: .68, len: .64, r: .2, chest: .215, waist: .195, neck: [.27, .4], nr: [.165, .1], hr: .115, cheek: .55, muz: .2, mr: .064, ear: { x: -.25, y: .8, z: .5, l: .16, r: .042 }, paw: .046, lr: .04, cell: .0345, tail: [{ v: [-.08, -.06, 0], r: .05 }, { v: [-.06, -.2, 0], r: .065 }, { v: [-.01, -.26, 0], r: .06, e: .02 }], eye: [.74, .2, .66], eyeR: .0185, eyeCol: '#7C4C2C', pupil: .8, nose: '#C98F8A', paint: COATS.trooper, fur: b => (b > 3 && b < 7 ? .034 : .006), more: (P, m) => { const C = '#2C252B', N = 10; for (let i = 0; i < N; i++) { const t = i / (N - 1), a = add(m.hd, [mix(.0, -.40, t) - Math.sin(t * Math.PI) * .045, mix(.115, -.30, t) + Math.sin(t * Math.PI) * .045, 0]); P(t < .25 ? 3 : 2, a, add(a, [-.02, .02, 0]), .05, .034, { k: .012, col: C, pile: .03 }); for (const z of [1, -1]) P(t < .25 ? 3 : 2, add(a, [.0, -.005, z * .035]), add(a, [.035, -.15 - .03 * (i % 2), z * mix(.095, .14, t)]), .036, .022, { k: .008, col: C, pile: .028 }); } P(3, add(m.hd, [.03, .11, 0]), add(m.hd, [.11, .045, .0]), .034, .02, { k: .01, col: C, pile: .02 }); } }),
  walker({ name: 'macaque', leg: .19, len: .2, r: .078, chest: .08, waist: .078, slope: .012, neck: [.055, .07], nr: [.066, .06], hr: .083, cheek: .5, muz: .02, mr: .036, ear: { x: -.12, y: .1, z: .96, l: .01, r: .004 }, paw: .021, lr: .0225, cell: .0165, tail: [{ v: [-.03, .025, 0], r: .02 }, { v: [-.02, .02, 0], r: .018 }, { v: [-.01, .012, 0], r: .016, e: .01 }], eye: [.86, .14, .36], eyeR: .0155, eyeCol: '#4A2C22', pupil: .8, nose: '#C98878', paint: COATS.macaque, fur: b => (b < 3 ? .022 : b === 3 ? .012 : b > 8 ? .012 : b > 6 ? .002 : .016),
    more: (P, m) => { for (const s of [1, -1]) P(3, add(m.hd, [-m.hr * .12, m.hr * .12, s * m.hr * .95]), add(m.hd, [-m.hr * .16, m.hr * .2, s * m.hr * 1.18]), .034, .036, { k: .008, col: '#EDB5A2', pile: .002 });
      // his toy rides on his back, its arms round his neck
      const O = '#DD7B34', o = { k: .008, col: O, pile: .016 }, y = m.top + m.r; P(1, [-.115, y + .02, 0], [-.03, y + .045, 0], .044, .04, o); P(1, [.012, y + .098, 0], [.022, y + .1, 0], .046, .044, o); P(1, [.05, y + .096, 0], [.054, y + .092, 0], .026, .025, { k: .004, col: '#F3D3AE', pile: 0 }); P(1, [.0, y + .14, 0], [-.012, y + .158, 0], .014, .006, o);
      for (const s of [1, -1]) { P(1, [-.03, y + .055, s * .03], [.05, y + .0, s * .072], .018, .016, o); P(1, [-.12, y + .015, s * .03], [-.085, y - .045, s * .085], .021, .02, o); P(1, [.073, y + .106, s * .013], [.074, y + .106, s * .013], .0062, .0062, { k: .001, col: '#2B1E22', pile: 0 }); } } }),
  walker({ name: 'bear', leg: .27, len: .43, r: .185, chest: .2, waist: .19, slope: .0, neck: [.17, .05], nr: [.165, .125], hr: .125, cheek: .5, muz: .07, mr: .056, ear: { x: -.2, y: .7, z: .62, l: .055, r: .046, tip: .04 }, paw: .046, lr: .056, cell: .031, tail: [{ v: [-.03, -.02, 0], r: .04 }, { v: [-.02, -.02, 0], r: .036 }, { v: [-.01, -.015, 0], r: .03, e: .02 }], eye: [.86, .14, .4], eyeR: .0165, eyeCol: '#4A2B1D', pupil: .85, nose: '#241C1F', paint: COATS.bear, fur: b => (b < 3 ? .031 : b === 3 ? .016 : b > 6 && b < 9 ? .012 : .02),
    more: (P, m) => { const n = add(m.hd, [-.15, -.085, 0]); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832, b = (i + 1) / 14 * 6.2832, q = u => add(n, [Math.cos(u) * -.06, Math.cos(u) * .178, Math.sin(u) * .186]); P(2, q(a), q(b), .02, .02, { k: .004, col: '#A86A3C', pile: 0 }); } P(2, add(n, [.075, -.178, 0]), add(n, [.08, -.2, 0]), .024, .022, { k: .003, col: '#E3B557', pile: 0 }); } }),
  ...[0, 1].map(spread => bird({ name: spread ? 'pigeonfly' : 'pigeon', spread, leg: .075, r: .078, neck: [.075, .115], nr: .044, hr: .043, bill: [[[.03, .0], [.072, -.012], .013, .005, .9]], tail: 1, lr: .0105, foot: .042, cell: .0132, eyeR: .0085, eyeCol: '#E08A4A', horn: '#5C5866', paint: COATS.pigeon, fur: b => (b === 2 || b === 3 ? .005 : .007) })),
  bird({ name: 'swan', leg: .145, r: .185, neck: [.12, .66], nr: .052, hr: .066, bend: .06, web: 1, bill: [], tail: .5, lr: .02, foot: .1, cell: .0255, eyeR: .011, eyeCol: '#2B1E22', horn: '#5F5866', paint: COATS.swan, fur: b => (b === 3 ? .006 : b === 2 ? .012 : .018),
    more: (P, m) => { P(3, add(m.hd, [.05, -.012, 0]), add(m.hd, [.165, -.062, 0]), .029, .017, { k: .008, flat: 1.1, col: '#EE8A45', pile: 0 }); P(3, add(m.hd, [.165, -.064, 0]), add(m.hd, [.176, -.069, 0]), .013, .011, { k: .004, col: '#352D35', pile: 0 }); P(3, add(m.hd, [.068, .02, 0]), add(m.hd, [.078, .014, 0]), .022, .018, { k: .006, col: '#352D35', pile: 0 });
      for (const s of [1, -1]) for (const [x, y, z, l, r] of [[.02, .12, .13, .3, .085], [-.03, .19, .125, .27, .065], [-.09, .25, .115, .2, .045]]) P(s > 0 ? 7 : 8, [x, m.top + y * .7, s * z], [x - l, m.top + y + .06, s * z * 1.05], r, r * .42, { k: .02, flat: .55 }); } }),
  walker({ name: 'unicorn', leg: .5, len: .49, r: .155, chest: .168, waist: .152, neck: [.2, .31], nr: [.13, .082], hr: .096, cheek: .55, muz: .14, mr: .054, ear: { x: -.25, y: .8, z: .5, l: .13, r: .036 }, paw: .038, lr: .032, cell: .029, tail: [{ v: [-.075, -.02, 0], r: .044 }, { v: [-.06, -.16, 0], r: .062 }, { v: [-.02, -.2, 0], r: .066, e: .024 }], eye: [.76, .2, .64], eyeR: .0165, eyeCol: '#5B4A86', pupil: .8, nose: '#D9A878', paint: COATS.unicorn, fur: b => (b > 3 && b < 7 ? .032 : .007),
    more: (P, m) => { const C = '#EFECF6', D = '#D5D2E4', N = 9; for (let i = 0; i < N; i++) { const t = i / (N - 1), a = add(m.hd, [mix(.0, -.30, t) - Math.sin(t * Math.PI) * .035, mix(.095, -.23, t) + Math.sin(t * Math.PI) * .036, 0]); P(t < .25 ? 3 : 2, a, add(a, [-.018, .018, 0]), .046, .032, { k: .01, col: C, pile: .026 }); for (const z of [1, -1]) P(t < .25 ? 3 : 2, add(a, [.0, -.005, z * .03]), add(a, [.03, -.13 - .03 * (i % 2), z * mix(.08, .115, t)]), .034, .018, { k: .006, col: i & 1 ? D : C, pile: .026 }); } P(3, add(m.hd, [.02, .092, 0]), add(m.hd, [.09, .05, .01]), .03, .016, { k: .008, col: C, pile: .02 });
      // the horn, silver and pale by turns
      const A = add(m.hd, [.058, .085, 0]), B = add(m.hd, [.165, .37, 0]); for (let i = 0; i < 8; i++) P(3, A.map((v, k) => mix(v, B[k], i / 8)), A.map((v, k) => mix(v, B[k], (i + 1) / 8)), mix(.024, .0145, i / 8), mix(.024, .0145, (i + .8) / 8), { k: .002, col: i & 1 ? '#A9AEC6' : '#E4E6F1', pile: 0 }); } }),
  walker({ name: 'moonrabbit', leg: .105, len: .15, r: .074, chest: .07, waist: .078, neck: [.05, .075], nr: [.06, .048], hr: .056, cheek: .56, muz: .008, mr: .026, ear: { x: -.25, y: .75, z: .4, l: .165, r: .0235, tip: .0165 }, paw: .0185, lr: .0185, cell: .0142, tail: [{ v: [-.012, .0, 0], r: .032 }, { v: [-.01, .004, 0], r: .034 }, { v: [-.006, .004, 0], r: .032, e: .028 }], eye: [.8, .16, .56], eyeR: .0112, eyeCol: '#8E3040', pupil: .75, nose: '#E08D94', paint: COATS.moonrabbit, fur: b => (b < 3 ? .018 : b === 3 ? .009 : b > 6 && b < 9 ? .006 : b > 8 ? .009 : .02),
    more: (P, m) => {   // his mortar rides on his back, the pestle in it, on a red cord
      const J = '#86BFA3', K = '#5C9C82', y = m.top + m.r, o = { k: .003, pile: 0 }, q = [-.045, y - .006, 0]; P(0, q, add(q, [0, .012, 0]), .03, .026, { ...o, col: K }); P(0, add(q, [0, .028, 0]), add(q, [0, .05, 0]), .026, .04, { ...o, col: J }); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832, b = (i + 1) / 10 * 6.2832; P(0, add(q, [Math.sin(a) * .038, .068, Math.cos(a) * .038]), add(q, [Math.sin(b) * .038, .068, Math.cos(b) * .038]), .0105, .0105, { ...o, col: J }); }
      P(0, add(q, [.0, .07, 0]), add(q, [-.055, .15, .0]), .0095, .0095, { ...o, col: '#BE8A55' }); P(0, add(q, [-.055, .15, 0]), add(q, [-.062, .16, 0]), .017, .016, { ...o, col: '#BE8A55' });
      for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832, b = (i + 1) / 16 * 6.2832, r = m.r * 1.07, c = u => [-.045 + Math.cos(u) * .008, m.top + Math.cos(u) * r, Math.sin(u) * r]; P(0, c(a), c(b), .0085, .0085, { ...o, col: '#C8473F' }); } } }),
];

/* ---------- from limbs to a skin ---------- */
function skin(m) {
  const f = p => { let d = 9; for (const l of m.L) { const q = cone(p, l), k = l.k, h = Math.max(0, k - Math.abs(d - q)) / k; d = Math.min(d, q) - h * h * k * .25; } return d; };
  const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const l of m.L) for (const [p, r] of [[l.a, l.ra], [l.b, l.rb]]) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], p[i] - r - .03); hi[i] = Math.max(hi[i], p[i] + r + .03); }
  const s = m.cell, N = lo.map((v, i) => Math.ceil((hi[i] - v) / s) + 1), id = (x, y, z) => x + N[0] * (y + N[1] * z), g = new Float32Array(N[0] * N[1] * N[2]);
  for (let z = 0; z < N[2]; z++) for (let y = 0; y < N[1]; y++) for (let x = 0; x < N[0]; x++) g[id(x, y, z)] = f([lo[0] + x * s, lo[1] + y * s, lo[2] + z * s]);
  const cell = new Int32Array(g.length).fill(-1), V = [], I = [];
  for (let z = 0; z < N[2] - 1; z++) for (let y = 0; y < N[1] - 1; y++) for (let x = 0; x < N[0] - 1; x++) {
    const c = []; for (let k = 0; k < 8; k++) c.push(g[id(x + (k & 1), y + (k >> 1 & 1), z + (k >> 2))]); let n = 0; const q = [0, 0, 0];
    for (const [a, b] of [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]) if (c[a] < 0 !== c[b] < 0) { const t = c[a] / (c[a] - c[b]); for (let i = 0; i < 3; i++) q[i] += mix(a >> i & 1, b >> i & 1, t); n++; }
    if (n) { cell[id(x, y, z)] = V.length; V.push([lo[0] + (x + q[0] / n) * s, lo[1] + (y + q[1] / n) * s, lo[2] + (z + q[2] / n) * s]); }
  }
  for (let z = 1; z < N[2] - 1; z++) for (let y = 1; y < N[1] - 1; y++) for (let x = 1; x < N[0] - 1; x++) {
    const o = g[id(x, y, z)] < 0, Q = (a, b, c, d, flip) => { const k = [a, b, c, d].map(e => cell[e]); if (flip) k.reverse(); I.push(k[0], k[1], k[2], k[0], k[2], k[3]); };
    if (o !== g[id(x + 1, y, z)] < 0) Q(id(x, y - 1, z - 1), id(x, y, z - 1), id(x, y, z), id(x, y - 1, z), !o);
    if (o !== g[id(x, y + 1, z)] < 0) Q(id(x - 1, y, z - 1), id(x - 1, y, z), id(x, y, z), id(x, y, z - 1), !o);
    if (o !== g[id(x, y, z + 1)] < 0) Q(id(x - 1, y - 1, z), id(x, y - 1, z), id(x, y, z), id(x - 1, y, z), !o);
  }
  const out = { p: [], n: [], c: [], b: [], w: [], f: [], I }, e = s * .5;
  for (const v of V) {
    const n = [0, 1, 2].map(i => { const a = v.slice(), b = v.slice(); a[i] += e; b[i] -= e; return f(a) - f(b); }), l = Math.hypot(...n) || 1; for (let i = 0; i < 3; i++) n[i] /= l;
    const by = new Map(); for (const q of m.L) { const d = cone(v, q); by.set(q.bone, Math.min(by.get(q.bone) ?? 9, d)); }
    const o = [...by].sort((a, b) => a[1] - b[1]), w = Math.exp(-(o[1][1] - o[0][1]) / (m.cell * 1.5));
    out.p.push(v); out.n.push(n); const own = m.L.reduce((a, q) => { const d = cone(v, q); return d < a[0] ? [d, q] : a; }, [9, null])[1]; out.c.push(own.col ? hex(own.col) : own.horn ? hex(m.horn) : m.paint(v, o[0][0], n, m)); out.b.push([o[0][0], o[1][0]]); out.w.push(1 / (1 + w)); out.f.push((own.pile ?? (own.horn ? 0 : m.fur(o[0][0]))) * (n[1] < -.6 && o[0][0] > 8 ? 0 : 1));
  }
  const ball = (at, r, colf, squash = 1) => { const S = 8, R = 6, base = out.p.length; for (let j = 0; j <= R; j++) for (let i = 0; i <= S; i++) { const a = i / S * Math.PI * 2, b = j / R * Math.PI, n = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)]; out.p.push(add(at, [n[0] * r, n[1] * r * squash, n[2] * r])); out.n.push(n); out.c.push(colf(n)); out.b.push([3, 3]); out.w.push(1); out.f.push(-1); }
    for (let j = 0; j < R; j++) for (let i = 0; i < S; i++) { const a = base + j * (S + 1) + i, b = a + S + 1; I.push(a, a + 1, b, a + 1, b + 1, b); } };
  const near = (at, toward) => { let q = at.slice(); for (let i = 0; i < 40 && f(q) < 0; i++) q = add(q, mul(toward, .0015)); for (let i = 0; i < 40 && f(q) > .0005; i++) q = sub(q, mul(toward, .0015)); return q; };   // on the skin, wherever it came out
  for (const y of m.eyes) { const s = Math.sign(y.at[2]), d = [.62, .1, s * .77], at = near(y.at, d), C = hex(y.col), D = hex('#1E171C'); ball(sub(at, mul(d, y.r * .3)), y.r * 1.22, () => D, .8); ball(sub(at, mul(d, y.r * .02)), y.r, n => { const k = dot(n, [.72, .02, s * .69]); return k > Math.cos(y.pupil * 1.0) ? D : blend(C, D, smooth(.62, .4, k)); }, .86); }
  const C = hex(m.nose.col); ball(near(m.nose.at, [1, .1, 0]), m.nose.r, () => C, .8);
  return out;
}

/* ---------- the file: a short table in words, then the numbers ---------- */
function write(list, name) {
const table = [], parts = []; let at = 0; const put = a => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = Buffer.alloc((4 - b.length % 4) % 4), was = at; parts.push(b, pad); at += b.length + pad.length; return was; };
for (const m of list) {
  const q = skin(m), n = q.p.length, K = 20000; if (n > 65535) throw new Error('too fine'); if (q.p.some(p => p.some(v => Math.abs(v) * K > 32767))) throw new Error(m.name + ' is taller than the file can hold (1.63 m)');
  table.push({ name: m.name, n, i: q.I.length, joints: m.J.map(j => j.map(v => +v.toFixed(4))), parent: m.parent,
    p: put(Int16Array.from(q.p.flat().map(v => Math.round(v * K)))), nn: put(Int8Array.from(q.n.flat().map(v => Math.round(v * 127)))), c: put(Uint8Array.from(q.c.flat().map(v => Math.round(clamp(v) * 255)))), b: put(Uint8Array.from(q.b.flat())), w: put(Uint8Array.from(q.w.map(v => Math.round(v * 255)))), f: put(Int8Array.from(q.f.map(v => (v < 0 ? -1 : Math.min(127, Math.round(v * 2000)))))), ix: put(Uint16Array.from(q.I)) });
  console.log(m.name, n, 'corners', q.I.length / 3, 'triangles');
}
const head = Buffer.from(JSON.stringify(table)), hp = Buffer.concat([head, Buffer.alloc((4 - head.length % 4) % 4, 32)]), size = Buffer.alloc(4); size.writeUInt32LE(hp.length);
const file = Buffer.concat([size, hp, ...parts]); writeFileSync(new URL(`./shapes/${name}.bin`, import.meta.url), file); console.log((file.length / 1024).toFixed(0), 'KB', name);
}
write(PETS, 'pets'); for (const f of FRIENDS) write([f], f.name);
