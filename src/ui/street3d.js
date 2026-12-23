// Oxford Street at Christmas, in three dimensions and drawn in code (screens/shops.js). Ocha stands on the crossing in the middle of it.
// Everything is in metres. She is at the origin; the street runs away from us along -z, stone fronts at x = -HALF and x = HALF.
//   The fronts: Portland stone on a grand scale, as the listed blocks here have it: shop windows between piers, a giant order of columns
//   through the floors above, a heavy cornice, a balustrade, a slate mansard with dormers.
//   Light: violet sky from above, warm shops from below, floodlights on the ledge over the shops. The shader also adds the stone joints,
//   a furnished room behind every window, and haze. The road mirrors the street in a second, small picture.
// Four shops can be tapped (SHOPS in ui/shop-art.js, in the order of UNITS below); setLit(i) brings one up.
import * as T from '../../vendor/three/three.module.min.js';
import { LETTERS } from './street-letters.js';

export const HALF = 8.4;                                   // from the middle of the road to the fronts
const KERB = 5.1, EYE = 1.6, DIST = 2.65, HORIZON = 462 / 860, LENS = 520 / 860;   // the camera: her eye height, so every head meets the horizon
const col = h => new T.Color(h), V = (x, y, z) => new T.Vector3(x, y, z);
const mixc = (a, b, t) => col(a).lerp(col(b), t);
const dice = seed => { let a = seed * 7919 + 13; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; };

/* ---------- one big mesh, built corner by corner ---------- */
// kind: 0 painted or stone (stone > 0 draws joints), 1 a room behind glass, 2 gives its own light. shop: 0 none, 1..4 whose lights it belongs to.
class Build {
  constructor() { this.p = []; this.c = []; this.nn = []; this.k = []; this.u = []; this.i = []; this.n = 0; this.s = 1; this.z = 0; this.shop = 0; }
  // a corner's own colour. What gives its own light, or is lit by hand, has no normal; the shader lights the rest.
  bake(p, n, c, own) { if (own) { this.nn.push(0, 0, 0); return [c.r * own, c.g * own, c.b * own]; } this.nn.push(n.x, n.y, n.z); return [c.r, c.g, c.b]; }
  // a flat piece: four corners in turn, in world metres
  quad(a, b, c, d, color, { kind = 0, stone = 0, own = 0, n = null, uv = null, color2 = null } = {}) {
    n = n || V(0, 0, 0).crossVectors(V().subVectors(b, a), V().subVectors(d, a)).normalize();
    const C = col(color), C2 = color2 ? col(color2) : C, at = this.n;
    [a, b, c, d].forEach((p, j) => { this.p.push(p.x, p.y, p.z); this.c.push(...this.bake(p, n, j > 1 ? C2 : C, own)); this.k.push(kind + (kind === 0 ? stone * .5 : 0), this.shop); const q = uv ? uv[j] : [0, 0]; this.u.push(q[0], q[1]); });
    this.i.push(at, at + 1, at + 2, at, at + 2, at + 3); this.n += 4;
  }
  tri(pts, tris, color, n, { own = 0, kind = 0 } = {}) { const C = col(color), at = this.n; for (const p of pts) { this.p.push(p.x, p.y, p.z); this.c.push(...this.bake(p, n, C, own)); this.k.push(kind, this.shop); this.u.push(0, 0); } for (const t of tris) this.i.push(at + t[0], at + t[1], at + t[2]); this.n += pts.length; }
  // a front's own directions: u along the street from its near end, v up, w out toward the road
  at(u, v, w) { return V(this.s * (HALF - w), v, -(this.z + u)); }
  nrm(u, v, w) { return V(-this.s * w, v, -u); }
  face(u0, v0, u1, v1, w, color, o = {}) { this.quad(this.at(u0, v0, w), this.at(u1, v0, w), this.at(u1, v1, w), this.at(u0, v1, w), color, { n: this.nrm(0, 0, 1), ...o }); }
  box(u0, u1, v0, v1, w0, w1, color, o = {}) {
    this.face(u0, v0, u1, v1, w1, color, o);
    for (const [u, q] of [[u0, -1], [u1, 1]]) this.quad(this.at(u, v0, w0), this.at(u, v0, w1), this.at(u, v1, w1), this.at(u, v1, w0), color, { ...o, n: this.nrm(q, 0, 0) });
    this.quad(this.at(u0, v1, w0), this.at(u1, v1, w0), this.at(u1, v1, w1), this.at(u0, v1, w1), color, { ...o, n: this.nrm(0, 1, 0) });
    if (v0 > 1.7) this.quad(this.at(u0, v0, w0), this.at(u1, v0, w0), this.at(u1, v0, w1), this.at(u0, v0, w1), color, { ...o, n: this.nrm(0, -1, 0) });
  }
  // a round thing standing on (u, w): rings of [radius, height]; half = only the side that shows
  turn(u, w, rings, color, { seg = 12, half = true, own = 0 } = {}) {
    const a0 = half ? 0 : -Math.PI / 2, a1 = half ? Math.PI : Math.PI * 1.5;
    for (let j = 0; j + 1 < rings.length; j++) for (let i = 0; i < seg; i++) {
      const q = [i / seg, (i + 1) / seg].map(t => a0 + (a1 - a0) * t), P = (a, [r, v]) => this.at(u - Math.cos(a) * r, v, w + Math.sin(a) * r), sl = (rings[j][0] - rings[j + 1][0]) / Math.max(.001, Math.hypot(rings[j + 1][1] - rings[j][1], rings[j][0] - rings[j + 1][0]));
      const N = a => this.nrm(-Math.cos(a), sl, Math.sin(a)).normalize(), C = col(color), at = this.n;
      [[q[0], rings[j]], [q[1], rings[j]], [q[1], rings[j + 1]], [q[0], rings[j + 1]]].forEach(([a, r]) => { const p = P(a, r); this.p.push(p.x, p.y, p.z); this.c.push(...this.bake(p, N(a), C, own)); this.k.push(own ? 2 : 0, this.shop); this.u.push(0, 0); });
      this.i.push(at, at + 1, at + 2, at, at + 2, at + 3); this.n += 4;
    }
  }
  mesh(mat) {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.nn, 3)); g.setAttribute('kind', new T.Float32BufferAttribute(this.k, 2)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); g.setIndex(this.i);
    const m = new T.Mesh(g, mat); m.frustumCulled = false; return m;
  }
}

