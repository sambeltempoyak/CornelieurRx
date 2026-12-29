// Her jewellery and glasses (content/jewels.js says what each one is and costs; ocha-jewels.js puts it on her). Everything is built here from simple
// shapes, in metres, and is ours: no picture, no file to fetch. Her head is twice as large as a head is, so what she wears on it is too.
// One piece is one mesh, or a few when a part of it moves by itself (a drop that swings, the hands of a watch, the glass of a lens). What a place is
// made of is written on its corners: `col` its colour, `kind` how it takes the light.
import * as T from '../../vendor/three/three.module.min.js';

const PI = Math.PI, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), M = () => new T.Matrix4();
export const CLOTH = 0, METAL = 1, PEARL = 2, GEM = 3, TORTOISE = 4, GLOSS = 5;
const GOLD = '#E6B34E', DEEP = '#A8742B', SILVER = '#D3D8DF', COPPER = '#D8835A', PEARLY = '#F8EFE6', MAUVE = '#8E4F9E', PLUM = '#4A2036', INK = '#33202C', CREAM = '#FBF3E4';

/* the light on them: her own (ocha-light.js: warm from the top right, a purple bounce from the lower left). Metal mirrors a small made-up room */
const HEAD = 'attribute vec3 col; attribute float kind; attribute float see; varying vec3 vN, vW, vC, vO; varying float vK, vA;\n#include <common>\n#include <skinning_pars_vertex>';
const VERT = `${HEAD}
void main(){
  vec3 objectNormal = normal, transformed = position; vO = position;
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  vec4 w = modelMatrix * vec4( transformed, 1.0 ); vN = mat3( modelMatrix ) * objectNormal; vW = w.xyz; vC = col; vK = kind; vA = see; gl_Position = projectionMatrix * viewMatrix * w;
}`;
const FRAG = `precision highp float; varying vec3 vN, vW, vC, vO; varying float vK, vA;
vec3 room( vec3 r ) { vec3 c = mix( vec3( .30, .18, .26 ), vec3( 1.10, .93, .78 ), smoothstep( -.55, .45, r.y + .25 * r.x ) ); c *= 1. - .62 * smoothstep( .24, .0, abs( r.y + .38 ) ) - .40 * smoothstep( .18, .0, abs( r.x + .52 ) ); c += vec3( 1.7, 1.45, 1.15 ) * smoothstep( .84, .97, dot( r, normalize( vec3( .60, .52, .62 ) ) ) ); c += vec3( .40, .30, .52 ) * smoothstep( .86, .98, dot( r, normalize( vec3( -.80, -.05, .60 ) ) ) ); return c; }
float cell( vec3 p ) { vec3 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); vec4 k = vec4( 1., 57., 113., 0. ); float n = dot( i, k.xyz ); vec4 a = fract( sin( vec4( n, n + 1., n + 57., n + 58. ) ) * 43758.5 ), b = fract( sin( vec4( n + 113., n + 114., n + 170., n + 171. ) ) * 43758.5 ); a = mix( a, b, f.z ); a.xy = mix( a.xz, a.yw, f.x ); return mix( a.x, a.y, f.y ); }
void main() {
  vec3 n = normalize( vN ), v = normalize( cameraPosition - vW ), key = vec3( .545, .666, .509 ); if ( ! gl_FrontFacing ) n = - n;
  vec3 r = reflect( - v, n ), c = vC; float e = max( 0., dot( n, v ) ), f = pow( 1. - e, 3. ), d = dot( n, key ), a = vA, s = max( 0., dot( r, key ) ); int k = int( vK + .5 );
  if ( k == ${TORTOISE} ) { float t = cell( vO * vec3( 70., 48., 48. ) ) * .70 + cell( vO * 160. ) * .30; c = mix( vec3( .20, .085, .05 ), vec3( .62, .31, .11 ), smoothstep( .40, .82, t ) ); }
  vec3 soft = vec3( 1.02, .86, .70 ) * mix( max( 0., d * .6 + .4 ), max( 0., d ), .4 ) + mix( vec3( .40, .32, .40 ), vec3( .60, .55, .66 ), n.y * .5 + .5 ), o;
  if ( k == ${METAL} ) o = c * room( r ) * 1.30 + vec3( 1., .92, .78 ) * f * .22;
  else if ( k == ${PEARL} ) o = c * ( soft * .66 + vec3( .20, .17, .14 ) ) + vec3( .09, .00, .03 ) * ( 1. - e ) + vec3( -.03, .03, .05 ) * smoothstep( .5, .95, e ) + vec3( 1., .95, .9 ) * ( pow( s, 46. ) * .70 + pow( s, 6. ) * .10 + f * .12 );
  else if ( k == ${GEM} ) { vec3 q = refract( - v, n, .62 ), i = reflect( q, normalize( vec3( .3, .75, - .2 ) ) ); o = c * ( .30 + 1.15 * room( i ) * ( .35 + .65 * abs( dot( q, n ) ) ) ) + room( r ) * ( .10 + .55 * f ) + vec3( 1., .95, .95 ) * pow( s, 60. ) * .9; }
  else o = c * ( soft * .88 + vec3( .17, .15, .12 ) ) + vec3( 1., .9, .8 ) * f * ( k == ${CLOTH} ? .08 : .20 ) + vec3( 1., .95, .88 ) * ( k == ${CLOTH} ? pow( s, 14. ) * .07 : pow( s, 48. ) * .62 + .10 * smoothstep( .55, .95, r.y ) );
  o = o * ( 1. + o * .10 ) / ( 1. + o * .22 ) * 1.10;
  #ifdef GLASS
  float g = smoothstep( .30, .34, fract( ( vO.x * .75 + vO.y ) * 7. + r.x * .35 ) ) * smoothstep( .52, .46, fract( ( vO.x * .75 + vO.y ) * 7. + r.x * .35 ) ); o = mix( c * ( .80 + .35 * max( 0., d ) ), vec3( 1. ), .55 * g * ( 1. - a ) ); a = clamp( a + ( 1. - a ) * ( .13 * g + .5 * f ) + .5 * pow( s, 90. ), 0., 1. );
  #endif
  #ifdef SHADE
  o = c; a = vA;
  #endif
  gl_FragColor = vec4( o, a );
}`;
const mats = {};
export function matter(what = '') {      // '': solid things; 'GLASS': lenses; 'SHADE': the soft shadow under a thing
  return mats[what] ||= new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, defines: what ? { [what]: 1 } : {}, transparent: !!what, depthWrite: !what, side: what === 'SHADE' ? T.DoubleSide : what ? T.DoubleSide : T.FrontSide });
}

