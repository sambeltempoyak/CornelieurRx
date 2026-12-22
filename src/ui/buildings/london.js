// London's fixed blocks for the Quarter: fifteen landmarks, ten royal parks
// and ten Victorian streets. Each is drawn on a whole block, 24 x 24 units
// (2 x 2 plots), with the same kit as the buildings and the same light.
import { M, P, G, bl, box, cyl, cone, dome, ball, flat, beds, tree, pine, bush, fence, portico, steps, stack, flag, clock, archesL, archesR, strip, stripR, person, ship, line, poly, onL, onR, rect, hip, shade, awning, cols } from './kit.js';

const PORT = '#E6DCCB', GOTH = '#CDAA72', RED = '#B4604A', STOCK = '#BFA070', LEAD = '#7E949C', GLASS = '#9CC3CC', CREAMY = '#EADBC2';
const part = (x, y, r, s, k) => ({ k: k === undefined ? x + y : k, s, b: [x - r, y - r, x + r, y + r] });
const px = (x, y, z = 0) => P(x, y, z).map(n => Math.round(n * 10) / 10);
const trees = (list, col) => list.map(([x, y, s = 1.5, c]) => tree(x, y, s, c || col || (((x * 7 + y * 3) | 0) % 2 ? M.leaf : M.leafD)));
const lamp = (x, y) => G(cyl(x, y, 0, 0.1, 2.6, M.dark), cyl(x, y, 2.6, 0.28, 0.45, '#F0D08A'));
const bench = (x, y) => G(box(x, y, 0.3, 1.4, 0.5, 0.12, M.woodD), box(x, y, 0.42, 1.4, 0.12, 0.5, M.woodD));
const pond = (x, y, r) => cyl(x, y, 0, r, 0.05, M.water, { top: M.water });
const path = (x, y, w, d) => flat(x, y, w, d, M.path, 0.03, -4);
const lawn = (x, y, w, d, c = M.grass) => flat(x, y, w, d, c, 0.02, -5);
const clockR = (xf, y, z, r = 0.6) => onR(xf, y, z, `<circle r="${r}" fill="#FBF7F0"/><circle r="${r}" fill="none" stroke="${M.dark}" stroke-width=".1"/><path d="M0 0V${r * 0.7}M0 0H${r * 0.5}" stroke="${M.dark}" stroke-width=".1"/>`);
const phone = (x, y) => G(box(x, y, 0, 0.6, 0.6, 1.7, '#C4453C', { noSh: true }), strip(x + 0.1, y + 0.6, 0.4, 0.4, 1.1, '#F6E7D0', 0.8));
const pillarbox = (x, y) => G(cyl(x, y, 0, 0.3, 0.6, '#C4453C'), cyl(x, y, 0.6, 0.36, 0.15, '#A8362F'));
const deer = (x, y, c = '#A9774F') => { const [a, b] = px(x, y); return part(x, y, 0.3, `<path d="M${a - 5} ${b - 7}h9l2 -4l1 4v3h-2v5h-1.6v-5h-5v5h-1.6v-5z" fill="${c}"/><path d="M${a + 5} ${b - 11}l-2 -4M${a + 6} ${b - 11}l2 -4" stroke="${c}" stroke-width="1" fill="none"/>`); };
const swan = (x, y) => { const [a, b] = px(x, y, 0.1); return part(x, y, 0.2, `<ellipse cx="${a}" cy="${b}" rx="3.4" ry="1.8" fill="#FBF7F0"/><path d="M${a + 2.6} ${b}q2 -4 0 -5.4" stroke="#FBF7F0" stroke-width="1.5" fill="none" stroke-linecap="round"/>`); };
const chair = (x, y, c) => G(box(x, y, 0, 0.5, 0.9, 0.5, c, { noSh: true }), box(x, y, 0.5, 0.5, 0.14, 0.6, '#FBF7F0'));
// A mound in turf steps: reads as a hill without lying flat.
const mound = (x, y, r, n, c = M.grass) => Array.from({ length: n }, (_, i) => cyl(x, y, i * 0.55, r * (1 - i / (n + 0.6)), 0.55, shade(c, 1 + i * 0.012), { top: shade(c, 1.03 + i * 0.015) }));