/* ---------- materials ---------- */
const HAZE = 'vec3 haze(vec3 c, float d, float y){ float f = 1. - exp(-pow(d / 135., 1.6)); vec3 h = mix(vec3(.92,.44,.27), vec3(.20,.085,.27), clamp((y - 1.) / 26., 0., 1.)); return mix(c, h, f); }';
const OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
function cityMat(U) {
  return new T.ShaderMaterial({ side: T.DoubleSide, uniforms: U, vertexColors: true,
    vertexShader: 'attribute vec2 kind; varying vec3 vC, vW, vN; varying vec2 vK, vU; void main(){ vC = color; vN = normal; vK = kind; vU = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `precision highp float; uniform vec4 lit; uniform float time; uniform vec3 eye; varying vec3 vC, vW, vN; varying vec2 vK, vU; ${HAZE}
    vec3 light(vec3 n, vec3 p){ float side = sign(p.x), to = max(0., -n.x * side), up = .5 + .5 * n.y, down = max(0., -n.y), y = p.y; vec3 L = vec3(.105, .085, .30) * (.35 + .8 * up);
      L += vec3(1.5, .86, .38) * exp(-max(0., y - 1.2) / 3.) * (.16 + .8 * to + .5 * down); float f = max(0., y - 5.6), bay = .62 + .38 * cos(p.z * 2.02);
      L += step(5.6, y) * vec3(1.42, .84, .38) * (.70 * exp(-f / 3.6) * bay + .17 * exp(-f / 12.)) * (.95 * to + .10 + 1.1 * down + .12 * max(0., n.z)); L += vec3(.16, .08, .15) * max(0., n.z) + vec3(.07, .035, .09) * to; return L; }
    float h1(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
    float line(float x, float w){ float f = fwidth(x); float d = abs(fract(x - .5) - .5); return (1. - smoothstep(w, w + f * 1.2, d)) * (1. - smoothstep(.25, .6, f)); }
    void main(){
      vec3 c = vC; if (dot(vN, vN) > .01) c *= light(normalize(vN), vW); float d = distance(vW, eye); int s = int(vK.y + .5);
      float on = s == 0 ? .0 : s == 1 ? lit.x : s == 2 ? lit.y : s == 3 ? lit.z : lit.w;
      if (vK.x > .1 && vK.x < .8) {              // stone: courses and joints, each block a little lighter or darker, soot under the ledges
        float y = vW.y / .52, row = floor(y), z = vW.z / 1.25 + mod(row, 2.) * .5; float b = h1(vec2(floor(z), row));
        c *= .93 + .13 * b; c *= 1. - .24 * max(line(y, .02), line(z, .008)) ;
      }
      if (vK.x > .9 && vK.x < 1.5) {             // a room behind the glass: follow the look through the pane to its walls, floor and ceiling
        vec2 id = floor(vU), q = fract(vU); vec3 v = normalize(vW - eye); vec3 r = vec3(-v.z, v.y, abs(v.x)); r.z = max(r.z, .06);
        vec3 p = vec3(q, 0.), rd = vec3(r.x * .45, r.y * .42, r.z * .8); vec3 t3 = vec3((step(0., rd.x) - p.x) / rd.x, (step(0., rd.y) - p.y) / rd.y, 1. / rd.z);
        float t = min(min(t3.x, t3.y), t3.z); vec3 hit = p + rd * t; float k = h1(id + .7), lamp = step(.36, k);
        vec3 wall = mix(vec3(.95,.58,.30), vec3(1.,.74,.46), h1(id + 3.1)); wall = mix(wall, vec3(.86,.44,.40), step(.86, h1(id + 9.)));
        float shade = t3.z <= min(t3.x, t3.y) ? 1. : t3.y < t3.x ? (rd.y > 0. ? 1.15 : .42) : .72;
        float glow = .5 + .8 * exp(-3.2 * distance(hit.xy, vec2(.5, .9))); vec3 room = wall * shade * glow;
        room *= 1. - .55 * smoothstep(.06, .0, abs(hit.x - .5) - .1 - .1 * h1(id + 5.)) * step(hit.y, .5) * step(t3.z, min(t3.x, t3.y));   // something stands at the back
        float cur = smoothstep(.17, .12, min(q.x, 1. - q.x)); vec3 cloth = mix(vec3(.93,.70,.52), vec3(.70,.36,.42), step(.5, h1(id + 2.))); room = mix(room, cloth * (.55 + .2 * sin(q.x * 90.)), cur * .85);
        vec3 dark = mix(vec3(.10,.075,.20), vec3(.42,.27,.47), pow(clamp(q.y * .7 + r.x * .3, 0., 1.), 1.6)); c = mix(dark, room * 1.02, lamp);
        c += vec3(.34,.22,.40) * pow(1. - r.z, 4.) * .35;
      }
      if (vK.x > 1.5) c *= s == 0 ? 1. : mix(.56, 1.42, on); else if (s > 0) c *= mix(.84, 1.28, on);
      gl_FragColor = vec4(haze(c, d, vW.y), 1.); ${OUT} }` });
}
// little lights: soft round ones, stars, and snow
function lightMat(U) {
  return new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `attribute vec4 a; attribute vec3 color; uniform float time, px; uniform vec4 lit; varying vec3 vC; varying float vS; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * m;
      float tw = .74 + .26 * sin(time * (1.1 + a.y * 2.2) + a.y * 40.); int s = int(a.w + .5); float on = s == 1 ? lit.x : s == 2 ? lit.y : s == 3 ? lit.z : lit.w; if (s > 0) tw = mix(.34, .8 + .55 * step(.5, fract(a.y * 7. - time * 1.6)), on);
      float d = -m.z; vC = color * tw * (1. - .55 * smoothstep(30., 130., d)); vS = a.z; gl_PointSize = clamp(a.x * px / max(d, .2), a.z > .5 ? 3. : 1.6, 90.); }`,
    fragmentShader: `varying vec3 vC; varying float vS; void main(){ vec2 p = gl_PointCoord * 2. - 1.; float r = length(p), g;
      if (vS > .5) { vec2 q = abs(p); float ray = max(0., 1. - q.x * 9. - q.y * 1.05) + max(0., 1. - q.y * 9. - q.x * 1.05); vec2 o = abs(vec2(p.x + p.y, p.x - p.y)) * .7071; ray += .6 * (max(0., 1. - o.x * 12. - o.y * 1.7) + max(0., 1. - o.y * 12. - o.x * 1.7)); g = ray + .5 * exp(-r * r * 9.) * (1. - r); }
      else g = smoothstep(.34, .16, r) + .42 * exp(-r * r * 5.) * (1. - smoothstep(.7, 1., r));
      if (g < .01) discard; gl_FragColor = vec4(vC * g, 1.); ${OUT} }` });
}
class Lights {
  constructor() { this.p = []; this.c = []; this.a = []; this.r = dice(5); }
  add(x, y, z, size, color, star = 0, shop = 0) { const c = col(color); this.p.push(x, y, z); this.c.push(c.r, c.g, c.b); this.a.push(size, this.r(), star, shop); }
  // a string between two points, hanging sag metres
  string(a, b, n, sag, size, colors, shop = 0) { for (let i = 0; i <= n; i++) { const t = i / n, p = a.clone().lerp(b, t); this.add(p.x, p.y - sag * 4 * t * (1 - t), p.z, size, colors[i % colors.length], 0, shop); } }
  points(mat) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('a', new T.Float32BufferAttribute(this.a, 4)); const m = new T.Points(g, mat); m.frustumCulled = false; return m; }
}

/* ---------- the fronts ---------- */
const STONE = '#E9DCCB', STONE_D = '#C9B7AB', SLATE = '#4C4668', BRONZE = '#6E5134', GOLD = '#E3B65C', FIR = '#24543F';
const WARM = ['#FFD58A', '#FFE3AE', '#FFC36B'];
// a window in stone: architrave, sill, glazing bars, a room behind. head: 'flat', 'arch', 'pediment'
function windowIn(B, u0, u1, v0, v1, w, id, stone, head = 'flat', bars = 1) {
  const m = (u0 + u1) / 2, r = (u1 - u0) / 2, f = .16;
  if (head === 'arch') {
    const n = 10, top = v1 - r, pts = [], P = (a, k) => B.at(m - Math.cos(a) * k, top + Math.sin(a) * k, w - .03);
    B.face(u0, v0, u1, top, w - .03, '#fff', { kind: 1, uv: [[id[0], id[1]], [id[0] + .999, id[1]], [id[0] + .999, id[1] + .7], [id[0], id[1] + .7]] });
    for (let i = 0; i < n; i++) { const a = Math.PI * i / n, b = Math.PI * (i + 1) / n, uv = q => [id[0] + .5 - Math.cos(q) * .499, id[1] + .7 + Math.sin(q) * .299]; B.quad(B.at(m, top, w - .03), P(a, r), P(b, r), P(b, r), '#fff', { kind: 1, n: B.nrm(0, 0, 1), uv: [[id[0] + .5, id[1] + .7], uv(a), uv(b), uv(b)] });
      const O = (q, k, ww) => B.at(m - Math.cos(q) * k, top + Math.sin(q) * k, ww); B.quad(O(a, r, w + .1), O(b, r, w + .1), O(b, r + f * 1.7, w + .1), O(a, r + f * 1.7, w + .1), stone, { n: B.nrm(0, .2, 1) }); B.quad(O(a, r, w + .1), O(b, r, w + .1), O(b, r, w - .03), O(a, r, w - .03), stone, { n: B.nrm(Math.cos((a + b) / 2), -Math.sin((a + b) / 2), .2).normalize() }); }
    B.box(m - .16, m + .16, v1 - .1, v1 + .42, w, w + .2, stone); v1 = top;
  } else {
    B.face(u0, v0, u1, v1, w - .03, '#fff', { kind: 1, uv: [[id[0], id[1]], [id[0] + .999, id[1]], [id[0] + .999, id[1] + .999], [id[0], id[1] + .999]] });
    B.box(u0 - f, u1 + f, v1, v1 + f, w - .03, w + .1, stone); B.box(u0 - f * 1.4, u1 + f * 1.4, v1 + f, v1 + f * 1.9, w - .1, w + .26, stone);
    if (head === 'pediment') { const y = v1 + f * 1.9, h = r * .55; B.tri([B.at(u0 - f * 1.6, y, w + .22), B.at(u1 + f * 1.6, y, w + .22), B.at(m, y + h, w + .22)], [[0, 1, 2]], stone, B.nrm(0, 0, 1)); for (const q of [-1, 1]) B.quad(B.at(m + q * (r + f * 1.8), y, w), B.at(m + q * (r + f * 1.8), y, w + .34), B.at(m, y + h + .1, w + .34), B.at(m, y + h + .1, w), stone, { n: B.nrm(q * .5, .85, .1) }); }
  }
  for (const [a, b] of [[u0 - f, u0], [u1, u1 + f]]) B.box(a, b, v0, v1, w - .03, w + .1, stone);
  B.box(u0 - f * 1.5, u1 + f * 1.5, v0 - .16, v0, w - .04, w + .26, stone);
  for (let i = 1; i <= bars; i++) { const u = u0 + (u1 - u0) * i / (bars + 1); B.box(u - .035, u + .035, v0, v1, w - .03, w + .03, BRONZE); }
  B.box(u0, u1, v0 + (v1 - v0) * .62, v0 + (v1 - v0) * .62 + .07, w - .03, w + .03, BRONZE);
}
// an Ionic column: base, swelling shaft with its flutes, scrolls
function column(B, u, v0, v1, w, r, stone, seg) {
  B.box(u - r * 1.45, u + r * 1.45, v0, v0 + .3, w - .1, w + r * 1.35, stone); B.turn(u, w, [[r * 1.35, v0 + .3], [r * 1.3, v0 + .48], [r * 1.08, v0 + .6]], stone, { seg });
  const n = seg > 9 ? 16 : seg, h = v1 - v0, P = (a, v, k) => { const t = (v - v0) / h, q = r * (1 - .15 * t * t) * k; return B.at(u - Math.cos(a) * q, v, w + Math.sin(a) * q); };
  for (let i = 0; i < n; i++) { const a = Math.PI * i / n, b = Math.PI * (i + 1) / n, dk = i % 2 && n > 9 ? '#B9A69F' : stone; B.quad(P(a, v0 + .6, 1), P(b, v0 + .6, 1), P(b, v1 - .55, 1), P(a, v1 - .55, 1), dk, { n: B.nrm(-Math.cos((a + b) / 2), 0, Math.sin((a + b) / 2)) }); }
  B.box(u - r * 1.1, u + r * 1.1, v1 - .55, v1 - .3, w, w + r * 1.02, stone); B.box(u - r * 1.5, u + r * 1.5, v1 - .16, v1, w - .1, w + r * 1.35, stone);
  if (seg > 6) for (const q of [-1, 1]) { const cu = u + q * r * 1.12, cv = v1 - .4, R = r * .42; for (let i = 0; i < 10; i++) { const a = TAU * i / 10, b = TAU * (i + 1) / 10, C = (t, k, ww) => B.at(cu + Math.cos(t) * k, cv + Math.sin(t) * k, ww); B.quad(B.at(cu, cv, w + r * 1.24), C(a, R, w + r * 1.18), C(b, R, w + r * 1.18), C(b, R, w + r * 1.18), i % 3 ? stone : '#C9B7A8', { n: B.nrm(0, 0, 1) }); B.quad(C(a, R, w), C(b, R, w), C(b, R, w + r * 1.18), C(a, R, w + r * 1.18), stone, { n: B.nrm(Math.cos(a), Math.sin(a), 0) }); } }
}
const TAU = Math.PI * 2;
function cornice(B, L, v, out, stone, fine) {
  B.box(0, L, v, v + .5, 0, out * .3, stone); B.box(-.05, L + .05, v + .5, v + .78, 0, out * .8, stone); B.box(-.1, L + .1, v + .78, v + 1.02, 0, out, stone);
  if (fine) for (let u = .15; u < L; u += .42) B.box(u, u + .2, v + .3, v + .5, out * .3, out * .62, stone);   // the row of little blocks under it
}
function garland(B, G, u0, u1, v, w, sag, n, shop = 0) {   // fir and lights, looped along a ledge
  for (let i = 0; i < n; i++) { const a = u0 + (u1 - u0) * i / n, b = u0 + (u1 - u0) * (i + 1) / n, S = 7; for (let j = 0; j < S; j++) { const y = t => v - sag * 4 * t * (1 - t), t0 = j / S, t1 = (j + 1) / S, ua = a + (b - a) * t0, ub = a + (b - a) * t1, r = .1 + .08 * Math.sin(Math.PI * (t0 + t1) / 2); B.quad(B.at(ua, y(t0) - r, w + .12), B.at(ub, y(t1) - r, w + .12), B.at(ub, y(t1) + r, w + .16), B.at(ua, y(t0) + r, w + .16), j % 2 ? FIR : '#2F6B4C', { n: B.nrm(0, .3, .9) }); }
    G.string(B.at(a, v, w + .26), B.at(b, v, w + .26), 9, sag, .13, WARM, shop); const p = B.at(a, v + .02, w + .3); G.add(p.x, p.y, p.z, .3, '#FF7A5E', 0, shop); }
}
function wreath(B, G, u, v, w, r, shop = 0) { const n = 12; for (let i = 0; i < n; i++) { const a = TAU * i / n, b = TAU * (i + 1) / n, P = (t, k) => B.at(u + Math.cos(t) * k, v + Math.sin(t) * k, w); B.quad(P(a, r * .62), P(b, r * .62), P(b, r), P(a, r), i % 2 ? FIR : '#357553', { n: B.nrm(0, 0, 1) }); const p = B.at(u + Math.cos(a) * r * .82, v + Math.sin(a) * r * .82, w + .06); G.add(p.x, p.y, p.z, .12, WARM[i % 3], 0, shop); }
  B.box(u - r * .3, u + r * .3, v - r * 1.02, v - r * .72, w, w + .08, '#C8324A'); for (const q of [-1, 1]) B.quad(B.at(u, v - r * .9, w + .09), B.at(u + q * r * .55, v - r * .62, w + .09), B.at(u + q * r * .55, v - r * 1.12, w + .09), B.at(u, v - r * .9, w + .09), '#D8425A', { n: B.nrm(0, 0, 1) }); }
function roof(B, L, v, lod, stone, r) {
  const H = 3.4, back = 1.5, S = (u, t, o = 0) => B.at(u, v + H * t, -.35 - back * t + o);
  B.quad(S(0, 0), S(L, 0), S(L, 1), S(0, 1), SLATE, { color2: '#6B5E88', n: B.nrm(0, .4, .9) }); B.box(0, L, v + H, v + H + .22, -2.4, -1.75, BRONZE);
  const n = Math.max(2, Math.round(L / 3)), w = L / n;
  for (let i = 0; i < n; i++) { const m = w * (i + .5), a = m - .58, b = m + .58; B.box(a - .22, b + .22, v + .5, v + 2.25, -1.6, -.18, stone); B.face(a, v + .72, b, v + 2.05, -.17, '#fff', { kind: 1, uv: [[i + 40, 9], [i + 40.999, 9], [i + 40.999, 9.999], [i + 40, 9.999]] }); B.tri([B.at(a - .36, v + 2.25, -.1), B.at(b + .36, v + 2.25, -.1), B.at(m, v + 2.85, -.1)], [[0, 1, 2]], stone, B.nrm(0, 0, 1)); for (const q of [-1, 1]) B.quad(B.at(m + q * .94, v + 2.25, -.05), B.at(m, v + 2.9, -.05), B.at(m, v + 2.9, -1.7), B.at(m + q * .94, v + 2.25, -1.7), SLATE, { n: B.nrm(q * .5, .8, 0) }); if (lod) B.box(m - .04, m + .04, v + .72, v + 2.05, -.17, -.12, BRONZE); }
  for (const u of [.7, L - .7]) { B.box(u - .6, u + .6, v + H - 1, v + H + 2, -2.6, -1.4, '#B48A7E'); for (const q of [-.3, .1, .4]) B.box(u + q - .1, u + q + .1, v + H + 2, v + H + 2.5, -2.1, -1.9, '#8E5B50'); }
}
function balustrade(B, L, v, lod, stone) { const bay = 3; B.box(0, L, v, v + .2, -.3, .02, stone); B.box(0, L, v + .95, v + 1.12, -.32, .06, stone); for (let u = 0; u <= L + .01; u += L / Math.max(1, Math.round(L / bay))) B.box(Math.max(0, u - .22), Math.min(L, u + .22), v, v + 1.12, -.34, .08, stone); if (lod) for (let u = .4; u < L - .2; u += .36) B.turn(u, -.14, [[.05, v + .2], [.1, v + .42], [.045, v + .75], [.08, v + .95]], stone, { seg: 4 }); else B.face(0, v + .2, L, v + .95, -.2, STONE_D); }
function urn(B, u, v, w, stone) { B.turn(u, w, [[.22, v], [.12, v + .2], [.32, v + .62], [.36, v + .9], [.2, v + 1.05], [.06, v + 1.35]], stone, { seg: 8 }); }

// ---- the ground floor: windows between piers
// front: { col, accent, name? } for one of the four, or none. hoarding: whitewashed windows of a shop still to come
function ground(B, G, L, stone, lod, r, shop, cols, soon) {
  const H = 5.4, n = Math.max(2, Math.round(L / 4.1)), w = L / n, face = shop ? shop.wall : stone, seg = lod ? 5 : 3;
  B.face(0, 0, L, H, -2.9, shop ? shop.back : '#C98A5E', { own: shop ? .8 : .62, kind: 2, color2: '#FFE2B4' });      // the lit back wall of the shop
  B.quad(B.at(0, .02, 0), B.at(L, .02, 0), B.at(L, .02, -2.9), B.at(0, .02, -2.9), '#B98A66', { own: .55, kind: 2 }); B.quad(B.at(0, H - .9, 0), B.at(L, H - .9, 0), B.at(L, H - .9, -2.9), B.at(0, H - .9, -2.9), '#FFE9C4', { own: .85, kind: 2 });
  for (let i = 0; i <= n; i++) { const u = w * i, a = Math.max(0, u - .34), b = Math.min(L, u + .34); B.box(a, b, 0, H - .7, -.6, .14, face, { stone: shop ? 0 : 1 }); B.box(Math.max(0, a - .06), Math.min(L, b + .06), 0, .62, -.1, .22, shop ? shop.dark : STONE_D); B.box(Math.max(0, a - .06), Math.min(L, b + .06), H - 1.05, H - .7, -.1, .24, shop ? GOLD : stone); if (shop && lod) { B.box(a + .14, b - .14, 1, H - 1.4, .14, .17, shop.dark); } }
  const door = Math.floor(n / 2);
  for (let i = 0; i < n; i++) {
    const a = w * i + .34, b = w * (i + 1) - .34, m = (a + b) / 2, isDoor = i === door && !soon;
    if (soon) { B.box(a, b, 0, .7, -.3, .06, '#4A3A60'); B.face(a, .7, b, H - 1.2, -.02, '#D9C8CF', { color2: '#B9A3B8', own: .52, kind: 2 }); }
    else if (isDoor) { B.box(a, b, H - 1.9, H - 1.75, -.5, .02, GOLD); for (const [p, q] of [[a, m - .04], [m + .04, b]]) { B.box(p, p + .12, 0, H - 1.9, -.5, -.4, BRONZE); B.box(q - .12, q, 0, H - 1.9, -.5, -.4, BRONZE); B.box(p, q, 0, .5, -.5, -.4, BRONZE); } B.box(m - .3, m - .22, 1, 2.1, -.4, -.3, GOLD); B.box(m + .22, m + .3, 1, 2.1, -.4, -.3, GOLD); }
    else {
      B.box(a, b, 0, .62, -.35, .08, shop ? shop.dark : STONE_D); B.box(a, b, .62, .72, -.35, .14, shop ? GOLD : BRONZE);
      const d = cols[(i + (shop ? 0 : 2)) % cols.length], e = cols[(i + 1) % cols.length];
      if (shop && shop.hair) { for (const [q, cc] of [[-.75, '#5B3426'], [.1, '#C98A5A'], [.9, '#2C2130']]) { B.turn(m + q, -1.1, [[.16, .72], [.07, 1.1], [.07, 1.75], [.13, 1.95], [.2, 2.25], [.18, 2.45], [.04, 2.6]], '#F3D9C4', { seg: 8, own: .7 }); B.turn(m + q, -1.18, [[.36, 1.7], [.34, 2.2], [.29, 2.52], [.1, 2.72]], cc, { seg: 8, own: .8 }); } }
      else { for (const [q, cc, k] of [[-.72, d, 1], [.62, e, .94]]) { B.turn(m + q, -1.05, [[.28, .72], [.03, .76], [.03, 1.15]], GOLD, { seg: 6, own: .8 }); B.turn(m + q, -1.05, [[.46 * k, 1.05], [.4 * k, 1.35], [.17, 2.02], [.24, 2.32], [.2, 2.52], [.07, 2.62], [.06, 2.72]], cc, { seg: 8, own: .82 }); B.turn(m + q, -1.05, [[.1, 2.7], [.12, 2.85], [.04, 2.98]], '#EBD0B4', { seg: 6, own: .8 }); } }
      if (lod) { const p = B.at(m + (i % 2 ? .05 : -.05), 0, -1.7); B.turn(m, -1.8, [[.75, .7], [.42, 1.65], [.5, 1.65], [.24, 2.5], [.3, 2.5], [.02, 3.4]], '#2B6A4A', { seg: 7, own: .75 }); for (let q = 0; q < 14; q++) { const t = q / 14, an = q * 2.4, rr = .7 * (1 - t); G.add(p.x + (B.s < 0 ? 1 : -1) * Math.abs(Math.sin(an)) * rr, .8 + t * 2.5, p.z + Math.cos(an) * rr, .13, ['#FFD58A', '#FF9E80', '#FFF2CC'][q % 3], 0, B.shop); } G.add(p.x, 3.55, p.z, .6, '#FFE3A0', 1, B.shop); }
      B.box(m - .03, m + .03, .72, H - 1.75, -.06, .02, shop ? GOLD : BRONZE); B.box(a, b, H - 1.95, H - 1.87, -.06, .02, shop ? GOLD : BRONZE);
      B.box(a, b, H - 1.2, H - 1.08, -.3, .1, shop ? GOLD : BRONZE); const top = B.at(a + .1, H - 1.25, -.1), end = B.at(b - .1, H - 1.25, -.1); G.string(top, end, 8, .16, .12, WARM, B.shop);
    }
  }
  B.box(0, L, H - 1.2, H - .7, -.4, .1, face); B.box(0, L, H - .7, H, -.4, .2, shop ? shop.dark : stone); B.box(-.03, L + .03, H, H + .28, -.3, .62, shop ? GOLD : stone); if (lod && !shop) for (let u = .1; u < L; u += .5) B.box(u, u + .22, H - .16, H, .2, .46, stone);
  garland(B, G, .3, L - .3, H + .05, .58, .34, n, B.shop);
  return H + .28;
}

// style 0: giant order. 1: arched and rusticated. 2: warm brick with stone bands
function front(B, G, s, z, L, style, seed, { shop = null, cols = ['#C8324A', '#E9A98C', '#5B7FB8', '#F0D08A'], soon = false, lod = 1, index = 0 } = {}) {
  B.s = s; B.z = z; B.shop = index; const r = dice(seed), stone = mixc(STONE, ['#F1DCC4', '#D8C8C6', '#EBCDB8'][seed % 3], .6), brick = style === 2 ? mixc('#A85A48', '#C77C5E', r()) : stone;
  let v = ground(B, G, L, stone, lod, r, shop, cols, soon); B.shop = 0;
  const n = Math.max(2, Math.round(L / (style === 1 ? 3.4 : 3.1))), w = L / n, fl = [3.5, 3.3, 3], base = v, id = seed * 13;
  B.face(0, v, L, v + fl[0] + fl[1] + fl[2] + .8, 0, brick, { stone: 1 }); B.box(0, L, v, v + .55, 0, .18, stone);
  if (style === 0) {
    const top = v + .55 + fl[0] + fl[1] + fl[2] - .3; for (let i = 0; i <= n; i++) if (lod || i % 2 === 0) column(B, Math.min(L - .5, Math.max(.5, w * i)), v + .55, top, .22, .43, stone, lod ? 12 : 6);
    let y = v + .55; fl.forEach((h, k) => { for (let i = 0; i < n; i++) { const m = w * (i + .5); windowIn(B, m - .72, m + .72, y + .5, y + h - .5, .06, [id + i, k + seed], stone, k === 0 ? 'pediment' : 'flat', 1); if (k < 2 && lod) B.box(m - .9, m + .9, y + h - .24, y + h + .06, 0, .2, BRONZE); } y += h; }); v = top;
  } else {
    let y = v + .55; fl.forEach((h, k) => { for (let i = 0; i < n; i++) { const m = w * (i + .5), hw = style === 1 ? .95 : .7; windowIn(B, m - hw, m + hw, y + .45, y + h - .42, .05, [id + i, k + seed], stone, (style === 1 && k === 1) || (style === 2 && k === 0) ? 'arch' : k === 0 ? 'pediment' : 'flat', style === 1 ? 2 : 1); }
      if (style === 2) for (const q of [.12, .5, .86]) B.box(0, L, y + h * q, y + h * q + .16, 0, .05, stone); B.box(0, L, y + h - .16, y + h + .06, 0, .22, stone); y += h; });
    for (let i = 0; i <= n; i++) { const u = Math.min(L - .36, Math.max(.36, w * i)); if (style === 1) { for (let q = v + .55; q < y - .3; q += .62) B.box(u - .36, u + .36, q, q + .5, 0, .2, stone); } else B.box(u - .22, u + .22, v + .55, y, 0, .16, stone); } v = y;
  }
  cornice(B, L, v, style === 0 ? 1.25 : .95, stone, lod); G.string(B.at(.1, v + 1.06, style === 0 ? 1.22 : .92), B.at(L - .1, v + 1.06, style === 0 ? 1.22 : .92), Math.round(L * 2), .0, .13, WARM); v += 1.02;
  if (style === 2) { const m = L / 2, g = Math.min(3.4, L * .3); B.box(m - g, m + g, v, v + 2.2, -.5, .05, brick); B.tri([B.at(m - g, v + 2.2, .06), B.at(m + g, v + 2.2, .06), B.at(m, v + 4.6, .06)], [[0, 1, 2]], brick, B.nrm(0, 0, 1)); for (const q of [-1, 1]) B.quad(B.at(m + q * (g + .2), v + 2.1, .2), B.at(m, v + 4.8, .2), B.at(m, v + 4.8, -1.4), B.at(m + q * (g + .2), v + 2.1, -1.4), stone, { n: B.nrm(q * .6, .7, .1) }); windowIn(B, m - .7, m + .7, v + .5, v + 2.4, .06, [id + 7, 30], stone, 'arch', 1); urn(B, m, v + 4.7, -.2, stone); }
  balustrade(B, L, v, lod, stone); if (lod) for (const u of [.4, L - .4]) urn(B, u, v + 1.12, -.14, stone); roof(B, L, v + .1, lod, stone, r);
  if (lod) { wreath(B, G, w * Math.round(n / 2), base + .1 + 3.5 + .35, style === 0 ? .72 : .3, .62); }
  return { base, top: v };
}
// a corner tower with a copper dome, where a block ends
function tower(B, G, s, z, v, R = 1.7) { B.s = s; B.z = z; B.shop = 0; const w = -.2; B.turn(0, w, [[R, 5.7], [R, v]], STONE, { seg: 14, half: false }); for (let k = 0; k < 3; k++) for (let i = 0; i < 5; i++) { const a = Math.PI * (.1 + .2 * i), y = 6.9 + k * 3.35, q = (t, h) => B.at(-Math.cos(t) * (R + .02), y + h, w + Math.sin(t) * (R + .02)); B.quad(q(a - .16, 0), q(a + .16, 0), q(a + .16, 2.1), q(a - .16, 2.1), '#fff', { kind: 1, n: B.nrm(-Math.cos(a), 0, Math.sin(a)), uv: [[i + 60, k], [i + 60.999, k], [i + 60.999, k + .999], [i + 60, k + .999]] }); }
  B.turn(0, w, [[R, v], [R + .75, v + .6], [R + .8, v + .95], [R + .05, v + 1.05], [R - .1, v + 3.1], [R + .3, v + 3.3], [R + .3, v + 3.55], [R - .05, v + 3.6]], STONE, { seg: 14, half: false }); B.turn(0, w, [[R, v + 3.6], [R * .95, v + 4.5], [R * .72, v + 5.4], [R * .34, v + 6.1], [.28, v + 6.4]], '#7FA79A', { seg: 14, half: false }); B.turn(0, w, [[.3, v + 6.4], [.3, v + 7.1], [.42, v + 7.15], [.1, v + 7.7], [.03, v + 8.9]], STONE, { seg: 8, half: false }); const p = B.at(0, v + 9, w); G.add(p.x, p.y, p.z, 2.2, '#FFE3A0', 1);
  for (let i = 0; i < 16; i++) { const a = Math.PI * i / 15, q = B.at(-Math.cos(a) * (R + .85), v + 1.02, w + Math.sin(a) * (R + .85)); G.add(q.x, q.y, q.z, .16, WARM[i % 3]); } }

/* ---------- the four signs: one family of tall blades, each with its own crown ---------- */
// glyphs cut by tools/titles.py: straight runs and curves, turned here into flat shapes
function glyphShape(path, k) {
  const sp = new T.ShapePath(), N = s => (s.match(/-?\d+/g) || []).map(Number); let x = 0, y = 0;
  for (const [, c, s] of path.matchAll(/([MLHVQCZ])([^MLHVQCZ]*)/g)) { const n = N(s).map(v => v * k); if (c === 'Z') continue; if (c === 'H' || c === 'V') { for (const v of n) { if (c === 'H') x = v; else y = v; sp.lineTo(x, y); } continue; } const st = c === 'Q' ? 4 : c === 'C' ? 6 : 2; for (let i = 0; i + st <= n.length; i += st) { const a = n.slice(i, i + st); x = a[st - 2]; y = a[st - 1]; if (c === 'M' && !i) sp.moveTo(x, y); else if (c === 'Q') sp.quadraticCurveTo(...a); else if (c === 'C') sp.bezierCurveTo(...a); else sp.lineTo(x, y); } }
  return sp.toShapes(false);
}
const area = p => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a.x * b.y - b.x * a.y; }, 0);
function letter(B, g, x, y, z, cap, color, own) {
  const shapes = glyphShape(g[1], cap / 100); for (const sh of shapes) { const geo = new T.ShapeGeometry(sh, 5), p = geo.attributes.position, pts = []; for (let i = 0; i < p.count; i++) pts.push(V(x + p.getX(i), y + p.getY(i), z)); const ix = geo.index.array, tris = []; for (let i = 0; i < ix.length; i += 3) tris.push([ix[i], ix[i + 1], ix[i + 2]]); B.tri(pts, tris, color, V(0, 0, 1), { own, kind: 2 }); geo.dispose(); }
}
const plate = (B, pts, z, color, o = {}) => { const tr = T.ShapeUtils.triangulateShape(pts.map(p => new T.Vector2(p[0], p[1])), []); B.tri(pts.map(p => V(p[0], p[1], z)), tr, color, V(0, 0, 1), o); };
const grow = (pts, d) => { const c = pts.map(p => new T.Vector2(p[0], p[1])), s = area(c) > 0 ? 1 : -1; return c.map((p, i) => { const a = c[(i + c.length - 1) % c.length], b = c[(i + 1) % c.length], n1 = p.clone().sub(a).normalize(), n2 = b.clone().sub(p).normalize(), m = new T.Vector2(n1.y + n2.y, -n1.x - n2.x), k = m.lengthSq() < 1e-6 ? 0 : d * s * 2 / m.lengthSq(); return [p.x + m.x * k, p.y + m.y * k]; }); };
// words: columns of capitals, one above the other. crown: how the top ends. The blade stands out from the wall and faces us.
function blade(B, G, s, d, shop, { words, y0, y1, w, crown, body, dark, edge }) {
  B.shop = shop; const z = -d, inner = s * (HALF - .55), x0 = s < 0 ? inner : inner - w, x1 = x0 + w, m = (x0 + x1) / 2, t = .42; B.s = s;
  const steps = { deco: [[x0, y1], [x0 + .28, y1], [x0 + .28, y1 + .34], [x0 + .56, y1 + .34], [x0 + .56, y1 + .74], [x1 - .56, y1 + .74], [x1 - .56, y1 + .34], [x1 - .28, y1 + .34], [x1 - .28, y1], [x1, y1]],
    crystal: [[x0, y1 - .1], [x0 + .3, y1 + .3], [m - .38, y1 + .3], [m, y1 + .95], [m + .38, y1 + .3], [x1 - .3, y1 + .3], [x1, y1 - .1]],
    arch: Array.from({ length: 13 }, (_, i) => { const a = Math.PI * i / 12; return [m - Math.cos(a) * w / 2, y1 + Math.sin(a) * w * .42]; }), barber: Array.from({ length: 9 }, (_, i) => { const a = Math.PI * i / 8; return [m - Math.cos(a) * w * .5, y1 + .1 + Math.sin(a) * w * .4]; }) }[crown];
  const foot = { deco: [[x1, y0], [m, y0 - .6], [x0, y0]], crystal: [[x1, y0], [m + .3, y0 - .3], [m, y0 - .85], [m - .3, y0 - .3], [x0, y0]], arch: [[x1, y0], [x1 - .35, y0 - .35], [x0 + .35, y0 - .35], [x0, y0]], barber: [[x1, y0], [x1 - .3, y0 - .4], [x0 + .3, y0 - .4], [x0, y0]] }[crown], shape = [...steps, ...foot];
  // the case: gold rim, enamel, an inner line
  const rim = grow(shape, .1); plate(B, rim, z, GOLD, { own: .55, kind: 2 }); for (let i = 0; i < rim.length; i++) { const a = rim[i], b = rim[(i + 1) % rim.length]; B.quad(V(a[0], a[1], z), V(b[0], b[1], z), V(b[0], b[1], z - t), V(a[0], a[1], z - t), '#B98A3C', { n: V(b[1] - a[1], a[0] - b[0], 0).normalize(), own: .42, kind: 2 }); }
  plate(B, shape, z + .015, body, { own: .6, kind: 2 }); const l1 = grow(shape, -.17), l2 = grow(shape, -.21); for (let i = 0; i < l1.length; i++) { const j = (i + 1) % l1.length; B.quad(V(...l1[i], z + .03), V(...l1[j], z + .03), V(...l2[j], z + .03), V(...l2[i], z + .03), edge, { n: V(0, 0, 1), own: .8, kind: 2 }); }
  // arms that hold it to the wall
  for (const y of [y0 + .7, y1 - .7]) B.quad(V(s * HALF, y, z - t / 2), V(inner, y, z - t / 2), V(inner, y + .16, z - t / 2), V(s * HALF, y + .16, z - t / 2), '#2B2340', { n: V(0, 0, 1) });
  const cw = w / words.length;
  words.forEach((wd, q) => { const gl = wd.flatMap(x => [...LETTERS[x].map(g => g), null]).slice(0, -1), gaps = gl.filter(g => !g).length, st = (y1 - y0 - .1 - gaps * .22) / (gl.length - gaps), cap = Math.min(st * .74, cw * .66); let y = y1 - .04; for (const g of gl) { if (!g) { y -= .22; continue; } if (g[1].length < 90 && /M/.test(g[1]) && g[0] < 45 && gl.length > 7 && st < 0) continue; y -= st; const k = Math.min(1, cw * .74 / (g[0] / 100 * cap)), cx = x0 + cw * (q + .5) - g[0] / 200 * cap; letter(B, g, cx + .035, y + (st - cap) / 2 - .035, z + .035, cap, dark, .5); letter(B, g, cx, y + (st - cap) / 2, z + .06, cap, '#FFF3D2', 1); } });
  // bulbs all round, running when the shop is lit
  const ring = grow(shape, -.04); let left = 0; for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let p = left; p < len; p += .36) { const q = p / len; G.add(a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, z + .09, .2, '#FFDFA0', 0, shop); } left = (.36 - (len - left) % .36) % .36; }
  // the crown
  if (crown === 'deco') G.add(m, y1 + .4, z + .1, 1.5, '#FFE9B8', 1, shop);
  if (crown === 'crystal') { for (let i = 0; i < 6; i++) { const a = TAU * i / 6; G.add(m + Math.cos(a) * .27, y1 + .2 + Math.sin(a) * .27, z + .1, .22, '#BFE0FF', 0, shop); } G.add(m, y1 + .2, z + .1, .5, '#FFFFFF', 0, shop); }
  if (crown === 'arch') { const cy = y1 + .1, P = [[-.3, 0], [-.2, .12], [-.17, .38], [-.08, .52], [.08, .52], [.17, .38], [.2, .12], [.3, 0]].map(([a, b]) => [m + a, cy + b]); plate(B, P, z + .05, '#FFD778', { own: 1, kind: 2 }); G.add(m, cy - .03, z + .1, .24, '#FFF1C0', 0, shop); }
  if (crown === 'barber') letter(B, LETTERS['&'][0], m - LETTERS['&'][0][0] / 200 * .95, y1 + .08, z + .06, .95, '#FFD778', 1);
  if (crown === 'barber') for (const x of [x0 - .34, x1 + .34]) { const n = 26, h = (y1 - y0) / n; for (let i = 0; i < n; i++) B.quad(V(x - .16, y0 + h * i, z), V(x + .16, y0 + h * (i + .8), z), V(x + .16, y0 + h * (i + 1.8), z), V(x - .16, y0 + h * (i + 1), z), ['#FFF6EA', '#D6394F', '#FFF6EA', '#3F63B0'][i % 4], { n: V(0, 0, 1), own: .85, kind: 2 }); for (const y of [y0 - .1, y1 + .3]) { plate(B, [[x - .22, y - .1], [x + .22, y - .1], [x + .22, y + .1], [x - .22, y + .1]], z + .02, GOLD, { own: .8, kind: 2 }); G.add(x, y + (y > y1 ? .24 : -.24), z + .05, .5, '#FFE9C0', 0, shop); } }
  B.shop = 0;
}

/* ---------- things in the road ---------- */
// a red double-decker, facing us (or driving off), its own little mesh so it can move
function busGeo(B0) {
  const B = new Build(); B.s = 1; const W = 1.27, H = 4.35, Z = 9, q = (x0, x1, y0, y1, z, c, o) => B.quad(V(x0, y0, z), V(x1, y0, z), V(x1, y1, z), V(x0, y1, z), c, { n: V(0, 0, Math.sign(z) || 1), ...o }), RED = '#D23A45', LAMP = { own: 1, kind: 2 };
  const ring = r => { const p = []; for (const [cx, cy, a0] of [[W - r, H - r, 0], [-W + r, H - r, 1], [-W + r * .5, .35 + r * .5, 2], [W - r * .5, .35 + r * .5, 3]]) for (let i = 0; i <= 4; i++) { const a = (a0 + i / 4) * Math.PI / 2, k = a0 > 1 ? r * .5 : r; p.push([cx + Math.cos(a) * k, cy + Math.sin(a) * k]); } return p; };
  const R = ring(.42), sh = [...R]; plate(B, sh, 0, RED, { own: .62 }); plate(B, sh, -Z, '#B52F3C', { own: .5 });
  for (let i = 0; i < R.length; i++) { const a = R[i], b = R[(i + 1) % R.length], n = V(b[1] - a[1], a[0] - b[0], 0).normalize(); if (!isFinite(n.x) || Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-4) continue; B.quad(V(a[0], a[1], 0), V(b[0], b[1], 0), V(b[0], b[1], -Z), V(a[0], a[1], -Z), RED, { own: .34 + .3 * Math.max(0, n.y) + .12 * Math.max(0, -n.x) }); }
  const glass = (z, s) => { q(-1.08, 1.08, 2.72, 3.72, z, '#FFD89A', { ...LAMP, own: .92, color2: '#FFF0CC' }); q(-.05, .05, 2.72, 3.72, z + s * .01, '#8E2330', { own: .5 }); q(-1.08, 1.08, 1.32, 2.22, z, s > 0 ? '#5B4A6E' : '#FFD89A', { own: .8, kind: 2, color2: '#FFD9A0' }); }; glass(.012, 1); glass(-Z - .012, -1);
  for (const p of [-.62, .2, .8]) { B.turn(0, 0, [], RED); q(p - .13, p + .13, 2.72, 3.12, .02, '#5A3A4C', { own: .6 }); }      // people upstairs
  q(-.78, .78, 2.32, 2.62, .015, '#201A30', { own: 1 }); q(-.62, .1, 2.38, 2.56, .02, '#FFC24D', { ...LAMP, own: 1.1 }); q(.3, .62, 2.38, 2.56, .02, '#FFC24D', { ...LAMP, own: 1.1 }); q(-W + .06, W - .06, .95, 1.03, .02, '#FFE9D2', { own: .7 }); q(-.62, .62, .55, .85, .02, '#3A2A3E', { own: .8 });
  for (const s of [-1, 1]) { const x = s * (W + .008); for (const [y0, y1] of [[2.72, 3.6], [1.32, 2.2]]) for (let i = 0; i < 6; i++) { const a = -.5 - i * 1.42, b = a - 1.2; B.quad(V(x, y0, a), V(x, y0, b), V(x, y1, b), V(x, y1, a), '#FFCE8A', { ...LAMP, own: .85, color2: '#FFEBC2', n: V(s, 0, 0) }); B.quad(V(x * 1.002, y0, a - .5), V(x * 1.002, y0, a - .75), V(x * 1.002, y0 + .42, a - .75), V(x * 1.002, y0 + .42, a - .5), '#7A4E52', { own: .7, n: V(s, 0, 0) }); } B.quad(V(x, 2.4, -.3), V(x, 2.4, -Z + .3), V(x, 2.56, -Z + .3), V(x, 2.56, -.3), '#FFE9D2', { own: .6, n: V(s, 0, 0) });
    for (const wz of [-1.9, -6.9]) { const P = []; for (let i = 0; i < 14; i++) P.push(V(x * 1.004, .48 + Math.sin(TAU * i / 14) * .48, wz + Math.cos(TAU * i / 14) * .48)); B.tri(P, Array.from({ length: 12 }, (_, i) => [0, i + 1, i + 2]), '#1D1830', V(s, 0, 0), { own: 1 }); } }
  return B;
}
// a black cab: rounded slices from the bumper back, a glasshouse on top, round lamps either side of a tall grille
function cabGeo() {
  const B = new Build(), K = '#2A2342', LAMP = { own: 1, kind: 2 };
  const slice = ([z, w, y0, y1, r]) => { const p = []; for (const [cx, cy, a0] of [[w - r, y1 - r, 0], [-w + r, y1 - r, 1]]) for (let i = 0; i <= 5; i++) { const a = (a0 + i / 5) * Math.PI / 2; p.push(V(cx + Math.cos(a) * r, cy + Math.sin(a) * r, z)); } p.push(V(-w, y0, z), V(w, y0, z)); return p; };
  const loft = (S, color, o = {}) => { for (let j = 0; j + 1 < S.length; j++) { const a = slice(S[j]), b = slice(S[j + 1]); for (let i = 0; i < a.length; i++) { const k = (i + 1) % a.length, n = V().crossVectors(V().subVectors(a[k], a[i]), V().subVectors(b[i], a[i])).normalize(); if (!isFinite(n.x) || n.lengthSq() < .5) continue; if (n.dot(V((a[i].x + a[k].x) / 2, (a[i].y + a[k].y) / 2 - .8, 0)) < 0) n.negate(); B.quad(a[i], a[k], b[k], b[i], color, { own: (o.k || 1) * (.72 + 1.5 * Math.pow(Math.max(0, n.y), 2) + .7 * Math.max(0, n.z)) }); } } for (const [e, z, k] of [[S[0], 1, 1.15], [S[S.length - 1], -1, 1]]) { const f = slice(e); B.tri(f, Array.from({ length: f.length - 2 }, (_, i) => [0, i + 1, i + 2]), color, V(0, 0, z), { own: k * (o.k || 1) }); } };
  loft([[0, .74, .34, .92, .2], [-.12, .8, .3, 1.02, .22], [-1.3, .84, .3, 1.12, .2], [-3.9, .86, .3, 1.12, .2], [-4.4, .8, .32, 1.06, .24], [-4.55, .7, .4, .9, .2]], K);
  loft([[-1.22, .72, 1.05, 1.12, .03], [-1.62, .72, 1.05, 1.68, .16], [-2.1, .73, 1.05, 1.8, .2], [-3.4, .73, 1.05, 1.78, .2], [-4.05, .7, 1.05, 1.3, .16], [-4.2, .68, 1.05, 1.1, .02]], K, { k: 1.1 });
  B.quad(V(-.62, 1.15, -1.27), V(.62, 1.15, -1.27), V(.55, 1.62, -1.585), V(-.55, 1.62, -1.585), '#8A6F92', { own: .75, color2: '#F0B98A', n: V(0, .3, 1) }); B.quad(V(-.012, 1.15, -1.265), V(.012, 1.15, -1.265), V(.012, 1.62, -1.58), V(-.012, 1.62, -1.58), K, { own: 1 });
  for (const s of [-1, 1]) {
    for (const [a, b, c, d] of [[-1.62, -2.42, -1.42, -2.42], [-2.52, -3.42, -2.52, -3.72]]) B.quad(V(s * .735, 1.6, a), V(s * .735, 1.6, b), V(s * .765, 1.16, d), V(s * .765, 1.16, c), '#F2B47C', { own: .72, kind: 2, color2: '#8A6484', n: V(s, 0, 0) });
    for (const wz of [-.82, -3.62]) { const ring = (R, x, c, o) => { const P = []; for (let i = 0; i < 16; i++) P.push(V(s * x, .33 + Math.sin(TAU * i / 16) * R, wz + Math.cos(TAU * i / 16) * R)); B.tri(P, Array.from({ length: 14 }, (_, i) => [0, i + 1, i + 2]), c, V(s, 0, 0), { own: o }); }; ring(.42, .866, '#17122A', 1); ring(.33, .87, '#0E0B18', 1); ring(.19, .874, '#8E86A4', .8); }
    const P = []; for (let i = 0; i < 14; i++) P.push(V(s * .56 + Math.cos(TAU * i / 14) * .13, .74 + Math.sin(TAU * i / 14) * .13, .02)); B.tri(P, Array.from({ length: 12 }, (_, i) => [0, i + 1, i + 2]), '#FFF1D0', V(0, 0, 1), LAMP); B.quad(V(s * .5 - .1, .46, .015), V(s * .5 + .1, .46, .015), V(s * .5 + .1, .53, .015), V(s * .5 - .1, .53, .015), '#FFB45C', { own: .9, kind: 2 });
  }
  const q = (x0, x1, y0, y1, z, c, o) => B.quad(V(x0, y0, z), V(x1, y0, z), V(x1, y1, z), V(x0, y1, z), c, { n: V(0, 0, 1), ...o });
  q(-.27, .27, .5, .98, .012, '#C9C0D4', { own: .9 }); for (let i = 0; i < 7; i++) q(-.225 + i * .068, -.185 + i * .068, .54, .94, .018, '#2A2342', { own: 1 }); q(-.78, .78, .33, .42, .05, '#CFC6DA', { own: .8 }); q(-.24, .24, .3, .42, .056, '#FFF3DC', { own: .75 });
  B.quad(V(.56, 1.62, -3.58), V(-.56, 1.62, -3.58), V(-.6, 1.24, -4.09), V(.6, 1.24, -4.09), '#F0B98A', { own: .8, kind: 2, color2: '#8A6484', n: V(0, .3, -1) }); for (const s of [-1, 1]) B.quad(V(s * .62, .62, -4.57), V(s * .5, .62, -4.57), V(s * .5, .84, -4.57), V(s * .62, .84, -4.57), '#FF5A48', { own: 1.1, kind: 2, n: V(0, 0, -1) }); B.quad(V(.26, .5, -4.57), V(-.26, .5, -4.57), V(-.26, .62, -4.57), V(.26, .62, -4.57), '#FFD35C', { own: .9, kind: 2, n: V(0, 0, -1) }); B.quad(V(.7, .36, -4.6), V(-.7, .36, -4.6), V(-.7, .45, -4.6), V(.7, .45, -4.6), '#CFC6DA', { own: .7, n: V(0, 0, -1) });
  B.quad(V(-.24, 1.8, -1.95), V(.24, 1.8, -1.95), V(.21, 1.95, -2), V(-.21, 1.95, -2), '#FFB648', { own: 1.15, kind: 2, n: V(0, 0, 1) }); return B;
}
// people: a coat, a head, a hat or hair, two legs that walk. One shape, many instances.
function people(U, n, seed) {
  const B = new Build(), P = [], R = (rings, color, leg = 0, x0 = 0) => { for (let j = 0; j + 1 < rings.length; j++) for (let i = 0; i < 9; i++) { const a = TAU * i / 9, b = TAU * (i + 1) / 9, q = (t, [r, y, sx = 1]) => V(x0 + Math.cos(t) * r * sx, y, Math.sin(t) * r * .74); const at = B.n; B.quad(q(a, rings[j]), q(b, rings[j]), q(b, rings[j + 1]), q(a, rings[j + 1]), color, { own: 1 }); for (let k = 0; k < 4; k++) P.push(leg, Math.cos(k === 0 || k === 3 ? a : b), Math.sin(k === 0 || k === 3 ? a : b)); } };
  for (const q of [-1, 1]) R([[.075, 0], [.07, .06], [.048, .13], [.058, .5], [.08, .88]], '#1C1730', -q, q * .085);
  // coat with a waist and rounded shoulders, scarf, neck and face, hair, hat
  R([[.262, .56, .92], [.235, .82, .92], [.178, 1.1], [.205, 1.28], [.205, 1.37], [.15, 1.45], [.06, 1.49]], '#FFFFFF', 2); R([[.19, 1.08], [.19, 1.13]], '#8A7A70', 2.4); R([[.075, 1.43], [.105, 1.475], [.075, 1.535]], '#FF0000', 3);
  R([[.05, 1.5], [.085, 1.56], [.1, 1.645], [.09, 1.72]], '#E8B898', 0); R([[.095, 1.5], [.118, 1.6], [.115, 1.7], [.06, 1.78], [.01, 1.79]], '#00FF00', 6); R([[.125, 1.675], [.13, 1.72], [.112, 1.8], [.05, 1.85], [.01, 1.855]], '#00FF00', 4);
  for (const q of [-1, 1]) { R([[.036, .86], [.05, .92], [.058, 1.15], [.068, 1.33], [.045, 1.41], [.01, 1.425]], '#FFFFFF', q * 5, q * .222); R([[.03, .8], [.036, .87]], '#3A2A3A', q * 5.2, q * .222); }
  // a carrier bag in one hand
  { const at = B.n, F = [[-.13, .4], [.13, .4], [.12, .7], [-.12, .7]]; for (const dz of [-.05, .05]) { B.quad(...F.map(([z, y]) => V(.27 + dz, y, z)), '#0000FF', { own: 1 }); for (let k = 0; k < 4; k++) P.push(8, Math.sign(dz), 0); } for (const z of [-.13, .13]) { B.quad(V(.22, .4, z), V(.32, .4, z), V(.32, .7, z * .92), V(.22, .7, z * .92), '#0000FF', { own: 1 }); for (let k = 0; k < 4; k++) P.push(8, 0, Math.sign(z)); } B.quad(V(.268, .7, -.05), V(.268, .7, .05), V(.24, .82, .01), V(.24, .82, -.01), '#2A2030', { own: 1 }); for (let k = 0; k < 4; k++) P.push(8.4, 1, 0); }
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(B.p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(B.c, 3)); g.setAttribute('part', new T.Float32BufferAttribute(P, 3)); g.setIndex(B.i);
  const r = dice(seed), a = [], b = [], c2 = [], c3 = [], coats = ['#7C3B4E', '#3F5C7E', '#C9A27C', '#5B4C86', '#2F4F4A', '#A8584A', '#D9C2B4', '#6B5570', '#B8485A', '#4A4668'], hats = ['#4A2F2A', '#2A2030', '#C8324A', '#8A5A3A', '#E8D8C8', '#3F5C7E'];
  for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, dir = r() < .5 ? 1 : -1; a.push(s * (5.65 + r() * 2.0), r(), dir, .55 + r() * .5); b.push(.92 + r() * .14, r() * 9, r(), r()); let c = col(coats[Math.floor(r() * coats.length)]); c2.push(c.r, c.g, c.b); c = col(hats[Math.floor(r() * hats.length)]); c3.push(c.r, c.g, c.b); }
  g.setAttribute('a', new T.InstancedBufferAttribute(new Float32Array(a), 4)); g.setAttribute('b', new T.InstancedBufferAttribute(new Float32Array(b), 4)); g.setAttribute('coat', new T.InstancedBufferAttribute(new Float32Array(c2), 3)); g.setAttribute('hat', new T.InstancedBufferAttribute(new Float32Array(c3), 3)); g.instanceCount = n;
  const m = new T.Mesh(g, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: U, vertexColors: true,
    vertexShader: `attribute vec3 part, coat, hat; attribute vec4 a, b; uniform float time; varying vec3 vC, vW; void main(){ vec3 p = position; float ph = time * (3.6 + a.w * 3.) + b.y, sw = sin(ph); float leg = abs(part.x) < 1.5 && part.x != 0. ? part.x : 0.;
      if (leg != 0.) { float k = (.88 - p.y); p.z += sw * leg * k * .42; p.y += max(0., cos(ph) * leg) * .07 * k; } if (abs(part.x) > 4.5 && abs(part.x) < 5.5 || part.x > 7.5) { float k = max(0., 1.4 - p.y); p.z += -sw * sign(part.x) * min(k, .6) * .30; p.x -= sign(part.x) * k * .03; } if (part.x > 7.5 && b.z < .5) p *= 0.; if (part.x == 4. && b.w > .55) p.y -= .06; if (part.x == 2.) p.z += sin(ph * 2. + p.x * 6.) * .02 * max(0., 1.1 - p.y);
      p.y += abs(cos(ph)) * .025; p *= b.x; float L = 78.; float along = mod(a.y * L + time * a.w * a.z * .9, L) + 5.5; p.z *= a.z; p.x *= a.z; vec3 w = vec3(a.x + p.x, p.y, -along + p.z * 1.); 
      vec3 n = normalize(vec3(part.y * a.z, .15, part.z * a.z)); float warm = max(0., n.x * sign(a.x)); vec3 c = part.x == 2. || abs(part.x) == 5. ? coat : part.x > 2.2 && part.x < 2.6 ? coat * .45 : part.x == 3. ? hat.zxy : part.x == 4. ? (b.w > .55 ? mix(vec3(.05,.03,.03), vec3(.22,.10,.05), b.z) : hat) : part.x == 6. ? mix(vec3(.05,.03,.03), vec3(.22,.10,.05), b.z) : part.x > 7.9 && part.x < 8.2 ? mix(vec3(.85,.62,.25), vec3(.45,.05,.10), step(.75, b.z)) : color; vC = c * (vec3(.12,.09,.24) + vec3(1.25,.72,.36) * (warm * 1.05 + .13 + .16 * max(0., n.z)) * (.65 + .35 * p.y)) ; vW = w; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
    fragmentShader: `uniform vec3 eye; varying vec3 vC, vW; ${HAZE} void main(){ gl_FragColor = vec4(haze(vC, distance(vW, eye), vW.y), 1.); ${OUT} }` })); m.frustumCulled = false; return m;
}

