// The animals of the jog's promenade, sculpted in code: node tools/jog/pets.mjs writes assets/jog/pets.bin.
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
    else P(s > 0 ? 7 : 8, e, add(e, [-ear.l * .12, ear.l, s * ear.l * .22]), ear.r, .004, { k: .01, flat: .62 });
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

/* ---------- the coats: position, what it stands for, and the head's own place give a colour ---------- */
const nz = p => { const s = Math.sin(p[0] * 61 + p[1] * 33) + Math.sin(p[1] * 71 - p[2] * 47) + Math.sin(p[2] * 83 + p[0] * 29); return s / 3; };
const W = hex('#FBF7F1'), PINK = hex('#E9B7A8');
const inEar = (m, p, bone, n) => (bone === 7 || bone === 8) && n[0] > .45;
const COATS = {
  // white, with a breath of cool grey along the back, over the brow and on the ears
  husky: (p, bone, n, m) => { const h = sub(p, m.hd), G = hex('#B9B6C4'); let c = blend(W, G, .42 * smooth(m.top + .015, m.top + m.r * 1.15, p[1] + nz(p) * .012) * (bone === 3 ? 0 : 1)); if (bone === 3) c = blend(c, G, .7 * smooth(m.hr * .22, m.hr * .6, h[1] + nz(p) * .006 + Math.max(0, .016 - Math.abs(h[2])) * -.6) * smooth(m.hr * 1.05, m.hr * .75, h[0])); if (bone > 6 && bone < 9) c = blend(c, G, .6); if (inEar(m, p, bone, n)) c = blend(c, PINK, .7); return c; },
  corgi: (p, bone, n, m) => { const h = sub(p, m.hd), T = hex('#D98B4A'); let w = Math.max(smooth(m.leg * .9 + .035, m.leg * .9, p[1]), smooth(m.len / 2 + .015, m.len / 2 + .06, p[0]) * (bone === 3 || bone > 6 ? 0 : 1) * smooth(m.top + m.r * 1.15, m.top + m.r * .6, p[1]), bone === 2 ? smooth(-.005, .02, p[0] - m.len / 2 - .05) : 0);
    if (bone === 3) w = Math.max(smooth(m.hr * .62, m.hr * .85, h[0]) * .98, smooth(m.hr * .24, m.hr * .1, Math.abs(h[2])) * smooth(0, .02, h[0]), smooth(-m.hr * .45, -m.hr * .7, h[1])); let c = blend(blend(T, hex('#B96C34'), .4 + .4 * nz(p)), W, clamp(w)); if (inEar(m, p, bone, n)) c = blend(c, PINK, .6); return c; },
  spaniel: (p, bone, n, m) => { const T = hex('#A8562E'), D = hex('#8A4122'); let c = blend(T, D, .5 + .5 * nz(p)); const h = sub(p, m.hd); if (bone > 6 && bone < 9) c = blend(D, hex('#6F3219'), .4); if (bone < 3 && p[1] < m.top - m.r * .55) c = blend(c, hex('#D79A66'), .6); if (bone === 3 && h[0] > m.hr * .8) c = blend(c, hex('#C98652'), .6); return c; },
  ginger: (p, bone, n, m) => { const A = hex('#E8A15C'), B = hex('#C4732F'), h = sub(p, m.hd); const s = Math.sin((p[0] * 1.0 + Math.abs(p[2]) * .6 + (bone === 3 ? 0 : p[1] * .25)) * 210 + nz(p) * 1.6); let c = blend(A, B, smooth(.1, .75, s) * (p[1] > m.top - .02 || bone > 3 ? .85 : .5)); if (bone === 3 && (h[0] > .032 || h[1] < -.03)) c = blend(c, W, .85); if (bone > 8 && p[1] < .05) c = W; if (bone < 3 && p[0] > .05 && p[1] > m.top - .12 && n[0] > .4) c = blend(c, W, .8); if (inEar(m, p, bone, n)) c = blend(c, PINK, .7); return c; },
  tuxedo: (p, bone, n, m) => { const K = hex('#4A4450'), h = sub(p, m.hd); let c = blend(K, hex('#5E5664'), .5 + .5 * nz(p)); if (bone === 3 && h[0] > .03 && h[1] < .0) c = W; if (bone > 8 && p[1] < .055) c = W; if (bone < 3 && n[0] > .35 && p[0] > .04) c = W; if (inEar(m, p, bone, n)) c = blend(c, PINK, .5); return c; },
};
const PETS = [
  walker({ name: 'husky', leg: .33, len: .43, r: .115, chest: .142, waist: .108, slope: .012, neck: [.085, .125], nr: [.115, .088], head: 1, hr: .082, cheek: .46, muz: .078, mr: .039, ear: { x: -.22, y: .66, z: .56, l: .112, r: .037 }, paw: .03, lr: .031, cell: .021,
    tail: [{ v: [-.075, .1, 0], r: .042 }, { v: [.01, .11, 0], r: .055 }, { v: [.105, .055, .0], r: .06 }, { v: [.075, -.03, .0], r: .05, e: .024 }], eye: [.86, .1, .43], eyeR: .0145, eyeCol: '#86C8F2', pupil: .4, nose: '#3A3038', paint: COATS.husky, fur: b => (b > 3 && b < 7 ? .036 : b === 2 || b === 1 ? .026 : b === 3 ? .009 : b > 8 ? .009 : b > 6 ? .005 : .021) }),
  walker({ name: 'corgi', leg: .125, len: .42, r: .1, chest: .118, waist: .1, neck: [.07, .115], nr: [.092, .07], hr: .073, cheek: .5, muz: .066, mr: .035, ear: { x: -.2, y: .6, z: .56, l: .1, r: .034 }, paw: .026, lr: .029, cell: .0195,
    tail: [{ v: [-.03, .02, 0], r: .036 }, { v: [-.03, .012, 0], r: .036 }, { v: [-.02, .0, 0], r: .03, e: .02 }], eye: [.86, .12, .44], eyeR: .0115, eyeCol: '#3A2620', pupil: .9, nose: '#2E262A', paint: COATS.corgi, fur: b => (b > 3 && b < 7 ? .024 : b < 3 ? .017 : b === 3 ? .007 : b > 8 ? .008 : .004) }),
  walker({ name: 'spaniel', leg: .235, len: .33, r: .092, chest: .11, waist: .086, neck: [.075, .12], nr: [.082, .06], hr: .066, muz: .072, mr: .031, ear: { flop: 1, x: -.2, y: .22, z: .86, l: .15, r: .038 }, paw: .028, lr: .027, cell: .019,
    tail: [{ v: [-.06, .03, 0], r: .024 }, { v: [-.055, .035, 0], r: .022 }, { v: [-.04, .035, 0], r: .018, e: .01 }], eye: [.84, .14, .46], eyeR: .0112, eyeCol: '#4A2A1C', pupil: .9, nose: '#3A2320', paint: COATS.spaniel, fur: b => (b > 6 && b < 9 ? .026 : b < 3 ? .015 : b === 3 ? .006 : b > 8 ? .017 : .02) }),
  walker({ name: 'cat', leg: .16, len: .24, r: .056, chest: .06, waist: .056, neck: [.05, .06], nr: [.045, .037], hr: .047, cheek: .5, muz: .014, mr: .021, ear: { x: -.1, y: .72, z: .6, l: .046, r: .021 }, paw: .0165, lr: .0165, cell: .0128,
    tail: [{ v: [-.045, .05, 0], r: .02 }, { v: [-.02, .09, 0], r: .019 }, { v: [.0, .07, 0], r: .018 }, { v: [.035, .035, 0], r: .017, e: .013 }], eye: [.82, .16, .46], eyeR: .0098, eyeCol: '#9DB860', pupil: .5, nose: '#D98A86', paint: COATS.tuxedo, fur: b => (b < 3 ? .012 : b === 3 ? .006 : b > 8 ? .005 : .012) }),
  sitter({ name: 'sitcat', paint: COATS.ginger }),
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
    out.p.push(v); out.n.push(n); out.c.push(m.paint(v, o[0][0], n, m)); out.b.push([o[0][0], o[1][0]]); out.w.push(1 / (1 + w)); out.f.push(m.fur(o[0][0]) * (n[1] < -.6 && o[0][0] > 8 ? 0 : 1));
  }
  const ball = (at, r, colf, squash = 1) => { const S = 8, R = 6, base = out.p.length; for (let j = 0; j <= R; j++) for (let i = 0; i <= S; i++) { const a = i / S * Math.PI * 2, b = j / R * Math.PI, n = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)]; out.p.push(add(at, [n[0] * r, n[1] * r * squash, n[2] * r])); out.n.push(n); out.c.push(colf(n)); out.b.push([3, 3]); out.w.push(1); out.f.push(-1); }
    for (let j = 0; j < R; j++) for (let i = 0; i < S; i++) { const a = base + j * (S + 1) + i, b = a + S + 1; I.push(a, a + 1, b, a + 1, b + 1, b); } };
  const near = (at, toward) => { let q = at.slice(); for (let i = 0; i < 40 && f(q) < 0; i++) q = add(q, mul(toward, .0015)); for (let i = 0; i < 40 && f(q) > .0005; i++) q = sub(q, mul(toward, .0015)); return q; };   // on the skin, wherever it came out
  for (const y of m.eyes) { const s = Math.sign(y.at[2]), d = [.62, .1, s * .77], at = near(y.at, d), C = hex(y.col), D = hex('#1E171C'); ball(sub(at, mul(d, y.r * .3)), y.r * 1.22, () => D, .8); ball(sub(at, mul(d, y.r * .02)), y.r, n => { const k = dot(n, [.72, .02, s * .69]); return k > Math.cos(y.pupil * 1.0) ? D : blend(C, D, smooth(.62, .4, k)); }, .86); }
  const C = hex(m.nose.col); ball(near(m.nose.at, [1, .1, 0]), m.nose.r, () => C, .8);
  return out;
}