/* ----------------------------- landmarks ----------------------------- */
function parliament() {
  const spikes = []; for (let i = 0; i < 9; i++) spikes.push(cone(5.4 + i * 1.75, 15.4, 5.6, 0.22, 1.5, GOTH).s);
  return [lawn(4, 16.4, 16, 5.6), path(4, 15.4, 16, 1),
    G(bl(4, 9, 16, 6.4, 5.6, GOTH, { fl: 3, per: 16, perR: 6, ws: 'tall', base: shade(GOTH, 0.9), band: shade(GOTH, 1.08) }), box(4.4, 9.4, 5.6, 15.2, 5.6, 0.9, '#6B7A82'), ...spikes),
    G(bl(1.2, 10.4, 2.8, 2.8, 14.5, GOTH, { fl: 7, per: 2, perR: 2, ws: 'tall', door: false }), box(1, 10.2, 14.5, 3.2, 3.2, 3.2, shade(GOTH, 1.05)), clock(2.6, 13.4, 16.1, 1.2), clockR(4.2, 11.8, 16.1, 1.2),
      hip(1, 10.2, 17.7, 3.2, 3.2, 2.6, '#55636B', 0.1), box(2.1, 11.3, 19.7, 1, 1, 0.9, '#D8B45C'), cone(2.6, 11.8, 20.6, 0.5, 2.6, '#55636B'), ball(2.6, 11.8, 23.3, 0.16, '#F0D08A')),
    G(bl(19.6, 9.6, 3.6, 3.6, 10, GOTH, { fl: 5, per: 2, perR: 2, ws: 'tall', door: 0.5 }), ...[[19.6, 9.6], [23.2, 9.6], [19.6, 13.2], [23.2, 13.2]].map(([x, y]) => cone(x, y, 10, 0.3, 2.2, GOTH)), flag(21.4, 11.4, 10, '#C4453C', 3.4)),
    ...trees([[6, 19.6, 1.3], [10, 20.4, 1.3], [14, 19.6, 1.3], [18, 20.4, 1.3]]), lamp(8, 17.6), lamp(16, 17.6)];
}
function stPauls() {
  const ring = []; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; ring.push(cyl(12 + 3.5 * Math.cos(a), 11 + 3.5 * Math.sin(a), 6.4, 0.2, 2.6, '#FFFFFF')); }
  ring.sort((a, b) => a.k - b.k);
  const tower = x => G(bl(x, 15.4, 2.8, 2.8, 8.6, PORT, { fl: 3, per: 1, perR: 1, ws: 'arch', door: false }), cyl(x + 1.4, 16.8, 8.6, 0.9, 1.8, PORT), dome(x + 1.4, 16.8, 10.4, 0.9, LEAD, 1.3), ball(x + 1.4, 16.8, 11.9, 0.18, '#F0D08A'));
  return [flat(3, 3, 18, 19, '#D9CBB5', 0.02, -5),
    G(bl(5, 5, 14, 12, 6.4, PORT, { fl: 2, per: 8, perR: 7, ws: 'arch', band: shade(PORT, 1.06), base: shade(PORT, 0.92), door: false }),
      cyl(12, 11, 6.4, 3.2, 3, PORT), ...ring.map(r => r.s), cyl(12, 11, 9, 3.7, 0.5, shade(PORT, 1.05)), dome(12, 11, 9.5, 3.5, LEAD, 1.2), cyl(12, 11, 14.4, 0.6, 1.5, PORT), dome(12, 11, 15.9, 0.6, '#F0D08A', 1), ball(12, 11, 17, 0.2, '#F0D08A')),
    tower(5.2), tower(16), portico(8.4, 17, 0.5, 7.2, 4.6, 6, '#FFFFFF', 1.5), steps(8.4, 18.5, 7.2, 3, '#D6CAB8'),
    ...trees([[3.6, 21, 1.3], [20.6, 21, 1.3], [21, 4, 1.3]]), lamp(6, 20.6), lamp(18, 20.6)];
}
function eye() {
  const [cx, cy] = px(11, 11, 14.2), R = 92; let w = `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#F3EEE6" stroke-width="3.2"/><circle cx="${cx}" cy="${cy}" r="${R - 9}" fill="none" stroke="#F3EEE6" stroke-width="1.2" opacity=".8"/>`, sp = '';
  for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, c = Math.cos(a), s = Math.sin(a); sp += `M${cx} ${cy}L${(cx + R * c).toFixed(1)} ${(cy + R * s).toFixed(1)}`; w += `<ellipse cx="${(cx + (R + 5) * c).toFixed(1)}" cy="${(cy + (R + 5) * s).toFixed(1)}" rx="5.4" ry="4" fill="#DDEEF2" stroke="#6F97AD" stroke-width="1"/>`; }
  w = `<g class="cq-spin" style="transform-origin:${cx}px ${cy}px"><path d="${sp}" stroke="#F3EEE6" stroke-width=".9" opacity=".85"/>${w}</g>`;
  const [ax, ay] = px(14.5, 7.5), [bx, by] = px(7.5, 14.5);
  const legs = `<path d="M${cx} ${cy}L${ax} ${ay}M${cx} ${cy}L${bx} ${by}" stroke="#E6E1D8" stroke-width="5" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r="7" fill="#C4453C"/>`;
  return [lawn(2, 2, 20, 20), path(2, 16, 20, 2.4), box(8.6, 8.6, 0, 4.8, 4.8, 0.7, '#C9C2B6'), part(11, 11, 2.4, legs + w),
    bl(15.4, 18.8, 5, 2.4, 2.2, '#DCE8E6', { glassy: true, band: M.steel }), ...trees([[3.6, 4, 1.5], [7, 3.4, 1.3], [19.6, 5, 1.5], [4, 12, 1.4], [20, 12.6, 1.4], [4.4, 21, 1.2]]),
    person(9, 17.2, '#C87474'), person(12.6, 17, '#3D5068'), person(14, 17.6, '#F0D08A'), lamp(6, 18.8), lamp(18, 15.4)];
}
function waterloo() {
  const shed = y => bl(3, y, 18, 4.6, 4.2, CREAMY, { roof: 'x', r: 2.6, rc: '#9FBFC6', door: false });
  return [flat(2, 2, 20, 20, '#D2C4B2', 0.02, -5), shed(3), shed(7.6), shed(12.2), archesR(21, 3.4, 0.2, 13, 6, 3.4, '#3A3F48', 0.85),
    G(box(21, 5, 0.2, 2.2, 1.3, 1.5, '#C4453C', { noSh: true }), stripR(23.2, 5.2, 1, 0.9, 0.45, '#F6E7D0')), G(box(21, 14, 0.2, 1.6, 1.3, 1.5, '#3F8F91', { noSh: true })),
    G(bl(6, 16.8, 12, 3.4, 6.2, PORT, { fl: 3, per: 8, perR: 2, ws: 'tall', door: false, band: shade(PORT, 1.06) }), bl(9.6, 20.2, 4.8, 1.2, 7.4, PORT, { door: false }), archesL(9.6, 21.4, 0, 4.8, 1, 5.6, '#3A3F48', 0.9), clock(12, 21.4, 6.4, 0.7), box(9.4, 20, 7.4, 5.2, 1.6, 0.5, shade(PORT, 1.06))),
    steps(9.6, 21.4, 4.8, 2, '#D6CAB8'), phone(4.4, 21), pillarbox(18.6, 21.6), lamp(7, 21.6), lamp(17, 21.6), person(14.6, 22.2, '#3D5068'), person(8.4, 22.4, '#C87474')];
}
function museum() {
  return [lawn(3, 17, 5.4, 5), lawn(15.6, 17, 5.4, 5), path(8.4, 17, 7.2, 5.6),
    G(bl(3, 5, 18, 9.6, 5.4, PORT, { fl: 2, per: 12, perR: 6, ws: 'tall', band: shade(PORT, 1.06), door: false }), cyl(12, 9.8, 5.4, 3.4, 0.5, PORT), dome(12, 9.8, 5.9, 3.3, '#A9CFD6', 0.6)),
    G(bl(3, 14.6, 3.6, 3, 5.4, PORT, { door: false }), cols(3, 17.6, 0, 3.6, 5.4, 4, '#FFFFFF')), G(bl(17.4, 14.6, 3.6, 3, 5.4, PORT, { door: false }), cols(17.4, 17.6, 0, 3.6, 5.4, 4, '#FFFFFF')),
    portico(7.4, 14.6, 0.5, 9.2, 5, 8, '#FFFFFF', 1.8), steps(7.4, 16.4, 9.2, 3, '#D6CAB8'),
    ...trees([[4.4, 20.6, 1.3], [19.6, 20.6, 1.3]]), flag(12, 15.4, 7.6, '#3D5068', 2.4), person(10.6, 19.4, '#C8973E'), person(13.4, 20.2, '#7DA3BA'), lamp(8, 21.6), lamp(16, 21.6)];
}
function albertHall() {
  const B = '#B66A52';
  return [flat(2, 2, 20, 20, '#D2C4B2', 0.02, -5),
    G(cyl(12, 11.4, 0, 7.2, 6.2, B, { ring: 3, rc: '#EBD9B9', rw: 2.4 }), cyl(12, 11.4, 6.2, 7.3, 1, '#EBD9B9', { ring: 1, rc: '#C8973E', rw: 1.6 }), cyl(12, 11.4, 7.2, 6.8, 0.5, B), dome(12, 11.4, 7.7, 6.6, '#8FB3BC', 0.5), cyl(12, 11.4, 11.2, 0.5, 0.8, '#EBD9B9')),
    G(bl(10.2, 18.2, 3.6, 1.8, 3.6, B, { door: 0.5, dc: '#3A2A22' }), archesL(10.2, 20, 0, 3.6, 3, 2.6, '#3A2A22', 0.8)), G(bl(18.4, 9.8, 1.8, 3.6, 3.6, B, { door: false }), archesR(20.2, 9.8, 0, 3.6, 3, 2.6, '#3A2A22', 0.7)),
    steps(10.2, 20, 3.6, 2, '#D6CAB8'), ...trees([[3.4, 20, 1.3], [20.6, 20.6, 1.3], [20.4, 3.6, 1.3]]), lamp(7, 20.6), lamp(17, 20.4), phone(5, 21.4)];
}
function buckingham() {
  const GR = '#D8B49C';
  return [flat(2.4, 12, 19.2, 7.4, GR, 0.02, -5), ...fence(2.4, 12, 19.2, 7.4, '#2B3034'),
    G(bl(2.6, 4.4, 18.8, 7, 6.2, PORT, { fl: 3, per: 17, perR: 5, ws: 'tall', band: shade(PORT, 1.06), base: shade(PORT, 0.92), door: false }), flag(12, 8, 6.2, '#C4453C', 3.6)),
    G(bl(2.6, 11.4, 3.2, 1, 7, PORT, { fl: 3, per: 2, ws: 'tall', noR: true, door: false }), box(2.4, 11.2, 7, 3.6, 1.4, 0.4, shade(PORT, 1.06))), G(bl(18.2, 11.4, 3.2, 1, 7, PORT, { fl: 3, per: 2, ws: 'tall', noR: true, door: false }), box(18, 11.2, 7, 3.6, 1.4, 0.4, shade(PORT, 1.06))),
    portico(9, 11.4, 2, 6, 4, 6, '#FFFFFF', 1.2), box(9, 11.4, 0, 6, 1.2, 2, PORT), archesL(9, 12.6, 0, 6, 3, 1.7, '#3A3F48', 0.8),
    person(8, 12.8, '#C4453C', 1.5), person(16, 12.8, '#C4453C', 1.5),
    G(cyl(12, 21.2, 0, 2, 0.5, '#EDE6DA'), cyl(12, 21.2, 0.5, 1.1, 1.4, '#FFFFFF'), cyl(12, 21.2, 1.9, 0.4, 2.6, '#FFFFFF'), ball(12, 21.2, 4.9, 0.36, '#F0D08A')),
    beds(4, 20.4, 5, 1.8, 1, '#C4453C'), beds(15, 20.4, 5, 1.8, 1, '#C4453C')];
}
function shard() {
  const g = '#A9D0DA', a = [6.5, 6.5, 17.5, 17.5], top = [12, 12, 36];
  let s = poly([[a[2], a[1], 1.2], [a[2], a[3], 1.2], top], shade(g, 0.84)) + poly([[a[0], a[3], 1.2], [a[2], a[3], 1.2], top], g)
    + poly([[a[2], a[3], 1.2], [a[2] - 2.2, a[3], 1.2], [12.3, 12.3, 33]], '#D9EEF2', ' opacity=".55"') + poly([[a[0], a[3], 1.2], [a[0] + 3, a[3], 1.2], [11.6, 12.4, 37.5]], '#C3E2EA');
  let l = '';
  for (let z = 4; z < 34; z += 2.6) { const t = (z - 1.2) / 34.8, m = v => v + (12 - v) * t; l += line([[m(a[0]), m(a[3]), z], [m(a[2]), m(a[3]), z], [m(a[2]), m(a[1]), z]], '#FFFFFF', 0.35, ' opacity=".5"'); }
  return [flat(2, 2, 20, 20, '#D2C4B2', 0.02, -5), G(box(5.6, 5.6, 0, 12.8, 12.8, 1.2, '#B9C6CC'), s, l), bl(15, 18.6, 6, 3, 3, RED, { fl: 2, per: 4, ws: 'arch', door: 0.5 }),
    ...trees([[3.6, 20.6, 1.3], [8, 21, 1.2], [20.6, 4, 1.3], [20.8, 14, 1.2]]), lamp(11, 20.6), person(12.6, 20, '#3D5068'), person(6, 19.6, '#C87474')];
}
function gherkin() {
  const [cx, cy] = px(12, 12, 0.8), W = 62, H = 232, g = '#7FB3C2';
  const body = `M${cx - W * 0.7} ${cy}C${cx - W * 1.25} ${cy - H * 0.42} ${cx - W * 0.8} ${cy - H * 0.93} ${cx} ${cy - H}C${cx + W * 0.8} ${cy - H * 0.93} ${cx + W * 1.25} ${cy - H * 0.42} ${cx + W * 0.7} ${cy}A${W * 0.7} ${W * 0.35} 0 0 1 ${cx - W * 0.7} ${cy}z`;
  let s = `<clipPath id="cq-gk"><path d="${body}"/></clipPath><path d="${body}" fill="${g}"/><g clip-path="url(#cq-gk)"><rect x="${cx - W * 1.3}" y="${cy - H}" width="${W * 1.3}" height="${H + 30}" fill="${shade(g, 0.84)}"/>`;
  for (let i = -3; i < 6; i++) { const y0 = cy - i * 46; s += `<path d="M${cx - W} ${y0}Q${cx} ${y0 - 70} ${cx + W} ${y0 - 150}" stroke="#34566A" stroke-width="9" fill="none" opacity=".55"/><path d="M${cx + W} ${y0}Q${cx} ${y0 - 70} ${cx - W} ${y0 - 150}" stroke="#E6F3F5" stroke-width="1.4" fill="none" opacity=".7"/>`; }
  s += `<path d="M${cx + W * 0.28} ${cy - H * 0.2}Q${cx + W * 0.7} ${cy - H * 0.55} ${cx + W * 0.2} ${cy - H * 0.9}" stroke="#fff" stroke-width="5" fill="none" opacity=".28" stroke-linecap="round"/></g>`;
  return [flat(2, 2, 20, 20, '#D2C4B2', 0.02, -5), G(cyl(12, 12, 0, 4.6, 0.8, '#9FB3BA'), s), bl(3, 15.6, 5, 5.4, 6.4, PORT, { fl: 3, per: 4, perR: 4, ws: 'arch', band: shade(PORT, 1.06), door: 0.5 }),
    bl(16, 3, 5, 5, 9, '#93B5C8', { glassy: true, band: M.steel }), ...trees([[19.6, 19.6, 1.3], [15, 21, 1.2], [3.6, 4, 1.3]]), lamp(11, 20.4), person(10, 19.6, '#3D5068')];
}
function battersea() {
  const B = '#B4715A', CH = '#F0E5D2';
  const corner = (x, y) => G(box(x, y, 0, 3.2, 3.2, 9, B), box(x + 0.5, y + 0.5, 9, 2.2, 2.2, 1.2, shade(B, 0.92)), cyl(x + 1.6, y + 1.6, 10.2, 0.85, 8, CH, { ring: 3, rc: '#D9CBB5', rw: 0.8 }), strip(x + 1.3, y + 3.2, 1.5, 0.6, 6.5, '#3A2A22', 0.5));
  return [flat(2, 2, 20, 20, '#D2C4B2', 0.02, -5), lawn(3, 18.6, 18, 3.6), corner(4, 4), corner(16.8, 4),
    G(bl(6, 5, 12, 12, 7.4, B, { fl: 1, per: 6, perR: 6, ws: 'tall', door: false, band: shade(B, 0.9) }), box(8, 7, 7.4, 8, 8, 1.6, shade(B, 0.94)), box(9, 8, 9, 6, 6, 0.5, '#9CC3CC')),
    corner(4, 14), corner(16.8, 14), ...trees([[5, 20.4, 1.3], [9.6, 20.8, 1.2], [14.4, 20.8, 1.2], [19, 20.4, 1.3]]), lamp(12, 19.4)];
}
function stPancras() {
  const R = '#B2573F', S = '#55636B';
  return [flat(2, 2, 20, 20, '#D2C4B2', 0.02, -5), G(bl(4.4, 3, 15.6, 9.6, 4.6, CREAMY, { roof: 'x', r: 4.6, rc: '#9FBFC6', door: false }), archesR(20, 3.4, 0.2, 8.8, 1, 6, '#3A3F48', 0.6)),
    G(bl(3, 13.2, 18, 4.4, 7.4, R, { fl: 4, per: 13, perR: 3, ws: 'arch', roof: 'x', r: 2.6, rc: S, base: CREAMY, door: false }), ...[5.4, 9, 15, 18.6].map(x => G(box(x, 16.6, 7.4, 1.2, 1, 1.4, R), cone(x + 0.6, 17.1, 8.8, 0.7, 1.6, S)))),
    G(bl(1.6, 14.4, 3.6, 3.6, 13, R, { fl: 5, per: 2, perR: 2, ws: 'arch', door: false }), clock(3.4, 18, 11.4, 0.9), clockR(5.2, 16.2, 11.4, 0.9), hip(1.4, 14.2, 13, 4, 4, 4.2, S, 0.1), ...[[1.6, 14.4], [5.2, 14.4], [1.6, 18], [5.2, 18]].map(([x, y]) => cone(x, y, 13, 0.3, 2, R)), ball(3.4, 16.2, 17.4, 0.16, '#F0D08A')),
    G(bl(18.6, 14.8, 3, 3, 9.6, R, { fl: 4, per: 1, perR: 1, ws: 'arch', door: false }), cone(20.1, 16.3, 9.6, 2, 4, S)),
    archesL(9.6, 17.6, 0, 4.8, 3, 2.6, '#3A2A22', 0.75), phone(7, 19.6), lamp(12, 20.6), lamp(17, 20.6), person(13.6, 19.6, '#C87474'), person(10, 20.6, '#3D5068'), ...trees([[4, 21.4, 1.2], [21, 21, 1.2]])];
}
function tate() {
  const B = '#A8775D';
  return [lawn(2.4, 17.4, 19.2, 5), path(10.6, 17.4, 2.8, 5),
    G(bl(3, 5, 18, 11, 6.6, B, { fl: 1, per: 9, perR: 6, ws: 'tall', door: false, band: shade(B, 0.9) }), box(3.4, 5.4, 6.6, 17.2, 10.2, 1.5, '#BFDDE2'), strip(3.4, 15.6, 6.6, 17.2, 1.5, '#F3F8F8', 0.45)),
    G(bl(10.4, 15.4, 3.2, 2.6, 17, B, { door: false }), strip(11.6, 18, 0.6, 0.8, 15.6, '#3A2A22', 0.5), box(10.6, 15.6, 17, 2.8, 2.2, 1.3, '#DDEEF0')),
    ...[4, 6.4, 8.8, 15.2, 17.6, 20].map((x, i) => tree(x, 19.4 + (i % 2) * 1.6, 1.2, '#9DBB78')), person(12, 21, '#C87474'), person(8.6, 22, '#C8973E'), lamp(15, 21.6), bench(5, 21.6)];
}
function globe() {
  const W = '#EFE4D0', T = '#BF9E66', TD = '#6E4F3C';
  const [cx, cy] = px(12, 11.6, 0), rx = 6.2 * 8.333 * 1.4142, ry = rx / 2; let tim = '';
  for (let i = 0; i <= 12; i++) { const u = -1 + i / 6, k = Math.sqrt(Math.max(0, 1 - u * u)) * ry, x = (cx + u * rx).toFixed(1); tim += `M${x} ${(cy + k).toFixed(1)}v-42`; if (i < 12) tim += `M${x} ${(cy + k - 21).toFixed(1)}L${(cx + (u + 1 / 6) * rx).toFixed(1)} ${(cy + Math.sqrt(Math.max(0, 1 - (u + 1 / 6) ** 2)) * ry - 21).toFixed(1)}`; }
  const stair = (x, y) => G(box(x, y, 0, 2.2, 2.2, 6.2, W), strip(x + 0.2, y + 2.2, 0, 0.16, 6.2, TD, 0.7), strip(x + 1.84, y + 2.2, 0, 0.16, 6.2, TD, 0.7), strip(x + 0.2, y + 2.2, 3, 1.8, 0.16, TD, 0.7), hip(x - 0.2, y - 0.2, 6.2, 2.6, 2.6, 1.6, T, 0.1));
  return [flat(2, 2, 20, 20, '#D2C4B2', 0.02, -5),
    G(cyl(12, 11.6, 0, 6.2, 5.6, W), `<path d="${tim}" stroke="${TD}" stroke-width="1.5" opacity=".7" fill="none"/>`, cyl(12, 11.6, 5.6, 6.8, 0.5, shade(T, 0.9)), cone(12, 11.6, 6.1, 6.8, 2.2, T),
      cyl(12, 11.6, 7.2, 3.3, 0.05, '#4A3B30', { top: '#4A3B30' }), cyl(12, 12.3, 7.2, 2.2, 0.05, '#C9B594', { top: '#C9B594' }), flag(12, 7, 7.6, '#C4453C', 2.6)),
    stair(7, 16), stair(15.4, 16.4), G(bl(10.8, 17.6, 2.6, 1.6, 3.2, W, { roof: 'y', r: 1.3, rc: T, door: 0.5, dc: TD })), bl(17.6, 3.4, 4, 4, 3.2, W, { fl: 2, per: 2, perR: 2, roof: 'x', r: 1.6, rc: M.tile, door: 0.5 }),
    ...trees([[3.6, 20.4, 1.4], [20.6, 12, 1.4], [4, 4, 1.4], [20.6, 20.6, 1.3]]), person(9.4, 20.8, '#C87474'), person(14.6, 21, '#7DA3BA'), person(12.4, 20, '#C8973E'), lamp(6.4, 21.4), lamp(17, 21.6)];
}
function trafalgar() {
  const ft = (x, y) => G(cyl(x, y, 0, 2, 0.4, '#D6CAB8', { top: M.water }), cyl(x, y, 0.4, 0.2, 1.2, '#D6CAB8'), cyl(x, y, 1.6, 0.8, 0.15, '#D6CAB8', { top: M.water }));
  const lion = (x, y) => G(box(x, y, 0, 1.6, 0.9, 0.5, '#C9C2B6', { noSh: true }), box(x + 0.15, y + 0.15, 0.5, 1.2, 0.6, 0.55, '#4A4038'), box(x + 1.1, y + 0.2, 1, 0.45, 0.5, 0.4, '#4A4038'));
  return [flat(2, 2, 20, 20, '#DCCFBA', 0.02, -5),
    G(bl(3, 2.6, 18, 5, 5, PORT, { fl: 2, per: 13, perR: 3, ws: 'tall', band: shade(PORT, 1.06), door: false }), cyl(12, 5, 5, 1.5, 1.2, PORT), dome(12, 5, 6.2, 1.5, LEAD, 1.1)), portico(8.6, 7.6, 0.5, 6.8, 4, 6, '#FFFFFF', 1.4), steps(6, 9, 12, 2, '#D6CAB8'),
    ft(6.6, 13), ft(17.4, 13),
    G(box(11, 15.6, 0, 2, 2, 1.8, '#C9C2B6'), cyl(12, 16.6, 1.8, 0.42, 12.4, '#D6CAB8'), box(11.4, 16, 14.2, 1.2, 1.2, 0.4, '#D6CAB8'), person(12, 16.6, '#75654F', 1.3, 14.6)),
    lion(9.4, 14.6), lion(13, 14.6), lion(9.4, 18.2), lion(13, 18.2), phone(4, 20.6), pillarbox(20, 20.6), lamp(5, 17), lamp(19, 17),
    person(7.6, 19.6, '#C87474'), person(15.6, 20.4, '#3D5068'), person(17.4, 18.2, '#C8973E'), person(5.6, 16.4, '#7DA3BA')];
}
function towerOfLondon() {
  const ST = '#D9D0BC', WALL = '#BFB49C', LEAD = '#55636B';
  const turret = (x, y, round) => round ? G(cyl(x, y, 0, 1.1, 10.6, ST), dome(x, y, 10.6, 1.1, LEAD), ball(x, y, 11.9, 0.16, '#F0D08A')) : G(box(x - 0.9, y - 0.9, 0, 1.8, 1.8, 10.4, ST), dome(x, y, 10.4, 0.95, LEAD), ball(x, y, 11.5, 0.16, '#F0D08A'));
  const drum = (x, y) => G(cyl(x, y, 0, 1.3, 3.4, WALL), cyl(x, y, 3.4, 1.45, 0.4, shade(WALL, 0.9)));
  return [flat(0.6, 0.6, 22.8, 22.8, M.grass, 0.02, -5), flat(3.4, 3.4, 17.2, 17.2, '#CDBFA6', 0.03, -4),
    box(3, 3, 0, 18, 0.8, 2.6, WALL), box(3, 3.8, 0, 0.8, 17.2, 2.6, WALL), drum(3.4, 3.4), drum(20.6, 3.4), drum(3.4, 20.6),
    turret(8.2, 8.2, false), turret(15.8, 8.2, true),
    G(bl(8, 8, 8, 8, 7.6, ST, { fl: 3, per: 4, perR: 4, ws: 'arch', door: false, base: shade(ST, 0.92) }), box(7.8, 7.8, 7.6, 8.4, 8.4, 0.5, shade(ST, 1.05)), flag(12, 12, 8.1, '#C4453C', 4)),
    turret(8.2, 15.8, false), turret(15.8, 15.8, false),
    box(20.2, 3.8, 0, 0.8, 17.2, 2.6, WALL), box(3.8, 20.2, 0, 7, 0.8, 2.6, WALL), box(13.6, 20.2, 0, 7.4, 0.8, 2.6, WALL), drum(20.6, 20.6), drum(10.6, 20.6), drum(13.8, 20.6),
    ...trees([[5.6, 5.8, 1.3], [18.4, 6, 1.2], [5.8, 18, 1.2], [1.8, 12, 1.2], [12, 1.8, 1.2], [22.2, 12, 1.2]]), person(12.2, 21.8, '#C4453C'), person(17.6, 13, '#2B3034'), person(18.4, 17.4, '#C87474'), bench(16.6, 18.2)];
}

