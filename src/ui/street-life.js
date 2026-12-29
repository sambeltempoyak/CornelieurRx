// Street life, the open-world way: people, cars, buses and boats exist only
// around the part of the city on screen. They appear just outside the view,
// walk the streets from corner to corner, and are forgotten once they are far
// behind. A few dozen at most are alive, however large the town grows.
//
// The city's streets form a diamond lattice: a corner every (dx, dy), where
// u + v is odd, and a street from each corner to its four diagonal neighbours.
import { CITY } from './buildings/art.js';
import { calm, gap, nextPicture, noPicture } from './rest.js';

const G = CITY.grid || { x0: 312, y0: 285, dx: 150, dy: 75, uMin: 0, uMax: 51, vMin: -1, vMax: 3, road: 536, prom: 522, river: [566, 622] };
const NS = 'http://www.w3.org/2000/svg';
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];

/* ------------------------------- drawings ------------------------------- */
const COATS = ['#C8605C', '#4D7B90', '#E3B93C', '#6F8F7A', '#8E72D2', '#F09A6C', '#34474A', '#E57F9C', '#F2EDE4', '#7A5A44'];
const SKIN = ['#F1C9A5', '#D9A47C', '#A8744F', '#7A5238', '#F6D7BC'];
const HAIR = ['#2E2A2A', '#5E4637', '#A8744F', '#D9B45A', '#8A8F94'];
const shade = (w, o = 0.2) => `<ellipse cx="-2" cy="0" rx="${w}" ry="${w * 0.36}" fill="#3A2A4A" opacity="${o}"/>`;
function person(o = {}) {
  const c = o.coat || pick(COATS), s = pick(SKIN), h = pick(HAIR), legs = pick(['#34474A', '#5E4637', '#4A5A7A', '#2E2A2A']);
  return `${shade(3.4)}<g class="sl-walk"><path class="sl-la" d="M-1.300 -4.200v4" stroke="${legs}" stroke-width="1.500" stroke-linecap="round"/><path class="sl-lb" d="M1.100 -4.200v4" stroke="${legs}" stroke-width="1.500" stroke-linecap="round"/>
    <path d="M-2.300 -4.200c-.300-3 .300-5.200 2.200-5.200s2.600 2.200 2.300 5.200z" fill="${c}"/><path d="M.600 -9.300c1.300.300 1.800 2.300 1.600 5.100h-1.400z" fill="#fff" opacity=".22"/>
    <circle cx="0" cy="-10.900" r="1.750" fill="${s}"/><path d="M-1.800 -11.200a1.800 1.800 0 0 1 3.600 0c-1.100-.700-2.500-.700-3.600 0z" fill="${h}"/>${o.extra || ''}</g>`;
}
const dog = c => `<g transform="translate(5 0)">${shade(2.2, 0.16)}<g class="sl-walk"><path d="M-1.800 -2.600h3.400l1.200-1.300.700 1.600-.900.700v1.600h-.900v-1.300h-2.300v1.300h-.900z" fill="${c}"/><path d="M-1.800 -2.600l-1.300-1.200" stroke="${c}" stroke-width=".7" stroke-linecap="round"/></g><path d="M1.500 -3l-5.600-4" stroke="#5E4637" stroke-width=".3"/></g>`;
const bike = () => { const c = pick(COATS), s = pick(SKIN);
  return `${shade(5)}<g><circle cx="-4" cy="-2.300" r="2.300" fill="none" stroke="#34474A" stroke-width=".7"/><circle cx="4" cy="-2.300" r="2.300" fill="none" stroke="#34474A" stroke-width=".7"/><path d="M-4 -2.300l3-4h4l1 4M-1 -6.300l1.800 4h3.200M3 -6.300l-.500-1.300h1.500" fill="none" stroke="${pick(['#C8605C', '#4D7B90', '#E3B93C'])}" stroke-width=".7"/>
    <path d="M-1.600 -7c0-3 1.300-4.600 3.600-4.300l-.800 2.600 2 1.400" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="2.600" cy="-12.600" r="1.600" fill="${s}"/><path d="M1 -13.200a1.700 1.700 0 0 1 3.300-.200z" fill="#34474A"/></g>`; };
