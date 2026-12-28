// The forty healing plants, drawn in code: one small SVG each (120 x 150, ground at y 140), lit from the right like the statues
// (statue-art.js). A plant grows from the point (0, 0) upwards and is about 100 high; it is set in a pot for her shelf and her find on
// the jog, or bare for the planter boxes. The pots tell how much pharmacy owes a plant: clay, blue and white, celadon, gilded.
// What is used of it, on its card: herb-parts.js. Nothing here is random: a plant looks the same every time.
import { HERBS } from '../content/herbs.js';

export const D = Math.PI / 180, r1 = v => Math.round(v * 10) / 10;
export const GREEN = { // in shade, body, in light
  fresh: ['#3B7444', '#579A53', '#8CC56E'], deep: ['#1E5038', '#2E7049', '#5D9F66'], blue: ['#406C64', '#5F9184', '#97BFAC'],
  olive: ['#59682E', '#7B8B3F', '#ABBA62'], silver: ['#66836F', '#8DA98F', '#C2D4B9'], lime: ['#56843A', '#7FAF4B', '#B7D873'],
};
const BARK = ['#5B4336', '#7E6150', '#A98A70'], WOOD = ['#6B4A38', '#8F6A4E', '#BA9472'];
/* ---------- the pieces a plant is made of ---------- */
// A blade from (x, y), a degrees from straight up (clockwise), l long, w half as wide as it is broad. s: where it is broadest (0 at the
// stalk, 1 at the tip). b: how far its tip bends aside. The half that faces the light is the lighter one.
export function leaf(x, y, a, l, w, c, o = {}) {
  const s = o.s ?? .4, b = o.b || 0, lit = .8 * Math.cos(a * D) - .6 * Math.sin(a * D) > 0 ? 1 : -1, back = o.back ? 1 : 0;
  const half = k => `M0 0C${r1(k * w * 1.35)} ${r1(-l * s * .55)} ${r1(k * w * 1.15 + b * .5)} ${r1(-l * (s + .28))} ${r1(b)} ${r1(-l)}Q${r1(b * .4)} ${r1(-l * .5)} 0 0z`;
  let v = '';
  if (o.v) {
    let q = ''; for (let i = 0; i < o.v; i++) { const u = .2 + .52 * i / Math.max(1, o.v - 1), n = 1 - u, y1 = -l * (1.65 * n * n * u * s + 3 * n * u * u * (s + .28) + u * u * u), x1 = w * (4.05 * n * n * u + 3.45 * n * u * u) * .72, m = -y1 / l, c0 = b * m * m, y0 = y1 + l * .1; q += `M${r1(c0)} ${r1(y0)}L${r1(x1 + c0)} ${r1(y1)}M${r1(c0)} ${r1(y0)}L${r1(c0 - x1)} ${r1(y1)}`; }
    v = `<path d="${q}" stroke="${o.vc || c[2]}" stroke-width=".45" opacity=".7" fill="none"/>`;
  }
  return `<g transform="translate(${r1(x)} ${r1(y)}) rotate(${r1(a)})"><path d="${half(-lit)}" fill="${c[back ? 0 : 1]}"/><path d="${half(lit)}" fill="${c[back ? 1 : 2]}"/>${v}<path d="M0 0Q${r1(b * .4)} ${r1(-l * .5)} ${r1(b * .92)} ${r1(-l * .92)}" stroke="${o.rib || c[0]}" stroke-width="${o.rw || .55}" fill="none" opacity=".75"/></g>`;
}
// A stem bent once: from (x, y) by way of (mx, my) to (tx, ty). at(t): the point there and the way it heads, in degrees from straight up.
export function stem(x, y, mx, my, tx, ty, w, c = GREEN.fresh, o = {}) {
  const at = t => { const u = 1 - t, px = u * u * x + 2 * u * t * mx + t * t * tx, py = u * u * y + 2 * u * t * my + t * t * ty, dx = 2 * u * (mx - x) + 2 * t * (tx - mx), dy = 2 * u * (my - y) + 2 * t * (ty - my); return [px, py, Math.atan2(dx, -dy) / D]; };
  const e = o.taper ?? .45, N = 8, L = [], R = [];
  for (let i = 0; i <= N; i++) { const t = i / N, [px, py, a] = at(t), k = w / 2 * (1 - (1 - e) * t), cx = Math.cos(a * D) * k, cy = Math.sin(a * D) * k; L.push([px - cx, py - cy]); R.unshift([px + cx, py + cy]); }
  const p = l => l.map(q => q.map(r1).join(' ')).join('L');
  const mid = L.map((q, i) => { const s = R[N - i]; return [q[0] * .42 + s[0] * .58, q[1] * .42 + s[1] * .58]; });
  return { at, svg: `<path d="M${p(L)}L${p(R)}z" fill="${c[0]}"/><path d="M${p(mid)}L${p(R)}z" fill="${c[1]}"/>` };
}
// Leaves up a stem, in turn left and right (or in pairs), smaller towards the tip
export function leaves(st, n, l, w, c, o = {}) {
  let s = ''; const f = o.from ?? .15, t1 = o.to ?? .95, sp = o.spread ?? 55;
  for (let i = 0; i < n; i++) {
    const t = f + (t1 - f) * (n > 1 ? i / (n - 1) : 0), [x, y, a] = st.at(t), k = 1 - (o.shrink ?? .45) * i / n, side = i % 2 ? 1 : -1, wob = ((i * 37) % 11 - 5) * 1.4;
    for (const d of o.pair ? [-1, 1] : [side]) s += leaf(x, y, a + d * (sp + (o.lift ?? -12) * i / n) + wob, l * k, w * k, c, { ...o, b: (o.b || 0) * d, back: o.pair ? d < 0 && o.shade : i % 3 === 0 && o.shade });
  }
  return s;
}
// A feathered leaf: leaflets in pairs along a bent rib
export function feather(x, y, a, l, n, ll, lw, c, o = {}) {
  const [tx, ty] = [x + Math.sin(a * D) * l, y - Math.cos(a * D) * l], bend = o.bend ?? 10, st = stem(x, y, x + Math.sin((a - bend) * D) * l * .55, y - Math.cos((a - bend) * D) * l * .55, tx, ty, o.rib || .9, c);
  let s = ''; for (let i = 0; i < n; i++) { const t = .22 + .74 * i / (n - 1), [px, py, h] = st.at(t), k = Math.sin(Math.PI * (.25 + .6 * i / n)); s += leaf(px, py, h - 62, ll * k, lw * k, c, { ...o, back: true }) + leaf(px, py, h + 62, ll * k, lw * k, c, o); }
  const [ex, ey, eh] = st.at(1); return s + st.svg + (o.end === false ? '' : leaf(ex, ey, eh, ll * .8, lw * .8, c, o));
}
const three = (x, y, a, l, w, c, o = {}) => leaf(x, y, a - 62, l * .92, w * .92, c, { ...o, back: true }) + leaf(x, y, a + 62, l * .92, w * .92, c, o) + leaf(x, y, a, l, w, c, o);
export const dot = (x, y, r, c) => `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(r)}" fill="${c}"/>`;
// A round fruit: shade, body, light from the right, a glint
export const ball = (x, y, r, c) => dot(x, y, r, c[0]) + dot(x + r * .14, y - r * .12, r * .84, c[1]) + dot(x + r * .32, y - r * .32, r * .42, c[2]) + dot(x + r * .42, y - r * .46, r * .15, '#fff');
export const oval = (x, y, rx, ry, c, a = 0) => `<g transform="translate(${r1(x)} ${r1(y)}) rotate(${r1(a)})"><ellipse rx="${r1(rx)}" ry="${r1(ry)}" fill="${c[0]}"/><ellipse cx="${r1(rx * .14)}" cy="${r1(-ry * .1)}" rx="${r1(rx * .82)}" ry="${r1(ry * .85)}" fill="${c[1]}"/><ellipse cx="${r1(rx * .34)}" cy="${r1(-ry * .28)}" rx="${r1(rx * .36)}" ry="${r1(ry * .42)}" fill="${c[2]}"/></g>`;
// An open flower of n petals seen from the front, turned by a, flattened by q
export function bloom(x, y, r, n, c, o = {}) {
  let s = ''; const q = o.q ?? 1, w = o.w ?? .42;
  for (let i = 0; i < n; i++) { const a = (o.a || 0) + 360 / n * i, k = r * (o.uneven && i % 2 ? .8 : 1); s += `<path transform="rotate(${r1(a)})" d="M0 0C${r1(-k * w * 1.3)} ${r1(-k * .45)} ${r1(-k * w)} ${r1(-k * 1.02)} 0 ${r1(-k)}S${r1(k * w * 1.3)} ${r1(-k * .45)} 0 0z" fill="${c[Math.cos((a - 50) * D) > .15 ? 2 : Math.cos((a - 50) * D) > -.6 ? 1 : 0]}"/>`; }
  return `<g transform="translate(${r1(x)} ${r1(y)}) scale(1 ${q})">${s}${o.eye ? dot(0, 0, r * (o.er || .24), o.eye) : ''}${o.eye2 ? dot(r * .05, -r * .05, r * (o.er || .24) * .5, o.eye2) : ''}</g>`;
}
// A bell hanging from (x, y), heading a, l long, m wide at the mouth
const bell = (x, y, a, l, m, c, o = {}) => `<g transform="translate(${r1(x)} ${r1(y)}) rotate(${r1(a)})"><path d="M${r1(-m * .22)} 0C${r1(-m * .62)} ${r1(-l * .3)} ${r1(-m * .42)} ${r1(-l * .7)} ${r1(-m * .56)} ${r1(-l)}L${r1(m * .56)} ${r1(-l)}C${r1(m * .42)} ${r1(-l * .7)} ${r1(m * .62)} ${r1(-l * .3)} ${r1(m * .22)} 0z" fill="${c[1]}"/><path d="M0 0C${r1(m * .1)} ${r1(-l * .4)} 0 ${r1(-l * .7)} ${r1(m * .1)} ${r1(-l)}L${r1(m * .56)} ${r1(-l)}C${r1(m * .42)} ${r1(-l * .7)} ${r1(m * .62)} ${r1(-l * .3)} ${r1(m * .22)} 0z" fill="${c[2]}"/><ellipse cy="${r1(-l)}" rx="${r1(m * .57)}" ry="${r1(m * .24)}" fill="${o.mouth || c[0]}"/>${o.spots ? [-.22, .05, .28].map((k, i) => dot(m * k, -l - m * (.02 + (i % 2) * .06), m * .055, o.spots)).join('') : ''}<ellipse rx="${r1(m * .26)}" ry="${r1(m * .18)}" fill="${o.cup || GREEN.fresh[1]}"/></g>`;
// Small flowers up or down a spike
export function spike(st, n, f, from = .3, to = 1) { let s = ''; for (let i = 0; i < n; i++) { const t = from + (to - from) * i / (n - 1), [x, y, a] = st.at(t); s += f(x, y, a, i % 2 ? 1 : -1, 1 - .62 * i / n, i); } return s; }
// A flat head of tiny flowers on rays
function umbel(x, y, r, n, c, g = GREEN.fresh) { let s = ''; for (let i = 0; i < n; i++) { const k = i / (n - 1) * 2 - 1, tx = x + k * r, ty = y - r * .62 * (1 - k * k * .55); s += `<path d="M${r1(x)} ${r1(y)}Q${r1(x + k * r * .3)} ${r1(y - r * .5)} ${r1(tx)} ${r1(ty)}" stroke="${g[1]}" stroke-width=".55" fill="none"/>`; for (let j = 0; j < 7; j++) { const a = j * 137.5 * D, q = Math.sqrt(j / 7) * r * .19; s += dot(tx + Math.cos(a) * q, ty + Math.sin(a) * q * .6, r * .062, c[(j + i) % 3]); } } return s; }
export const pea = (x, y, a, l, c) => `<g transform="translate(${r1(x)} ${r1(y)}) rotate(${r1(a)})"><path d="M0 0C${r1(-l * .5)} ${r1(-l * .3)} ${r1(-l * .55)} ${r1(-l)} 0 ${r1(-l * .98)}S${r1(l * .5)} ${r1(-l * .3)} 0 0z" fill="${c[2]}"/><path d="M0 0C${r1(-l * .38)} ${r1(-l * .1)} ${r1(-l * .4)} ${r1(-l * .62)} 0 ${r1(-l * .62)}S${r1(l * .38)} ${r1(-l * .1)} 0 0z" fill="${c[1]}"/><path d="M0 0Q${r1(-l * .12)} ${r1(-l * .3)} 0 ${r1(-l * .4)}T0 0z" fill="${c[0]}"/></g>`;
// Three canes and two ties, for what climbs
const cane = (x0, x1, h) => `<path d="M${x0} 0L${x1} ${-h}" stroke="#8D6B4C" stroke-width="1.7" stroke-linecap="round"/><path d="M${x0 + .3} 0L${x1 + .3} ${-h}" stroke="#CDA880" stroke-width=".6" stroke-linecap="round"/>`;
const fan = h => cane(-4, -13, h) + cane(4, 13, h) + cane(0, 0, h + 5) + [.42, .8].map(k => { const x = 5.5 + 9 * k; return `<path d="M${r1(-x)} ${r1(-h * k)}h${r1(2 * x)}" stroke="#A98460" stroke-width="1.1" stroke-linecap="round"/>`; }).join('');
// A bush: twigs from one foot, each with leaves; f may add flowers or fruit at a twig's end
function bush(twigs, c, n, l, w, o = {}, f) {
  let s = ''; twigs.forEach(([a, h, b], i) => { const tx = Math.sin(a * D) * h, ty = -Math.cos(a * D) * h, st = stem((o.foot || 0) * Math.sign(a), 0, tx * .35 + (b || 0), ty * .6, tx, ty, o.tw || 1.7, o.bark || BARK); s += st.svg + leaves(st, n, l, w, c, { shade: true, from: .3, ...o }); if (f) s += f(st, i); }); return s;
}
// A little tree: a trunk to h, then boughs
function tree(h, w, bark, boughs, f) { const t = stem(0, 0, 1.5, -h * .5, 0, -h, w, bark, { taper: .55 }); let s = ''; boughs.forEach(([k, a, l, sag], i) => { const [x, y] = t.at(k), tx = x + Math.sin(a * D) * l, ty = y - Math.cos(a * D) * l + (sag || 0), st = stem(x, y, x + Math.sin(a * D) * l * .5, y - Math.cos(a * D) * l * .75 - (sag || 0) * .1, tx, ty, w * .36, bark); s += st.svg + f(st, i, a); }); return [t, s]; }