/* ------------------------- the bridges of the river ------------------------- */
// Each bridge runs down the screen to the left, like the streets it carries on from:
// kit x is its length (0 at the embankment), y its width. One part, drawn far to near.
const BL = 44, BW = 4.4, WATER = '#2F5870', ROADC = '#948D88', KERBC = '#C9B9A2';
// Where a bridge meets the riverside street: its road runs on at the same height and in the same surface
// across the embankment road, a kerb on each side, and the lane marks carry over the river.
const landing = (zt, col = ROADC) => poly([[-8.2, -0.5, zt], [0.2, -0.5, zt], [0.2, BW + 0.5, zt], [-8.2, BW + 0.5, zt]], KERBC) + poly([[-8.4, 0, zt], [0.2, 0, zt], [0.2, BW, zt], [-8.4, BW, zt]], col);
const lanes = zt => line([[-7.4, BW / 2, zt], [BL, BW / 2, zt]], '#F3EBDD', 0.55, ' stroke-dasharray="4.6 4.6" opacity=".6"');
const kerbs = zt => line([[0, 0.12, zt], [BL, 0.12, zt]], KERBC, 0.5) + line([[0, BW - 0.12, zt], [BL, BW - 0.12, zt]], KERBC, 0.5);
const arched = (col, n, zd, trim, o = {}) => {
  const span = BL / n;
  let s = landing(zd + 0.3) + box(0, 0, 0, BL, BW, zd, col, { noSh: true }).s + archesL(0.5, BW, 0, BL - 1, n, zd - 0.5, WATER, 0.9);
  s += box(0, -0.15, zd, BL + 0.1, BW + 0.3, 0.3, trim, { top: ROADC, flatTop: true, noSh: true }).s + kerbs(zd + 0.3) + lanes(zd + 0.3);
  for (let i = 0; i <= n; i++) s += box(i * span - 0.35 + (i === n ? -0.4 : i ? 0 : 0.4), BW, 0, 0.7, 0.45, zd + 0.3, shade(col, 1.08), { noSh: true }).s;
  if (o.lamps) for (let i = 0; i <= n; i++) { const x = Math.min(BL - 0.5, Math.max(0.5, i * span)); s += cyl(x, BW + 0.2, zd + 0.3, 0.08, 1.7, M.dark).s + cyl(x, BW + 0.2, zd + 2, 0.24, 0.36, '#F0D08A').s; }
  return s;
};
const walkers = (zd, cs) => cs.map(([x, c], i) => person(x, 1 + (i % 3) * 1.1, c, 1.3, zd).s).join('');
const deckShadow = z => poly([[0, -z * 0.5, 0], [BL, -z * 0.5, 0], [BL, BW - z * 0.5, 0], [0, BW - z * 0.5, 0]], '#43325F', ' opacity=".2"');
function albertBridge() {
  const PINK = '#EBC3CB', MINT = '#A9D2BF', BLUE = '#8FB6D6', zd = 2;
  let s = deckShadow(zd);
  for (const x of [14, 30]) s += cyl(x, 0.4, 0, 0.7, zd, '#CFC6B4').s + cyl(x, BW - 0.4, 0, 0.7, zd, '#CFC6B4').s;
  const tw = (x, y) => G(box(x - 0.45, y - 0.45, zd, 0.9, 0.9, 6.4, PINK, { noSh: true }), box(x - 0.6, y - 0.6, zd + 6.4, 1.2, 1.2, 0.4, MINT, { noSh: true }), cone(x, y, zd + 6.8, 0.6, 1.3, BLUE), ball(x, y, zd + 8.2, 0.14, '#F0D08A')).s;
  const stays = y => [14, 30].map(x => [-12, -8, -4, 4, 8, 12].map(d => line([[x, y, zd + 6.2], [x + d, y, zd + 0.5]], '#F6EEF0', 0.5)).join('')).join('');
  s += landing(zd + 0.45) + tw(14, 0.2) + tw(30, 0.2) + stays(0.2) + box(0, 0, zd, BL, BW, 0.45, MINT, { top: ROADC, flatTop: true, noSh: true }).s + kerbs(zd + 0.45) + lanes(zd + 0.45) + strip(0, BW, zd + 0.45, BL, 0.4, PINK, 1);
  s += walkers(zd + 0.45, [[8, '#C87474'], [22, '#3D5068']]) + tw(14, BW - 0.2) + tw(30, BW - 0.2) + stays(BW - 0.2);
  return [G(box(0, 0, 0, 0.01, 0.01, 0.01, PINK, { noSh: true }), s)];
}
const westminsterBridge = () => [G(box(0, 0, 0, 0.01, 0.01, 0.01, M.stone, { noSh: true }), deckShadow(2.4) + arched('#86A98E', 7, 2.4, '#DCE6D2', { lamps: true }) + walkers(2.7, [[6, '#3D5068'], [19, '#C8973E'], [33, '#C87474']]))];
const waterlooBridge = () => [G(box(0, 0, 0, 0.01, 0.01, 0.01, M.stone, { noSh: true }), deckShadow(2.6) + arched('#E2DCCF', 5, 2.6, '#F1ECE2') + walkers(2.9, [[10, '#8670A6'], [27, '#3F8F91']]))];
function millenniumBridge() {
  const STEEL = '#C9D2D6', zd = 2.2;
  let s = deckShadow(zd);
  const pier = x => box(x - 0.5, BW / 2 - 0.9, 0, 1, 1.8, 0.9, '#B9B2A6', { noSh: true }).s + line([[x, BW / 2, 0.9], [x, -1.2, zd + 1.1]], STEEL, 1.6) + line([[x, BW / 2, 0.9], [x, BW + 1.2, zd + 1.1]], STEEL, 1.6);
  const cable = y => line([[0, y, zd + 0.3], [7, y, zd - 0.1], [14, y, zd + 1.1], [22, y, zd - 0.2], [30, y, zd + 1.1], [37, y, zd - 0.1], [BL, y, zd + 0.3]], '#EEF3F4', 0.7);
  s += poly([[-9.6, 0.7, zd + 0.25], [0.2, 0.7, zd + 0.25], [0.2, BW - 0.7, zd + 0.25], [-9.6, BW - 0.7, zd + 0.25]], '#DDD3C2') + pier(14) + pier(30) + cable(-1.2) + box(0, 0.7, zd, BL, BW - 1.4, 0.25, STEEL, { top: '#DDE4E6', flatTop: true, noSh: true }).s;
  s += walkers(zd + 0.25, [[5, '#C87474'], [12, '#3D5068'], [20, '#C8973E'], [28, '#7D9763'], [36, '#8670A6']]) + cable(BW + 1.2);
  return [G(box(0, 0, 0, 0.01, 0.01, 0.01, STEEL, { noSh: true }), s)];
}
function towerBridgeRiver() {
  const ST = '#C9B594', BLUE = '#6FA3C4', CAP = '#55636B', zd = 2.2, n = { noSh: true };
  const tw = x => box(x - 1, -1, 0, 5.6, BW + 2, zd, '#AFA79A', n).s + bl(x, -0.3, 3.6, BW + 0.6, 11, ST, { z: zd, fl: 5, per: 2, perR: 2, ws: 'tall', door: false }).s + archesR(x + 3.6, 0.2, zd, BW - 0.4, 1, 3.2, '#3A3F48', 0.85)
    + box(x - 0.2, -0.5, zd + 11, 4, BW + 1, 0.5, shade(ST, 1.06), n).s + (h => h.s || h)(hip(x, -0.3, zd + 11.5, 3.6, BW + 0.6, 2.4, CAP, 0.1))
    + [[x, -0.3], [x + 3.6, -0.3], [x, BW + 0.3], [x + 3.6, BW + 0.3]].map(([a, b]) => cyl(a, b, zd + 9, 0.5, 3.2, ST).s + cone(a, b, zd + 12.2, 0.6, 2, CAP).s).join('') + ball(x + 1.8, BW / 2, zd + 14.2, 0.18, '#F0D08A').s;
  const chain = (x0, z0, x1, z1, y) => line([[x0, y, z0], [(x0 + x1) / 2, y, Math.min(z0, z1) + Math.abs(z1 - z0) * 0.28], [x1, y, z1]], BLUE, 1.3);
  const A1 = 11, A2 = 27;
  let s = deckShadow(zd) + landing(zd + 0.4) + box(0, 0, 0, 2.4, BW, zd, ST, n).s + chain(1.2, zd + 0.8, A1, zd + 9, 0.4)
    + box(0, 0, zd, A1, BW, 0.4, BLUE, { top: ROADC, flatTop: true, noSh: true }).s + chain(1.2, zd + 0.8, A1, zd + 9, BW - 0.4) + tw(A1);
  s += box(A1 + 3.6, 0.3, zd + 8.2, A2 - A1 - 3.6, 1, 0.9, BLUE, n).s + box(A1 + 3.6, 0, zd, A2 - A1 - 3.6, BW, 0.4, BLUE, { top: ROADC, flatTop: true, noSh: true }).s + box(A1 + 3.6, BW - 1.3, zd + 8.2, A2 - A1 - 3.6, 1, 0.9, BLUE, n).s;
  s += lanes(zd + 0.4) + walkers(zd + 0.4, [[6, '#C87474'], [20, '#3D5068']]) + tw(A2) + chain(A2 + 3.6, zd + 9, BL - 1.2, zd + 0.8, 0.4) + box(A2 + 3.6, 0, zd, BL - A2 - 3.6, BW, 0.4, BLUE, { top: ROADC, flatTop: true, noSh: true }).s + chain(A2 + 3.6, zd + 9, BL - 1.2, zd + 0.8, BW - 0.4);
  return [G(box(0, 0, 0, 0.01, 0.01, 0.01, ST, n), s)];
}
// West to east, as on the Thames: id, name, drawing, note, the landmark each stands beside and is built with, height of its road.
export const BRIDGES = [
  ['albertbridge', 'Albert Bridge', albertBridge, "Opened in 1873 and nicknamed the Trembling Lady for the way it shook. A notice asks troops to break step when they cross.", 'battersea', 2.45],
  ['westminsterbridge', 'Westminster Bridge', westminsterBridge, "A cast-iron bridge of seven arches, opened in 1862 and painted green, the colour of the seats in the House of Commons.", 'parliament', 2.7],
  ['waterloobridge', 'Waterloo Bridge', waterlooBridge, "Designed by Giles Gilbert Scott and finished in 1945. So many of its builders were women that it was long called the Ladies' Bridge.", 'waterloo', 2.9],
  ['millennium', 'Millennium Bridge', millenniumBridge, "A footbridge between St Paul's and Tate Modern. It opened in 2000, swayed under the crowd, and reopened steady in 2002.", 'tate', 2.45],
  ['towerbridge', 'Tower Bridge', towerBridgeRiver, "A bridge of 1894 whose roadway lifts to let tall ships through.", 'tower', 2.6],
];
// The sailing ship of the first Clinical level, moored in the river (kit units, about 14 long).
export const riverShip = () => [G(box(0, 0, 0, 0.01, 0.01, 0.01, M.wood, { noSh: true }), ship(0, 0, 14, 'sail').s, flag(4.2, 1.5, 1.6, '#C87474', 2.6).s)];

