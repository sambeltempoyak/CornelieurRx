// Her soft toys, sculpted in code. toy(id) returns one body: round limbs melted together, cut out of a fine grid
// (surface nets, as tools/jog/pets.mjs does for the live animals), with eyes, a satin nose and a stitched mouth on it.
// One unit is about the height of a sitting toy; +y is up, +z looks at us. No drawing and no page here, so it runs in a
// worker (ui/plush-work.js) and in the tests.
//   Cloth: a toy has up to six cloths. Each corner carries one number per cloth, "how much I belong to you"; the
//   shader lets the largest win at every pixel, which gives clean sewn edges on a coarse mesh.
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], hyp = Math.hypot, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mirror = s => p => [p[0] * s, p[1], p[2]];
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
export const CELL = .034, CLOTHS = 6;

/* ---------- a toy is put together from these ---------- */
// limb(a, b, ra, rb, { c: cloth or p => [[cloth, bonus], ...], k: how softly it melts in, s: squash per axis, f: length of the pile })
class Toy {
  constructor(cloths) { this.cloths = cloths; this.L = []; this.balls = []; this.eyes = []; this.bits = []; this.threads = []; this.blush = []; this.yaw = 0; this.lean = 0; }
  limb(a, b, ra, rb, o = {}) { this.L.push({ a, b, ra, rb, c: 0, k: .06, s: null, ...o }); return this; }
  pair(a, b, ra, rb, o = {}) { for (const s of [1, -1]) { const m = mirror(s); this.limb(m(a), m(b), ra, rb, { ...o, side: s }); } return this; }
  // what it bumps into others with: [x, y, z, radius, firmness]
  ball(...b) { this.balls.push(...b); return this; }
  eye(x, y, r, col, pupil = 1) { this.eyes.push({ x: x * 1.07, y: y - .012, r: r * 1.3, col, pupil }); return this; }
}
const either = (a, b, m) => p => { const v = clamp(m(p), -.05, .05); return [[a, -v], [b, v]]; };   // cloth b where m > 0
const SIT = [[0, .69, .04, .265, .5], [0, .27, 0, .27, .7], [.25, .13, .16, .13, .45], [-.25, .13, .16, .13, .45]];

// sitting, legs out in front, soles to us
function sitter(o) {
  const t = new Toy(o.cloths), body = o.body ?? 0, chest = o.chest, hr = o.hr ?? .265, hy = o.hy ?? .69, foot = o.foot ?? 0, hand = o.hand ?? foot;
  t.head = [0, hy, .05]; t.hr = hr;
  t.limb([0, .235, -.01], [0, .42, -.02], .255, .185, { c: chest == null ? body : either(body, chest, p => .125 - hyp(p[0], (p[1] - .3) * .72) + (p[2] - .1) * .5 - .03), f: o.f });
  t.limb([-.03, hy, .03], [.03, hy, .05], hr, hr, { c: o.face ?? body, s: o.hs ?? [1.08, .95, .96], k: .05, f: o.fh ?? o.f });
  for (const s of [1, -1]) {
    const F = [s * .27, .115, .35];
    t.limb([s * .15, .13, .06], [s * .265, .112, .3], .115, .105, { c: o.sole == null ? foot : p => { const v = clamp(.062 - hyp(p[0] - F[0], p[1] - F[1] - .002) + (p[2] - .36) * 2, -.05, .05), up = clamp((p[2] - .19) * 1.2, -.05, .05); return foot === body ? [[body, -v], [o.sole, v]] : [[body, -up], [foot, Math.min(up, -v)], [o.sole, Math.min(up, v)]]; }, k: .05, f: o.ff ?? .022 });
    t.limb([s * .17, .43, .02], [s * .255, .225, .16], .078, .083, { c: hand === body ? body : either(body, hand, p => .275 - p[1]), k: .045, f: o.ff ?? .022 });
  }
  t.ball(...SIT.map(b => b.slice())); return t;
}
// lying down like a loaf of bread, seen from the side a little (yaw)
function loaf(o) {
  const t = new Toy(o.cloths), hr = o.hr ?? .245; t.head = [0, .47, .3]; t.hr = hr; t.yaw = o.yaw ?? .8;
  t.limb([0, .235, -.4], [0, .25, .12], .225, .235, { c: o.back ?? 0, f: o.f, k: .07 });
  t.limb([-.03, .47, .3], [.03, .47, .32], hr, hr, { c: o.face ?? 0, s: o.hs ?? [1.08, .94, .95], k: .05, f: o.fh ?? o.f });
  for (const s of [1, -1]) { t.limb([s * .13, .1, .2], [s * .135, .075, .47], .085, .075, { c: o.paw ?? 0, k: .04, f: .02 }); t.limb([s * .17, .13, -.33], [s * .2, .075, -.2], .12, .075, { c: o.haunch ?? o.back ?? 0, k: .06, f: .025 }); }
  t.ball([0, .47, .3, .25, .5], [0, .235, .1, .235, .7], [0, .235, -.18, .225, .7], [0, .235, -.42, .225, .6]); return t;
}
const earsUp = (t, x, y, l, r, o = {}) => { for (const s of [1, -1]) { const a = [s * x, t.head[1] + y, t.head[2] - .03], out = o.out ?? .3, b = [a[0] + s * l * out, a[1] + l, a[2] - (o.back ?? .03)]; t.limb(a, b, r, o.tip ?? .022, { s: [1, 1, .55], k: .03, f: .012, c: o.inner == null ? o.c ?? 0 : p => { const h = (p[1] - a[1]) / l, mid = a[0] + (b[0] - a[0]) * h, w = r * (1 - h * .82) * .62, v = clamp(Math.min(w - Math.abs(p[0] - mid), .012 + (p[2] - a[2]) * 2, (p[1] - a[1] + r * .4) * 1), -.05, .05), tip = o.tipc == null ? -1 : clamp((h - .55) * l, -.05, .05); return [[o.c ?? 0, Math.min(-v, tip > -1 ? -tip : .05)], [o.inner, v], ...(tip > -1 ? [[o.tipc, Math.min(tip, -v)]] : [])]; } }); t.ball([a[0] * .5 + b[0] * .5, a[1] * .45 + b[1] * .55, a[2], r * .82, .16]); } };
// nose, mouth and cheeks, in the head's own measures; everything is laid on the cloth afterwards
function smile(t, y, nose, o = {}) {
  t.bits.push({ x: 0, y, r: nose.r, s: nose.s ?? [1.25, .85, .7], col: nose.col, sink: .35 });
  const m = o.w ?? .055, d = o.d ?? .05, y0 = y - nose.r * .6; if (!o.none) t.threads.push([[0, y0], [0, y0 - d * .62]], [[-m, y0 - d * .55], [-m * .82, y0 - d * .95], [-m * .4, y0 - d * 1.02], [0, y0 - d * .62], [m * .4, y0 - d * 1.02], [m * .82, y0 - d * .95], [m, y0 - d * .55]]);
  if (o.blush !== 0) t.blush.push([(o.bx ?? .17), y - .02], [-(o.bx ?? .17), y - .02]);
}
const muzzle = (t, y, z, r, c, o = {}) => { const h = t.head; t.pair([.042 * (o.w ?? 1), h[1] + y, h[2] + z], [.05 * (o.w ?? 1), h[1] + y - .005, h[2] + z + .03], r, r * .94, { c, k: .03, f: .014 }); t.limb([0, h[1] + y - r * .45, h[2] + z - .01], [0, h[1] + y - r * .5, h[2] + z + .012], r * .8, r * .72, { c, k: .03, f: .012 }); };
const scarf = (t, y, r, th, c) => { const n = 14; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, P = u => [Math.sin(u) * r, y - Math.cos(u) * .02, Math.cos(u) * r * .92]; t.limb(P(a), P(b), th, th, { c: typeof c === 'function' ? c(i) : c, k: .012, f: .004, s: null, hard: 1 }); } };
const bow = (t, y, z, c, m = 1) => { t.pair([.02, y, z], [.095 * m, y + .012, z - .01], .022, .048 * m, { c, k: .012, f: .004, s: [1, 1, .6] }); t.limb([0, y, z + .012], [0, y - .004, z + .012], .028, .026, { c, k: .008, f: .004 }); };