/* ---------- the look from the crossing: the lens, where her box sits in it, and which door a finger is on ---------- */
const lookout = () => ({ W: 1, H: 1, F: 520,
    // the lens for a page of this size: 520 px of a picture 860 tall, and where on the page the horizon sits
    lens(width, height) { const k = Math.min(height / 860 * 1.3, Math.max(width / 400, height / 860)), F = 520 * k; return { F, fov: 2 * Math.atan(height / 2 / F) * 180 / Math.PI, hy: Math.min(height / 2 + (HORIZON - .5) * 860 * k, height - 356 * k) }; },   // on a short page the horizon rises, so her shoes stay in the picture
    // the same said about her box on a page, for ui/ocha3d.js when she arrives here or leaves
    view(b) { const l = this.lens(b.w, b.h); return { fov: l.fov, y: b.y + l.hy - b.h / 2 }; },
    cam: null, fit(cam, width, height) { const l = this.lens(width, height); this.cam = cam; this.W = width; this.H = height; this.F = l.F; cam.near = .1; cam.far = 260; cam.aspect = width / height; cam.fov = l.fov; cam.clearViewOffset(); cam.projectionMatrix.elements[9] = 2 * l.hy / height - 1; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); },
    // which shop is at this point of the picture (0..1 across and down)? -1 none, 4 a shop still to come
    pick(x, y, cam = this.cam) { const r = new T.Raycaster(); r.setFromCamera(new T.Vector2(x * 2 - 1, 1 - y * 2), cam); const o = r.ray.origin, d = r.ray.direction; let best = -1, near = 1e9; UNITS.forEach((q, i) => { const far = i % 2, bz = -(far ? 36.6 : 23.4), t = (bz - o.z) / d.z; if (t > 0 && t < near) { const px = o.x + d.x * t, py = o.y + d.y * t; if (px * q.s > HALF - 3.6 && px * q.s < HALF && py > 5.6 && py < 16.4) { best = i; near = t; } } });
      for (const s of [-1, 1]) { const t = (s * HALF - o.x) / d.x; if (t <= 0 || t > near) continue; const z = -(o.z + d.z * t), y1 = o.y + d.y * t; if (y1 < -.5 || y1 > 13) continue; const i = UNITS.findIndex(q => q.s === s && z >= q.z && z < q.z + q.L); if (i >= 0) { best = i; near = t; } else if (z > 1 && z < 12.2) { best = 4; near = t; } } return best; },
});

