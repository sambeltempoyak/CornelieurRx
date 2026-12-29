// The signs of the six houses on Oxford Street (docs/shops.md). Each house has more than one: a finger held on a sign changes it (screens/shops.js),
// and what she chose is kept in her game (S.signs). The first in each list hangs there until she chooses. A sign is built in the street's own metres
// from flat pieces (B, a Build of ui/street3d.js) and lights (G). s: which side of the road, -1 left, 1 right.
import * as T from '../../vendor/three/three.module.min.js';
import { LETTERS } from './street-letters.js';

export const HALF = 8.4;                                   // from the middle of the road to the fronts
export const col = h => new T.Color(h), V = (x, y, z) => new T.Vector3(x, y, z), TAU = Math.PI * 2, GOLD = '#E3B65C';
export const mixc = (a, b, t) => col(a).lerp(col(b), t);

/* ---------- what they are made of ---------- */
// glyphs cut by tools/titles.py as straight runs, turned here into flat shapes
export function glyphShape(path, k) {
  const sp = new T.ShapePath();
  for (const [, s] of path.matchAll(/M([^MZ]*)Z?/g)) { const n = (s.match(/-?\d+/g) || []).map(v => v * k); sp.moveTo(n[0], n[1]); for (let i = 2; i + 1 < n.length; i += 2) sp.lineTo(n[i], n[i + 1]); }
  return sp.toShapes(false);
}
const area = p => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a.x * b.y - b.x * a.y; }, 0);
// one glyph: to(x, y) says where a point of it stands in the world. o.uv(x, y): what the shader is told about that point
export function letter(B, g, to, cap, color, own, o = {}) {
  for (const sh of glyphShape(g[1], cap / 100)) { const geo = new T.ShapeGeometry(sh, 1), p = geo.attributes.position, pts = [], uv = []; for (let i = 0; i < p.count; i++) { const v = to(p.getX(i), p.getY(i)); pts.push(v); if (o.uv) uv.push(o.uv(v.x, v.y)); } const ix = geo.index.array, tris = []; for (let i = 0; i < ix.length; i += 3) tris.push([ix[i], ix[i + 1], ix[i + 2]]); B.tri(pts, tris, color, V(0, 0, 1), { own, kind: o.kind || 2, uv: o.uv ? uv : null }); geo.dispose(); }
}
const wide = (w, cap) => LETTERS[w].reduce((a, g) => a + g[0], 0) / 100 * cap;
// a word along a line: to(along, up)
function word(B, w, to, cap, color, own, o) { let u = 0; for (const g of LETTERS[w]) { const at = u; letter(B, g, (x, y) => to(at + x, y), cap, color, own, o); u += g[0] / 100 * cap; } }
// a word painted by a sign-writer: the letter and its shade
function painted(B, w, to, cap, color, shade, o) { word(B, w, (x, y) => to(x + cap * .045, y - cap * .045, .035), cap, shade, .5, o); word(B, w, (x, y) => to(x, y, .06), cap, color, 1.05, o); }
export const plate = (B, pts, z, color, o = {}) => { const tr = T.ShapeUtils.triangulateShape(pts.map(p => new T.Vector2(p[0], p[1])), []); B.tri(pts.map(p => V(p[0], p[1], z)), tr, color, V(0, 0, 1), o); };
const grow = (pts, d) => { const c = pts.map(p => new T.Vector2(p[0], p[1])), s = area(c) > 0 ? 1 : -1; return c.map((p, i) => { const a = c[(i + c.length - 1) % c.length], b = c[(i + 1) % c.length], n1 = p.clone().sub(a).normalize(), n2 = b.clone().sub(p).normalize(), m = new T.Vector2(n1.y + n2.y, -n1.x - n2.x), k = m.lengthSq() < 1e-6 ? 0 : d * s * 2 / m.lengthSq(); return [p.x + m.x * k, p.y + m.y * k]; }); };
export const LAMP = { own: 1, kind: 2 };
const IRON = '#211A33', round = (cx, cy, r, n = 16, a0 = 0, a1 = TAU) => Array.from({ length: n }, (_, i) => { const a = a0 + (a1 - a0) * i / (a1 - a0 > 6.2 ? n : n - 1); return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
// a case of this outline, t deep: a rim d wider than its face, its sides, the face
function slab(B, shape, z, t, d, rim, side, face, own = .6) {
  const out = grow(shape, d); plate(B, out, z, rim, { own: .62, kind: 2 }); for (let i = 0; i < out.length; i++) { const a = out[i], b = out[(i + 1) % out.length]; B.quad(V(a[0], a[1], z), V(b[0], b[1], z), V(b[0], b[1], z - t), V(a[0], a[1], z - t), side, { n: V(b[1] - a[1], a[0] - b[0], 0).normalize(), own: .42, kind: 2 }); }
  plate(B, shape, z + .015, face, { own, kind: 2 });
}
// a line drawn round inside an outline, between d0 and d1 from its edge
function band(B, shape, d0, d1, z, color, own = .9) { const a = grow(shape, -d0), b = grow(shape, -d1); for (let i = 0; i < a.length; i++) { const j = (i + 1) % a.length; B.quad(V(...a[i], z), V(...a[j], z), V(...b[j], z), V(...b[i], z), color, { n: V(0, 0, 1), own, kind: 2 }); } }
// a rod or a tube seen from the front: through these points, w thick
function stroke(B, pts, w, z, color, own = .9) { for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L * w / 2, ny = (b[0] - a[0]) / L * w / 2; B.quad(V(a[0] - nx, a[1] - ny, z), V(b[0] - nx, b[1] - ny, z), V(b[0] + nx, b[1] + ny, z), V(a[0] + nx, a[1] + ny, z), color, { n: V(0, 0, 1), own, kind: 2 }); } }
const ball = (B, x, y, z, r, color, own = .9) => { plate(B, round(x, y, r, 12), z, color, { own, kind: 2 }); plate(B, round(x - r * .28, y + r * .3, r * .36, 8), z + .01, '#FFF6DC', { own: own * 1.05, kind: 2 }); };
// from the wall out into the street: where a sign w wide begins and ends, gap from the stone
const reach = (s, gap, w) => (s < 0 ? [-HALF + gap, -HALF + gap + w] : [HALF - gap - w, HALF - gap]);

const mix3 = (a, b, c, t) => (t < .5 ? col(a).lerp(col(b), t * 2) : col(b).lerp(col(c), t * 2 - 1));
// a sheet of points, each with its own colour: at(u, v) -> [Vector3, Color]
function skin(B, n, m, at, own = 1) { const a0 = B.n; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const [p, c] = at(i / n, j / m); B.p.push(p.x, p.y, p.z); B.c.push(c.r * own, c.g * own, c.b * own); B.nn.push(0, 0, 0); B.k.push(2, B.shop); B.u.push(0, 0); }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = a0 + i * (m + 1) + j; B.i.push(q, q + 1, q + m + 2, q, q + m + 2, q + m + 1); } B.n += (n + 1) * (m + 1); }
// a smooth outline through [radius, height] points
const prof = pts => { const c = new T.CatmullRomCurve3(pts.map(p => V(p[0], p[1], 0)), false, 'centripetal'); return t => { const p = c.getPoint(t); return [Math.max(0, p.x), p.y]; }; };
// a turned body (bell, flask, pole), seen from the front with true depth. tone(angle, height 0..1) -> colour
function body(B, cx, f, z, tone, { rows = 26, cols = 18, own = 1, deep = 1 } = {}) { skin(B, rows, cols, (t, u) => { const [r, y] = f(t), a = -Math.PI / 2 + Math.PI * u; return [V(cx + Math.sin(a) * r, y, z + Math.cos(a) * r * deep), tone(a, t)]; }, own); }
// lit from the upper right, a soft second light from the left, a bright line where the lamp shows in it
const metal = (dk, md, lt, sp = 1) => a => { const k = Math.max(0, Math.cos(a - .62)), c = mix3(dk, md, lt, Math.min(1, .04 + .70 * k ** 1.35 + .16 * Math.max(0, Math.cos(a + 1.15)))); const h = Math.exp(-(((a - .72) / .13) ** 2)) * sp; return c.lerp(col('#FFF8E4'), Math.min(.9, h)); };
const BRASS = () => metal('#3E260A', '#B57A1E', '#FFD777'), ringB = (B, cx, y, r, h, z, o = {}) => body(B, cx, prof([[r * .9, y - h / 2], [r * 1.04, y - h * .3], [r * 1.08, y], [r * 1.04, y + h * .3], [r * .9, y + h / 2]]), z, BRASS(), { rows: 6, cols: 14, ...o });
// a glass globe with a lamp in it: bright in the middle, its own colour at the edge
function globe(B, x, y, z, r, edge, mid, core, own = 1.05) { skin(B, 7, 26, (t, u) => { const a = TAU * u, k = t * r, q = Math.min(1, Math.hypot(Math.cos(a) * k - r * .12, Math.sin(a) * k - r * .16) / r); return [V(x + Math.cos(a) * k, y + Math.sin(a) * k, z + Math.sqrt(Math.max(0, 1 - t * t)) * r * .5), mix3(core, mid, edge, Math.min(1, q ** 1.35))]; }, own); }
const DW = (L, cap) => L.reduce((a, g) => a + g[0], 0) / 100 * cap;
function line(B, L, to, cap, color, own) { let u = 0; for (const g of L) { const at = u; letter(B, g, (x, y) => to(at + x, y), cap, color, own); u += g[0] / 100 * cap; } }
function arm(B, s, x, y, z, w = .13) { stroke(B, [[s * HALF, y], [x, y]], w, z, IRON, .9); stroke(B, [[s * HALF, y + w * .3], [x, y + w * .3]], w * .22, z + .01, '#6A5C92', .9); plate(B, [[s * HALF - s * .14, y - .32], [s * HALF, y - .32], [s * HALF, y + .32], [s * HALF - s * .14, y + .32]], z + .01, IRON, { own: .9, kind: 2 }); }
const curl2 = (ox, oy, R, dir, turns = 2.2, a0 = 0) => Array.from({ length: 24 }, (_, i) => { const q = i / 23, a = a0 + dir * q * turns * Math.PI, k = R * (1 - .8 * q); return [ox + Math.cos(a) * k, oy + Math.sin(a) * k]; });