/* one body out of many: add(shape, colour, kind, where) */
const rgb = c => { const n = parseInt(c.slice(1), 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
export class Heap {
  constructor() { this.P = []; this.N = []; this.C = []; this.K = []; this.A = []; this.I = []; this.at = []; }
  // tag: anything the wearer wants back for every corner of this part (a place on a chain)
  add(g, col, kind = GLOSS, m = null, { see = 1, tag = null } = {}) {
    const p = g.attributes.position, n = g.attributes.normal, base = this.P.length / 3, a = V(), c = rgb(col), nm = m && new T.Matrix3().getNormalMatrix(m), flip = m && m.determinant() < 0;
    for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(p, i); if (m) a.applyMatrix4(m); this.P.push(a.x, a.y, a.z); a.fromBufferAttribute(n, i); if (m) a.applyMatrix3(nm).normalize(); this.N.push(a.x, a.y, a.z); this.C.push(...c); this.K.push(kind); this.A.push(typeof see === 'function' ? see(i) : see); this.at.push(tag); }
    const l = g.index ? g.index.array : [...Array(p.count).keys()]; for (let i = 0; i < l.length; i += 3) flip ? this.I.push(base + l[i], base + l[i + 2], base + l[i + 1]) : this.I.push(base + l[i], base + l[i + 1], base + l[i + 2]);
    g.dispose(); return this;
  }
  copy() { const h = new Heap(); for (const k of ['P', 'N', 'C', 'K', 'A', 'I', 'at']) h[k] = this[k].slice(); return h; }
  get empty() { return !this.P.length; }
  move(m) { const v = V(), n = new T.Matrix3().getNormalMatrix(m); for (const [l, f] of [[this.P, () => v.applyMatrix4(m)], [this.N, () => v.applyMatrix3(n).normalize()]]) for (let i = 0; i < l.length; i += 3) { v.fromArray(l, i); f(); v.toArray(l, i); } }
  geometry() { const g = new T.BufferGeometry(), s = (n, l, k) => g.setAttribute(n, new T.Float32BufferAttribute(l, k)); s('position', this.P, 3); s('normal', this.N, 3); s('col', this.C, 3); s('kind', this.K, 1); s('see', this.A, 1); g.setIndex(this.I); return g; }
  mesh(what = '') { const m = new T.Mesh(this.geometry(), matter(what)); m.frustumCulled = false; return m; }
}

/* shapes */
const at = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => M().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), Array.isArray(s) ? V(...s) : V(s, s, s));
const ball = (r, n = 14) => new T.SphereGeometry(r, n, Math.max(6, Math.round(n * .7)));
const wire = (pts, r, { seg = 40, closed = false, sides = 8 } = {}) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => (p.isVector3 ? p : V(...p))), closed, 'centripetal'), seg, r, sides, closed);
const stick = (a, b, r, sides = 8) => { const d = V().subVectors(b, a), g = new T.CylinderGeometry(r, r, d.length(), sides); g.applyMatrix4(M().compose(a.clone().add(b).multiplyScalar(.5), new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, 1, 1))); return g; };
const lathe = (pts, n = 24) => new T.LatheGeometry(new T.SplineCurve(pts.map(([r, y]) => new T.Vector2(Math.max(r, 1e-5), y))).getPoints(pts.length * 4), n);
// a crescent: its outer edge is a true circle of radius r, open at the top by a to either side; it swells to `wide` and `deep` at the foot and thins out to its two points
const moon = (r, a, wide, deep, n = 44, m = 10) => { const P = [], N = [], I = []; for (let i = 0; i <= n; i++) { const t = i / n, e = Math.sin(t * PI) ** .85, w = .0006 + wide * .5 * e, d = .0006 + deep * e, q = PI / 2 + a + t * (2 * PI - 2 * a), x = Math.cos(q), y = Math.sin(q);
  for (let k = 0; k <= m; k++) { const f = k / m * 2 * PI, u = Math.cos(f), v = Math.sin(f); P.push(x * (r - w + w * u), y * (r - w + w * u), d * v); const l = Math.hypot(u / w, v / d); N.push(x * u / w / l, y * u / w / l, v / d / l); if (i < n && k < m) { const o = i * (m + 1) + k; I.push(o, o + m + 1, o + 1, o + 1, o + m + 1, o + m + 2); } } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(I); return g; };
const facets = g => { const o = g.index ? g.toNonIndexed() : g; o.computeVertexNormals(); return o; };
const ringOf = (r, w, n = 20) => new T.TorusGeometry(r, w, 7, n);
// a flat shape with a rounded edge, standing on XY, its middle at z = 0
const slab = (shape, depth, round, curve = 10) => { const g = new T.ExtrudeGeometry(shape, { depth: Math.max(1e-4, depth - 2 * round), bevelThickness: round, bevelSize: round, bevelOffset: -round, bevelSegments: 2, curveSegments: curve }); g.translate(0, 0, -depth / 2 + round); return smooth(g, .5); };
const outline = pts => new T.Shape(pts.map(([x, y]) => new T.Vector2(x, y)));
// corners sharper than `most` (as a dot product) stay sharp, the others become round
function smooth(g, most) { const p = g.attributes.position, n = g.attributes.normal, near = new Map(), key = i => [p.getX(i), p.getY(i), p.getZ(i)].map(x => Math.round(x * 2e5)).join(); for (let i = 0; i < p.count; i++) { const k = key(i); near.has(k) ? near.get(k).push(i) : near.set(k, [i]); } const old = n.array.slice(), a = V(), b = V(), s = V(); for (const l of near.values()) for (const i of l) { a.fromArray(old, i * 3); s.set(0, 0, 0); for (const j of l) if (a.dot(b.fromArray(old, j * 3)) > most) s.add(b); s.normalize(); n.setXYZ(i, s.x, s.y, s.z); } return g; }

/* ---- glasses ---- on her face: x to her left, y up, z ahead; the zero is that of her head file. Her eyes sit at (±.068, 1.622), the bridge of her nose at (0, 1.63, .186) */
const EYE = [.0705, 1.6225], BEND = (x, y) => .1965 - 1.25 * x * x + (y - 1.655) * .14;      // how a front lies before her face: round it, and closer to her cheeks than to her brow
const bent = (g, off = 0) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + BEND(p.getX(i), p.getY(i)) + off); return g; };
// a closed line round one lens, from its half width and half height in every direction. power: 2 a circle, more is squarer
const lens = f => [...Array(56)].map((_, i) => { const a = i / 56 * 2 * PI, [x, y] = f(Math.cos(a), Math.sin(a), a); return [EYE[0] + x, EYE[1] + y]; });
const sup = (c, s, k) => [Math.sign(c) * Math.abs(c) ** (2 / k), Math.sign(s) * Math.abs(s) ** (2 / k)];
const mirror = l => l.map(([x, y]) => [-x, y]).reverse(), front = l => l.map(([x, y]) => V(x, y, BEND(x, y)));
const wider = (l, by) => l.map(([x, y], i) => { const a = l[(i + l.length - 1) % l.length], b = l[(i + 1) % l.length], tx = b[0] - a[0], ty = b[1] - a[1], k = Math.hypot(tx, ty) || 1, w = typeof by === 'function' ? by(x - EYE[0], y - EYE[1]) : by; return [x + ty / k * w, y - tx / k * w]; });
// the arms: straight from the corner of the front past her temples and over her ears; the last bit goes down behind them, where nobody sees it
const TEMPLE = [[.140, .1290], [.120, .1410], [.100, .1495], [.080, .1580], [.060, .1665], [.040, .1750], [.020, .1820], [0, .1880], [-.018, .1915]];
function arms(h, F, col, kind, [cx, cy], r, flat = 1) {
  const { x, y, z } = V(cx, cy, BEND(cx, cy) - .003).applyMatrix4(F), rise = d => y + (1.6655 - y) * (z - d) / (z + .018), out = d => x + .0025 + (.1880 - x) * (z - d) / z, l = [[x, y, z], [out(z - .009), rise(z - .009), z - .009]]; for (const [d, w] of TEMPLE) if (d < z - .022) l.push([Math.max(w, d > 0 ? out(d) : w), rise(d), d]); l.push([.1900, 1.6640, -.0360], [.1790, 1.6480, -.0560], [.1690, 1.6250, -.0660]);
  for (const s of [1, -1]) { const c = new T.CatmullRomCurve3(l.map(([a, b, d]) => V(s * a, b, d)), false, 'centripetal'), g = new T.TubeGeometry(c, 54, r, 10); if (flat !== 1) { const p = g.attributes.position; for (let i = 0; i <= 54; i++) { const m = c.getPointAt(i / 54); for (let j = 0; j <= 10; j++) { const k = i * 11 + j; p.setY(k, m.y + (p.getY(k) - m.y) * flat); } } g.computeVertexNormals(); } h.add(g, col, kind); }
}
const pads = (h, col) => { for (const s of [1, -1]) { h.add(wire([[s * .0165, 1.6330, BEND(.0165, 1.633)], [s * .0155, 1.6250, .1905], [s * .0190, 1.6170, .1850]], .0009, { seg: 12, sides: 6 }), col, METAL); h.add(ball(.0050, 12), '#F6E3D6', GLOSS, at(s * .0190, 1.6150, .1835, 0, s * .7, s * -.25, [.55, 1.15, .8])); } };
const pane = (h, l, col, see) => { for (const o of [l, mirror(l)]) { const g = bent(new T.ShapeGeometry(outline(o), 1), -.0004), p = g.attributes.position; h.add(g, col, GLOSS, null, { see: typeof see === 'function' ? i => see(p.getY(i) - EYE[1]) : see }); } };
const rims = (h, l, by, depth, col, kind, round = .0016) => { for (const o of [l, mirror(l)]) { const w = o === l ? wider(l, by) : mirror(wider(l, by)), s = outline(w); s.holes.push(new T.Path(o.map(([x, y]) => new T.Vector2(x, y)))); h.add(bent(slab(s, depth, round, 1)), col, kind); } };