// A box seen the way the city is drawn, heading down the screen to the right; mirrored for the other street.
function isoCar(o) {
  const { len, wid, h, body, glass = '#3F5363', roof = body, top = 0.55, cab = 0.5 } = o;
  const a = [len * 0.894, len * 0.447], b = [wid * 0.894, -wid * 0.447];
  const P = (i, j, z = 0) => `${(a[0] * i + b[0] * j).toFixed(1)},${(a[1] * i + b[1] * j - z).toFixed(1)}`;
  const face = (pts, fill, op) => `<polygon points="${pts.join(' ')}" fill="${fill}"${op ? ` opacity="${op}"` : ''}/>`;
  const box = (i0, i1, j0, j1, z0, z1, col) => face([P(i0, j0, z0), P(i1, j0, z0), P(i1, j0, z1), P(i0, j0, z1)], col) + face([P(i0, j0, z0), P(i1, j0, z0), P(i1, j0, z1), P(i0, j0, z1)], '#3A2A4A', 0.3)
    + face([P(i1, j0, z0), P(i1, j1, z0), P(i1, j1, z1), P(i1, j0, z1)], col) + face([P(i1, j0, z0), P(i1, j1, z0), P(i1, j1, z1), P(i1, j0, z1)], '#fff', 0.12)
    + face([P(i0, j0, z1), P(i1, j0, z1), P(i1, j1, z1), P(i0, j1, z1)], col) + face([P(i0, j0, z1), P(i1, j0, z1), P(i1, j1, z1), P(i0, j1, z1)], '#fff', 0.3);
  const ci0 = -0.5 + (1 - cab) * 0.45, ci1 = ci0 + cab, hb = h * top;
  return `<polygon points="${P(-0.56, -0.62)} ${P(0.56, -0.62)} ${P(0.56, 0.5)} ${P(-0.56, 0.5)}" fill="#3A2A4A" opacity=".22" transform="translate(-2.500 1.200)"/>`
    + box(-0.5, 0.5, -0.5, 0.5, 0.8, hb, body) + box(ci0, ci1, -0.44, 0.44, hb, h, glass) + face([P(ci0, -0.44, h), P(ci1, -0.44, h), P(ci1, 0.44, h), P(ci0, 0.44, h)], roof)
    + face([P(ci0, -0.44, h), P(ci1, -0.44, h), P(ci1, 0.44, h), P(ci0, 0.44, h)], '#fff', 0.28) + (o.sign ? `<polygon points="${P(-0.1, -0.2, h)} ${P(0.1, -0.2, h)} ${P(0.1, 0.2, h + 1.4)} ${P(-0.1, 0.2, h + 1.4)}" fill="${o.sign}"/>` : '')
    + `<circle cx="${(a[0] * -0.3 + b[0] * -0.5).toFixed(1)}" cy="${(a[1] * -0.3 + b[1] * -0.5 - 0.6).toFixed(1)}" r="1.300" fill="#2E2A2A"/><circle cx="${(a[0] * 0.3 + b[0] * -0.5).toFixed(1)}" cy="${(a[1] * 0.3 + b[1] * -0.5 - 0.6).toFixed(1)}" r="1.300" fill="#2E2A2A"/>`;
}
const CARS = [
  () => isoCar({ len: 15, wid: 7.5, h: 6, body: pick(['#8FA3AD', '#C8605C', '#E9DFCC', '#6F8F7A', '#4D7B90', '#E3B93C', '#B9A7D6']) }),
  () => isoCar({ len: 17.5, wid: 7.8, h: 7.6, body: '#232023', top: 0.6, cab: 0.66, sign: '#F2C53D' }), // a London black cab, its light on
  () => isoCar({ len: 19, wid: 8.5, h: 9.5, body: pick(['#F2EDE4', '#9CC4BA', '#F09A6C']), top: 0.95, cab: 0.26, glass: '#3F5363' }), // a van
  () => isoCar({ len: 30, wid: 9, h: 15, body: '#C5403A', top: 0.4, cab: 0.96, glass: '#C5403A', roof: '#D9605A' }) // a bus down a side street
    + `<path d="M-11.500 -10.500l23.300 11.600M-11.500 -5.200l23.300 11.600" stroke="#F6E7C8" stroke-width="2" opacity=".85"/>`,
];
// The riverside road is seen from the side.
const sideBus = () => `<ellipse cx="0" cy="0" rx="25" ry="2.600" fill="#3A2A4A" opacity=".22"/><rect x="-23" y="-27" width="46" height="24" rx="3" fill="#C5403A"/><rect x="-23" y="-27" width="46" height="5" rx="2.500" fill="#fff" opacity=".2"/>
  <rect x="-20" y="-23" width="40" height="6.500" rx="1.200" fill="#F6E7C8"/><rect x="-20" y="-13.500" width="31" height="6.500" rx="1.200" fill="#F6E7C8"/><rect x="13" y="-13.500" width="7" height="10.500" fill="#A8322D"/><circle cx="-13" cy="-2.600" r="3" fill="#2E2A2A"/><circle cx="12" cy="-2.600" r="3" fill="#2E2A2A"/>`;
