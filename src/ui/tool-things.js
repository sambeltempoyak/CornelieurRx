// The tools of the pharmacy, one for every ten puzzle boards she clears (content/tools.js). Each is built here from simple shapes, in metres, as the
// things she is awarded are (ui/award-things.js): she holds it between her palms (w: how wide there), and its picture on the shelf is a photograph
// of the same thing (assets/tools, made by tools/tools/pictures.cjs). So a tool that is changed here needs a new picture, under a new name.
import { kitOf } from './award-things.js';

const { T, stuff, put, wire, board, group, page, words, GOLD, SILVER } = kitOf;
const PI = Math.PI, SANS = '"Inter", system-ui, Arial, sans-serif', SERIF = '"Fraunces", Georgia, serif';

/* stuffs */
const brass = (c = GOLD) => stuff(c, { metal: .9 }), copper = () => stuff('#D98A5C', { metal: .88 }), steel = (c = SILVER) => stuff(c, { metal: .85 }), iron = () => stuff('#4C4A55', { metal: .45 });
const wood = (c = '#8A5637') => stuff(c), glass = (c = '#CFE6E8', a = .30) => stuff(c, { metal: .85, alpha: a }), wet = (c, a = 1) => stuff(c, { metal: .22, alpha: a }), clay = c => stuff(c, { metal: .10 });