/* ---------- the whole street ---------- */
// who stands where: side, distance to the near end, length, and the block's style
export const UNITS = [{ s: -1, z: 12.2, L: 13, style: 0, seed: 4 }, { s: -1, z: 25.2, L: 12.4, style: 2, seed: 8 }, { s: 1, z: 12.2, L: 13, style: 1, seed: 6 }, { s: 1, z: 25.2, L: 12.4, style: 0, seed: 11 }];
const LOOK = {
  dorothy: { wall: '#2F4F8E', dark: '#1F3568', back: '#F6C9A0', sign: { words: [['DOROTHY\u2019S']], crown: 'crystal', body: '#2C55A8', dark: '#142A5C', edge: '#CFE4FF' } },
  barber: { wall: '#8E2F42', dark: '#5E1F30', back: '#FFD9B8', hair: true, sign: { words: [['BARBER'], ['SURGEON']], crown: 'barber', body: '#A02A40', dark: '#4E1020', edge: '#FFE3C8' } },
  mauveine: { wall: '#5A3482', dark: '#3A2058', back: '#F3C6D8', sign: { words: [['MAUVEINE']], crown: 'deco', body: '#6C35A0', dark: '#33124F', edge: '#FFE3A0' } },
  bell: { wall: '#1F5A4C', dark: '#123A32', back: '#F8DDB0', sign: { words: [['JACOB', 'BELL']], crown: 'arch', body: '#1D6B58', dark: '#0B3229', edge: '#FFE3A0' } },
};
// Built once and kept. street() finishes it at once; warmStreet() builds it a front at a time while the page has nothing else to do.
let kept = null, making = null;
export function street(shops, colsOf) { if (kept) return kept; making ||= makeSteps(shops, colsOf); let q; do q = making.next(); while (!q.done); making = null; return (kept = q.value); }
export function warmStreet(shops, colsOf) {
  if (kept || making) return; making = makeSteps(shops, colsOf); const idle = window.requestIdleCallback || (f => setTimeout(f, 60));
  const step = () => { if (kept || !making) return; let q; try { q = making.next(); } catch (e) { making = null; return; } if (q.done) { kept = q.value; making = null; } else idle(step); }; idle(step);
}
export const makeStreet = (shops, colsOf) => { const g = makeSteps(shops, colsOf); let q; do q = g.next(); while (!q.done); return q.value; };
function* makeSteps(shops, colsOf) {
  const group = new T.Group(), U = { time: { value: 0 }, lit: { value: new T.Vector4() }, eye: { value: V(0, EYE, DIST) }, px: { value: 800 } }, B = new Build(), G = new Lights(), city = cityMat(U);
  // the four, and the blocks around them
  for (const [i, sh] of shops.entries()) { const q = UNITS[i], K = LOOK[sh.id]; front(B, G, q.s, q.z, q.L, q.style, q.seed, { shop: K, cols: colsOf(sh), index: i + 1 }); yield; }
  for (const s of [-1, 1]) { front(B, G, s, 1.2, 10.8, s < 0 ? 1 : 2, s < 0 ? 21 : 15, { soon: true, cols: [] }); let z = 38.2, k = 0; while (z < 150) { const L = 11 + (k * 37 % 5); front(B, G, s, z, L, (k + (s > 0 ? 1 : 2)) % 3, 30 + k * 3 + s, { lod: k < 1 ? 1 : 0 }); if (k % 3 === 1) tower(B, G, s, z, 17.4); z += L + (k % 3 === 0 ? 1.2 : 0); k++; yield; } }
  shops.forEach((sh, i) => { const q = UNITS[i], far = i % 2; blade(B, G, q.s, far ? 36.6 : 23.4, i + 1, { y0: far ? 6.6 : 6.4, y1: far ? 15.2 : 14.2, w: sh.id === 'barber' ? 2.7 : far ? 2.1 : 1.85, ...LOOK[sh.id].sign }); });
  // where the street ends: Marble Arch, floodlit
  { const Z = -128, k = 1.35, S = '#FFDCA8', o = q => ({ own: q * .75, kind: 0, n: V(0, 0, 1) }), F = (x0, x1, y0, y1, c, q, z = Z) => B.quad(V(x0 * k, y0 * k, z), V(x1 * k, y0 * k, z), V(x1 * k, y1 * k, z), V(x0 * k, y1 * k, z), c, o(q)); B.shop = 0;
    const holes = [[0, 1.55, 4.9], [-4.3, .85, 3.2], [4.3, .85, 3.2]]; F(-6.6, 6.6, 7.2, 8.1, S, 1.5); F(-7, 7, 8.1, 8.6, S, 1.9); F(-6.4, 6.4, 8.6, 9.9, S, 1.25); F(-6.6, 6.6, 9.9, 10.3, S, 1.7);
    const edges = [-6.4, ...holes.map(h => h).sort((a, b) => a[0] - b[0]).flatMap(h => [h[0] - h[1], h[0] + h[1]]), 6.4]; for (let i = 0; i < edges.length; i += 2) F(edges[i], edges[i + 1], 0, 7.2, S, 1.5);
    for (const [x, r, y] of holes) for (let i = 0; i < 10; i++) { const a = Math.PI * i / 10, b = Math.PI * (i + 1) / 10, X = t => x - Math.cos(t) * r, Y = t => y + Math.sin(t) * r; B.quad(V(X(a) * k, Y(a) * k, Z), V(X(b) * k, Y(b) * k, Z), V(X(b) * k, 7.2 * k, Z), V(X(a) * k, 7.2 * k, Z), S, o(1.5)); } for (const x of [-5.9, -2.5, 2.5, 5.9]) F(x - .26, x + .26, 0, 7.2, '#FFF3DC', 2.1, Z + .1); }
  // whitewashed words on the shops to come
  for (const s of [-1, 1]) { B.s = s; B.z = 1.2; const wd = (w, y, cap) => { let u = 0; const n = LETTERS[w].reduce((a, g) => a + g[0], 0) / 100 * cap, c0 = 6.3; for (const g of LETTERS[w]) { for (const sh of glyphShape(g[1], cap / 100)) { const geo = new T.ShapeGeometry(sh, 4), p = geo.attributes.position, pts = []; for (let i = 0; i < p.count; i++) { const x = u + p.getX(i) - n / 2; pts.push(B.at(s < 0 ? c0 + x : c0 - x, y + p.getY(i), .36)); } const ix = geo.index.array, t = []; for (let i = 0; i < ix.length; i += 3) t.push([ix[i], ix[i + 1], ix[i + 2]]); B.tri(pts, t, '#FFE3AE', B.nrm(0, 0, 1), { own: .95, kind: 2 }); } u += g[0] / 100 * cap; } }; B.box(.4, 10.4, 0, 4.72, 0, .3, '#3B2A63'); B.box(.4, 10.4, 4.62, 4.8, 0, .42, GOLD); B.box(.4, 10.4, .35, .43, 0, .33, GOLD); for (const u of [.4, 3.35, 9.25, 10.4]) B.box(u - .05, u + .05, .4, 4.7, 0, .34, '#C79A4C'); G.string(B.at(.5, 4.5, .4), B.at(10.3, 4.5, .4), 30, .0, .13, WARM); wd('Opening', 2.75, .8); wd('one day', 1.5, .8); }
  // lamp posts, with wreaths
  B.shop = 0; for (const s of [-1, 1]) for (const z of [9.5, 20, 31, 43, 57, 73]) { B.s = s; B.z = z; const w = HALF - KERB - .55; B.turn(0, w, [[.2, 0], [.16, .5], [.07, .8], [.055, 4.6]], '#2B2342', { seg: 7, half: false }); B.box(-.05, .05, 4.55, 4.65, w - .7, w + .7, '#2B2342'); for (const q of [-.66, .66]) { B.turn(0, w + q, [[.1, 4.62], [.2, 4.75], [.22, 5.1], [.05, 5.35]], '#FFE8BE', { seg: 7, half: false, own: 1 }); const p = B.at(0, 4.95, w + q); G.add(p.x, p.y, p.z, 2.6, '#8A5A34'); G.add(p.x, p.y, p.z, .9, '#FFD79A'); } wreath(B, G, 0, 3.4, w + .08, .42); }
  // Christmas lights: curtains of light hung across the road, longest at the sides and in the middle, a star at each foot
  let near = 0; for (let k = 0; k < 9; k++) { if (k === 4) near = G.p.length / 3; const z = -(15.5 + k * 11.2 + k * k * .3), y = 13.2, a = V(-HALF + .6, y, z), b = V(HALF - .6, y, z), n = 26; G.string(a, b, 60, .9, .13, WARM); for (let i = 1; i < n; i++) { const t = i / n, x = a.x + (b.x - a.x) * t, top = y - .9 * 4 * t * (1 - t), len = 1.1 + 1.7 * Math.pow(Math.abs(Math.cos(t * TAU)), 1.5) + (i % 2) * .5, m = Math.round(len / .3); for (let j = 1; j < m; j++) G.add(x, top - j * .3, z, .095, j % 4 ? '#FFCF80' : '#FFEBC0'); G.add(x, top - len, z, i % 2 ? .95 : .62, i % 4 === 1 ? '#FFE9C8' : '#FFC765', 1); } }
  yield; const lights = G.points(lightMat(U)); group.add(B.mesh(city), lights); yield;
  // traffic
  const busM = busGeo(), bus = [busM.mesh(city), null], bus2 = new T.Mesh(bus[0].geometry, city), cab = cabGeo().mesh(city), cab2 = new T.Mesh(cab.geometry, city), cab3 = new T.Mesh(cab.geometry, city); bus2.frustumCulled = cab2.frustumCulled = cab3.frustumCulled = false; group.add(bus[0], bus2, cab, cab2, cab3);
  const HL = new Lights(); for (const [x, y, c, s] of [[-.95, .72, '#FFE9C4', 1.5], [.95, .72, '#FFE9C4', 1.5]]) HL.add(x, y, .06, s, c); const HC = new Lights(); for (const x of [-.56, .56]) HC.add(x, .74, .06, 1, '#FFE9C4'); const TL = new Lights(); for (const x of [-.7, .7]) TL.add(x * .8, .73, -4.6, .7, '#FF4A40'); const lm = lightMat(U);
  bus[0].add(HL.points(lm)); bus2.add(HL.points(lm)); cab.add(HC.points(lm)); cab2.add(TL.points(lm)); cab3.add(TL.points(lm));
  const walkers = people(U, 44, 9); group.add(walkers);
  // snow, a little, falling through the lights
  const sn = new T.BufferGeometry(), sp = [], sr = dice(3); for (let i = 0; i < 420; i++) sp.push(sr(), sr(), sr()); sn.setAttribute('position', new T.Float32BufferAttribute(sp, 3)); const snow = new T.Points(sn, new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, vertexShader: 'uniform float time, px; varying float vA; void main(){ vec3 q = position; float s = .5 + q.x * .5; vec3 w = vec3((q.x - .5) * 18. + sin(time * .6 * s + q.z * 30.) * .4, mod(q.y * 14. - time * .62 * s, 14.), -.6 - q.z * 26.); vec4 m = viewMatrix * vec4(w, 1.); gl_Position = projectionMatrix * m; float d = -m.z; vA = smoothstep(.5, 2.5, d) * (1. - smoothstep(18., 28., d)); gl_PointSize = clamp((.018 + .02 * q.x) * px / max(d, .4), 1.2, 9.); }', fragmentShader: `varying float vA; void main(){ float r = length(gl_PointCoord - .5); gl_FragColor = vec4(1., .95, .92, vA * .8 * smoothstep(.5, .15, r)); ${OUT} }` })); snow.frustumCulled = false; snow.renderOrder = 5; group.add(snow);
  // the sky: indigo above, rose and apricot where the street ends, a few stars and the moon
  const sky = new T.Mesh(new T.SphereGeometry(220, 24, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: U, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec3 d; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); } void main(){ vec3 n = normalize(d); float e = n.y; vec3 c = mix(vec3(.98,.46,.24), vec3(.60,.19,.27), smoothstep(0., .15, e)); c = mix(c, vec3(.155,.055,.22), smoothstep(.1, .34, e)); c = mix(c, vec3(.022,.014,.075), smoothstep(.26, .66, e)); vec2 g = vec2(atan(n.x, -n.z), e) * 46.; vec2 id = floor(g); float s = h(id); c += vec3(1.,.9,.8) * step(.965, s) * smoothstep(.09, .0, length(fract(g) - .5 - .3 * (vec2(h(id + 3.), h(id + 7.)) - .5))) * smoothstep(.2, .45, e);
    vec3 m = normalize(vec3(.115, .47, -1.)); float a = dot(n, m), q = acos(clamp(a, -1., 1.)); c += vec3(1.,.82,.6) * .16 * exp(-q * 11.); float disc = smoothstep(.0345, .033, q), bite = smoothstep(.034, .0325, acos(clamp(dot(n, normalize(m + vec3(-.017, .010, 0.))), -1., 1.))); c = mix(c, vec3(1.,.93,.78), disc * (1. - bite * .82)); gl_FragColor = vec4(c, 1.); ${OUT} }` })); sky.renderOrder = -5; group.add(sky);
  // the wet road and the pavements: they hold a small second picture of everything, seen from below, smeared downward like light on rain
  const rt = new T.WebGLRenderTarget(256, 256, { type: T.HalfFloatType, samples: 0 }); const ground2 = new T.ShaderMaterial({ uniforms: { ...U, refl: { value: rt.texture }, rm: { value: new T.Matrix4() } },
    vertexShader: 'uniform mat4 rm; varying vec3 vW; varying vec4 vR; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vR = rm * vec4(w.xyz * vec3(1., 0., 1.), 1.); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `precision highp float; uniform sampler2D refl; uniform vec3 eye; uniform float time; varying vec3 vW; varying vec4 vR; ${HAZE} float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1,0)), f.x), mix(h(i + vec2(0,1)), h(i + vec2(1,1)), f.x), f.y); }
    void main(){ float ax = abs(vW.x), d = distance(vW, eye); bool pave = ax > ${KERB.toFixed(2)}; vec3 c;
      if (pave) { vec2 g = vW.xz / vec2(.9, .62); g.x += mod(floor(g.y), 2.) * .5; vec2 f = abs(fract(g) - .5), w = fwidth(g); float j = max(smoothstep(.5 - .02 - w.x, .5, f.x), smoothstep(.5 - .025 - w.y, .5, f.y)) * (1. - smoothstep(.3, .7, w.y)); c = mix(vec3(.105,.060,.12), vec3(.15,.085,.13), h(floor(g))) * (1. - .4 * j); c += vec3(.62,.32,.14) * smoothstep(${(KERB - .6).toFixed(2)}, ${HALF.toFixed(2)}, ax) * .5; c = mix(vec3(.27,.19,.24), c, smoothstep(0., .22, ax - ${KERB.toFixed(2)})); }
      else { c = vec3(.030,.020,.055) * (.85 + .3 * ns(vW.xz * 14.)); float z = -vW.z; float near = 1. - smoothstep(20., 60., d);
        float sx = abs(fract(vW.x / 1.02 + .5) - .5), fx = fwidth(vW.x / 1.02), fz = fwidth(vW.z); float stripe = smoothstep(.25 - fx, .25 + fx * .2, sx) * smoothstep(-1.05 - fz, -1.05 + fz, vW.z) * step(vW.z, 1.75) * step(ax, 4.85); c = mix(c, vec3(.40,.29,.37) * (.72 + .28 * ns(vW.xz * 7.)), stripe * .7);
        float dash = step(ax, .07) * step(.45, fract(vW.z / 4.)) * step(vW.z, -4.); c = mix(c, vec3(.5,.36,.34), dash * .7); float stop = smoothstep(.15 + fz, .15 - fz, abs(vW.z + 3.05)) * step(ax, 4.85); c = mix(c, vec3(.42,.31,.36), stop * .6); }
      c *= 1. - .62 * exp(-dot(vW.xz, vW.xz) * 9.);
      vec2 uv = vR.xy / vR.w; float wet = ns(vW.xz * vec2(1.1, .7)); vec2 rip = vec2(ns(vW.xz * 9.) - .5, ns(vW.xz * 7. + 9.) - .5) * (.006 + .012 / (1. + d * .2)); vec3 r = vec3(0.); float wt = 0.; for (int i = 0; i < 9; i++) { float t = float(i) - 4., k = exp(-t * t * .1); r += min(texture2D(refl, uv + rip + vec2(rip.x * t * .25, t * .009)).rgb, vec3(2.2)) * k; wt += k; } r /= wt;
      vec3 v = normalize(eye - vW); float fr = .10 + .9 * pow(1. - max(v.y, 0.), 4.); c += r * fr * (pave ? .42 : .95) * (.62 + .55 * wet); gl_FragColor = vec4(haze(c, d, 0.), 1.); ${OUT} }` });
  const gm = new T.Mesh(new T.PlaneGeometry(2 * HALF + 8, 170), ground2); gm.rotation.x = -Math.PI / 2; gm.position.set(0, 0, -78); gm.frustumCulled = false; group.add(gm);

  /* camera: it stands at her eye height and swings round her, so the fronts turn into view and she stays the middle of the picture */
  const mc = new T.PerspectiveCamera(), LIM = .62, still = matchMedia('(prefers-reduced-motion: reduce)').matches; let ease = 7, since = 0, yaw = 0, goal = 0, vel = 0, held = false, walk = null, clock = 0; const lit = [0, 0, 0, 0], want = [0, 0, 0, 0];
  const P0 = V(), look = V();
  // A phone that cannot keep up, by the time its own pictures take: first a smaller mirror every other picture, then a third of the people and
  // the near lights only, then fewer pixels, and at last the still picture (flatStreet). It remembers where it ended.
  let slow = 0, level = 0, skip = 0; const KEY = 'crx-street';
  function step(n) { level = n; slow = 0; if (n > 1) { walkers.geometry.instanceCount = 16; lights.geometry.setDrawRange(0, near); } snow.userData.off = n > 1; snow.visible = n < 2; if (n > 2) w.ratio = 1.2; try { localStorage.setItem(KEY, Math.min(n, 3)); } catch (e) { /* private window */ } if (n > 3) w.fail('too slow'); }
  const w = {
    ...lookout(), ratio: 2, group, unit: UNITS, limit: LIM,
    get yaw() { return yaw; },
    // drag: radians to add; let go with the speed it had
    drag(d) { if (!held) { yaw = goal = Math.atan2(P0.x, P0.z); since = 9; } held = true; ease = 7; goal = Math.max(-LIM * 1.08, Math.min(LIM * 1.08, goal + d)); }, drop(v) { held = false; if (!still) vel = Math.max(-2.4, Math.min(2.4, v)); }, turnTo(y) { ease = 7; held = false; vel = 0; goal = Math.max(-LIM, Math.min(LIM, y)); },
    // a fresh visit: lights down, back on the crossing, then one slow look to either side, which shows it has depth
    open() { walk = null; want.fill(0); lit.fill(0); held = false; vel = 0; yaw = goal = 0; ease = 7; since = 0; skip = 1; slow = 0; },
    setLit(i, v = 1) { want.fill(0); if (i >= 0) want[i] = v; },
    // walk up to a shop's door; ms long
    walkTo(i, ms) { const q = UNITS[i]; walk = { t: 0, ms: ms / 1000, x: q.s * (HALF - 3.4), z: -(q.z + q.L * .5) + 1.5, yaw: -q.s * 1.12 }; },
    // before every picture. figure: Ocha, turned to stay with the camera
    frame(R, scene, cam, figure, dt) {
      slow = slow * .96 + (dt > .048 ? .04 : 0); if (slow > .6 && since > 2.5 && level < 4) { since = 9; step(level + 1); }
      clock += dt; U.time.value = still ? 4 : clock; if (!held) { if (Math.abs(vel) > .01) { goal += vel * dt; vel *= Math.exp(-dt * 3.4); } goal = Math.max(-LIM, Math.min(LIM, goal)); } yaw += (goal - yaw) * (1 - Math.exp(-dt * (held ? 22 : ease)));
      for (let i = 0; i < 4; i++) { const f = want[i] > lit[i] ? 7 : 4; lit[i] += (want[i] - lit[i]) * (1 - Math.exp(-dt * f)); const fl = want[i] && lit[i] < .8 && lit[i] > .25 ? .7 + .3 * Math.sin(clock * 60) : 1; U.lit.value.setComponent(i, .32 + .68 * lit[i] * fl); }
      since += dt; const b = still ? 0 : Math.sin(clock * .5) * .006 * Math.min(1, since / 3) + (since > .9 && since < 7.9 ? .13 * Math.sin((since - .9) / 7 * TAU) * Math.sin((since - .9) / 7 * Math.PI) : 0) * (held ? 0 : 1); let cy = yaw + b; P0.set(Math.sin(cy) * DIST, EYE + (still ? 0 : Math.sin(clock * .8) * .004), Math.cos(cy) * DIST);
      if (walk) { walk.t += dt; const u = Math.min(1, walk.t / walk.ms), e = u * u * (3 - 2 * u); P0.x += (walk.x - P0.x) * (1 - Math.pow(1 - e, 2.6)); P0.z += (walk.z - P0.z) * e; cy += (walk.yaw - cy) * Math.min(1, e * 1.15); if (figure) figure.visible = u < .16; }
      cam.position.copy(P0); cam.rotation.set(0, cy, 0); cam.updateMatrixWorld(); U.eye.value.copy(P0); U.px.value = w.F * R.getPixelRatio(); if (figure && !walk) { figure.visible = true; figure.rotation.y = yaw * .88; }
      // traffic: a bus waits at the crossing, another comes on behind it, cabs drive away down the left
      const loop = (a, L) => ((clock * a) % L); bus[0].position.set(2.9, 0, -23); bus2.position.set(3.0, 0, -(88 - Math.min(42, loop(2.2, 64)))); cab.position.set(2.8, 0, -36); cab2.rotation.y = cab3.rotation.y = Math.PI; cab2.position.set(-3.0, 0, -(8 + loop(4.4, 90))); cab3.position.set(-3.1, 0, -(8 + (loop(4.4, 90) + 41) % 90));
      if (walk) for (const c of [cab2, cab3]) { const far = walk.z - 7 - (c === cab3 ? 9 : 0); if (c.position.z > far) c.position.z += (far - c.position.z) * Math.min(1, walk.t / walk.ms * 2.6); }   // nothing drives through the way to a door
      // the mirror
      mc.projectionMatrix.copy(cam.projectionMatrix); mc.projectionMatrixInverse.copy(cam.projectionMatrixInverse); mc.position.set(P0.x, -P0.y, P0.z); mc.rotation.copy(cam.rotation); mc.updateMatrixWorld(); const rw = Math.max(128, Math.round(w.W * (level ? .45 : .7))), rh = Math.max(128, Math.round(w.H * (level ? .45 : .7))); if (rt.width !== rw || rt.height !== rh) rt.setSize(rw, rh);
      if (level && (skip = 1 - skip)) return;   // the matrix is set with the picture it belongs to
      gm.visible = snow.visible = false; const was = R.getRenderTarget(), px = U.px.value; U.px.value = w.F * .7; R.setRenderTarget(rt); R.clear(); R.render(scene, mc); R.setRenderTarget(was); U.px.value = px; gm.visible = true; snow.visible = !snow.userData.off; ground2.uniforms.rm.value.multiplyMatrices(BIAS, mc.projectionMatrix).multiply(mc.matrixWorldInverse);
    },
    // something went wrong: the page puts the still picture in its place
    onfail: null, fail(why) { const f = w.onfail; w.onfail = null; if (f) f(why); },
    // she has left: the graphics memory is given back; the shapes stay, and are sent again on the next visit
    rest() { rt.dispose(); group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); },
  };
  try { const n = +localStorage.getItem(KEY) || 0; if (n > 1) step(Math.min(3, n) - 1); } catch (e) { /* private window */ }   // one step better than last time, in case that was a bad moment
  return w;
}
// The same place without its shapes: the camera and the doors, before a still picture of the street (assets/street.webp, in the page's style).
export function flatStreet() {
  const no = () => {};
  return { ...lookout(), flat: true, ratio: 2, group: new T.Group(), unit: UNITS, limit: 0, drag: no, drop: no, turnTo: no, open: no, setLit: no, walkTo: no, rest: no, fail: no, frame(R, scene, cam, figure) { cam.position.set(0, EYE, DIST); cam.rotation.set(0, 0, 0); cam.updateMatrixWorld(); if (figure) figure.visible = true; } };
}
// The street on its own, for as long as she is still arriving: a picture of it in el, until something else is put there.
export function alone(w, el) {
  let R; try { R = new T.WebGLRenderer({ antialias: true }); } catch (e) { return null; }
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(), cv = R.domElement; R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); scene.add(w.group); w.group.visible = true; el.append(cv); let last = performance.now();
  const f = now => { if (!cv.isConnected || w.group.parent !== scene) { cv.remove(); R.dispose(); return; } requestAnimationFrame(f); if (now - last < 30 || document.hidden) return; const dt = Math.min(.1, (now - last) / 1000), W = el.clientWidth, H = el.clientHeight; last = now; if (!W || !H) return; if (cv.clientWidth !== W || cv.clientHeight !== H || !cv.dataset.on) { R.setSize(W, H); cv.dataset.on = 1; } w.fit(cam, W, H); w.frame(R, scene, cam, null, dt); R.render(scene, cam); }; requestAnimationFrame(f); return cam;
}
const BIAS = new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
