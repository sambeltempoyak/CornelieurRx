// The ground floors of the two finest houses on Oxford Street, which stand nearest to her: Sapphire Prescription, the jeweller, and Hygieia, the couture house (docs/shops.md).
// Each is a front of its own instead of the windows between piers that the other shops share (ground() in ui/street3d.js). Built in a front's own directions:
// u along the street from its near end, v up, w out toward the road; B is the Build and G the Lights of the street.
import { TAU, GOLD, V, col, mixc } from './street-signs.js';

const H = 5.4, GILT = '#FFE2A0', clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix3 = (a, b, c, t) => (t < .5 ? col(a).lerp(col(b), t * 2) : col(b).lerp(col(c), t * 2 - 1));

/* ---------- what stands in the windows ---------- */
// a sheet of points with colours of their own: at(i, j) -> [u, v, w, Color]
function sheet(B, n, m, at, own = 1) {
  const a0 = B.n; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const [u, v, w, c] = at(i / n, j / m), p = B.at(u, v, w); B.p.push(p.x, p.y, p.z); B.c.push(c.r * own, c.g * own, c.b * own); B.nn.push(0, 0, 0); B.k.push(2, B.shop); B.u.push(0, 0); }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = a0 + i * (m + 1) + j; B.i.push(q, q + 1, q + m + 2, q, q + m + 2, q + m + 1); } B.n += (n + 1) * (m + 1);
}
// how much of the window's lamps falls on a surface that faces this way: one above in front, a second one from the near side, a line of light where the first shows
const lamps = (n, shine = 0) => { const L = Math.max(0, n.x * -.30 + n.y * .52 + n.z * .80), l = Math.max(0, n.x * -.85 + n.y * .1 + n.z * .5); return [.26 + .72 * L + .2 * l, shine * Math.pow(Math.max(0, n.x * -.32 + n.y * .34 + n.z * .885), 18)]; };
// a turned shape. rings: [radius, height, flat (depth against width), u, w]. tint(a, t, height) -> its colour; fold(a, t) -> how far a fold stands out, as a share of the radius
function lathe(B, u, w, rings, tint, { seg = 20, shine = 0, fold = null, own = 1 } = {}) {
  const n = rings.length - 1, P = (i, a) => { const [r, v, f = 1, du = 0, dw = 0] = rings[i], k = r * (1 + (fold ? fold(a, i / n) : 0)); return V(du - Math.cos(a) * k, v, dw + Math.sin(a) * k * f); }, e = .02;
  sheet(B, n, seg, (t, s) => { const i = Math.round(t * n), a = TAU * s, p = P(i, a), da = V().subVectors(P(i, a + e), P(i, a - e)), dv = V().subVectors(P(Math.min(n, i + 1), a), P(Math.max(0, i - 1), a)), N = V().crossVectors(da, dv).normalize(); if (N.dot(V(-Math.cos(a), 0, Math.sin(a))) < 0) N.negate(); const [k, h] = lamps(N, shine), c = tint(a, t, p.y).multiplyScalar(k); c.r += h; c.g += h * .92; c.b += h * .8; return [u + p.x, p.y, w + p.z, c]; }, own);
}
// small things sewn on that shape: each [angle, height, size, colour, how much taller than wide], a diamond lying on the surface
function studs(B, u, w, rings, list, shine = .5) {
  const P = (a, v) => { let i = 0; while (i < rings.length - 2 && rings[i + 1][1] < v) i++; const p = rings[i], q = rings[i + 1], t = clamp((v - p[1]) / (q[1] - p[1] || 1)), m = (j, d = 0) => (p[j] ?? d) + ((q[j] ?? d) - (p[j] ?? d)) * t, k = m(0) + .008; return B.at(u + m(3) - Math.cos(a) * k, v, w + m(4) + Math.sin(a) * k * m(2, 1)); }, R = v => { let i = 0; while (i < rings.length - 2 && rings[i + 1][1] < v) i++; return Math.max(.03, (rings[i][0] + rings[i + 1][0]) / 2); };
  for (const [a, v, z, c, tall = 1] of list) { const e = z / R(v), [k, h] = lamps(V(-Math.cos(a), .15, Math.sin(a)).normalize(), shine), C = col(c).multiplyScalar(k * 1.1); C.r += h; C.g += h; C.b += h; B.quad(P(a - e, v), P(a, v - z * tall), P(a + e, v), P(a, v + z * tall), C, { n: V(0, 0, 1), own: 1, kind: 2 }); }
}
const plain = c => () => col(c);
const bead = (B, u, v, w, r, c, shine = .7) => lathe(B, u, w, [[.01, v - r], [r * .8, v - r * .6], [r, v], [r * .8, v + r * .6], [.01, v + r]], plain(c), { seg: 7, shine });
// a cut stone: a crown and a point, every facet its own shade
function gem(B, u, v, w, r, h, c, seg = 8) {
  const C = col(c), P = (k, y, q) => { const a = TAU * q / seg; return B.at(u - Math.cos(a) * r * k, v + y, w + Math.sin(a) * r * k); }, f = (pts, s) => B.tri(pts, pts.length > 3 ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 2]], C.clone().multiplyScalar(s).lerp(col('#fff'), clamp((s - 1.1) * .8, 0, .8)), V(0, 0, 1), { own: 1, kind: 2 });
  for (let i = 0; i < seg; i++) { const s = [.55, 1.5, .8, 1.15, .6, 1.75, .9, 1.25][i % 8]; f([P(1, 0, i), P(1, 0, i + 1), P(.55, h * .45, i + 1), P(.55, h * .45, i)], s); f([P(1, 0, i), P(1, 0, i + 1), P(0, -h, i)], s * .75); f([P(.55, h * .45, i), P(.55, h * .45, i + 1), P(0, h * .45, i)], 1.35); }
}
// a flat line drawn on a surface: through [u, v] points, wd wide, w out
function line(B, pts, wd, w, c, own = .95) { for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i], pts[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = -(b[1] - a[1]) / L * wd / 2, y = (b[0] - a[0]) / L * wd / 2; B.quad(B.at(a[0] - x, a[1] - y, w), B.at(b[0] - x, b[1] - y, w), B.at(b[0] + x, b[1] + y, w), B.at(a[0] + x, a[1] + y, w), c, { n: B.nrm(0, 0, 1), own, kind: 2 }); } }
const star = (B, G, u, v, w, size, c, st = 1) => { const p = B.at(u, v, w); G.add(p.x, p.y, p.z, size, c, st, B.shop); };
const round = (B, u, w, r, v0, v1, c, rim = GOLD) => { lathe(B, u, w, [[r, v0], [r, v1 - .03], [r * .97, v1]], plain(c), { seg: 24 }); sheet(B, 1, 24, (t, s) => [u - Math.cos(TAU * s) * r * .97 * t, v1, w + Math.sin(TAU * s) * r * .97 * t, col(c).multiplyScalar(1.25 - .3 * t)]); lathe(B, u, w, [[r * 1.01, v1 - .07], [r * 1.02, v1 - .035], [r * 1.01, v1]], plain(rim), { seg: 24, shine: .3 }); };   // a plinth