/* ---------- the signs ---------- */
// Dorothy's: a milk-bar sign of 1951. A long enamel pan with round ends, the name written in one glass tube, and her crystal on a disc of its own.
function neon(B, G, s, shop, { z: d, w, y0, y1 }) {
  B.shop = shop; const z = -d, [x0, x1] = reach(s, .5, w), r = (y1 - y0) / 2, m = (y0 + y1) / 2, t = .34, free = s < 0 ? x1 : x0, NAVY = '#14306E', ICE = '#F2FAFF', BLUE = '#2F8CFF', CORAL = '#FF7C68', SUN = '#FFD66B';
  for (const q of [.3, .7]) stroke(B, [[s * HALF, y1 + 2.1], [x0 + w * q, y1 - .1]], .05, z - t / 2, IRON, .8);                    // rods to the wall
  for (const y of [y0 + .35, y1 - .35]) stroke(B, [[s * HALF, y], [(x0 + x1) / 2, y]], .14, z - t / 2, IRON, .8);
  const pan = [...round(x1 - r, m, r, 9, -Math.PI / 2, Math.PI / 2), ...round(x0 + r, m, r, 9, Math.PI / 2, Math.PI * 1.5)]; slab(B, pan, z, t, .09, '#E8EEF8', '#7F90B4', NAVY, .55); band(B, pan, .13, .19, z + .03, CORAL, 1.12);
  // the name, rising as a sports shirt has it, and the stroke under it
  const cap = (w - 2 * r * .55) / wide("Dorothy's", 1), W = wide("Dorothy's", cap), th = .075, c = Math.cos(th), sn = Math.sin(th), bx = (x0 + x1) / 2 - W / 2 * c + .02, by = m - cap * .30 - W / 2 * sn, to = dz => (x, y) => V(bx + x * c - y * sn, by + x * sn + y * c, z + dz);
  for (const [ox, oy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) word(B, "Dorothy's", (x, y) => to(.035)(x + ox * cap * .042, y + oy * cap * .042), cap, BLUE, .8);
  word(B, "Dorothy's", to(.06), cap, ICE, 1.25);
  { const n = 9, a = W * .2, b = W * .97, up = [], dn = []; for (let i = 0; i <= n; i++) { const q = i / n, x = a + (b - a) * q, y = -cap * (.27 + .05 * Math.sin(q * Math.PI)), h = cap * (.012 + .05 * Math.sin(Math.min(1, q * 1.5) * Math.PI) ** .8); up.push(to(.05)(x, y + h)); dn.push(to(.05)(x, y - h)); } for (let i = 0; i < n; i++) B.quad(dn[i], dn[i + 1], up[i + 1], up[i], CORAL, { n: V(0, 0, 1), own: 1.12, kind: 2 }); }
  for (let i = 0; i < 4; i++) G.add(x0 + r + (w - 2 * r) * i / 3, m, z + .12, 2.3, '#16357E', 0, shop);
  // the crystal: six round a ring, as her insulin pattern was printed in 1951
  { const cx = s < 0 ? x0 + r * .95 : x1 - r * .95, cy = y1 + r * .42, R = r * .98, zz = z + .07, disc = round(cx, cy, R, 20); slab(B, disc, zz, t + .07, .08, '#E8EEF8', '#7F90B4', NAVY, .55); band(B, disc, .1, .15, zz + .03, SUN, 1.1);
    const ring = round(cx, cy, R * .27, 14); band(B, ring, 0, .05, zz + .04, ICE, 1.2); plate(B, round(cx, cy, R * .09, 8), zz + .04, CORAL, { own: 1.15, kind: 2 });
    for (let i = 0; i < 6; i++) { const a = TAU * i / 6 + Math.PI / 6, px = cx + Math.cos(a) * R * .56, py = cy + Math.sin(a) * R * .56; stroke(B, [[cx + Math.cos(a) * R * .3, cy + Math.sin(a) * R * .3], [px, py]], .035, zz + .035, BLUE, .9); plate(B, round(px, py, R * .115, 8), zz + .04, i % 2 ? SUN : ICE, { own: 1.2, kind: 2 }); }
    G.add(cx, cy, zz + .1, 1.7, '#5A4A2A', 0, shop); }
  // three rods with a ball each at the open end, the way that summer ended everything
  for (const [a, len, cc] of [[.62, .8, SUN], [.08, 1.05, CORAL], [-.46, .75, '#8FD0FF']]) { const ox = free + s * r, dx = -s * Math.cos(a), dy = Math.sin(a); stroke(B, [[ox + dx * r, m + dy * r], [ox + dx * (r + len), m + dy * (r + len)]], .04, z - .02, '#C9D2E4', .7); ball(B, ox + dx * (r + len), m + dy * (r + len), z, .13, cc, 1.1); }
  B.shop = 0;
}

// Barber & Surgeon: the pole is the arm. A plaque of oxblood enamel hangs under it, lettered the way a sign-writer does a window: one word on an arch, one on a line, the & between.
function pole(B, G, s, shop, { z: d, w, y0, y1 }) {
  B.shop = shop; const z = -d, [x0, x1] = reach(s, .38, w), cx = (x0 + x1) / 2, sag = .7, hw = w / 2, R = (hw * hw + sag * sag) / (2 * sag), yc = y1 - R, ys = y1 - sag, A = Math.asin(hw / R), OX = '#8C1F36', CREAM = '#FFF3D2', free = s < 0 ? x1 + .3 : x0 - .3, py = y1 + .66, pr = .25;
  const top = Array.from({ length: 13 }, (_, i) => { const a = A - 2 * A * i / 12; return [cx + R * Math.sin(a), yc + R * Math.cos(a)]; }), shape = [[x0, y0 + .2], [x0 + .2, y0], [x1 - .2, y0], [x1, y0 + .2], ...top];
  slab(B, shape, z, .3, .12, '#FFF1DE', '#C9B49C', OX); band(B, shape, .13, .165, z + .03, GOLD, .85);
  // the lettering
  const cap = .6, k = Math.min(1, (w - .62) / wide('SURGEON', cap)), W = wide('SURGEON', cap) * k; painted(B, 'SURGEON', (x, y, dz) => V(cx - W / 2 + x * k, y0 + .4 + y, z + dz), cap, CREAM, '#4E1020');
  const Rb = R - .36 - cap, Wb = wide('BARBER', cap); painted(B, 'BARBER', (x, y, dz) => { const a = (x - Wb / 2) / (Rb + cap * .5); return V(cx + (Rb + y) * Math.sin(a), yc + (Rb + y) * Math.cos(a), z + dz); }, cap, CREAM, '#4E1020');
  const ac = .9, aw = wide('&', ac), ay = y0 + 1.22; painted(B, '&', (x, y, dz) => V(cx - aw / 2 + x, ay + y, z + dz), ac, '#FFD778', '#4E1020');
  for (const q of [-1, 1]) { const a = cx + q * .78, b = cx + q * Math.min(hw - .42, 1.75), y = ay + ac * .42; B.quad(V(a, y, z + .04), V(b, y - .012, z + .04), V(b, y + .012, z + .04), V(a, y + .001, z + .04), GOLD, { n: V(0, 0, 1), own: .9, kind: 2 }); plate(B, [[a, y - .07], [a + q * .1, y], [a, y + .07], [a - q * .1, y]], z + .045, '#FFD778', LAMP); }
  // bulbs all round, running when the shop is lit
  { const ring = grow(shape, .0); let left = 0; for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let p = left; p < len; p += .4) { const q = p / len; G.add(a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, z + .09, .2, '#FFDFA0', 0, shop); } left = (.4 - (len - left) % .4) % .4; } }
  // the pole: red for surgery, white for barbering, turning (the shader paints it), a brass cap at each end and the bleeding bowl's ball
  { const n = 6, xa = s * HALF, len = Math.abs(free - xa); for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + Math.PI * i / n, b = -Math.PI / 2 + Math.PI * (i + 1) / n, P = (x, q) => V(x, py + Math.sin(q) * pr, z - .1 + Math.cos(q) * pr); B.quad(P(xa, a), P(free, a), P(free, b), P(xa, b), '#fff', { n: V(0, 0, 1), own: 1, kind: 4, uv: [[0, a / (Math.PI / 2)], [len, a / (Math.PI / 2)], [len, b / (Math.PI / 2)], [0, b / (Math.PI / 2)]] }); }
    for (const x of [xa - s * .14, free]) plate(B, [[x - .16, py - pr - .07], [x + .16, py - pr - .07], [x + .16, py + pr + .07], [x - .16, py + pr + .07]], z + .16, GOLD, { own: .85, kind: 2 });
    ball(B, free - s * .2, py, z + .17, .33, '#F0C668', .95); G.add(free - s * .2, py, z + .3, .9, '#8A6A30', 0, shop);
    for (const q of [-1, 1]) { const x = cx + q * hw * .62; stroke(B, [[x, py - pr], [x, yc + Math.sqrt(R * R - (x - cx) ** 2) + .1]], .075, z - .08, '#E9C36A', .9); plate(B, [[x - .11, py - pr - .05], [x + .11, py - pr - .05], [x + .11, py + pr + .05], [x - .11, py + pr + .05]], z + .16, GOLD, { own: .85, kind: 2 }); } }
  B.shop = 0;
}

// Mauveine: no board at all. One length of silk in Perkin's colour from a gilded pole, the name worked down it in gold, the drop of dye as a pendant.
function silk(B, G, s, shop, { z: d, w, y0, y1 }) {
  B.shop = shop; const z = -d, [x0, x1] = reach(s, .1, w), m = (x0 + x1) / 2, free = s < 0 ? x1 : x0, top = y1 - .14, tail = .62, n = 10, uv = (x, y) => [(x - x0) / w, (top - y) / (top - y0)], C = { kind: 3 };
  // the cloth, in strips so that it can stir; darker where the folds are, light coming up from the ledge
  const shade = q => mixc('#4E2380', '#9A5BCB', q * q), F = 5;
  for (let i = 0; i < n; i++) { const ya = top - (top - y0 - tail) * i / n, yb = top - (top - y0 - tail) * (i + 1) / n; for (let j = 0; j < F; j++) { const xa = x0 + w * j / F, xb = x0 + w * (j + 1) / F; B.quad(V(xa, yb, z), V(xb, yb, z), V(xb, ya, z), V(xa, ya, z), shade((i + 1) / n), { n: V(0, 0, 1), own: .66 * [.9, 1.06, .94, 1.08, .9][j], kind: 3, color2: shade(i / n), uv: [uv(xa, yb), uv(xb, yb), uv(xb, ya), uv(xa, ya)] }); } }
  for (const q of [-1, 1]) { const P = [[m, y0 + tail], [m + q * w / 2, y0 + tail], [m + q * w / 2, y0], [m, y0 + tail * .62]]; B.quad(...P.map(p => V(p[0], p[1], z)), shade(1), { n: V(0, 0, 1), own: .68, kind: 3, uv: P.map(p => uv(p[0], p[1])) }); }
  const gold = (pts, wd) => { for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L * wd / 2, ny = (b[0] - a[0]) / L * wd / 2, P = [[a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny], [a[0] + nx, a[1] + ny]]; B.quad(...P.map(p => V(p[0], p[1], z + .02)), '#F3CF7A', { n: V(0, 0, 1), own: .95, kind: 3, uv: P.map(p => uv(p[0], p[1])) }); } };
  for (const q of [-1, 1]) { const x = m + q * (w / 2 - .13), pts = []; for (let i = 0; i <= n; i++) pts.push([x, top - .12 - (top - .12 - y0 - tail) * i / n]); pts.push([x, y0 + .22], [m + q * .03, y0 + tail * .62 + .15]); gold(pts, .035); }
  gold([[x0 + .13, top - .12], [x1 - .13, top - .12]], .035);
  // the name, a letter to a line
  { const L = LETTERS.MAUVEINE, a = top - .42, b = y0 + tail + .12, st = (a - b) / L.length, cap = Math.min(st * .8, (w - .5) / 1.2); L.forEach((g, i) => { const gx = m - g[0] / 200 * cap, gy = a - st * i - (st + cap) / 2; letter(B, g, (x, y) => V(gx + x + cap * .04, gy + y - cap * .04, z + .03), cap, '#2E0F4E', .55, { ...C, uv }); letter(B, g, (x, y) => V(gx + x, gy + y, z + .05), cap, '#FFE9B4', 1.1, { ...C, uv }); }); }
  // the pole, its ends, the rings
  stroke(B, [[s * HALF, y1], [free - s * .36, y1]], .13, z - .06, '#D9AE55', .85); stroke(B, [[s * HALF, y1 + .035], [free - s * .36, y1 + .035]], .035, z - .05, '#FFF0C4', .95); ball(B, free - s * .46, y1, z - .04, .19, '#F0C668', 1); plate(B, [[s * HALF - s * .16, y1 - .3], [s * HALF, y1 - .3], [s * HALF, y1 + .3], [s * HALF - s * .16, y1 + .3]], z - .05, GOLD, { own: .8, kind: 2 });
  stroke(B, [[s * HALF, y1 + 1.5], [m, y1 + .06]], .03, z - .07, '#B98A3C', .7);
  for (let i = 0; i <= 4; i++) stroke(B, [[x0 + .12 + (w - .24) * i / 4, y1 - .11], [x0 + .12 + (w - .24) * i / 4, top + .0]], .05, z + .01, '#FFE3A0', .95);
  G.add(free - s * .46, y1 + .02, z + .1, .9, '#FFE9B8', 1, shop);
  for (const q of [-1, 1]) { const P = [[m + q * w / 2, y0], [m, y0 + tail * .62]], Q = P.map(([x, y]) => [x, y - .16]), Z = [P[0], P[1], Q[1], Q[0]]; B.quad(...Z.map(p => V(p[0], p[1], z + .01)), '#F3CF7A', { n: V(0, 0, 1), own: .9, kind: 3, uv: Z.map(p => uv(p[0], p[1])) }); }   // a gold fringe
  // the drop: what Perkin found at the bottom of his flask, hung as a jewel from the end of the pole
  { const cx = free - s * .46, cy = y1 - .92, k = .46, P = [[0, 1.55], [.36, .78], [.72, .2], [.82, -.2], [.7, -.62], [.4, -.9], [0, -1], [-.4, -.9], [-.7, -.62], [-.82, -.2], [-.72, .2], [-.36, .78]].map(([a, b]) => [cx + a * k, cy + b * k]);
    stroke(B, [[cx, y1 - .17], [cx, cy + 1.5 * k]], .035, z - .03, '#D9AE55', .9); plate(B, grow(P, .035), z - .02, '#F3CF7A', { own: 1, kind: 2 }); plate(B, P, z - .005, '#A45FD6', { own: .95, kind: 2 }); plate(B, P.slice(7, 11).concat([[cx - .1 * k, cy - .3 * k]]), z, '#D7A8F2', { own: 1, kind: 2 });
    const g = LETTERS.M[0], c2 = k * .62; letter(B, g, (x, y) => V(cx - g[0] / 200 * c2 + x, cy - .62 * k + y, z + .01), c2, '#FFF1CC', 1.1); G.add(cx, cy - .1, z + .1, 1.1, '#5A2C7A', 0, shop); }
  B.shop = 0;
}