// Bark lifted off a trunk: the bare wood between xl and xr from y down h, and the strip that curls away from it
const peel = (xl, xr, y, h, [w0, w1], [b0, b1]) => { const m = xl + (xr - xl) * .62, k = h / 20; return `<path d="M${xl} ${y + 2}L${xr} ${y}v${h}L${xl} ${y + h + 1.5}z" fill="${w0}"/><path d="M${r1(m)} ${y + .8}L${xr} ${y}v${h}L${r1(m)} ${r1(y + h + .6)}z" fill="${w1}"/><g transform="translate(${xl} ${y + 2}) scale(${k})"><path d="M0 0q-5.5 1 -6.5 8t1.500 13q3 .5 4.5 -1.5q-3 -9 .5 -19.5z" fill="${b0}"/><path d="M-.8 1q-3.5 3 -4 8t1 11" stroke="${b1}" stroke-width="1" fill="none"/></g>`; };
/* ---------- the plants ---------- */
const RED = ['#8E1F2C', '#C93A3E', '#F08A72'], DARK = ['#17131F', '#33283F', '#6E5F86'], WHITE = ['#CFC8DC', '#ECE8F2', '#FFFFFF'], YEL = ['#C98A1E', '#F0BC3A', '#FFE58A'], PINK = ['#B5527E', '#E083A5', '#F9BED0'], LILAC = ['#7A5BA0', '#A585C9', '#D3BCE8'], TAN = ['#8C6238', '#B98B56', '#E2BE88'], CREAM = ['#D8C79C', '#F0E5C2', '#FFFBEA'];
export const chilli = (x, y, a, l, c = RED) => `<g transform="translate(${r1(x)} ${r1(y)}) rotate(${a})"><path d="M-2.7 1C-3.8 ${l * .4} -2.5 ${l * .8} 1.2 ${l}C2.600 ${l * .7} 4 ${l * .4} 2.7 1z" fill="${c[0]}"/><path d="M-1 1C-2 ${l * .4} -.6 ${l * .8} 1.2 ${l}C2.600 ${l * .7} 4 ${l * .4} 2.7 1z" fill="${c[1]}"/><path d="M1.700 3Q2.200 ${l * .4} 1.5 ${l * .7}" stroke="${c[2]}" stroke-width=".9" stroke-linecap="round" fill="none"/><path d="M-3 1.6Q0 -2 3 1.6Q0 3 -3 1.6z" fill="#4F8A3E"/><path d="M0 0q-1 -3 .5 -5" stroke="#4F8A3E" stroke-width="1.1" fill="none"/></g>`;
export const starFruit = (x, y, r, a) => Array.from({ length: 8 }, (_, i) => `<g transform="translate(${x} ${y}) rotate(${a + i * 45})"><path d="M0 -1C-3.2 ${-r * .4} -2.7 ${-r * .75} 0 ${-r}C2.700 ${-r * .75} 3.2 ${-r * .4} 0 -1z" fill="${Math.cos((a + i * 45 - 50) * D) > 0 ? '#A9663A' : '#7A4226'}"/><path d="M0 ${-r * .3}Q-1.2 ${-r * .55} 0 ${-r * .86}Q1.200 ${-r * .55} 0 ${-r * .3}z" fill="#4A2214"/><ellipse cy="${-r * .5}" rx=".85" ry="1.5" fill="#E3A15E"/></g>`).join('') + dot(x, y, 1.3, '#5B2F1A');
export const poppyHead = (x, y, k, milk) => `<g transform="translate(${r1(x)} ${r1(y)}) scale(${k})"><path d="M-2.5 1C-10 -2 -10.5 -14 0 -18.5C10.500 -14 10 -2 2.5 1z" fill="#6E9A80"/><path d="M.5 1C-3 -4 -2 -14 0 -18.5C10.500 -14 10 -2 2.5 1z" fill="#A6CBAA"/><path d="M-5 -2.5Q-6.5 -9 -3 -15M0 0V-17M5 -2.5Q6.500 -9 3 -15" stroke="#5F8A74" stroke-width=".7" fill="none"/><ellipse cy="-19" rx="7.2" ry="2.5" fill="#4F7A64"/>${Array.from({ length: 9 }, (_, i) => `<path d="M0 -20L${r1(-6.8 + i * 1.7)} ${r1(-20.5 - Math.sin(i / 8 * Math.PI) * 2.2)}" stroke="#D8E6C2" stroke-width="1.1" stroke-linecap="round"/>`).join('')}${milk ? `<path d="M1.500 -13L4.500 -5.5M4.200 -13L6.600 -7" stroke="#3E6A54" stroke-width=".6"/><path d="M4.500 -5.5q1 2.5 .2 5" stroke="#FFFDF4" stroke-width="1.9" stroke-linecap="round" fill="none"/>${dot(4.6, .8, 1.9, '#FFFDF4')}${dot(6.7, -6, 1.3, '#FFFDF4')}${dot(4, 1.4, .6, '#D8CFC0')}` : ''}</g>`;
export const lace = (x, y, a, l, c = GREEN.lime) => { const st = stem(x, y, x + Math.sin((a - 8) * D) * l * .5, y - Math.cos((a - 8) * D) * l * .5, x + Math.sin(a * D) * l, y - Math.cos(a * D) * l, .7, c); let s = ''; for (let i = 0; i < 7; i++) { const [u, v, h] = st.at(.2 + i * .125), k = l * .36 * Math.sin(Math.PI * (.3 + .08 * i)); for (const d of [-1, 1]) { const q = h + d * 58, ex = u + Math.sin(q * D) * k, ey = v - Math.cos(q * D) * k; s += `<path d="M${r1(u)} ${r1(v)}L${r1(ex)} ${r1(ey)}${[.4, .7].map(m => { const mx = u + (ex - u) * m, my = v + (ey - v) * m; return [-42, 42].map(z => `M${r1(mx)} ${r1(my)}l${r1(Math.sin((q + z) * D) * k * .34)} ${r1(-Math.cos((q + z) * D) * k * .34)}`).join(''); }).join('')}" stroke="${d > 0 ? c[2] : c[1]}" stroke-width=".85" stroke-linecap="round" fill="none"/>`; } } return s + st.svg; };
export const yellowStar = (x, y, r, a) => bloom(x, y, r, 5, YEL, { a, w: .34 }) + Array.from({ length: 12 }, (_, i) => `<path d="M${r1(x)} ${r1(y)}l${r1(Math.cos(i * 30 * D) * r * .62)} ${r1(Math.sin(i * 30 * D) * r * .62)}" stroke="#E08B1E" stroke-width=".4"/>` + dot(x + Math.cos(i * 30 * D) * r * .64, y + Math.sin(i * 30 * D) * r * .64, .55, '#B4541C')).join('');
export const PLANT = {
  ginger() {
    let s = ''; for (const [x, a, h] of [[-9, -13, 72], [9, 12, 78], [0, -1, 92]]) { const st = stem(x * .7, -2, x, -h * .5, Math.sin(a * D) * h, -Math.cos(a * D) * h, 3, GREEN.lime); s += st.svg + leaves(st, 9, 33, 3.9, GREEN.fresh, { from: .22, spread: 50, s: .35, shade: true, b: 3, lift: -26 }) + leaf(...st.at(1), 22, 3, GREEN.fresh, {}); }
    const k = [[-15, -1, 6.5, 4.2], [-6, -3, 7, 5], [5, -2, 7.4, 4.8], [14, -4, 5, 4], [10, 1, 6, 3.6], [-10, -6, 4, 3.4]].map(([x, y, a, b]) => oval(x, y, a, b, ['#A98249', '#D3AD72', '#F1D9A6'], -8) + `<path d="M${x - a * .6} ${y - 1}q${a * .6} 1.6 ${a * 1.2} 0" stroke="#A07A44" stroke-width=".5" fill="none"/>`).join('');
    return s + k + oval(17, -7, 2.6, 2.4, ['#C77C78', '#E8A9A0', '#FBD9CE']);
  },
  cranberry() {
    let s = ''; [[-62, 44, 8], [-34, 50, 3], [58, 46, -8], [30, 54, -2], [-8, 46, 0], [80, 38, -10], [-84, 36, 10]].forEach(([a, h, sag], i) => { const tx = Math.sin(a * D) * h, ty = -Math.cos(a * D) * h - 8, st = stem(0, -1, tx * .4, ty * .9 - 14, tx, ty + sag * .4, 1.1, ['#7A4034', '#A8624C', '#D09A7E']); s += st.svg + leaves(st, 15, 7.6, 2.5, i % 2 ? GREEN.deep : GREEN.fresh, { from: .12, to: 1, spread: 62, s: .5, shrink: .25 }); for (const [t, d] of [[.42, 6], [.68, 7], [.92, 5]]) { const [x, y] = st.at(t); s += `<path d="M${r1(x)} ${r1(y)}q1.500 2 1 ${d - 2}" stroke="#A8624C" stroke-width=".5" fill="none"/>` + ball(x + 1, y + d, 4.1 - (i % 3) * .4, RED); } }); return s;
  },
  chestnut() {
    const palm = (x, y, a, l) => [-78, -50, -24, 26, 52, 80, 0].map((d, i) => leaf(x, y, a + d, l * (i === 6 ? 1 : 1 - Math.abs(d) / 190), l * .19, GREEN.fresh, { s: .62, v: 3, back: d < -40 })).join('');
    const [t, b] = tree(62, 5.2, BARK, [[.62, -58, 26], [.7, 56, 27], [.88, -34, 26], [.9, 36, 25]], (st, i, a) => palm(...st.at(1).slice(0, 2), a * 1.2 + (i % 2 ? 24 : -24), 25));
    const st = stem(0, -60, 0, -74, 1, -104, 1.6, GREEN.fresh); const c = spike(st, 17, (x, y, a, d, k, i) => bloom(x + d * 4.6 * k + (i % 3 - 1) * 1.5, y + 1, 3.6 * k + 1, 4, WHITE, { a: i * 31, eye: i % 2 ? '#E4738A' : '#F2C24A' }), .28, 1);
    const husk = (x, y) => Array.from({ length: 14 }, (_, i) => `<path d="M${r1(x + Math.cos(i * 25.7 * D) * 5.4)} ${r1(y + Math.sin(i * 25.7 * D) * 5.4)}l${r1(Math.cos(i * 25.7 * D) * 2.6)} ${r1(Math.sin(i * 25.7 * D) * 2.6)}" stroke="#7E9A3C" stroke-width="1"/>`).join('') + ball(x, y, 6, ['#6C8A34', '#95B24A', '#C3D67C']) + oval(x + .6, y + .4, 3.7, 3.4, ['#4B2213', '#83421F', '#C98650']);
    return b + t.svg + palm(0, -60, 0, 24) + st.svg + c + `<path d="M-19 -50q-7 7 -8 14M20 -53q8 7 8.5 13" stroke="#7E6150" stroke-width="1.1" fill="none"/>` + husk(-27, -29) + husk(28.5, -33) + oval(17, -3, 4, 3.6, ['#4B2213', '#83421F', '#C98650']);
  },
  clove() {
    const bud = (x, y, a, l) => `<g transform="translate(${r1(x)} ${r1(y)}) rotate(${a})"><path d="M-.9 0L-1.5 ${-l * .72}h3L.9 0z" fill="#C6574F"/><path d="M.2 0L.3 ${-l * .72}h1.200L.9 0z" fill="#EC9382"/>${[-1.7, -.6, .6, 1.7].map(k => `<path d="M${k * .8} ${-l * .7}l${k * .7} -2.2l${-k * .2 + .5} 2.2z" fill="#8E3A38"/>`).join('')}${dot(.1, -l * .86, 1.75, '#F4D9A8')}${dot(.6, -l * .92, .7, '#FFF6DC')}</g>`;
    const [t, b] = tree(56, 4, BARK, [[.4, -62, 24], [.48, 60, 25], [.68, -46, 30], [.72, 47, 30], [.95, -18, 34], [.95, 20, 32]], (st, i) => leaves(st, 5, 23, 5.6, i % 2 ? GREEN.deep : GREEN.fresh, { from: .3, pair: true, s: .42, spread: 48, v: 3, shade: true }) + (i > 1 ? [-46, -22, 0, 24, 47].map((a, j) => bud(st.at(1)[0], st.at(1)[1], a + st.at(1)[2] * .5, 10 - Math.abs(j - 2))).join('') : ''));
    return t.svg + b + [-36, -12, 14, 38].map(a => bud(0, -56, a, 11)).join('');
  },
  peppermint() {
    let s = ''; for (const [x, a, h] of [[-13, -18, 74], [14, 17, 80], [0, 1, 98]]) { const st = stem(x * .5, 0, x * .9, -h * .5, Math.sin(a * D) * h, -Math.cos(a * D) * h, 2.2, ['#5E3E56', '#86627A', '#B796A8']); s += st.svg + leaves(st, 6, 21, 5.4, GREEN.fresh, { from: .12, to: .74, pair: true, spread: 60, s: .38, v: 4, shade: true, shrink: .5 }); s += spike(st, 7, (x1, y1, q, d, k, i) => [-3, -1, 1, 3].map(m => bloom(x1 + m * 1.25 * k, y1 + Math.abs(m) * .35, 2.3 * k + .5, 4, LILAC, { a: i * 20 + m * 15 })).join(''), .78, 1.03); } return s;
  },
  stjohn() {
    let s = '';
    for (const [a, h] of [[-24, 74], [25, 78], [-9, 88], [11, 92]]) { const st = stem(0, 0, Math.sin(a * D) * h * .35, -h * .55, Math.sin(a * D) * h, -Math.cos(a * D) * h, 1.8, ['#7A4B34', '#A06B48', '#C99A70']); s += st.svg + leaves(st, 8, 14, 3.1, GREEN.fresh, { from: .14, to: .86, pair: true, spread: 58, s: .5, shade: true, shrink: .35 }); const [x, y] = st.at(1), [u, v] = st.at(.86); s += dot(u - 7, v - 4, 1.7, '#D69A2A') + `<path d="M${r1(u)} ${r1(v)}l-7 -4M${r1(u)} ${r1(v)}l8 -7" stroke="#A06B48" stroke-width=".8"/>` + yellowStar(u + 8, v - 7, 6, a) + yellowStar(x, y - 1, 8.2, a * 2); } return s;
  },
  birch() {
    const t = stem(0, 0, 4, -49, -1, -96, 5.6, ['#C9C3CF', '#F2EFF4', '#FFFFFF'], { taper: .28 }); let s = '';
    [[.42, -52, 34, 20], [.5, 54, 35, 22], [.62, -44, 34, 22], [.7, 46, 33, 23], [.82, -36, 28, 20], [.88, 38, 26, 18], [.98, 6, 14, 2]].forEach(([k, a, l, sag], i) => { const [x, y] = t.at(k), tx = x + Math.sin(a * D) * l, ty = y - Math.cos(a * D) * l + sag, st = stem(x, y, x + Math.sin(a * D) * l * .6, y - Math.cos(a * D) * l * 1.05, tx, ty, 1.2, ['#5A4348', '#7C6066', '#A38A8E']); s += st.svg + leaves(st, 11, 11, 4, i % 2 ? GREEN.lime : GREEN.fresh, { from: .2, to: 1, spread: 95, s: .3, shrink: .2, lift: 20, shade: true }); if (i < 6) { const [cx, cy] = st.at(.95); s += `<path d="M${r1(cx)} ${r1(cy)}q1 7 -.5 13" stroke="#A98A3E" stroke-width="2.2" stroke-linecap="round" fill="none"/><path d="M${r1(cx + .5)} ${r1(cy + 1)}q.9 6 -.4 11" stroke="#DCC46E" stroke-width=".9" stroke-dasharray="1 .7" fill="none"/>`; } });
    const m = [[.05, 1], [.12, -1], [.2, 1], [.27, -1], [.36, 1], [.45, -1], [.55, 1], [.68, -1]].map(([k, d]) => { const [x, y] = t.at(k), w = 2.6 * (1 - k * .6); return `<path d="M${r1(x + d * w)} ${r1(y)}q${r1(-d * w * .9)} -.9 ${r1(-d * w * 1.3)} .2q${r1(d * w * .6)} .9 ${r1(d * w * 1.3)} .5z" fill="#4A3F48"/>`; }).join('');
    return t.svg + m + s + peel(-2.3, 2.7, -27, 14, ['#D9A57E', '#F3CFA8'], ['#CFC8D4', '#F6F2F6']);
  },
  pineapple() {
    let s = ''; const c = ['#3F6E58', '#5F9170', '#A2C79A']; [[-78, 50], [78, 50], [-62, 56], [62, 57], [-46, 58], [47, 60], [-30, 52], [31, 52]].forEach(([a, l], i) => { s += leaf(a / 26, -2, a, l, 3.6, c, { s: .16, b: a / 5.5, back: i < 2 }); });
    const w = 15.5, top = -76, H = 38; let f = `<path d="M-4 -40L-3 0h6L4 -40z" fill="${c[1]}"/><path d="M0 -40v40h3L4 -40z" fill="${c[2]}"/><path d="M${-w} -52C${-w - 2} -72 -11 ${top - 2} 0 ${top - 2}S${w + 2} -72 ${w} -52S9 -34 0 -34S${-w} -40 ${-w} -52z" fill="#C97A22"/>`;
    for (let j = 0; j < 7; j++) for (let i = -3; i <= 3; i++) { const y = -39 - j * 5.7, x = (i + (j % 2) * .5) * 5.2, lim = w * Math.sqrt(Math.max(0, 1 - ((y + 55) / 23) ** 2)); if (Math.abs(x) > lim - 1) continue; const k = (x / w + 1) / 2; f += `<path d="M${r1(x)} ${r1(y - 3.3)}L${r1(x + 2.9)} ${r1(y)}L${r1(x)} ${r1(y + 3.3)}L${r1(x - 2.9)} ${r1(y)}z" fill="${k > .62 ? '#FFD571' : k > .3 ? '#F2AE3C' : '#DB8E2A'}"/><path d="M${r1(x - .8)} ${r1(y + .4)}l.8 -1.8l.8 1.8z" fill="#8A4F1C"/>`; }
    const cr = [[-58, 15], [58, 15], [-38, 20], [38, 20], [-20, 24], [20, 24], [0, 27]].map(([a, l], i) => leaf(a / 22, top + 1, a, l, 2.9, c, { s: .2, b: a / 9, back: i < 2 })).join('');
    return s + cr + f + leaf(-3, -1, -58, 40, 3.8, c, { s: .16, b: -9 }) + leaf(3, -1, 60, 42, 3.8, c, { s: .16, b: 9 });
  },
  dragon() {
    const [t, b] = tree(74, 6, ['#8D8178', '#B9ADA0', '#E0D6C8'], [[.72, -62, 26], [.76, 62, 27], [.86, -38, 28], [.9, 40, 28], [1, -10, 26], [1, 14, 22]], (st, i, a) => [[.5, -a * .6], [.78, a * 1.4], [1, a]].map(([k, q], j) => { const [x, y] = st.at(k); return leaf(x, y, q + (j - 1) * 22, 19, 8.2, i % 2 ? GREEN.lime : GREEN.fresh, { s: .16, v: 3, back: j === 0 }); }).join(''));
    const drip = (x, y, l) => `<path d="M${x} ${y}q.6 ${l * .5} .2 ${l}" stroke="#8C1020" stroke-width="1.5" stroke-linecap="round" fill="none"/><path d="M${x + .4} ${y + 1}q.5 ${l * .4} .1 ${l - 2}" stroke="#E8505A" stroke-width=".5" stroke-linecap="round" fill="none"/>` + ball(x + .2, y + l + .8, 1.5, ['#7A0C1A', '#B71C2E', '#F27A78']);
    return b + t.svg + `<path d="M-2.6 -35l5.600 -3.6l-.2 2.4l-5.2 3.6z" fill="#7A0C1A"/><path d="M-2.3 -24l5 -3.4l-.2 2.2l-4.7 3.3z" fill="#7A0C1A"/>` + drip(-1.2, -34, 9) + drip(1.6, -36, 17) + drip(-.4, -23, 10) + spike(stem(0, -74, 4, -92, 12, -104, .9, GREEN.fresh), 9, (x, y, a, d, k) => dot(x + d, y, 1.7 * k + .5, '#F1E6B8'), .25, 1);
  },
  tea() {
    const c = GREEN.deep; let s = bush([[-52, 52, 0], [50, 54, 0], [-30, 70, 0], [30, 72, 0], [-10, 84, 0], [12, 88, 0]], c, 9, 17, 4.5, { s: .45, v: 4, shrink: .15, spread: 46 }, (st, i) => { const [x, y, a] = st.at(1); return leaf(x, y, a - 14, 13, 2.3, GREEN.lime) + leaf(x, y, a + 16, 12, 2.2, GREEN.lime); });
    return s + [[-28, -34], [26, -44], [-6, -58], [36, -22], [-14, -26]].map(([x, y], i) => bloom(x, y, 7.2, 6, WHITE, { a: i * 23, w: .5 }) + Array.from({ length: 11 }, (_, j) => dot(x + Math.cos(j * 137 * D) * Math.sqrt(j) * .8, y + Math.sin(j * 137 * D) * Math.sqrt(j) * .8, .75, j % 2 ? '#F2B632' : '#D98E1C')).join('')).join('');
  },
  ispaghula() {
    let s = ''; [[-80, 44], [80, 44], [-62, 54], [63, 54], [-44, 60], [44, 62], [-26, 60], [27, 62], [-10, 58], [12, 60]].forEach(([a, l], i) => { s += leaf(0, 0, a, l, 1.9, GREEN.silver, { s: .4, b: a / 6, back: i % 3 === 0 }); });
    for (const [a, h] of [[-34, 72], [34, 74], [-18, 88], [18, 92], [0, 100]]) { const st = stem(0, 0, Math.sin(a * D) * h * .3, -h * .55, Math.sin(a * D) * h, -Math.cos(a * D) * h, 1.3, GREEN.silver, { taper: .8 }), [x, y, q] = st.at(1); s += st.svg + `<g transform="translate(${r1(x)} ${r1(y)}) rotate(${r1(q)})"><rect x="-3.4" y="-17" width="6.8" height="20" rx="3.4" fill="#9A8A56"/><rect x="-.6" y="-16" width="3.6" height="18" rx="1.8" fill="#CDBE86"/>${Array.from({ length: 21 }, (_, i) => dot(((i % 3) - 1) * 2.2, 1 - Math.floor(i / 3) * 2.5, .8, i % 2 ? '#7C6C3C' : '#EFE3B4')).join('')}${Array.from({ length: 16 }, (_, i) => `<path d="M${i % 2 ? 3 : -3} ${r1(1 - i * 1.050)}l${i % 2 ? 3 : -3} -.8" stroke="#D9CDB0" stroke-width=".35"/>` + dot(i % 2 ? 6.2 : -6.2, .1 - i * 1.050, .7, '#FFF7DC')).join('')}</g>`; } return s;
  },
  goldenrain() {
    const [t, b] = tree(66, 4.6, ['#4E4A38', '#74704F', '#A09A72'], [[.62, -66, 30, 0], [.68, 64, 31, 0], [.84, -48, 34, 0], [.88, 48, 34, 0], [1, -20, 34, 0], [1, 22, 34, 0]], (st, i, a) => [.35, .68, 1].map((k, j) => { const [x, y] = st.at(k); return three(x, y, a * .8 + (j - 1) * 26, 12.5, 3.3, i % 2 ? GREEN.fresh : GREEN.lime, { s: .45 }); }).join(''));
    const rain = (x, y, l) => { const st = stem(x, y, x + 1, y + l * .5, x - .5, y + l, .8, GREEN.lime, { taper: .5 }); return st.svg + spike(st, Math.round(l / 1.9), (u, v, a, d, k, i) => pea(u + d * 1.6 * k, v, d * (118 - 20 * k), 5.6 * k + 1, YEL), .04, 1); };
    return t.svg + b + rain(-34, -48, 34) + rain(-22, -66, 38) + rain(-7, -78, 34) + rain(12, -80, 38) + rain(27, -66, 38) + rain(38, -46, 30);
  },
  snowdrop() {
    let s = ''; const c = GREEN.blue; [[-46, 52], [44, 50], [-26, 64], [25, 66], [-9, 58], [9, 56]].forEach(([a, l], i) => { s += leaf(a / 9, -6, a, l, 3, c, { s: .5, b: a / 5, back: i % 2 === 0 }); });
    for (const [x, tx, h, d] of [[-7, -30, 74, -1], [-2, -10, 94, -1], [3, 14, 86, 1], [8, 34, 66, 1]]) { const st = stem(x * .5, -6, x * 1.3, -h * .8, tx - d * 2, -h, 1.5, c, { taper: .7 }); s += st.svg + `<path d="M${tx - d * 2} ${-h}q${d * 6} -3 ${d * 8} 6" stroke="${c[1]}" stroke-width="1" fill="none"/>` + leaf(tx - d * 2, -h, d * 24, 12, 1.7, c, { b: d * 4 });
      const X = tx + d * 6, Y = -h + 7; s += [-24, 24, 0].map((a, i) => `<g transform="translate(${X} ${Y}) rotate(${a})"><path d="M0 0C-5 6 -4.6 13 0 17.5C4.600 13 5 6 0 0z" fill="${i === 0 ? '#D3CFE4' : i === 1 ? '#FFFFFF' : '#F4F2F9'}"/></g>`).join('') + `<path d="M${X - 1.6} ${Y + 13}q1.600 -2.6 3.2 0" stroke="#5E9A4E" stroke-width="1.2" fill="none"/>` + oval(X, Y - .5, 2.3, 2.9, GREEN.lime); }
    return s + [[-8, 0, 6], [7, -.5, 6.5], [0, 1.5, 5.5]].map(([x, y, r]) => `<path d="M${x} ${y - r * 1.9}C${x - r * .4} ${y - r} ${x - r * 1.2} ${y - r * .6} ${x - r} ${y + r * .3}Q${x} ${y + r * 1.1} ${x + r} ${y + r * .3}C${x + r * 1.2} ${y - r * .6} ${x + r * .4} ${y - r} ${x} ${y - r * 1.9}z" fill="#D9BE94"/><path d="M${x} ${y - r * 1.9}C${x + r * .2} ${y - r} ${x + r * .3} ${y} ${x} ${y + r * .7}Q${x + r * .6} ${y + r * .8} ${x + r} ${y + r * .3}C${x + r * 1.2} ${y - r * .6} ${x + r * .4} ${y - r} ${x} ${y - r * 1.9}z" fill="#F6E7C9"/>`).join('');
  },
  chilli() {
    let s = bush([[-48, 60, 0], [48, 62, 0], [-26, 80, 0], [26, 82, 0], [0, 94, 0]], GREEN.fresh, 7, 19, 5, { s: .32, v: 3, spread: 58, bark: GREEN.olive, shrink: .3 });
    return s + bloom(-33, -75, 4.6, 5, WHITE, { eye: '#7B8FC0', q: .8 }) + bloom(35, -77, 4.4, 5, WHITE, { eye: '#7B8FC0', q: .8, a: 20 }) + chilli(-38, -36, 10, 23) + chilli(-24, -54, -6, 25) + chilli(-10, -34, 6, 24) + chilli(8, -62, -4, 26) + chilli(20, -38, 8, 24) + chilli(37, -46, -8, 24, ['#A8611A', '#E89A2E', '#FFD67A']) + chilli(0, -74, 2, 20, ['#3E7A34', '#66A648', '#A9D67A']);
  },
  staranise() {
    const [t, b] = tree(62, 4.2, WOOD, [[.45, -60, 27], [.52, 60, 28], [.72, -44, 32], [.78, 44, 32], [1, -16, 34], [1, 18, 34]], (st, i) => leaves(st, 7, 21, 4.5, i % 2 ? GREEN.deep : GREEN.fresh, { from: .25, s: .55, spread: 50, shade: true, v: 2, shrink: .2 }) + leaf(...st.at(1), 17, 4, GREEN.fresh, { s: .55 }));
    return t.svg + b + starFruit(-27, -44, 9.5, 10) + starFruit(25, -52, 10, 28) + starFruit(-6, -66, 9, 0) + starFruit(9, -30, 8.5, 16) + bloom(-20, -82, 5.5, 9, ['#C98A7E', '#EFC1AE', '#FCE6D4'], { eye: '#D9A03C' }) + bloom(28, -80, 5, 9, ['#C98A7E', '#EFC1AE', '#FCE6D4'], { eye: '#D9A03C', a: 15 });
  },
  coffee() {
    const st = stem(0, 0, 2, -50, 0, -98, 3.2, BARK, { taper: .4 }); let s = st.svg;
    [.2, .36, .52, .67, .81, .93].forEach((k, i) => { const [x, y] = st.at(k), l = 40 - i * 4.5; for (const d of [-1, 1]) { const b = stem(x, y, x + d * l * .5, y - 12 + i, x + d * l, y - 6 - i * 2.5, 1.3, BARK); s += b.svg + leaves(b, 4, 21 - i * 1.5, 5.2 - i * .4, i % 2 ? GREEN.deep : GREEN.fresh, { from: .35, to: 1, s: .42, spread: 48, v: 3, shade: true, shrink: .1 }); for (const q of [.24, .55, .8]) { const [u, v] = b.at(q); if (i < 5) for (const [m, n, j] of [[-2.3, 1.5, 0], [2.1, .6, 1], [0, 3.6, 2]]) s += ball(u + m, v + n, 2.5, (i + j) % 5 === 4 ? YEL : i % 3 === 2 && j === 1 ? ['#3E7A34', '#66A648', '#A9D67A'] : RED); } } });
    return s + leaf(0, -96, -20, 17, 4, GREEN.lime) + leaf(0, -96, 22, 17, 4, GREEN.lime) + [[-13, -58], [14, -42], [-9, -28]].map(([x, y], i) => bloom(x, y, 4.6, 5, WHITE, { a: i * 20, w: .26 })).join('');
  },
  corkwood() {
    const [t, b] = tree(64, 6.6, ['#9A8468', '#C4AC8A', '#E8D7B8'], [[.5, -62, 28], [.58, 60, 29], [.76, -46, 32], [.8, 46, 32], [1, -18, 34], [1, 20, 34]], (st, i) => leaves(st, 8, 18, 3.9, i % 2 ? GREEN.lime : GREEN.fresh, { from: .25, s: .55, spread: 52, shade: true, shrink: .2 }) + [[.7, 1], [1, -1], [1, 1]].map(([k, d]) => { const [x, y] = st.at(k); return [[0, 0], [4.6, -2.4], [1, -5], [-3.8, -3]].map(([u, v], j) => bloom(x + u, y + v, 3.3, 5, WHITE, { a: j * 25 + d * 9, w: .4, eye: '#B79AD6', er: .26, eye2: '#F4E9A0' })).join(''); }).join(''));
    const cork = Array.from({ length: 9 }, (_, i) => { const [x, y] = t.at(.05 + i * .1); return `<path d="M${r1(x - 2.6)} ${r1(y)}q2 ${i % 2 ? 1.6 : -1.6} 5 ${i % 2 ? -.6 : .8}" stroke="#7E6A50" stroke-width=".9" fill="none"/>`; }).join('');
    return b + t.svg + cork;
  },
  calabar() {
    let s = fan(98); const v = [stem(-1, 0, -5, -50, -11, -96, 1.7, GREEN.fresh), stem(1, 0, 4, -50, 11, -94, 1.7, GREEN.fresh)]; s += v[0].svg + v[1].svg;
    [[-22, -1], [-32, 1], [-46, -1], [-58, 1], [-72, -1], [-84, 1], [-98, -1]].forEach(([y, d], i) => { const x = d * 15; s += `<path d="M${d * 5} ${y}q${d * 5} -6 ${x - d * 5} ${-3}" stroke="#5E8E48" stroke-width="1" fill="none"/>` + three(x, y - 3, d * 70, 19 - i, 6 - i * .3, i % 2 ? GREEN.fresh : GREEN.deep, { s: .28, v: 3 }); });
    const rac = (x, y, d) => { const st = stem(x, y, x + d * 10, y - 2, x + d * 17, y + 14, .9, GREEN.fresh); return st.svg + spike(st, 7, (u, w, a, q, k) => pea(u, w, a + q * 60, 6.5 * k + 1.5, ['#7A2A5E', '#B8487E', '#E890B4']), .3, 1); };
    const pod = (x, y, a) => `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M0 0C-6 4 -6 24 0 30C6 24 6 4 0 0z" fill="#8A5E38"/><path d="M0 0C6 4 6 24 0 30C2.500 22 2.5 8 0 0z" fill="#B9875A"/>${[7, 15, 23].map(q => oval(0, q, 2.9, 3.7, ['#2A1410', '#5A2A1C', '#A8644A'])).join('')}</g>`;
    return s + rac(3, -76, 1) + rac(-3, -62, -1) + pod(-23, -46, 8) + pod(26, -40, -8);
  },
  jaborandi() {
    let s = ''; [[-44, 56, -2], [44, 58, 2], [-22, 74, 0], [22, 78, 0], [0, 84, 0]].forEach(([a, h], i) => { const tx = Math.sin(a * D) * h * .5, ty = -Math.cos(a * D) * h * .5, st = stem(0, 0, tx * .3, ty * .6, tx, ty, 2, BARK); s += st.svg; for (const [k, q, l] of [[.55, -52, 28], [.8, 50, 28], [1, 0, 34]]) { const [x, y] = st.at(k); s += feather(x, y, a + q, l, 4, 14, 4, i % 2 ? GREEN.deep : GREEN.fresh, { s: .5, v: 2 }); } });
    for (const [x, y, a] of [[-6, -48, -14], [8, -52, 12]]) { const st = stem(x, y, x + a * .3, y - 24, x + a, y - 50, 1.1, ['#8A3A34', '#B5584C', '#DE9A84']); s += st.svg + spike(st, 15, (u, v, q, d, k) => `<path d="M${r1(u)} ${r1(v)}l${r1(d * 3.2 * k)} -1" stroke="#B5584C" stroke-width=".4"/>` + bloom(u + d * 4 * k, v - 1.2, 2 * k + .5, 5, ['#8E2F3E', '#C0525A', '#EE9E92']), .18, 1); } return s;
  },
  senna() {
    let s = ''; [[-46, 50], [46, 52], [-22, 66], [22, 68], [0, 74]].forEach(([a, h], i) => { const tx = Math.sin(a * D) * h * .55, ty = -Math.cos(a * D) * h * .55, st = stem(0, 0, tx * .3, ty * .6, tx, ty, 1.8, GREEN.olive); s += st.svg; for (const [k, q] of [[.5, -56], [.75, 54], [1, 4]]) { const [x, y] = st.at(k); s += feather(x, y, a + q, 31, 6, 9.5, 2.1, i % 2 ? GREEN.silver : GREEN.fresh, { s: .4, bend: 14 }); } });
    for (const [x, y, a] of [[-10, -40, -18], [12, -42, 16], [0, -52, 0]]) { const st = stem(x, y, x + a * .3, y - 22, x + a, y - 46, 1.1, GREEN.olive); s += st.svg + spike(st, 8, (u, v, q, d, k, i) => i > 5 ? dot(u, v, 1.5, '#D9A530') : bloom(u + d * 3.2, v, 4.5 * k + 1.4, 5, YEL, { a: i * 40, q: .85, eye: '#A8621C', er: .16 }), .3, 1); }
    const pod = (x, y, a) => `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M0 0C-7 3 -7 14 -1 18C6 15 6 4 0 0z" fill="#6C7434"/><path d="M0 0C6 4 6 15 -1 18C1 12 2 6 0 0z" fill="#98A04E"/>${[4.5, 8, 11.5, 15].map(q => `<ellipse cx="-.4" cy="${q}" rx="2" ry="1.1" fill="#4E5424"/>`).join('')}</g>`;
    return s + pod(-26, -26, 14) + pod(28, -28, -12) + pod(6, -30, 6);
  },
  khella() {
    let s = ''; const c = GREEN.fresh, dill = (x, y, a, l) => { const st = stem(x, y, x + Math.sin(a * D) * l * .5, y - Math.cos(a * D) * l * .6, x + Math.sin(a * D) * l, y - Math.cos(a * D) * l, .8, c); let q = ''; for (let i = 0; i < 8; i++) { const [u, v, h] = st.at(.2 + i * .11), k = l * .3 * (1 - i * .07); for (const d of [-1, 1]) for (const e of [28, 52, 76]) q += `M${r1(u)} ${r1(v)}l${r1(Math.sin((h + d * e) * D) * k)} ${r1(-Math.cos((h + d * e) * D) * k)}`; } return `<path d="${q}" stroke="${c[1]}" stroke-width=".5" fill="none"/>` + st.svg; };
    const m = stem(0, 0, -2, -44, 0, -78, 2.3, c); s += dill(0, -12, -62, 40) + dill(0, -18, 60, 42) + dill(0, -36, -48, 34) + dill(0, -42, 50, 34);
    const a = stem(-1, -34, -14, -52, -28, -62, 1.3, c), b = stem(0, -44, 14, -58, 30, -66, 1.3, c);
    return s + a.svg + b.svg + m.svg + umbel(-28, -62, 17, 10, WHITE, c) + umbel(30, -66, 17, 10, WHITE, c) + umbel(0, -78, 27, 15, WHITE, c) + dill(-6, -4, -30, 24) + dill(6, -4, 34, 24);
  },
  rauvolfia() {
    let s = ''; const st = stem(0, 0, 1, -40, 0, -76, 2.6, ['#6E6650', '#96906C', '#C2BC92']); s += st.svg; [[.22, 27], [.46, 26], [.7, 23], [.92, 17]].forEach(([k, l], j) => { const [x, y] = st.at(k); [-104, 100, -72, 68].forEach((a, i) => { s += leaf(x, y, a * (1 - j * .13), l, l * .19, i < 2 ? GREEN.deep : GREEN.fresh, { s: .5, v: 4, b: a / 20, back: i === 0 }); }); });
    const head = (x, y, r) => Array.from({ length: 16 }, (_, i) => { const a = -100 + i * 13.5, k = r * (i % 2 ? 1 : .72), u = x + Math.sin(a * D) * k, v = y - Math.cos(a * D) * k; return `<path d="M${r1(x)} ${r1(y)}L${r1(u)} ${r1(v)}" stroke="#C4454E" stroke-width="1.1"/>` + bloom(u, v, 3.1, 5, ['#E3B4C2', '#FBE7EA', '#FFFFFF'], { a: i * 17 }); }).join('') + dot(x, y, 2, '#A8323E');
    s += `<path d="M0 -40q9 -8 16 -18M0 -48q-10 -4 -17 -12" stroke="#96906C" stroke-width="1.2" fill="none"/>` + head(0, -80, 17) + head(17, -58, 9) ;
    s += [[-17, -61], [-21, -57], [-15, -55], [-20, -64]].map(([x, y], i) => ball(x, y, 2.6, i % 2 ? DARK : ['#6A1B3A', '#97305A', '#D87C98'])).join('');
    return s + `<path d="M-2 -9C-3 -4 -8 -2 -11 1Q0 4 11 1C8 -2 3 -4 2 -9z" fill="#B98B56"/><path d="M.3 -9C1 -4 1 -1 2 2.4Q8 2 11 1C8 -2 3 -4 2 -9z" fill="#E2BE88"/><path d="M-1 -5Q-3 -1 -6 1M1 -4Q2 0 5 1.5" stroke="#8C6238" stroke-width=".5" fill="none"/>`;
  },
  crocus() {
    const cup = (x, h, a, k) => { const tx = x + Math.sin(a * D) * h, ty = -Math.cos(a * D) * h, st = stem(x * .5, -4, x, -h * .5, tx, ty, 3, ['#C9B4D8', '#E6D9EE', '#FFFFFF'], { taper: .9 }), L = 34 * k; return st.svg + `<g transform="translate(${r1(tx)} ${r1(ty)}) rotate(${a})">` + [[-26, 0], [26, 0], [-13, 1], [14, 1], [0, 2]].map(([q, t]) => `<path transform="rotate(${q})" d="M0 0C${-7 * k} ${-L * .3} ${-7.5 * k} ${-L * .75} 0 ${-L}C${7.5 * k} ${-L * .75} ${7 * k} ${-L * .3} 0 0z" fill="${['#8A63B4', '#B592D6', '#D4BAEA'][q > 15 ? 2 : q < -15 ? 0 : t === 2 ? 1 : q > 0 ? 2 : 1]}"/>`).join('') + `<path d="M-1.5 ${-L * .4}L-3 ${-L * .72}M1.500 ${-L * .4}L3.500 ${-L * .7}M0 ${-L * .4}V${-L * .78}" stroke="#E89A2E" stroke-width="1.1" stroke-linecap="round"/><path transform="rotate(0)" d="M0 0C${-6 * k} ${-L * .2} ${-6.5 * k} ${-L * .42} ${-2 * k} ${-L * .55}Q0 ${-L * .46} ${2.5 * k} ${-L * .56}C${6.5 * k} ${-L * .42} ${6 * k} ${-L * .2} 0 0z" fill="#C3A3E0"/><path d="M0 0C${2 * k} ${-L * .2} ${1.5 * k} ${-L * .4} ${2.5 * k} ${-L * .56}C${6.5 * k} ${-L * .42} ${6 * k} ${-L * .2} 0 0z" fill="#E2CFF2"/></g>`; };
    return cup(-16, 40, -20, .92) + cup(17, 44, 19, .95) + cup(-7, 62, -7, 1.050) + cup(8, 34, 7, .9) + cup(3, 70, 4, 1.1) + cup(-13, 22, -13, .8) + [[-9, 0, 7], [8, -1, 8]].map(([x, y, r]) => oval(x, y, r, r * .86, ['#5E3622', '#8E5A38', '#C48F62']) + `<path d="M${x - r * .5} ${y - r * .6}Q${x} ${y - r * 1.5} ${x + r * .4} ${y - r * .6}" fill="#7A4A2E"/>`).join('');
  },
  ephedra() {
    let s = ''; const c = ['#4F7A4A', '#6E9C5C', '#A6C77E']; for (let i = 0; i < 25; i++) { const a = -62 + i * 5.2 + ((i * 7) % 5 - 2), h = 98 - Math.abs(a) * .55 - ((i * 13) % 17), tx = Math.sin(a * D) * h, ty = -Math.cos(a * D) * h, st = stem((i % 5 - 2) * 1.2, 0, tx * .25, ty * .6, tx, ty, 1.5, i % 3 === 0 ? ['#3F6640', c[0], c[1]] : [c[0], c[i % 2 ? 1 : 2], c[2]], { taper: .6 }); s += st.svg; for (let j = 1; j < 7; j++) { const [x, y, q] = st.at(j / 7); s += `<path transform="translate(${r1(x)} ${r1(y)}) rotate(${r1(q)})" d="M-1.1 0h2.200" stroke="#8A6A3C" stroke-width=".8"/>`; } if (i % 3 === 1) { const [x, y] = st.at(.62); s += oval(x + 1.5, y - 1, 2.2, 2.9, RED, 20); } if (i % 4 === 2) { const [x, y] = st.at(.82); s += oval(x - 1.5, y - 1, 1.9, 2.5, RED, -20); } } return s;
  },
  mayapple() {
    const shade = (x, y, r, k, c, o = 0) => [-100, 104, -68, 70, -36, 38, 0].map((a, i) => `<g transform="translate(${x} ${y}) scale(1 ${k}) rotate(${a + o})"><path d="M0 0C${-r * .24} ${-r * .4} ${-r * .3} ${-r * .8} ${-r * .12} ${-r * .94}L0 ${-r * .8}L${r * .12} ${-r * .94}C${r * .3} ${-r * .8} ${r * .24} ${-r * .4} 0 0z" fill="${c[a > 10 ? 2 : a < -60 ? 0 : 1]}"/><path d="M0 0V${-r * .75}M0 ${-r * .4}L${-r * .13} ${-r * .66}M0 ${-r * .4}L${r * .13} ${-r * .66}" stroke="${c[0]}" stroke-width=".6" fill="none" opacity=".7"/></g>`).join('');
    const under = (x, y, r, c) => `<ellipse cx="${x}" cy="${y}" rx="${r * .95}" ry="${r * .2}" fill="${c[0]}"/>`;
    const m = stem(0, 0, 1, -28, 0, -48, 3.2, GREEN.lime, { taper: .8 }), a = stem(0, -48, -10, -62, -25, -70, 2, GREEN.lime, { taper: .8 }), b = stem(0, -48, 11, -66, 25, -80, 2, GREEN.lime, { taper: .8 });
    const g = GREEN.fresh; return oval(-6, -1, 6, 2.2, TAN, 6) + oval(6, -.5, 6.5, 2.2, TAN, -5) + a.svg + b.svg + m.svg + under(-25, -70, 27, g) + shade(-25, -70, 28, .78, g) + under(25, -80, 27, g) + shade(25, -80, 28, .78, g) + `<path d="M0 -48q3 8 6 11" stroke="#7FAF4B" stroke-width="1.2" fill="none"/>` + bloom(7, -32, 9.5, 7, WHITE, { q: .86, eye: '#E2C04A', w: .5 }) + oval(-9, -40, 4.2, 5, YEL, 8) + `<path d="M-1 -48q-6 1 -8 4" stroke="#7FAF4B" stroke-width="1" fill="none"/>`;
  },
  happytree() {
    const globe = (x, y, r, k) => k ? Array.from({ length: 26 }, (_, i) => { const a = i * 137.5 * D, q = Math.sqrt(i / 26) * r; return `<path d="M${r1(x)} ${r1(y)}L${r1(x + Math.cos(a) * q * 1.250)} ${r1(y + Math.sin(a) * q * 1.250)}" stroke="#FFFFFF" stroke-width=".6"/>` + dot(x + Math.cos(a) * q * 1.250, y + Math.sin(a) * q * 1.250, .8, '#D7E3B4'); }).join('') + dot(x, y, r * .5, '#EDF2D4') : Array.from({ length: 18 }, (_, i) => { const a = i * 137.5, q = Math.sqrt(i / 18) * r; return `<g transform="translate(${r1(x + Math.cos(a * D) * q * .6)} ${r1(y + Math.sin(a * D) * q * .6)}) rotate(${r1(a + 90)})"><ellipse rx="1.3" ry="${r * .5}" fill="${i % 3 ? '#8FAE4C' : '#C2D67E'}"/></g>`; }).join('');
    const [t, b] = tree(70, 5, ['#7C7468', '#A8A092', '#D6CFC0'], [[.6, -64, 28], [.66, 62, 29], [.82, -44, 31], [.86, 46, 32], [1, -16, 32], [1, 18, 30]], (st, i) => leaves(st, 6, 23, 6.2, i % 2 ? GREEN.fresh : GREEN.lime, { from: .3, s: .45, spread: 54, v: 5, shade: true, shrink: .15 }) + leaf(...st.at(1), 20, 5.5, GREEN.fresh, { v: 4 }));
    return b + t.svg + `<path d="M-2 -20q2 -1 4 .6M-2 -32q2 1 4 -.4M-1.8 -44q2 -.8 3.6 .5" stroke="#7C7468" stroke-width=".7" fill="none"/>` + globe(-22, -84, 6.5, 1) + globe(6, -98, 7.5, 1) + globe(31, -78, 6.5, 1) + globe(-37, -48, 6.5, 0) + globe(20, -50, 6.5, 0) + globe(-8, -62, 6, 0);
  },
  clover() {
    let s = ''; [[-32, 82], [32, 84], [-14, 98], [15, 102]].forEach(([a, h], i) => { const tx = Math.sin(a * D) * h, ty = -Math.cos(a * D) * h, st = stem(0, 0, tx * .3, ty * .55, tx, ty, 1.7, GREEN.fresh); s += st.svg; for (let j = 0; j < 6; j++) { const [x, y, q] = st.at(.14 + j * .11), d = j % 2 ? 1 : -1; s += `<path d="M${r1(x)} ${r1(y)}l${d * 7} -4" stroke="#579A53" stroke-width=".7"/>` + three(x + d * 7, y - 4, d * 48 + q * .4, 9.5, 2.7, j % 2 ? GREEN.fresh : GREEN.lime, { s: .6 }); }
      for (const [k, d, l] of [[.62, -1, 20], [.74, 1, 21], [.9, i % 2 ? -1 : 1, 0]]) { const [x, y, q] = st.at(k), r = l ? stem(x, y, x + d * 5, y - l * .5, x + d * 9, y - l, .8, GREEN.fresh) : st; if (l) s += r.svg; s += spike(r, 13, (u, v, z, e, w) => pea(u + e * .8, v, z + e * 128, 4.1 * w + 1.2, YEL), l ? .22 : .8, 1.020); } }); return s;
  },
  coca() {
    return bush([[-50, 62, 0], [50, 64, 0], [-28, 82, 0], [28, 84, 0], [-6, 96, 0], [9, 88, 0]], GREEN.lime, 9, 17, 5.2, { s: .5, spread: 52, shrink: .15, bark: ['#7A4636', '#A2654C', '#CE9676'], vc: '#E5F0B0', v: 2 }, (st, i) => { let s = ''; for (const k of [.36, .55, .72]) { const [x, y] = st.at(k); s += (i + k * 10 | 0) % 2 ? oval(x + 2.6, y + 3, 2.1, 3, RED, -12) + oval(x - 2, y + 2.6, 1.9, 2.8, RED, 12) : bloom(x + 2, y - 1, 3, 5, CREAM, { eye: '#E8CF6E' }); } return s; });
  },
  curare() {
    const t = stem(-1, 0, 5, -40, 0, -72, 6, BARK, { taper: .5 }), u = stem(0, -34, -9, -62, -5, -97, 2.6, BARK), v = stem(1, -48, 9, -70, 7, -95, 2.4, BARK);
    let s = fan(98) + u.svg + v.svg + t.svg + `<path d="M-2 -6q2.500 -12 2 -26M1.500 -10q1.800 -12 1.3 -30" stroke="#4A352B" stroke-width=".6" fill="none"/>`;
    const c = GREEN.deep; [[-14, 1], [-28, -1], [-42, 1], [-56, -1], [-70, 1], [-84, -1], [-96, 1]].forEach(([y, d], i) => { const x = d * (17 - i * .6), g = 24 - i * 1.3; s += `<path d="M${d * 3} ${y}q${d * 7} -8 ${x - d * 3} -5" stroke="#7E6150" stroke-width="1.1" fill="none"/><g transform="translate(${x} ${y - 5}) rotate(${d * 112})"><path d="M0 3C-5 6 ${-g * .62} 2 ${-g * .56} ${-g * .42}C${-g * .5} ${-g * .8} -3 ${-g * .92} 0 ${-g * 1.080}z" fill="${c[d > 0 ? 2 : 0]}"/><path d="M0 3C5 6 ${g * .62} 2 ${g * .56} ${-g * .42}C${g * .5} ${-g * .8} 3 ${-g * .92} 0 ${-g * 1.080}z" fill="${c[1]}"/><path d="M0 1V${-g}M0 0Q${-g * .3} ${-g * .2} ${-g * .42} ${-g * .5}M0 0Q${g * .3} ${-g * .2} ${g * .42} ${-g * .5}" stroke="#A9CFA4" stroke-width=".6" fill="none"/></g>`; });
    const grapes = (x, y) => [[0, 0], [-3.2, 3], [3.2, 3], [0, 5.5], [-1.8, 9], [2, 9], [0, 12.5]].map(([a, b], i) => oval(x + a, y + b, 2.3, 2.8, i % 3 ? ['#3A2436', '#5E3A58', '#A07E9C'] : ['#6A2E3E', '#9A4A5A', '#D08A92'])).join('');
    return s + grapes(-13, -48) + grapes(14, -62) + grapes(12, -30);
  },
  belladonna() {
    let s = bush([[-46, 70, 0], [46, 72, 0], [-20, 90, 0], [22, 92, 0], [0, 78, 0]], GREEN.deep, 7, 23, 6.8, { s: .38, v: 4, spread: 56, bark: ['#5E3E4C', '#86606C', '#B0909A'], tw: 2.2, shrink: .3 });
    const bl = (x, y, a) => `<path d="M${x} ${y}q${a > 180 ? 2 : -2} -5 0 -8" stroke="#5D9F66" stroke-width=".9" fill="none"/>` + bell(x, y, a, 13, 8.5, ['#3A1E34', '#6E3A56', '#A86C86'], { cup: GREEN.fresh[1], mouth: '#2A1424' });
    const be = (x, y) => bloom(x, y, 7, 5, [GREEN.deep[0], GREEN.fresh[1], GREEN.fresh[2]], { w: .34, q: .8 }) + ball(x, y - .5, 4.4, ['#0E0B16', '#262036', '#5C5278']);
    return s + bl(-30, -48, 190) + bl(-8, -66, 176) + bl(27, -58, 172) + bl(9, -38, 184) + be(-17, -34) + be(18, -76) + be(39, -38) + be(-37, -28) + be(-22, -80);
  },
  lemon() {
    const [t, b] = tree(56, 5, BARK, [[.62, -66, 26], [.68, 66, 27], [.8, -46, 33], [.84, 46, 33], [1, -22, 38], [1, 22, 38], [1, 0, 44]], (st, i) => leaves(st, 9, 17, 4.7, i % 2 ? GREEN.deep : GREEN.fresh, { from: .2, s: .45, spread: 56, shade: true, shrink: .1, v: 2 }) + leaf(...st.at(1), 14, 4, GREEN.lime));
    const lem = (x, y, a, k = 1) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${k})"><path d="M0 -10.5C2 -8.5 7.6 -7 7.6 0S2 8.5 0 10.5C-2 8.5 -7.6 7 -7.6 0S-2 -8.5 0 -10.5z" fill="#D99A1A"/><path d="M.5 -9.5C2.500 -8 7 -6.5 7 0S2.500 8 .5 9.5C-1.5 8 -5.5 6 -5.5 0S-1.5 -8 .5 -9.5z" fill="#F7CB3A"/><ellipse cx="2.8" cy="-2.5" rx="2.5" ry="4" fill="#FFEB94"/></g>` + leaf(x, y - 9 * k, a - 50, 8, 2.5, GREEN.fresh);
    return b + t.svg + lem(-26, -46, 10) + lem(25, -50, -8) + lem(-5, -60, 6, .95) + lem(12, -80, -10, .9) + lem(-22, -78, 12, .85) + lem(8, -38, 0, .9) + bloom(-36, -66, 5, 5, WHITE, { eye: '#F2C24A', w: .34 }) + bloom(31, -76, 5, 5, WHITE, { eye: '#F2C24A', w: .34, a: 20 }) + bloom(0, -99, 4.6, 5, WHITE, { eye: '#F2C24A', w: .34, a: 10 });
  },
  goatsrue() {
    let s = ''; [[-34, 78], [34, 80], [-13, 96], [13, 100]].forEach(([a, h], i) => { const tx = Math.sin(a * D) * h, ty = -Math.cos(a * D) * h, st = stem(0, 0, tx * .3, ty * .55, tx, ty, 1.9, GREEN.fresh); for (const [k, d] of [[.16, -1], [.3, 1], [.44, -1], [.56, 1]]) { const [x, y, q] = st.at(k); s += feather(x, y, q + d * 62, 27, 6, 10, 2.1, i % 2 ? GREEN.fresh : GREEN.blue, { s: .45, bend: d * 12 }); } s += st.svg + spike(st, 22, (x, y, q, e, k, j) => pea(x + e * 1.4 * k, y, q + e * (100 - 40 * (1 - k)), 7 * k + 1, j % 3 ? LILAC : ['#A894CC', '#DCD0EE', '#FFFFFF']), .6, 1); }); return s;
  },
  yam() {
    const V = ['#6B4A5E', '#8E6E84', '#BFA4B6']; let s = `<g transform="translate(6 0)">${fan(100)}</g>` + stem(5, -14, 1, -56, -4, -98, 1.5, V).svg + stem(7, -14, 12, -56, 17, -100, 1.5, V).svg;
    const heart = (x, y, a, g, c) => `<g transform="translate(${r1(x)} ${r1(y)}) rotate(${a})"><path d="M0 0C-2 4 ${-g * .6} 4 ${-g * .54} ${-g * .34}C${-g * .46} ${-g * .72} -2 ${-g * .8} 0 ${-g * 1.150}z" fill="${c[a > 0 ? 2 : 0]}"/><path d="M0 0C2 4 ${g * .6} 4 ${g * .54} ${-g * .34}C${g * .46} ${-g * .72} 2 ${-g * .8} 0 ${-g * 1.150}z" fill="${c[a > 0 ? 1 : 2]}"/><path d="M0 0V${-g}M0 0Q${-g * .36} ${-g * .2} ${-g * .2} ${-g * .72}M0 0Q${g * .36} ${-g * .2} ${g * .2} ${-g * .72}" stroke="${c[0]}" stroke-width=".55" fill="none" opacity=".8"/></g>`;
    [[-26, -1], [-34, 1], [-46, -1], [-55, 1], [-67, -1], [-76, 1], [-88, -1], [-98, 1]].forEach(([y, d], i) => { s += `<path d="M${6 + d * 5} ${y}q${d * 4} -5 ${d * 8} -2" stroke="#8A6A7E" stroke-width=".8" fill="none"/>` + heart(6 + d * 13, y - 2, d * 118, 19 - i * .7, i % 2 ? GREEN.fresh : GREEN.lime); });
    // the tuber sits half above the ground, plated like a tortoise
    let u = `<path d="M-28 1C-31 -14 -18 -24 -3 -24S25 -14 23 1Q-3 7 -28 1z" fill="#6A4A34"/><path d="M-6 3C-2 -8 0 -18 -3 -24C12 -24 25 -14 23 1Q10 4 -6 3z" fill="#8A6446"/>`;
    for (const [x, y, r] of [[-20, -7, 6], [-9, -14, 6.5], [3, -16, 6.5], [13, -9, 6], [-7, -3, 6.5], [5, -4, 6], [-22, 0, 4], [18, -1, 4.5], [-15, -18, 4]]) u += `<path d="${Array.from({ length: 6 }, (_, i) => `${i ? 'L' : 'M'}${r1(x + Math.cos(i * 60 * D) * r)} ${r1(y + Math.sin(i * 60 * D) * r * .8)}`).join('')}z" fill="#A47C58"/><path d="${Array.from({ length: 6 }, (_, i) => `${i ? 'L' : 'M'}${r1(x + .7 + Math.cos(i * 60 * D) * r * .62)} ${r1(y - .6 + Math.sin(i * 60 * D) * r * .48)}`).join('')}z" fill="${x > -4 ? '#D9B48C' : '#C09A74'}"/>`;
    return s + `<g transform="translate(.5 1) scale(.8)">${u}</g>`;
  },
  periwinkle() {
    let s = bush([[-56, 52, 0], [56, 54, 0], [-34, 70, 0], [34, 72, 0], [-12, 82, 0], [13, 86, 0]], GREEN.deep, 6, 16, 5, { pair: true, s: .55, spread: 58, bark: GREEN.olive, v: 3, rib: '#CFE6B4', rw: .7, shrink: .25 });
    return s + [[-44, -32, 8.5], [-38, -58, 9], [-14, -80, 9.5], [13, -85, 9.5], [40, -60, 9], [45, -32, 8.5], [0, -56, 9], [-20, -44, 8], [23, -46, 8.5], [4, -30, 7.5]].map(([x, y, r], i) => bloom(x, y, r, 5, i % 4 === 3 ? ['#D9C6D4', '#F6EAF1', '#FFFFFF'] : PINK, { a: i * 29, w: .52, eye: '#A82A5E', er: .2, eye2: '#FCE79A' })).join('');
  },
  yew() {
    const c = ['#17402F', '#25604A', '#5B9A72']; const [t, b] = tree(82, 6, ['#6E3428', '#98503C', '#C98468'], [[.24, -72, 40, 4], [.28, 72, 41, 4], [.42, -66, 38, 3], [.46, 66, 38, 3], [.6, -58, 33, 2], [.64, 58, 33, 2], [.78, -48, 27, 0], [.82, 48, 26, 0], [.9, -30, 20, 0], [.92, 32, 19, 0], [.99, 1, 17, 0]], (st, i) => { let s = ''; for (let j = 0; j < 22; j++) { const [x, y, a] = st.at(.1 + j * .041), l = 10 - j * .22; s += leaf(x, y, a - 62, l, 1.250, c, { s: .5, back: true, rw: .2 }) + leaf(x, y, a + 62, l, 1.250, j % 3 ? c : [c[1], c[2], '#8FC494'], { s: .5, rw: .2 }); } for (const k of [.4, .75]) { const [x, y] = st.at(k + (i % 3) * .06); s += ball(x + (i % 2 ? 2 : -2), y + 4, 2.9, ['#A81E2C', '#E0393E', '#FF9A84']) + dot(x + (i % 2 ? 2 : -2), y + 5.2, 1.1, '#3A1A20'); } return s; });
    return t.svg + `<path d="M-2.4 -4q1 -8 .4 -14M1.400 -3q.8 -9 .2 -17" stroke="#5A2A20" stroke-width=".7" fill="none"/>` + b;
  },
  foxglove() {
    let s = ''; [[-82, 40], [82, 40], [-60, 44], [61, 45], [-36, 40], [38, 40]].forEach(([a, l], i) => { s += leaf(0, -1, a, l, 9, i < 2 ? GREEN.deep : GREEN.fresh, { s: .5, v: 5, b: a / 9, back: i % 2 === 0 }); });
    const spire = (x, a, h, c, k) => { const st = stem(x * .3, 0, x * .6, -h * .5, x + Math.sin(a * D) * h, -Math.cos(a * D) * h, 2.6, GREEN.fresh); return st.svg + spike(st, 19, (u, v, q, d, z, i) => z < .5 ? oval(u + d * 2, v, 1.7, 2.3, i > 16 ? GREEN.lime : c, d * 40) : bell(u + d * .8, v, d * (118 + 12 * z), 13 * z * k, 9.5 * z * k, c, { spots: '#7A1F4E', mouth: '#FBE3EC' }), .3, 1); };
    return s + spire(-22, -7, 78, ['#8A5AA8', '#B383CC', '#DBBBE8'], .82) + spire(23, 6, 84, ['#D9A9BC', '#F6DCE4', '#FFFFFF'], .84) + spire(0, 0, 108, ['#A83A76', '#D9669C', '#F5A5C4'], 1) + leaf(0, 0, -18, 24, 6.5, GREEN.fresh, { v: 4 }) + leaf(2, 0, 24, 24, 6.5, GREEN.lime, { v: 4 });
  },
  willow() {
    const c = ['#6F8B62', '#96B07E', '#CBDCAA'], t = stem(0, 0, 5, -44, -2, -84, 8, ['#5E5144', '#857562', '#B3A288'], { taper: .4 }); let s = '';
    const frond = (x, y, dx, l, i) => { const st = stem(x, y, x + dx * 1.1, y - 9, x + dx * 1.250, y + l, .9, ['#8A8A4A', '#B0AE62', '#D6D48C'], { taper: .4 }); return st.svg + leaves(st, 15, 11, 1.7, i % 2 ? c : GREEN.silver, { from: .16, to: 1, spread: 32, s: .4, shrink: .15, lift: 0, shade: true }); };
    [[-6, 0], [5, 0], [-2, 1]].forEach(([dx], j) => { const b = stem(0, -56 - j * 12, dx * 2, -78 - j * 6, dx * 4, -92 - j * 3, 3, ['#5E5144', '#857562', '#B3A288']); s += b.svg; });
    [[-22, -88, -14, 58], [18, -88, 14, 56], [-14, -94, -15, 62], [12, -95, 14, 64], [-8, -90, -10, 48], [8, -92, 12, 46], [-2, -98, -8, 50], [2, -98, 9, 48], [-18, -86, -20, 40], [16, -87, 20, 42], [-5, -96, -4, 34], [5, -97, 4, 32], [-1, -95, 1, 28]].forEach(([x, y, dx, l], i) => { s += frond(x * .7, y, dx, l, i); });
    return t.svg + `<path d="M-2.5 -8q1.500 -10 .5 -20M1 -5q1.800 -12 1.3 -26M3 -14q.5 -8 .6 -14" stroke="#4A3F34" stroke-width=".9" fill="none"/>` + s + peel(-1.7, 4.3, -32, 17, ['#DDB586', '#F6DDB4'], ['#6E5F50', '#A8957C']);
  },
  wormwood() {
    let s = ''; [[-34, 74], [34, 76], [-14, 92], [14, 94], [0, 104]].forEach(([a, h], i) => { const tx = Math.sin(a * D) * h, ty = -Math.cos(a * D) * h, st = stem(0, 0, tx * .3, ty * .55, tx, ty, 2, ['#6E7A3A', '#94A152', '#C0CB80']); s += st.svg; for (let j = 0; j < 7; j++) { const [x, y, q] = st.at(.12 + j * .115), d = j % 2 ? 1 : -1; s += lace(x, y, q + d * 60, 27 - j * 2.4); } for (let j = 0; j < 13; j++) { const [x, y] = st.at(.66 + j * .028), d = j % 2 ? 1 : -1, k = 6 * (1 - j / 15); s += `<path d="M${r1(x)} ${r1(y)}l${r1(d * k)} ${r1(-k * .5)}" stroke="#94A152" stroke-width=".5"/>` + dot(x + d * k, y - k * .5, 1.5, '#E8C73C') + dot(x + d * k + .4, y - k * .5 - .4, .7, '#FFF0A0') + dot(x + d * k * .5, y - k * .3 + 1, 1.2, '#D9B22E'); } }); return s;
  },
  cinchona() {
    const [t, b] = tree(66, 6.6, ['#6E4A38', '#A07258', '#D3A684'], [[.56, -66, 26], [.62, 64, 27], [.8, -48, 31], [.84, 48, 31], [1, -22, 32], [1, 22, 32]], (st, i) => leaves(st, 5, 26, 7.6, i % 2 ? GREEN.deep : GREEN.fresh, { from: .3, pair: false, s: .48, spread: 56, v: 5, vc: '#E08A78', rib: '#C4584E', rw: .9, shade: true, shrink: .1 }) + leaf(...st.at(1), 23, 6.6, GREEN.fresh, { s: .48, v: 5, vc: '#E08A78', rib: '#C4584E', rw: .9 }));
    const pan = (x, y, r) => Array.from({ length: 20 }, (_, i) => { const a = -88 + i * 9.3, k = r * [.55, .8, 1][i % 3], u = x + Math.sin(a * D) * k, v = y - Math.cos(a * D) * k * 1.050; return `<path d="M${r1(x)} ${r1(y)}L${r1(u)} ${r1(v)}" stroke="#D77A86" stroke-width=".9"/>` + bloom(u, v, 2.9, 5, ['#E08C9C', '#F8C6CC', '#FFF0EE'], { a: i * 23, eye: '#FFFFFF' }); }).join('');
    return b + t.svg + pan(0, -82, 19) + pan(-31, -64, 13) + pan(32, -66, 13) + peel(-2.7, 2.9, -34, 21, ['#E9B98C', '#FAD9B2'], ['#8A5A40', '#D3A684']);
  },
  poppy() {
    const c = GREEN.blue; let s = ''; const lf = (x, y, a, l) => leaf(x, y, a, l, l * .2, c, { s: .3, v: 5, b: a / 9, vc: '#DCEBDD' });
    s += lf(0, 0, -66, 40) + lf(0, 0, 66, 41) + lf(0, 0, -34, 38) + lf(0, 0, 36, 38);
    const st = [stem(-3, 0, -14, -46, -28, -72, 1.9, c, { taper: .7 }), stem(3, 0, 12, -40, 31, -64, 1.9, c, { taper: .7 }), stem(0, 0, 2, -50, 1, -84, 2.2, c, { taper: .7 }), stem(1, 0, 14, -26, 17, -44, 1.5, c, { taper: .7 })];
    s += st.map(q => q.svg).join('') + lf(...st[0].at(.45).slice(0, 2), -44, 22) + lf(...st[2].at(.42).slice(0, 2), 42, 25) + lf(...st[1].at(.5).slice(0, 2), 74, 18) + lf(...st[2].at(.62).slice(0, 2), -46, 18);
    const flower = (x, y, R, k) => `<g transform="translate(${r1(x)} ${r1(y)}) scale(${k})">` + [[-70, 0], [72, 2], [-26, 1], [30, 2]].map(([a, i]) => `<path transform="rotate(${a})" d="M0 0C${-R * .5} ${-R * .2} ${-R * .78} ${-R * .78} ${-R * .3} ${-R}Q0 ${-R * .86} ${R * .3} ${-R * 1.020}C${R * .78} ${-R * .78} ${R * .5} ${-R * .2} 0 0z" fill="${['#A878B4', '#CFA4D4', '#EFD3EE'][i]}"/><path transform="rotate(${a})" d="M0 0C${-R * .2} ${-R * .1} ${-R * .24} ${-R * .4} 0 ${-R * .46}S${R * .2} ${-R * .1} 0 0z" fill="#6A2E66" opacity=".85"/>`).join('') + `<path transform="rotate(0)" d="M0 3C${-R * .7} ${R * .16} ${-R * .86} ${-R * .3} ${-R * .52} ${-R * .44}Q0 ${-R * .2} ${R * .52} ${-R * .46}C${R * .86} ${-R * .3} ${R * .7} ${R * .16} 0 3z" fill="#DDB8E0"/><path d="M0 3C${R * .1} ${-R * .1} ${R * .2} ${-R * .2} ${R * .52} ${-R * .46}C${R * .86} ${-R * .3} ${R * .7} ${R * .16} 0 3z" fill="#F7E3F5"/>` + oval(0, -R * .36, 3.4, 4, ['#6E9A80', '#8FB797', '#C4DEBE']) + Array.from({ length: 13 }, (_, i) => dot(Math.cos((200 + i * 11.6) * D) * 6.6, -R * .34 + Math.sin((200 + i * 11.6) * D) * 5.5, .9, '#F2D98A')).join('') + '</g>';
    return s + poppyHead(...st[0].at(1).slice(0, 2), .95, true) + flower(...st[1].at(1).slice(0, 2), 19, 1) + poppyHead(...st[2].at(1).slice(0, 2), 1.150, true) + `<g transform="translate(17 -44) rotate(160)"><path d="M0 0C-6 -3 -5 -13 0 -16C5 -13 6 -3 0 0z" fill="#8FB797"/><path d="M0 0C-1 -5 -1 -11 0 -16C5 -13 6 -3 0 0z" fill="#C4DEBE"/></g>`;
  },
};

