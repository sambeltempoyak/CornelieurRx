// The promenade in front of the jog, in three dimensions and drawn in code (screens/jog.js). It lies on a canvas of its own over the lower
// part of the run: the paving with its true perspective, a few big things close to the camera, and the animals.
// Metres. The camera looks along -z from (0, EYE, 0); the path she runs on is at z = -DEPTH, where one metre is PPM of the run's units.
//   Speed: every thing is one mesh and one draw, its light worked out per point in a small shader; nothing is built during a run (warm()),
//   nothing is loaded but the animals' shapes (assets/jog/pets.bin, made by tools/jog/pets.mjs), and fur is the same skin drawn a few times.
//   A phone that falls behind gets fewer pixels, then no fur, then the drawn promenade of before.
import * as T from '../../vendor/three/three.module.min.js';

export const PPM = 44, RISE = 175, DEPTH = 9;           // RISE: how far the horizon lies above the edge of the promenade, in units
const EYE = RISE / PPM, SHELLS = 7;
export const depthAt = dy => DEPTH * RISE / (RISE + dy);   // how far away the ground is that is seen dy units below the edge
export const zoomAt = z => DEPTH / z;                      // how much larger things are there than on the path
// The farthest forward a thing of this height may stand without rising above the edge, where she runs
const deepest = h => DEPTH * (EYE - h) / EYE;
const V = (x, y, z) => new T.Vector3(x, y, z), TAU = Math.PI * 2;
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const dice = seed => { let a = seed * 7919 + 13; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; };

/* ---------- light, the same for everything: warm from the right, violet from the sky on the left ---------- */
const LIGHT = `uniform vec3 tint; uniform float na, sun; const vec3 S = vec3(.707, .606, .364);
  vec3 lit(vec3 c, vec3 n, float ao){ float d = max(0., dot(n, S)), up = .5 + .5 * n.y; vec3 a = mix(vec3(.50,.42,.52), vec3(.70,.66,.80), up) * ao; a += vec3(.16,.09,.05) * max(0., n.x) * ao; return c * (a + vec3(.54,.43,.27) * d * sun * (.35 + .65 * ao)); }
  vec3 wash(vec3 c){ return mix(c, tint, na); }
  float h1(vec3 p){ return fract(sin(dot(p, vec3(41.3, 289.1, 113.5))) * 43758.5453); }`;
const thing = U => new T.ShaderMaterial({ uniforms: U, side: T.DoubleSide,
  vertexShader: `attribute vec4 paint; attribute vec2 grain; varying vec3 vN, vC, vL; varying float vK, vA; uniform float time;
    void main(){ vC = paint.rgb; vK = grain.x; vA = grain.y; vL = position; vec3 p = position; if (vK > 3.5) p += vec3(1., 0., .5) * sin(time * 1.9 + position.x * 5. + position.y * 3.) * .03 * max(0., position.y - .5); vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(p, 1.); }`,
  fragmentShader: `precision highp float; varying vec3 vN, vC, vL; varying float vK, vA; ${LIGHT}
    void main(){ vec3 c = vC, n = normalize(vN); if (!gl_FrontFacing) n = -n;
      if (vK > .5 && vK < 1.5) { vec3 q = vL * vec3(3., 46., 46.); float g = sin(q.y + q.z + sin(vL.x * 5. + vL.z * 9.) * 1.8) * .5 + .5; c *= .90 + .16 * g * g; c *= .97 + .06 * h1(floor(vL * 90.)); }
      c = lit(c, n, vA); if (vK > 1.5 && vK < 2.5) c += vec3(.30, .26, .20) * pow(max(0., dot(n, normalize(vec3(.5, .8, .6)))), 24.) * sun;
      if (vK > 2.5 && vK < 3.5) c = vC * (.75 + .4 * sun); gl_FragColor = vec4(wash(c), 1.); }` });
const SHADE = `gl_FragColor = vec4(mix(vec3(.33,.24,.47), tint * .5, na), (.17 + .21 * sun) * smoothstep(1.7, .1, vD));`;
const cast = 'w.x -= w.y * .82; w.z += w.y * .16; vD = max(0., mid - w.x); w.y = .004;';
const once = { transparent: true, depthWrite: false, side: T.DoubleSide, stencilWrite: true, stencilRef: 1, stencilFunc: T.NotEqualStencilFunc, stencilZPass: T.ReplaceStencilOp };   // a shadow over a shadow is no darker
const thingShade = U => new T.ShaderMaterial({ uniforms: { ...U, mid: { value: 0 } }, ...once,
  vertexShader: `varying float vD; uniform float mid; void main(){ vec4 w = modelMatrix * vec4(position, 1.); ${cast} gl_Position = projectionMatrix * viewMatrix * w; }`, fragmentShader: `precision highp float; varying float vD; ${LIGHT} void main(){ ${SHADE} }` });