/* ---------- the file: a short table in words, then the numbers ---------- */
const table = [], parts = []; let at = 0; const put = a => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = Buffer.alloc((4 - b.length % 4) % 4), was = at; parts.push(b, pad); at += b.length + pad.length; return was; };
for (const m of PETS) {
  const q = skin(m), n = q.p.length, K = 20000; if (n > 65535) throw new Error('too fine');
  table.push({ name: m.name, n, i: q.I.length, joints: m.J.map(j => j.map(v => +v.toFixed(4))), parent: m.parent,
    p: put(Int16Array.from(q.p.flat().map(v => Math.round(v * K)))), nn: put(Int8Array.from(q.n.flat().map(v => Math.round(v * 127)))), c: put(Uint8Array.from(q.c.flat().map(v => Math.round(clamp(v) * 255)))), b: put(Uint8Array.from(q.b.flat())), w: put(Uint8Array.from(q.w.map(v => Math.round(v * 255)))), f: put(Int8Array.from(q.f.map(v => (v < 0 ? -1 : Math.min(127, Math.round(v * 2000)))))), ix: put(Uint16Array.from(q.I)) });
  console.log(m.name, n, 'corners', q.I.length / 3, 'triangles');
}
const head = Buffer.from(JSON.stringify(table)), hp = Buffer.concat([head, Buffer.alloc((4 - head.length % 4) % 4, 32)]), size = Buffer.alloc(4); size.writeUInt32LE(hp.length);
const file = Buffer.concat([size, hp, ...parts]); writeFileSync(new URL('../../assets/jog/pets.bin', import.meta.url), file); console.log((file.length / 1024).toFixed(0), 'KB');