/* ---------- Sapphire Prescription ---------- */
// Lacquer the blue of the stone, and gold. Every window has a pointed arch, and what is closed is covered in a net of pierced gold, after the case of a stone that
// was once taken as medicine (the Goa stone of the Metropolitan Museum). Small windows, deep and bright, a few great pieces: a jeweller shows little.
const LACQUER = '#1B45A6', DEEP = '#0A1B56';
const ogee = x => { const q = Math.min(1, Math.abs(x)); return .70 * Math.sqrt(1 - q * q) + .30 * Math.pow(1 - q, 2.4); };
function net(B, u0, u1, v0, v1, w, cu, cv, { c = GOLD, own = .8, wd = .022, head = null } = {}) {   // the net: two families of waves that touch, a dot in every eye
  const nu = Math.max(1, Math.round((u1 - u0) / cu)), a = (u1 - u0) / nu, nv = Math.max(1, Math.round((v1 - v0) / cv)), b = (v1 - v0) / nv, S = nv * 8, top = u => (head ? head(u) : v1);
  for (let i = 0; i <= nu; i++) for (const q of [-1, 1]) { const at = k => { const s = Math.sin(TAU * k / 16), x = u0 + i * a + q * a / 2 * Math.sign(s) * Math.pow(Math.abs(s), 1.25); return [clamp(x, u0, u1), v0 + (v1 - v0) * k / S]; }; let run = []; for (let k = 0; k <= S; k++) { const p = at(k); if (p[1] <= top(p[0])) run.push(p); else { if (run.length > 1) line(B, run, wd, w, c, own); run = []; } } if (run.length > 1) line(B, run, wd, w, c, own); }
  for (let i = 1; i < nu * 2; i++) for (let j = 1; j < nv * 2; j++) { if ((i + j) % 2 === 0) continue; const u = u0 + i * a / 2, v = v0 + j * b / 2; if (v > top(u) - .06 || (u < u0 + .05) || (u > u1 - .05)) continue; const r = Math.min(a, b) * .10; B.quad(B.at(u - r, v, w), B.at(u, v - r, w), B.at(u + r, v, w), B.at(u, v + r, w), c, { n: B.nrm(0, 0, 1), own: own * 1.1, kind: 2 }); }
}
// a neck and shoulders in velvet, for a necklace
function bust(B, u, v, w, k, c = '#14307C') {
  lathe(B, u, w, [[.17, 0], [.17, .03], [.05, .06], [.045, .16], [.20, .20], [.34, .34, .62], [.40, .50, .55], [.385, .60, .52], [.28, .70, .56], [.15, .78, .8], [.118, .88, .95], [.115, 1.02, .95], [.125, 1.06, .95], [.09, 1.09], [.01, 1.1]].map(([r, y, f = 1]) => [r * k, v + y * k, f]), a => mixc(c, '#3058B8', .5 + .5 * Math.sin(a)), { seg: 22, shine: .10 });
}
// a string of things hung round that neck, drop low: at(t 0..1) along its half round
const hung = (u, v, w, k, drop) => t => { const a = Math.PI * t, x = -Math.cos(a), low = Math.sin(a), y = .80 - drop * Math.pow(low, 1.25), out = y > .72 ? .13 : y > .6 ? .17 + (.72 - y) * .5 : .225 - Math.abs(y - .47) * .05; return [u + x * k * (.125 + drop * .30 * Math.pow(Math.abs(x), .6) * (low > .02 ? 1 : 0) * low * 1.5), v + y * k, w + k * (.02 + out * Math.pow(low, .45))]; };
function* sapphire(B, G, L, { garland }) {
  const bays = [[2.35, .80], [4.45, .80], [6.55, .80], [8.75, .90], [10.25, .30]], SILL = 1.12, SPRING = 2.75, RISE = 1.12, TOP = H - 1.2, foot = i => (i === 3 ? 0 : SILL), n = 18;
  const head = (m, h, u) => SPRING + RISE * (h < .5 ? .62 : 1) * ogee((u - m) / h);
  // the lacquered wall round the openings: piers, what is under the sills, what is over the arches
  let u = 0; for (const [i, [m, h]] of bays.entries()) {
    B.box(u, m - h, 0, TOP, -.5, .12, LACQUER); u = m + h; if (foot(i)) B.box(m - h, m + h, 0, SILL, -.5, .12, LACQUER);
    for (let k = 0; k < n; k++) { const a = m - h + 2 * h * k / n, b = m - h + 2 * h * (k + 1) / n; B.quad(B.at(a, head(m, h, a), .12), B.at(b, head(m, h, b), .12), B.at(b, TOP, .12), B.at(a, TOP, .12), LACQUER, { n: B.nrm(0, 0, 1) }); B.quad(B.at(a, head(m, h, a), .12), B.at(b, head(m, h, b), .12), B.at(b, head(m, h, b), i === 3 ? -.5 : -1.05), B.at(a, head(m, h, a), i === 3 ? -.5 : -1.05), '#E9A860', { own: .6, kind: 2 }); }
    // the frame: gold, two steps, up one side and down the other
    const ring = d => { const p = [[m - h - d, foot(i)]]; for (let k = 0; k <= n; k++) { const x = -1 + 2 * k / n; p.push([m + x * (h + d), head(m, h, m + x * h) + d * (1.05 + .9 * Math.pow(1 - Math.abs(x), 3))]); } p.push([m + h + d, foot(i)]); return p; }, A = ring(0), I = ring(-.012), C = ring(h < .5 ? .07 : .13), D = ring(h < .5 ? .12 : .22);
    for (let k = 0; k + 1 < A.length; k++) { const q = (P, Q, w0, w1, c, own) => B.quad(B.at(...P[k], w0), B.at(...P[k + 1], w0), B.at(...Q[k + 1], w1), B.at(...Q[k], w1), c, { n: B.nrm(0, 0, 1), own, kind: 2 }); q(I, C, .14, .22, '#C08636', .8); q(C, D, .22, .13, '#F0C878', .85); q(I, I, .05, .14, '#8E6A24', .8); }
    if (h > .5) { const v = head(m, h, m) + .5; bead(B, m, v, .17, .075, '#F6CF7A'); star(B, G, m, v, .3, .5, '#FFE3A0'); }
    for (let k = 1; k < 9; k++) { const x = -1 + 2 * k / 9; star(B, G, m + x * (h + .3), head(m, h, m + x * h) + .32, .2, .11, '#FFE0A0', 0); }
    if (foot(i)) { B.box(m - h - .1, m + h + .1, SILL - .09, SILL, -.4, .3, GOLD); if (h > .5) net(B, m - h + .06, m + h - .06, .24, SILL - .2, .135, .4, .36, { own: .62 }); }
    yield;
  }
  B.box(u, L, 0, TOP, -.5, .12, LACQUER); B.box(0, L, 0, .16, -.3, .24, DEEP); B.box(0, L, .16, .2, -.3, .25, GOLD);
  for (const [a, b] of [[.18, 1.2], [1.42 + .001, 1.42]]) if (b > a) { net(B, a, b, .3, 3.95, .135, .34, .5, { own: .66 }); for (const x of [a - .04, b + .04]) line(B, [[x, .26], [x, 4]], .03, .14, GOLD, .7); }
  // the band over it with the name, a run of net on either side, and the ledge
  B.box(0, L, TOP, H - .7, -.4, .21, GOLD); B.box(0, L, H - .7, H, -.4, .2, DEEP); net(B, .15, 1.95, H - .64, H - .06, .212, .36, .58, { own: .62 }); net(B, 8.85, L - .15, H - .64, H - .06, .212, .36, .58, { own: .62 }); B.box(-.03, L + .03, H, H + .28, -.3, .62, GOLD); yield;
  // behind the glass: silk the colour of candlelight, a floor of the same
  for (const [i, [m, h]] of bays.entries()) { if (i === 3) continue; sheet(B, 6, 8, (t, s) => { const x = s * 2 - 1, v = SILL + (SPRING + RISE - SILL) * t, g = Math.exp(-((x * x) * .7 + Math.pow((t - .42) * 1.7, 2))); return [m + x * h, v + .1 * t, -1.045, mix3('#7A3E2A', '#E8A764', '#FFEBC4', g).multiplyScalar(.98)]; }); for (const q of [-1, 1]) B.quad(B.at(m + q * (h - .012), SILL, .05), B.at(m + q * (h - .012), SILL, -1.05), B.at(m + q * (h - .012), SPRING + .12, -1.05), B.at(m + q * (h - .012), SPRING + .12, .05), '#C98850', { n: B.nrm(-q, 0, 0), own: .7, kind: 2, color2: '#E9A860' }); B.quad(B.at(m - h, SILL, .02), B.at(m + h, SILL, .02), B.at(m + h, SILL, -1.05), B.at(m - h, SILL, -1.05), '#0E225A', { own: 1, kind: 2, color2: '#1C3C86' }); star(B, G, m, 3.2, -.4, h < .5 ? .5 : 1.6, '#6A4218', 0); }
  yield;
  // first window: three strings of pearls, and a sapphire under them
  { const [m] = bays[0], w = -.52, k = 1.62, v = SILL; bust(B, m, v, w, k); for (const [drop, r, c, N] of [[.16, .030, '#FFF6E6', 19], [.25, .034, '#FFF1DC', 23], [.35, .038, '#FFF6E6', 27]]) { const f = hung(m, v, w, k, drop); for (let i = 1; i < N; i++) { const [a, b, c2] = f(i / N); bead(B, a, b, c2 + .015, r, c, .9); } }
    const [a, b, c2] = hung(m, v, w, k, .40)(.5); gem(B, a, b - .06, c2 + .06, .115, .06, '#2A62FF'); lathe(B, a, c2 + .03, [[.13, b - .10], [.145, b - .07], [.13, b - .04]], plain('#F0C668'), { seg: 12, shine: .4 }); star(B, G, a - .07, b, c2 + .25, .36, '#CFE1FF'); star(B, G, m - .2, v + 1.05, w + .4, .3, '#FFF6E0'); yield; }
  // second: one ring, as large as a hat, its sapphire on a velvet hill
  { const [m] = bays[1], w = -.5, v = SILL; round(B, m, w, .5, v, v + .22, '#14307C'); lathe(B, m, w, [[.36, v + .22], [.34, v + .34], [.22, v + .5], [.12, v + .56]], a => mixc('#14307C', '#3058B8', .5 + .5 * Math.sin(a)), { seg: 18, shine: .1 });
    const R = .47, r = .062, cy = v + .98; sheet(B, 34, 9, (t, s) => { const a = TAU * t, b = TAU * s, k = R + Math.cos(b) * r, N = V(Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)), [q, h] = lamps(N, .9), c = mixc('#C98F2E', '#F6CF7A', .5).multiplyScalar(q * 1.1); c.r += h; c.g += h * .9; c.b += h * .6; return [m + Math.cos(a) * k, cy + Math.sin(a) * k, w + Math.sin(b) * r * 1.5, c]; });
    gem(B, m, cy + R + .16, w, .27, .24, '#2A62FF', 8); for (let i = 0; i < 4; i++) { const a = TAU * (i + .5) / 4; lathe(B, m - Math.cos(a) * .2, w + Math.sin(a) * .2, [[.03, cy + R - .02], [.024, cy + R + .16], [.035, cy + R + .22], [.01, cy + R + .26]], plain('#F0C668'), { seg: 6, shine: .5 }); } star(B, G, m - .2, cy + R + .27, w + .35, .5, '#DCE9FF'); star(B, G, m + .42, cy + .1, w + .3, .4, '#FFE9B8'); yield; }
  // third: the pomander on its chain, foxglove bells on a little gold tree, and between them her sunglasses
  { const [m] = bays[2], w = -.5, v = SILL, cy = v + 1.12, R = .3; line(B, [[m, 3.8], [m, cy + R]], .03, w, '#F0C668', 1); for (let i = 0; i < 12; i++) bead(B, m, 3.7 - i * .115, w, .032, '#F0C668');
    const ball = Array.from({ length: 15 }, (_, i) => { const q = -Math.PI / 2 + Math.PI * i / 14; return [Math.max(.01, Math.cos(q) * R), cy + Math.sin(q) * R]; }); lathe(B, m, w, ball, plain('#E0AC4C'), { seg: 24, shine: .6 }); { const l = []; for (let j = 0; j < 6; j++) { const q = -1.05 + 2.1 * j / 5, n = 12; for (let i = 0; i < n; i++) l.push([TAU * (i + (j % 2) / 2) / n, cy + Math.sin(q) * R, .058 * Math.cos(q) + .01, '#8A2E08', 1.1], [TAU * (i + (j % 2) / 2) / n, cy + Math.sin(q) * R, .03 * Math.cos(q) + .006, '#FFA040', 1.1]); } studs(B, m, w, ball, l, .1); }
    lathe(B, m, w, [[R * 1.03, cy - .035], [R * 1.07, cy], [R * 1.03, cy + .035]], plain('#FFE09A'), { seg: 24, shine: .6 }); bead(B, m, cy + R + .05, w, .06, '#FFDF98'); bead(B, m, cy - R - .06, w, .05, '#FFF6E6'); bead(B, m, cy - R - .15, w, .03, '#FFF6E6'); star(B, G, m, cy, w + .6, 2, '#6A3A10', 0); star(B, G, m - .12, cy + .12, w + .5, .55, '#FFE3A0');
    for (const q of [-1, 1]) { const x = m + q * .52; round(B, x, w + .1, .17, v, v + .1, '#14307C'); line(B, [[x, v + .1], [x, v + .62]], .025, w + .1, '#F0C668', 1); for (const [dx, y] of [[-.13, .52], [.13, .52]]) { line(B, [[x, v + .62], [x + dx * .6, v + .64], [x + dx, v + y]], .018, w + .1, '#F0C668', 1); lathe(B, x + dx, w + .12, [[.02, v + y], [.055, v + y - .05], [.06, v + y - .14], [.085, v + y - .19]], plain('#B565D8'), { seg: 9, shine: .5 }); } }
    { const y = v + .36, z = w + .42; lathe(B, m, z - .05, [[.27, v, .6], [.27, v + .08, .6], [.16, v + .16, .6], [.01, v + .18, .6]], a => mixc('#14307C', '#3058B8', .5 + .5 * Math.sin(a)), { seg: 18, shine: .1 }); for (const q of [-1, 1]) { const o = r => Array.from({ length: 17 }, (_, i) => [m + q * .19 + Math.cos(TAU * i / 16) * r * 1.12, y + Math.sin(TAU * i / 16) * r]); B.tri(o(.135).slice(0, 16).map(p => B.at(p[0], p[1], z)), Array.from({ length: 14 }, (_, i) => [0, i + 1, i + 2]), '#8A3A12', B.nrm(0, 0, 1), { own: 1, kind: 2 }); line(B, [[m + q * .25, y + .08], [m + q * .14, y - .06]], .035, z + .01, '#F0A860', 1); line(B, o(.145), .035, z + .02, '#F6CF7A', 1.05); } line(B, [[m - .05, y + .03], [m, y + .055], [m + .05, y + .03]], .03, z + .02, '#F6CF7A', 1.05); star(B, G, m - .24, y + .08, z + .1, .3, '#FFF1CC'); } yield; }
  // the slit at the end: a sapphire on a gold foot, as tall as a bottle
  { const [m] = bays[4], w = -.35, v = SILL; lathe(B, m, w, [[.16, v], [.05, v + .08], [.04, v + .4], [.10, v + .5]], plain('#E3B65C'), { seg: 10, shine: .5 }); gem(B, m, v + .84, w, .17, .36, '#2A62FF', 8); star(B, G, m - .05, v + .95, w + .4, .5, '#DCE9FF'); }
  // the door: two leaves of the net with the lit shop behind it, a step, and a lantern on either side
  { const [m, h] = bays[3]; sheet(B, 6, 8, (t, s) => { const x = s * 2 - 1; return [m + x * (h + .5), (SPRING + RISE) * t, -1.6, mix3('#3A2A2A', '#C98A54', '#FFE3AE', Math.exp(-(x * x * .8 + Math.pow((t - .62) * 1.5, 2))))]; }); B.quad(B.at(m - h, .03, .12), B.at(m + h, .03, .12), B.at(m + h, .03, -1.6), B.at(m - h, .03, -1.6), '#7A5A48', { own: .8, kind: 2 }); star(B, G, m, 3, -1, 1.1, '#FFE3A0'); star(B, G, m, 3, -1, 2.6, '#5A3A18', 0);
    for (const [a, b] of [[m - h + .04, m - .04], [m + .04, m + h - .04]]) { net(B, a, b, .1, SPRING + RISE, -.12, .42, .58, { own: .9, wd: .03, head: x => head(m, h, x) - .04 }); for (const x of [a, b]) line(B, [[x, .05], [x, head(m, h, x) - .03]], .06, -.11, '#C98F3C', .9); line(B, [[a, .08], [b, .08]], .1, -.11, '#C98F3C', .9); } for (const q of [-1, 1]) line(B, [[m + q * .14, 1.05], [m + q * .14, 1.75]], .05, -.02, '#FFE9B4', 1);
    B.box(m - h - .3, m + h + .3, 0, .07, .1, .55, '#C9B49C');
    for (const x of [m - h - .32, m + h + .3]) { lathe(B, x, .42, [[.02, 2.62], [.1, 2.7], [.17, 2.86], [.17, 3.02], [.1, 3.16], [.05, 3.22], [.07, 3.27], [.01, 3.4]], (a, t) => (Math.sin(a * 5) * Math.sin(t * 16) > -.1 ? col('#FFB95A').multiplyScalar(1.5) : col('#8E5A1C')), { seg: 20 }); B.box(x - .03, x + .03, 3.24, 3.3, .1, .42, '#C98F3C', { own: .8, kind: 2 }); star(B, G, x, 2.94, .6, 1.5, '#8A5420', 0); star(B, G, x, 2.94, .62, .5, '#FFD79A'); } }
  yield; garland(B, G, .3, L - .3, H + .44, .58, .2, 4, B.shop);
}