// Jacob Bell: a chemist's label made large. Painted board with its corners cut in, gilded Caslon, hung on wrought iron under two swan-neck lamps, and a bell.
function board(B, G, s, shop, { z: d, w, y0, y1 }) {
  B.shop = shop; const z = -d, [x0, x1] = reach(s, .5, w), cx = (x0 + x1) / 2, r = .3, bar = y1 + .52, free = s < 0 ? x1 : x0, GREEN = '#0A5A46', GILT = '#FFE2A0';
  const Rc = w * .19, cut = (x, y, a0) => round(x, y, r, 5, a0, a0 - Math.PI / 2), shape = [...cut(x0, y0, Math.PI / 2), ...cut(x1, y0, Math.PI), ...cut(x1, y1, Math.PI * 1.5), ...round(cx, y1, Rc, 11, 0, Math.PI), ...cut(x0, y1, TAU)];
  slab(B, shape, z, .22, .1, GOLD, '#8E6A24', GREEN, .6);
  for (const q of [-1, 1]) plate(B, Array.from({ length: 9 }, (_, i) => { const a = Math.PI + Math.PI * i / 8; return [cx + q * w * .32 + Math.cos(a) * .62, y1 - .1 + Math.sin(a) * .8]; }), z + .02, '#178468', { own: .8, kind: 2 });   // where the lamps fall
  band(B, shape, .12, .155, z + .03, GILT, .9);
  // his name is a bell: gilded, in the crest
  { const k = Rc * 1.12, by = y1 - Rc * .38, P = [[.1, 1], [.19, .9], [.23, .62], [.33, .32], [.5, .1], [.56, 0], [-.56, 0], [-.5, .1], [-.33, .32], [-.23, .62], [-.19, .9], [-.1, 1]].map(([a, b]) => [cx + a * k, by + b * k]);
    plate(B, grow(P, .04), z + .035, '#04201A', { own: .5, kind: 2 }); plate(B, P, z + .05, '#F0C668', { own: 1, kind: 2 }); plate(B, [[-.36, .06], [-.25, .3], [-.16, .62], [-.12, .88], [-.03, .88], [-.08, .6], [-.16, .28], [-.24, .06]].map(([a, b]) => [cx + a * k, by + b * k]), z + .06, '#FFF6D8', { own: 1.1, kind: 2 }); plate(B, round(cx, by - .07 * k, .1 * k, 8), z + .045, '#E3B65C', { own: .95, kind: 2 }); plate(B, round(cx, by + 1.05 * k, .08 * k, 6), z + .05, '#F0C668', LAMP); G.add(cx, by + .5 * k, z + .1, 1.3, '#57401A', 0, shop); }
  const cap = Math.min(.74, (w - .56) / wide('JACOB', 1)), H = y1 - Rc * .42 - y0, gap = (H - 2 * cap) / 3, yb = y0 + gap * 1.05, ya = yb + cap + gap * .95;
  for (const [wd, y] of [['JACOB', ya], ['BELL', yb]]) { const W = wide(wd, cap); painted(B, wd, (x, yy, dz) => V(cx - W / 2 + x, y + yy, z + dz), cap, GILT, '#04201A'); }
  { const y = yb + cap + gap * .475; for (const q of [-1, 1]) B.quad(V(cx + q * .16, y, z + .04), V(cx + q * w * .3, y - .011, z + .04), V(cx + q * w * .3, y + .011, z + .04), V(cx + q * .16, y + .002, z + .04), GILT, { n: V(0, 0, 1), own: .9, kind: 2 }); plate(B, [[cx, y - .075], [cx + .085, y], [cx, y + .075], [cx - .085, y]], z + .045, GILT, LAMP); }
  // wrought iron: the bar, a scroll under it by the wall and one at its end, two links to the board
  stroke(B, [[s * HALF, bar], [free - s * .25, bar]], .11, z - .1, IRON, .9); const curl = (ox, oy, R, dir, turns = 2.2, a0 = 0) => Array.from({ length: 20 }, (_, i) => { const q = i / 19, a = a0 + dir * q * turns * Math.PI, k = R * (1 - .8 * q); return [ox + Math.cos(a) * k, oy + Math.sin(a) * k]; });
  stroke(B, curl(free - s * .25, bar + .3, .3, s, 2.2, -Math.PI / 2), .08, z - .1, IRON, .9); stroke(B, [[s * HALF, bar + 1.3], ...curl(s * (HALF - .62), bar + .5, .44, s, 1.8, s > 0 ? .3 : Math.PI - .3)], .08, z - .1, IRON, .9);
  for (const q of [-1, 1]) stroke(B, [[cx + q * w * .36, bar], [cx + q * w * .36, y1 + .08]], .045, z - .1, '#B98A3C', .8);
  // swan necks: up from the bar, over, and down to a brass shade in front of the board
  for (const q of [-1, 1]) { const x = cx + q * w * .32, top = bar + .34; stroke(B, [[x + q * .3, bar], [x + q * .3, top - .12], ...round(x + q * .15, top - .12, .15, 7, q > 0 ? 0 : Math.PI, q > 0 ? Math.PI : 0), [x, y1 + .12]], .04, z + .3, '#C79A4C', .9);
    plate(B, [[x - .2, y1 - .1], [x + .2, y1 - .1], [x + .09, y1 + .13], [x - .09, y1 + .13]], z + .32, '#E3B65C', { own: .9, kind: 2 }); G.add(x, y1 - .14, z + .36, .42, '#FFE9B8', 0, shop); G.add(x, y1 - .5, z + .2, 1.4, '#33290F', 0, shop); }
  B.shop = 0;
}
// Dorothy's: her name as a molecule. Eight lamps of coloured glass, bonded in a zigzag; the apostrophe is the smallest atom.
function atoms(B, G, s, shop, { z: d, w, y0, y1 }) {
  B.shop = shop; const z = -d, [x0, x1] = reach(s, .55, w), m = (x0 + x1) / 2, r = .60, L = LETTERS['atoms:DOROTHYS'], NAVY = '#14235C', n = 8, step = (y1 - y0 - 2 * r) / 7, amp = w / 2 - r, P = L.map((g, i) => [m + (i % 2 ? 1 : -1) * amp * -s, y1 - r - i * step]);
  const GL = { sun: ['#F2A21E', '#FFCB4D', '#FFF3C2'], ice: ['#C3D4F4', '#EFF6FF', '#FFFFFF'], coral: ['#F0533F', '#FF8F78', '#FFE0CF'], sky: ['#2F86E8', '#79BDFF', '#E2F4FF'] }, seq = ['sun', 'ice', 'coral', 'sky', 'ice', 'sun', 'coral', 'sky'];
  for (const y of [P[1][1], P[6][1]]) arm(B, s, m, y, z - .25);
  for (let i = 0; i < n - 1; i++) { const [a, b] = [P[i], P[i + 1]], L2 = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L2, ny = (b[0] - a[0]) / L2, two = i % 3 === 1; for (const q of two ? [-.13, .13] : [0]) { const A = [a[0] + nx * q, a[1] + ny * q], C = [b[0] + nx * q, b[1] + ny * q]; stroke(B, [A, C], two ? .13 : .19, z - .14, '#3A3E72', .8); stroke(B, [A, C], two ? .075 : .12, z - .13, '#F4F1FF', 1); } }
  // atoms on the outside of the bends, on short rods
  const side = (i, a, len, rr, k) => { const [x, y] = P[i], dx = Math.cos(a) * (P[i][0] > m ? 1 : -1), dy = Math.sin(a), e = [x + dx * (r + len), y + dy * (r + len)]; stroke(B, [[x, y], e], .075, z - .15, '#D9DDF2', .85); globe(B, e[0], e[1], z - .1, rr, ...GL[k], 1.05); G.add(e[0], e[1], z + .1, rr * 3.4, '#4A3A30', 0, shop); return e; };
  P.forEach((p, i) => { if (i === 0) side(i, .9, .34, .15, 'sky'); if (i % 2 === (s < 0 ? 1 : 1)) side(i, i === 7 ? -.5 : .12, .3, .15, ['coral', 'sun', 'sky', 'ice'][(i - 1) / 2 % 4]); });
  P.forEach(([x, y], i) => { const g = L[i], c = GL[seq[i]], cap = .66, D = round(x, y, r, 32); slab(B, D, z, .26, .075, '#FFF1D6', '#7F86B4', NAVY, .62); skin(B, 5, 32, (t, u) => { const a = TAU * u; return [V(x + Math.cos(a) * r * .97 * t, y + Math.sin(a) * r * .97 * t, z + .02), mix3('#27479E', '#182F78', '#0F1F54', t)]; }, .9);
    band(B, D, .085, .165, z + .04, c[0], 1); band(B, D, .108, .142, z + .05, c[2], 1.2); const gx = x - g[0] / 200 * cap, gy = y - cap / 2; letter(B, g, (a, b) => V(gx + a + .03, gy + b - .03, z + .05), cap, '#060D2C', .7); letter(B, g, (a, b) => V(gx + a, gy + b, z + .08), cap, '#FFF6DE', 1.15);
    G.add(x, y, z + .3, 2.9, ['#3A270C', '#1E2740', '#3E1812', '#0C2648'][['sun', 'ice', 'coral', 'sky'].indexOf(seq[i])], 0, shop); });
  // the apostrophe
  { const a = P[6], b = P[7], x = b[0] - (b[0] > a[0] ? .16 : -.16), y = a[1] + .10; stroke(B, [a, [x, y]], .075, z - .15, '#D9DDF2', .85); globe(B, x, y, z + .02, .17, ...GL.sun, 1.15); G.add(x, y, z + .2, .8, '#4A3210', 0, shop); }
  B.shop = 0;
}
// Dorothy's: the pattern itself as a lamp. The insulin figure of 1951 in rings on a great disc, her name thrown across it like the script on a sports shirt.
function crystal(B, G, s, shop, { z: d, w, y0, y1 }) {
  B.shop = shop; const z = -d, [x0, x1] = reach(s, .45, w), cx = (x0 + x1) / 2, R = (y1 - y0) / 2, cy = (y0 + y1) / 2, NAVY = '#122A66', ICE = '#EAF3FF', SUN = '#FFC93F', CORAL = '#FF6A52', SKY = '#58A9FF';
  for (const q of [.45, -.45]) arm(B, s, cx, cy + R * q, z - .3); const D = round(cx, cy, R, 44); slab(B, D, z, .4, .1, '#FFF1D6', '#8A93B8', NAVY, .6);
  skin(B, 8, 44, (t, u) => { const a = TAU * u, k = t * R; return [V(cx + Math.cos(a) * k, cy + Math.sin(a) * k, z + .02), mix3('#2D5BC0', '#1B3C8C', '#10235A', t)]; }, .85);
  const dot = (x, y, r, c, o = 1.1) => plate(B, round(x, y, r, 12), z + .05, c, { own: o, kind: 2 }), pol = (a, k) => [cx + Math.cos(a) * k * R, cy + Math.sin(a) * k * R];
  const ring = (k, wd, c) => { const a = round(cx, cy, R * k, 44), b = round(cx, cy, R * k - wd, 44); for (let i = 0; i < 44; i++) { const j = (i + 1) % 44; B.quad(V(...a[i], z + .04), V(...a[j], z + .04), V(...b[j], z + .04), V(...b[i], z + .04), c, { n: V(0, 0, 1), own: 1, kind: 2 }); } };
  // the crystal: a ring, six arms, and a small flower at the end of each; then dots, two by two, as the X-ray film shows them
  ring(.965, .035, SUN); ring(.33, .05, ICE); dot(cx, cy, R * .09, CORAL); for (let i = 0; i < 6; i++) { const a = TAU * i / 6 + Math.PI / 6; stroke(B, [pol(a, .33), pol(a, .5)], .05, z + .045, SKY, 1); const [fx, fy] = pol(a, .62); for (let j = 0; j < 6; j++) { const b = TAU * j / 6 + a; dot(fx + Math.cos(b) * R * .1, fy + Math.sin(b) * R * .1, R * .034, j % 2 ? SUN : ICE); } dot(fx, fy, R * .04, CORAL); }
  for (let i = 0; i < 6; i++) { const a = TAU * i / 6; for (const q of [-.085, .085]) dot(...pol(a + q, .56), R * .042, SKY); dot(...pol(a, .44), R * .03, SUN); }
  for (let i = 0; i < 36; i++) dot(...pol(TAU * i / 36, .87), R * (i % 3 ? .026 : .046), i % 3 ? ICE : SUN);
  for (let i = 0; i < 30; i++) { const a = TAU * i / 30; G.add(cx + Math.cos(a) * (R + .05), cy + Math.sin(a) * (R + .05), z + .1, .24, '#FFE0A6', 0, shop); }
  // the name on its flash
  const L = LETTERS["script:Dorothy's"], th = .115, c = Math.cos(th), sn = Math.sin(th), cap = (w - .95) / DW(L, 1), W = DW(L, cap), hh = cap * .72, to = dz => (x, y) => V(cx + x * c - y * sn, cy + x * sn + y * c, z + dz), F = [];
  const top = t => hh * (.86 + .14 * Math.sin(t * Math.PI)), bot = t => -hh * (.80 + .1 * Math.sin(t * Math.PI)); for (let i = 0; i <= 14; i++) { const t = i / 14; F.push([-w / 2 + t * w + .16, top(t)]); } F.push([w / 2 + .32, .12]); for (let i = 14; i >= 0; i--) { const t = i / 14; F.push([-w / 2 + t * w - .16, bot(t)]); }
  const sh = F.map(([x, y]) => { const p = to(0)(x, y); return [p.x, p.y]; }); slab(B, sh, z + .34, .2, .075, '#FFF1D6', '#A33A2C', CORAL, .92); band(B, sh, .09, .125, z + .37, '#FFE9C8', 1);
  line(B, L, (x, y) => to(.375)(x - W / 2 - .02 + cap * .05, y - cap * .36 - cap * .05), cap, '#8E2418', .8); line(B, L, (x, y) => to(.40)(x - W / 2 - .02, y - cap * .36), cap, '#FFFDF4', 1.18);
  for (const t of [.12, .37, .62, .87]) { const p = to(.5)(-w / 2 + w * t, 0); G.add(p.x, p.y, p.z, 1.9, '#4A1A12', 0, shop); }
  B.shop = 0;
}