/* ---------- things, built corner by corner into one mesh each ---------- */
class Build {
  constructor() { this.p = []; this.n = []; this.c = []; this.g = []; this.i = []; this.m = new T.Matrix4(); this.kind = 0; }
  at(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { this.m.makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z); return this; }
  corner(p, n, c, ao) { const q = p.clone().applyMatrix4(this.m), k = n.clone().transformDirection(this.m); this.p.push(q.x, q.y, q.z); this.n.push(k.x, k.y, k.z); this.c.push(...c, 1); this.g.push(this.kind, ao ?? Math.min(1, .6 + q.y * .9)); return this.p.length / 3 - 1; }
  // a block, x0..x1 and so on; tops: the colour of its upper face, shut: also draw the under side
  box(x0, x1, y0, y1, z0, z1, h, { top = null, under = false, ao } = {}) {
    const c = typeof h === 'string' ? rgb(h) : h, t = top ? (typeof top === 'string' ? rgb(top) : top) : c;
    const F = (q, n, k) => { const s = q.map(a => this.corner(V(...a), V(...n), k, ao)); this.i.push(s[0], s[1], s[2], s[0], s[2], s[3]); };
    F([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], c); F([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1], c);
    F([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], c); F([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], c);
    F([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], t); if (under) F([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], c); return this;
  }
  // a round thing: rings of [radius, height, colour]
  turn(rings, seg = 14, ao) {
    const base = this.p.length / 3; rings.forEach(([r, y, h], j) => { const a = rings[Math.max(0, j - 1)], b = rings[Math.min(rings.length - 1, j + 1)], sl = Math.atan2(a[0] - b[0], b[1] - a[1] || 1e-4), c = rgb(h); for (let i = 0; i <= seg; i++) { const t = i / seg * TAU; this.corner(V(Math.cos(t) * r, y, Math.sin(t) * r), V(Math.cos(t) * Math.cos(sl), Math.sin(sl), Math.sin(t) * Math.cos(sl)), c, ao); } });
    for (let j = 0; j + 1 < rings.length; j++) for (let i = 0; i < seg; i++) { const a = base + j * (seg + 1) + i, b = a + seg + 1; this.i.push(a, b, a + 1, a + 1, b, b + 1); } return this;
  }
  leaf(l, w, h, h2) { const a = this.corner(V(0, 0, 0), V(0, 1, 0), rgb(h2)), b = this.corner(V(l * .5, l * .16, w / 2), V(.2, .9, .3), rgb(h)), c = this.corner(V(l * .5, l * .16, -w / 2), V(-.2, .9, -.3), rgb(h)), d = this.corner(V(l, 0, 0), V(.3, .9, 0), rgb(h)); this.i.push(a, b, c, b, d, c); return this; }
  done() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('paint', new T.Float32BufferAttribute(this.c, 4)); g.setAttribute('grain', new T.Float32BufferAttribute(this.g, 2)); g.setIndex(this.i); return g; }
}
const COVERS = ['#A8434C', '#E3B95F', '#4B6EA6', '#EFE6D6', '#5F8A72', '#B08CC4', '#D97B58', '#33475A', '#8C3F6A', '#C9D3D8', '#2F6B62', '#E9A7A0', '#6B4A86', '#D8C49A'];
const THINGS = {
  // second-hand books, as under Waterloo Bridge: a table along the path, two steps of books with their spines to us
  books() {
    const b = new Build(), r = dice(11), L = 1.12, D = .36, Y = .4; b.kind = 1;
    for (const x of [-L + .08, 0, L - .08]) for (const z of [D - .06, -D + .06]) b.at().box(x - .04, x + .04, 0, Y - .08, z - .04, z + .04, z > 0 ? '#7A553D' : '#5A3F30');
    b.box(-L + .08, L - .08, .13, .17, D - .075, D - .045, '#7A553D'); b.box(-L + .02, L - .02, Y - .11, Y, D - .04, D, '#8F6446'); for (let i = 0; i < 3; i++) b.box(-L - .05, L + .05, Y, Y + .035, D + .05 - (i + 1) * .27, D + .046 - i * .27, ['#C2905F', '#B98659', '#AC7B51'][i], { under: true });
    b.box(-L, L, Y + .035, Y + .2, -D - .02, -.06, '#8A6045', { top: '#B0815A' }); b.box(-L - .02, L + .02, Y + .035, Y + .5, -D - .05, -D - .02, '#7E573F', { top: '#B98A5E' });
    for (const s of [-1, 1]) { b.box(s * (L + .005) - .016, s * (L + .005) + .016, Y + .035, Y + .5, -D - .05, -.06, '#96694A', { top: '#C2905F' }); b.box(s * (L + .005) - .016, s * (L + .005) + .016, Y + .035, Y + .23, -.06, .22, '#96694A', { top: '#C2905F' }); }
    b.kind = 2;
    for (const [y, z, q] of [[Y + .2, -.17, 1], [Y + .035, .11, .92]]) { let x = -L + .03; while (x < L - .05) {
      const w = .022 + r() * .034, h = (.17 + r() * .075) * q, c = rgb(COVERS[Math.floor(r() * COVERS.length)]).map(v => Math.min(1, v * (.9 + r() * .2))), gap = r() < .05, lean = r() < .08 ? .16 : 0;
      if (!gap) { b.at(x + w / 2 + lean * .05, y, z, 0, 0, lean).box(-w / 2, w / 2, 0, h, -.08, .08, c, { ao: 1, top: '#D9C7B6' }); if (w > .03) for (const e of [.2, .74]) b.box(-w / 2, w / 2, h * e, h * e + .01, .08, .082, r() < .5 ? '#F3DFA6' : '#F7F0E2', { ao: 1 }); if (w > .042) b.box(-w / 4, w / 4, h * .4, h * .6, .08, .082, '#F7F0E2', { ao: 1 }); }
      x += w + .003 + (gap ? .035 : 0) + lean * .2; } }
    for (const [x, n] of [[-.72, 3], [.62, 2], [.2, 1]]) for (let i = 0; i < n; i++) b.at(x + (i % 2) * .012, Y + .035 + i * .032, .3).box(-.11, .11, 0, .03, -.075, .075, COVERS[(i * 5 + Math.round(x * 10) + 20) % COVERS.length], { ao: 1 });
    // a crate on the ground, and the price, on card
    b.kind = 1; b.at().box(-1.62, -1.24, .02, .3, -.12, -.1, '#8A6045'); b.kind = 2; for (let i = 0; i < 11; i++) b.box(-1.6 + i * .033, -1.572 + i * .033, .05, .28 + r() * .07, -.1, .1, COVERS[(i * 3 + 2) % COVERS.length], { top: '#D9C7B6', ao: 1 });
    b.kind = 1; for (let j = 0; j < 3; j++) b.box(-1.63, -1.23, .02 + j * .08, .085 + j * .08, .1, .12, j % 2 ? '#B78A60' : '#C2936A'); for (const s of [-1.63, -1.25]) b.box(s, s + .02, .02, .27, .12, .13, '#9A7050');
    b.kind = 0; b.at(-.2, Y - .13, D + .004).box(-.15, .15, 0, .15, 0, .006, '#FFF6E8', { ao: 1 }); for (const [x0, x1, y] of [[-.1, .1, .1], [-.08, .06, .065], [-.04, .04, .03]]) b.box(x0, x1, y, y + .015, .006, .009, '#8A3A62', { ao: 1 });
    return b.done();
  },
  // a riverside bench, iron ends and slats, with somebody's scarf
  bench() {
    const b = new Build(), L = .86, IR = '#2F4A45', IR2 = '#46655D'; b.kind = 2;
    for (const x of [-L + .06, 0, L - .06]) { b.at(x, 0, .21, .08).box(-.022, .022, 0, .42, -.022, .022, IR); b.at(x, 0, -.2, -.14).box(-.022, .022, 0, .44, -.022, .022, IR); b.at(x, .4, 0).box(-.022, .022, 0, .035, -.24, .24, IR2); b.at(x, .42, -.23, -.2).box(-.022, .022, 0, .46, -.02, .02, IR); if (x) { b.at(x, .64, -.02).box(-.03, .03, 0, .03, -.27, .24, IR2); b.at(x, .42, .2).box(-.018, .018, 0, .23, -.018, .018, IR); b.at(x, .655, .235, 0, 0, Math.PI / 2).turn([[.0, -.03, IR2], [.036, -.03, IR2], [.036, .03, IR2], [.0, .03, IR2]], 10); } for (const z of [.23, -.24]) b.at(x, 0, z).box(-.035, .035, 0, .025, -.05, .05, IR); }
    b.kind = 1; for (let i = 0; i < 5; i++) b.at(0, .437, .2 - i * .098).box(-L, L, 0, .028, -.041, .041, i % 2 ? '#B77A4A' : '#C2854F', { under: true, ao: 1 });
    for (let i = 0; i < 4; i++) b.at(0, .5 + i * .098, -.232 - i * .021, -.2).box(-L, L, 0, .078, -.013, .013, i % 2 ? '#B27446' : '#BF814D', { under: true, ao: 1 });
    b.kind = 0; const A = '#EE8A84', B = '#F6C9BE'; for (let i = 0; i < 9; i++) { const c = i % 3 === 1 ? B : A; if (i < 5) b.at(.4 + i * .003, .80 - i * .075, -.276 + i * .0155, -.2).box(-.075, .075, 0, .077, .0, .02, c, { ao: 1 }); else b.at(.42, .468, -.17 + (i - 5) * .1, 0, .05).box(-.075, .075, 0, .016, 0, .102, c, { ao: 1 }); } for (let i = 0; i < 7; i++) b.at(.355 + i * .022, .4, .235, .2).box(-.005, .005, 0, .07, 0, .006, A, { ao: 1 });
    return b.done();
  },
  // a pub's table, two pints left in the sun
  pub() {
    const b = new Build(), L = .82, W1 = '#A9764C', W2 = '#BC875A'; b.kind = 1;
    for (const x of [-.56, .56]) { for (const s of [-1, 1]) { b.at(x, 0, s * .62, -s * .52).box(-.045, .045, 0, .84, -.02, .02, '#8C6040'); } b.at(x, .37, 0).box(-.045, .045, 0, .085, -.74, .74, '#94683F'); b.at(x, .66, 0).box(-.045, .045, 0, .08, -.34, .34, '#8C6040'); }
    for (let i = 0; i < 5; i++) b.at(0, .735, -.3 + i * .15).box(-L, L, 0, .036, -.07, .07, i % 2 ? W1 : W2, { under: true, ao: 1 });
    for (const s of [-1, 1]) for (const k of [0, 1]) b.at(0, .455, s * (.6 + k * .14)).box(-L, L, 0, .034, -.064, .064, k ? W2 : W1, { under: true, ao: .92 });
    for (const [x, z, f] of [[-.2, .08, .62], [.16, .2, .86]]) { const y = .771, H = .15; b.kind = 2; b.at(x, y, z).turn([[0, .002, '#C98324'], [.03, .002, '#D8922E'], [.034, H * f * .6, '#EBA93E'], [.038, H * f, '#F3BE58']], 14, 1.1); b.kind = 3; b.turn([[.038, H * f, '#FFF6E2'], [.0385, H * f + .018, '#FFFAF0'], [.03, H * f + .024, '#FFF6E2'], [0, H * f + .024, '#FFFAF0']], 14, 1.1); if (f < .8) b.turn([[.0385, H * f + .018, '#E9E4EC'], [.04, H + .02, '#F6F2F6'], [.037, H + .02, '#DCD6E2']], 14, 1); }
    b.kind = 0; b.at(-.02, .772, -.12, 0, .5).box(-.075, .075, 0, .02, -.05, .05, '#8A5CC0', { top: '#A98BE0', ao: 1 }); b.at(.42, .772, 0, 0, -.3).box(-.05, .05, 0, .004, -.05, .05, '#F6E7D6', { ao: 1 }); return b.done();
  },
  // the same lead planter, a little longer and with bare soil: the healing plants she has found stand in this one (src/ui/herb-art.js)
  planter() {
    const b = new Build(), P = '#7C8894', P2 = '#94A0AA'; b.kind = 2;
    b.at(0, 0, 0).box(-.46, .46, .04, .42, -.24, .24, P); b.box(-.48, .48, 0, .06, -.26, .26, '#6B7682'); for (let i = 0; i < 5; i++) b.at(-.352 + i * .176, .1, .24).box(-.066, .066, 0, .24, 0, .012, P2);
    b.at().box(-.49, .49, .4, .46, .225, .27, P2); b.box(-.49, .49, .4, .46, -.27, -.225, P2); for (const s of [-1, 1]) b.box(s < 0 ? -.49 : .445, s < 0 ? -.445 : .49, .4, .46, -.225, .225, P2);
    b.kind = 0; b.at().box(-.445, .445, .4, .44, -.225, .225, '#5A4238', { ao: 1 });
    return b.done();
  },
  // foxgloves in a lead planter: digitalis, before it was a tablet
  foxglove() {
    const b = new Build(), r = dice(5), P = '#7C8894', P2 = '#94A0AA'; b.kind = 2;
    b.at(0, 0, 0).box(-.4, .4, .04, .42, -.24, .24, P); b.box(-.43, .43, .4, .46, -.27, .27, P2); b.box(-.42, .42, 0, .06, -.26, .26, '#6B7682'); for (let i = 0; i < 4; i++) b.at(-.3 + i * .2, .1, .24).box(-.075, .075, 0, .24, 0, .012, P2);
    b.kind = 0; b.at().box(-.4, .4, .4, .445, -.24, .24, '#4A3A34'); b.kind = 4;
    for (let i = 0; i < 46; i++) b.at(-.36 + r() * .72, .44, -.2 + r() * .4, 0, r() * TAU, .35 + r() * .6).leaf(.17 + r() * .12, .085, ['#6E9A6A', '#86AE78', '#5C8A66'][i % 3], '#3F6A50');
    const S = [[-.28, .06, .86, 0], [-.12, -.1, 1.02, 1], [.03, .1, .92, 2], [.19, -.06, 1.08, 0], [.31, .09, .8, 1]], C = [['#D879A8', '#F3BCD2'], ['#9A72CC', '#D3BCEC'], ['#F2E6EA', '#FFFFFF']];
    for (const [x, z, h, k] of S) { b.at(x, .42, z).turn([[.011, 0, '#5C8A5C'], [.008, h * .7, '#7FA86E'], [.003, h, '#A9C48A']], 5, 1); const n = 17; for (let i = 0; i < n; i++) { const t = i / n, y = h * (.36 + .6 * t), s = 1.12 - .8 * t, a = i * 2.4; b.at(x + Math.cos(a) * .012, .42 + y, z + Math.sin(a) * .012, 0, -a, -1.05 - .35 * (1 - t)); b.turn([[.004, 0, C[k][0]], [.017 * s, .022 * s, C[k][0]], [.022 * s, .055 * s, C[k][0]], [.031 * s, .074 * s, C[k][1]], [.018 * s, .066 * s, '#7A3A66']], 7, 1); } }
    for (let i = 0; i < 40; i++) { const x = -.4 + r() * .8, h = .1 + r() * .1, z = (i % 2 ? .17 : -.17) + (r() - .5) * .1; b.at(x, .44, z, (r() - .5) * .4, 0, (r() - .5) * .4).box(-.003, .003, 0, h, -.003, .003, '#7F9A78'); b.box(-.011, .011, h, h + .055, -.011, .011, i % 4 ? '#8E7BD0' : '#A995E2', { ao: 1 }); }
    return b.done();
  },
};
const FINE = { cat: 190, sitcat: 190, tabby: 190, moonrabbit: 190, owl: 190, highlander: 85, swan: 110, llama: 80, trooper: 110, unicorn: 120, bear: 95 };   // how fine the coat is
const HEIGHT = { books: .86, bench: .9, pub: .9, foxglove: 1.35, planter: 1.35, husky: .86, corgi: .62, spaniel: .7, cat: .5, sitcat: .4, tabby: .5, highlander: 1.2, sled: .76, owl: .36, swan: 1.05, llama: 1.7, trooper: 1.72, macaque: .5, bear: .8, unicorn: 1.45, moonrabbit: .48 };