/* shapes that come back */
// an outline may be written from the top or from the foot; its outer side always looks out
const outward = l => { let a = 0; const c = [...l, [0, l.at(-1)[1]], [0, l[0][1]]]; c.forEach(([x, y], i) => { const [u, v] = c[(i + 1) % c.length]; a += x * v - u * y; }); return a < 0 ? [...l].reverse() : l; };
const turned = (l, n) => kitOf.turned(outward(l), n), edged = (l, n) => kitOf.edged(outward(l), n);
const box = (w, h, d, m, x = 0, y = 0, z = 0, r = .004) => put(board(w, h, d, Math.min(r, w * .4, h * .4), Math.min(.002, d * .3)), m, x, y, z);
const rod = (r, h, m, x = 0, y = 0, z = 0, rx = 0, rz = 0, n = 24) => put(new T.CylinderGeometry(r, r, h, n), m, x, y, z, rx, 0, rz);
const ball = (r, m, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => { const o = put(new T.SphereGeometry(r, 24, 18), m, x, y, z); o.scale.set(sx, sy, sz); return o; };
const ring = (r, t, m, x = 0, y = 0, z = 0, rx = PI / 2) => put(new T.TorusGeometry(r, t, 10, 44), m, x, y, z, rx);
const lathe = (pts, m, x = 0, y = 0, z = 0) => put(turned(pts, 44), m, x, y, z), sharp = (pts, m, x = 0, y = 0, z = 0, n = 40) => put(edged(pts, n), m, x, y, z);
const flat = (w, h, map, x = 0, y = 0, z = 0, o = {}) => put(new T.PlaneGeometry(w, h), stuff('#ffffff', { map, ...o }), x, y, z);
const at = (o, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; };
const pill = (r, m, x, y, z) => ball(r, m, x, y, z, 1, .92, 1);
const tablet = (r, h, m, x, y, z, rx = 0, rz = 0) => { const o = put(edged([[0, h * .62], [r * .7, h * .56], [r, h * .3], [r, -h * .3], [r * .7, -h * .56], [0, -h * .62]], 28), m, x, y, z); o.rotation.set(rx, 0, rz); return o; };
// a needle's dial or a small screen: what is written on it
const fill = (x, w, h, c) => { x.fillStyle = c; x.fillRect(0, 0, w, h); };
const peaks = (x, w, h, list, base, col, thick = 4) => { x.strokeStyle = col; x.lineWidth = thick; x.lineJoin = 'round'; x.beginPath(); for (let i = 0; i <= 200; i++) { const u = i / 200; let y = 0; for (const [at_, high, wide] of list) y += high * Math.exp(-(((u - at_) / wide) ** 2)); x.lineTo(w * (.06 + .88 * u), h * (base - y)); } x.stroke(); };

export const TOOL = {
  // stone, with its wooden pestle and a few leaves in it
  mortar() {
    const s = clay('#CFC5B5'), leaf = (x, z, a, c) => { const o = ball(.017, stuff(c), x, .046, z, 1, .22, .45); o.rotation.set(.4, a, .5); return o; };
    return { w: .165, up: .01, mesh: group(
      lathe([[0, -.078], [.046, -.078], [.052, -.072], [.046, -.060], [.050, -.046], [.066, -.010], [.074, .030], [.079, .050], [.078, .057], [.070, .056], [.066, .036], [.056, .004], [.034, -.020], [0, -.026]], s),
      ball(.056, stuff('#5E7F57'), 0, .012, 0, 1, .34, 1), leaf(-.026, .022, .4, '#7FA673'), leaf(.012, .036, 2.0, '#6B9460'), leaf(-.014, -.020, 3.4, '#8DB37F'), leaf(-.040, -.004, 5.2, '#6B9460'),
      put(turned([[0, -.080], [.013, -.076], [.019, -.060], [.018, -.044], [.010, -.026], [.0085, .040], [.0105, .058], [.013, .070], [.008, .081], [0, .083]], 28), wood('#A06B43'), .036, .072, .004, .12, 0, -.58)) };
  },

  // two pans on a level beam, as they have hung since Egypt
  balance() {
    const b = brass(), c = brass('#C99A45'), pan = (s, y) => group(lathe([[0, -.012], [.022, -.009], [.036, .002], [.0385, .008], [.037, .009], [.033, .003], [.020, -.006], [0, -.009]], b, s * .092, y), ...[0, 1, 2].map(i => { const u = i / 3 * 2 * PI + .5; return put(wire([[s * .092, .094, 0], [s * .092 + .036 * Math.cos(u), y + .008, .036 * Math.sin(u)]], .0008, 2), c); }));
    return { w: .175, up: .012, mesh: group(
      sharp([[0, -.078], [.056, -.078], [.058, -.092], [.064, -.096], [.064, -.106], [0, -.106]], wood('#6E4230')), lathe([[0, -.078], [.026, -.078], [.020, -.070], [.008, -.060], [.0065, -.010], [.0095, 0], [.0065, .010], [.0058, .076], [.010, .086], [.005, .098], [.008, .108], [0, .116]], b),
      put(wire([[-.092, .094, 0], [-.055, .101, 0], [0, .092, 0], [.055, .101, 0], [.092, .094, 0]], .0034, 40), b), put(new T.ConeGeometry(.0035, .052, 12), c, 0, .064, .010, PI), ball(.006, c, 0, .093, .006),
      ball(.0045, c, -.092, .094, 0), ball(.0045, c, .092, .094, 0), pan(-1, -.020), pan(1, -.020), ball(.024, stuff('#F4EBDD'), -.092, -.019, 0, 1, .55, 1), sharp([[0, .020], [.005, .020], [.005, .015], [.0025, .013], [.010, .011], [.010, 0], [0, 0]], b, .092, -.028)) };
  },

  // a pot that stands in warm water, never on the fire
  waterbath() {
    const c = copper(), p = clay('#F2E8D8'), h = s => put(wire([[s * .073, .004, -.016], [s * .094, .010, -.014], [s * .099, .012, 0], [s * .094, .010, .014], [s * .073, .004, .016]], .0036, 30), brass());
    return { w: .185, mesh: group(
      lathe([[0, -.052], [.060, -.052], [.072, -.044], [.076, -.020], [.077, .024], [.081, .030], [.079, .034], [.072, .030], [.070, -.020], [0, -.040]], c), h(1), h(-1), rod(.0705, .003, wet('#9CC9D6'), 0, .014, 0),
      lathe([[0, -.020], [.044, -.018], [.047, .010], [.048, .048], [.053, .054], [.051, .058], [.044, .054], [.042, .020], [0, .020]], p), rod(.0435, .003, wet('#F0C86E'), 0, .044, 0), put(wire([[.048, .050, 0], [.085, .062, .004], [.128, .082, .008]], .0048, 24), wood('#7A4A33')),
      put(turned([[0, -.060], [.010, -.056], [.012, -.044], [.004, -.032], [.0035, .040], [.006, .050], [0, .054]], 18), wood('#A06B43'), -.016, .086, .004, .16, 0, .42),
      ...[0, 1, 2].map(i => { const u = i / 3 * 2 * PI + PI / 6; return put(wire([[.060 * Math.cos(u), -.050, .060 * Math.sin(u)], [.070 * Math.cos(u), -.080, .070 * Math.sin(u)], [.080 * Math.cos(u), -.100, .080 * Math.sin(u)]], .0038, 12), iron()); }),
      put(new T.ConeGeometry(.012, .034, 16), stuff('#F6B45E'), 0, -.074, 0), put(new T.ConeGeometry(.006, .020, 12), stuff('#FFF0B8'), 0, -.078, .009), sharp([[0, -.090], [.026, -.090], [.028, -.100], [0, -.100]], iron())) };
  },

  // the belly, the head and the long beak
  alembic() {
    const c = copper(), b = brass();
    return { w: .150, up: .006, mesh: at(group(
      lathe([[0, -.098], [.038, -.098], [.056, -.084], [.067, -.050], [.064, -.016], [.044, .010], [.030, .020], [.029, .034], [0, .034]], c), ring(.0305, .0035, b, 0, .026, 0), ring(.0665, .0016, b, 0, -.046, 0),
      lathe([[.029, .030], [.036, .036], [.050, .056], [.047, .082], [.028, .100], [.010, .106], [.010, .114], [.013, .120], [.008, .128], [0, .130]], c),
      put(wire([[.030, .076, 0], [.074, .080, 0], [.112, .050, 0], [.137, -.012, 0], [.143, -.040, 0]], .0088, 50), c), put(wire([[.137, -.012, 0], [.143, -.040, 0], [.145, -.050, 0]], .0070, 14), b),
      lathe([[0, -.098], [.022, -.098], [.030, -.088], [.031, -.070], [.020, -.056], [.012, -.048], [.012, -.034], [.015, -.031]], glass('#CFE6E8', .34), .146), ball(.026, wet('#EFB7BE', .92), .146, -.081, 0, 1, .55, 1)), -.034) };
  },

  // white glaze, painted, waisted so that a hand can take it from between the others
  drugjar() {
    const paint = page(1024, 512, (x, w, h) => {
      fill(x, w, h, '#F7F1E4'); const B = '#2F4E8C', Y = '#D9A03A', G = '#5E8B62';
      const band = (y, t, c) => { x.fillStyle = c; x.fillRect(0, y, w, t); };
      for (const y of [52, 118, 372, 440]) band(y, 9, B); band(66, 46, '#E9C874'); band(388, 46, '#E9C874');
      x.fillStyle = B; for (let i = 0; i < 32; i++) for (const y of [89, 411]) { x.beginPath(); x.ellipse(16 + i * 32, y, 10, 15, 0, 0, 2 * PI); x.fill(); }
      for (let k = 0; k < 2; k++) { const cx = 256 + k * 512; x.save(); x.translate(cx, 246);      // on both sides: a wreath and a label
        for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { x.save(); x.translate(s * (118 + 34 * Math.sin(i * .5)), -92 + i * 23); x.rotate(s * (.9 - i * .16)); x.fillStyle = i % 2 ? G : B; x.beginPath(); x.ellipse(0, 0, 26, 9, 0, 0, 2 * PI); x.fill(); x.fillStyle = Y; x.beginPath(); x.arc(s * -24, 6, 6, 0, 2 * PI); x.fill(); x.restore(); }
        x.fillStyle = '#FFFDF6'; x.strokeStyle = B; x.lineWidth = 5; x.beginPath(); x.roundRect(-104, -36, 208, 72, 16); x.fill(); x.stroke(); words(x, 'ROSA', 0, 3, 48, B, { track: 8, most: 180 }); x.restore(); }
    });
    const jar = turned([[.040, -.100], [.050, -.096], [.055, -.082], [.050, -.062], [.043, -.020], [.043, .020], [.049, .052], [.052, .066], [.044, .078], [.038, .084]], 56);
    return { w: .108, mesh: group(put(jar, stuff('#ffffff', { map: paint, metal: .12 }), 0, 0, 0, 0, -PI / 2), sharp([[0, -.100], [.041, -.100], [.041, -.104], [0, -.104]], clay('#EADFCB')),
      lathe([[0, .108], [.030, .107], [.043, .101], [.046, .090], [.049, .076], [.052, .070]], stuff('#E8D2A6')), put(wire([[.047, .084, 0], [0, .084, .047], [-.047, .084, 0], [0, .084, -.047]], .0022, 60, true), stuff('#B5564E')), put(wire([[.004, .084, .048], [.016, .072, .056], [.020, .052, .058]], .0015, 14), stuff('#B5564E')), put(wire([[-.002, .084, .048], [-.010, .070, .056], [-.006, .056, .057]], .0015, 14), stuff('#B5564E'))) };
  },

  // brass, with a mirror to catch the light
  microscope() {
    const b = brass(), d = brass('#C2923C'), k = iron();
    const tube = at(group(rod(.0155, .096, b), sharp([[0, .072], [.018, .072], [.020, .064], [.020, .058], [.0155, .054], [.0155, .046], [0, .046]], d), ring(.0162, .0022, d, 0, .010, 0), ring(.0162, .0022, d, 0, -.030, 0), sharp([[.0155, -.046], [.012, -.050], [.0095, -.062], [.0095, -.072], [.006, -.080], [0, -.080]], d)), 0, .072, .022);
    return { w: .118, up: .012, mesh: at(group(tube,
      sharp([[0, -.092], [.050, -.092], [.054, -.098], [.054, -.106], [0, -.106]], k), put(wire([[0, -.092, -.030], [0, -.060, -.034], [0, -.010, -.034], [0, .040, -.026], [0, .082, -.004]], .0082, 40), b), box(.022, .040, .040, b, 0, .080, .0),
      box(.082, .078, .006, k, 0, -.022, .018).rotateX(PI / 2), box(.020, .050, .0015, stuff('#E6F2F4'), 0, -.0175, .020).rotateX(PI / 2), ball(.0045, stuff('#7FA673'), 0, -.016, .020, 1, .3, 1), box(.030, .008, .003, d, -.022, -.015, .020), box(.030, .008, .003, d, .022, -.015, .020),
      rod(.011, .052, d, 0, .046, -.024, 0, PI / 2), rod(.0145, .010, b, .030, .046, -.024, 0, PI / 2), rod(.0145, .010, b, -.030, .046, -.024, 0, PI / 2),
      at(group(rod(.022, .005, d), rod(.0195, .006, steel('#F2F7FB'), 0, .001, 0)), 0, -.062, .014, .62), put(wire([[-.023, -.062, .014], [-.024, -.078, -.004], [0, -.088, -.012]], .002, 14), d)), 0, 0, -.004, 0, -.55) };
  },

  // delftware for rolling and cutting, with the strokes that make every pill the same
  pilltile() {
    const s = new T.Shape(), W = .098, H = .118, c = .034; s.moveTo(-W + c, -H); s.lineTo(W - c, -H); s.lineTo(W, -H + c); s.lineTo(W, H - c); s.lineTo(W - c, H); s.lineTo(-W + c, H); s.lineTo(-W, H - c); s.lineTo(-W, -H + c); s.closePath();
    const g = kitOf.slab(s, .012, .003), f = new T.ShapeGeometry(s, 4), p = f.attributes.position, uv = f.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + W) / (2 * W), (p.getY(i) + H) / (2 * H));
    const paint = page(640, 772, (x, w, h) => {
      const q = x.createLinearGradient(w, 0, 0, h); q.addColorStop(0, '#FCF8EE'); q.addColorStop(1, '#EFE6D6'); x.fillStyle = q; x.fillRect(0, 0, w, h); const B = '#33569A';
      const eight = (m, t) => { const a = 222 * (1 - m / 420); x.strokeStyle = B; x.lineWidth = t; x.beginPath(); x.moveTo(a, m); x.lineTo(w - a, m); x.lineTo(w - m, a); x.lineTo(w - m, h - a); x.lineTo(w - a, h - m); x.lineTo(a, h - m); x.lineTo(m, h - a); x.lineTo(m, a); x.closePath(); x.stroke(); }; eight(26, 7); eight(44, 2.5);
      x.fillStyle = B; const M = (cx, cy, r) => { x.beginPath(); x.moveTo(cx - r, cy - r * .2); x.lineTo(cx + r, cy - r * .2); x.quadraticCurveTo(cx + r * .8, cy + r * .7, cx + r * .3, cy + r * .8); x.lineTo(cx + r * .52, cy + r); x.lineTo(cx - r * .52, cy + r); x.lineTo(cx - r * .3, cy + r * .8); x.quadraticCurveTo(cx - r * .8, cy + r * .7, cx - r, cy - r * .2); x.fill(); x.save(); x.translate(cx + r * .3, cy - r * .3); x.rotate(.6); x.beginPath(); x.roundRect(-r * .1, -r * .9, r * .2, r * 1.1, r * .1); x.fill(); x.restore(); }; M(w / 2, 250, 66);
      for (const k of [-1, 1]) for (let i = 0; i < 11; i++) { const u = PI / 2 + k * (.34 + i * .235), px = w / 2 + 148 * Math.cos(u), py = 250 + 140 * Math.sin(u); x.save(); x.translate(px, py); x.rotate(u + k * 1.15); x.beginPath(); x.ellipse(0, 0, 24, 8.5, 0, 0, 2 * PI); x.fill(); x.restore(); }
      x.lineWidth = 4; for (let i = 0; i <= 12; i++) { const X = 104 + i * 36, L = i % 6 === 0 ? 54 : i % 3 === 0 ? 40 : 26; x.beginPath(); x.moveTo(X, 640 - L); x.lineTo(X, 640); x.stroke(); } x.beginPath(); x.moveTo(104, 640); x.lineTo(536, 640); x.stroke(); words(x, '6', 320, 560, 34, B); words(x, '12', 536, 560, 34, B);
    });
    const m = stuff('#DCC9A6'), roll = put(wire([[-.056, -.034, .014], [.004, -.032, .014], [.030, -.034, .014]], .0052, 24), m), pills = [[.044, -.034], [.056, -.030], [.064, -.041], [.052, -.046]].map(([x, y]) => pill(.0062, m, x, y, .0155));
    const spat = at(group(box(.013, .086, .0022, stuff('#C4CCD2', { metal: .45 }), 0, .046, 0, .006), rod(.0032, .014, steel(), 0, .000, 0), put(turned([[0, -.062], [.006, -.060], [.0072, -.044], [.0052, -.022], [.0062, -.006], [0, -.004]], 16), wood('#5B3527'))), .060, .038, .017, 0, 0, -.42);
    return { w: .200, tip: -.16, mesh: group(new T.Mesh(g, clay('#EFE6D6')), put(f, stuff('#ffffff', { map: paint, metal: .14 }), 0, 0, .0064), roll, ...pills, spat) };
  },

  // a block of brass weights, each in its own hole, and the flat ones with the old signs
  weights() {
    const b = brass(), w = wood('#6E4230'), one = (r, x, z, h) => group(sharp([[0, h], [r * .82, h], [r, h - .002], [r, 0], [0, 0]], b, x, .002, z, 32), lathe([[0, h + r * 1.35], [r * .36, h + r * 1.2], [r * .42, h + r * .9], [r * .20, h + r * .55], [r * .22, h]], b, x, .002, z));
    const signs = ['℥', 'ʒ', '℈'], tag = (s, i) => group(at(group(box(.030, .030, .003, b, 0, 0, 0, .003), flat(.026, .026, page(128, 128, (x, q) => { fill(x, q, q, '#EBC66E'); x.strokeStyle = '#7A5522'; x.lineWidth = 4; x.strokeRect(8, 8, 112, 112); words(x, s, 64, 68, 84, '#5A3A14', { font: 'Georgia, "DejaVu Sans", serif', weight: 700 }); }), 0, 0, .0018, { metal: .4 })), -.050 + i * .050, -.028, .0475));
    return { w: .195, up: .010, mesh: group(box(.200, .060, .088, w, 0, -.030, 0, .006), box(.186, .003, .076, stuff('#4B2A38'), 0, .0008, 0, .002), one(.021, -.066, -.002, .038), one(.0165, -.022, -.004, .030), one(.013, .015, -.004, .024), one(.010, .044, -.004, .019), one(.0075, .067, -.004, .014), one(.0055, .084, -.004, .011),
      ...signs.map(tag), put(wire([[.040, .026, .030], [.062, .010, .034], [.070, .008, .036]], .0014, 10), steel()), put(wire([[.036, .026, .036], [.060, .010, .037], [.070, .008, .036]], .0014, 10), steel())) };
  },

  // two rows of brass furrows: a roll goes in, a row of pills comes out
  pillmachine() {
    const w = wood('#8F5836'), dk = wood('#6A3F2A'), b = brass(), N = 13, fur = (y, z, up) => Array.from({ length: N }, (_, i) => rod(.0052, .052, b, -.066 + i * .011, y, z, PI / 2, 0, 12));
    const top = at(group(box(.168, .016, .058, w, 0, .010, 0, .004), ...fur(0, 0), ...[-1, 1].map(s => put(turned([[0, -.032], [.0085, -.030], [.0105, -.010], [.0075, .010], [.0060, .024], [0, .026]], 20), dk, s * .108, .010, 0, 0, 0, s * PI / 2))), .004, .060, -.018, .10, -.12);
    const m = stuff('#D9C29B');
    return { w: .200, up: .006, tip: .22, mesh: group(box(.200, .018, .150, w, 0, -.030, 0, .005), box(.200, .024, .008, w, 0, -.014, .072, .003), box(.008, .024, .150, w, -.097, -.014, 0, .003), box(.008, .024, .150, w, .097, -.014, 0, .003), box(.160, .010, .058, dk, 0, -.018, -.026, .003), ...fur(-.012, -.026), top,
      put(wire([[-.070, -.0055, -.022], [0, -.0055, -.024], [.056, -.0055, -.021]], .0050, 20), m), ...Array.from({ length: 11 }, (_, i) => pill(.0062, m, -.072 + (i * 37 % 100) / 100 * .144, -.0145, .020 + (i * 61 % 100) / 100 * .038))) };
  },

  // powder below, spirit above; what the plant gives falls drop by drop
  percolator() {
    const k = iron(), g = glass('#DCEEF0', .26), am = wet('#B8722E');
    return { w: .135, up: .010, mesh: group(sharp([[0, -.108], [.060, -.108], [.060, -.116], [0, -.116]], wood('#6E4230')), rod(.0042, .240, k, -.050, .004, -.020), ring(.034, .0026, k, 0, .034, 0), put(wire([[-.050, .034, -.020], [-.030, .034, -.012]], .0030, 6), k), ball(.0068, brass(), -.050, .034, -.020),
      sharp([[0, .090], [.0300, .090], [.0315, .066], [0, .066]], wet('#E8CF9A', .55)), sharp([[0, .066], [.0305, .066], [.0275, .026], [0, .026]], stuff('#7D8F55')), sharp([[0, .026], [.0275, .026], [.0180, -.010], [0, -.010]], stuff('#8E6B3C')), sharp([[0, -.010], [.018, -.010], [.008, -.022], [0, -.022]], stuff('#F3EBDD')),
      lathe([[.037, .114], [.0345, .110], [.0335, .086], [.0310, .030], [.0205, -.012], [.0085, -.026], [.0055, -.036], [.0050, -.056]], g), box(.020, .006, .006, brass(), 0, -.036, .004), ball(.0034, am, 0, -.066, 0, 1, 1.35, 1),
      lathe([[0, -.107], [.034, -.107], [.038, -.100], [.030, -.080], [.013, -.066], [.011, -.052], [.014, -.050]], g), sharp([[0, -.090], [.033, -.090], [.036, -.100], [.033, -.106], [0, -.106]], am)) };
  },

  // turn the wheel, and powder becomes a tablet
  tabletpress() {
    const k = stuff('#3E5B57', { metal: .30 }), d = iron(), s = steel(), g = brass(), t = stuff('#FBF6EC');
    const wheel = at(group(ring(.050, .0055, k, 0, 0, 0, 0), ...[0, 1, 2, 3, 4].map(i => { const u = i / 5 * 2 * PI + .3; return put(wire([[.008 * Math.cos(u), .008 * Math.sin(u), 0], [.026 * Math.cos(u + .22), .026 * Math.sin(u + .22), 0], [.048 * Math.cos(u), .048 * Math.sin(u), 0]], .0036, 12), k); }), rod(.011, .016, g, 0, 0, 0, PI / 2), rod(.0050, .030, wood('#A06B43'), .036, .034, .018, PI / 2)), .058, .048, .006, 0, .62);
    return { w: .150, up: .012, mesh: at(group(box(.130, .018, .092, d, 0, -.096, 0, .006), box(.024, .110, .030, k, -.036, -.034, -.010, .004), box(.084, .026, .034, k, 0, .026, -.008, .008), box(.062, .016, .046, k, .002, -.052, .004, .004), rod(.009, .046, s, .004, -.002, .002), rod(.013, .012, g, .004, .018, .002), rod(.0052, .020, s, .004, -.032, .002), sharp([[0, -.040], [.018, -.040], [.018, -.046], [0, -.046]], s, .004, 0, .002),
      sharp([[.030, .098], [.032, .096], [.012, .050], [.010, .040], [.0, .040]], g, -.034, .010, .0), ball(.022, t, -.034, .098, 0, 1, .35, 1), rod(.0070, .060, d, .034, .038, .000, 0, PI / 2), wheel, box(.052, .006, .030, g, .020, -.082, .050, .003), ...[[.004, .050, 0], [.020, .053, .2], [.034, .048, 0], [.012, .060, .1], [.028, .061, 0]].map(([x, z, r]) => tablet(.0072, .0055, t, x, -.0755, z, r))), 0, 0, 0, 0, -.28) };
  },

  // a plate of holes, a cap for every body
  capsules() {
    const s = steel(), r = stuff('#C8605C', { metal: .18 }), c = stuff('#FBF3E6', { metal: .18 }), half = (m, y, flip) => put(turned(flip ? [[0, -.030], [.0062, -.0285], [.0100, -.022], [.0102, 0], [0, 0]] : [[0, .026], [.0066, .0245], [.0106, .018], [.0108, 0], [0, 0]], 26), m, 0, y, 0);
    const cap = (x, z, open) => at(group(half(c, 0, true), open ? group(rod(.0098, .002, stuff('#EFC36A'), 0, .001, 0)) : half(r, -.004, false)), x, .010, z);
    const list = []; for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) list.push(cap(-.070 + i * .028, -.034 + j * .034, j === 2 && i > 2));
    const lone = at(group(half(c, -.004, true), half(r, .012, false)), .052, .062, .050, .5, .2, -1.05);
    return { w: .200, up: .010, tip: .34, mesh: group(box(.186, .112, .008, s, 0, .004, 0, .006).rotateX(-PI / 2), ...list, box(.186, .112, .008, s, 0, -.044, 0, .006).rotateX(-PI / 2), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => rod(.0044, .070, brass(), x * .085, -.030, z * .048)), lone, ball(.0036, stuff('#EFC36A'), .024, .060, .056), ball(.0028, stuff('#EFC36A'), .032, .052, .058), ball(.0030, stuff('#EFC36A'), .030, .066, .052)) };
  },

  // glass and silver, for a dose under the skin
  syringe() {
    const s = steel('#E4E8EC'), g = glass('#D6ECF0', .28);
    return { w: .185, tip: .1, mesh: group(at(group(
      rod(.0150, .092, wet('#F3D9A2', .55), 0, -.012, 0), put(new T.CylinderGeometry(.0185, .0185, .112, 36, 1, true), g), ...[-3, -2, -1, 0, 1, 2, 3].map(i => box(i % 3 ? .008 : .013, .0011, .0008, stuff('#3E3A4A'), .002, -.010 + i * .012, .0186, .0002)),
      sharp([[0, -.054], [.0205, -.054], [.0205, -.062], [.014, -.068], [.0075, -.072], [.0070, -.084], [0, -.084]], s), rod(.0014, .062, s, 0, -.114, 0, 0, 0, 10), sharp([[0, .066], [.0205, .066], [.0205, .054], [0, .054]], s), rod(.0036, .070, s, 0, .080, 0), sharp([[0, .040], [.0165, .040], [.0165, .030], [0, .030]], stuff('#6B4A3A')), ring(.0145, .0032, s, 0, .128, 0, 0), ring(.0110, .0026, s, .031, .060, 0, 0), ring(.0110, .0026, s, -.031, .060, 0, 0)), 0, .014, .012, 0, 0, -1.02), ) };
  },

  // six inches of glass that a pocket could hold
  thermometer() {
    const iv = page(150, 640, (x, w, h) => { const q = x.createLinearGradient(w, 0, 0, 0); q.addColorStop(0, '#FBF4E4'); q.addColorStop(1, '#E9DCC2'); x.fillStyle = q; x.fillRect(0, 0, w, h); x.strokeStyle = '#3A2E36'; for (let i = 0; i <= 40; i++) { const y = 60 + i * 11.4, l = i % 5 ? 14 : 26; x.lineWidth = i % 5 ? 2 : 3.4; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(75 + s * 20, y); x.lineTo(75 + s * (20 + l), y); x.stroke(); } } [110, 105, 100, 95, 90].forEach((n, i) => words(x, String(n), 26, 60 + i * 114, 20, '#3A2E36', { font: SANS })); x.fillStyle = '#C8605C'; x.beginPath(); x.moveTo(128, 60 + 128); x.lineTo(146, 60 + 118); x.lineTo(146, 60 + 138); x.fill(); });
    const m = steel('#D7DCE2');
    return { w: .105, up: .012, mesh: group(box(.062, .236, .012, wood('#5B3527'), 0, .006, 0, .010), flat(.050, .213, iv, 0, .006, .0068), rod(.0036, .150, m, 0, -.014, .0115, 0, 0, 14), put(new T.CylinderGeometry(.0052, .0052, .196, 20, 1, true), glass('#E6F3F5', .34), 0, .016, .0118), ball(.0052, glass('#E6F3F5', .4), 0, .114, .0118), ball(.0082, m, 0, -.090, .0125, 1, 1.25, 1),
      box(.034, .007, .006, brass(), 0, .074, .012, .002), box(.034, .007, .006, brass(), 0, -.064, .012, .002), ring(.0080, .0022, brass(), 0, .131, 0, 0)) };
  },

  // steam under pressure, and nothing living comes out of it
  autoclave() {
    const c = copper(), b = brass(), k = iron(), nut = u => group(rod(.0036, .030, b, .068 * Math.cos(u), .036, .068 * Math.sin(u)), at(group(box(.020, .006, .006, b, 0, 0, 0, .002), ball(.0052, b)), .068 * Math.cos(u), .052, .068 * Math.sin(u), 0, -u));
    const dial = page(200, 200, (x, w) => { x.fillStyle = '#FFFBF0'; x.beginPath(); x.arc(100, 100, 99, 0, 2 * PI); x.fill(); x.strokeStyle = '#3A2E36'; x.lineWidth = 6; for (let i = 0; i <= 8; i++) { const u = PI * .75 + i / 8 * PI * 1.5; x.beginPath(); x.moveTo(100 + 72 * Math.cos(u), 100 + 72 * Math.sin(u)); x.lineTo(100 + 88 * Math.cos(u), 100 + 88 * Math.sin(u)); x.stroke(); } x.strokeStyle = '#C8605C'; x.lineWidth = 9; x.lineCap = 'round'; x.beginPath(); x.moveTo(100, 100); x.lineTo(100 + 62 * Math.cos(-.6), 100 + 62 * Math.sin(-.6)); x.stroke(); });
    return { w: .150, up: .008, mesh: group(sharp([[0, .030], [.062, .030], [.062, -.070], [.058, -.076], [0, -.076]], c, 0, 0, 0, 52), sharp([[.060, .040], [.076, .040], [.078, .036], [.078, .026], [.060, .026]], b, 0, 0, 0, 52), ring(.0628, .0020, b, 0, -.048, 0), lathe([[.062, .040], [.056, .056], [.038, .070], [.014, .076], [0, .077]], c), ...[0, 1, 2, 3, 4, 5].map(i => nut(i / 6 * 2 * PI + .5)),
      rod(.0042, .022, b, .016, .084, .006), at(group(rod(.0200, .009, b, 0, 0, 0, PI / 2, 0, 36), put(new T.CircleGeometry(.0170, 36), stuff('#ffffff', { map: dial }), 0, 0, .005)), .016, .108, .008), rod(.0040, .020, b, -.026, .078, 0), ball(.0075, k, -.026, .092, 0), put(wire([[-.026, .084, 0], [-.044, .088, .004], [-.056, .092, .006]], .0022, 10), b),
      ...[0, 1, 2].map(i => { const u = i / 3 * 2 * PI + PI / 2; return put(wire([[.052 * Math.cos(u), -.068, .052 * Math.sin(u)], [.064 * Math.cos(u), -.092, .064 * Math.sin(u)], [.072 * Math.cos(u), -.108, .072 * Math.sin(u)]], .0042, 12), k); }), rod(.0036, .018, b, 0, -.052, .070, PI / 2), box(.018, .005, .004, b, 0, -.052, .080, .001)) };
  },

  // ribs under the fingers: a warning in the dark
  poisonbottle() {
    const n = 6, rib = 30, prof = [[.040, -.098], [.043, -.092], [.043, .030], [.036, .048], [.017, .062], [.0155, .084], [.0215, .088], [.0215, .096], [.016, .098]], gr = stuff('#2B55A8', { metal: .62, alpha: .90 });
    const six = (r, u) => { const a = 2 * PI / n, m = ((u % a) + a) % a - a / 2; return r * .90 / Math.cos(m); };
    const g = new T.LatheGeometry(prof.map(([r, y]) => new T.Vector2(r, y)), 144), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z), u = Math.atan2(z, x), body = y < .031 && r > .03; if (!body) continue; const a = 2 * PI / n, side = Math.floor((((u % (2 * PI)) + 2 * PI) % (2 * PI)) / a), front = side === 1, R = six(r, u) + (front ? 0 : .0014 * Math.cos(u * rib)); p.setX(i, x / r * R); p.setZ(i, z / r * R); } g.computeVertexNormals();
    const lab = page(260, 340, (x, w, h) => { fill(x, w, h, '#F8EBCF'); x.strokeStyle = '#B5432F'; x.lineWidth = 8; x.strokeRect(12, 12, w - 24, h - 24); words(x, 'POISON', w / 2, 78, 54, '#B5432F', { font: SANS, weight: 800, most: 210 }); x.lineWidth = 3; x.beginPath(); x.moveTo(40, 122); x.lineTo(w - 40, 122); x.stroke(); words(x, 'Not to be', w / 2, 180, 42, '#3A2E36', { most: 200 }); words(x, 'taken', w / 2, 230, 42, '#3A2E36'); x.strokeStyle = '#9A8C86'; for (let i = 0; i < 2; i++) { x.beginPath(); x.moveTo(50, 278 + i * 20); x.lineTo(w - 50, 278 + i * 20); x.stroke(); } });
    return { w: .098, up: .008, mesh: group(at(group(put(g, gr)), 0, 0, 0, 0, 0), flat(.036, .047, lab, 0, -.026, .0402), sharp([[0, .098], [.015, .098], [.015, .102], [.020, .106], [.022, .116], [.019, .126], [0, .130]], gr), ring(.0165, .0014, stuff('#B5564E'), 0, .080, 0)) };
  },

  // one dose, closed in the flame
  ampoules() {
    const g = glass('#E2F1F3', .26), one = (x, c, tall = 1) => group(sharp([[0, .012 * tall], [.0118, .012 * tall], [.0118, -.066], [.009, -.071], [0, -.071]], wet(c, .95), x), lathe([[0, -.074], [.0100, -.073], [.0136, -.067], [.0136, .030], [.0120, .042], [.0058, .052], [.0050, .058], [.0082, .066], [.0072, .080], [.0030, .098], [.0012, .108], [0, .110]], g, x), ring(.0054, .0011, stuff('#4D7B90'), x, .056, 0));
    return { w: .165, up: .008, mesh: group(one(-.052, '#E9A24E'), one(-.0175, '#C8605C', .2), one(.0175, '#F0D68A', 1.4), one(.052, '#8FB6D6', .6), box(.160, .024, .046, wood('#8A5637'), 0, -.072, 0, .006), box(.152, .004, .040, wood('#6A3F2A'), 0, -.0595, 0, .003), at(group(rod(.0036, .062, steel(), 0, 0, 0, 0, PI / 2), box(.022, .010, .002, steel('#E3E8EC'), .040, 0, 0, .002)), -.004, -.093, .032)) };
  },

  // a flat glass, a red jelly, and a ring where nothing grows
  petridish() {
    const g = glass('#E2F1F3', .22), jelly = page(512, 512, (x, w) => { const q = x.createRadialGradient(320, 190, 30, 256, 256, 270); q.addColorStop(0, '#F3C77E'); q.addColorStop(1, '#D99A4C'); x.fillStyle = q; x.beginPath(); x.arc(256, 256, 256, 0, 2 * PI); x.fill();
      const rnd = i => ((Math.sin(i * 127.1 + 3.7) * 43758.5453) % 1 + 1) % 1; for (let i = 0; i < 230; i++) { const r = 236 * Math.sqrt(rnd(i)), u = rnd(i + 500) * 2 * PI, X = 256 + r * Math.cos(u), Y = 256 + r * Math.sin(u), d = Math.hypot(X - 330, Y - 300); if (d < 104) continue; x.fillStyle = 'rgba(120,70,30,.25)'; x.beginPath(); x.arc(X - 2, Y + 3, 6 + 7 * rnd(i + 900), 0, 2 * PI); x.fill(); x.fillStyle = '#FFF4D9'; x.beginPath(); x.arc(X, Y, 5 + 7 * rnd(i + 900), 0, 2 * PI); x.fill(); }
      x.fillStyle = '#5E8F86'; x.beginPath(); x.arc(330, 300, 44, 0, 2 * PI); x.fill(); x.fillStyle = '#A9CDBE'; x.beginPath(); x.arc(330, 300, 30, 0, 2 * PI); x.fill(); x.fillStyle = '#F3F8EE'; x.beginPath(); x.arc(334, 296, 13, 0, 2 * PI); x.fill(); });
    const dish = (r, h, m) => sharp([[0, -h / 2], [r, -h / 2], [r, h / 2], [r - .0022, h / 2], [r - .0022, -h / 2 + .002], [0, -h / 2 + .002]], m, 0, 0, 0, 60);
    const low = group(dish(.086, .024, g), rod(.0830, .011, wet('#D99A4C', .96), 0, -.004, 0, 0, 0, 60), put(new T.CircleGeometry(.0828, 60), stuff('#ffffff', { map: jelly, metal: .12 }), 0, .0020, 0, -PI / 2), ring(.0860, .0013, glass('#FFFFFF', .7), 0, .012, 0)), lid = group(dish(.090, .018, glass('#EAF6F8', .16)), ring(.0900, .0015, glass('#FFFFFF', .75), 0, .009, 0), ring(.0900, .0011, glass('#FFFFFF', .6), 0, -.009, 0));
    return { w: .185, tip: .1, mesh: group(at(low, .000, -.014, .012, .98), at(lid, -.030, .038, -.034, .98, 0, .20)) };
  },

  // no light at all: electrons, and magnets for lenses
  electron() {
    const s = steel('#93A7B8'), d = stuff('#4A5866', { metal: .35 }), e = stuff('#E9EDEE', { metal: .12 }), b = brass();
    const scr = page(128, 128, (x, w) => { const q = x.createRadialGradient(64, 60, 4, 64, 64, 64); q.addColorStop(0, '#E8FFD6'); q.addColorStop(.6, '#9BE08A'); q.addColorStop(1, '#3F8B57'); x.fillStyle = q; x.beginPath(); x.arc(64, 64, 64, 0, 2 * PI); x.fill(); x.fillStyle = 'rgba(28,74,48,.75)'; for (const [X, Y, r] of [[46, 52, 13], [80, 44, 10], [74, 82, 14], [40, 86, 8]]) { x.beginPath(); for (let i = 0; i < 6; i++) x.lineTo(X + r * Math.cos(i * PI / 3), Y + r * Math.sin(i * PI / 3)); x.fill(); } });
    return { w: .150, up: .012, mesh: group(box(.160, .046, .100, e, 0, -.092, 0, .008), box(.160, .010, .064, d, 0, -.064, .020, .004), rod(.024, .034, s, 0, -.046, -.006), sharp([[0, .000], [.034, .000], [.036, -.004], [.036, -.026], [.034, -.030], [0, -.030]], s, 0, 0, -.006), rod(.0195, .020, d, 0, .008, -.006), sharp([[0, .044], [.030, .044], [.032, .040], [.032, .020], [.030, .016], [0, .016]], s, 0, 0, -.006), rod(.0165, .018, d, 0, .052, -.006), sharp([[0, .084], [.025, .084], [.027, .080], [.027, .064], [.025, .060], [0, .060]], s, 0, 0, -.006), lathe([[0, .132], [.008, .130], [.013, .118], [.015, .100], [.019, .092], [.019, .084], [0, .084]], e, 0, 0, -.006), put(wire([[0, .130, -.006], [-.018, .142, -.020], [-.056, .110, -.040], [-.066, .000, -.044], [-.062, -.066, -.040]], .0034, 40), iron()),
      ring(.0365, .0014, b, 0, -.015, -.006), ring(.0325, .0014, b, 0, .030, -.006), ring(.0275, .0014, b, 0, .072, -.006), at(group(rod(.0200, .012, d, 0, 0, 0, PI / 2, 0, 36), put(new T.CircleGeometry(.0165, 36), stuff('#ffffff', { map: scr }), 0, 0, .0066)), 0, -.046, .024, -.35), ...[-.054, -.040, .040, .054].map(x => rod(.0052, .008, b, x, -.056, .030)), ...[-.050, -.030, .030, .050].map((x, i) => rod(.0036, .004, stuff(['#C8605C', '#E3B93C', '#6F8F7A', '#4D7B90'][i]), x, -.092, .051, PI / 2))) };
  },

  // a walnut box, a needle, and a bulb of thin glass
  phmeter() {
    const dial = page(420, 250, (x, w, h) => { const q = x.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#FFFBEE'); q.addColorStop(1, '#F0E3C6'); x.fillStyle = q; x.fillRect(0, 0, w, h); const cx = 210, cy = 236, col = ['#C8605C', '#D98A5C', '#E3B93C', '#A9BF6A', '#6F8F7A', '#4D7B90', '#6B5A9A']; for (let i = 0; i < 7; i++) { x.strokeStyle = col[i]; x.lineWidth = 15; x.beginPath(); x.arc(cx, cy, 150, PI * (1.14 + i * .103), PI * (1.14 + (i + 1) * .103)); x.stroke(); } x.strokeStyle = '#3A2E36'; for (let i = 0; i <= 14; i++) { const u = PI * (1.14 + i / 14 * .72); x.lineWidth = i % 2 ? 2 : 4; x.beginPath(); x.moveTo(cx + 162 * Math.cos(u), cy + 162 * Math.sin(u)); x.lineTo(cx + (i % 2 ? 172 : 178) * Math.cos(u), cy + (i % 2 ? 172 : 178) * Math.sin(u)); x.stroke(); if (i % 2 === 0) words(x, String(i), cx + 198 * Math.cos(u), cy + 198 * Math.sin(u), 24, '#3A2E36', { font: SANS }); } words(x, 'pH', cx, 168, 40, '#3A2E36'); x.strokeStyle = '#3A2E36'; x.lineWidth = 5; x.lineCap = 'round'; const n = PI * (1.14 + 2.4 / 14 * .72); x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + 146 * Math.cos(n), cy + 146 * Math.sin(n)); x.stroke(); x.beginPath(); x.arc(cx, cy, 13, 0, 2 * PI); x.fillStyle = '#3A2E36'; x.fill(); });
    const w = wood('#7E4B30'), b = brass(), k = stuff('#2E2A33', { metal: .3 });
    return { w: .178, up: .006, tip: .06, mesh: group(box(.150, .128, .070, w, -.018, -.018, 0, .008), box(.134, .110, .004, k, -.018, -.018, .035, .004), flat(.104, .062, dial, -.018, .004, .0378), ...[-.056, -.018, .020].map(x => group(rod(.0105, .012, k, x, -.054, .042, PI / 2), box(.0024, .016, .003, stuff('#F4E9D4'), x, -.050, .049, .001))), put(wire([[-.060, .046, 0], [-.052, .066, 0], [-.018, .071, 0], [.016, .066, 0], [.024, .046, 0]], .0042, 30), stuff('#5B3527')),
      rod(.0036, .160, steel(), .078, -.008, -.018), box(.036, .008, .010, b, .088, .046, -.004, .002), put(new T.CylinderGeometry(.0062, .0062, .080, 20, 1, true), glass('#E2F1F3', .34), .096, .010, .006), rod(.0018, .078, brass(), .096, .010, .006), ball(.0098, glass('#CFEAF2', .42), .096, -.034, .006), put(wire([[.096, .050, .006], [.090, .080, .002], [.060, .086, -.004], [.034, .066, -.006], [.030, .040, -.004]], .0020, 26), k),
      lathe([[0, -.082], [.022, -.082], [.024, -.078], [.024, -.036], [.026, -.033]], glass('#E2F1F3', .28), .094, 0, .008), rod(.0220, .032, wet('#F3DE8A', .85), .094, -.064, .008)) };
  },

  // ice goes straight to vapour, and the medicine stays behind, dry
  freezedryer() {
    const s = steel(), e = stuff('#DDE5E6', { metal: .12 }), g = glass('#E2F4F8', .20), vial = (x, y, z) => group(rod(.0062, .015, glass('#EEF8FA', .5), x, y, z, 0, 0, 14), rod(.0055, .006, stuff('#FFFFFF'), x, y - .004, z, 0, 0, 14), rod(.0042, .005, stuff('#8E99A2'), x, y + .0095, z, 0, 0, 12));
    const shelf = y => group(rod(.050, .0026, s, 0, y, 0, 0, 0, 48), ...Array.from({ length: 9 }, (_, i) => { const u = i / 9 * 2 * PI + y * 40; return vial(.038 * Math.cos(u), y + .0095, .038 * Math.sin(u)); }), ...[0, 1, 2, 3].map(i => { const u = i / 4 * 2 * PI + y * 40; return vial(.016 * Math.cos(u), y + .0095, .016 * Math.sin(u)); }));
    return { w: .160, up: .010, mesh: group(box(.166, .058, .128, e, 0, -.084, 0, .010), box(.060, .026, .003, stuff('#24424A'), -.036, -.082, .0645, .003), flat(.054, .020, page(270, 100, (x, w, h) => { fill(x, w, h, '#1F3B43'); words(x, '-52°', 82, 54, 56, '#9FE8E0', { font: SANS, weight: 700 }); x.strokeStyle = '#7FD3CB'; x.lineWidth = 5; x.beginPath(); for (let i = 0; i <= 40; i++) x.lineTo(150 + i * 2.6, 26 + 48 * (1 - Math.exp(-i / 9))); x.stroke(); }), -.036, -.082, .0664), ...[.016, .034, .052].map((x, i) => rod(.0052, .005, stuff(['#6F8F7A', '#E3B93C', '#C8605C'][i]), x, -.082, .066, PI / 2)),
      rod(.0640, .008, s, 0, -.050, 0, 0, 0, 52), shelf(-.034), shelf(.000), shelf(.034), rod(.0030, .100, s, 0, .004, 0), put(new T.CylinderGeometry(.0600, .0600, .112, 52, 1, true), g, 0, .010, 0), sharp([[0, .074], [.058, .074], [.0625, .071], [.0625, .064], [0, .064]], s, 0, 0, 0, 52), rod(.0052, .012, brass(), 0, .080, 0), ball(.0088, stuff('#4C4A55', { metal: .4 }), 0, .090, 0)) };
  },

  // mould that used to float in bottles learns to grow in a tank
  fermenter() {
    const s = steel('#9DB1C1'), d = steel('#7F93A4'), b = brass(), m = stuff('#4D7B90', { metal: .3 });
    return { w: .150, up: .010, mesh: group(sharp([[0, .050], [.056, .050], [.056, -.046], [.050, -.062], [.030, -.074], [.010, -.080], [0, -.080]], s, 0, 0, 0, 52), lathe([[.056, .050], [.054, .062], [.040, .074], [.018, .081], [0, .082]], s), ring(.0572, .0030, d, 0, .050, 0), ring(.0566, .0018, d, 0, .010, 0), ring(.0566, .0018, d, 0, -.034, 0),
      rod(.0110, .020, d, 0, .090, 0), rod(.0165, .030, m, 0, .112, 0), sharp([[0, .132], [.014, .132], [.0175, .126], [0, .126]], d), at(group(rod(.0190, .010, b, 0, 0, 0, PI / 2, 0, 36), put(new T.CircleGeometry(.0150, 36), stuff('#ffffff', { map: page(160, 160, (x, w) => { x.fillStyle = '#D9A94E'; x.beginPath(); x.arc(80, 80, 80, 0, 2 * PI); x.fill(); x.fillStyle = '#F6E3A8'; for (let i = 0; i < 26; i++) { const u = i * 2.4, r = 9 * Math.sqrt(i) * 1.5; x.beginPath(); x.arc(80 + r * Math.cos(u), 80 + r * Math.sin(u), 4 + i % 4 * 2, 0, 2 * PI); x.fill(); } }) }), 0, 0, .0056)), .012, .012, .0545, 0, .18),
      put(wire([[.040, .072, .010], [.062, .092, .012], [.082, .076, .010], [.084, .000, .008], [.084, -.060, .008], [.070, -.074, .006], [.020, -.078, .002]], .0044, 60), d), put(wire([[-.036, .074, 0], [-.052, .096, 0], [-.074, .098, 0]], .0036, 20), d), at(group(ring(.0105, .0020, stuff('#C8605C'), 0, 0, 0, 0), rod(.0022, .012, d, 0, 0, -.005, PI / 2)), .084, .022, .016),
      ...[0, 1, 2].map(i => { const u = i / 3 * 2 * PI + PI / 2 + .5; return rod(.0050, .056, d, .044 * Math.cos(u), -.082, .044 * Math.sin(u)); }), rod(.0040, .018, d, 0, -.088, 0), box(.016, .005, .005, b, 0, -.094, .004, .001)) };
  },

  // a crystal in the beam, and the pattern it throws
  xray() {
    const b = brass(), k = iron(), film = page(512, 512, (x, w) => { const q = x.createRadialGradient(256, 256, 20, 256, 256, 256); q.addColorStop(0, '#6E7B86'); q.addColorStop(.35, '#39424C'); q.addColorStop(1, '#20262E'); x.fillStyle = q; x.beginPath(); x.arc(256, 256, 256, 0, 2 * PI); x.fill(); for (let i = -9; i <= 9; i++) for (let j = -9; j <= 9; j++) { const X = 256 + (i + j * .28) * 27, Y = 256 + j * 27, r = Math.hypot(X - 256, Y - 256); if (r > 232 || r < 30) continue; const a = Math.abs(Math.sin(i * 1.9 + j * 2.7) * Math.cos(i * j * .7 + 1)), s = 1.5 + 7.5 * a * (1 - r / 300); x.fillStyle = `rgba(255,244,222,${.35 + .65 * a})`; x.beginPath(); x.arc(X, Y, s, 0, 2 * PI); x.fill(); } x.fillStyle = '#12161B'; x.beginPath(); x.arc(256, 256, 22, 0, 2 * PI); x.fill(); });
    const cry = new T.OctahedronGeometry(.017).toNonIndexed(); cry.computeVertexNormals(); const c = put(cry, stuff('#BFE4F2', { metal: .55 }), 0, .026, .040, .2, .5, 0); c.scale.set(.78, 1.35, .78);
    return { w: .165, up: .010, mesh: group(sharp([[0, -.096], [.074, -.096], [.078, -.102], [.078, -.110], [0, -.110]], k, 0, 0, .004, 52), rod(.0790, .007, b, 0, .030, -.030, PI / 2, 0, 60), put(new T.CircleGeometry(.0740, 60), stuff('#ffffff', { map: film, metal: .1 }), 0, .030, -.0262), box(.012, .060, .008, b, 0, -.072, -.030, .002),
      rod(.0230, .012, b, 0, -.088, .040), rod(.0150, .014, brass('#C2923C'), 0, -.074, .040), at(put(new T.TorusGeometry(.020, .0036, 10, 30, PI), b), 0, -.050, .040, 0, 0, PI), rod(.0062, .020, brass('#C2923C'), 0, -.058, .040), ball(.0060, b, .022, -.050, .040), rod(.0014, .062, steel(), 0, -.024, .040, 0, 0, 10), c, rod(.0050, .020, b, .026, -.074, .040, 0, PI / 2)) };
  },

  // a breath, measured
  inhaler() {
    const b = stuff('#5C93C4', { metal: .14 }), l = stuff('#8FBCE0', { metal: .14 }), s = steel('#DDE2E6');
    const can = group(sharp([[0, .046], [.0165, .046], [.0185, .043], [.0185, -.030], [0, -.030]], s), flat(.027, .040, page(180, 264, (x, w, h) => { fill(x, w, h, '#FBF7EE'); x.fillStyle = '#5C93C4'; x.fillRect(0, 0, w, 54); words(x, 'ONE', w / 2, 116, 46, '#33475A', { font: SANS, weight: 800 }); words(x, 'BREATH', w / 2, 164, 36, '#33475A', { font: SANS, weight: 800, most: 150 }); x.strokeStyle = '#9FB2C2'; x.lineWidth = 4; for (let i = 0; i < 2; i++) { x.beginPath(); x.moveTo(30, 206 + i * 22); x.lineTo(150, 206 + i * 22); x.stroke(); } }), 0, .010, .0187));
    return { w: .120, up: .006, mesh: at(group(sharp([[.0225, .030], [.0240, .028], [.0240, -.052], [.0215, -.062], [0, -.064]], b, 0, 0, 0, 44), at(can, 0, .044, 0), at(group(put(new T.CylinderGeometry(.0165, .0205, .050, 40), b, .030, 0, 0, 0, 0, -PI / 2), sharp([[0, .058], [.0150, .058], [.0170, .054], [.0170, .046], [0, .046]], l).rotateZ(-PI / 2), rod(.0128, .002, stuff('#27465E'), .0585, 0, 0, 0, PI / 2)), .004, -.050, 0, 0, 0, -.20), box(.022, .008, .004, l, 0, -.010, .0235, .002)), -.020, 0, 0, 0, -.42) };
  },

  // the mixture goes in, and comes out one by one
  chromatograph() {
    const e = stuff('#E6EAEA', { metal: .12 }), d = stuff('#47606B', { metal: .2 }), s = steel(), bot = (x, c, k) => group(lathe([[0, .066], [.0135, .066], [.0155, .070], [.0155, .094], [.0110, .102], [.0070, .106], [.0070, .112]], glass(k ? '#C98A4A' : '#DFF0F2', k ? .6 : .3), x, 0, -.012), rod(.0140, .020, wet(c, .9), x, .078, -.012, 0, 0, 24), rod(.0082, .007, stuff('#4D7B90'), x, .115, -.012, 0, 0, 20), put(wire([[x, .118, -.012], [x + .006, .134, -.010], [.052, .128, .010], [.066, .080, .030], [.066, .050, .036]], .0013, 30), stuff('#F6F1E4')));
    const scr = flat(.082, .036, page(410, 180, (x, w, h) => { fill(x, w, h, '#1F3440'); x.strokeStyle = 'rgba(255,255,255,.12)'; x.lineWidth = 2; for (let i = 1; i < 5; i++) { x.beginPath(); x.moveTo(20, i * 34); x.lineTo(390, i * 34); x.stroke(); } peaks(x, w, h, [[.16, .22, .022], [.33, .62, .026], [.50, .34, .024], [.68, .74, .030], [.86, .18, .024]], .88, '#F0C86E', 5); }), -.022, .040, .0472);
    return { w: .158, up: .006, mesh: group(box(.150, .044, .092, e, 0, .040, 0, .006), box(.150, .044, .092, e, 0, -.008, 0, .006), box(.150, .044, .092, e, 0, -.056, 0, .006), box(.156, .006, .096, d, 0, .065, 0, .004), box(.156, .010, .096, d, 0, -.084, 0, .004), scr, ...[-1, 1].map(i => rod(.0060, .006, d, .038 + i * .010, .040, .047, PI / 2)), box(.046, .024, .003, d, -.040, -.008, .0465, .003), ...[0, 1, 2, 3].map(i => rod(.0046, .012, glass('#EAF6F8', .6), -.055 + i * .010, -.008, .050, 0, 0, 12)),
      at(group(rod(.0062, .086, s), rod(.0090, .010, s, 0, .044, 0, 0, 0, 6), rod(.0090, .010, s, 0, -.044, 0, 0, 0, 6), rod(.0067, .016, stuff('#C8605C'), 0, 0, 0)), .060, -.016, .056), box(.070, .018, .003, d, -.022, -.056, .0465, .003), ...[0, 1, 2].map(i => rod(.0032, .003, stuff(['#6F8F7A', '#E3B93C', '#C8605C'][i]), -.046 + i * .012, -.056, .049, PI / 2)), bot(-.052, '#CFE6EE'), bot(-.014, '#F0D68A'), bot(.024, '#D99A6A', true)) };
  },

  // how fast does a tablet let go of its medicine
  dissolution() {
    const e = stuff('#E6EAEA', { metal: .12 }), d = stuff('#4D7B90', { metal: .2 }), s = steel(), t = stuff('#FBF3E6'), ves = (x, k) => group(lathe([[0, -.076], [.012, -.073], [.0195, -.062], [.0215, -.046], [.0215, .006], [.0240, .008]], glass('#EAF6F8', .30), x, 0, .012), lathe([[0, -.072], [.011, -.069], [.0180, -.060], [.0198, -.046], [.0198, -.012], [0, -.012]], wet(['#F6D7A0', '#F2BE7C', '#EDA25C'][k], .55), x, 0, .012), rod(.0022, .090, s, x, .010, .012, 0, 0, 12), box(.026, .010, .0024, s, x, -.040, .012, .002), tablet(.0060 - k * .0012, .0045, t, x + .002, -.0665, .013));
    return { w: .178, up: .008, mesh: group(box(.176, .034, .070, e, 0, .070, -.004, .008), box(.176, .007, .074, d, 0, .051, -.004, .003), flat(.070, .018, page(350, 90, (x, w, h) => { fill(x, w, h, '#1F3B43'); words(x, '37.0°  50 rpm', w / 2, 47, 44, '#9FE8E0', { font: SANS, weight: 700, most: 310 }); }), -.020, .071, .0318), ...[.040, .056].map((x, i) => rod(.0052, .005, stuff(['#6F8F7A', '#C8605C'][i]), x, .071, .032, PI / 2)), ves(-.056, 0), ves(0, 1), ves(.056, 2), box(.176, .006, .062, stuff('#C5D3D6', { metal: .3 }), 0, .004, -.026, .002),
      rod(.0055, .150, s, -.080, -.020, -.034), rod(.0055, .150, s, .080, -.020, -.034), box(.180, .014, .090, d, 0, -.096, 0, .005), box(.168, .074, .004, glass('#CFEAF2', .35), 0, -.046, -.030, .002)) };
  },

  // hands that never tire, over ninety-six small wells
  robot() {
    const e = stuff('#EEF0EE', { metal: .12 }), d = stuff('#4C5A66', { metal: .25 }), o = stuff('#E08A5A', { metal: .12 }), s = steel(), col = ['#C8605C', '#E3B93C', '#6F8F7A', '#4D7B90', '#8B78B0', '#F3E6D2'];
    const wells = []; for (let j = 0; j < 8; j++) for (let i = 0; i < 12; i++) { const k = (i * 7 + j * 5 + i * j) % 11, c = k < 5 ? col[k] : col[5]; (wells[c] ||= []).push([-.0495 + i * .009, -.0315 + j * .009]); }
    const dots = Object.entries(wells).map(([c, l]) => { const g = new T.InstancedMesh(new T.CylinderGeometry(.0036, .0036, .003, 14), stuff(c), 1); const parts = l.map(([x, z]) => rod(.0036, .003, stuff(c), x, 0, z, 0, 0, 12)); g.geometry.dispose(); return group(...parts); });
    const plate = at(group(box(.118, .082, .012, stuff('#FBFAF5', { metal: .1 }), 0, 0, 0, .004).rotateX(-PI / 2), at(group(...dots), 0, .0058, 0)), .006, -.066, .020);
    const head = at(group(box(.082, .034, .026, e, 0, .020, 0, .005), box(.074, .010, .020, d, 0, -.002, 0, .003), ...Array.from({ length: 8 }, (_, i) => group(rod(.0034, .012, s, -.0315 + i * .009, -.012, 0, 0, 0, 12), put(new T.ConeGeometry(.0032, .026, 12), glass('#F4E3BE', .75), -.0315 + i * .009, -.030, 0, PI)))), .002, .004, .020);
    return { w: .175, up: .010, mesh: group(box(.180, .110, .014, d, 0, -.082, 0, .006).rotateX(-PI / 2), plate, head, put(new T.TorusGeometry(.001, .0005, 4, 6), d), box(.030, .030, .030, o, .002, .044, .008, .007), at(group(box(.024, .092, .024, e, 0, 0, 0, .008)), -.030, .064, -.014, 0, 0, 1.02), rod(.0165, .032, o, -.066, .044, -.014, PI / 2), box(.026, .104, .026, e, -.068, -.010, -.016, .008), rod(.0200, .016, o, -.068, -.066, -.016), rod(.0110, .034, d, .002, .062, .000, PI / 2)) };
  },

  // warm, cool, warm again: thirty rounds make a billion copies
  thermocycler() {
    const e = stuff('#E9E4DA', { metal: .12 }), d = stuff('#5A4A6E', { metal: .2 }), s = steel(), tube = (x, z, c) => group(rod(.0046, .010, glass('#F2F8FA', .7), x, .0125, z, 0, 0, 14), rod(.0050, .004, stuff(c), x, .0185, z, 0, 0, 14));
    const scr = flat(.094, .040, page(470, 200, (x, w, h) => { fill(x, w, h, '#2B2440'); x.strokeStyle = '#F0A56E'; x.lineWidth = 6; x.lineJoin = 'round'; x.beginPath(); let X = 24; x.moveTo(X, 150); for (let i = 0; i < 5; i++) { for (const [y, l] of [[36, 20], [128, 20], [84, 28]]) { X += 6; x.lineTo(X, y); X += l; x.lineTo(X, y); } } x.stroke(); words(x, '95°', 52, 178, 24, '#F0C86E', { font: SANS }); words(x, '30 rounds', 360, 178, 24, '#CDBFE6', { font: SANS }); }), 0, -.056, .0605);
    const list = []; for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) list.push(tube(-.042 + i * .012, -.022 + j * .012, ['#C8605C', '#E3B93C', '#6F8F7A', '#4D7B90'][j]));
    return { w: .160, up: .010, tip: .20, mesh: group(box(.158, .074, .118, e, 0, -.040, 0, .010), scr, box(.120, .070, .010, s, 0, .000, -.004, .004).rotateX(-PI / 2), ...list, at(group(box(.146, .100, .022, d, 0, .052, 0, .010), box(.112, .064, .004, s, 0, .052, .0125, .003), box(.044, .010, .010, e, 0, .098, .010, .004)), 0, -.002, -.054, -.24)) };
  },

  // every molecule weighed by how far it bends
  massspec() {
    const e = stuff('#E6EAEA', { metal: .12 }), d = stuff('#3F5A66', { metal: .25 }), c = copper(), s = steel(), arc = put(new T.TorusGeometry(.058, .0145, 18, 60, PI), s, 0, .012, 0);
    const scr = flat(.090, .034, page(450, 170, (x, w, h) => { fill(x, w, h, '#1F3440'); x.lineCap = 'butt'; [[.10, .20], [.17, .34], [.24, .14], [.36, .52], [.40, .24], [.55, .82], [.585, .40], [.62, .14], [.78, .30], [.90, .12]].forEach(([u, y]) => { x.strokeStyle = y > .6 ? '#F0C86E' : '#8FD3CB'; x.lineWidth = 7; x.beginPath(); x.moveTo(24 + u * 402, 148); x.lineTo(24 + u * 402, 148 - y * 128); x.stroke(); }); x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = 3; x.beginPath(); x.moveTo(20, 149); x.lineTo(430, 149); x.stroke(); }), 0, -.066, .0445);
    const coil = u => at(group(ring(.0172, .0030, c, 0, 0, 0, 0)), .058 * Math.cos(u), .012 + .058 * Math.sin(u), 0, PI / 2, 0, u);
    return { w: .168, up: .010, mesh: group(box(.166, .056, .084, e, 0, -.066, 0, .008), box(.166, .008, .088, d, 0, -.098, 0, .003), scr, arc, ...Array.from({ length: 15 }, (_, i) => .50 + i * .153).map(coil), rod(.0200, .034, d, -.058, -.016, 0), rod(.0200, .034, d, .058, -.016, 0), ring(.0205, .0024, brass(), -.058, .000, 0), ring(.0205, .0024, brass(), .058, .000, 0), box(.050, .034, .040, e, 0, -.018, -.004, .006), rod(.0042, .003, stuff('#6F8F7A'), -.012, -.018, .017, PI / 2), rod(.0042, .003, stuff('#E3B93C'), .002, -.018, .017, PI / 2), rod(.0042, .003, stuff('#C8605C'), .016, -.018, .017, PI / 2)) };
  },

  // frozen in an instant, and every atom holds its pose
  cryoem() {
    const e = stuff('#F3F4F2', { metal: .14 }), d = stuff('#2F4A5C', { metal: .25 }), s = steel(), b = stuff('#5CA8C8', { metal: .2 });
    const scr = flat(.040, .040, page(256, 256, (x, w) => { fill(x, w, w, '#16303E'); const n = 14; for (let i = 0; i < n; i++) { const u = i / n * 2 * PI; x.save(); x.translate(128, 128); x.rotate(u); x.fillStyle = i % 2 ? '#F0A56E' : '#E3C46A'; x.beginPath(); x.ellipse(82, 0, 16, 9, 0, 0, 2 * PI); x.fill(); x.fillRect(56, -3, 20, 6); x.restore(); } const q = x.createRadialGradient(146, 104, 6, 128, 128, 62); q.addColorStop(0, '#CDEBF2'); q.addColorStop(1, '#4F93AE'); x.fillStyle = q; x.beginPath(); x.arc(128, 128, 60, 0, 2 * PI); x.fill(); }), 0, 0, .0022);
    return { w: .142, up: .012, mesh: group(box(.092, .200, .086, e, -.020, .012, -.006, .012), box(.070, .064, .004, d, -.020, .070, .0375, .008), rod(.0160, .008, s, -.020, .070, .040, PI / 2, 0, 36), put(new T.CircleGeometry(.0125, 32), stuff('#BDEBF6'), -.020, .070, .0446), box(.012, .180, .003, b, .018, .012, .0378, .002), at(group(box(.046, .046, .004, d, 0, 0, 0, .004), scr), -.028, .012, .040),
      box(.110, .014, .100, d, -.020, -.096, -.004, .005), rod(.0240, .070, s, .056, -.066, .026, 0, 0, 40), sharp([[0, -.018], [.0170, -.018], [.0200, -.024], [.0240, -.031], [0, -.031]], s, .056, 0, .026), rod(.0120, .014, b, .056, -.012, .026), put(wire([[.056, -.004, .026], [.054, .030, .018], [.040, .048, .008], [.026, .048, .000]], .0040, 26), s), rod(.0200, .018, e, -.020, .120, -.006), rod(.0130, .016, s, -.020, .134, -.006)) };
  },
};
export const TOOL_IDS = Object.keys(TOOL);
// what ui/ocha-award.js brings down into her hands
export const inHand = id => ({ kind: 'mortar', make: TOOL[id], grow: .75 });