// Barber & Surgeon: the pole at its full height, a lamp of turning glass with brass at both ends. The two trades are two enamel plates clasped round it, the & a medallion between.
function tower(B, G, s, shop, { z: d, w, y0, y1, gap = 1.25 }) {
  B.shop = shop; const z = -d, [x0, x1] = reach(s, gap, w), cx = (x0 + x1) / 2, r = w * .15, k = w / 4.6, OX = '#8C1F36', CREAM = '#FFF3D2', yb = y0 + .75 * k, yt = y1 - 1.25 * k;
  for (const y of [yb + .1, yt - .1]) arm(B, s, cx, y, z - .1, .16 * k);
  { const n = 12; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + Math.PI * i / n, b = a + Math.PI / n, P = (y, q) => V(cx + Math.sin(q) * r, y, z + Math.cos(q) * r); B.quad(P(yb, a), P(yt, a), P(yt, b), P(yb, b), '#fff', { n: V(0, 0, 1), own: 1.1, kind: 4, uv: [[0, a / (Math.PI / 2)], [yt - yb, a / (Math.PI / 2)], [yt - yb, b / (Math.PI / 2)], [0, b / (Math.PI / 2)]] }); } }
  // brass: a cap that steps out and in, an opal lamp on top, an acorn below
  body(B, cx, prof([[r * 1.12, yt - .16 * k], [r * 1.42, yt], [r * 1.42, yt + .16 * k], [r * 1.02, yt + .3 * k], [r * .7, yt + .42 * k], [r * .84, yt + .5 * k]]), z, BRASS(), { rows: 14 });
  body(B, cx, prof([[0, y0 - .32 * k], [r * .28, y0 - .2 * k], [r * .5, y0], [r * .42, y0 + .16 * k], [r * .9, y0 + .34 * k], [r * 1.42, yb - .2 * k], [r * 1.42, yb], [r * 1.12, yb + .14 * k]]), z, BRASS(), { rows: 20 });
  globe(B, cx, yt + .98 * k, z + .1, .56 * k, '#F3C78A', '#FFE9C4', '#FFFFFF', 1.15); G.add(cx, yt + .98 * k, z + .6, 3.4 * k, '#6A4A20', 0, shop); G.add(cx, yt + .98 * k, z + .7, .9, '#FFE9B8', 1, shop);
  for (let i = 0; i < 5; i++) G.add(cx, yb + (yt - yb) * (i + .5) / 5, z + .6, 2.2 * k, '#3A1A1C', 0, shop);
  // the plates, a little curved, and the clasp that holds each
  const H = yt - yb, plateW = (word, y, W) => { const h = 1.22 * k, hw = W / 2, cr = .2 * k, sg = .1 * k, up = [], dn = []; for (let i = 0; i <= 12; i++) { const t = i / 12 * 2 - 1; up.push([cx + t * (hw - cr), y + h / 2 + sg * (1 - t * t)]); dn.push([cx - t * (hw - cr), y - h / 2 - sg * (1 - t * t)]); } const sh = [...up, [cx + hw - cr, y + h / 2 - cr], [cx + hw, y + h / 2 - cr], [cx + hw, y - h / 2 + cr], [cx + hw - cr, y - h / 2 + cr], ...dn, [cx - hw + cr, y - h / 2 + cr], [cx - hw, y - h / 2 + cr], [cx - hw, y + h / 2 - cr], [cx - hw + cr, y + h / 2 - cr]].filter((p, i, a) => i === 0 || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > .01);
    const zz = z + r + .14; slab(B, sh, zz, .2, .085 * k, '#F0C668', '#8E6A24', OX, .72); band(B, sh, .09 * k, .12 * k, zz + .03, '#FFE2A0', 1); const cap = .74 * k, sq = Math.min(1, (W - .62 * k) / wide(word, cap)), ww = wide(word, cap) * sq; painted(B, word, (x, yy, dz) => V(cx - ww / 2 + x * sq, y - cap * .49 + yy, zz + dz), cap, CREAM, '#3E0A18');
    for (const q of [-1, 1]) for (const e of [-.5, .5]) { ball(B, cx + q * (hw - .27 * k), y + e * h * .0, zz + .05, .06 * k, '#FFE2A0', 1); } for (const q of [-.6, -.2, .2, .6]) G.add(cx + q * hw, y, zz + .1, 1.7 * k, '#30100E', 0, shop); };
  plateW('BARBER', yb + H * .735, w * .84); plateW('SURGEON', yb + H * .235, w);
  { const y = yb + H * .485, R = .62 * k, zz = z + r + .12, D = round(cx, y, R, 26); slab(B, D, zz, .16, .09 * k, '#F0C668', '#8E6A24', CREAM, .95); band(B, D, .07 * k, .10 * k, zz + .03, OX, .8); const g = LETTERS['&'][0], ac = .86 * k; letter(B, g, (x, yy) => V(cx - g[0] / 200 * ac + x + .02, y - ac * .46 + yy, zz + .05), ac, OX, .85); G.add(cx, y, zz + .1, 1.6 * k, '#4A3A1C', 0, shop); }
  B.shop = 0;
}
// Barber & Surgeon: a pair of shears, as the old streets hung them, opening towards the road. One blade is the barber's, the other the surgeon's; they turn on the &.
function shears(B, G, s, shop, { z: d, w, y0, y1 }) {
  B.shop = shop; const z = -d, free = s < 0 ? -HALF + w : HALF - w, k = w / 6.75, px = free - (s < 0 ? 1 : -1) * 4.35 * k, py = (y0 + y1) / 2, A = .30, OX = '#8C1F36', dir = s < 0 ? 1 : -1, right = s < 0;
  // hung on two chains from an iron arm with a scroll
  const top = y1 + .75 * k; arm(B, s, px + dir * 2.4 * k, top, z - .3, .15 * k); stroke(B, curl2(px + dir * 2.4 * k, top - .3 * k, .3 * k, -dir, 2.1, Math.PI / 2), .09 * k, z - .3, IRON, .9); stroke(B, [[s * HALF, top + 1.2 * k], [px + dir * .6 * k, top]], .09 * k, z - .31, IRON, .9);
  const half = (sg, word, zz) => { const c = Math.cos(A) , sn = Math.sin(A) * sg, T0 = (u, v, dz = 0) => V(px + dir * (u * c) - (right ? 1 : -1) * 0 + (right ? -v * sn : v * sn), py + u * sn + v * c, zz + dz), pt = (u, v) => { const p = T0(u, v); return [p.x, p.y]; };
    // blade: a straight cutting edge inside, a back that swells and runs to the point; hollow-ground, so the light lies along it
    const e0 = -.44 * sg, len = 4.45, back = t => .52 * (1 - .10 * t) * Math.sqrt(Math.max(0, 1 - Math.max(0, (t - .72) / .28) ** 2.1)), N = 30; const E = t => (t < .72 ? -.40 : -.40 + .40 * ((t - .72) / .28) ** 1.6);
    const bl = (gr, dz, dark) => skin(B, N, 6, (t, v) => { const u = (-.35 + t * (len + .35) + (t > .98 ? gr : 0)) * k, a = (E(t) - gr) * k, b = (Math.max(back(t), E(t) + .001) + gr) * k, q = a + (b - a) * v; const vv = sg > 0 ? q : -q; const cc = dark ? col(dark) : mix3('#8C8DB8', '#D9DAEE', '#FFFFFF', Math.min(1, Math.max(0, (sg > 0 ? v : 1 - v) * .75 + .22 * Math.sin(t * 5 + 1) + .12))); return [T0(u, vv, dz), cc]; }, dark ? .8 : 1.0);
    bl(.075, 0, '#F0C668'); bl(.0, .02);
    // the word on it, cut and filled with red
    const cap = .60 * k, L = LETTERS[word], W0 = wide(word, cap), sq = Math.min(.92, 3.02 * k / W0), W = W0 * sq, u0 = (1.02 + (3.02 - W / k) / 2 * .5) * k, vb = sg > 0 ? -.24 * k : -.36 * k; const place = (x, y, dz, ox = 0, oy = 0) => { const u = right ? u0 + x * sq : u0 + W - x * sq; return T0(u + ox, vb + y + oy, dz); };
    word_(L, (x, y) => place(x, y, .045, cap * .03, -cap * .03), cap, '#FFFFFF', 1.1); word_(L, (x, y) => place(x, y, .06), cap, '#8A1230', .85);
    // shank and bow, gilt
    const Rb = .66 * k, bu = -1.62 * k, sh = [[-.2, .32], [-.7, .20], [-1.0, .15], [-1.0, -.15], [-.7, -.20], [-.2, -.34]].map(([a, b]) => pt(a * k, b * k)); plate(B, grow(sh, .05), zz + .005, '#6E4A18', { own: .8, kind: 2 }); plate(B, sh, zz + .02, '#E3B65C', { own: .95, kind: 2 }); stroke(B, [pt(-.3 * k, .08 * k), pt(-.95 * k, .05 * k)], .07 * k, zz + .03, '#FFF0C0', 1.05);
    skin(B, 40, 8, (t, v) => { const a = TAU * t, q = v * 2 - 1, wd = .17 * k, rr = 1 + q * wd / Rb; const u = bu + Math.cos(a) * Rb * 1.12 * rr, vv = Math.sin(a) * Rb * .92 * rr; const l = Math.max(0, Math.cos(q * 1.4 - .5) * (.55 + .45 * Math.sin(a * 1 + .8))); return [T0(u, vv, .03 + Math.cos(q * Math.PI / 2) * wd), mix3('#6E4A18', '#E3B65C', '#FFF3C8', Math.min(1, l))]; }, 1); };
  const word_ = (L, to, cap, c, o) => line(B, L, to, cap, c, o);
  half(1, 'BARBER', z); half(-1, 'SURGEON', z + .14);
  { const zz = z + .3, R = .62 * k, D = round(px, py, R, 26); slab(B, D, zz, .2, .085 * k, '#FFE2A0', '#8E6A24', OX, .8); band(B, D, .06 * k, .09 * k, zz + .03, '#FFE2A0', 1); const g = LETTERS['&'][0], ac = .92 * k; letter(B, g, (x, y) => V(px - g[0] / 200 * ac + x, py - ac * .46 + y, zz + .05), ac, '#FFE9B4', 1.15); G.add(px, py, zz + .1, 1.6 * k, '#4A2A1C', 0, shop); }
  for (const x of [px + dir * .0, px + dir * 1.9 * k]) { const y1_ = x === px ? py + .62 * k : py + 1.9 * k * Math.tan(A) + .5 * k; for (let y = y1_; y < top; y += .17 * k) ball(B, x, y, z - .05, .055 * k, '#E3B65C', .9); }
  for (let i = 0; i < 7; i++) for (const q of [-1, 1]) G.add(px + dir * (1 + i * .5) * k, py + q * (1 + i * .5) * k * Math.tan(A), z + .5, 1.5 * k, '#231A24', 0, shop); { const e = 4.5 * k; for (const q of [-1, 1]) G.add(px + dir * e * Math.cos(A), py + q * e * Math.sin(A), z + .3, .6 * k, '#FFF3D8', 1, shop); }
  B.shop = 0;
}