/* ---------- the twelve ---------- */
export const TOYS = {
  larry() {
    const band = p => Math.sin(p[1] * 34 + Math.abs(p[0]) * 9 + 1) * .03 - .006;
    const t = sitter({ cloths: ['#A8927C', '#5F4E44', '#FBF5EE', '#EDB3AC', '#3E6C9A'], chest: 2, foot: 2, sole: 3, f: .028, fh: .024,
      face: p => { const h = [p[0], p[1] - .69, p[2] - .05], w = clamp(.05 + (-h[1] - .035) * .9 - Math.abs(h[0]) * .52 + (h[2] - .17) * .5, -.05, .05), m = h[1] > .1 ? Math.sin(Math.abs(h[0]) * 66 + 1.7) * .03 - .004 : Math.abs(h[0]) > .15 ? Math.sin(h[1] * 52 + Math.abs(h[0]) * 12) * .028 - .008 : -.05; return [[0, Math.min(-w, -m)], [1, Math.min(-w, m)], [2, w]]; } });
    const L = t.L[0], old = L.c; L.c = p => { const o = old(p), w = o[1][1], m = band(p); return [[0, Math.min(-w, -m)], [1, Math.min(-w, m)], [2, w]]; };
    earsUp(t, .16, .17, .17, .092, { inner: 3 }); muzzle(t, -.065, .2, .062, 2); smile(t, .652, { r: .022, col: '#E58F8C' }, { w: .05 });
    const s = p => { const m = Math.sin(hyp(p[0] - .1, p[1]) * 40) * .03; return p[1] > .47 ? [[2, .02]] : [[0, -m], [1, m]]; };
    t.limb([.12, .12, -.16], [.4, .1, -.1], .07, .07, { c: s }).limb([.4, .1, -.1], [.47, .3, -.06], .07, .066, { c: s }).limb([.47, .3, -.06], [.42, .48, -.05], .066, .05, { c: s });
    t.ball([.45, .22, -.05, .09, .12], [.43, .45, -.05, .065, .07]); scarf(t, .475, .182, .026, 4); t.bits.push({ x: 0, y: .43, r: .034, s: [1, 1, 1], col: '#E9B84C', sink: .0 });
    t.eye(.105, .715, .041, '#B9C46A', .62).eye(-.105, .715, .041, '#B9C46A', .62); t.whisk = [.115, .64]; return t;
  },
  pudding() {
    const t = sitter({ cloths: ['#E8C79E', '#574846', '#F1998E', '#F6DFC2'], chest: 3, sole: 1, f: .016, fh: .014, hs: [1.13, .92, .95], face: p => { const v = clamp(.142 - hyp(p[0] * .82, (p[1] - .625) * 1.05) + (p[2] - .24) * .25, -.05, .05); return [[0, -v], [1, v]]; } });
    t.pair([.17, .885, .1], [.262, .775, .185], .062, .07, { c: 1, s: [1, 1, .6], k: .015, f: .01 }); t.ball([.25, .81, .05, .06, .15], [-.25, .81, .05, .06, .15]);
    muzzle(t, -.075, .19, .072, 1, { w: 1.25 }); smile(t, .665, { r: .027, col: '#2C2224', s: [1.35, .8, .7] }, { w: .07, d: .055, bx: .2 });
    t.threads.push([[-.065, .83], [-.03, .812], [0, .82], [.03, .812], [.065, .83]], [[-.045, .795], [0, .782], [.045, .795]]);
    const P = u => [.2 + Math.cos(u) * .062, .3 + Math.sin(u) * .062, -.2]; for (let i = 0; i < 6; i++) t.limb(P(-2.4 + i * .8), P(-2.4 + (i + 1) * .8), .042, .04, { k: .02 });
    t.ball([.24, .3, -.15, .09, .3]); bow(t, .455, .205, 2, 1.15); t.eye(.125, .705, .05, '#4A2A20', .72).eye(-.125, .705, .05, '#4A2A20', .72); return t;
  },
  raven() {
    const t = new Toy(['#4B4763', '#37334C', '#8A8599', '#6C6794', '#E06A5C']); t.yaw = .5; t.head = [0, .68, .07]; t.hr = .235;
    t.limb([0, .29, -.06], [0, .44, 0], .275, .2, { f: .034, c: either(0, 3, p => .13 - hyp(p[0], (p[1] - .3) * .7) + (p[2] - .12) * .4) }).limb([0, .68, .05], [0, .69, .08], .232, .228, { f: .026, s: [1.04, .97, 1] });
    t.limb([0, .66, .24], [0, .618, .53], .1, .026, { c: 2, s: [.82, 1, 1], k: .012, f: .004 }).limb([0, .61, .24], [0, .6, .42], .066, .02, { c: 1, s: [.9, 1, 1], k: .008, f: .004 });
    t.pair([.235, .42, -.02], [.3, .16, -.17], .105, .05, { c: either(1, 0, p => Math.sin(p[1] * 46 - Math.abs(p[2]) * 10) * .03 - .012), s: [.5, 1, 1.05], k: .02, f: .02 });
    t.limb([0, .2, -.3], [0, .1, -.55], .12, .1, { c: 1, s: [1.05, .45, 1], k: .04, f: .02 });
    for (const s of [1, -1]) { for (const a of [-.45, 0, .45]) t.limb([s * .12, .035, .1], [s * .12 + Math.sin(a) * .13, .03, .1 + Math.cos(a) * .16], .034, .03, { c: 2, k: .015, f: .004 }); }
    for (const [x, z, h] of [[0, .04, .1], [.035, .0, .075], [-.035, 0, .075]]) t.limb([x, .88, z], [x * 1.9, .88 + h, z - .06], .035, .012, { k: .02, f: .02 });
    t.pair([.12, .1, .06], [.12, .07, .08], .04, .04, { c: 4, k: .01, f: .004 }); t.ball([0, .69, .06, .235, .5], [0, .3, -.03, .28, .7], [0, .13, -.45, .1, .2], [0, .63, .4, .055, .3], [.13, .06, .15, .07, .5], [-.13, .06, .15, .07, .5]);
    t.eye(.112, .73, .036, '#F3E3C0', .7).eye(-.112, .73, .036, '#F3E3C0', .7); t.blush.push([.16, .66], [-.16, .66]); return t;
  },
  crumpet() {
    const t = loaf({ cloths: ['#DE9250', '#FCF6EE', '#F0B2A6', '#6C98B8'], yaw: -.78, f: .03, fh: .022, paw: 1, haunch: 0, back: either(0, 1, p => p[2] * .8 - .07 + Math.max(0, .13 - p[1]) * 1.4),
      face: p => { const h = [p[0], p[1] - .47, p[2] - .3], v = clamp(Math.max(.028 - Math.abs(h[0]) + Math.max(0, .06 - h[1]) * .25, .125 - hyp(h[0] * .85, h[1] + .1)) + (h[2] - .16) * .3, -.05, .05); return [[0, -v], [1, v]]; } });
    earsUp(t, .15, .15, .29, .105, { inner: 2, out: .26, tip: .03 }); muzzle(t, -.06, .19, .068, 1); smile(t, .435, { r: .03, col: '#33262A' }, { w: .062, d: .06 }); t.bits.push({ x: 0, y: .333, r: .03, s: [.85, 1.15, .5], col: '#EF8F92', sink: .3 });
    t.limb([0, .32, -.62], [0, .34, -.68], .075, .06, { c: 1, f: .034 }); t.ball([0, .3, -.62, .09, .3]); scarf(t, .33, .17, .028, 3); t.L.slice(-14).forEach(l => { for (const e of ['a', 'b']) l[e] = [l[e][0], l[e][1] + l[e][2] * -.35, l[e][2] + .2]; });
    t.eye(.1, .505, .038, '#40281E', .85).eye(-.1, .505, .038, '#40281E', .85); return t;
  },
  pelican() {
    const t = new Toy(['#FBF3EC', '#F3B14E', '#5B5568', '#F7C9BC', '#EE8C5A']); t.yaw = .82; t.head = [0, .83, .0]; t.hr = .15;
    t.limb([0, .27, -.12], [0, .33, .06], .24, .215, { f: .034, c: either(0, 3, p => .09 - hyp(p[0], (p[1] - .36) * .8) + (p[2] - .19) * .3) }).limb([0, .36, .1], [0, .58, .0], .15, .095, { f: .026 }).limb([0, .58, .0], [0, .82, -.0], .095, .1, { f: .024 });
    t.limb([0, .83, -.0], [0, .835, .03], .15, .145, { f: .022 });
    t.limb([0, .815, .12], [0, .7, .66], .066, .042, { c: 1, s: [1.2, .66, 1], k: .01, f: .004 }).limb([0, .74, .13], [0, .655, .57], .07, .03, { c: 4, k: .03, f: .004 }).limb([0, .66, .16], [0, .63, .36], .1, .065, { c: 4, s: [.85, 1, 1], k: .06, f: .004 });
    t.pair([.2, .4, .02], [.24, .23, -.3], .11, .055, { c: either(0, 2, p => -.16 - p[2]), s: [.5, 1, 1], k: .02, f: .024 }); t.limb([0, .27, -.32], [0, .28, -.45], .1, .05, { c: 0, s: [1.1, .6, 1], f: .03 });
    for (const s of [1, -1]) { t.limb([s * .11, .1, .06], [s * .115, .04, .09], .036, .036, { c: 1, f: .004, k: .02 }); for (const a of [-.42, 0, .42]) t.limb([s * .115, .032, .07], [s * .115 + Math.sin(a) * .15, .026, .07 + Math.cos(a) * .19], .034, .026, { c: 1, k: .05, f: .004 }); }
    for (const [x, h] of [[0, .09], [.03, .06], [-.03, .06]]) t.limb([x, .95, -.06], [x * 1.6, .95 + h, -.13], .03, .01, { c: 0, k: .02, f: .024 });
    t.ball([0, .83, 0, .155, .4], [0, .6, .02, .11, .35], [0, .3, .05, .235, .7], [0, .29, -.18, .23, .7], [0, .72, .26, .1, .35], [0, .69, .55, .055, .25], [0, .06, .15, .085, .5]);
    t.eye(.078, .865, .03, '#3E2B2A', .9).eye(-.078, .865, .03, '#3E2B2A', .9); t.blush.push([.115, .8], [-.115, .8]); return t;
  },
  romeo() {
    const t = sitter({ cloths: ['#E07B3C', '#FFF6EC', '#4B3638', '#F0B0A0'], chest: 1, foot: 2, sole: 3, f: .032, fh: .024, face: p => { const h = [Math.abs(p[0]), p[1] - .69], v = clamp((-h[1] - .015) * .8 + (h[0] - .07) * .42 + .012, -.05, .05); return [[0, -v], [1, v]]; } });
    earsUp(t, .165, .16, .24, .1, { inner: 3, out: .22, tipc: 2 }); t.limb([0, .635, .22], [0, .622, .335], .092, .05, { c: either(0, 1, p => .645 - p[1]), k: .05, f: .014 }); smile(t, .636, { r: .028, col: '#2B2024', s: [1.15, .9, .9] }, { w: .05, d: .05, bx: .165 });
    const c = p => { const v = clamp((p[1] - .47) * 1, -.05, .05); return [[0, -v], [1, v]]; }; t.limb([-.12, .13, -.18], [-.36, .14, -.14], .07, .115, { c, f: .045 }).limb([-.36, .14, -.14], [-.46, .36, -.1], .115, .12, { c, f: .05 }).limb([-.46, .36, -.1], [-.4, .6, -.08], .12, .03, { c, f: .045 });
    t.ball([-.42, .22, -.05, .14, .14], [-.45, .42, -.05, .115, .08]); t.eye(.105, .7, .036, '#5A3318', .8).eye(-.105, .7, .036, '#5A3318', .8); return t;
  },
  sheep() {
    const t = new Toy(['#F8EFE2', '#6E5A5C', '#F0B2A6', '#5E8FA8', '#E9B84C']); t.yaw = .5; t.head = [0, .5, .3]; t.hr = .2; t.wool = 1;
    t.limb([0, .38, -.24], [0, .39, .06], .285, .28, { f: .045, k: .08 }); const r = (i, n) => i / n * 6.2832; for (let i = 0; i < 15; i++) { const a = r(i, 15) * 3.1, u = i / 15 * 2 - 1, q = Math.sqrt(1 - u * u); t.limb([Math.cos(a) * q * .23, .38 + Math.sin(a) * q * .2, -.09 + u * .32], [Math.cos(a) * q * .25, .38 + Math.sin(a) * q * .215, -.09 + u * .33], .105, .1, { f: .045, k: .05 }); }
    t.limb([0, .52, .3], [0, .44, .42], .165, .125, { c: 1, k: .03, f: .01, s: [1, 1, .95] }); for (const [x, y, z, q] of [[0, .69, .27, .115], [.1, .66, .23, .1], [-.1, .66, .23, .1], [0, .63, .36, .075]]) t.limb([x, y, z], [x, y + .01, z], q, q, { f: .04, k: .03 });
    t.pair([.15, .54, .27], [.31, .49, .25], .05, .058, { c: either(1, 2, p => .035 - Math.abs(p[1] - .51) + (p[2] - .27)), s: [1, 1, .55], k: .02, f: .008 }); t.ball([.27, .5, .26, .055, .14], [-.27, .5, .26, .055, .14]);
    for (const [x, z] of [[.15, .12], [-.15, .12], [.15, -.28], [-.15, -.28]]) t.limb([x, .16, z], [x, .06, z + .02], .068, .062, { c: 1, k: .03, f: .008 });
    scarf(t, .4, .17, .022, 3); t.L.slice(-14).forEach(l => { for (const e of ['a', 'b']) l[e] = [l[e][0], l[e][1] - l[e][2] * .3 - .02, l[e][2] + .19]; }); t.bits.push({ x: 0, y: .285, r: .04, s: [1, 1.05, 1], col: '#E9B84C', sink: .1 });
    smile(t, .452, { r: .02, col: '#3A2B30', s: [1.3, .7, .6] }, { w: .036, d: .035, bx: .1 }); t.ball([0, .57, .3, .19, .5], [0, .4, .05, .3, .7], [0, .39, -.24, .3, .7], [0, .08, .12, .1, .6], [0, .08, -.26, .1, .6]); t.eye(.082, .545, .032, '#2B1E22', 1).eye(-.082, .545, .032, '#2B1E22', 1); return t;
  },
  willow() {
    const t = sitter({ cloths: ['#A39CAE', '#F4EAE2', '#514859', '#EBB3AE', '#EE8A7C'], chest: 1, foot: 2, sole: 3, f: .026, fh: .02, hs: [1, 1, .98], hr: .245 });
    t.limb([0, .62, .17], [0, .585, .3], .15, .135, { c: either(0, 1, p => (p[2] - .235) + (.62 - p[1]) * .25), k: .05, f: .014, s: [1.08, .92, 1] }); earsUp(t, .12, .18, .36, .075, { inner: 3, out: .34, tip: .035, tipc: 2 }); t.ball([.26, 1.17, 0, .05, .06], [-.26, 1.17, 0, .05, .06]);
    for (let i = 0; i < 5; i++) t.limb([(i - 2) * .022, .93 - Math.abs(i - 2) * .012, .1 - i % 2 * .05], [(i - 2) * .06, .9, .21], .04, .018, { c: 2, k: .02, f: .034 });
    for (let i = 0; i < 4; i++) t.limb([0, .9 - i * .13, -.12 - i * .05], [0, .88 - i * .13, -.2 - i * .04], .05, .04, { c: 2, k: .03, f: .034 });
    t.bits.push({ x: .05, y: .635, r: .017, s: [.8, 1.1, .5], col: '#6B5A66', sink: .5 }, { x: -.05, y: .635, r: .017, s: [.8, 1.1, .5], col: '#6B5A66', sink: .5 }); t.threads.push([[-.075, .55], [-.04, .527], [0, .52], [.04, .527], [.075, .55]]); t.blush.push([.17, .66], [-.17, .66]);
    t.limb([-.1, .14, -.2], [-.36, .08, -.14], .035, .03, { k: .03 }).limb([-.36, .08, -.14], [-.44, .1, -.1], .055, .035, { c: 2, f: .04, k: .02 }); bow(t, .45, .2, 4, 1); t.eye(.115, .735, .04, '#3A2A2C', 1).eye(-.115, .735, .04, '#3A2A2C', 1); return t;
  },
  foxglove() {
    const pt = '#8E6F9E', t = loaf({ cloths: ['#F6E9E2', pt, '#F0B4B4', '#D8709C'], yaw: .72, f: .03, fh: .024, paw: either(0, 1, p => (p[2] - .4) * 1.2), face: p => { const h = [p[0], p[1] - .47, p[2] - .3], v = clamp(.105 - hyp(h[0] * .95, h[1] + .055) + (h[2] - .18) * .3, -.05, .05); return [[0, -v], [1, v]]; } });
    earsUp(t, .15, .155, .17, .088, { c: 1, inner: 2 }); muzzle(t, -.065, .19, .058, 1); smile(t, .422, { r: .021, col: '#F2A0A8' }, { w: .046, d: .046, bx: .17 });
    const c = either(0, 1, p => p[2] + .28 + Math.abs(p[0]) * .3); t.limb([.05, .1, -.6], [.3, .075, -.45], .07, .068, { c: 0 }).limb([.3, .075, -.45], [.35, .07, -.12], .068, .062, { c }).limb([.35, .07, -.12], [.27, .07, .06], .062, .045, { c: 1 }); t.ball([.32, .075, -.25, .075, .25]);
    bow(t, .285, .47, 3, 1.05); t.eye(.098, .5, .041, '#7FB6C9', .6).eye(-.098, .5, .041, '#7FB6C9', .6); t.whisk = [.11, .405]; return t;
  },
  vida() {
    const t = sitter({ cloths: ['#F4EDE8', '#4A4150', '#B9ACB6', '#2F4672', '#D9B45A'], foot: 1, sole: 2, f: .018, fh: .016, hs: [.98, 1, .96], hr: .235, hy: .72 });
    t.limb([0, .66, .16], [0, .575, .32], .142, .125, { c: either(0, 2, p => (p[2] - .3) + (.6 - p[1]) * .4), k: .06, f: .012, s: [1.02, .96, 1] }); earsUp(t, .12, .17, .19, .07, { inner: 2, out: .16, tip: .024 });
    for (let i = 0; i < 4; i++) t.limb([.02 - i * .012, .95, .06 + i * .015], [-.07 + i * .05, .83 - (i % 2) * .02, .255], .05, .022, { c: 1, k: .02, f: .034 });
    for (let i = 0; i < 6; i++) { const y = .92 - i * .085; t.limb([-.05, y, -.13], [-.23 - Math.sin(i * .6) * .04, y - .1, -.03], .06, .036, { c: 1, k: .03, f: .036 }); }
    t.bits.push({ x: .052, y: .615, r: .017, s: [.8, 1.15, .5], col: '#7A6874', sink: .5 }, { x: -.052, y: .615, r: .017, s: [.8, 1.15, .5], col: '#7A6874', sink: .5 }); t.threads.push([[-.07, .535], [-.035, .513], [0, .507], [.035, .513], [.07, .535]]); t.blush.push([.155, .69], [-.155, .69]);
    t.limb([.1, .16, -.2], [.32, .22, -.17], .05, .08, { c: 1, f: .05 }).limb([.32, .22, -.17], [.44, .06, -.1], .08, .045, { c: 1, f: .05 }); t.ball([.36, .15, -.1, .11, .1]); scarf(t, .455, .185, .036, i => 3); scarf(t, .492, .176, .012, 4); t.eye(.118, .765, .041, '#33242A', 1).eye(-.118, .765, .041, '#33242A', 1); return t;
  },
  billy() {
    const t = sitter({ cloths: ['#C98F5C', '#FBF1E4', '#A08468', '#EBB0A2', '#23406E', '#A9D3DE'], chest: 1, foot: 2, sole: 3, f: .03, fh: .02, hr: .24, hs: [1, 1, .97], face: p => { const v = clamp(.034 - Math.abs(p[0]) + (p[2] - .2) * .2, -.05, .05); return [[0, -v], [1, v]]; } });
    t.limb([0, .625, .17], [0, .59, .29], .128, .108, { c: 1, k: .05, f: .012, s: [1.05, .92, 1] }); t.pair([.21, .73, .0], [.4, .68, .02], .058, .036, { c: either(0, 3, p => .032 - Math.abs(p[1] - (.73 - (Math.abs(p[0]) - .21) * .26)) + (p[2] - .015)), s: [1, 1, .55], k: .02, f: .01 }); t.ball([.34, .69, .01, .055, .12], [-.34, .69, .01, .055, .12]);
    for (const s of [1, -1]) { const H = [[.075, .9, .02], [.115, 1.02, 0], [.17, 1.11, -.05], [.235, 1.14, -.11]]; for (let i = 0; i < 3; i++) t.limb(mirror(s)(H[i]), mirror(s)(H[i + 1]), .046 - i * .011, .035 - i * .011, { c: 2, k: .01, f: .004 }); t.ball([s * .12, 1.03, 0, .05, .4]); }
    for (const x of [-.02, .02, 0]) t.limb([x, .5, .27], [x * .5, .4 - Math.abs(x), .3], .036, .012, { c: 1, k: .02, f: .03 }); for (let i = 0; i < 3; i++) t.limb([(i - 1) * .03, .94, .06], [(i - 1) * .06, .88, .22], .036, .016, { c: 1, k: .02, f: .034 });
    smile(t, .632, { r: .022, col: '#8A5A58', s: [1.4, .7, .6] }, { w: .045, d: .045, bx: .165 }); scarf(t, .455, .19, .036, i => 4 + (i >> 1) % 2); t.limb([.12, .43, .17], [.15, .22, .24], .042, .046, { c: p => { const m = Math.sin(p[1] * 52) * .03; return [[4, -m], [5, m]]; }, s: [1, 1, .5], k: .01, f: .004 });
    t.eye(.115, .735, .038, '#D9A640', .62).eye(-.115, .735, .038, '#D9A640', .62); return t;
  },
  viola() {
    const t = sitter({ cloths: ['#FFFBF6', '#C3C0D2', '#F2B7B0', '#A98BE0'], foot: 0, sole: 2, f: .046, fh: .03, ff: .028, face: p => { const h = [Math.abs(p[0]), p[1] - .69, p[2] - .05], v = clamp(h[1] - .085 - .1 * smooth(.07, 0, h[0]) * 0 + (h[0] < .035 ? -(.035 - h[0]) * 2.4 : 0) + Math.min(0, .06 - Math.abs(h[0] - .105)) * -.3 - Math.max(0, h[2]) * .12, -.05, .05); return [[0, -v], [1, v]]; } });
    earsUp(t, .16, .165, .2, .092, { c: 1, inner: 2, out: .16 }); muzzle(t, -.06, .205, .07, 0); smile(t, .656, { r: .031, col: '#3A3038' }, { w: .064, d: .06, bx: .185 }); t.bits.push({ x: 0, y: .55, r: .032, s: [.85, 1.2, .5], col: '#F08C94', sink: .3 });
    const c = either(0, 1, p => -.12 - p[2]); t.limb([.12, .14, -.18], [.36, .2, -.16], .075, .12, { c, f: .055 }).limb([.36, .2, -.16], [.46, .44, -.12], .12, .125, { c, f: .06 }).limb([.46, .44, -.12], [.34, .6, -.12], .125, .06, { c, f: .055 }); t.ball([.41, .27, -.05, .13, .14], [.45, .48, -.05, .115, .08]);
    bow(t, .452, .215, 3, 1.1); t.eye(.108, .705, .042, '#7FC4F0', .5).eye(-.108, .705, .042, '#7FC4F0', .5); return t;
  },
};
function smooth(a, b, v) { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }

/* ---------- from limbs to a skin ---------- */
function reach(p, l) {
  let x = p[0], y = p[1], z = p[2], a = l.a, b = l.b, k = 1;
  if (l.s) { const s = l.s; k = Math.min(s[0], s[1], s[2]); const cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2, cz = (a[2] + b[2]) / 2; x = cx + (x - cx) / s[0]; y = cy + (y - cy) / s[1]; z = cz + (z - cz) / s[2]; }
  const px = x - a[0], py = y - a[1], pz = z - a[2], bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], h = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz || 1));
  return (hyp(px - bx * h, py - by * h, pz - bz * h) - l.ra - (l.rb - l.ra) * h) * k;
}
// size: how fine the grid is; puff: stuffed fuller by so much all round; bare: the cloth body alone; pile: how much of the fur's length is left
export function toy(id, { size = CELL, puff = 0, bare = false, pile = 1 } = {}) {
  const t = TOYS[id](), L = t.L, f = p => { let d = 9; for (const l of L) { const q = reach(p, l) - (l.p || 0), k = l.k, e = Math.abs(d - q); d = Math.min(d, q); if (e < k) { const h = 1 - e / k; d -= h * h * k * .25; } } return d; };
  if (puff) { for (const l of L) { l.p = puff * clamp((l.ra + l.rb) / 2 / .15, .12, 1) * (l.s ? Math.min(...l.s) : 1); if (l.k > .02) l.k *= 1.4; } for (const b of t.balls) b[3] += puff * .9; } if (bare) { for (const l of L) { l.ra = Math.max(l.ra, .036); l.rb = Math.max(l.rb, .036); if (l.s) l.s = [l.s[0], l.s[1], Math.max(.95, l.s[2])]; if (Math.min(l.ra, l.rb) < .1) l.p = .02; } t.eyes = []; t.bits = []; t.threads = []; t.whisk = null; }
  const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const l of L) for (const [p, r] of [[l.a, l.ra], [l.b, l.rb]]) for (let i = 0; i < 3; i++) { const w = r * Math.max(1, l.s ? l.s[i] : 1) * 1.15 + .05 + puff; lo[i] = Math.min(lo[i], p[i] - w); hi[i] = Math.max(hi[i], p[i] + w); }
  const s = size, N = lo.map((v, i) => Math.ceil((hi[i] - v) / s / 4) * 4 + 1), nx = N[0], nxy = N[0] * N[1], g = new Float32Array(nxy * N[2]).fill(1), at = (x, y, z) => x + nx * y + nxy * z;
  // the grid is only worked out near the skin: a block of cells whose middle is far from it is skipped
  const far = s * 4 * .87 + .03 + puff;
  for (let z = 0; z < N[2]; z += 4) for (let y = 0; y < N[1]; y += 4) for (let x = 0; x < N[0]; x += 4) {
    const m = f([lo[0] + (x + 1.5) * s, lo[1] + (y + 1.5) * s, lo[2] + (z + 1.5) * s]), all = Math.abs(m) * 1 < far * 1.25;
    for (let c = z; c < Math.min(z + 4, N[2]); c++) for (let b = y; b < Math.min(y + 4, N[1]); b++) for (let a = x; a < Math.min(x + 4, N[0]); a++) g[at(a, b, c)] = all ? f([lo[0] + a * s, lo[1] + b * s, lo[2] + c * s]) : m;
  }
  const cell = new Int32Array(g.length).fill(-1), P = [], I = [], EDGE = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], c = new Float32Array(8);
  for (let z = 0; z < N[2] - 1; z++) for (let y = 0; y < N[1] - 1; y++) for (let x = 0; x < N[0] - 1; x++) {
    let inn = 0; for (let k = 0; k < 8; k++) { c[k] = g[at(x + (k & 1), y + (k >> 1 & 1), z + (k >> 2))]; if (c[k] < 0) inn++; } if (!inn || inn === 8) continue;
    let n = 0; const q = [0, 0, 0]; for (const [a, b] of EDGE) if (c[a] < 0 !== c[b] < 0) { const u = c[a] / (c[a] - c[b]); for (let i = 0; i < 3; i++) q[i] += (a >> i & 1) + ((b >> i & 1) - (a >> i & 1)) * u; n++; }
    cell[at(x, y, z)] = P.length; P.push([lo[0] + (x + q[0] / n) * s, lo[1] + (y + q[1] / n) * s, lo[2] + (z + q[2] / n) * s]);
  }
  for (let z = 1; z < N[2] - 1; z++) for (let y = 1; y < N[1] - 1; y++) for (let x = 1; x < N[0] - 1; x++) {
    const o = g[at(x, y, z)] < 0, Q = (a, b, d, e, flip) => { const k = [cell[a], cell[b], cell[d], cell[e]]; if (flip) k.reverse(); I.push(k[0], k[1], k[2], k[0], k[2], k[3]); };
    if (o !== g[at(x + 1, y, z)] < 0) Q(at(x, y - 1, z - 1), at(x, y, z - 1), at(x, y, z), at(x, y - 1, z), !o);
    if (o !== g[at(x, y + 1, z)] < 0) Q(at(x - 1, y, z - 1), at(x - 1, y, z), at(x, y, z), at(x, y, z - 1), !o);
    if (o !== g[at(x, y, z + 1)] < 0) Q(at(x - 1, y - 1, z), at(x, y - 1, z), at(x, y, z), at(x - 1, y, z), !o);
  }
  // each corner: which way is out, how sheltered it is, its cloths, its pile
  const out = { p: [], n: [], w: [], soft: [], fur: [], col: [] }, pal = t.cloths.map(rgb), e = s * .5;
  const normal = p => { const n = [0, 1, 2].map(i => { const a = p.slice(), b = p.slice(); a[i] += e; b[i] -= e; return f(a) - f(b); }), l = hyp(...n) || 1; return n.map(v => v / l); };
  for (const p of P) {
    if (puff) for (let i = 0; i < 3; i++) { const n = normal(p), d = clamp(f(p), -s * .4, s * .4); for (let j = 0; j < 3; j++) p[j] -= n[j] * d * .9; }   // onto the true skin: rounder on a coarse grid
    const n = normal(p), w = new Array(CLOTHS).fill(-.12); let near = 9, fur = .02, sum = 0, tot = 0;
    for (const l of L) { const d = reach(p, l); if (d > .2) continue; for (const [j, more] of typeof l.c === 'function' ? l.c(p, l) : [[l.c, .05]]) w[j] = Math.max(w[j], more - Math.max(0, d) - (l.hard ? 0 : 0)); if (d < near) near = d; const q = Math.exp(-Math.max(0, d) / .012); sum += q * (l.f ?? .024); tot += q; }
    if (tot > 0) fur = sum / tot;
    let ao = 0; for (const h of [.04, .09, .17]) ao += clamp(f(add(p, n.map(v => v * h))) / h, 0, 1); ao = .25 + .75 * ao / 3;
    let bl = 0; if (p[2] > t.head[2]) for (const [x, y] of t.blush) bl += Math.exp(-(((p[0] - x) / .045) ** 2 + ((p[1] - y) / .032) ** 2));
    const best = w.indexOf(Math.max(...w)); out.p.push(p); out.n.push(n); out.w.push(w); out.soft.push([ao, Math.min(1, bl)]); out.fur.push(fur); out.col.push(pal[best] || pal[0]);
  }
  // on the cloth: the first skin met when looking from the front at x, y
  const front = (x, y) => { let z = 1.2; for (let i = 0; i < 60; i++) { const d = f([x, y, z]); if (d < .001 || z < -1) break; z -= Math.max(.002, d * .8); } return [x, y, z]; };
  const hard = (p, n, c2) => { out.p.push(p); out.n.push(n); out.w.push(new Array(CLOTHS).fill(0)); out.soft.push([1, 0]); out.fur.push(-1); out.col.push(c2); };
  const ball = (m, r, sq, col, ax, S = 12, R = 8) => { const base = out.p.length; for (let j = 0; j <= R; j++) for (let i = 0; i <= S; i++) { const a = i / S * Math.PI * 2, b = j / R * Math.PI, n = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)]; const q = [n[0] / sq[0], n[1] / sq[1], n[2] / sq[2]], l = hyp(...q); hard([m[0] + n[0] * r * sq[0], m[1] + n[1] * r * sq[1], m[2] + n[2] * r * sq[2]], q.map(v => v / l), col(n, ax)); }
    for (let j = 0; j < R; j++) for (let i = 0; i < S; i++) { const a = base + j * (S + 1) + i, b = a + S + 1; I.push(a, a + 1, b, a + 1, b + 1, b); } };
  for (const y of t.eyes) { const m = front(y.x, y.y), n = normal(m), C = rgb(y.col), D = rgb('#1B1318'), W = rgb('#2A1C22'), ax = [n[0] * .55, n[1] * .4, 1].map((v, i, a) => v / hyp(...a)), q = add(m, n.map(v => -v * y.r * .28));
    ball(add(q, ax.map(v => -v * y.r * .3)), y.r * 1.2, [1, 1, .8], () => W, ax); ball(q, y.r, [1, 1, .95], (v, a) => { const k = v[0] * a[0] + v[1] * a[1] + v[2] * a[2], u = smooth(Math.cos(y.pupil * 1.15 + .12), Math.cos(y.pupil * 1.15 - .12), k); return C.map((h, i) => h * (.75 + .5 * clamp(.5 - v[1])) * (1 - u) + D[i] * u); }, ax, 18, 14); }
  for (const b of t.bits) { const m = front(b.x, b.y), n = normal(m), C = rgb(b.col); ball(add(m, n.map(v => v * b.r * (.35 - b.sink * .5))), b.r, b.s, () => C); }
  const line = (pts, r, col) => { const Q = []; for (let i = 0; i + 1 < pts.length; i++) for (let k = 0; k < 4; k++) Q.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k / 4, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k / 4]); Q.push(pts.at(-1)); const M = Q.map(q => { const m = front(...q); return add(m, normal(m).map(v => v * (r * .9 + .009))); }), base = out.p.length, C = rgb(col), S = 5;
    M.forEach((m, i) => { const a = M[Math.max(0, i - 1)], b = M[Math.min(M.length - 1, i + 1)], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hyp(...d) || 1, T = d.map(v => v / l), U = [T[1], -T[0], 0], ul = hyp(...U) || 1, u = U.map(v => v / ul), v = [T[1] * u[2] - T[2] * u[1], T[2] * u[0] - T[0] * u[2], T[0] * u[1] - T[1] * u[0]], end = i === 0 || i === M.length - 1 ? .35 : 1; for (let k = 0; k <= S; k++) { const g2 = k / S * 6.2832, n = u.map((h, j) => h * Math.cos(g2) + v[j] * Math.sin(g2)); hard(add(m, n.map(h => h * r * end)), n, C); } });
    for (let i = 0; i + 1 < M.length; i++) for (let k = 0; k < S; k++) { const a = base + i * (S + 1) + k, b = a + S + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } };
  for (const q of t.threads) line(q, .0075, '#4A3238');
  if (t.whisk) for (const m of [1, -1]) for (const [dx, dy] of [[0, .018], [.004, -.004], [0, -.026]]) { const m0 = front(m * (t.whisk[0] + dx) * .8, t.whisk[1] + dy), base = out.p.length, a = m0, b = [m0[0] + m * .15, m0[1] + dy * 1.6 + .006, m0[2] + .0]; for (const [q, r] of [[a, .0042], [b, .0012]]) for (let k = 0; k < 4; k++) { const an = k * Math.PI / 2, n = [0, Math.cos(an), Math.sin(an)]; hard([q[0], q[1] + n[1] * r, q[2] + n[2] * r], n, [.98, .95, .93]); } for (let k = 0; k < 4; k++) { const x = base + k, y = base + (k + 1) % 4; I.push(x, y, x + 4, y, y + 4, x + 4); } }
  // turn it a little if it should be seen from the side, put its weight in the middle
  const cy = Math.cos(t.yaw), sy = Math.sin(t.yaw), spin = v => [v[0] * cy + v[2] * sy, v[1], -v[0] * sy + v[2] * cy];
  let balls = t.balls.map(b => [...spin(b), b[3], b[4]]), M = 0, mx = 0, my = 0, mz = 0; for (const b of balls) { const m = b[3] * b[3]; M += m; mx += b[0] * m; my += b[1] * m; mz += b[2] * m; } mx /= M; my /= M; mz /= M;
  balls = balls.map(b => [b[0] - mx, b[1] - my, b[3], b[4]]); const V = out.p.map(p => { const q = spin(p); return [q[0] - mx, q[1] - my, q[2] - mz]; }), n = V.length, K = balls.length;
  const res = { id, n, wool: t.wool ? 1 : 0, balls, foot: my, cloths: pal.flat(), position: new Float32Array(n * 3), normal: new Int8Array(n * 3), wa: new Int8Array(n * 3), wb: new Int8Array(n * 3), col: new Uint8Array(n * 3), soft: new Uint8Array(n * 2), fur: new Int8Array(n), bi: new Uint8Array(n * 4), bw: new Uint8Array(n * 4), index: Uint16Array.from(I) };
  V.forEach((p, i) => { const N2 = spin(out.n[i]); for (let k = 0; k < 3; k++) { res.position[i * 3 + k] = p[k]; res.normal[i * 3 + k] = Math.round(clamp(N2[k], -1, 1) * 127); res.wa[i * 3 + k] = Math.round(clamp(out.w[i][k] / .12, -1, 1) * 127); res.wb[i * 3 + k] = Math.round(clamp(out.w[i][k + 3] / .12, -1, 1) * 127); res.col[i * 3 + k] = Math.round(clamp(out.col[i][k]) * 255); }
    res.soft[i * 2] = Math.round(out.soft[i][0] * 255); res.soft[i * 2 + 1] = Math.round(out.soft[i][1] * 255); res.fur[i] = out.fur[i] < 0 ? -1 : Math.round(Math.min(.06, out.fur[i]) * pile * 2000);
    // the skin follows the balls near it
    const W = balls.map((b, k) => [Math.exp(-(((p[0] - b[0]) ** 2 + (p[1] - b[1]) ** 2) / (b[2] * b[2] * .75))) + 1e-6, k]).sort((a, b) => b[0] - a[0]).slice(0, 4), T = W.reduce((a, b) => a + b[0], 0); for (let k = 0; k < 4; k++) { res.bi[i * 4 + k] = W[k] ? W[k][1] : 0; res.bw[i * 4 + k] = W[k] ? Math.round(W[k][0] / T * 255) : 0; } });
  return res;
}