const sideTram = () => `<ellipse cx="0" cy="0" rx="38" ry="2.600" fill="#3A2A4A" opacity=".22"/><path d="M-6 -26l6-6 6 6" fill="none" stroke="#34474A" stroke-width="1"/><rect x="-36" y="-25" width="72" height="22" rx="4" fill="#EAD9BC"/><rect x="-36" y="-11" width="72" height="8" rx="3" fill="#3F9393"/>
  ${[-31, -15, 5, 21].map(x => `<rect x="${x}" y="-21.500" width="11" height="8" rx="1" fill="#9CC4D2"/>`).join('')}<rect x="-2.500" y="-23" width="5" height="19" fill="#D9BFA6"/><circle cx="-22" cy="-2.400" r="2.600" fill="#2E2A2A"/><circle cx="22" cy="-2.400" r="2.600" fill="#2E2A2A"/>`;
const sideCab = () => `<ellipse cx="0" cy="0" rx="12" ry="1.800" fill="#3A2A4A" opacity=".22"/><path d="M-11 -2.500v-4.500l3-1 2.500-4.500h9l3 4.500 4 1.200v4.300z" fill="${pick(['#2E2A2A', '#8FA3AD', '#6F8F7A', '#E9DFCC'])}"/><path d="M-4.600 -11.600h3.600v3.800h-5.400zM.200 -11.600h3.600l2.200 3.800h-5.800z" fill="#9CC4D2"/><circle cx="-6" cy="-2.200" r="2" fill="#2E2A2A"/><circle cx="6.500" cy="-2.200" r="2" fill="#2E2A2A"/>`;
const sail = () => `<g class="sl-bob"><path d="M-9 -1h18l-3 4h-12z" fill="#9A6A4A"/><path d="M0 -1v-17" stroke="#5E4637" stroke-width=".8"/><path d="M1 -17l8 14h-8z" fill="#F6EFE2"/><path d="M-1 -14l-6 11h6z" fill="#EADFCB"/></g><path d="M-16 4h9M-13 6.500h5" stroke="#fff" stroke-opacity=".55" stroke-width=".8" stroke-linecap="round"/>`;
const barge = () => `<g class="sl-bob"><path d="M-22 -3h44l-4 6h-36z" fill="#34474A"/><rect x="-15" y="-7" width="8" height="4" fill="#C8605C"/><rect x="-6" y="-7" width="8" height="4" fill="#4D7B90"/><rect x="3" y="-7" width="8" height="4" fill="#E3B93C"/><rect x="13" y="-9" width="6" height="6" fill="#E9DFCC"/></g><path d="M-34 5h11M-31 7.500h6" stroke="#fff" stroke-opacity=".55" stroke-width=".8" stroke-linecap="round"/>`;
const rower = () => `<g class="sl-bob"><path d="M-12 0c6 2.400 18 2.400 24 0l-2 1.800c-6 1.500-14 1.500-20 0z" fill="#E9DFCC"/><circle cx="-3" cy="-3" r="1.500" fill="#D9A47C"/><circle cx="4" cy="-3" r="1.500" fill="#A8744F"/><path d="M-3 -1.500l-6 5M4 -1.500l-6 5" stroke="#5E4637" stroke-width=".5"/></g>`;

