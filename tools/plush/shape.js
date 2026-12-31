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

/* ---------- the toys (which of them can still be found: src/content/plushies.js) ---------- */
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
  // Wallace: a mute swan, his neck in an S, wings a little raised, an orange bill with a black knob
  wallace() {
    const t = new Toy(['#FFFCF7', '#EE8A45', '#352D35', '#E9E1EA', '#6A6272', '#8FB9DE']); t.yaw = -.6; t.head = [0, .99, .16]; t.hr = .125;
    t.limb([0, .27, -.16], [0, .3, .1], .25, .215, { f: .034 }).limb([0, .36, -.36], [0, .47, -.52], .11, .03, { f: .034, s: [1.2, .7, 1], k: .05 });
    const N = [[0, .34, .2, .13], [0, .5, .315, .09], [0, .67, .235, .07], [0, .83, .1, .068], [0, .965, .1, .084]]; for (let i = 0; i < 4; i++) t.limb(N[i].slice(0, 3), N[i + 1].slice(0, 3), N[i][3], N[i + 1][3], { f: .024, k: .05 });
    const mask = p => clamp(Math.min(.022 - Math.abs(p[1] - .99) * .9 - Math.max(0, .285 - p[2]) * .5 - Math.max(0, Math.abs(p[0]) - .035) * .9, .05), -.05, .05);
    t.limb([0, .99, .15], [0, .98, .215], .134, .114, { f: .016, k: .03, c: either(0, 2, mask) });
    t.limb([0, .962, .3], [0, .88, .47], .046, .029, { c: 1, s: [1.15, .72, 1], k: .012, f: .004 }).limb([0, .998, .335], [0, .99, .352], .024, .021, { c: 2, k: .008, f: .004 }).limb([0, .872, .488], [0, .866, .494], .02, .018, { c: 2, k: .006, f: .004 });
    for (const s of [1, -1]) for (const [a, b, r, q] of [[[.19, .4, .06], [.22, .47, -.3], .13, .075], [[.18, .5, .0], [.2, .6, -.32], .1, .05], [[.16, .58, -.08], [.17, .71, -.33], .075, .03]]) t.limb(mirror(s)(a), mirror(s)(b), r, q, { c: either(0, 3, p => Math.sin((p[1] - p[2] * .32) * 48) * .03 - .016), s: [.5, 1, 1], k: .02, f: .026 });
    for (const s of [1, -1]) { t.limb([s * .11, .1, .08], [s * .115, .04, .11], .036, .036, { c: 4, f: .004, k: .02 }); for (const a of [-.42, 0, .42]) t.limb([s * .115, .032, .09], [s * .115 + Math.sin(a) * .14, .026, .09 + Math.cos(a) * .18], .034, .026, { c: 4, k: .05, f: .004 }); }
    t.ball([0, .985, .17, .135, .4], [0, .72, .22, .095, .35], [0, .5, .29, .11, .4], [0, .3, .06, .235, .7], [0, .29, -.18, .24, .7], [0, .52, -.37, .14, .25], [0, .92, .42, .045, .25], [0, .06, .17, .085, .5]);
    t.eye(.094, 1.038, .023, '#2B1E22', 1).eye(-.094, 1.038, .023, '#2B1E22', 1); t.blush.push([.095, .95], [-.095, .95]); return t;
  },

  // Winter: a brown llama, a neck as tall as herself, ears like two bananas, a mop of wool between them
  winter() {
    const t = new Toy(['#9A6646', '#C79A74', '#6A4433', '#EDB9A8', '#3F9C9A', '#F2C46B']); t.yaw = .22; t.head = [0, .965, .07]; t.hr = .185; t.wool = 0; const body = either(0, 1, p => .12 - hyp(p[0], (p[1] - .28) * .8) + (p[2] - .15) * .4);
    t.limb([0, .25, -.03], [0, .39, -.02], .272, .215, { f: .055, k: .07, c: body }).limb([0, .42, .0], [0, .86, .05], .142, .112, { f: .046, k: .1, c: either(0, 1, p => .05 - Math.abs(p[0]) + (p[2] - .13) * .5) });
    for (let i = 0; i < 9; i++) { const a = i * 2.4, u = .17 + i * .018; t.limb([Math.cos(a) * .2, u, Math.sin(a) * .19 - .03], [Math.cos(a) * .215, u, Math.sin(a) * .205 - .03], .095, .09, { f: .055, k: .05, c: body }); }
    t.limb([-.02, .965, .07], [.02, .965, .08], .178, .176, { c: 0, s: [1.02, .96, 1], k: .05, f: .024 }).limb([0, .935, .18], [0, .905, .305], .108, .084, { c: either(0, 1, p => (p[2] - .235) + (.93 - p[1]) * .3), k: .045, f: .012, s: [1.06, .9, 1] });
    for (const s of [1, -1]) { const E = [[.095, 1.09, .03], [.145, 1.22, .02], [.128, 1.335, .02]].map(mirror(s)), c = p => { const v = clamp(Math.min(.026 - Math.abs(p[0] - s * .132), (p[2] - .03) * 2, 1.3 - p[1]), -.05, .05); return [[2, -v], [3, v]]; }; t.limb(E[0], E[1], .045, .05, { s: [1, 1, .55], k: .02, f: .014, c }).limb(E[1], E[2], .05, .026, { s: [1, 1, .55], k: .02, f: .014, c }); t.ball([s * .135, 1.2, .02, .045, .14]); }
    for (const [x, y, z, q] of [[0, 1.13, .06, .085], [.055, 1.11, .11, .062], [-.055, 1.11, .11, .062], [0, 1.09, .17, .056], [0, 1.1, -.02, .08]]) t.limb([x, y, z], [x, y + .012, z], q, q, { c: 1, f: .055, k: .014 });
    for (const s of [1, -1]) { const F = [s * .25, .108, .33]; t.limb([s * .14, .13, .05], [s * .245, .106, .285], .112, .1, { c: p => { const v = clamp(.058 - hyp(p[0] - F[0], p[1] - F[1] - .002) + (p[2] - .345) * 2, -.05, .05), up = clamp((p[2] - .2) * 1.2, -.05, .05); return [[0, -up], [2, Math.min(up, -v)], [3, Math.min(up, v)]]; }, k: .05, f: .024 }); t.limb([s * .165, .4, .06], [s * .22, .22, .19], .07, .072, { c: either(0, 2, p => .255 - p[1]), k: .045, f: .026 }); }
    t.limb([0, .3, -.28], [0, .4, -.33], .08, .05, { f: .05 }); smile(t, .912, { r: .021, col: '#5A3630', s: [1.45, .75, .6] }, { w: .042, d: .04, bx: .135 });
    scarf(t, .575, .176, .036, i => () => [[i % 7 === 3 ? 5 : 4, .012]]); t.limb([.075, .56, .205], [.1, .37, .29], .043, .05, { c: p => { const m = Math.sin(p[1] * 60) * .012 - .005; return [[4, -.01 - m], [5, -.01 + m]]; }, s: [1, 1, .55], k: .006, f: .004 });
    t.ball([0, .97, .08, .19, .5], [0, .7, .03, .125, .5], [0, .3, -.02, .27, .7], [.23, .12, .16, .12, .45], [-.23, .12, .16, .12, .45]); t.eye(.092, .985, .037, '#2C1B18', 1).eye(-.092, .985, .037, '#2C1B18', 1); return t;
  },
  // Sefton: a black horse with a crooked white blaze and four white socks, in the scarlet and gold of his regiment
  sefton() {
    const blaze = p => clamp(Math.min(.04 + .013 * Math.sin(p[1] * 21 + 1) + Math.max(0, .7 - p[1]) * .12 - Math.abs(p[0] + .004 - .012 * Math.sin(p[1] * 15)), .915 - p[1]) + Math.min(0, p[2] - .14), -.05, .05);
    const t = sitter({ cloths: ['#4A4048', '#FAF4EC', '#2A2328', '#E3B3AA', '#B23A48', '#DDB252'], foot: 1, sole: 3, f: .018, fh: .015, ff: .018, hs: [.98, 1, .96], hr: .232, hy: .73, face: p => { const v = blaze(p); return [[0, -v], [1, v]]; } });
    t.limb([0, .66, .16], [0, .58, .325], .14, .118, { c: p => { const v = blaze(p), n = clamp((p[2] - .4) * .8 + (.585 - p[1]) * .5 - Math.abs(p[0]) * .12, -.05, .05); return [[0, Math.min(-v, -n)], [1, Math.min(v, -n)], [3, n]]; }, k: .06, f: .012, s: [1, .96, 1] });
    earsUp(t, .115, .18, .185, .068, { inner: 3, out: .14, tip: .022 });
    for (let i = 0; i < 4; i++) t.limb([.0 - i * .012, .975, .03 + i * .012], [-.06 - i * .032, .885 - i * .012, .2 - i * .012], .046, .018, { c: 2, k: .02, f: .034 });
    for (let i = 0; i < 6; i++) { const y = .93 - i * .085; t.limb([-.05, y, -.13], [-.235 - Math.sin(i * .6) * .045, y - .1, -.03], .06, .036, { c: 2, k: .03, f: .036 }); }
    for (const x of [.05, -.05]) t.bits.push({ x, y: .618, r: .016, s: [.8, 1.15, .5], col: '#6A4A50', sink: .5 }); t.threads.push([[-.066, .543], [-.034, .522], [0, .516], [.034, .522], [.066, .543]]); t.blush.push([.15, .69], [-.15, .69]);
    t.limb([.1, .16, -.2], [.32, .22, -.17], .05, .08, { c: 2, f: .05 }).limb([.32, .22, -.17], [.44, .06, -.1], .08, .045, { c: 2, f: .05 }); t.ball([.36, .15, -.1, .11, .1]); scarf(t, .452, .186, .036, 4); scarf(t, .492, .177, .013, 5); t.bits.push({ x: 0, y: .418, r: .03, s: [1, 1, .8], col: '#E9B84C', sink: 0 });
    t.eye(.116, .772, .042, '#7C4C2C', .74).eye(-.116, .772, .042, '#7C4C2C', .74); return t;
  },
  // Punch: a very small macaque with round pink ears, both arms round a plain orange orangutan
  punch() {
    const heart = p => { const x = Math.abs(p[0]), y = p[1] - .7; return clamp(Math.max(.082 - hyp(x - .07, y - .032), .096 - hyp(x * .95, y + .05)) + (p[2] - .2) * .4, -.05, .05); };
    const t = sitter({ cloths: ['#B7A48E', '#F6C6B4', '#EEE0CC', '#DD7B34', '#F3D3AE', '#8F7C69'], chest: 2, foot: 1, sole: 1, hand: 0, f: .042, fh: .036, ff: .02, hr: .258, hy: .71, hs: [1.1, .95, .96], face: p => { const v = heart(p), k = clamp((p[1] - .85) * .5 - Math.abs(p[0]) * .1 + .004, -.05, .05); return [[0, Math.min(-v, -k)], [1, v], [5, Math.min(k, -v)]]; } });
    t.L = t.L.filter(l => l.ra !== .078);   // his arms go round his toy instead
    for (const s of [1, -1]) { t.limb([s * .285, .755, .03], [s * .325, .765, .03], .088, .086, { s: [1, 1, .5], k: .012, f: .008, c: either(5, 1, p => Math.min(.066 - hyp(p[0] - s * .325, p[1] - .765), (p[2] - .02) * 2)) }); t.ball([s * .32, .76, .02, .08, .2]);
      t.limb([s * .175, .43, .03], [s * .255, .315, .2], .076, .068, { c: 0, k: .045, f: .03 }).limb([s * .255, .315, .2], [s * .1, .285, .385], .066, .05, { c: either(0, 1, p => .165 - Math.abs(p[0])), k: .02, f: .014 }); }
    t.limb([-.02, .66, .24], [.02, .66, .245], .078, .078, { c: 1, k: .05, f: .008, s: [1.12, .8, .9] }); for (const x of [.017, -.017]) t.bits.push({ x, y: .682, r: .0085, s: [1, .8, .5], col: '#B9776C', sink: .5 });
    t.threads.push([[-.05, .642], [-.025, .627], [0, .623], [.025, .627], [.05, .642]]); t.blush.push([.15, .665], [-.15, .665]);
    // the toy: a round head with a pale face, a tuft on top, long arms that hang over his
    const o = { c: 3, k: .02, f: .022 }; t.limb([0, .27, .29], [0, .36, .29], .098, .078, o).limb([0, .475, .315], [0, .48, .325], .092, .09, { ...o, c: either(3, 4, p => Math.max(.05 - hyp((p[0]) * .8, p[1] - .455), .031 - hyp(Math.abs(p[0]) - .03, p[1] - .497)) + Math.min(0, p[2] - .36)) }).limb([0, .56, .3], [.012, .592, .29], .024, .008, { ...o, f: .03 });
    for (const s of [1, -1]) t.limb([s * .06, .36, .31], [s * .15, .2, .4], .034, .03, { ...o, k: .012 }).limb([s * .05, .22, .32], [s * .085, .15, .42], .042, .038, { ...o, c: either(3, 4, p => p[2] - .435) });
    for (const x of [.031, -.031]) t.bits.push({ x, y: .497, r: .0125, s: [1, 1.1, .7], col: '#2B1E22', sink: .2 }); t.threads.push([[-.024, .447], [0, .437], [.024, .447]]);
    t.limb([0, .14, -.24], [.02, .16, -.32], .05, .035, { f: .034 }); t.eye(.086, .735, .043, '#4A2C22', .85).eye(-.086, .735, .043, '#4A2C22', .85); return t;
  },
  // The real one, after two photographs: she sits as a dog does, on straight forelegs; a long broad muzzle with a big liver nose and her tongue out,
  // small almond eyes of pale blue, tall ears edged with copper, a white ruff, a brown saddle and a white plume of a tail; in the ruff her tag, a bone
  'viola-husky'() {
    const t = new Toy(['#FFFCF8', '#80604F', '#A87F78', '#5A3838', '#E07F8A', '#DCC3AE']); t.yaw = -.3; t.head = [0, .8, .1]; t.hr = .25; t.grid = 1.03;
    const saddle = p => { const v = clamp((.075 - p[2]) * .9 + (p[1] - .24) * .35 + Math.sin(p[1] * 23 + p[2] * 11) * .012, -.05, .05); return [[0, -v], [1, v]]; };
    t.limb([0, .235, -.13], [0, .44, -.02], .245, .175, { c: saddle, f: .05 }).limb([0, .5, .06], [0, .36, .1], .2, .175, { f: .06, k: .07 });
    for (const s of [1, -1]) {
      t.limb([s * .2, .175, -.1], [s * .235, .145, .03], .145, .11, { c: p => { const v = clamp((p[1] - .19) * .8 - (p[2] + .02) * .5, -.05, .05); return [[0, -v], [1, v]]; }, f: .045 }).limb([s * .27, .06, .06], [s * .295, .056, .19], .07, .064, { k: .03, f: .022 });
      t.limb([s * .095, .36, .12], [s * .112, .09, .215], .086, .07, { k: .035, f: .03 }).limb([s * .112, .062, .235], [s * .116, .058, .3], .074, .07, { k: .03, f: .018 });
      for (const d of [-.022, .022]) t.threads.push([[s * .116 + d, .084], [s * .116 + d, .052]]);
      const tan = p => { const v = clamp((.055 - p[2]) * .7 + (Math.abs(p[0]) - .27) * .8 + (p[1] - .78) * .35, -.05, .05); return [[0, -v], [5, v]]; };
      t.limb([s * .13, .77, .07], [s * .27, .64, .035], .155, .075, { k: .06, f: .062, c: tan }).limb([s * .12, .66, .08], [s * .19, .545, .05], .12, .075, { k: .06, f: .062 });   // the ruff of her cheeks
      // tall ears, broad at the foot: white in front, dusky inside, copper along the outer edge and behind
      const A = [s * .165, .95, .06], B = [s * .245, 1.2, .03]; t.limb(A, B, .125, .012, { s: [1, 1, .5], k: .03, f: .022, c: p => { const h = clamp((p[1] - A[1]) / (B[1] - A[1])), w = .12 * (1 - h * .85), x = (p[0] - A[0] - (B[0] - A[0]) * h) * s, i = clamp(Math.min(w * .56 - Math.abs(x + .008), (p[2] - A[2]) * 2, .8 - h, (p[1] - .965) * 1.5), -.05, .05), e = clamp(Math.min(Math.max(x - w * .62, A[2] - .03 - p[2]), (p[1] - .985) * .8), -.05, .05); return [[0, Math.min(-i, -e)], [2, Math.min(i, -e)], [1, e]]; } });
      t.ball([s * .205, 1.08, .05, .085, .16]);
    }
    t.balls.unshift([0, .79, .1, .26, .5], [0, .28, -.03, .265, .7]);
    t.limb([-.03, .81, .07], [.03, .81, .1], .225, .225, { s: [1.1, .94, 1], k: .05, f: .034 });
    t.limb([0, .722, .24], [0, .706, .385], .122, .092, { k: .06, f: .02, s: [1.12, .88, 1] }).limb([0, .64, .22], [0, .628, .33], .075, .055, { k: .025, f: .018 });
    t.limb([0, .752, .462], [0, .748, .477], .042, .04, { c: 0, s: [1.3, .88, .8], k: .004, f: .02 }).limb([0, .64, .36], [0, .553, .395], .046, .048, { c: () => [[4, .03]], s: [1.1, 1, .45], k: .006, f: .002, slim: 1 }); t.bits.push({ x: 0, y: .752, r: .06, s: [1.28, .9, .6], col: '#5E3A38', sink: 1.2 }, { x: .026, y: .738, r: .013, s: [1.1, .8, .5], col: '#2E1A1C', sink: -2.6 }, { x: -.026, y: .738, r: .013, s: [1.1, .8, .5], col: '#2E1A1C', sink: -2.6 });
    t.threads.push([[0, .705], [0, .675]], [[-.112, .7], [-.098, .672], [-.068, .652], [-.032, .655], [0, .675], [.032, .655], [.068, .652], [.098, .672], [.112, .7]]);
    const T = p => { const v = clamp((.3 - p[1]) * .8, -.05, .05); return [[0, -v], [1, v]]; };
    t.limb([.08, .16, -.3], [.34, .24, -.27], .08, .1, { c: 1, f: .05 }).limb([.34, .24, -.27], [.455, .45, -.2], .1, .112, { c: T, f: .065 }).limb([.455, .45, -.2], [.415, .62, -.16], .112, .085, { c: 0, f: .065 }).limb([.415, .62, -.16], [.3, .68, -.13], .085, .035, { c: 0, f: .06 });
    for (const [x, y, r, q] of [[0, .405, .033, [1.4, .62, .5]], [-.046, .421, .022, [1, 1, .7]], [-.046, .389, .022, [1, 1, .7]], [.046, .421, .022, [1, 1, .7]], [.046, .389, .022, [1, 1, .7]]]) t.bits.push({ x, y, r, s: q, col: '#7E97B3', sink: -.4 });
    t.ball([.23, .13, .02, .15, .45], [-.23, .13, .02, .15, .45], [.4, .27, -.2, .12, .14], [.44, .49, -.15, .11, .08]);
    for (const s of [1, -1]) t.eyes.push({ x: s * .116, y: .84, r: .036, col: '#7FB4DD', pupil: .56, almond: s * .28 }); return t;
  },
  // Highland cattle: a long red coat, a fringe down to the nose, horns as wide as a door
  'hamish-dossan'() {
    const t = sitter({ cloths: ['#C2662C', '#E2934D', '#F2C0AA', '#5A4039', '#F5E6CB', '#B5383C'], chest: 1, foot: 3, sole: 2, f: .056, fh: .05, ff: .034, hand: 0, hs: [1.08, .95, .97] });
    t.limb([0, .612, .16], [0, .578, .295], .142, .13, { c: either(0, 2, p => (p[2] - .235) + (.62 - p[1]) * .3), k: .05, f: .012, s: [1.16, .88, 1] });
    for (const s of [1, -1]) { const H = [[.15, .885, .0], [.33, .9, .03], [.485, .965, .05], [.54, 1.1, .045]].map(mirror(s)); for (let i = 0; i < 3; i++) t.limb(H[i], H[i + 1], [.058, .05, .038][i], [.05, .038, .014][i], { c: either(4, 3, p => (p[1] - 1.035) * .8), k: .012, f: .004 }); t.ball([s * .36, .92, .03, .07, .3], [s * .52, 1.03, .05, .055, .2]); }
    t.pair([.22, .775, .0], [.4, .69, .03], .062, .05, { c: either(0, 1, p => .06 - Math.abs(p[1] - .73)), s: [1, 1, .6], k: .02, f: .055 });
    // the dossan, his long fringe: wavy locks from between the horns, over the brow and down to the nose; over the eyes they stop halfway, so that he looks out from under them
    const LOCK = [[-.262, .6, .15, 0], [-.222, .652, .235, 1], [-.172, .714, .312, 0], [-.112, .75, .36, 1], [-.062, .676, .392, 0], [-.026, .636, .412, 1], [.02, .656, .408, 0], [.06, .688, .39, 1], [.108, .752, .36, 0], [.162, .722, .322, 0], [.214, .642, .245, 1], [.258, .606, .165, 0]];
    LOCK.forEach(([x, y, z, c], k) => {
      const u = k - 5.5, a = Math.abs(u), w = .017 * Math.sin(k * 2.4), o = { c, k: .008, f: .05, over: 1 }, q = [x * .98 + w, (.875 - a * .008 + y) / 2, Math.max(.332 - a * a * .0056, z - .03)];
      t.limb([u * .021, .972 - a * .005, .09 - a * .01], [u * .043 - w * .8, .885 - a * .008, .278 - a * a * .0046], .05, .043, o).limb([u * .043 - w * .8, .885 - a * .008, .278 - a * a * .0046], q, .043, .036, o).limb(q, [x - w * .5, y, z], .036, .012, o);
    });
    t.bits.push({ x: .058, y: .612, r: .018, s: [1.1, .9, .4], col: '#8E4F4B', sink: .8 }, { x: -.058, y: .612, r: .018, s: [1.1, .9, .4], col: '#8E4F4B', sink: .8 }); t.threads.push([[-.07, .528], [-.035, .508], [0, .502], [.035, .508], [.07, .528]]); t.blush.push([.185, .655], [-.185, .655]);
    scarf(t, .452, .196, .036, i => i % 3 ? 5 : 3); t.eye(.117, .727, .037, '#3A2320', 1).eye(-.117, .727, .037, '#3A2320', 1); return t;
  },
  // A small sled dog: dark brown, with cream, black and grey, in his harness
  togo() {
    const t = sitter({ cloths: ['#614C43', '#F3E6D2', '#A79D99', '#EDB3AC', '#2E6393', '#3A2E2F'], chest: 1, foot: 1, sole: 3, f: .044, fh: .03, ff: .026, hr: .258,
      face: p => { const h = [Math.abs(p[0]), p[1] - .69, p[2] - .05], v = clamp(Math.max((-h[1] - .02) * .8 + (h[0] - .06) * .34 + .022, .03 - hyp((h[0] - .098) * .8, h[1] - .098)), -.05, .05), k = clamp(.03 - h[0] * .8 + (h[1] - .02) * .5, -.05, .05); return [[0, Math.min(-v, -k)], [1, v], [5, Math.min(k, -v)]]; } });
    earsUp(t, .155, .16, .185, .088, { c: 5, inner: 3, out: .2 }); muzzle(t, -.062, .205, .066, 1); smile(t, .654, { r: .03, col: '#2B2224' }, { w: .058, d: .056, bx: .175 });
    const c = either(0, 2, p => (p[1] - .42) * .8); t.limb([-.12, .14, -.18], [-.34, .19, -.16], .07, .1, { c, f: .05 }).limb([-.34, .19, -.16], [-.43, .41, -.12], .1, .108, { c, f: .055 }).limb([-.43, .41, -.12], [-.33, .56, -.12], .108, .05, { c, f: .05 }); t.ball([-.39, .26, -.05, .12, .14], [-.42, .45, -.05, .1, .08]);
    scarf(t, .458, .186, .027, 4); t.pair([.075, .43, .15], [.175, .235, .2], .027, .027, { c: 4, k: .008, f: .004, hard: 1 }); t.bits.push({ x: 0, y: .415, r: .031, s: [1, 1, .8], col: '#E9B84C', sink: 0 });
    t.eye(.103, .708, .038, '#7A4A26', .8).eye(-.103, .708, .038, '#7A4A26', .8); return t;
  },
  // A little owl: a flat round head, white brows over yellow eyes, a brown back full of white drops
  athena() {
    const drops = (a, b, f = 30) => p => { const m = .03 - hyp(((p[0] * f + p[2] * f * .6) % 2 + 2) % 2 - 1, ((p[1] * f * 1.1 + Math.floor((p[0] * f + p[2] * f * .6) / 2) % 2) % 2 + 2) % 2 - 1) * .062; return [[a, -m], [b, clamp(m, -.05, .05)]]; };
    const t = new Toy(['#8C694D', '#FBF3E6', '#6B4E3A', '#E9AE46', '#DDC4A2']); t.yaw = .3; t.head = [0, .66, .04]; t.hr = .25; const back = drops(0, 1);
    t.limb([0, .28, -.04], [0, .44, 0], .265, .215, { f: .036, c: p => { const v = clamp(.17 - hyp(p[0], (p[1] - .3) * .62) + (p[2] - .12) * .4, -.05, .05), st = Math.sin(p[0] * 74 + Math.floor(p[1] * 9.5) * 3.14) * .62 + Math.sin(p[1] * 59.7 - .8) * .38, q = clamp((st - .42) * .07, -.05, .05), b = back(p); return [[0, Math.min(-v, b[0][1])], [1, Math.max(Math.min(v, -q), Math.min(-v, b[1][1]))], [2, Math.min(v, q)]]; } });
    t.limb([-.05, .665, .03], [.05, .665, .05], .238, .238, { s: [1.13, .88, .95], f: .024, c: p => { const x = Math.abs(p[0]), y = p[1] - .665, disc = clamp(Math.max(.105 - hyp(x - .1, y), Math.min(.06 - x, .02 - y, y + .16)) + (p[2] - .2) * .4, -.05, .05), brow = clamp(Math.min(.024 - Math.abs(y - .108 - (x - .1) * .42), .2 - x) + Math.min(0, p[2] - .12) * .5, -.05, .05), b = back(p); return [[4, Math.min(disc, -brow)], [1, Math.max(brow, Math.min(-disc, b[1][1]))], [0, Math.min(-disc, b[0][1], -brow)]]; } });
    t.limb([0, .65, .268], [0, .572, .345], .046, .017, { c: () => [[3, .03]], s: [.85, 1, 1], k: .006, f: .004 });
    t.pair([.225, .44, -.01], [.285, .18, -.1], .105, .055, { c: drops(2, 1, 26), s: [.5, 1, 1.05], k: .02, f: .024 }); t.limb([0, .17, -.26], [0, .1, -.38], .11, .08, { c: 2, s: [1.05, .5, 1], k: .04, f: .02 });
    for (const s of [1, -1]) { t.limb([s * .11, .12, .1], [s * .11, .06, .13], .075, .062, { c: 1, k: .03, f: .03 }); for (const a of [-.42, .06, .5]) t.limb([s * .11, .034, .14], [s * .11 + Math.sin(a) * .1, .03, .14 + Math.cos(a) * .13], .034, .028, { c: 3, k: .014, f: .004 }); }
    t.ball([0, .665, .04, .245, .5], [0, .3, -.02, .275, .7], [.12, .06, .17, .07, .5], [-.12, .06, .17, .07, .5], [0, .12, -.32, .09, .2]);
    t.eye(.105, .668, .054, '#F6CB3C', .6).eye(-.105, .668, .054, '#F6CB3C', .6); t.blush.push([.19, .6], [-.19, .6]); return t;
  },
  // Winnie: a young American black bear, round ears, a brown muzzle, holding her own toes; the leather collar of a regiment's mascot
  winnie() {
    const t = sitter({ cloths: ['#43373B', '#C99B70', '#7A5A4E', '#C08E7E', '#9A5F35', '#51444A'], foot: 0, sole: 3, f: .046, fh: .036, ff: .032, hr: .272, hy: .7, hs: [1.1, .94, .96], chest: 5 });
    t.L = t.L.filter(l => l.ra !== .078);
    for (const s of [1, -1]) {
      const A = [s * .185, .845, .0], B = [s * .222, .905, -.005]; t.limb(A, B, .082, .088, { s: [1, 1, .6], k: .02, f: .022, c: either(0, 2, p => Math.min(.058 - hyp(p[0] - B[0], p[1] - B[1]), (p[2] - .015) * 2)) }); t.ball([s * .225, .91, 0, .085, .2]);
      t.limb([s * .18, .43, .03], [s * .29, .29, .2], .082, .078, { c: 0, k: .045, f: .032 }).limb([s * .29, .29, .2], [s * .285, .215, .37], .078, .07, { c: 0, k: .03, f: .028 });
    }
    t.limb([0, .645, .2], [0, .628, .31], .108, .084, { c: either(0, 1, p => (p[2] - .222) + (.69 - p[1]) * .25), k: .04, f: .012, s: [1.1, .9, 1] }); smile(t, .668, { r: .031, col: '#2A2023', s: [1.3, .85, .8] }, { w: .056, d: .056, bx: .185 });
    scarf(t, .465, .194, .024, 4); t.bits.push({ x: 0, y: .428, r: .032, s: [1, 1, .7], col: '#E3B557', sink: 0 }); t.limb([0, .17, -.24], [0, .2, -.31], .06, .05, { f: .04 });
    t.eye(.1, .735, .036, '#4A2B1D', .85).eye(-.1, .735, .036, '#4A2B1D', .85); return t;
  },
  // The rabbit in the moon: white, tall ears, both paws round the pestle, a mortar of jade before him
  'jade-rabbit'() {
    const t = sitter({ cloths: ['#FCFBF5', '#F4BDBE', '#86BFA3', '#5C9C82', '#BE8A55', '#E8C06A'], foot: 0, sole: 1, f: .046, fh: .034, ff: .03, hr: .25, hy: .69, hs: [1.04, .97, .97] });
    t.L = t.L.filter(l => l.ra !== .078);
    for (const s of [1, -1]) {   // two joints to an ear, the left one leaning
      const E = s > 0 ? [[.09, .9, .0], [.135, 1.13, -.02], [.15, 1.33, -.03]] : [[-.09, .9, .0], [-.16, 1.11, -.02], [-.27, 1.27, .02]], c = p => { const h = clamp((p[1] - .9) / (E[2][1] - .9)), i = h < .54 ? 0 : 1, u = clamp((p[1] - E[i][1]) / (E[i + 1][1] - E[i][1])), mid = E[i][0] + (E[i + 1][0] - E[i][0]) * u, v = clamp(Math.min(.036 - Math.abs(p[0] - mid), (p[2] + .01) * 2, (1.33 - p[1])), -.05, .05); return [[0, -v], [1, v]]; };
      t.limb(E[0], E[1], .058, .068, { s: [1, 1, .55], k: .025, f: .016, c }).limb(E[1], E[2], .068, .034, { s: [1, 1, .55], k: .02, f: .016, c }); t.ball([(E[1][0] + E[2][0]) / 2, (E[1][1] + E[2][1]) / 2, 0, .075, .14]);
      t.limb([s * .165, .43, .03], [s * .2, .36, .2], .07, .064, { c: 0, k: .04, f: .028 }).limb([s * .2, .36, .2], [s > 0 ? .165 : .03, s > 0 ? .46 : .36, .385], .064, .056, { c: 0, k: .016, f: .02 });
    }
    t.limb([.045, .635, .2], [.05, .632, .23], .062, .06, { c: 0, k: .03, f: .014 }).limb([-.045, .635, .2], [-.05, .632, .23], .062, .06, { c: 0, k: .03, f: .014 }); smile(t, .665, { r: .02, col: '#E08D94', s: [1.25, .8, .7] }, { w: .046, d: .048, bx: .165 }); t.whisk = [.11, .645];
    // the mortar: a bowl on a foot, a lighter rim; the pestle stands in it
    t.limb([0, .035, .41], [0, .045, .41], .092, .084, { c: () => [[3, -.012]], s: [1.1, .5, 1], k: .01, f: .004, hard: 1 }).limb([0, .12, .41], [0, .19, .41], .08, .128, { c: () => [[2, .004]], k: .012, f: .004, hard: 1 });
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832, b = (i + 1) / 12 * 6.2832; t.limb([Math.sin(a) * .135, .255, .41 + Math.cos(a) * .135], [Math.sin(b) * .135, .255, .41 + Math.cos(b) * .135], .03, .03, { c: 2, k: .01, f: .004, hard: 1 }); }
    t.limb([.01, .25, .41], [.2, .56, .4], .027, .027, { c: 4, k: .006, f: .004, hard: 1 }).limb([.2, .56, .4], [.225, .6, .398], .045, .05, { c: 4, k: .008, f: .004, hard: 1 });
    t.limb([0, .16, -.25], [0, .2, -.31], .08, .075, { f: .055 }); t.ball([0, .15, .4, .13, .5]);
    t.eye(.1, .725, .037, '#8E3040', .8).eye(-.1, .725, .037, '#8E3040', .8); return t;
  },
  // The apothecaries' unicorn, as on their arms: gold, with horn, mane and hooves of silver. She lies down, her tail round her
  unicorn() {
    const t = new Toy(['#E8BE6B', '#F3F1F7', '#C3C8DA', '#F2B9AC', '#A3A9C2', '#F1D092']); t.yaw = .12; t.head = [0, .72, .1]; t.hr = .2;
    t.limb([-.46, .22, -.06], [-.08, .24, -.02], .215, .205, { f: .024, k: .07, c: either(0, 5, p => .12 - p[1]) }).limb([-.05, .28, .02], [0, .62, .06], .175, .13, { f: .022, k: .07 });
    t.limb([-.02, .72, .1], [.02, .72, .11], .195, .195, { c: 0, s: [1, .98, .98], k: .05, f: .018 }).limb([0, .665, .2], [0, .598, .335], .118, .092, { c: either(0, 5, p => (p[2] - .335) + (.6 - p[1]) * .5), k: .055, f: .012, s: [.98, 1, 1] });
    earsUp(t, .125, .13, .15, .056, { inner: 3, out: .3, tip: .02 }); t.balls = [];
    // the horn: a silver twist
    t.limb([0, .87, .19], [.0, 1.2, .3], .042, .01, { c: p => { const w = Math.sin((p[1] - .87) * 78 + Math.atan2(p[0], p[2] - .19 - (p[1] - .87) * .33) * 1) * .03; return [[2, w], [4, -w]]; }, k: .008, f: .004, hard: 1 }); t.ball([0, 1.03, .24, .05, .12]);
    // the mane, curl after curl, over her left side; a lock on the brow
    for (let i = 0; i < 6; i++) { const y = .87 - i * .1, x = -.12 - Math.sin(i * .55 + .3) * .06; t.limb([x + .05, y + .02, -.02], [x - .06, y - .03, .04], .07, .058, { c: 1, k: .014, f: .05 }).limb([x - .06, y - .03, .04], [x - .035, y - .09, .1], .056, .03, { c: 1, k: .01, f: .04 }); }
    for (const [x, y, z, a, b, c, r] of [[.0, .9, .12, -.07, .87, .24, .05], [-.03, .92, .06, -.13, .85, .19, .05], [.03, .91, .08, .075, .865, .215, .042]]) t.limb([x, y, z], [a, b, c], r, .026, { c: 1, k: .01, f: .036 });
    // both forelegs stretched towards us, the haunch and a hind foot
    const leg = (a, b, r, q) => t.limb(a, b, r, q, { c: either(0, 2, p => p[2] - b[2] + .012), k: .04, f: .014 });
    leg([.075, .15, .08], [.115, .078, .36], .094, .074); leg([-.115, .15, .08], [-.125, .078, .37], .094, .074);
    t.limb([-.5, .2, .07], [-.44, .17, .11], .165, .15, { c: 0, k: .05, f: .024 }); leg([-.44, .09, .12], [-.355, .072, .31], .08, .066);
    t.limb([-.66, .26, -.04], [-.76, .2, .06], .06, .07, { c: 1, k: .02, f: .045 }).limb([-.76, .2, .06], [-.7, .09, .2], .075, .08, { c: 1, k: .02, f: .055 }).limb([-.7, .09, .2], [-.54, .07, .27], .08, .03, { c: 1, k: .02, f: .05 });
    for (const x of [.052, -.052]) t.bits.push({ x, y: .612, r: .0105, s: [.8, 1.15, .4], col: '#C08F5C', sink: .7 }); t.threads.push([[-.044, .55], [-.022, .537], [0, .533], [.022, .537], [.044, .55]]); t.blush.push([.13, .67], [-.13, .67]);
    t.ball([0, .72, .1, .21, .5], [-.03, .46, .03, .16, .5], [-.1, .24, 0, .21, .7], [-.44, .22, -.04, .22, .7], [-.7, .15, .08, .1, .3], [.0, .09, .22, .1, .5]);
    t.eye(.1, .755, .036, '#5B4A86', .75).eye(-.1, .755, .036, '#5B4A86', .75); return t;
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
  const t = TOYS[id](), L = t.L, melt = list => p => { let d = 9; for (const l of list) { const q = reach(p, l) - (l.p || 0), k = l.k, e = Math.abs(d - q); d = Math.min(d, q); if (e < k) { const h = 1 - e / k; d -= h * h * k * .25; } } return d; }, f = melt(L);
  if (puff) { for (const l of L) { l.p = puff * clamp((l.ra + l.rb) / 2 / .15, .12, 1) * (l.s ? Math.min(...l.s) : 1); if (l.k > .02) l.k *= 1.4; } for (const b of t.balls) b[3] += puff * .9; } if (bare) { for (const l of L) { l.ra = Math.max(l.ra, .036); l.rb = Math.max(l.rb, .036); if (l.s) l.s = [l.s[0], l.s[1], Math.max(.95, l.s[2])]; if (Math.min(l.ra, l.rb) < .1) l.p = l.slim ? -.006 : .02; } t.eyes = []; t.bits = []; t.threads = []; t.whisk = null; }
  const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const l of L) for (const [p, r] of [[l.a, l.ra], [l.b, l.rb]]) for (let i = 0; i < 3; i++) { const w = r * Math.max(1, l.s ? l.s[i] : 1) * 1.15 + .05 + puff; lo[i] = Math.min(lo[i], p[i] - w); hi[i] = Math.max(hi[i], p[i] + w); }
  const s = size * (bare ? t.grid || 1 : 1), N = lo.map((v, i) => Math.ceil((hi[i] - v) / s / 4) * 4 + 1), nx = N[0], nxy = N[0] * N[1], g = new Float32Array(nxy * N[2]).fill(1), at = (x, y, z) => x + nx * y + nxy * z;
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
  const normal = (p, g = f) => { const n = [0, 1, 2].map(i => { const a = p.slice(), b = p.slice(); a[i] += e; b[i] -= e; return g(a) - g(b); }), l = hyp(...n) || 1; return n.map(v => v / l); };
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
  const front = (x, y, g = f) => { let z = 1.2; for (let i = 0; i < 60; i++) { const d = g([x, y, z]); if (d < .001 || z < -1) break; z -= Math.max(.002, d * .8); } return [x, y, z]; };
  const hard = (p, n, c2) => { out.p.push(p); out.n.push(n); out.w.push(new Array(CLOTHS).fill(0)); out.soft.push([1, 0]); out.fur.push(-1); out.col.push(c2); };
  const ball = (m, r, sq, col, ax, S = 12, R = 8) => { const base = out.p.length; for (let j = 0; j <= R; j++) for (let i = 0; i <= S; i++) { const a = i / S * Math.PI * 2, b = j / R * Math.PI, n = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)]; const q = [n[0] / sq[0], n[1] / sq[1], n[2] / sq[2]], l = hyp(...q); hard([m[0] + n[0] * r * sq[0], m[1] + n[1] * r * sq[1], m[2] + n[2] * r * sq[2]], q.map(v => v / l), col(n, ax)); }
    for (let j = 0; j < R; j++) for (let i = 0; i < S; i++) { const a = base + j * (S + 1) + i, b = a + S + 1; I.push(a, a + 1, b, a + 1, b + 1, b); } };
  // hair that hangs over the face (over) does not carry the eyes: they sit on the face behind it
  const face = L.some(l => l.over) ? melt(L.filter(l => !l.over)) : f;
  for (const y of t.eyes) { const m = front(y.x, y.y, face), n = normal(m, face), C = rgb(y.col), D = rgb('#1B1318'), W = rgb('#2A1C22'), ax = [n[0] * .55, n[1] * .4, 1].map((v, i, a) => v / hyp(...a)), q = add(m, n.map(v => -v * y.r * .28));
    const iris = (v, a) => { const k = v[0] * a[0] + v[1] * a[1] + v[2] * a[2], u = smooth(Math.cos(y.pupil * 1.15 + .12), Math.cos(y.pupil * 1.15 - .12), k); return C.map((h, i) => h * (.75 + .5 * clamp(.5 - v[1])) * (1 - u) + D[i] * u); };
    // an almond: a dark lid longer than it is high, rising outwards (almond: by how much), and the eye in it, both lying flat on the face
    if (y.almond) {
      const from = out.p.length, u0 = [n[2], 0, -n[0]], l = hyp(...u0), u = u0.map(v => v / l), v = [n[1] * u[2], n[2] * u[0] - n[0] * u[2], -n[1] * u[0]], c = Math.cos(y.almond), e = Math.sin(y.almond), look = [-Math.sin(t.yaw) * .6, 0, Math.cos(t.yaw)], g = [u, v, n].map((w, i) => (w[0] * look[0] + w[2] * look[2]) * (i === 1 ? .3 : 1)), gl = hyp(...g);
      ball([0, 0, y.r * .1], y.r * 1.2, [1.36, .86, .4], () => W, ax); ball([0, 0, y.r * .22], y.r, [1, .86, .6], iris, g.map(w => w / gl), 18, 14);
      for (let i = from; i < out.p.length; i++) { const put = (w, o) => { const a = w[0] * c - w[1] * e, b = w[0] * e + w[1] * c; return o.map((h, j) => h + u[j] * a + v[j] * b + n[j] * w[2]); }; out.p[i] = put(out.p[i], m); out.n[i] = put(out.n[i], [0, 0, 0]); }
      continue;
    }
    ball(add(q, ax.map(v => -v * y.r * .3)), y.r * 1.2, [1, 1, .8], () => W, ax); ball(q, y.r, [1, 1, .95], iris, ax, 18, 14); }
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