const EYEWEAR = {
  // six sides each: the ring of benzene, in fine gold wire, with the three double bonds as a second line on every other side
  D201(h, g) {
    const l = lens((c, s, a) => { const w = PI / 3, t = ((a % w) + w) % w - w / 2, r = .0530 * Math.cos(w / 2) / Math.cos(t), k = .86, R = r * (1 - k) * .5 + r * k; return [R * c * 1.06 * 1.06, R * s * 1.06 * .99]; });
    for (const o of [l, mirror(l)]) h.add(wire(front(o), .0021, { seg: 110, closed: true, sides: 8 }), GOLD, METAL);
    const hex = r => [...Array(6)].map((_, i) => [r * Math.cos(i * PI / 3) * 1.12, r * Math.sin(i * PI / 3) * 1.03]), H = hex(.0425); for (const s of [1, -1]) for (const i of s > 0 ? [0, 2, 4] : [1, 3, 5].map(i => (8 - i) % 6)) { const a = H[i], b = H[(i + 1) % 6], q = (u, v) => V(s * (EYE[0] + a[0] + (b[0] - a[0]) * u), EYE[1] + a[1] + (b[1] - a[1]) * u, 0); const A = q(.16), B = q(.84); A.z = BEND(A.x, A.y); B.z = BEND(B.x, B.y); h.add(stick(A, B, 0.0013, 6), GOLD, METAL); }
    h.add(wire([[-.0135, 1.6300, BEND(.0135, 1.63)], [-.0070, 1.6370, .1985], [.0070, 1.6370, .1985], [.0135, 1.6300, BEND(.0135, 1.63)]], .0020, { seg: 16 }), GOLD, METAL);
    pads(h, GOLD); pane(g, l, '#EAF3FF', .05); return [GOLD, METAL, [.1290, 1.6245], .0019];
  },
  // large and round in honey acetate, with the brown of a medicine bottle for glass
  D202(h, g) {
    const l = lens((c, s) => { const [x, y] = sup(c, s, 2.35); return [x * .0512, y * .0455 + .0005]; });
    rims(h, l, (x, y) => .0068 + .0016 * Math.max(0, y / .0455), .0074, '#8E4A20', GLOSS); h.add(bent(slab(outline([[-.0165, 1.6335], [-.0100, 1.6300], [.0100, 1.6300], [.0165, 1.6335], [.0175, 1.6460], [.0085, 1.6430], [-.0085, 1.6430], [-.0175, 1.6460]]), .0072, .0016, 1)), '#8E4A20', GLOSS);
    for (const s of [1, -1]) h.add(ball(.0021, 10), GOLD, METAL, at(s * .1243, 1.6470, BEND(.1243, 1.647) + .0036, 0, 0, 0, [1.5, 1, .6])); pane(g, l, '#5B2A0E', y => .86 - .34 * Math.max(0, Math.min(1, (.025 - y) / .07))); return ['#8E4A20', GLOSS, [.1268, 1.6430], .0030, 1.6];
  },
  // the pharmacist's own: tortoiseshell acetate, wider above than below, a keyhole over the nose
  D203(h, g) {
    const l = lens((c, s) => { const [x, y] = sup(c, s, 2.5), t = y > 0 ? 1 : 1 - .16 * -y; return [x * .0520 * t + .0008 * y, y * (y > 0 ? .0420 : .0440)]; });
    rims(h, l, (x, y) => .0056 + .0024 * Math.max(0, y / .042), .0068, '#7A4622', TORTOISE); h.add(bent(slab(outline([[-.0190, 1.6350], [-.0110, 1.6345], [-.0060, 1.6390], [.0060, 1.6390], [.0110, 1.6345], [.0190, 1.6350], [.0195, 1.6480], [.0095, 1.6475], [-.0095, 1.6475], [-.0195, 1.6480]]), .0066, .0015, 1)), '#7A4622', TORTOISE);
    for (const s of [1, -1]) h.add(ball(.0019, 10), GOLD, METAL, at(s * .1268, 1.6500, BEND(.1268, 1.65) + .0034, 0, 0, 0, [1, 1.7, .6])); pane(g, l, '#F2F6FF', .05); return ['#7A4622', TORTOISE, [.1275, 1.6470], .0027, 1.6];
  },
  // drawn up to a point at the corners, black plum, with gold at the tips; the glass goes from deep mauve to nearly clear
  D204(h, g) {
    const l = lens((c, s) => { const [x, y] = sup(c, s, 2.15), up = Math.max(0, x) ** 1.6 * Math.max(0, y * .5 + .5) ** 2; return [x * .0530 + up * .0130, y * (y > 0 ? .0310 : .0410) + up * .0330 - Math.max(0, -x) * .0030 - .0020]; });
    rims(h, l, (x, y) => .0054 + .0062 * Math.max(0, Math.min(1, (x + .005) / .055)) * Math.max(0, Math.min(1, (y + .004) / .035)), .0076, '#3B1A33', GLOSS); h.add(bent(slab(outline([[-.0180, 1.6270], [-.0090, 1.6300], [.0090, 1.6300], [.0180, 1.6270], [.0200, 1.6385], [.0090, 1.6390], [-.0090, 1.6390], [-.0200, 1.6385]]), .0072, .0016, 1)), '#3B1A33', GLOSS);
    for (const s of [1, -1]) for (let i = 0; i < 3; i++) { const x = .1372 - i * .0066, y = 1.6688 - i * .0010; h.add(ball(.0024 - i * .0004, 9), GOLD, METAL, at(s * x, y, BEND(x, y) + .0037, 0, 0, 0, [1, 1, .6])); } pane(g, l, '#5E2A6B', y => Math.max(.16, Math.min(.84, .52 + y * 9))); return ['#3B1A33', GLOSS, [.1375, 1.6640], .0029, 1.7];
  },
};