// Jacob Bell: the sign is a bell. Bottle-green enamel, gilt at the shoulder and the lip, his name round it in two lines, a lamp for a clapper.
function bell(B, G, s, shop, { z: d, w, y0, y1, gap = 1.75 }) {
  B.shop = shop; const z = -d, [x0, x1] = reach(s, gap, w), cx = (x0 + x1) / 2, R = w / 2, H = y1 - y0, GILT = '#FFE2A0', DK = '#04201A', dp = .55;
  const f = prof([[1, 0], [.985, .035], [.90, .10], [.815, .20], [.755, .34], [.715, .50], [.665, .66], [.56, .80], [.36, .90], [.12, .935]].map(([a, b]) => [a * R, y0 + b * H])), rad = y => { let lo = 0, hi = 1; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (f(m)[1] < y) lo = m; else hi = m; } return f(lo)[0]; };
  // the clapper first, behind the lip
  globe(B, cx, y0 - .20 * R, z + .1, .24 * R, '#F0A84A', '#FFD98C', '#FFFFFF', 1.2); G.add(cx, y0 - .2 * R, z + 1, 2.6, '#7A5222', 0, shop); G.add(cx, y0 - .2 * R, z + 1.05, .8, '#FFE9B8', 1, shop); stroke(B, [[cx, y0 + .1], [cx, y0 - .1 * R]], .1, z, '#8E6A24', .9);
  skin(B, 3, 24, (t, u) => { const a = TAU * u; return [V(cx + Math.cos(a) * R * .97 * t, y0 + .015 + Math.sin(a) * R * .06 * t, z + R * dp * .5), mix3('#FFE7A8', '#C98A3A', '#3A2412', t)]; }, .9);
  body(B, cx, f, z, metal('#021A15', '#07503D', '#1C8F6C', .6), { rows: 44, cols: 26, own: .9, deep: dp });
  const hoop = (y, h, c = BRASS()) => { const r = rad(y); body(B, cx, prof([[rad(y - h / 2) + .012, y - h / 2], [r + h * .28, y - h * .2], [r + h * .28, y + h * .2], [rad(y + h / 2) + .012, y + h / 2]]), z, c, { rows: 5, cols: 24, own: 1, deep: dp }); };
  hoop(y0 + .035 * H, .085 * H); hoop(y0 + .115 * H, .022 * H); hoop(y0 + .755 * H, .03 * H); hoop(y0 + .80 * H, .012 * H); hoop(y0 + .155 * H, .008 * H);
  // the name, lying on the curve of it
  const on = (x, y, dz) => { const r = rad(y), q = Math.max(0, r * r - x * x); return V(cx + x, y, z + Math.sqrt(q) * dp + dz); };
  for (const [wd, y, cap, max] of [['JACOB', y0 + .515 * H, .175 * H, 1.20 * R], ['BELL', y0 + .215 * H, .235 * H, 1.32 * R]]) { const c = Math.min(cap, max / wide(wd, 1)), W = wide(wd, c); word(B, wd, (x, yy) => on(-W / 2 + x + c * .05, y + yy - c * .05, .05), c, DK, .6); word(B, wd, (x, yy) => on(-W / 2 + x, y + yy, .08), c, GILT, 1.12); }
  { const y = y0 + .478 * H; for (const q of [-1, 1]) stroke(B, [[cx + q * .1 * R, y], [cx + q * .46 * R, y]], .03, z + R * .72 * dp + .1, GILT, .95); plate(B, [[cx, y - .085], [cx + .095, y], [cx, y + .085], [cx - .095, y]], z + R * .72 * dp + .11, GILT, LAMP); }
  // the crown it hangs by, and the arm
  const yt = y0 + .93 * H; for (const q of [-1, 1]) skin(B, 20, 5, (t, v) => { const a = Math.PI * 1.12 * t - .1, rr = .19 * R + (v - .5) * .1 * R; return [V(cx + q * (.03 * R + Math.sin(a) * rr * .95), yt + .02 * H + (1 - Math.cos(a)) * .16 * R - 0 + (v - .5) * .02, z + .08), mix3('#6E4A18', '#E3B65C', '#FFF3C8', v)]; }, 1);
  const bar = yt + .5 * R; body(B, cx, prof([[.10 * R, yt - .02 * H], [.13 * R, yt + .04 * R], [.08 * R, yt + .2 * R], [.12 * R, yt + .38 * R], [.05 * R, bar]]), z + .05, BRASS(), { rows: 12, cols: 10 });
  const fr = s < 0 ? x1 : x0; arm(B, s, fr + s * R * .55, bar, z - .05, .14); stroke(B, curl2(fr + s * R * .55, bar + .3, .3, s, 2.2, -Math.PI / 2), .09, z - .05, IRON, .9); stroke(B, [[s * HALF, bar + 1.35], ...curl2(s * (HALF - .66), bar + .52, .46, s, 1.8, s > 0 ? .3 : Math.PI - .3)], .09, z - .05, IRON, .9);
  for (const [x, y] of [[-.5, .3], [0, .3], [.5, .3], [-.3, .58], [.3, .58]]) G.add(cx + x * R, y0 + y * H, z + 1.2, 1.7, '#071D15', 0, shop);
  for (let i = 0; i <= 18; i++) { const a = -Math.PI / 2 + Math.PI * i / 18; G.add(cx + Math.sin(a) * R * 1.05, y0 + .035 * H, z + Math.cos(a) * R * dp + .12, .2, '#FFDFA0', 0, shop); }
  B.shop = 0;
}
// Jacob Bell: a carboy, the great glass flask of coloured water that stood lit in every chemist's window. His name is on its label.
function carboy(B, G, s, shop, { z: d, w, y0, y1, gap = 1.6 }) {
  B.shop = shop; const z = -d, [x0, x1] = reach(s, gap, w), cx = (x0 + x1) / 2, R = w / 2, H = y1 - y0, dp = .55, INK = '#0A2E26';
  const F = [[.40, 0], [.52, .015], [.50, .045], [.62, .075], [.88, .17], [1, .30], [.965, .43], [.80, .55], [.54, .645], [.33, .72], [.255, .79], [.25, .845], [.36, .875], [.37, .895], [.26, .91]].map(([a, b]) => [a * R, y0 + b * H]), f = prof(F), rad = y => { let lo = 0, hi = 1; for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if (f(m)[1] < y) lo = m; else hi = m; } return f(lo)[0]; }, fill = .665;
  // glass with a lamp behind it: brightest in the belly, dark at the edges, a line of light down each side
  const yy = t => (f(t)[1] - y0) / H; body(B, cx, f, z, (a, t) => { const h = yy(t), q = Math.abs(Math.sin(a)), wet = h < fill, glow = Math.exp(-(((h - .34) / .24) ** 2)) * (1 - q ** 3); const c = wet ? mix3('#04382C', '#12A67C', '#C9FFE2', Math.min(1, .16 + .84 * glow * (1 - .35 * q))) : mix3('#2B4A5E', '#7FA9B8', '#E6FBFF', .25 + .5 * (1 - q)); const e = Math.exp(-(((q - .93) / .045) ** 2)) * .55; return c.lerp(col(wet ? '#8FF5CB' : '#F2FEFF'), e); }, { rows: 70, cols: 30, own: 1.05, deep: dp });
  { const y = y0 + fill * H, r = rad(y); skin(B, 3, 22, (t, u) => { const a = TAU * u; return [V(cx + Math.cos(a) * r * .97 * t, y + Math.sin(a) * r * .13 * t, z + r * dp + .02), mix3('#D9FFEC', '#7BE8B8', '#2FBF92', t)]; }, 1.05); }
  { const P = []; for (let i = 0; i <= 14; i++) { const h = .495 + .13 * i / 14, y = y0 + h * H; P.push([cx - rad(y) * .74, y]); } for (let i = 0; i < 14; i++) stroke(B, [P[i], P[i + 1]], .09 * R * Math.sin(Math.PI * (i + .5) / 14), z + R * dp * .55, '#F2FFF8', .95); }
  // foot, collar, stopper
  const cut = metal('#5E3E14', '#C8963A', '#FFE7A6'); body(B, cx, prof([[.56 * R, y0 - .03 * H], [.60 * R, y0 - .005 * H], [.55 * R, y0 + .03 * H]]), z, cut, { rows: 6, deep: dp }); body(B, cx, prof([[.27 * R, y0 + .765 * H], [.31 * R, y0 + .78 * H], [.31 * R, y0 + .80 * H], [.27 * R, y0 + .815 * H]]), z, cut, { rows: 6, deep: dp });
  body(B, cx, prof([[.17 * R, y0 + .90 * H], [.19 * R, y0 + .925 * H], [.34 * R, y0 + .965 * H], [.36 * R, y0 + .995 * H], [.25 * R, y0 + 1.03 * H], [.09 * R, y0 + 1.055 * H], [0, y0 + 1.075 * H]]), z, (a, t) => { const facet = Math.round(Math.sin(a) * 4) % 2 ? .18 : 0; return mix3('#4C7F92', '#BFE6F2', '#FFFFFF', Math.min(1, .3 + .55 * Math.max(0, Math.cos(a - .5)) + facet)); }, { rows: 16, cols: 16, own: 1.05, deep: dp }); G.add(cx + .1 * R, y0 + 1.0 * H, z + .8, .9, '#E9FFFA', 1, shop);
  // the label: cream paper on the curve of the glass, cut at its corners, a double gilt line
  const on = (x, y, dz) => { const r = rad(y), q = Math.max(0, r * r - x * x); return V(cx + x, y, z + Math.sqrt(q) * dp + dz); }, lw = .80 * R, ly = y0 + .305 * H, lh = .165 * H, cr = .13 * R, edge = y => { const e = Math.max(0, Math.abs(y) - (lh - cr)); return lw - (e > 0 ? cr - Math.sqrt(Math.max(0, cr * cr - (cr - e) * (cr - e))) * 0 - (cr - Math.sqrt(Math.max(0, cr * cr - e * e))) * 0 : 0) * (e > 0 ? 1 : 0); };
  const lab = (g, dz, a, b) => skin(B, 14, 20, (t, u) => { const y = (t * 2 - 1) * (lh + g), hw = edge(Math.min(lh, Math.abs(y))) + g, x = (u * 2 - 1) * hw; return [on(x, ly + y, dz), mix3(a, b, a, Math.abs(u * 2 - 1) * .5 + .25)]; }, 1.0); lab(.075, .05, '#C8963A', '#FFE7A6'); lab(0, .07, '#E9D9B4', '#FFF8E6');
  for (const [i0, wd] of [[.075, .03], [.135, .015]]) { const hw = lw - i0 * R - .02, hh = lh - i0 * R, c2 = cr * .9, pts = [[-hw + c2, hh], [hw - c2, hh], [hw - c2, hh - c2], [hw, hh - c2], [hw, -hh + c2], [hw - c2, -hh + c2], [hw - c2, -hh], [-hw + c2, -hh], [-hw + c2, -hh + c2], [-hw, -hh + c2], [-hw, hh - c2], [-hw + c2, hh - c2], [-hw + c2, hh]]; for (let i = 0; i + 1 < pts.length; i++) { const n = 6; for (let j = 0; j < n; j++) { const A = [0, 1].map(e => pts[i][e] + (pts[i + 1][e] - pts[i][e]) * j / n), C = [0, 1].map(e => pts[i][e] + (pts[i + 1][e] - pts[i][e]) * (j + 1) / n), v = A[0] === C[0]; const o = wd / 2; const Q = v ? [[A[0] - o, A[1]], [A[0] + o, A[1]], [C[0] + o, C[1]], [C[0] - o, C[1]]] : [[A[0], A[1] - o], [C[0], C[1] - o], [C[0], C[1] + o], [A[0], A[1] + o]]; B.quad(...Q.map(q => on(q[0], ly + q[1], .09)), '#A8772A', { n: V(0, 0, 1), own: .9, kind: 2 }); } } }
  const c1 = Math.min(lh * .66, 1.24 * lw / wide('JACOB', 1)); for (const [wd, y] of [['JACOB', ly + lh * .10], ['BELL', ly - lh * .10 - c1]]) { const W = wide(wd, c1); word(B, wd, (x, q) => on(-W / 2 + x, y + q, .10), c1, INK, .9); }
  // an iron hand holds it by the neck
  const ny = y0 + .79 * H, fr = s < 0 ? x1 : x0; stroke(B, [[s * HALF, ny + .75 * R], [cx + s * .75 * R, ny + .75 * R], [cx + s * .3 * R, ny]], .13, z - .05, IRON, .95); plate(B, [[s * HALF - s * .14, ny + .75 * R - .4], [s * HALF, ny + .75 * R - .4], [s * HALF, ny + .75 * R + .4], [s * HALF - s * .14, ny + .75 * R + .4]], z - .04, IRON, { own: .9, kind: 2 }); stroke(B, [[s * HALF, y0 - .06 * H - .55 * R], [cx + s * .2 * R, y0 - .05 * H]], .12, z - .05, IRON, .95); stroke(B, curl2(s * (HALF - .60), ny + .75 * R - .52, .4, -s, 1.8, Math.PI / 2), .085, z - .05, IRON, .9);
  for (const [x, y, q] of [[0, .3, 5.6], [-.5, .4, 3], [.5, .4, 3], [0, .5, 3.4], [0, .14, 3.2]]) G.add(cx + x * R, y0 + y * H, z + 1.4, q, '#0B4030', 0, shop);
  B.shop = 0;
}
// Mauveine: a tall blade with the stepped crown and the bulbs.
function blade(B, G, s, shop, { z: d, w, y0, y1 }) {
  B.shop = shop; const z = -d, inner = s * (HALF - .55), x0 = s < 0 ? inner : inner - w, x1 = x0 + w, m = (x0 + x1) / 2, t = .42;
  const steps = [[x0, y1], [x0 + .28, y1], [x0 + .28, y1 + .34], [x0 + .56, y1 + .34], [x0 + .56, y1 + .74], [x1 - .56, y1 + .74], [x1 - .56, y1 + .34], [x1 - .28, y1 + .34], [x1 - .28, y1], [x1, y1]], shape = [...steps, [x1, y0], [m, y0 - .6], [x0, y0]];
  const K = { body: '#6C35A0', dark: '#33124F', edge: '#FFE3A0' };
  const rim = grow(shape, .1); plate(B, rim, z, GOLD, { own: .55, kind: 2 }); for (let i = 0; i < rim.length; i++) { const a = rim[i], b = rim[(i + 1) % rim.length]; B.quad(V(a[0], a[1], z), V(b[0], b[1], z), V(b[0], b[1], z - t), V(a[0], a[1], z - t), '#B98A3C', { n: V(b[1] - a[1], a[0] - b[0], 0).normalize(), own: .42, kind: 2 }); }
  plate(B, shape, z + .015, K.body, { own: .6, kind: 2 }); band(B, shape, .17, .21, z + .03, K.edge, .8);
  for (const y of [y0 + .7, y1 - .7]) B.quad(V(s * HALF, y, z - t / 2), V(inner, y, z - t / 2), V(inner, y + .16, z - t / 2), V(s * HALF, y + .16, z - t / 2), '#2B2340', { n: V(0, 0, 1) });
  const L = LETTERS['blade:MAUVEINE'], st = (y1 - y0 - .1) / L.length, cap = Math.min(st * .74, w * .66); let y = y1 - .04; for (const g of L) { y -= st; const cx = m - g[0] / 200 * cap, by = y + (st - cap) / 2; letter(B, g, (a, b) => V(cx + .035 + a, by - .035 + b, z + .035), cap, K.dark, .5); letter(B, g, (a, b) => V(cx + a, by + b, z + .06), cap, '#FFF3D2', 1); }
  const ring = grow(shape, -.04); let left = 0; for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let p = left; p < len; p += .36) { const q = p / len; G.add(a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, z + .09, .2, '#FFDFA0', 0, shop); } left = (.36 - (len - left) % .36) % .36; }
  G.add(m, y1 + .4, z + .1, 1.5, '#FFE9B8', 1, shop); B.shop = 0;
}