// kind: [weight, speed in city units a second, distance from the middle of the street, drawing]
const STREET = [
  ['walker', 46, [5.5, 8], 12.5, () => person()],
  ['pair', 8, [5.5, 7], 12.5, () => `${person()}<g transform="translate(4.200 1.400)">${person()}</g>`],
  ['dog', 8, [5.5, 7.5], 12.5, () => `${person()}${dog(pick(['#7A5A44', '#E9DFCC', '#2E2A2A', '#D9B45A']))}`],
  ['jogger', 7, [13, 16], 11.5, () => person({ coat: pick(['#F09A6C', '#E57F9C', '#9CC4BA']) })],
  ['bike', 9, [20, 26], 7.5, bike],
  ['car', 10, [30, 38], 4.2, CARS[0]], ['cab', 9, [30, 36], 4.2, CARS[1]], ['van', 3, [26, 32], 4.2, CARS[2]], ['bus', 2, [22, 26], 4.2, CARS[3]],
];
const TOTAL = STREET.reduce((n, k) => n + k[1], 0);
const kindOf = () => { let r = Math.random() * TOTAL; for (const k of STREET) { r -= k[1]; if (r <= 0) return k; } return STREET[0]; };
const WHEELED = new Set(['car', 'cab', 'van', 'bus']);

// No CSS animation in here: a looping animation inside the city's drawing is what made the full town slow.
// Every step, bob and sway is one transform a frame, set below.
const CSS = `.sl{transition:opacity .5s;pointer-events:none}.sl.in{opacity:0}`;