/* ---- earrings ---- hung from the origin, for her left ear; the right one is its mirror. `stud` stays on the lobe, `drop` swings from `hook` */
const EARRINGS = {
  D101(stud, drop) {      // two halves of a capsule on a gold wire
    stud.add(ball(.0034, 12), GOLD, METAL, at(0, 0, .002)); drop.add(wire([[0, 0, .0022], [0, -.0050, .0026], [0, -.0095, 0]], .0009, { seg: 10, sides: 6 }), GOLD, METAL);
    const R = .0082, top = -.0100; drop.add(lathe([[0, 0], [R * .55, -.0012], [R * .93, -.0050], [R, -.0095], [R, -.0195]].map(([r, y]) => [r, y]).reverse(), 22), '#E9775E', GLOSS, at(0, top)); drop.add(lathe([[0, -.0385], [R * .52, -.0374], [R * .88, -.0338], [R * .945, -.0290], [R * .945, -.0185]], 22), CREAM, GLOSS, at(0, top)); drop.add(new T.TorusGeometry(R * .985, .0010, 7, 24), GOLD, METAL, at(0, top - .0195, 0, PI / 2)); drop.add(lathe([[0, .0012], [.0026, .0006], [.0032, -.0014], [.0030, -.0020]].reverse(), 14), GOLD, METAL, at(0, top + .0002));
  },
  D102(stud) { stud.add(ball(.0112, 22), PEARLY, PEARL, at(0, 0, .0085)); stud.add(new T.TorusGeometry(.0050, .0014, 7, 18), GOLD, METAL, at(0, 0, .0010)); },
  D103(stud, drop) {      // one bell of the foxglove, open downwards, freckled at the lip
    stud.add(ball(.0032, 12), GOLD, METAL, at(0, 0, .002)); drop.add(wire([[0, 0, .0020], [0, -.0060, .0030], [0, -.0120, 0]], .0009, { seg: 10, sides: 6 }), GOLD, METAL);
    const g = lathe([[.0002, 0], [.0052, -.0018], [.0074, -.0080], [.0092, -.0180], [.0104, -.0265], [.0140, -.0325], [.0150, -.0338]].reverse(), 30); { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + Math.max(0, (-y - .024) / .010) * .10 * Math.cos(a * 5); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); p.setY(i, y - Math.max(0, (-y - .024) / .010) * .0016 * Math.cos(a * 5)); } g.computeVertexNormals(); }
    const inner = g.clone(); { const i = inner.index.array; for (let k = 0; k < i.length; k += 3) [i[k + 1], i[k + 2]] = [i[k + 2], i[k + 1]]; const n = inner.attributes.normal; for (let k = 0; k < n.count; k++) n.setXYZ(k, -n.getX(k), -n.getY(k), -n.getZ(k)); } drop.add(g, '#7E4088', GLOSS, at(0, -.0125)); drop.add(inner, '#E7C6E2', CLOTH, at(0, -.0125, 0, 0, 0, 0, .97));
    for (let i = 0; i < 9; i++) { const a = PI / 2 + (i - 4) * .33, y = -.0400 + (i % 3) * .0032, r = .0112 + (i % 3 ? .0002 : .0012) - (i % 3) * .0010; drop.add(ball(.0010, 6), '#F6E4F2', GLOSS, at(r * Math.cos(a), y, r * Math.sin(a))); }
    for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI; drop.add(ball(.0040, 10), GOLD, METAL, at(.0040 * Math.cos(a), -.0150, .0040 * Math.sin(a), .5 * Math.sin(a), 0, -.5 * Math.cos(a), [.55, 1.35, .55])); } drop.add(stick(V(0, -.040, 0), V(0, -.0485, 0), .0008, 6), GOLD, METAL); drop.add(ball(.0018, 8), GOLD, METAL, at(0, -.0490, 0));
  },
  D104(stud, drop) {      // a thin moon of silver with one small star of a stone
    stud.add(ball(.0032, 12), SILVER, METAL, at(0, 0, .002)); drop.add(ringOf(.0032, .0008, 16), SILVER, METAL, at(0, -.0042, .0016)); const R = .0190, a0 = .36; drop.add(moon(R, a0, .0036, .0021), SILVER, METAL, at(0, -.0262, .0016)); for (const x of [1, -1]) drop.add(ball(.00095, 8), SILVER, METAL, at(x * (R - .0006) * Math.sin(a0), (R - .0006) * Math.cos(a0) - .0262, .0016));
    drop.add(ringOf(.0022, .0007, 14), SILVER, METAL, at(0, -.0078, .0016, 0, PI / 2)); drop.add(facets(new T.OctahedronGeometry(.0034)), '#DCEBFF', GEM, at(0, -.0232, .0016, 0, .4, 0, [1, 1.3, .8])); drop.add(stick(V(0, -.0095, .0016), V(0, -.0190, .0016), .0006, 6), SILVER, METAL);
  },
};