const clamp01 = x => Math.min(1, Math.max(0, x)), BLUES = ['#0A2272', '#1238B4', '#2A62F6', '#74A8FF', '#E3EEFF'];
// a tube through points in space (an arm, a snake): r(t) its thickness, tone(angle, t) its colour
function tube(B, pts, r, tone, n = 30, m = 8, own = 1) { const c = new T.CatmullRomCurve3(pts.map(p => V(...p))); skin(B, n, m, (t, u) => { const p = c.getPoint(t), g = c.getTangent(t), L = Math.hypot(g.x, g.y) || 1, a = -Math.PI / 2 + Math.PI * u, k = r(t); return [V(p.x - g.y / L * Math.sin(a) * k, p.y + g.x / L * Math.sin(a) * k, p.z + Math.cos(a) * k), tone(a, t)]; }, own); }
// her snake: soft green, a gold line along its back, a small head at the end of the points
function snake(B, pts, r, n) { tube(B, pts, t => r * (t < .3 ? .25 + .75 * t / .3 : t > .93 ? 1.25 - (t - .93) * 9 : 1), (a, t) => (Math.abs(a - .1) < .3 ? col('#F6E7A0') : mix3('#1D4A3A', '#5FA878', '#D3F0B8', clamp01(.5 + .45 * Math.cos(a - .7) - .25 * Math.abs(a) + .14 * Math.sin(t * 90)))), n, 9, 1.05); }
// Sapphire Prescription: one sapphire, cut as a drop and hung from the wall like an earring from an ear. A gold belt round it carries the name in two lines, as a label does on a bottle.
function drop(B, G, s, shop, { z: d, w, y0, y1, gap = .45 }) {
  B.shop = shop; const z = -d, [x0, x1] = reach(s, gap, w), cx = (x0 + x1) / 2, R = w / 2, H = y1 - y0, dp = .8;
  const f = prof([[.02, 0], [.34, .035], [.72, .14], [.94, .28], [1, .40], [.93, .54], [.74, .70], [.48, .85], [.24, .96], [.10, 1]].map(([a, b]) => [a * R * .97, y0 + b * H]));
  const rad = y => { let lo = 0, hi = 1; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (f(m)[1] < y) lo = m; else hi = m; } return f(lo)[0]; }, on = (a, y, dz) => { const r = rad(y) + dz; return V(cx + Math.sin(a) * r, y, z + Math.cos(a) * r * dp); };
  // the facets: rows of kites, each with a light of its own; brighter on the side of the lamps
  const RW = 11, N = 11, P = (i, j) => on(Math.max(-1.571, Math.min(1.571, (-.5 + (j + (i % 2) / 2) / N) * Math.PI)), y0 + H * (.005 + .99 * i / RW), 0), rnd = (i, j) => { const q = Math.sin(i * 12.9 + j * 78.2) * 43758.5; return q - Math.floor(q); };
  for (let i = 0; i < RW; i++) for (let j = -1; j <= N; j++) { const o = i % 2, tris = [[P(i, j), P(i, j + 1), P(i + 1, j + o)], [P(i + 1, j), P(i + 1, j + 1), P(i, j + 1 - o)]]; tris.forEach((t, k) => { const a = (-.5 + (j + .5) / N) * Math.PI, l = .16 + .42 * Math.max(0, Math.cos(a - .55)) + .18 * Math.max(0, Math.cos(a + 1)) + .52 * (rnd(i * 2 + k, j) - .4), c = clamp01(l) * 3.99, q = Math.floor(c); B.tri(t, [[0, 1, 2]], col(BLUES[q]).lerp(col(BLUES[q + 1]), c - q), V(0, 0, 1), { own: 1.05, kind: 2 }); }); }
  // four gold claws from the cap down
  for (const a of [-1.15, -.4, .4, 1.15]) for (let k = 0; k < 16; k++) { const y = h => y0 + H * (1 - .16 * h), p = (h, q) => on(a + q * .05 / Math.max(.25, rad(y(h))), y(h), .04), h0 = k / 16, h1 = (k + 1) / 16; B.quad(p(h0, -1), p(h0, 1), p(h1, 1), p(h1, -1), '#F6CF7A', { n: V(0, 0, 1), own: .8 + .3 * Math.max(0, Math.cos(a - .5)), kind: 2 }); }
  // the belt and the name
  const by = y0 + .43 * H, bh = .285 * H, belt = (h, out, tone) => body(B, cx, prof([[rad(by - h / 2) + out * .4, by - h / 2], [rad(by - h * .3) + out, by - h * .3], [rad(by) + out, by], [rad(by + h * .3) + out, by + h * .3], [rad(by + h / 2) + out * .4, by + h / 2]]), z, tone, { rows: 8, cols: 26, deep: dp });
  belt(bh * 1.17, .07, BRASS()); belt(bh, .11, metal('#040E34', '#0E2470', '#2F5CC8', .3));
  for (const [text, most, share, dy] of [['SAPPHIRE', 1.74, .46, .03], ['PRESCRIPTION', 1.76, .30, -.38]]) { const cap = Math.min(bh * share, most * R / wide(text, 1)), W = wide(text, cap), base = by + dy * bh, put = (x, y, dz) => { const yy = base + y; return on((x - W / 2) / (rad(yy) + .13) - s * .40, yy, .13 + dz); }; word(B, text, (x, y) => put(x + cap * .05, y - cap * .05, 0), cap, '#020824', .7); word(B, text, (x, y) => put(x, y, .03), cap, '#FFE9B4', 1.2); }
  // its cap, the pearl under it, and the arm
  body(B, cx, prof([[.44 * R, y1 - .10 * H], [.40 * R, y1 - .05 * H], [.24 * R, y1 + .02], [.12 * R, y1 + .16], [.20 * R, y1 + .26], [.12 * R, y1 + .36], [.03, y1 + .42]]), z, BRASS(), { rows: 14, cols: 14 }); body(B, cx, prof([[.03, y0 - .20], [.10 * R, y0 - .13], [.22 * R, y0 - .03], [.30 * R, y0 + .03 * H]]), z, BRASS(), { rows: 8, cols: 14 }); globe(B, cx, y0 - .32, z + .1, .13, '#D9C2C8', '#FFF6EC', '#FFFFFF', 1.05);
  const top = y1 + .62; arm(B, s, cx, top, z - .1, .12); stroke(B, [[cx, y1 + .36], [cx, top]], .06, z, '#E3B65C', .9); stroke(B, curl2(s * (HALF - .5), top - .36, .34, s, 1.8, Math.PI / 2), .07, z - .08, IRON, .9);
  for (const [x, y, q] of [[0, .45, 4.6], [-.45, .3, 2.4], [.45, .3, 2.4]]) G.add(cx + x * R, y0 + y * H, z + R + .1, q, '#0A1E5A', 0, shop); G.add(cx + .30 * R, y0 + .72 * H, z + R + .15, .95, '#EAF2FF', 1, shop); G.add(cx - .42 * R, y0 + .2 * H, z + R + .1, .6, '#CFE1FF', 1, shop); G.add(cx, y0 - .30, z + .3, .4, '#FFF6EC', 1, shop);
  B.shop = 0;
}
// Sapphire Prescription: one ring, the size of a cartwheel, with a stone the size of a cushion. The name is the bar across it, as every Londoner reads a station.
function ring(B, G, s, shop, { z: d, w, y0, y1, gap = .35 }) {
  B.shop = shop; const z = -d, [x0, x1] = reach(s, gap, w), cx = (x0 + x1) / 2, R = w * .40, r = .12, cy = y0 + R + r, dk = '#050F38';
  skin(B, 54, 10, (t, u) => { const a = TAU * t, b = -Math.PI / 2 + Math.PI * u, k = R + Math.sin(b) * r, nx = Math.cos(a) * Math.sin(b), ny = Math.sin(a) * Math.sin(b), l = Math.max(0, nx * .45 + ny * .55 + Math.cos(b) * .70), h = Math.max(0, nx * .42 + ny * .42 + Math.cos(b) * .80) ** 26; return [V(cx + Math.cos(a) * k, cy + Math.sin(a) * k, z + Math.cos(b) * r * 1.6), mix3('#4A2C08', '#D09A38', '#FFE29A', l).lerp(col('#FFFBEA'), h * .9)]; }, 1.05);
  // the stone: a cushion cut, its table and three rows of facets, and four claws
  { const gy = cy + R + .50, A = .66, C = ['#0A2272', '#1238B4', '#2A62F6', '#8AB6FF', '#EAF2FF'], P = (k, i, n, sh = 0) => { const a = TAU * (i + sh) / n, q = Math.pow(Math.pow(Math.abs(Math.cos(a)), 3.2) + Math.pow(Math.abs(Math.sin(a)), 3.2), -1 / 3.2); return [cx + Math.cos(a) * q * A * k, gy + Math.sin(a) * q * A * .82 * k]; }, F = (pts, c, o, dz) => plate(B, pts, z + .2 + dz, c, { own: o, kind: 2 }), pk = i => [2, 4, 1, 3, 0, 3, 2, 1, 4, 1, 3, 2, 0, 3, 1, 2][i % 16];
    for (let i = 0; i < 16; i++) { F([P(1, i, 16), P(1, i + 1, 16), P(.80, i + .5, 16)], C[pk(i)], .95, 0); F([P(1, i, 16), P(.80, i + .5, 16), P(.80, i - .5, 16)], C[pk(i + 5)], .95, .003); F([P(.80, i - .5, 16), P(.80, i + .5, 16), P(.55, i, 16)], C[pk(i + 9)], 1, .006); F([P(.55, i, 16), P(.80, i + .5, 16), P(.55, i + 1, 16)], C[pk(i + 3)], 1, .009); F([P(.55, i, 16), P(.55, i + 1, 16), [cx, gy]], C[pk(i * 3 + 1)], 1.02, .012); }
    for (const [a, b] of [[.75, .7], [-.75, .7], [.75, -.7], [-.75, -.7]]) { const px = cx + a * A * .98, py = gy + b * A * .80; stroke(B, [[cx + a * A * .55, cy + R + .04], [px, py - (b < 0 ? .0 : .12)], [px - a * .10, py]], .075, z + .24, '#F0C668', 1); ball(B, px - a * .06, py, z + .26, .065, '#FFE3A0', 1); } plate(B, [[cx - .42, cy + R - .02], [cx + .42, cy + R - .02], [cx + .52, cy + R + .12], [cx - .52, cy + R + .12]], z + .22, '#E3B65C', { own: .95, kind: 2 });
    G.add(cx, gy, z + .7, 4.2, '#0C2160', 0, shop); G.add(cx + .22, gy + .2, z + .7, 1.5, '#EAF2FF', 1, shop); G.add(cx - .34, gy - .22, z + .7, .55, '#CFE1FF', 1, shop); }
  // the bar
  { const h = 1.0, bar = [[x0, cy - h / 2 + .12], [x0 + .12, cy - h / 2], [x1 - .12, cy - h / 2], [x1, cy - h / 2 + .12], [x1, cy + h / 2 - .12], [x1 - .12, cy + h / 2], [x0 + .12, cy + h / 2], [x0, cy + h / 2 - .12]], zz = z + .34; slab(B, bar, zz, .22, .07, '#FFDC90', '#8E6A24', '#14307C', .85); band(B, bar, .06, .085, zz + .03, '#FFE2A0', 1); for (const [text, most, up] of [['SAPPHIRE', .42, -.02], ['PRESCRIPTION', .28, -.36]]) { const cap = Math.min(most, (w - .44) / wide(text, 1)), W = wide(text, cap); painted(B, text, (x, y, dz) => V(cx - W / 2 + x, cy + up + y, zz + dz), cap, '#FFE9B4', dk); }
    for (let i = 0; i <= 12; i++) for (const q of [-1, 1]) G.add(x0 + .1 + (w - .2) * i / 12, cy + q * (h / 2 + .06), zz + .06, .15, '#FFDFA0', 0, shop); for (const q of [-.6, 0, .6]) G.add(cx + q * w / 2, cy, zz + .2, 2.2, '#1A2440', 0, shop); }
  arm(B, s, cx, cy + R * .72, z - .16, .12); arm(B, s, cx, cy - R * .72, z - .16, .12);
  B.shop = 0;
}
// Hygieia: the goddess herself, in a gown of pleated light, girdled in gold, with the name on a ribbon that crosses the skirt.
function goddess(B, G, s, shop, { z: d, w, y0, y1: tall, gap = .4 }) {
  B.shop = shop; const y1 = tall - .98, z = -d, [x0, x1] = reach(s, gap, w), cx = (x0 + x1) / 2, H = y1 - y0, k = w / 2, up = s < 0 ? 1 : -1;
  const half = t => { const P = [[0, .20], [.05, .235], [.11, .25], [.19, .215], [.25, .172], [.33, .225], [.42, .29], [.58, .42], [.76, .62], [.90, .84], [1, 1]]; let i = 0; while (i < P.length - 2 && P[i + 1][0] < t) i++; const [a, b] = [P[i], P[i + 1]], q = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0]))), e = q * q * (3 - 2 * q) * .4 + q * .6; return (a[1] + (b[1] - a[1]) * e) * k; };
  const lean = t => up * -.10 * k * Math.max(0, t - .3) ** 1.5, hem = u => .045 * H * Math.sin(u * Math.PI * 7) * 1, tone = (t, u) => { const n = t < .24 ? 9 : 11, f = Math.cos(u * Math.PI * n + Math.sin(t * 5) * .5), e = Math.abs(u), l = .42 + .34 * f + .16 * Math.exp(-(((u - .28) / .22) ** 2)) - .28 * e * e; return mix3('#A05A50', '#F0BC92', '#FFF6E4', Math.min(1, Math.max(0, l + .08))); };
  for (const [g, dz, c] of [[.05, -.06, '#F0C668'], [0, 0, null]]) skin(B, c ? 14 : 34, c ? 8 : 56, (t, q) => { const u = q * 2 - 1, y = y1 - H * t * (c ? .93 : 1) - (t > .9 && !c ? hem(u) * (t - .9) * 10 : 0) + (t <= 0 ? g : 0) - (t < .06 ? Math.max(0, .055 * H * (1 - u * u)) * (1 - t / .06) : 0); return [V(cx + lean(t) + u * (half(t) + g), y, z + dz + (c ? 0 : Math.sqrt(Math.max(0, 1 - u * u)) * .32 + Math.cos(u * Math.PI * 11) * .02 * t)), c ? col(c) : tone(t, u)]; }, c ? .85 : .98);
  // herself, in alabaster: neck, head, her hair in a knot under a gold band; one arm out with the bowl, the snake over her shoulders and down to drink
  { const r = -s, SK = a => mix3('#B4766A', '#F2CDB4', '#FFF6EA', clamp01(.44 + .50 * Math.cos(a - .6) - .16 * Math.abs(a))), HR = (a, t) => mix3('#6E4212', '#D09A38', '#FFE7A8', clamp01(.35 + .4 * Math.cos(a - .7) + .24 * Math.sin(a * 9 + t * 6))), hy = y1 + .50, zf = z + .22;
    body(B, cx, prof([[.30 * k, y1 - .16], [.21 * k, y1 + .01], [.10, y1 + .09], [.082, y1 + .20], [.09, y1 + .32]]), z, SK, { rows: 12, cols: 12 });
    body(B, cx, prof([[.10, hy + .06], [.225, hy], [.24, hy + .12], [.19, hy + .25], [.04, hy + .30]]), z - .03, HR, { rows: 12, cols: 14 }); body(B, cx, prof([[.02, hy + .24], [.105, hy + .29], [.12, hy + .36], [.08, hy + .43], [.01, hy + .46]]), z, HR, { rows: 10, cols: 12 });
    body(B, cx, prof([[.03, hy - .24], [.09, hy - .21], [.155, hy - .08], [.18, hy + .05], [.16, hy + .16], [.10, hy + .21]]), z + .06, SK, { rows: 14, cols: 14 }); stroke(B, [-.21, -.12, 0, .12, .21].map(x => [cx + x, hy + .15 + .05 * (1 - (x / .21) ** 2)]), .05, z + .27, '#FFE3A0', 1); G.add(cx, hy + .20, z + .4, .55, '#FFF1C8', 1, shop);
    const limb = (pts, a, b) => tube(B, pts, t => a + (b - a) * t, SK, 20, 8); limb([[cx - r * .27 * k, y1 - .06, z + .10], [cx - r * .44 * k, y1 - .52, z + .12], [cx - r * .32 * k, y1 - .98, z + .34], [cx - r * .16 * k, y1 - 1.06, z + .5]], .085, .05);
    const bx = cx + r * .80 * k, yb = y1 - .30; limb([[cx + r * .27 * k, y1 - .06, z + .10], [cx + r * .46 * k, y1 - .52, zf], [cx + r * .62 * k, y1 - .56, zf], [bx, yb - .20, zf + .05]], .085, .052);
    body(B, bx, prof([[.10, yb - .20], [.05, yb - .15], [.06, yb - .11], [.20, yb - .03], [.28, yb + .10], [.31, yb + .17]]), zf, metal('#5A3A0E', '#D8A040', '#FFE7A0'), { rows: 12, cols: 16 }); skin(B, 2, 16, (t, u) => { const a = TAU * u; return [V(bx + Math.cos(a) * .30 * t, yb + .17 + Math.sin(a) * .05 * t, zf + .1 - Math.sin(a) * .2 * t), mix3('#FFFFFF', '#FFEFC0', '#E9B04A', t)]; }); G.add(bx, yb + .2, zf + .5, .9, '#6A4A1C', 0, shop); G.add(bx + r * .2, yb + .12, zf + .5, .4, '#FFF6D8', 1, shop);
    snake(B, [[cx - r * .50 * k, y1 - 1.25, z + .40], [cx - r * .30 * k, y1 - .85, z + .52], [cx - r * .43 * k, y1 - .45, z + .40], [cx - r * .30 * k, y1 + .02, z + .22], [cx - r * .05, y1 + .20, z - .16], [cx + r * .24 * k, y1 + .06, z + .18], [cx + r * .46 * k, y1 + .02, z + .34], [cx + r * .66 * k, y1 + .28, z + .38], [cx + r * .82 * k, y1 + .26, z + .42], [bx, yb + .27, z + .44]], .058, 80); }
  { const y = y1 - .25 * H, h = half(.25); for (const [dy, c] of [[-.055, '#C98F3C'], [0, '#FFE3A0'], [.055, '#E3B65C']]) stroke(B, Array.from({ length: 9 }, (_, i) => { const q = -1 + i / 4; return [cx + q * h * 1.04, y + dy - .03 * (1 - q * q)]; }), .05, z + .40, c, 1); for (const q of [-.05, .07]) stroke(B, [[cx + q, y - .04], [cx + q * 1.8 + .02, y - .34 * k], [cx + q * 1.4, y - .72 * k]], .035, z + .40, '#FFE3A0', 1); ball(B, cx, y - .03, z + .43, .085, '#F0C668', 1.1); G.add(cx, y - .02, z + .6, .8, '#FFE9B8', 1, shop); }
  // the ribbon with the name: over the skirt, its ends folded back
  { const yr = y1 - .73 * H, W = w * 1.02, h = .62, sag = y => 0, arc = x => -.10 + .20 * (x / (W / 2)) ** 2, zz = z + .52, RO = '#7A1838', n = 18, P = (x, y, dz) => V(cx + x, yr + arc(x) + y, zz + dz);
    for (const q of [-1, 1]) { const a = W / 2 - .30, b = W / 2 + .06; B.quad(P(q * a, -h / 2 - .16, -.12), P(q * b, -h / 2 - .20, -.12), P(q * b, h / 2 - .20, -.12), P(q * a, h / 2 - .16, -.12), '#4A0C22', { n: V(0, 0, 1), own: .85, kind: 2 }); }
    for (let i = 0; i < n; i++) { const a = -W / 2 + W * i / n, b = -W / 2 + W * (i + 1) / n; for (const [lo, hi, c, dz, o] of [[-h / 2 - .045, h / 2 + .045, '#F0C668', 0, .95], [-h / 2, h / 2, RO, .012, .95], [-h / 2 + .05, -h / 2 + .07, '#FFE2A0', .02, .9], [h / 2 - .07, h / 2 - .05, '#FFE2A0', .02, .9]]) B.quad(P(a, lo, dz), P(b, lo, dz), P(b, hi, dz), P(a, hi, dz), c, { n: V(0, 0, 1), own: o * (.85 + .25 * Math.cos((i / n - .55) * 3)), kind: 2 }); }
    const cap = Math.min(.44, (W - .34) / wide('HYGIEIA', 1)), L2 = wide('HYGIEIA', cap), to = (dx, dy, dz) => (x, y) => P(x - L2 / 2 + dx, y - cap * .49 + dy, dz); word(B, 'HYGIEIA', to(cap * .05, -cap * .05, .03), cap, '#2E0614', .8); word(B, 'HYGIEIA', to(0, 0, .05), cap, '#FFF3DC', 1.2); }
  arm(B, s, cx, tall + .10, z - .1, .11); for (let i = 0; i < 20; i++) { const t = .05 + .95 * i / 19; for (const q of [-1, 1]) G.add(cx + lean(t) + q * (half(t) + .07), y1 - H * t, z + .1, .16, '#FFE0A6', 0, shop); }
  for (const [t, q, c] of [[.3, 2.4, '#2A160E'], [.75, 4, '#2E180E']]) G.add(cx + lean(t), y1 - H * t, z + 1, q, c, 0, shop); G.add(cx + .4 * k, y1 - .9 * H, z + .7, .55, '#FFF6E0', 1, shop);
  B.shop = 0;
}
// Hygieia: the bowl and the snake, the sign of pharmacy, as large as a fountain. The light stands in the bowl; the name is on the plate at its foot.
function bowl(B, G, s, shop, { z: d, w, y0, y1, gap = .4 }) {
  B.shop = shop; const z = -d, [x0, x1] = reach(s, gap, w), cx = (x0 + x1) / 2, R = w * .43, H = y1 - y0, r = -s, Y = q => y0 + q * H, gold = metal('#5A360C', '#CF9434', '#FFE39A');
  body(B, cx, prof([[.62, .10], [.58, .135], [.30, .175], [.13, .23], [.105, .33], [.17, .36], [.105, .39], [.13, .43], [.42, .475], [.78, .55], [.96, .65], [1, .72]].map(([a, b]) => [a * R, Y(b)])), z, (a, t) => { const flute = t > .68 && t < .93 ? .16 * Math.cos(a * 14) : 0; return gold(a).lerp(col(flute > 0 ? '#FFF3C8' : '#6E4412'), Math.abs(flute) * 1.6); }, { rows: 44, cols: 44, deep: .6 }); ringB(B, cx, Y(.722), R * .97, .13, z, { deep: .6 });
  skin(B, 4, 30, (t, u) => { const a = TAU * u; return [V(cx + Math.cos(a) * R * .96 * t, Y(.735) + Math.sin(a) * R * .13 * t, z - Math.sin(a) * R * .55 * t), mix3('#FFFFFF', '#FFF0C4', '#F0B04A', t)]; }, 1.1);
  // once round the stem behind, once in front, up past the rim on the side of the road, and over
  snake(B, [[cx - r * .62 * R, Y(.19), z + .5], [cx - r * .1 * R, Y(.17), z + .62], [cx + r * .44 * R, Y(.23), z + .2], [cx, Y(.29), z - .34], [cx - r * .42 * R, Y(.33), z + .1], [cx, Y(.36), z + .46], [cx + r * .50 * R, Y(.42), z + .25], [cx + r * .98 * R, Y(.52), z + .32], [cx + r * 1.13 * R, Y(.70), z + .25], [cx + r * .98 * R, Y(.88), z + .2], [cx + r * .62 * R, Y(.97), z + .2], [cx + r * .30 * R, Y(.92), z + .24], [cx + r * .22 * R, Y(.82), z + .3]], .115, 110); ball(B, cx + r * .27 * R, Y(.86), z + .45, .028, '#2A0A14', 1);
  { const h = .68, yb = y0 + .20, bar = [[x0, yb], [x0 + .16, yb - h / 2], [x1 - .16, yb - h / 2], [x1, yb], [x1 - .16, yb + h / 2], [x0 + .16, yb + h / 2]], zz = z + .72; slab(B, bar, zz, .16, .06, '#FFDC90', '#8E6A24', '#7A1838', .9); band(B, bar, .055, .08, zz + .03, '#FFE2A0', 1); const cap = Math.min(.44, (w - .56) / wide('HYGIEIA', 1)), W = wide('HYGIEIA', cap); painted(B, 'HYGIEIA', (x, y, dz) => V(cx - W / 2 + x, yb - cap * .49 + y, zz + dz), cap, '#FFF3DC', '#2E0614'); G.add(cx, yb, zz + .3, 3, '#30101A', 0, shop); }
  arm(B, s, cx, Y(.60), z - .75, .13); arm(B, s, cx, Y(.12), z - .3, .13);
  G.add(cx, Y(.80), z + .5, 3.4, '#5A3A14', 0, shop); G.add(cx, Y(.76), z + .7, 1.3, '#FFF3D0', 1, shop); for (let i = 0; i < 15; i++) { const a = -1.4 + 2.8 * i / 14; G.add(cx + Math.sin(a) * R, Y(.722), z + Math.cos(a) * R * .6 + .08, .17, '#FFE6B0', 0, shop); } for (let i = 0; i < 9; i++) G.add(cx + Math.sin(i * 2.4) * R * .55, Y(.80 + .03 * (i % 5)), z + .3, .13, '#FFF1C8', 0, shop);
  B.shop = 0;
}