/* -------------------------------- the life -------------------------------- */
export function streetLife({ box, layer, scale, lively = 0 }) {
  if (!box || !layer) return { stop() {}, set() {} };
  let capN = 99, alive = true, raf = 0, last = 0, since = 0, lastLeft = box.scrollLeft, rushed = 9, hushed = false, sc = scale, busy = lively, firstFill = true;
  const style = document.createElementNS(NS, 'style'); style.textContent = CSS; layer.appendChild(style);
  const all = [], fast = n => WHEELED.has(n.kind) || n.kind === 'bike' || n.lane === 'road';
  // the river's drifting wave layers (drawn by the city) are stepped here too, instead of by a CSS animation
  const water = [...(layer.ownerSVGElement || layer).querySelectorAll('.cq-flow')].map(el => ({ el, p: parseFloat(el.style.getPropertyValue('--p')) || 500, d: parseFloat(el.style.getPropertyValue('--d')) || 40 }));
  const view = m => [(box.scrollLeft) / sc - m, (box.scrollLeft + box.clientWidth) / sc + m];
  const okNode = (u, v) => u >= G.uMin && u <= G.uMax && v >= G.vMin && v <= G.vMax && ((u + v) & 1) === 1;
  const at = (u, v) => [G.x0 + u * G.dx, G.y0 + v * G.dy];
  const el = (html, x, y, fade) => { const g = document.createElementNS(NS, 'g'); g.setAttribute('class', fade ? 'sl in' : 'sl'); g.innerHTML = html; g.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`); return g; };
  // put it where it belongs among the buildings: after everything that stands further back
  function place(n) {
    let ref = null;
    for (const c of layer.children) { if (c === n.g || c === style) continue; const y = c.dataset.y; if (y !== undefined && +y > n.z) { ref = c; break; } }
    if (n.g.nextSibling !== ref || !n.g.parentNode) layer.insertBefore(n.g, ref);
    if (n.fade) { n.fade = false; requestAnimationFrame(() => n.g.classList.remove('in')); }
  }
  const nextTurn = n => {
    const opts = [];
    for (const [du, dv] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { if (du === -n.du && dv === -n.dv) continue; if (okNode(n.u1 + du, n.v1 + dv)) opts.push([du, dv, du === n.du && dv === n.dv ? 5 : n.wheels ? 1.4 : 2]); }
    if (!opts.length) return [-n.du, -n.dv];
    let r = Math.random() * opts.reduce((s, o) => s + o[2], 0); for (const o of opts) { r -= o[2]; if (r <= 0) return o; } return opts[0];
  };
  function street(inView) {
    const [a, b] = view(inView ? 40 : 0), k = kindOf(); if (hushed && fast({ kind: k[0] })) return;
    let u, v, du, dv, tries = 0;
    do {
      if (inView) { u = Math.round((rnd(a, b) - G.x0) / G.dx); du = pick([1, -1]); }
      else if (Math.random() < 0.5) { u = Math.floor((a - G.x0) / G.dx) - 1; du = 1; } else { u = Math.ceil((b - G.x0) / G.dx) + 1; du = -1; }
      v = Math.round(rnd(G.vMin, G.vMax)); if (((u + v) & 1) === 0) v += v < G.vMax ? 1 : -1; dv = pick([1, -1]);
      if (!okNode(u + du, v + dv)) dv = -dv;
    } while ((!okNode(u, v) || !okNode(u + du, v + dv)) && ++tries < 12);
    if (tries >= 12) return;
    const n = { kind: k[0], wheels: WHEELED.has(k[0]), u0: u, v0: v, u1: u + du, v1: v + dv, du, dv, t: inView ? Math.random() : 0, speed: rnd(k[2][0], k[2][1]), off: k[3] * (WHEELED.has(k[0]) || k[0] === 'bike' ? 1 : pick([1, -1])), fade: inView, tick: rnd(0, 0.6) };
    n.inner = document.createElementNS(NS, 'g'); n.inner.innerHTML = k[4]();
    n.g = el('', 0, 0, inView); n.g.appendChild(n.inner); n.po = null; move(n, 0); place(n); all.push(n);
  }
  // one step along the street; the side of the road depends on the way it is heading (traffic keeps left)
  function move(n, dt) {
    if (n.lane) {
      n.x += n.vx * dt; n.ph = (n.ph || 0) + dt * (n.lane === 'river' ? 1.8 : n.lane === 'prom' ? Math.abs(n.vx) * 1.5 : 0);
      const bob = n.lane === 'river' ? Math.sin(n.ph) * 1.1 : n.lane === 'prom' && Math.abs(n.vx) < 18 ? -Math.abs(Math.sin(n.ph)) * 0.9 : 0;
      if (n.g) n.g.setAttribute('transform', `translate(${n.x.toFixed(1)} ${(n.y + bob).toFixed(1)})${n.lane === 'river' ? ` rotate(${(Math.sin(n.ph * 0.7) * 1.4).toFixed(2)})` : ''}`); return;
    }
    n.t += n.speed * dt / 168;
    if (n.t >= 1) { n.t -= 1; const [du, dv] = nextTurn(n); n.po = [n.ox, n.oy]; n.u0 = n.u1; n.v0 = n.v1; n.du = du; n.dv = dv; n.u1 += du; n.v1 += dv; }
    const [x0, y0] = at(n.u0, n.v0), [x1, y1] = at(n.u1, n.v1), hx = (x1 - x0) / 168, hy = (y1 - y0) / 168;
    let ox = hy * n.off * 1.25, oy = -hx * n.off * 0.62;
    n.ox = ox; n.oy = oy;
    if (n.po && n.t < 0.14) { const f = n.t / 0.14; ox = n.po[0] + (ox - n.po[0]) * f; oy = n.po[1] + (oy - n.po[1]) * f; }
    n.x = x0 + (x1 - x0) * n.t + ox; n.y = y0 + (y1 - y0) * n.t + oy; n.z = n.y + (n.wheels ? 3 : 0);
    n.ph = (n.ph || 0) + dt * (n.wheels || n.kind === 'bike' ? 0 : n.speed * 1.5);
    n.g.setAttribute('transform', `translate(${n.x.toFixed(1)} ${(n.y - Math.abs(Math.sin(n.ph)) * 0.9).toFixed(1)})`);
    const face = n.wheels ? (n.du * n.dv > 0 ? 1 : -1) : (n.du > 0 ? 1 : -1);
    if (face !== n.face) { n.face = face; n.inner.setAttribute('transform', face < 0 ? 'scale(-1 1)' : ''); }
  }
  // the riverside: buses, a tram and cabs on the road, people on the promenade, boats on the water
  const LANES = [
    ['road', 2, () => pick([[sideBus, 26], [sideBus, 24], [sideTram, 22], [sideCab, 34], [sideCab, 30]]), () => G.road + rnd(-1, 1), 99999.5, 60],
    ['prom', 5, () => pick([[() => person(), 6.5], [() => person(), 7.5], [() => `${person()}${dog('#7A5A44')}`, 6], [() => person({ coat: '#F09A6C' }), 15], [bike, 22]]), () => G.prom + rnd(-2.5, 2.5), 99999.4, 12],
    ['river', 2, () => pick([[sail, 9], [sail, 7], [barge, 11], [rower, 14]]), () => rnd(G.river[0], G.river[1]), 99999.6, 40],
  ];
  function lane(L, inView) {
    const [a, b] = view(0), [draw, sp] = L[2](), dir = pick([1, -1]);
    const x = inView ? rnd(a, b) : dir > 0 ? a - L[5] : b + L[5];
    if (L[0] === 'road' && all.some(n => n.lane === 'road' && Math.abs(n.x - x) < 110)) return;
    const n = { lane: L[0], x, y: L[3](), vx: dir * sp, z: L[4], fade: inView };
    if (L[0] === 'road') n.y += dir > 0 ? 3 : -3;
    n.g = el(`<g${dir < 0 ? ' transform="scale(-1 1)"' : ''}>${draw()}</g>`, n.x, n.y, inView); place(n); all.push(n);
  }
  function frame(t) {
    if (!alive) return; const rest = calm(), wait = rest < 1 ? gap(40, 125) : 300, left = wait - (t - last); raf = nextPicture(frame, left > 0 ? left : wait);
    // The whole city is one drawing, so anything that moves in it has it drawn again. So: everything that moves
    // is moved here, in one step, about twenty-four times a second and not at all while the street slides fast.
    // When nobody touches the game (ui/rest.js) the cars and bicycles drive off and no new ones come; then three steps a second are enough for who walks and sails on.
    const slid = Math.abs(box.scrollLeft - lastLeft) / sc; lastLeft = box.scrollLeft;
    if (slid > 5) { rushed = 0; last = t; return; }
    if (left > 0) return;
    const dt = Math.min(0.35, (t - last) / 1000 || 0); last = t; rushed += dt;
    if (!box.offsetParent || document.hidden || document.body.dataset.flow || box.dataset.held) return;   // nor while a page is changing (ui/flow.js) or she looks at one building (ui/spot.js)
    for (const w of water) w.el.setAttribute('transform', `translate(${((t / 1000 * w.p / w.d) % w.p).toFixed(1)} 0)`);
    const [a, b] = view(330); hushed = rest > 0.3;
    for (let i = all.length - 1; i >= 0; i--) { const n = all[i]; move(n, dt);
      if (n.x < a || n.x > b || (hushed && fast(n) && (n.x < a + 280 || n.x > b - 280))) { n.g.remove(); all.splice(i, 1); continue; }
      if (!n.lane && (n.tick += dt) > 0.7 && rushed > 0.12) { n.tick = 0; place(n); } }
    since += dt; if (since < 0.16 || rushed < 0.12) return; since = 0; // nobody is born while the street is sliding fast
    const want = Math.min(capN, hushed ? 14 : Math.round(14 + busy * 18)), streetN = all.filter(n => !n.lane).length, fill = firstFill || rushed < 1.2;
    if (streetN < want) for (let i = 0; i < (fill ? 3 : 1); i++) street(fill);
    for (const L of LANES) if (capN > 0 && !(hushed && L[0] === 'road') && all.filter(n => n.lane === L[0]).length < L[1]) lane(L, fill);
    if (firstFill && streetN >= want - 2) firstFill = false;
  }
  raf = nextPicture(frame);
  return {
    stop() { alive = false; noPicture(raf); for (const n of all) n.g.remove(); all.length = 0; style.remove(); },
    set(o) { if (o.scale) sc = o.scale; if (o.lively !== undefined) busy = o.lively; },
    count: () => all.length, cap(n) { capN = n; },
  };
}