export const LANDMARKS = {
  albert: ['Royal Albert Hall', albertHall, "A round concert hall in Kensington, opened in 1871 and named for Prince Albert. The Proms are held here every summer."], buckingham: ['Buckingham Palace', buckingham, "The monarch's London home since Queen Victoria moved in, in 1837."], museum: ['British Museum', museum, "Opened in 1759 as the world's first public national museum. It holds the Rosetta Stone."], stpauls: ["St Paul's Cathedral", stPauls, "Christopher Wren's cathedral, built between 1675 and 1710 after the Great Fire of London."], gherkin: ['The Gherkin', gherkin, "An office tower at 30 St Mary Axe, opened in 2004 and nicknamed for its shape."], shard: ['The Shard', shard, "The tallest building in the United Kingdom, about 310 metres, finished in 2012."],
  trafalgar: ['Trafalgar Square', trafalgar, "A square named for the sea battle of 1805, with Nelson on his column and four bronze lions."], stpancras: ['St Pancras Station', stPancras, "A red brick Gothic station opened in 1868. Trains leave here for Paris."],
  battersea: ['Battersea Power Station', battersea, "A coal-fired power station with four chimneys, shut in 1983 and reopened in 2022 with shops and homes."], parliament: ['Big Ben and Parliament', parliament, "The Palace of Westminster. Big Ben is the Great Bell inside the clock tower, and it first chimed in 1859."], eye: ['The London Eye', eye, "A 135 metre observation wheel on the South Bank, turning since 2000."], waterloo: ['Waterloo Station', waterloo, "Opened in 1848 and, for sixteen years in a row until 2020, the busiest railway station in Britain."], tate: ['Tate Modern', tate, "A gallery of modern art inside the old Bankside power station, opened in 2000."], globe: ["Shakespeare's Globe", globe, "A 1997 rebuilding of Shakespeare's playhouse of 1599, under a thatched roof."], tower: ['The Tower of London', towerOfLondon, "A castle begun by William the Conqueror. Its White Tower dates from 1078, and the Crown Jewels are kept here."],
};