/* ---------- pots, and the picture ---------- */
const POT = [
  { a: ['#8E4A34', '#C2714F', '#EBA57C'] },                         // clay
  { a: ['#B9C2D8', '#E6EAF4', '#FFFFFF'], line: '#3E63A8' },         // blue and white
  { a: ['#6D9486', '#9CC0AE', '#D5E9DA'], line: '#4E7A6A' },         // celadon
  { a: ['#A9731F', '#E3B347', '#FFEFB2'], line: '#8E3A5C' },         // gilded
];
const TOP = 118;   // the soil, in the picture
function pot(tier) {
  const { a, line } = POT[tier], g = `p${tier}`;
  const band = line ? (tier === 1 ? `<path d="M46 130q3.500 -4 7 0t7 0t7 0t7 0" stroke="${line}" stroke-width="1" fill="none"/><path d="M45.500 126.5h29M47.500 134.5h25" stroke="${line}" stroke-width=".7"/>` : tier === 2 ? `<path d="M46.500 131h27" stroke="${line}" stroke-width=".6" opacity=".7"/><path d="M50 127l2 7M56 127l1 8M63 127l-.5 8M70 127l-2 7" stroke="${line}" stroke-width=".5" opacity=".55"/>` : `<path d="M46 128.5h28M47.500 134h25" stroke="#FFF6CF" stroke-width=".7"/><path d="M52 131.2h16" stroke="${line}" stroke-width="2.2" stroke-linecap="round"/><path d="M57 131.2h6" stroke="#FFEFB2" stroke-width=".7"/>`) : `<path d="M46 127.5h28" stroke="#8E4A34" stroke-width=".6" opacity=".5"/>`;
  return [`<defs><linearGradient id="${g}" x1="0" x2="1"><stop offset="0" stop-color="${a[0]}"/><stop offset=".55" stop-color="${a[1]}"/><stop offset="1" stop-color="${a[2]}"/></linearGradient><radialGradient id="hsh"><stop offset="0" stop-color="#4A2F6A" stop-opacity=".45"/><stop offset=".6" stop-color="#8A4A6A" stop-opacity=".2"/><stop offset="1" stop-color="#E08A5A" stop-opacity="0"/></radialGradient></defs><ellipse cx="54" cy="141" rx="24" ry="4" fill="url(#hsh)"/><ellipse cx="60" cy="${TOP}" rx="16.5" ry="3.2" fill="${a[0]}"/><ellipse cx="60" cy="${TOP + .4}" rx="14.8" ry="2.4" fill="#4A3228"/>`,
    `<path d="M43.500 ${TOP}q16.500 6.4 33 0l-.6 5q-16 5 -31.8 0z" fill="url(#${g})"/><path d="M45.300 ${TOP + 5.8}q14.700 4 29.4 0L71 139.5q-11 3 -22 0z" fill="url(#${g})"/><path d="M45.300 ${TOP + 5.8}q14.700 4 29.4 0l-.3 1.6q-14.4 4 -28.8 0z" fill="rgba(50,25,60,.2)"/>${band}`];
}
// Low green round its foot, for a planter box
const cover = () => Array.from({ length: 26 }, (_, i) => { const x = -42 + (i * 17 % 26) * 3.4, y = -6 + i * .5, a = ((i * 41) % 90) - 45; return leaf(x, y - 1, a, 8 + (i * 3) % 5, 2.4, i % 3 ? GREEN.olive : GREEN.fresh, { s: .5, rw: .3 }) + (i % 4 === 1 ? bloom(x + 1, y - 9, 2, 5, i % 8 === 1 ? PINK : CREAM, { eye: '#F2C24A', a: i * 20 }) : ''); }).join('');
const tierOf = id => Math.min(3, Math.floor(HERBS.findIndex(h => h.id === id) / 10));
const drawn = {};
const plant = id => drawn[id] ||= PLANT[id]();
// The whole drawing: in its pot, or bare (its foot at (60, 118) all the same)
export function herbSvg(id, bare) {
  const k = .97, g = `<g transform="translate(60 ${TOP}) scale(${k})">${bare ? cover() : ''}${plant(id)}</g>`, [back, front] = bare ? ['', ''] : pot(tierOf(id));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 150" width="360" height="450">${back}${g}${front}</svg>`;
}
export const FOOT = TOP / 150;
const urls = {}, pics = {};
export const herbUrl = (id, bare) => urls[id + (bare ? '-' : '')] ||= 'data:image/svg+xml,' + encodeURIComponent(herbSvg(id, bare));
// The picture the jog lays down: painted once, kept
export function herbPic(id, bare) { const k = id + (bare ? '-' : ''); if (!pics[k]) { pics[k] = new Image(); pics[k].src = herbUrl(id, bare); } return pics[k]; }