/* ---- necklaces ---- `along(h, place)` lays what goes all the way round; place(s) = a frame at s metres from the middle (+ to her left), standing out from what she wears.
   `hang` hangs from the middle, or from the places it names. drop: which of the measured lengths (0 short, 1 long, 2 short with nothing on it) */
// the links of a chain, each turned a quarter against the one before it
const chain = (w, col, size = .0046, from = 0) => (h, place, half) => { const n = Math.round(half / size); for (const s of [1, -1]) for (let i = 0; i < n; i++) { const at_ = s * (from + (i + .5) * (half - from) / n), f = place(at_, w * 1.1); h.add(new T.TorusGeometry(size * .40, w * .46, 5, 9), col, METAL, f.clone().multiply(at(0, 0, 0, i % 2 ? PI / 2 - .35 : .35, 0, 0, [1.55, 1, 1])), { tag: at_ }); } };
const bail = (h, col = GOLD, y = -.0030) => h.add(ringOf(.0030, .0008, 14), col, METAL, at(0, y, .0010, 0, .5));
// the three signs of the apothecary, drawn with one thick line
const SIGNS = {
  scruple: [[[-.34, .30], [-.05, .52], [.30, .34], [.40, 0], [.30, -.34], [-.05, -.52], [-.34, -.30]], [[-.16, 0], [.10, 0], [.39, 0]]],
  drachm: [[[-.30, .50], [0, .50], [.30, .50], [.06, .20], [-.04, .08], [.24, .02], [.32, -.22], [.14, -.50], [-.12, -.55], [-.32, -.42]]],
  ounce: [[[-.24, .78], [.02, .80], [.26, .78], [.04, .52], [-.20, .26], [.02, .28], [.28, .26], [.06, .02], [-.02, -.06], [.24, -.12], [.31, -.34], [.14, -.62], [-.10, -.66], [-.30, -.54]]],
};
const sign = (h, what, k, m, r = .00085) => { for (const l of SIGNS[what]) h.add(wire(l.map(([x, y]) => [x * k, y * k, 0]), r, { seg: 30, sides: 6 }), INK, GLOSS, m); };
const weight = (h, what, R, up = 0) => { bail(h, GOLD, up - .0030); h.add(lathe([[0, .0014], [R * .80, .0014], [R * .88, .0022], [R, .0016], [R, -.0016], [R * .9, -.0020], [0, -.0020]].reverse(), 34), GOLD, METAL, at(0, up - .0058 - R, .0022, PI / 2)); sign(h, what, R * .82, at(0, up - .0058 - R + (what === 'ounce' ? -.0006 : 0), .0040)); };
const NECKLACES = {
  D301: { drop: 0, along: chain(.0017, GOLD), hang(h) {      // caffeine as chemists draw it: a ring of six and a ring of five, four nitrogens blue, two oxygens red
    bail(h); const k = .0098, hx = i => [Math.cos(PI / 6 + i * PI / 3) * k, Math.sin(PI / 6 + i * PI / 3) * k], c = [...Array(6)].map((_, i) => hx(i)), [cx, cy] = [-.0052, -.0222]; // c0 up right, c1 top, c2 up left, c3 low left, c4 bottom, c5 low right
    const mid = [(c[0][0] + c[5][0]) / 2, 0], s = k, five = [[c[0][0] + s * .951, c[0][1] + s * .309 - .0004], [c[0][0] + s * 1.539, 0], [c[5][0] + s * .951, c[5][1] - s * .309 + .0004]];
    const P = { C6: c[1], N1: c[2], C2: c[3], N3: c[4], C4: c[5], C5: c[0], N7: five[0], C8: five[1], N9: five[2], O6: [c[1][0], c[1][1] + k * .95], O2: [c[3][0] - k * .82, c[3][1] - k * .48], M1: [c[2][0] - k * .82, c[2][1] + k * .48], M3: [c[4][0], c[4][1] - k * .95], M7: [five[0][0] + k * .40, five[0][1] + k * .85] }, p = n => V(P[n][0] + cx, P[n][1] + cy, .0024);
    for (const [a, b, two] of [['C6', 'N1'], ['N1', 'C2'], ['C2', 'N3'], ['N3', 'C4'], ['C4', 'C5', 1], ['C5', 'C6'], ['C5', 'N7'], ['N7', 'C8'], ['C8', 'N9', 1], ['N9', 'C4'], ['C6', 'O6', 1], ['C2', 'O2', 1], ['N1', 'M1'], ['N3', 'M3'], ['N7', 'M7']]) { const A = p(a), B = p(b); if (!two) { h.add(stick(A, B, .00125, 7), GOLD, METAL); continue; } const d = V().subVectors(B, A).normalize(), n = V(-d.y, d.x, 0).multiplyScalar(.0014); h.add(stick(A.clone().add(n), B.clone().add(n), .00085, 6), GOLD, METAL); h.add(stick(A.clone().sub(n), B.clone().sub(n), .00085, 6), GOLD, METAL); }
    for (const n in P) h.add(ball(n[0] === 'M' ? .0020 : .0029, 12), n[0] === 'N' ? '#3F6FB5' : n[0] === 'O' ? '#D2483F' : GOLD, n[0] === 'N' || n[0] === 'O' ? GLOSS : METAL, at(...p(n).toArray())); h.add(stick(V(cx + P.O6[0], cy + P.O6[1], .0024), V(0, -.0052, .0012), .0007, 6), GOLD, METAL); } },
  D302: { drop: 0, along: chain(.0017, GOLD), hang: h => weight(h, 'ounce', .0108), more: [[.031, h => weight(h, 'drachm', .0086)], [-.031, h => weight(h, 'scruple', .0070)]] },
  D303: { drop: 2, along(h, place, half) {      // one row of pearls, a little larger to the middle, a gold bead after every sixth
    let s = 0, i = 0; const size = x => .0066 - .0028 * Math.min(1, x / .20); while (s < half - .004) { const r = size(s), gold = i % 6 === 3; for (const k of i ? [1, -1] : [1]) h.add(ball(gold ? r * .62 : r, 14), gold ? GOLD : PEARLY, gold ? METAL : PEARL, place(k * s, r), { tag: k * s }); const a = gold ? r * .62 : r; i++; const nr = size(s + r) * (i % 6 === 3 ? .62 : 1); s += a + nr + .0002; } } },
  D304: { drop: 1, along: chain(.0021, GOLD, .0062), hang(h) {      // the pomander: a ball of gold that opens like an orange, and something violet inside
    bail(h, GOLD, -.0032); const R = .0135, m = at(0, -.0072 - R, .0040); h.add(ball(R * .84, 18), MAUVE, GEM, m); for (let i = 0; i < 8; i++) h.add(new T.TorusGeometry(R, .0011, 6, 34), GOLD, METAL, m.clone().multiply(at(0, 0, 0, 0, i * PI / 8))); h.add(new T.TorusGeometry(R * 1.02, .0019, 7, 36), GOLD, METAL, m.clone().multiply(at(0, 0, 0, PI / 2)));
    for (const y of [.62, -.62]) h.add(new T.TorusGeometry(R * Math.sqrt(1 - y * y) * 1.02, .0009, 6, 30), GOLD, METAL, m.clone().multiply(at(0, R * y, 0, PI / 2))); h.add(ball(.0036, 12), GOLD, METAL, at(0, -.0072, .0040, 0, 0, 0, [1.2, .7, 1.2])); h.add(ball(.0034, 12), GOLD, METAL, at(0, -.0072 - 2 * R, .0040, 0, 0, 0, [1.2, .7, 1.2])); h.add(stick(V(0, -.0075 - 2 * R, .004), V(0, -.0135 - 2 * R, .004), .0009, 6), GOLD, METAL); h.add(ball(.0044, 14), PEARLY, PEARL, at(0, -.0170 - 2 * R, .0040)); } },
};