/* ---------------------------- royal parks ---------------------------- */
const ring = (n, x, y, r, f) => Array.from({ length: n }, (_, i) => f(x + r * Math.cos(i * 2 * Math.PI / n), y + r * Math.sin(i * 2 * Math.PI / n), i));
function hyde() {
  return [pond(9, 12, 5), pond(14, 9.6, 4.2), pond(17.6, 7.4, 2.6), path(1, 19, 22, 1.6), ship(8, 11.6, 2, 'boat', M.wood), ship(13.6, 8.6, 2, 'boat', '#C87474'), swan(16.8, 7.2), swan(10.6, 13.6),
    ...trees([[3, 3, 1.8], [6.4, 4.4, 1.6], [10, 2.6, 1.7], [21, 13, 1.8], [19.6, 16.6, 1.6], [3.4, 9, 1.7], [3, 15.6, 1.8], [7, 17, 1.5], [12, 17.4, 1.6], [16.4, 21.6, 1.5], [5, 22, 1.6], [21.4, 21, 1.6], [21.6, 3, 1.6]]),
    chair(14.6, 15.4, '#3F8F91'), chair(15.8, 15.8, '#C87474'), chair(17, 15.2, '#3F8F91'), bench(9, 20.8), lamp(4, 19.4), lamp(13, 19.4), lamp(20, 19.4), person(11, 19.6, '#C87474'), person(17, 19.4, '#3D5068')];
}
function kensington() {
  const R = '#B4604A';
  return [pond(15, 15, 4), swan(14, 15.6), swan(16.4, 14), path(11, 1, 1.6, 22), G(bl(2.6, 3, 7, 4.6, 4.4, R, { fl: 2, per: 6, perR: 3, ws: 'tall', roof: 'hip', r: 1.6, rc: M.slate, base: PORT, door: 0.5 }), stack(4, 5.2, 5, 0.5, 1.6, R), stack(8.2, 5.2, 5, 0.5, 1.6, R)),
    beds(2.8, 8.6, 6.6, 2, 2, '#C87474'), G(box(18.4, 3.4, 0, 2.4, 2.4, 1, '#D6CAB8'), box(18.8, 3.8, 1, 1.6, 1.6, 3.2, '#CDAA72', { noSh: true }), cone(19.6, 4.6, 4.2, 1.2, 4.6, '#CDAA72'), ball(19.6, 4.6, 8.9, 0.2, '#F0D08A')),
    ...trees([[14, 3, 1.7], [22, 9, 1.6], [3, 13, 1.8], [6.4, 16, 1.6], [3.4, 20, 1.7], [8.4, 21.4, 1.5], [21, 20.6, 1.7], [14.6, 21.6, 1.5], [9, 12.6, 1.5], [16.4, 8, 1.4], [21.6, 14.6, 1.5]]),
    bench(13.4, 10), lamp(10.4, 7), lamp(10.4, 17), person(12, 13, '#C8973E'), person(11.6, 19.6, '#7DA3BA')];
}
function green() {
  const av = []; for (let i = 0; i < 6; i++) { av.push(tree(2.6 + i * 3.8, 9.4, 1.9, i % 2 ? M.leaf : '#7FA86A'), tree(2.6 + i * 3.8, 14.6, 1.9, i % 2 ? '#7FA86A' : M.leaf)); }
  return [path(1, 11.2, 22, 1.6), ...av, ...[[5, 18.6, '#3F8F91'], [6.4, 19.6, '#F0E5D2'], [8, 18.4, '#3F8F91'], [15, 5, '#C87474'], [16.6, 4.4, '#F0E5D2'], [18, 5.6, '#C87474']].map(([x, y, c]) => chair(x, y, c)),
    ...trees([[3.6, 4, 1.6], [9, 3.4, 1.5], [20.6, 20, 1.6], [13.4, 20.6, 1.5], [3, 21.4, 1.5]]), lamp(6.4, 11.4), lamp(12, 11.4), lamp(17.6, 11.4), bench(9, 13), person(14, 12, '#C87474'), person(4.4, 12, '#3D5068')];
}
function stJames() {
  return [pond(8, 14, 4.6), pond(13, 10.6, 4.4), pond(17, 7.4, 3.4), G(box(11.4, 9, 0.5, 1.2, 7, 0.25, '#7DA3BA', { noSh: true }), line([[11.4, 9, 1.3], [11.4, 16, 1.3]], '#EDE6DA', 0.6), line([[12.6, 9, 1.3], [12.6, 16, 1.3]], '#EDE6DA', 0.6)),
    path(1, 20, 22, 1.4), path(11.4, 3, 1.2, 6), path(11.4, 16, 1.2, 4), swan(7, 14.6), swan(15.6, 7.6), swan(9.4, 12.6), swan(17.6, 8.6),
    beds(15, 16.6, 5, 2, 2, '#C87474'), beds(3, 4.6, 5, 2, 2, '#C8973E'),
    ...trees([[3, 9.6, 1.7], [4, 19, 1.5], [9, 20.6, 1.3], [20.6, 13, 1.8], [21, 3.4, 1.6], [16.6, 3, 1.5], [9.6, 4.6, 1.6], [21, 21.4, 1.5], [14.6, 21.6, 1.4], [2.8, 14.6, 1.5]]),
    bush(13.6, 14.4, 0.8, '#8FBF7A'), bench(6, 21.6), lamp(12, 20.4), lamp(18.6, 20.4), person(12, 12.4, '#C87474'), person(16.6, 20.2, '#3D5068')];
}
function regents() {
  const roses = [...ring(10, 12, 12, 5.4, (x, y, i) => bush(x, y, 0.62, i % 2 ? '#D98A8A' : '#E6B7B0')), ...ring(6, 12, 12, 2.9, (x, y, i) => bush(x, y, 0.55, i % 2 ? '#C87474' : '#F0D0C4'))];
  return [cyl(12, 12, 0, 7, 0.05, M.path, { top: M.path }), cyl(12, 12, 0.05, 6.2, 0.05, M.grass, { top: '#B3CC98' }), cyl(12, 12, 0.1, 3.6, 0.05, M.path, { top: M.path }), cyl(12, 12, 0.15, 2.2, 0.05, M.grass, { top: '#B3CC98' }), ...roses,
    G(cyl(12, 12, 0.15, 0.9, 0.4, '#D6CAB8', { top: M.water }), cyl(12, 12, 0.5, 0.16, 1.1, '#D6CAB8')),
    G(cyl(20, 20, 0, 1.7, 0.5, '#D6CAB8'), ...ring(6, 20, 20, 1.4, (x, y) => cyl(x, y, 0.5, 0.1, 1.9, '#FBF7F0')).sort((a, b) => a.k - b.k), cone(20, 20, 2.4, 2, 1.2, '#6FA796')),
    path(11.3, 1, 1.4, 4), path(11.3, 19, 1.4, 4), path(1, 11.3, 4, 1.4), path(19, 11.3, 4, 1.4),
    ...trees([[3, 3, 1.7], [7, 3.6, 1.5], [3.4, 7.6, 1.5], [20.6, 3.4, 1.7], [17, 3, 1.5], [21, 7.6, 1.5], [3, 20.6, 1.7], [3.6, 16.6, 1.5], [7.4, 21, 1.5], [16.4, 21.6, 1.4], [21.4, 16, 1.4]]),
    bench(14.4, 19.6), lamp(9.6, 19.4), lamp(19.4, 9.6), person(12.4, 17, '#C87474'), person(5, 12, '#7DA3BA')];
}
function primrose() {
  return [...mound(12, 11, 9.6, 6), part(12, 11, 1, bench(11.4, 10.8).s + person(12.6, 11.6, '#C87474', 1.4, 3.3).s + person(11, 11.8, '#3D5068', 1.4, 3.3).s + line([[12.6, 11.6, 4.6], [15, 9, 9]], '#FBF7F0', 0.3) + poly([[15, 9, 9], [15.5, 8.9, 9.9], [15, 8.6, 10.6], [14.6, 8.9, 9.8]], '#C4453C'), 24),
    path(1, 21, 22, 1.4), ...trees([[2.6, 3, 1.5], [21.6, 3.4, 1.5], [2.6, 19, 1.6], [6, 22.6, 1.4], [21.4, 19.4, 1.6], [17, 22.8, 1.4], [22, 12, 1.4]]), lamp(8, 21.2), lamp(16, 21.2), person(11, 21.4, '#C8973E')];
}
function greenwich() {
  const R = '#B4604A';
  return [...mound(11, 10, 8.6, 5), part(11, 10, 2.4, G(bl(8.6, 8.4, 4.4, 3, 2.6, R, { z: 2.75, fl: 1, per: 3, perR: 2, ws: 'tall', roof: 'hip', r: 1, rc: M.slate, door: 0.5 }), cyl(13.6, 9.6, 2.75, 1.1, 2.2, R), dome(13.6, 9.6, 4.95, 1.1, '#F3EEE6', 1.1), line([[9.4, 9, 6.4], [9.4, 9, 9]], M.dark, 0.5), ball(9.4, 9, 8.6, 0.32, '#C4453C')).s, 24),
    { k: -2, s: line([[11, 1.6, 0.04], [11, 22.4, 0.04]], '#F0D08A', 0.9) }, path(1, 20.6, 22, 1.4),
    G(bl(15, 16.4, 6.4, 2.6, 3.4, PORT, { fl: 2, per: 5, perR: 2, ws: 'tall', door: false, band: shade(PORT, 1.06) }), cols(15, 19, 0, 6.4, 3.4, 6, '#FFFFFF')),
    ...trees([[2.6, 3, 1.6], [21.4, 3.4, 1.6], [2.8, 18, 1.6], [21.6, 10, 1.5], [6, 22.4, 1.3], [21.6, 22, 1.4], [2.6, 11, 1.4]]), lamp(9, 20.8), person(12.4, 21, '#7DA3BA')];
}
function richmond() {
  const oak = '#5E8C54';
  return [lawn(1, 1, 22, 22, '#B3C48A'), pond(16, 8, 3), pond(19.4, 5.6, 2), ...trees([[4, 4, 2.2, oak], [9.6, 3.4, 2, oak], [3.4, 11, 2.1, oak], [8, 9, 1.8], [20.6, 14, 2.2, oak], [15, 19.6, 2.1, oak], [4.6, 19.6, 2, oak], [10, 21.4, 1.7], [21, 21, 1.8, oak], [13.6, 3, 1.6]]),
    bush(12, 14, 0.9, '#C8A85E'), bush(13.4, 15, 0.7, '#B89A5A'), bush(7, 15.4, 0.8, '#C8A85E'), bush(18, 11.6, 0.7, '#B89A5A'), bush(11, 8, 0.6, '#C8A85E'),
    deer(10.6, 12.4), deer(12.6, 11.4, '#8F6240'), deer(15, 14.6), deer(8.4, 17.6, '#8F6240'), deer(17.6, 17), deer(6.4, 7.4), swan(16, 8.4)];
}
function bushy() {
  const av = []; for (let i = 0; i < 6; i++) av.push(tree(8.6, 2.4 + i * 3.8, 2, i % 2 ? '#6E9E62' : '#7FA86A'), tree(15.4, 2.4 + i * 3.8, 2, i % 2 ? '#7FA86A' : '#6E9E62'));
  return [path(11, 1, 2, 22), cyl(12, 12, 0, 3.6, 0.3, '#D6CAB8', { top: M.water }), ...av.filter(t => Math.abs(t.b[1] + t.b[3] - 24) > 6),
    G(cyl(12, 12, 0.3, 0.7, 1, '#D6CAB8'), cyl(12, 12, 1.3, 0.3, 2.4, '#D6CAB8'), person(12, 12, '#F0D08A', 1.3, 3.7)),
    ...trees([[3, 4, 1.7], [3.6, 12, 1.8], [3, 20, 1.6], [21, 4.4, 1.7], [20.6, 12.4, 1.8], [21, 20.4, 1.6]]), deer(5.4, 16.6), deer(18.6, 8, '#8F6240'), bench(9.4, 17), lamp(10.4, 6), lamp(13.6, 18), person(12, 19.6, '#C87474')];
}
function victoriaTower() {
  return [path(1, 18, 22, 1.8), G(box(10.8, 9.8, 0, 2.4, 2.4, 0.8, '#D6CAB8'), ...[[11, 10], [13, 10], [11, 12], [13, 12]].map(([x, y]) => cyl(x, y, 0.8, 0.14, 1.8, '#C87474')), cone(12, 11, 2.6, 1.6, 3.4, '#6FA796'), ball(12, 11, 6.1, 0.16, '#F0D08A')),
    ...[3, 7, 11, 15, 19].flatMap((x, i) => [tree(x + 1, 21.4, 1.7, i % 2 ? M.leaf : '#7FA86A')]), ...trees([[3, 4, 1.7], [8, 3, 1.5], [17, 3.4, 1.6], [21, 6, 1.5], [3.4, 12, 1.6], [20.6, 13, 1.7]]),
    beds(5, 13.6, 4.4, 2, 2, '#C87474'), beds(14.6, 13.6, 4.4, 2, 2, '#C8973E'), bench(6, 16.6), bench(15.6, 16.6), lamp(4, 18.4), lamp(12, 18.4), lamp(20, 18.4), chair(8.6, 7, '#3F8F91'), chair(9.8, 7.6, '#F0E5D2'), person(10, 18.6, '#3D5068'), person(17, 18.4, '#C87474')];
}
export const PARKS = {
  kensington: ['Kensington Gardens', kensington, "Once part of the private gardens of Kensington Palace, with the Round Pond and the Albert Memorial."], green: ['The Green Park', green, "A quiet park of mature trees rising from plain grass, with no lake and almost no flowers."], primrose: ['Primrose Hill', primrose, "A hill on the north side of Regent's Park with a clear view of central London."], greenwich: ['Greenwich Park', greenwich, "Home of the Royal Observatory and the Prime Meridian, the line of zero longitude."],
  hyde: ['Hyde Park', hyde, "The largest in the chain of parks from Kensington Palace to St James's Park, with the Serpentine lake and Speakers' Corner."], regents: ["The Regent's Park", regents, "Designed by John Nash with James and Decimus Burton and opened to the public in 1835. Queen Mary's Gardens are its rose garden."], richmond: ['Richmond Park', richmond, "The largest royal park, enclosed by Charles I in 1637 and still home to herds of red and fallow deer."],
  victoriatower: ['Victoria Tower Gardens', victoriaTower, "A riverside garden beside Parliament, with the Buxton Memorial, which marks the Slavery Abolition Act of 1833."], stjames: ["St James's Park", stJames, "A park with a lake and pelicans, first presented to Charles II by the Russian ambassador in 1664."], bushy: ['Bushy Park', bushy, "Just north of Hampton Court Palace, known for its Chestnut Avenue, the Diana Fountain and its deer."],
};