/* ---------- the paving ---------- */
const paving = U => new T.ShaderMaterial({ uniforms: U, depthWrite: false, depthTest: false,
  vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
  fragmentShader: `precision highp float; varying vec2 vP; uniform float scroll, wide; ${LIGHT}
    float h2(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); } float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1,0)), f.x), mix(h2(i + vec2(0,1)), h2(i + vec2(1,1)), f.x), f.y); }
    void main(){ float z = -vP.y, x = vP.x + scroll, t = clamp((${DEPTH}. - z) / 4.6, 0., 1.);
      vec2 g = vec2(x / .92, z / .56); float row = floor(g.y); g.x += h2(vec2(row, 3.)) * 1.; vec2 id = vec2(floor(g.x), row), f = abs(fract(g) - .5), w = fwidth(g); w.x = min(w.x, .2);
      float j = max(smoothstep(.5 - .011 - w.x, .5 - .004, f.x), smoothstep(.5 - .018 - w.y, .5 - .006, f.y)); float b = h2(id);
      vec3 c = mix(vec3(.925,.880,.820), vec3(.805,.735,.690), t); c *= .965 + .055 * b; c = mix(c, c * vec3(1.012, .992, .975), step(.72, b)); c *= .985 + .03 * ns(vec2(x, z) * 26.);
      c = mix(c, c * vec3(.70, .64, .70), j * .5);
      float side = vP.x / wide; c *= mix(vec3(.93,.90,.99), vec3(1.035,1.0,.955), smoothstep(-1., 1., side));               // violet on the left, warm on the right
      float d = smoothstep(.50, .72, ns(vec2(x * .8 + z * .3, z * 1.5)) * .65 + ns(vec2(x * 2.7, z * 4.1)) * .35); c = mix(c, c * vec3(.80, .75, .88), d * .55 * sun);     // the planes' shade
      vec2 q = vec2(x, z) / vec2(1.15, .8), qi = floor(q); float k = h2(qi + 7.); if (k > .66) { vec2 o = (fract(q) - .5 - (vec2(h2(qi + 1.), h2(qi + 2.)) - .5) * .6) * vec2(1.15, .8); float a = k * 40.; o = mat2(cos(a), -sin(a), sin(a), cos(a)) * o; float l = length(o * vec2(1., 1.9)) + .012 * sin(atan(o.y, o.x) * 5.); float m = smoothstep(.052, .052 - fwidth(l) * 1.3, l); vec2 sh = o; c = mix(c, mix(vec3(.80,.52,.27), vec3(.88,.68,.36), h2(qi + 5.)) * (.82 + .25 * smoothstep(-.03, .03, o.x)), m * .85); }
      c *= mix(1., .84, smoothstep(.12, 0., ${DEPTH}. - z)); c *= .86 + .14 * sun; gl_FragColor = vec4(wash(c), 1.); }` });