/* ---- bracelets ---- round her right wrist: round(a, out, along) = the place at angle a (0 is what one sees of it when her arm hangs, between the back of her wrist and her thumb; + goes towards her little finger), `out` metres off her skin or
   cuff and `along` towards her hand; its frame has x round the wrist, y towards the hand, z away from her. `size` = the way round it */
const band = (h, round, w, out, col, kind, { from = -PI, to = PI, n = 72, thick = .0012, wide = null } = {}) => {      // a flat strip with a rounded back
  const S = [[-1, 0], [-.86, .7], [-.4, 1], [.4, 1], [.86, .7], [1, 0], [.8, -.5], [-.8, -.5]], P = [], I = []; for (let i = 0; i <= n; i++) { const a = from + (to - from) * i / n, k = wide ? wide(a) : 1; for (const [y, z] of S) { const m = round(a, out + z * thick, y * w * k); P.push(m.elements[12], m.elements[13], m.elements[14]); } if (i) for (let j = 0; j < 8; j++) { const p = (i - 1) * 8 + j, q = (i - 1) * 8 + (j + 1) % 8; I.push(p, p + 8, q, q, p + 8, q + 8); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); h.add(g, col, kind);
};
const cable = (h, round, r, out, col, kind, { from = -PI, to = PI, along = () => 0, seg = 90, sides = 8 } = {}) => { const closed = to - from > 6.28, n = closed ? 40 : 40, l = []; for (let i = 0; i < n + (closed ? 0 : 1); i++) { const a = from + (to - from) * i / n; l.push(V().setFromMatrixPosition(round(a, out, along(a)))); } h.add(wire(l, r, { seg, closed, sides }), col, kind); };
const BRAILLE = { c: [1, 4], a: [1], r: [1, 2, 3, 5], e: [1, 5] };
const BRACELETS = {
  D401(h, round, { size }) {      // a gold bar on a fine chain; the dots say "care", as the dots on a medicine box say its name
    const n = Math.round(size / .0052); for (let i = 0; i < n; i++) { const a = i / n * 2 * PI - PI; if (Math.abs(a) < .80) continue; h.add(new T.TorusGeometry(.0021, .0008, 5, 9), GOLD, METAL, round(a, .0012, 0).multiply(at(0, 0, 0, i % 2 ? PI / 2 - .35 : .35, 0, 0, [1.55, 1, 1]))); }
    band(h, round, .0062, .0014, GOLD, METAL, { from: -.84, to: .84, n: 30, thick: .0013 }); [...'care'].forEach((c, i) => { for (const d of BRAILLE[c]) { const col = d > 3 ? 1 : 0, row = (d - 1) % 3, u = (i - 1.5) * .40 + (col - .5) * .15; h.add(ball(.00135, 8), CREAM, GLOSS, round(u, .0026, -(1 - row) * -.0031)); } });
  },
  D402(h, round, { hands }) {      // the pulse watch: a plum strap, a cream face, and a hand for the seconds
    band(h, round, .0068, .0010, '#6E2F45', CLOTH, { thick: .0014, wide: a => 1 - .22 * Math.min(1, Math.abs(a) / 2) }); for (const y of [-1, 1]) cable(h, round, .00035, .0026, '#C98FA0', CLOTH, { along: a => y * .0052 * (1 - .22 * Math.min(1, Math.abs(a) / 2)), sides: 5 });
    const f = round(0, .0030, 0), R = .0150, on = (...a) => f.clone().multiply(at(...a)); h.add(lathe([[0, -.0030], [R * .95, -.0030], [R * 1.06, -.0008], [R * 1.08, .0016], [R * 1.00, .0036], [R * .90, .0032]], 40), GOLD, METAL, on(0, 0, .0010, PI / 2)); h.add(new T.CircleGeometry(R * .93, 40), CREAM, CLOTH, on(0, 0, .0036));
    for (let i = 0; i < 12; i++) { const a = i * PI / 6, big = i % 3 === 0; h.add(new T.BoxGeometry(big ? .0013 : .0007, big ? .0030 : .0020, .0004), INK, GLOSS, on(Math.sin(a) * R * .76, Math.cos(a) * R * .76, .0038, 0, 0, -a)); } for (const s of [1, -1]) h.add(new T.BoxGeometry(.0034, .0118, .0026), GOLD, METAL, on(s * R * 1.08, 0, -.0006)); h.add(lathe([[0, .0030], [.0020, .0028], [.0024, .0008], [.0020, 0]].reverse(), 12), GOLD, METAL, on(R * .80, R * .80, .0010, 0, 0, -PI / 4));
    hands.frame = f.clone().multiply(at(0, 0, .0040)); hands.hour.add(new T.BoxGeometry(.0013, R * .50, .0004), INK, GLOSS, at(0, R * .21, 0)); hands.minute.add(new T.BoxGeometry(.0010, R * .74, .0004), INK, GLOSS, at(0, R * .32, .0005)); hands.second.add(new T.BoxGeometry(.0006, R * .92, .0003), '#A6457A', GLOSS, at(0, R * .30, .0010)); hands.second.add(ball(.0014, 10), GOLD, METAL, at(0, 0, .0008, 0, 0, 0, [1, 1, .5]));
  },
  D403(h, round, { size }) {      // violet stones, each in its own gold cup, all the way round
    const n = Math.round(size / .0118); for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, f = round(a, .0030, 0); h.add(facets(new T.CylinderGeometry(.0030, .0049, .0026, 8)), '#8C4BB0', GEM, f.clone().multiply(at(0, 0, .0016, PI / 2, PI / 8, 0, [.92, 1, 1.25]))); h.add(new T.TorusGeometry(.0050, .0009, 6, 18), GOLD, METAL, f.clone().multiply(at(0, 0, .0002, 0, 0, 0, [.94, 1.27, 1.3]))); h.add(ball(.0012, 8), GOLD, METAL, round(a + PI / n, .0024, 0)); h.add(lathe([[0, -.0022], [.0036, -.0018], [.0048, .0004]], 12), DEEP, METAL, f.clone().multiply(at(0, 0, 0, PI / 2, 0, 0, [.92, 1, 1.25]))); }
  },
  D404(h, round) {      // two copper wires turned round each other, open on the inside of the wrist, a bead at each end
    for (const k of [0, PI]) { const l = [], n = 150, A = 2.62; for (let i = 0; i <= n; i++) { const a = -A + 2 * A * i / n, t = a * 11 + k; l.push(V().setFromMatrixPosition(round(a, .0036 + .0015 * Math.cos(t), .0015 * Math.sin(t)))); } h.add(wire(l, .0015, { seg: 260, sides: 7 }), COPPER, METAL); } for (const s of [1, -1]) h.add(ball(.0038, 14), COPPER, METAL, round(s * 2.66, .0036, 0));
  },
};