/* ---------- which house has which ---------- */
// id: what the save keeps, so it never changes; say: how the page names it. The rest places it: how far down the street it hangs (on its own front), how
// far it reaches from the wall, its foot and its head; up: what stands above that; gap: how far it keeps from the stone;
// drawn: the size its letters were set for, when it hangs further off and larger.
// They are placed for the picture at rest: near signs high or at the edge, far ones under them, none over another, whichever two she puts together.
export const SIGNS = {
  dorothy: [
    { id: 'crystal', say: 'the insulin lamp', make: crystal, z: 23.4, w: 4.9, y0: 10.4, y1: 14.2, up: .3 },
    { id: 'tube', say: 'the milk bar tube', make: neon, z: 23.4, w: 5.1, y0: 11.5, y1: 13.7, up: 2.2 },
    { id: 'atoms', say: 'the molecule', make: atoms, z: 24.8, w: 2.3, y0: 6.3, y1: 14.9, up: .3 },
  ],
  barber: [
    { id: 'plaque', say: 'the pole and plaque', make: pole, z: 37, w: 6.28, y0: 8.6, y1: 13.35, up: 1.5, drawn: { w: 4.7, y0: 7.2, y1: 10.75 } },
    { id: 'shears', say: 'the shears', make: shears, z: 34, w: 6.9, y0: 7.5, y1: 10.9, up: 1 },
    { id: 'tower', say: 'the tall pole', make: tower, z: 35, w: 4.4, y0: 6.6, y1: 13.8, up: 1 },
  ],
  mauveine: [
    { id: 'blade', say: 'the tall blade', make: blade, z: 23.4, w: 1.8, y0: 6.4, y1: 14.2, up: 1 },
    { id: 'silk', say: 'the length of silk', make: silk, z: 21, w: 1.95, y0: 6.3, y1: 14.15, up: .3 },
  ],
  bell: [
    { id: 'bell', say: 'the bell', make: bell, z: 28.5, w: 3.6, y0: 7.6, y1: 11.6, up: 1 },
    { id: 'board', say: 'the chemist’s label', make: board, z: 32, w: 4.6, y0: 7.9, y1: 11.24, up: 1.7 },
    { id: 'carboy', say: 'the glass carboy', make: carboy, z: 30, w: 3, y0: 7, y1: 12.6, up: 1 },
  ],
  sapphire: [
    { id: 'drop', say: 'the great sapphire', make: drop, z: 10.4, w: 2.5, y0: 6.5, y1: 9.6, up: .9 },
    { id: 'ring', say: 'the great ring', make: ring, z: 10.4, w: 2.7, y0: 6.1, y1: 9.7, up: .3 },
  ],
  hygieia: [
    { id: 'goddess', say: 'the goddess', make: goddess, z: 10.4, w: 2.8, y0: 6.0, y1: 10.2, up: .3 },
    { id: 'bowl', say: 'her bowl and snake', make: bowl, z: 10.4, w: 2.7, y0: 6.0, y1: 9.4, up: .2 },
  ],
};
// The one that hangs now (one this game does not know shows as the first), and the one after it.
export const signOf = (shop, signs = {}) => SIGNS[shop].find(g => g.id === signs[shop]) || SIGNS[shop][0];
export const signAfter = (shop, signs) => { const l = SIGNS[shop]; return l[(l.indexOf(signOf(shop, signs)) + 1) % l.length]; };