/* ---------- the animals ---------- */
const BONES = 21;
const furMat = (U, fine) => new T.ShaderMaterial({ uniforms: { ...U, bones: { value: Array.from({ length: BONES }, () => new T.Matrix4()) }, fine: { value: fine } }, side: T.DoubleSide,
  vertexShader: `attribute vec3 nn, col; attribute vec2 bi; attribute float bw, fur, shell; uniform mat4 bones[${BONES}]; varying vec3 vN, vC, vP; varying float vS, vA, vG, vF;
    void main(){ vF = fur; vec3 p = position * ${(1 / 20000).toFixed(8)}, n = nn / 127.; float len = max(0., fur) / 2000.; vP = p; vC = col; vS = shell; vG = fur < -.5 ? 1. : 0.;
      vA = clamp(.74 + p.y * .8 + .2 * n.y, .6, 1.); mat4 m = bones[int(bi.x + .5)] * bw + bones[int(bi.y + .5)] * (1. - bw);
      p += (n + vec3(-1.1, -.55, 0.) * shell) * len * shell; vN = normalize(mat3(modelMatrix) * mat3(m) * n); gl_Position = projectionMatrix * viewMatrix * modelMatrix * m * vec4(p, 1.); }`,
  fragmentShader: `precision highp float; varying vec3 vN, vC, vP; varying float vS, vA, vG, vF; uniform float fine; ${LIGHT}
    void main(){ vec3 g = vP * fine; if (vS > 0.) { if (vF < 1.) discard; vec3 i = floor(g); float h = h1(i), d = length(fract(g) - .5); if (h < vS * .92 || d > .80 - vS * .42) discard; }
      vec3 n = normalize(vN), c = vC; if (vG < .5) c *= .90 + .13 * vS + .04 * h1(floor(g * .5)); vec3 w = c; c = lit(c, n, vA) * 1.07; c = mix(c, c * vec3(1.05, 1.05, .98), smoothstep(.75, .95, min(w.r, min(w.g, w.b))));   // white fur stays white in the violet shade
      if (vG > .5) c += vec3(.9) * pow(max(0., dot(n, normalize(vec3(.45, .62, .64)))), 40.); else c += vec3(.20,.13,.10) * pow(1. - abs(n.z), 3.) * max(0., n.x + .35) * sun;
      gl_FragColor = vec4(wash(c), 1.); }` });