/* ---------- Hygieia ---------- */
// Her own small temple, for three gowns: ivory marble, fluted columns, the name cut in the band over them. One great window, for the dresses that are the
// last ones she will ever need to buy (C030 to C035 and the kebaya C021 of content/outfits.js), each on a step of its own before blush silk.
const IVORY = '#FFF3E4', IVORY_D = '#D9C2B2';
// a gown on a form of ivory linen: rings of the skirt and the bodice, metres above its step
const form = (B, u, y, w) => { lathe(B, u, w, [[.10, y + 1.36, .75], [.062, y + 1.43], [.058, y + 1.52], [.07, y + 1.54], [.01, y + 1.56]], plain('#F6E4CF'), { seg: 12 }); bead(B, u, y + 1.60, w, .045, '#F0C668'); };
function crimson(B, G, u, y, w) {      // sequins and a train of tulle, a shawl laid round the shoulders
  const red = (a, t, k = 1) => mix3('#2E0310', '#9E1028', '#F0405A', clamp(.42 + .30 * Math.sin(a * 11 + t * 3) * k));
  lathe(B, u, w, [[1.02, y + .015, .72, 0, -.02], [.98, y + .06, .70], [.80, y + .16, .68], [.60, y + .36, .68], [.44, y + .62, .7], [.30, y + .88, .74], [.21, y + 1.04, .78]], (a, t) => red(a, t).lerp(col('#5A0A1E'), .25), { seg: 66, fold: (a, t) => .11 * (1 - t) * Math.sin(a * 11 + 1) + .05 * (1 - t) * Math.sin(a * 5), shine: .22 });
  const slim = [[.50, y + .03, .8], [.36, y + .3, .82], [.285, y + .62, .82], [.262, y + .80, .8], [.225, y + .92, .8], [.176, y + 1.05, .82], [.19, y + 1.15, .8], [.222, y + 1.26, .8], [.2, y + 1.33, .78]];
  lathe(B, u, w + .16, slim, (a, t) => mix3('#2E0310', '#7A0A20', '#B0183A', .5 + .4 * Math.sin(a * 6 + t * 12)), { seg: 40, shine: .3 });
  { const l = []; for (let i = 0; i < 230; i++) { const v = (i * .6180) % 1, a = .1 + (i * .7548) % 1 * 2.94; l.push([a, y + .05 + v * 1.26, i % 7 ? .011 : .017, i % 9 === 4 ? '#5FD8D0' : i % 3 ? '#FF6A80' : '#FFD0C0']); } for (let i = 0; i < 26; i++) { const t = i / 26; l.push([1.15 + t * .75, y + .08 + t * .85, .017, i % 3 ? '#5FD8D0' : '#FFE3D0']); } studs(B, u, w + .16, slim, l, .9); }
  for (const [dv, r, s] of [[0, .33, 0], [.065, .355, 1], [.125, .335, 2]]) lathe(B, u, w, [[r * .86, y + 1.17 + dv, .62], [r, y + 1.20 + dv, .64], [r * .97, y + 1.245 + dv, .62], [r * .82, y + 1.26 + dv, .6]], (a, t) => red(a + s, t, .8), { seg: 36, fold: a => .05 * Math.sin(a * 7 + s * 2), shine: .4 });
  form(B, u, y, w); for (let i = 0; i < 14; i++) { const a = .25 + (i * 2.399) % 2.6, t = (i * .618) % 1, r = .23 + .34 * Math.pow(1 - t, 1.6); star(B, G, u - Math.cos(a) * r, y + .12 + t * 1.05, w + Math.sin(a) * r * .85 + .08, i % 6 ? .06 : .2, i % 5 === 2 ? '#8FE3DC' : i % 2 ? '#FFB0A8' : '#FFE3C0', i % 6 ? 0 : 1); }
}
function champagne(B, G, u, y, w) {    // satin cut on the bias, swinging out to one side
  lathe(B, u, w, [[.80, y + .05, .66, -.16], [.70, y + .15, .66, -.12], [.52, y + .36, .68, -.07], [.37, y + .62, .74, -.02], [.275, y + .84, .8], [.225, y + .96, .8], [.172, y + 1.08, .82], [.186, y + 1.17, .8], [.212, y + 1.27, .8], [.20, y + 1.33, .74], [.15, y + 1.345, .5]], (a, t) => mix3('#B98E68', '#F1DDC0', '#FFFaf0', clamp(.56 + .34 * Math.sin(a * 7 + t * 9))), { seg: 60, fold: (a, t) => .10 * Math.pow(1 - t, 1.5) * Math.sin(a * 8 + t * 5), shine: .55 });
  for (const q of [-1, 1]) line(B, [[u + q * .13, y + 1.33], [u + q * .10, y + 1.46]], .014, w + .09, '#F6E4CF', 1); form(B, u, y, w); bead(B, u, y + 1.36, w + .1, .02, '#FFFFFF', 1); star(B, G, u - .1, y + 1.0, w + .4, .3, '#FFF6E0');
}
function kebaya(B, G, u, y, w) {       // the batik wrapped straight, a jacket of beads over it, the sash and its gold flower
  const wrap = [0, .2, .4, .6, .7, .84].map(q => [.185 + .055 * Math.min(1, q / .7), y + .03 + q, .8]), top = [[.295, y + .70, .82], [.275, y + .80, .82], [.255, y + .90, .82], [.205, y + 1.0, .82], [.172, y + 1.08, .82], [.186, y + 1.17, .8], [.216, y + 1.27, .78], [.20, y + 1.35, .72], [.14, y + 1.39, .7]];
  lathe(B, u, w, wrap, plain('#3A2018'), { seg: 30, shine: .06 }); lathe(B, u, w, [[.189, y + .03, .8], [.193, y + .09, .8]], plain('#D9A04A'), { seg: 30, shine: .2 });
  { const l = [], f = (a, v, z, c) => { for (const [x, d] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) l.push([a + x * z * 5.4, v + d * z * 1.25, z, c]); l.push([a, v, z * .7, '#FFE09A']); }; for (let j = 0; j < 5; j++) for (let i = 0; i < 12; i++) f(TAU * (i + (j % 2) / 2) / 12, y + .16 + j * .115, .021, '#D08C3A'); for (let j = 0; j < 12; j++) l.push([1.72, y + .06 + j * .056, .034, j % 2 ? '#F0C668' : '#A8642A', .9]); studs(B, u, w, wrap, l, .2); }
  lathe(B, u, w, top, (a, t) => mix3('#4E0818', '#8E142C', '#B8304C', .5 + .3 * Math.sin(a * 5)), { seg: 40, shine: .3 });
  { const l = []; for (let i = 0; i < 150; i++) l.push([.05 + (i * .7548) % 1 * 3.04, y + .74 + (i * .6180) % 1 * .6, .010, i % 3 ? '#FF9C8C' : '#FFE3C0']); for (let i = 0; i < 26; i++) l.push([TAU * i / 26, y + .70, .030, '#C0506A', 1], [TAU * i / 26, y + .715, .011, '#FFE3C0']); for (let i = 0; i < 7; i++) l.push([1.57, y + .98 + i * .055, .018, '#F0C668']); studs(B, u, w, top, l, .8); }
  for (const q of [-1, 1]) sheet(B, 10, 9, (t, s) => { const a = TAU * s, r = .066 - .026 * t, N = V(-Math.cos(a), .25, Math.sin(a)).normalize(), [k, h] = lamps(N, .15), c = mixc('#8E142C', '#D0687C', .3 + .15 * Math.sin(a * 2)).multiplyScalar(k); c.r += h; return [u + q * (.2 + .16 * Math.sin(t * 1.6)) - Math.cos(a) * r, y + 1.32 - t * .56, w + .02 + t * .10 + Math.sin(a) * r, c]; });
  sheet(B, 14, 5, (t, s) => { const x = (s - .5) * (.10 + .16 * t), z = Math.sin(s * 9 + t * 5) * .03 * t; return [u + .20 + .05 * t + x, y + .98 - t * .80 - Math.abs(Math.sin(s * 5)) * .05 * t, w + .20 + z, mix3('#4E0818', '#A0203A', '#E05A70', .5 + .4 * Math.sin(s * 9 + t * 5))]; });
  bead(B, u + .16, y + .99, w + .2, .045, '#FFDF98', 1); star(B, G, u + .16, y + .99, w + .32, .42, '#FFE3A0'); form(B, u, y, w); for (let i = 0; i < 16; i++) { const a = .3 + (i * 2.399) % 2.5, t = (i * .618) % 1; star(B, G, u - Math.cos(a) * .22, y + .74 + t * .55, w + Math.sin(a) * .2 + .05, .07, i % 2 ? '#FFC9A0' : '#FFE9C8', 0); }
}
function* hygieia(B, G, L, { column, garland }) {
  const TOP = H - 1.2, W0 = 1.25, W1 = 6.75, D0 = 7.55, D1 = 9.25, STEP = .34;
  // two marble steps, the walls that are left, and the band the name is cut in
  B.box(0, L, 0, .17, -.3, .62, IVORY_D); B.box(0, L, .17, STEP, -.3, .42, IVORY);
  for (const [a, b] of [[0, W0], [W1, D0], [D1, L]]) { B.box(a, b, STEP, TOP, -.5, .06, IVORY); if (b - a > 1) { B.box(a + .2, b - .2, STEP + .3, TOP - .35, .06, .09, '#FFE9D6'); B.box(a + .3, b - .3, STEP + .4, TOP - .45, .09, .1, IVORY_D); } }
  B.box(0, L, TOP, TOP + .14, -.4, .5, IVORY); B.box(0, L, TOP + .14, H - .7, -.4, .24, IVORY); B.box(0, L, H - .7, H - .02, -.4, .2, '#FFE6CC', { own: .74, kind: 2 }); B.box(0, L, H - .72, H - .68, -.3, .26, GOLD); B.box(-.03, L + .03, H, H + .28, -.3, .66, IVORY); for (let u = .06; u < L; u += .3) B.box(u, u + .15, H - .12, H, .2, .5, IVORY); yield;
  for (const u of [.42, W1 + .38, D1 + .42]) { column(B, u, STEP, TOP, .14, .27, IVORY, 12); yield; }
  // the window: a gold line round it, glass from the step to the band
  B.box(W0, W1, STEP, STEP + .16, -.3, .2, IVORY); for (const u of [W0, W1 - .07]) B.box(u, u + .07, STEP + .16, TOP, -.12, .1, GOLD); B.box(W0, W1, STEP + .16, STEP + .22, -.12, .22, GOLD); B.box(W0, W1, TOP - .08, TOP, -.12, .22, GOLD);
  // blush silk in long folds, brighter where the lamps fall, drawn aside at both ends
  const at = [2.35, 4.05, 5.72], y = [.62, .92, .62], fl = STEP + .2;
  sheet(B, 10, 110, (t, s) => { const u = W0 - .2 + (W1 - W0 + .4) * s, f = Math.sin(s * 95), g = at.reduce((q, m) => Math.max(q, Math.exp(-Math.pow((u - m) / .8, 2) - Math.pow((t - .55) * 1.7, 2))), 0); return [u, fl + (TOP - fl) * t, -2.0 + f * .06, mix3('#6A3440', '#D9968E', '#FFE6D2', clamp(.16 + .62 * g + .13 * f))]; });
  B.quad(B.at(W0, fl, .05), B.at(W1, fl, .05), B.at(W1, fl, -2.1), B.at(W0, fl, -2.1), '#C99A88', { own: .95, kind: 2, color2: '#E9BFA6' }); B.quad(B.at(W0, TOP - .1, .05), B.at(W1, TOP - .1, .05), B.at(W1, TOP - .1, -2.1), B.at(W0, TOP - .1, -2.1), '#F3C8A8', { own: .74, kind: 2 }); for (const u of [W0 + .014, W1 - .014]) B.quad(B.at(u, fl, .05), B.at(u, fl, -2.1), B.at(u, TOP, -2.1), B.at(u, TOP, .05), '#C98A80', { own: .8, kind: 2, color2: '#F0BFAE', n: B.nrm(0, 0, 1) });
  for (const q of [0, 1]) sheet(B, 14, 16, (t, s) => { const tie = Math.exp(-Math.pow((t - .36) / .14, 2)), w = (.95 - .62 * tie - .25 * (1 - t)) * s, f = Math.sin(s * 22 + t * 2), u = q ? W1 - .07 - w : W0 + .07 + w; return [u, fl + (TOP - fl) * t, -.25 + f * .045 - .15 * s, mix3('#7A3A44', '#E3A79C', '#FFEBDC', clamp(.42 + .34 * f + .15 * t))]; });
  for (const q of [0, 1]) { const u = q ? W1 - .28 : W0 + .28; bead(B, u, fl + 1.24, -.1, .06, '#F0C668'); line(B, [[u, fl + 1.2], [u + (q ? .04 : -.04), fl + .8]], .05, -.09, '#F0C668', .95); } yield;
  // the three, the crimson one highest
  for (const [i, m] of at.entries()) { round(B, m, -1.02, i === 1 ? .98 : .78, fl, y[i] - (i === 1 ? .08 : .045), '#F1D9C6'); if (i === 1) round(B, m, -1.02, .84, y[i] - .08, y[i], '#FFEBDC'); else round(B, m, -1.02, .66, y[i] - .045, y[i], '#FFEBDC'); } yield;
  champagne(B, G, at[0], y[0], -1.02); yield; crimson(B, G, at[1], y[1], -1.02); yield; kebaya(B, G, at[2], y[2], -1.02); yield;
  for (const m of at) { star(B, G, m, TOP - .15, -.6, .55, '#FFF1D2'); star(B, G, m, 2.2, -1.6, 3.6, '#3E2016', 0); }
  // a chandelier of small lights over them
  for (let k = 0; k < 3; k++) for (let i = 0; i < 9 + k * 4; i++) { const a = TAU * i / (9 + k * 4); star(B, G, at[1] - Math.cos(a) * (.22 + k * .2), TOP - .72 + k * .19, -1.25 + Math.sin(a) * (.22 + k * .2), .1, i % 3 ? '#FFE3B0' : '#FFFFFF', 0); }
  // the door under its pediment, and a carpet to the kerb
  { const m = (D0 + D1) / 2, h = 3.05; B.box(D0, D1, h + .1, TOP, -.5, .06, IVORY); sheet(B, 6, 8, (t, s) => { const x = s * 2 - 1; return [m + x * 1.1, STEP + (h - STEP + .2) * t, -2, mix3('#7A4238', '#E9B08C', '#FFEFD8', Math.exp(-(x * x * .9 + Math.pow((t - .6) * 1.6, 2))))]; }); B.quad(B.at(D0, STEP + .02, .06), B.at(D1, STEP + .02, .06), B.at(D1, STEP + .02, -2), B.at(D0, STEP + .02, -2), '#A8404E', { own: .8, kind: 2 });
    for (const [a, b] of [[D0, D0 + .14], [D1 - .14, D1]]) B.box(a, b, STEP, h + .1, -.4, .16, IVORY); for (const u of [D0 + .14, m - .035, D1 - .21]) B.box(u, u + .07, STEP, h, -.3, -.22, GOLD); B.box(D0 + .14, D1 - .14, h - .06, h, -.3, -.2, GOLD); for (const q of [-.16, .12]) B.box(m + q, m + q + .04, 1.25, 2.1, -.22, -.12, GILT, { own: .95, kind: 2 });
    B.box(D0 - .16, D1 + .16, h + .1, h + .26, -.1, .42, IVORY); B.tri([B.at(D0 - .22, h + .26, .3), B.at(D1 + .22, h + .26, .3), B.at(m, h + .84, .3)], [[0, 1, 2]], '#FFE6CC', B.nrm(0, 0, 1), { own: .72, kind: 2 }); for (const q of [-1, 1]) { const e = q < 0 ? D0 - .24 : D1 + .24; B.quad(B.at(e, h + .26, 0), B.at(e, h + .26, .46), B.at(m, h + .93, .46), B.at(m, h + .93, 0), IVORY, { n: B.nrm(q * .4, .9, .2) }); B.quad(B.at(e, h + .26, .46), B.at(e, h + .36, .46), B.at(m, h + 1.03, .46), B.at(m, h + .93, .46), IVORY, { n: B.nrm(0, .1, 1) }); } gem(B, m, h + .5, .36, .10, .05, '#F0C668'); star(B, G, m, h + .5, .5, .6, '#FFE3A0'); star(B, G, m, 2.8, -1, 1.2, '#FFE9C8');
    B.quad(B.at(D0 + .3, .19, .435), B.at(D1 - .3, .19, .435), B.at(D1 - .3, .19, .635), B.at(D0 + .3, .19, .635), '#A0304A', { own: .7, kind: 2 }); B.quad(B.at(D0 + .3, .02, .635), B.at(D1 - .3, .02, .635), B.at(D1 - .3, .02, 3.2), B.at(D0 + .3, .02, 3.2), '#A0304A', { own: .62, kind: 2, color2: '#6A1C38' });
    // an olive tree in a marble pot on either side: the plant of Greek temples
    for (const u of [D0 - .02, D1 + .02]) { const w = .98; lathe(B, u, w, [[.16, 0], [.2, .06], [.15, .12], [.27, .42], [.3, .5], [.26, .52]], plain('#F6E2D0'), { seg: 14 }); lathe(B, u, w, [[.035, .5], [.03, 1.35]], plain('#7A5A48'), { seg: 6 }); lathe(B, u, w, Array.from({ length: 11 }, (_, i) => { const q = -1.5 + 3 * i / 10; return [Math.max(.02, Math.cos(q) * .42), 1.68 + Math.sin(q) * .42]; }), plain('#2F5238'), { seg: 20 }); { const b = Array.from({ length: 11 }, (_, i) => { const q = -1.5 + 3 * i / 10; return [Math.max(.02, Math.cos(q) * .43), 1.68 + Math.sin(q) * .43]; }), l = []; for (let i = 0; i < 190; i++) { const q = -1 + 2 * (i + .5) / 190; l.push([i * 2.399, 1.68 + q * .42, .034, ['#5E8A56', '#8FB070', '#BFD09A', '#47704A'][i % 4], 1.8]); } studs(B, u, w, b, l, .05); } for (let i = 0; i < 12; i++) { const a = i * 2.399, q = -1 + 2 * (i + .5) / 12, r = .44 * Math.sqrt(1 - q * q); star(B, G, u - Math.cos(a) * r, 1.68 + q * .44, w + Math.sin(a) * r, .11, '#FFE0A0', 0); } } }
  yield; garland(B, G, .3, L - .3, H + .44, .62, .2, 4, B.shop);
}

export const HOUSES = { sapphire, hygieia };