/* ---- rings ---- on her finger: x across it, y towards its tip, z off its back; the finger is a round of radius R about the origin (its middle axis is y) */
const hoop = (h, R, r, col, kind = METAL, y = 0, flat = 1) => h.add(new T.TorusGeometry(R + r * .55, r, 8, 34), col, kind, at(0, y, 0, PI / 2, 0, 0, [1, 1, flat]));
// a claw follows the stone from under it, past its widest line, and lies down on it with a round tip: `line` = the way it goes, [out along the corner x, y, up]
const claw = (h, line, col = GOLD, r = .0006) => { h.add(wire(line, r, { seg: 12, sides: 6 }), col, METAL); h.add(ball(r * 1.45, 8), col, METAL, at(...line[line.length - 1])); };
const RINGS = {
  D451(h, R) { hoop(h, R, .0011, GOLD); const g = new T.BoxGeometry(.0068, .0068, .0068); g.applyMatrix4(at(0, 0, 0, 0, 0, PI / 4)); g.applyMatrix4(at(0, 0, 0, Math.atan(Math.SQRT2))); g.applyMatrix4(at(0, 0, 0, 0, 0, 0, [1.08, 1.08, .74])); h.add(facets(g), '#CFE6F4', GEM, at(0, 0, R + .0050, 0, 0, .3)); 
    // three claws, one at each of the crystal's three low corners, each with its tip on the face above that corner
    g.applyMatrix4(at(0, 0, 0, 0, 0, .3)); const p = g.attributes.position, low = []; for (let i = 0; i < p.count; i++) { const v = [p.getX(i), p.getY(i), p.getZ(i)], d = Math.hypot(v[0], v[1]); if (d > .004 && v[2] < 0) { const a = Math.atan2(v[1], v[0]); if (!low.some(b => Math.abs(Math.cos(a - b) - 1) < .01)) low.push(a); } }
    for (const a of low) claw(h, [[.0030, -.0040], [.0056, -.0030], [.0066, -.0014], [.0059, .0001], [.0049, .0006]].map(([d, z]) => [d * Math.cos(a), d * Math.sin(a), R + .0050 + z])); },
  D452(h, R) { hoop(h, R, .0013, GOLD, METAL, 0, 1.3); const s = new T.Shape(); s.absellipse(0, 0, .0062, .0074, 0, 2 * PI); h.add(slab(s, .0026, .0008, 26), GOLD, METAL, at(0, 0, R + .0020)); h.add(lathe([[R * .55, -.0010], [.0056, .0030]], 20), DEEP, METAL, at(0, 0, R - .0022, PI / 2, 0, 0, [1, 1, 1.1])); const m = at(-.0004, .0002, R + .0035), w = (l, r = .00055) => h.add(wire(l.map(([x, y]) => [x * .0062, y * .0062, 0]), r, { seg: 16, sides: 5 }), INK, GLOSS, m); w([[-.42, -.72], [-.42, 0], [-.42, .72]]); w([[-.42, .72], [.08, .74], [.34, .44], [.06, .10], [-.42, .08]]); w([[-.06, .08], [.24, -.32], [.58, -.78]]); w([[.58, -.22], [.34, -.48], [.10, -.78]]); },
  D453(h, R) { hoop(h, R, .0013, GOLD); const a = .0066, b = .0080, cutBox = (x, y, c) => outline([[-x + c, -y], [x - c, -y], [x, -y + c], [x, y - c], [x - c, y], [-x + c, y], [-x, y - c], [-x, -y + c]]), g = new T.ExtrudeGeometry(cutBox(a * .62, b * .66, .0016), { depth: .0003, bevelThickness: .0026, bevelSize: .0025, bevelSegments: 2, curveSegments: 1 }); h.add(facets(g), '#8A3FB4', GEM, at(0, 0, R + .0046)); for (const x of [1, -1]) for (const y of [1, -1]) claw(h, [[.0028, .0036, .0010], [.0050, .0062, .0034], [.0056, .0068, .0049], [.0050, .0062, .0066], [.0043, .0054, .0073]].map(([u, v, z]) => [x * u, y * v, R + z]), GOLD, .0007); h.add(new T.TorusGeometry(.0062, .0008, 6, 20), GOLD, METAL, at(0, 0, R + .0030, 0, 0, 0, [1, 1.2, 1])); },
  D455(h, R) {      // an oval sapphire held by four claws, a small diamond on either side
    hoop(h, R, .0013, GOLD); const g = new T.CylinderGeometry(.0040, .0068, .0024, 14), u = new T.CylinderGeometry(.0068, .0030, .0036, 14), m = at(0, 0, R + .0062, PI / 2, 0, 0, [.92, 1, 1.16]);
    h.add(facets(g), '#1E4FD0', GEM, m.clone().multiply(at(0, .0012, 0))); h.add(facets(u), '#1E4FD0', GEM, m.clone().multiply(at(0, -.0018, 0))); h.add(new T.TorusGeometry(.0056, .0007, 6, 22), GOLD, METAL, at(0, 0, R + .0036, 0, 0, 0, [.92, 1.16, 1]));
    for (const x of [1, -1]) { for (const y of [1, -1]) claw(h, [[.0026, .0034, .0012], [.0044, .0056, .0036], [.0049, .0062, .0056], [.0044, .0055, .0073], [.0035, .0044, .0084]].map(([p, q, z]) => [x * p, y * q, R + z]), GOLD, .0006); h.add(facets(new T.OctahedronGeometry(.0026)), '#EAF2FF', GEM, at(x * .0088, 0, R + .0016, 0, x * .55, 0, [1, 1.1, .8])); h.add(new T.TorusGeometry(.0023, .0005, 5, 14), GOLD, METAL, at(x * .0086, 0, R + .0010, 0, x * .55)); } },
  D454(h, R) { hoop(h, R, .0010, GOLD, METAL, .0013); hoop(h, R, .0010, SILVER, METAL, -.0011); },
};