const furShade = (U, bones) => new T.ShaderMaterial({ uniforms: { ...U, bones, mid: { value: 0 } }, ...once,
  vertexShader: `attribute vec3 nn; attribute vec2 bi; attribute float bw, fur; uniform mat4 bones[${BONES}]; uniform float mid; varying float vD; void main(){ vec3 p = position * ${(1 / 20000).toFixed(8)} + nn / 127. * max(0., fur) / 3000.; vec4 w = modelMatrix * (bones[int(bi.x + .5)] * bw + bones[int(bi.y + .5)] * (1. - bw)) * vec4(p, 1.); ${cast} gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `precision highp float; varying float vD; ${LIGHT} void main(){ ${SHADE} }` });
function readPets(buf) {
  const n = new DataView(buf).getUint32(0, true), table = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), o = 4 + n, out = {};
  for (const t of table) {
    const A = (Type, at, len) => new Type(buf, o + at, len), at = { position: new T.BufferAttribute(A(Int16Array, t.p, t.n * 3), 3), nn: new T.BufferAttribute(A(Int8Array, t.nn, t.n * 3), 3), col: new T.BufferAttribute(A(Uint8Array, t.c, t.n * 3), 3, true), bi: new T.BufferAttribute(A(Uint8Array, t.b, t.n * 2), 2), bw: new T.BufferAttribute(A(Uint8Array, t.w, t.n), 1, true), fur: new T.BufferAttribute(A(Int8Array, t.f, t.n), 1) }, ix = new T.BufferAttribute(A(Uint16Array, t.ix, t.i), 1);
    const geo = shells => { const g = shells ? new T.InstancedBufferGeometry() : new T.BufferGeometry(); for (const k in at) g.setAttribute(k, at[k]); g.setIndex(ix); if (shells) { g.setAttribute('shell', new T.InstancedBufferAttribute(Float32Array.from({ length: SHELLS }, (_, i) => i / (SHELLS - 1)), 1)); g.instanceCount = SHELLS; } return g; };
    out[t.name] = { ...t, body: geo(true), flat: geo(false) };
  }
  return out;
}
// How each one goes. q(bone, x, y, z) turns a bone from where it rests; a leg turned by +z swings forward. o: { t, v, mode, seed }
const LEGS = [9, 12, 15, 18], CATS = new Set(['cat', 'tabby']), HOPS = new Set(['owl']), ROLLS = new Set(['swan']), CALM = new Set(['llama', 'trooper', 'highlander', 'bear', 'unicorn']);
// On two legs: the owl hops along with its wings half open, the swan rolls from foot to foot like a sailor
function flutter(q, o, pet, t, s, look) {
  const hops = HOPS.has(pet.name), breath = .012 * Math.sin(t * 2.3 + s);
  if (!o.v) { q(0, 0, 0, breath); q(2, 0, look * .3, 0); q(3, .16 * Math.sin(t * .7 + s), look * .8 + .35 * Math.sin(t * .9 + s), .1 * Math.sin(t * 1.3)); q(5, 0, 0, .06 * Math.sin(t * 1.7)); return 0; }
  if (hops) { const f = (t * 2.6 + s) % 1, air = f < .62 ? Math.sin(f / .62 * Math.PI) : 0, crouch = f >= .62 ? Math.sin((f - .62) / .38 * Math.PI) : 0; for (const b of [9, 12]) { q(b, 0, 0, .5 * air - .35 * crouch); q(b + 1, 0, 0, -.7 * air + .5 * crouch); q(b + 2, 0, 0, .1 * air); } q(0, 0, 0, .1 * air - .12 * crouch); q(7, -.75 * air - .1, 0, .2 * air); q(8, .75 * air + .1, 0, .2 * air); q(3, 0, look * .8, -.12 * air + .1 * crouch); q(4, 0, 0, -.2 * air); return air * .085 - crouch * .012; }
  const w = Math.min(11, Math.abs(o.v) / .062 * .55), f = t * w + s; for (const [b, k] of [[9, 0], [12, Math.PI]]) { const c = Math.max(0, Math.cos(f + k)); q(b, 0, 0, .5 * Math.sin(f + k) + .1 * c); q(b + 1, 0, 0, -.75 * c * c); q(b + 2, 0, 0, .5 * c * c); }
  q(0, .1 * Math.sin(f), .08 * Math.sin(f), 0); q(2, -.07 * Math.sin(f), look * .3, .05 * Math.sin(2 * f)); q(3, -.04 * Math.sin(f), look * .8, -.05 * Math.sin(2 * f)); q(7, -.05 - .06 * Math.abs(Math.sin(f)), 0, 0); q(8, .05 + .06 * Math.abs(Math.sin(f)), 0, 0); return Math.abs(Math.sin(f)) * .012;
}
function gait(q, o, pet) {
  const t = o.t, s = o.seed * 9, small = CATS.has(pet.name), leg = pet.joints[9] ? pet.joints[9][1] - pet.joints[11][1] + .04 : 1, look = o.look || 0, wagT = pet.name === 'husky' ? .5 : CALM.has(pet.name) ? .3 : 1; let up = 0;
  if (o.move === 'fly') { q(7, -.75 * Math.sin(t * TAU) - .15, 0, 0); q(8, .75 * Math.sin(t * TAU) + .15, 0, 0); q(0, 0, 0, .3); q(3, 0, look, -.2); q(9, 0, 0, -1); q(12, 0, 0, -1); return Math.sin(t * TAU + 1.2) * .03; }
  if (pet.toy) { q(0, .03 * Math.sin(t * 2.2), .05 * Math.sin(t * 1.1), 0); return 0; }
  if (pet.name === 'pigeon') { const f = t * TAU, bob = Math.sin(2 * f); for (const [b, k] of [[9, 0], [12, Math.PI]]) { const c = Math.max(0, Math.cos(f + k)); q(b, 0, 0, .55 * Math.sin(f + k)); q(b + 1, 0, 0, -.8 * c * c); q(b + 2, 0, 0, .5 * c * c); } q(0, .05 * Math.sin(f), 0, .02 * bob); q(2, 0, look * .3, .22 * bob - .06); q(3, 0, look * .8, -.22 * bob + .04); return Math.abs(Math.sin(f)) * .006; }
  if (HOPS.has(pet.name) || ROLLS.has(pet.name)) return flutter(q, o, pet, t, s, look);
  // A rabbit goes by leaps: the hind legs push both at once, the forelegs reach out, the ears lie back in the air
  if (pet.name === 'moonrabbit' && o.v) { const f = (t * 2.2 + s) % 1, air = f < .6 ? Math.sin(f / .6 * Math.PI) : 0, rise = f < .6 ? Math.cos(f / .6 * Math.PI) : 0, crouch = f >= .6 ? Math.sin((f - .6) / .4 * Math.PI) : 0; for (const b of [9, 12]) { q(b, 0, 0, .75 * air - .2 * crouch + (b === 9 ? .08 : 0)); q(b + 1, 0, 0, -.5 * air); q(b + 2, 0, 0, .1 * air); } for (const b of [15, 18]) { q(b, 0, 0, -.75 * rise * (f < .6) + .55 * crouch); q(b + 1, 0, 0, -.5 * crouch + .15 * air); q(b + 2, 0, 0, .45 * crouch - .5 * air * (rise > 0)); }
    q(0, 0, 0, .3 * rise * (f < .6) - .04 * crouch); q(2, 0, look * .3, -.1 * rise * (f < .6)); q(3, 0, look * .7, -.14 * rise * (f < .6) + .05 * crouch); q(7, 0, 0, .55 * air + .1); q(8, 0, 0, .45 * air + .05); q(4, 0, 0, .2 * air); return air * .1 - crouch * .012; }
  if (o.v) {
    const v = Math.abs(o.v), run = !small && v > 1.2, A = run ? .52 : .4, w = Math.min(15, v / (A * leg) * (run ? .82 : 1)), f = t * w + s, off = run ? [0, Math.PI, Math.PI, 0] : [Math.PI * .5, Math.PI * 1.5, 0, Math.PI];
    LEGS.forEach((b, i) => { const p = f + off[i], sw = Math.max(0, Math.cos(p)), back = i > 1, B = run ? 1.15 : .8; q(b, 0, 0, A * Math.sin(p) * (back ? 1.05 : 1) + (back ? .16 : .1) * sw); q(b + 1, 0, 0, -B * sw * sw * (back ? .75 : 1) + (back ? .12 : 0) * (1 - sw)); q(b + 2, 0, 0, (back ? .55 : -.55) * B * sw * sw); });
    up = run ? Math.abs(Math.sin(f)) * .02 : Math.sin(2 * f) * .004; const bob = Math.sin(2 * f);
    q(0, .02 * Math.sin(f), .035 * Math.sin(f), .012 * bob); q(1, -.02 * Math.sin(f), -.06 * Math.sin(f), -.018 * bob); q(2, 0, look * .45, .03 * bob - .05); q(3, 0, look * .75, -.045 * bob + .02); q(7, 0, 0, run ? -.12 * bob - .05 : 0); q(8, 0, 0, run ? -.12 * bob - .05 : 0);
    q(4, .1 * wagT * Math.sin(f), .28 * wagT * Math.sin(f * (1)), .03 * bob); q(5, .12 * wagT * Math.sin(f - .6), .24 * wagT * Math.sin(f * (1) - .7), 0); q(6, .1 * Math.sin(f - 1.2), .26 * wagT * Math.sin(f * (1) - 1.4), small ? .2 * Math.sin(f) : 0);
  } else if (pet.name === 'sitcat') {
    const pet2 = o.happy || 0, slow = Math.sin(t + s) * (1 - pet2);
    q(0, 0, 0, .012 * Math.sin(t * 2)); q(1, 0, 0, .012 * Math.sin(t * 2 + .5)); q(2, .08 * slow + pet2 * .16 * Math.sin(t * 3.2), look * .5, pet2 * .10); q(3, .1 * slow + pet2 * .28 * Math.sin(t * 3.2 - .4), look * .8 + .18 * Math.sin(t + s) * (1 - pet2), .04 * slow + pet2 * .2);
    const flick = 0; q(7, flick * .3 * Math.sin(t * 30), 0, 0); q(6, 0, .3 * Math.sin(t * 2 + s), 0); q(5, 0, .12 * Math.sin(t * 2 + s - .8), 0);
  } else {   // stands and looks about, glad of company
    const wag = small ? .25 * Math.sin(t * 1.6) : .55 * Math.sin(t * 13);
    q(1, 0, 0, 0); q(2, 0, look * .5, .05); q(3, .1, look * .9, .06); q(4, 0, wag * wagT, .1); q(5, 0, wag * wagT * .8, 0); q(6, 0, wag * wagT * .7, 0); q(0, 0, wag * .05, 0);
  }
  return up;
}
function pose(pet, bones, o) {
  const N = pet.joints.length, turn = Array.from({ length: N }, () => null), E = new T.Euler(), M = pose.m ||= Array.from({ length: BONES }, () => new T.Matrix4()), R = pose.r ||= new T.Matrix4(), B = pose.b ||= new T.Matrix4();
  const up = gait((b, x, y, z) => { if (b < N) turn[b] = [x, y, z]; }, o, pet);
  // a child's bone comes after its parent in the list
  for (let i = 0; i < N; i++) { const j = pet.joints[i], p = pet.parent[i], a = p < 0 ? [0, 0, 0] : pet.joints[p], q = turn[i]; if (q) R.makeRotationFromEuler(E.set(q[0], q[1], q[2], 'YZX')); else R.identity(); R.setPosition(j[0] - a[0], j[1] - a[1] + (p < 0 ? up : 0), j[2] - a[2]); if (p < 0) M[i].copy(R); else M[i].multiplyMatrices(M[p], R); bones[i].multiplyMatrices(M[i], B.makeTranslation(-j[0], -j[1], -j[2])); }
}

/* ---------- the promenade itself ---------- */
let made = null;
// how long one round of steps takes at this speed, so the pictures close without a jump
export function round(pet, v) { if (HOPS.has(pet.name)) return 1 / 2.6; if (pet.name === 'moonrabbit') return 1 / 2.2; if (pet.name === 'pigeon') return 1; if (ROLLS.has(pet.name)) return TAU / Math.min(11, v / .062 * .55); const small = CATS.has(pet.name), leg = pet.joints[9][1] - pet.joints[11][1] + .04, run = !small && v > 1.2; return TAU / Math.min(15, v / ((run ? .52 : .4) * leg) * (run ? .82 : 1)); }
// Everything it needs, once; the animals' shapes come from a file of their own.
export function warmFore() { return made ||= make().catch(e => { console.warn('promenade:', e.message); return null; }); }
async function make() {
  const buf = await fetch(new URL('./shapes/pets.bin', import.meta.url)).then(r => { if (!r.ok) throw new Error('no animals'); return r.arrayBuffer(); });
  const rest = () => new Promise(r => (window.requestIdleCallback || setTimeout)(r, window.requestIdleCallback ? { timeout: 400 } : 30));
  const pets = readPets(buf), geo = {}; for (const k in THINGS) { await rest(); geo[k] = THINGS[k](); }
  await rest(); const cv = document.createElement('canvas'); cv.className = 'jogfore';
  const R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true, stencil: true, powerPreference: 'low-power' }), scene = new T.Scene(), cam = new T.PerspectiveCamera(); R.outputColorSpace = T.LinearSRGBColorSpace; R.setClearColor(0, 0); cam.position.set(0, EYE, 0);
  const U = { time: { value: 0 }, scroll: { value: 0 }, wide: { value: 3 }, tint: { value: V(1, 1, 1) }, na: { value: 0 }, sun: { value: 1 } };
  const mat = thing(U), floor = new T.BufferGeometry(); floor.setAttribute('position', new T.Float32BufferAttribute([-30, 0, -DEPTH, 30, 0, -DEPTH, 30, 0, -1.6, -30, 0, -1.6], 3)); floor.setIndex([0, 2, 1, 0, 3, 2]);
  const add = (g, m, order) => { const o = new T.Mesh(g, m); o.frustumCulled = false; o.renderOrder = order; o.matrixAutoUpdate = false; o.visible = false; scene.add(o); return o; };
  const pave = add(floor, paving(U), 0); pave.visible = true; pave.material.side = T.DoubleSide;
  const pool = {}; let level = 0; try { level = Math.min(2, +localStorage.getItem('crx-jog') || 0); } catch (e) { /* private window */ }
  function piece(kind) {
    if (pets[kind]) { const m = furMat(U, FINE[kind] || (pets[kind].toy ? 120 : 135)); return { pet: pets[kind], bones: m.uniforms.bones.value, body: add(pets[kind].body, m, 2), shade: add(pets[kind].flat, furShade(U, m.uniforms.bones), 1) }; }
    if (geo[kind]) return { body: add(geo[kind], mat, 2), shade: add(geo[kind], thingShade(U), 1) };
    return null;
  }
  // a statue is a drawing on a board; its picture arrives with it
  const board = new T.PlaneGeometry(1, 1); board.translate(0, .5, 0);
  const statue = canvas => { const t = new T.CanvasTexture(canvas); t.colorSpace = T.NoColorSpace; t.generateMipmaps = false; t.minFilter = T.LinearFilter; return { tex: t, body: add(board, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, map: { value: t } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.); }', fragmentShader: `precision highp float; varying vec2 vU; uniform sampler2D map; ${LIGHT} void main(){ vec4 c = texture2D(map, vU); gl_FragColor = vec4(wash(c.rgb), c.a); }` }), 3) }; };
  const hs = new T.Shape(); hs.moveTo(0, -.5); hs.bezierCurveTo(-1, .1, -.5, .75, 0, .3); hs.bezierCurveTo(.5, .75, 1, .1, 0, -.5); const heartG = new T.ShapeGeometry(hs, 8), hearts = [0, 1, 2].map(() => add(heartG, new T.MeshBasicMaterial({ color: new T.Color(.93, .44, .60), transparent: true, depthTest: false }), 4));
  let W = 0, H = 0, edge = 0, sc = 1, up = 74, lastCam = NaN, dprNow = 1; const E = new T.Euler(), M = new T.Matrix4();
  // rows are counted down from the horizon, RISE above the edge; the picture runs from `up` above the edge to the foot of the screen
  const lens = c => { const n = .5, u = n / (PPM * DEPTH); cam.projectionMatrix.makePerspective(-W / 2 * u, W / 2 * u, (c + up - RISE) * u, (c - RISE - (H - edge)) * u, n, 40); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); };
  const fore = {
    el: cv, HEIGHT, kinds: Object.keys(THINGS), pets: Object.keys(pets),
    size(w, h, e, scale, dpr) { W = w; H = h; edge = e; sc = scale; dprNow = dpr; lastCam = NaN; const px = Math.round((H - edge + up) * sc); Object.assign(cv.style, { top: `${Math.round((edge - up) * sc)}px`, height: `${px}px` }); R.setPixelRatio(level ? 1 : dpr); R.setSize(Math.round(W * sc), px, false); U.wide.value = W / 2 / PPM * .75; },
    // list: { kind, x, z, yaw, y, v, mode, seed, look, happy, statue: canvas }; x in metres from the middle of the screen
    draw(list, s) {
      U.time.value = s.t; U.scroll.value = s.scroll; U.na.value = s.na; U.sun.value = s.sun; const c = s.tint; U.tint.value.set(c[0] / 255, c[1] / 255, c[2] / 255); if (s.cam !== lastCam) lens(lastCam = s.cam);
      for (const k in pool) for (const p of pool[k]) { p.used = false; p.body.visible = false; if (p.shade) p.shade.visible = false; } for (const h of hearts) h.visible = false;
      for (const o of list) {
        const key = o.statue ? 'statue ' + o.key : o.kind, P = pool[key] ||= []; let p = P.find(a => !a.used); if (!p) { p = o.statue ? statue(o.statue) : piece(o.kind); if (!p) continue; P.push(p); } p.used = true; p.body.visible = true;
        if (o.statue) { const z = zoomAt(o.z), k = o.zoom / z / PPM; p.body.matrix.makeScale(o.w * k, o.h * k, 1).setPosition(o.x, -o.sink * k, -o.z); p.body.matrixWorld.copy(p.body.matrix); continue; }
        M.makeRotationFromEuler(E.set(0, o.yaw || 0, 0)).setPosition(o.x, o.y || 0, -o.z);
        p.body.matrix.copy(M); p.shade.matrix.copy(M); p.shade.visible = true; p.shade.material.uniforms.mid.value = o.x; if (p.pet) { pose(p.pet, p.bones, { t: s.t, v: o.v || 0, seed: o.seed || 0, look: o.look || 0, happy: o.happy || 0, move: o.move }); p.pet.body.instanceCount = level > 1 ? 1 : SHELLS; }
        if (o.hearts != null) hearts.forEach((h, i) => { const a = o.hearts - .35 - i * .45; if (a < 0 || a > 1.3) return; h.visible = true; const r = .075 * Math.min(1, a * 6); h.matrix.makeScale(r, r, r).setPosition(o.x - .1 + i * .12 + Math.sin(a * 5 + i) * .05, .46 + a * .5, -o.z); h.material.opacity = Math.min(1, (1.3 - a) * 2); });
      }
      R.clear(); R.render(scene, cam);
    },
    // draw one of each once, unseen, so no phone stops to think when the first dog comes round
    warm() { if (!W) this.size(260, 560, 367, .5, 1); this.draw([...Object.keys(THINGS), ...Object.keys(pets), 'sitcat'].map((kind, i) => ({ kind, x: 0, z: 6, v: i % 2 })), { t: 0, scroll: 0, na: 0, sun: 1, tint: [255, 255, 255], cam: 0 }); },
    forget() { for (const k in pool) if (k.startsWith('statue')) { for (const p of pool[k]) { p.tex.dispose(); p.body.material.dispose(); scene.remove(p.body); } delete pool[k]; } },   // the screen changed: statues are painted again
    // the run says it cannot keep up: true while there is still something to give
    ease() { level++; try { localStorage.setItem('crx-jog', Math.min(2, level)); } catch (e) { /* private window */ } if (level > 2) { this.lost = true; return false; } this.size(W, H, edge, sc, dprNow); return true; },
    deepest, depthAt, zoomAt, shapes: pets, bare() { pave.material.visible = false; for (const k in pool) for (const p of pool[k]) if (p.shade) p.shade.material.visible = false; },
  };
  cv.addEventListener('webglcontextlost', () => { fore.lost = true; });
  // more animals, once the run is under way: a file as tools/jog/pets.mjs writes them, or a soft toy (ui/plush-jog.js)
  fore.join = buf => { for (const [k, p] of Object.entries(readPets(buf))) { pets[k] ||= p; if (!fore.pets.includes(k)) fore.pets.push(k); } };
  fore.joinToy = (kind, t) => { if (!pets[kind]) { const at = k => new T.BufferAttribute(t[k], t[k].length / t.n), g = shells => { const q = shells ? new T.InstancedBufferGeometry() : new T.BufferGeometry(); for (const [k, norm] of [['position'], ['nn'], ['col', 1], ['bi'], ['bw', 1], ['fur']]) { const a = at(k); a.normalized = !!norm; q.setAttribute(k, a); } q.setIndex(new T.BufferAttribute(t.index, 1)); if (shells) { q.setAttribute('shell', new T.InstancedBufferAttribute(Float32Array.from({ length: SHELLS }, (_, i) => i / (SHELLS - 1)), 1)); q.instanceCount = SHELLS; } return q; }; pets[kind] = { name: kind, toy: 1, joints: [[0, 0, 0]], parent: [-1], body: g(true), flat: g(false) }; HEIGHT[kind] = t.height; } };
  return fore;
}