/* -------------------------- Victorian streets -------------------------- */
const DOORS = ['#3D5068', '#B4453C', '#3F7F6A', '#2B3034', '#C8973E', '#6E5A8A'];
// A terrace: a run of joined houses with chimney stacks and painted doors.
function terr(x, y, len, along, h, col, rc = M.slate, o = {}) {
  const dp = o.dp || 4.2, n = Math.max(2, Math.round(len / 2.1)), r = o.r || 1.5, fl = o.fl || 2;
  const b = along === 'x' ? bl(x, y, len, dp, h, col, { fl, per: n, perR: 2, ws: 'tall', roof: 'x', r, rc, base: o.base, band: o.band, door: false })
    : bl(x, y, dp, len, h, col, { fl, per: 2, perR: n, ws: 'tall', roof: 'y', r, rc, base: o.base, band: o.band, door: false });
  const st = []; for (let i = 0; i < n; i += 2) st.push(along === 'x' ? stack((x + (i + 1) * len / n), y + dp / 2, h + r * 0.5, 0.55, 1.5, shade(col, 0.92)) : stack(x + dp / 2, y + (i + 1) * len / n, h + r * 0.5, 0.55, 1.5, shade(col, 0.92)));
  let ex = '';
  if (along === 'x') for (let i = 0; i < n; i++) ex += onL(x, y + dp, 0, rect(i * len / n + 0.12, 0, 0.5, 1.25, o.doors ? o.doors[i % o.doors.length] : DOORS[i % 6], ' rx=".08"'));
  else for (let i = 0; i < n; i++) ex += onR(x + dp, y, 0, rect(i * len / n + 0.12, 0, 0.5, 1.25, shade(DOORS[i % 6], 0.9), ' rx=".08"'));
  return G(b, ...st, ex);
}
const sq = (x, y, w, d) => [flat(x - 0.3, y - 0.3, w + 0.6, d + 0.6, '#4C7C5A', 0.02, -6), lawn(x, y, w, d)];   // a clipped hedge round a garden
const shops = (x, yf, w, cs) => cs.map((c, i) => awning(x + i * w / cs.length + 0.15, yf, 2.3, w / cs.length - 0.3, c, 0.9)).join('');
const church = (x, y, c = '#C9BCA6') => [bl(x, y, 7, 3.6, 4, c, { fl: 1, per: 4, ws: 'arch', roof: 'x', r: 2.6, rc: M.slate, door: false }), G(bl(x + 7, y + 0.4, 2.8, 2.8, 8, c, { fl: 3, per: 1, perR: 1, ws: 'arch', door: 0.5 }), cone(x + 8.4, y + 1.8, 8, 1.9, 5.4, '#55636B'), ball(x + 8.4, y + 1.8, 13.5, 0.14, '#F0D08A'))];
const PASTEL = ['#E2A79E', '#A9D2CA', '#EAD9A6', '#B9C7E0', '#E9C4B0', '#C5DDB6'];
// A Victorian street is not one piece: its block is four sub-lots, each the size of one of her plots
// (12 x 12 units), and each holds a different small thing. X, Y is the sub-lot's back corner.
const BRICK = [STOCK, RED, '#D9C7A6', '#C9A27E', '#9A6E5C', '#E9DFCC'], SLATES = [M.slate, '#55636B', '#6B7780', M.tile];
const Q = {
  // a terrace along the back of the lot, back gardens to the front
  rowX: (X, Y, c, rc, h, o = {}) => [terr(X + 1, Y + 1.2, 10, 'x', h, c, rc, o), beds(X + 1.4, Y + 6.8, 2.6, 3.2, 2, o.bed || M.leaf), tree(X + 6.2, Y + 8.6, 1.15), bush(X + 9.6, Y + 7.6, 0.5, M.rose), bush(X + 8.4, Y + 10.2, 0.4, '#E6D38A')],
  // a terrace down the side
  rowY: (X, Y, c, rc, h, o = {}) => [terr(X + 1.2, Y + 1, 10, 'y', h, c, rc, o), tree(X + 8.6, Y + 2.8, 1.25, M.leafD), beds(X + 6.8, Y + 6, 3.6, 3, 2, o.bed || '#B7A3D6'), bush(X + 9.8, Y + 10, 0.45, '#E6D38A')],
  // two short terraces round a yard
  ell: (X, Y, c, c2, rc, h) => [terr(X + 1, Y + 1, 10, 'x', h, c, rc), terr(X + 1, Y + 5.8, 5.2, 'y', h - 0.8, c2, rc, { dp: 3.6 }), tree(X + 8.4, Y + 8.6, 1.3), bush(X + 6.4, Y + 6.8, 0.45, M.rose), bench(X + 6.6, Y + 9.8)],
  // the corner pub and its garden
  pub: (X, Y, c = '#3F6B5A') => [G(bl(X + 1.6, Y + 1.6, 6.4, 5.6, 4.6, c, { fl: 2, per: 4, perR: 3, ws: 'big', wc: '#F0D08A', band: '#C8973E', door: 0.5, dc: '#2B3034' }), box(X + 1.4, Y + 1.4, 4.6, 6.8, 6, 0.4, shade(c, 0.75)), stack(X + 2.8, Y + 3, 5, 0.6, 1.4, RED)),
    beds(X + 1.8, Y + 7.5, 6, 0.6, 1, '#C87474'), chair(X + 9, Y + 3, '#3F8F91'), chair(X + 9.4, Y + 5.2, '#C87474'), tree(X + 9.4, Y + 9.2, 1.3), bench(X + 3.4, Y + 9.6), lamp(X + 6.4, Y + 10.4)],
  // shops under awnings with rooms above
  shops: (X, Y, c, h, cs) => [G(terr(X + 1, Y + 1.6, 10, 'x', h, c, M.slate, { fl: 2 }), strip(X + 1, Y + 5.8, 0, 10, 2.2, '#F3E3D0', 0.9), shops(X + 1, Y + 5.8, 10, cs)), path(X + 1, Y + 6.8, 10, 1.8), tree(X + 3, Y + 9.8, 1.1, '#7FA86A'), tree(X + 9, Y + 9.8, 1.1), person(X + 5, Y + 7.4, '#C87474'), person(X + 7.6, Y + 7.8, '#3D5068'), pillarbox(X + 10.6, Y + 8.2)],
  // a chapel in its churchyard
  chapel: (X, Y, c = '#C9BCA6') => [...church(X + 1, Y + 2.4, c), lawn(X + 1, Y + 6.6, 10, 4.4), tree(X + 2.6, Y + 8.6, 1.3, M.leafD), tree(X + 8.8, Y + 9, 1.2), bench(X + 5, Y + 8), bush(X + 6.6, Y + 10, 0.4, '#F3ECE0')],
  // three painted mews houses over a cobbled yard
  mews: (X, Y, k = 0) => [...[0, 1, 2].map(i => G(bl(X + 1 + i * 3.4, Y + 1.4, 3.4, 4, 4 + ((i + k) % 2) * 0.5, PASTEL[(i + k) % 6], { fl: 2, per: 2, perR: 2, ws: 'tall', roof: 'x', r: 1.3, rc: M.slate, door: 0.3, dc: DOORS[(i + k) % 6] }), stack(X + 1.8 + i * 3.4, Y + 3.4, 4.8, 0.5, 1.3, shade(PASTEL[(i + k) % 6], 0.9)))),
    flat(X + 1, Y + 5.4, 10.2, 3, '#BDB3A6', 0.02, -5), ...[0, 1, 2].map(i => bush(X + 1.6 + i * 3.4, Y + 5.9, 0.36, i % 2 ? '#C87474' : M.leaf)), G(bl(X + 1, Y + 8.6, 4.4, 2.4, 2.4, PASTEL[(k + 4) % 6], { fl: 1, per: 2, ws: 'big', wc: shade(DOORS[(k + 2) % 6], 1.1), roof: 'x', r: 1, rc: M.slate, door: false })), tree(X + 9, Y + 9.6, 1.1), lamp(X + 6.6, Y + 9.4)],
  // a railed garden kept by the neighbours
  green: (X, Y, k = 0) => [...sq(X + 1.6, Y + 1.6, 8.8, 8.8), tree(X + 3.4, Y + 3.6, 1.6), tree(X + 8.2, Y + 3.8, 1.4, M.leafD), tree(X + 3.8, Y + 8.4, 1.4, M.leafD), k % 2 ? tree(X + 8.4, Y + 8.4, 1.6) : pond(X + 8, Y + 8, 1.4), bench(X + 5.4, Y + 6), lamp(X + 6.2, Y + 2.4), bush(X + 6.4, Y + 9.4, 0.45, M.rose)],
  // a round green
  round: (X, Y) => [cyl(X + 6, Y + 6, 0, 4.6, 0.04, M.grass, { top: '#B3CC98' }), tree(X + 4.2, Y + 4.4, 1.7), tree(X + 7.8, Y + 4.8, 1.5, M.leafD), tree(X + 4.8, Y + 8, 1.5, M.leafD), tree(X + 8, Y + 8, 1.7), bench(X + 5.6, Y + 6.2), lamp(X + 1.6, Y + 10.2), phone(X + 10.2, Y + 10)],
  // a pair of villas in their gardens
  villas: (X, Y, c, c2, rc) => [G(bl(X + 1.4, Y + 1.6, 4.2, 4.2, 4.6, c, { fl: 2, per: 2, perR: 2, ws: 'tall', roof: 'hip', r: 1.7, rc, door: 0.5, base: PORT }), stack(X + 2.4, Y + 2.6, 5.4, 0.5, 1.5, shade(c, 0.9))),
    G(bl(X + 6.6, Y + 2.4, 4.2, 4.2, 3.6, c2, { fl: 2, per: 2, perR: 2, ws: 'tall', roof: 'x', r: 1.8, rc, door: 0.5 }), stack(X + 9.6, Y + 4.4, 4.6, 0.5, 1.5, shade(c2, 0.9))), tree(X + 2.6, Y + 8.8, 1.3), tree(X + 9.4, Y + 9.2, 1.2, M.leafD), beds(X + 4.6, Y + 7.6, 3, 2.4, 2, M.rose), bush(X + 6, Y + 10.4, 0.4, '#E6D38A')],
  // a board school and its playground
  school: (X, Y) => [G(bl(X + 1.4, Y + 1.4, 9.2, 4.6, 6.6, RED, { fl: 3, per: 6, perR: 3, ws: 'tall', band: CREAMY, base: CREAMY, roof: 'x', r: 2.2, rc: M.slate, door: 0.5 }), cone(X + 6, Y + 3.6, 8.8, 0.5, 2.2, '#6FA796')),
    flat(X + 1.4, Y + 6.6, 9.2, 4.2, '#C9BCA6', 0.02, -5), person(X + 3.6, Y + 8, '#C87474', 1.1), person(X + 5.4, Y + 9.4, '#7DA3BA', 1.1), person(X + 7.6, Y + 7.8, '#C8973E', 1.1), person(X + 8.8, Y + 9.6, '#7D9763', 1.1), tree(X + 10, Y + 10.2, 1)],
  // mansion flats
  flats: (X, Y, c, h, fl) => [bl(X + 1.4, Y + 1.4, 9.2, 5.6, h, c, { fl, per: 6, perR: 3, ws: 'tall', band: CREAMY, base: CREAMY, roof: 'hip', r: 1.6, rc: M.slate, door: 0.5 }), tree(X + 2.6, Y + 9.2, 1.3), tree(X + 9.2, Y + 9.4, 1.3, M.leafD), beds(X + 4.4, Y + 8.4, 3.2, 1.6, 1, M.rose), lamp(X + 6, Y + 10.6)],
  // a railway viaduct with workshops in its arches
  arches: (X, Y, k = 0) => [G(box(X, Y + 2.4, 0, 12, 3.6, 4.2, STOCK), archesL(X + 0.3, Y + 6, 0, 11.4, 4, 3.4, '#3A2A22', 0.75), box(X, Y + 2.4, 4.2, 12, 0.3, 0.6, shade(STOCK, 0.9), { noSh: true }),
    k ? G(box(X + 2, Y + 3.5, 4.3, 7, 1.4, 1.6, '#C4453C', { noSh: true }), strip(X + 2.2, Y + 4.9, 5, 6.6, 0.5, '#F6E7D0', 0.85)) : box(X + 3, Y + 3.5, 4.3, 5.4, 1.4, 1.6, '#3F8F91', { noSh: true })),
    flat(X + 1, Y + 6.2, 10, 2.4, '#BDB3A6', 0.02, -5), bl(X + 1.6, Y + 8.8, 4.4, 2.4, 2.2, k ? '#7DA3BA' : '#C8973E', { fl: 1, per: 2, ws: 'big', roof: 'x', r: 1, rc: M.slate, door: 0.7 }), tree(X + 8.8, Y + 9.6, 1.2), person(X + 7, Y + 7.2, '#3D5068')],
  // almshouses round a court, tall chimneys
  alms: (X, Y, c = STOCK) => [G(bl(X + 1, Y + 1, 10, 2.6, 2.8, c, { fl: 1, per: 6, ws: 'arch', roof: 'x', r: 1.4, rc: M.tile, door: false }), ...[2.4, 6, 9.6].map(x => stack(X + x, Y + 2.3, 3.4, 0.5, 2.2, shade(c, 0.9)))),
    G(bl(X + 1, Y + 3.6, 2.6, 6.4, 2.8, c, { fl: 1, per: 1, perR: 4, ws: 'arch', roof: 'y', r: 1.4, rc: M.tile, door: false }), stack(X + 2.3, Y + 6.8, 3.4, 0.5, 2.2, shade(c, 0.9))),
    lawn(X + 4, Y + 4, 4, 6), tree(X + 6, Y + 6.6, 1.3), bench(X + 5.2, Y + 9), G(bl(X + 8.4, Y + 3.6, 2.6, 6.4, 2.8, c, { fl: 1, per: 1, perR: 4, ws: 'arch', roof: 'y', r: 1.4, rc: M.tile, door: false }), stack(X + 9.7, Y + 6.8, 3.4, 0.5, 2.2, shade(c, 0.9)))],
};
// The paths between a block's four sub-lots.
const lanes4 = () => [path(11.4, 1, 1.2, 22), path(1, 11.4, 22, 1.2)];
const A0 = [0, 0], A1 = [12, 0], A2 = [0, 12], A3 = [12, 12];   // back, left, right and front sub-lots
const VIC = [
  // 0 a garden square in London stock brick
  () => [...lanes4(), ...Q.ell(...A0, STOCK, STOCK, M.slate, 5.4), ...Q.rowY(...A1, STOCK, M.slate, 5, { base: PORT }), ...Q.rowX(...A2, '#C9A27E', '#55636B', 4.4, { base: PORT }), ...Q.green(...A3, 1)],
  // 1 white stucco terraces with columned porches
  () => [...lanes4(), G(terr(1, 1.6, 10, 'x', 6.2, '#EFE8DA', '#6B7780', { fl: 3, band: '#FFFFFF', doors: ['#2B3034'] }), cols(1.4, 6, 0, 9.2, 1.7, 5, '#FFFFFF', 0.3)), ...sq(1.4, 7.4, 9.2, 3.2), tree(3.4, 9, 1.3), tree(8.4, 9, 1.3, M.leafD),
    ...Q.villas(...A1, '#F3EDE1', '#E9DFCC', '#6B7780'), ...Q.green(...A2, 0), G(terr(13, 13.4, 10, 'x', 5.2, '#F3EDE1', '#55636B', { fl: 2, band: '#FFFFFF', doors: ['#2B3034', '#3D5068'] }), cols(13.4, 17.8, 0, 9.2, 1.7, 5, '#FFFFFF', 0.3)), tree(15, 21, 1.2), bush(20, 20.6, 0.5, M.rose), phone(22, 21.6)],
  // 2 red mansion flats and a corner pub
  () => [...lanes4(), ...Q.flats(...A0, RED, 9, 5), ...Q.flats(...A1, '#9A6E5C', 7, 4), ...Q.green(...A2, 1), ...Q.pub(...A3)],
  // 3 a parish church among workers' terraces
  () => [...lanes4(), ...Q.rowX(...A0, STOCK, M.slate, 4.6), ...Q.rowY(...A1, RED, M.slate, 4.2, { base: CREAMY }), ...Q.chapel(...A2), ...Q.ell(...A3, '#C9A27E', STOCK, '#55636B', 4.4)],
  // 4 a high street of shops under awnings
  () => [...lanes4(), ...Q.shops(...A0, RED, 5.6, ['#C87474', '#3F8F91', '#C8973E']), ...Q.rowY(...A1, '#D9C7A6', '#6B7780', 4.6, { base: PORT }), ...Q.pub(...A2, '#6E3F45'), ...Q.shops(...A3, STOCK, 4.8, ['#3D5068', '#7D9763', '#B4453C'])],
  // 5 a board school with its playground
  () => [...lanes4(), ...Q.school(...A0), ...Q.rowY(...A1, STOCK, M.slate, 4.8), ...Q.villas(...A2, '#D9C7A6', STOCK, M.tile), ...Q.rowX(...A3, '#C9A27E', M.slate, 4.2, { base: PORT, bed: M.rose })],
  // 6 a mews in painted colours
  () => [...lanes4(), ...Q.mews(...A0, 0), ...Q.rowY(...A1, STOCK, M.slate, 4.4, { dp: 3.6 }), ...Q.green(...A2, 0), ...Q.mews(...A3, 3)],
  // 7 a crescent green ringed by cream terraces
  () => [...lanes4(), ...Q.ell(...A0, '#E9DFCC', '#F3EDE1', '#6B7780', 5.6), ...Q.rowY(...A1, '#E9DFCC', '#6B7780', 5, { fl: 3, band: '#FFFFFF' }), ...Q.rowX(...A2, '#F3EDE1', '#55636B', 4.6, { band: '#FFFFFF' }), ...Q.round(...A3)],
  // 8 railway arches and workshops
  () => [...lanes4().slice(1), ...Q.arches(...A0, 1), ...Q.arches(...A1, 0), ...Q.rowX(...A2, STOCK, M.slate, 4.2), ...Q.villas(...A3, RED, '#C9A27E', M.slate)],
  // 9 almshouses round a court
  () => [...lanes4(), ...Q.alms(...A0), ...Q.chapel(...A1, STOCK), ...Q.rowX(...A2, RED, M.tile, 4, { base: CREAMY }), ...Q.green(...A3, 1)],
];
// The same pieces, one sub-lot at a time, for the homes along the back of the town.
export const vicPiece = (i, v) => [
  () => Q.rowX(0, 0, BRICK[v % 6], SLATES[v % 4], 4 + (v % 3) * 0.6, v % 2 ? { base: PORT } : {}),
  () => Q.rowY(0, 0, BRICK[(v + 2) % 6], SLATES[(v + 1) % 4], 4.2 + (v % 2) * 0.8),
  () => Q.ell(0, 0, BRICK[v % 6], BRICK[(v + 1) % 6], SLATES[v % 4], 4.6 + (v % 2) * 0.6),
  () => Q.villas(0, 0, BRICK[(v + 3) % 6], BRICK[v % 6], SLATES[(v + 3) % 4]),
  () => Q.mews(0, 0, v),
  () => Q.shops(0, 0, BRICK[v % 6], 4.8 + (v % 2) * 0.8, [['#C87474', '#3F8F91', '#C8973E'], ['#3D5068', '#7D9763', '#B4453C']][v % 2]),
  () => Q.pub(0, 0, ['#3F6B5A', '#6E3F45', '#3D5068'][v % 3]),
  () => Q.chapel(0, 0, v % 2 ? STOCK : '#C9BCA6'),
  () => Q.flats(0, 0, BRICK[(v + 1) % 6], 6.4 + (v % 3), 4),
][i % 9]();
export const VICTORIAN = VIC.map((fn, i) => [['Bedford Square', 'Pelham Crescent', 'Albert Mansions', 'St Mary’s Row', 'Lamb’s Conduit Street', 'Board School Lane', 'Colville Mews', 'Royal Crescent', 'Arches Yard', 'Trinity Almshouses'][i], fn, ["A garden square: terraces of London stock brick round a shared private garden.", "White stucco terraces with columned porches, the look of Kensington and Belgravia from the 1840s.", "Red brick mansion flats of the 1890s, with a pub on the corner.", "Workers' terraces round a parish church, the common Victorian street.", "A high street: shops with awnings on the ground floor and homes above.", "A board school, the kind built after the 1870 Education Act opened schooling to every child.", "A mews: small houses over old stables and coach houses, now painted in bright colours.", "A crescent of cream terraces facing a shared green.", "Railway arches used as workshops, with terraces built up against the viaduct.", "Almshouses: small charity homes for the old, set round a green."][i]]);

// What a fixed block looks like before its time comes: a green lot.
export function meadow(v) {
  const t = [[4, 5], [9.6, 3.4], [18, 5.6], [20.4, 12], [15, 16], [6, 13.6], [4, 20], [11.6, 20.6], [19.6, 20]].filter((_, i) => (i * 5 + v) % 3 !== 0).map(([x, y], i) => (i + v) % 4 === 0 ? pine(x, y, 1.5) : tree(x, y, 1.4 + ((i + v) % 3) * 0.2, (i + v) % 2 ? M.leaf : M.leafD));
  return [...t, bush(12 + (v % 3), 10, 0.8, '#8FBF7A'), bush(8, 17 - (v % 4), 0.6, v % 2 ? '#C87474' : '#C8A85E'), bush(16.6, 8 + (v % 3), 0.6, '#E6D38A')];
}