export const SLOTS = ['eyes', 'ears', 'neck', 'wrist', 'finger'];
export const slotOf = id => { const n = +id.slice(1); return n < 200 ? 'ears' : n < 300 ? 'eyes' : n < 400 ? 'neck' : n < 450 ? 'wrist' : 'finger'; };
export const has = id => !!(EYEWEAR[id] || EARRINGS[id] || NECKLACES[id] || BRACELETS[id] || RINGS[id]);
/* Where a pair sits. It was drawn at the height of her pupils; worn there, it hides her brows. SEAT, in metres below that: where it rests (its upper edge just under her brows), how low
   it can go (she looks over it), and how far ahead, in millimetres at every 5 mm down, it has to come to lie on her nose and not in it, with her widest smile too (tools/jewels/seat.cjs). */
const SEAT = {
  D201: [.026, .052, [0, 0, 0, 0, 0, 2.5, 5.2, 7.9, 11.1, 14.3, 18.7, 25.8, 29]],
  D202: [.031, .058, [1.5, 0, 0, 1.6, 4, 7.4, 12.3, 17.5, 21.6, 24.5, 26.4, 27.2, 27.4]],
  D203: [.028, .055, [1.1, 0, 0, 0, 0.4, 3.9, 6.7, 11.6, 16.6, 20.2, 22.9, 24.6, 25.1]],
  D204: [.018, .046, [0, 0, 0, 1.4, 4.2, 7.6, 12.2, 18.1, 22.5, 25.1, 27, 27.9, 28.4]],
};
// a pair so far below the height it was drawn at, and so far ahead; its top leans forward as it goes down, the arms still lie on her ears. The front is drawn once, for she may be sliding it
const fronts = {};
export function seated(id, down, ahead) {
  const f = fronts[id] ||= (() => { const h = new Heap(), g = new Heap(); return { a: EYEWEAR[id](h, g), h, g }; })(), h = f.h.copy(), g = f.g.copy(), F = M().makeTranslation(0, EYE[1] - down, .186 + ahead).multiply(M().makeRotationX(down * 1.6)).multiply(M().makeTranslation(0, -EYE[1], -.186));
  h.move(F); g.move(F); arms(h, F, ...f.a); return { frame: h, glass: g };
}
// perch: where she has put them. 0 where they rest, down to 1 low on her nose (she looks over them), up to -1 over her brows
export function eyewear(id, perch = 0) {
  const [rest, low, ahead] = SEAT[id], p = Math.max(-1, Math.min(1, +perch || 0)), down = rest + p * (p > 0 ? low - rest : rest), k = Math.min(down / .005, ahead.length - 1.001), i = Math.floor(k); return seated(id, down, (ahead[i] + (ahead[i + 1] - ahead[i]) * (k - i)) / 1000);
}
export function earring(id) { const stud = new Heap(), drop = new Heap(); EARRINGS[id](stud, drop); return { stud, drop }; }
export const necklace = id => NECKLACES[id];
export function bracelet(id, round, size) { const h = new Heap(), hands = { hour: new Heap(), minute: new Heap(), second: new Heap(), frame: null }; BRACELETS[id](h, round, { size, hands }); return { body: h, hands: hands.frame ? hands : null }; }
// (her fingers are as thick for a hand as her head is large for a body: a ring is made for a slender finger and grows with hers)
export function ring(id, R) { const h = new Heap(), k = Math.max(1, R / .0078); RINGS[id](h, R / k); h.P = h.P.map(x => x * k); return h; }
