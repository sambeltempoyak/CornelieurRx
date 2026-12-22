// R&D, Clinical, Manufacturing (CMC) and Regulatory: fifteen buildings each.
// Every entry draws the real place named in that level's `look` line.
import {
  M, G, K, P, bl, box, cyl, cone, dome, flat, water, road, beds, yard, fence, hill, tree, pine, palm, bush,
  glasshouse, chimney, stack, tank, flag, cross, sign, board, awning, cols, portico, steps, van, truck, crate,
  container, person, robot, ship, hung, clock, timber, strip, stripR, archesL, band, winsL, onL, onT, rect, poly, line, roofY, hip, shade,
} from './kit.js';

const COP = '#D09A6A';   // copper
const still = (x, y, r = 0.9, h = 1.4) => G(cyl(x, y, 0, r, h, COP), cone(x, y, h, r, r * 1.2, COP), line([[x, y, h + r * 1.2], [x + r * 1.6, y, h + r * 0.9], [x + r * 1.6, y, 0.3]], shade(COP, 0.8), 1));
// Rows of coloured jars on a left front.
export function jars(x, yf, z, w, rows, h = 0.9) {
  const cs = [M.blue, M.amber, M.rose, M.sage, M.violet, M.teal, '#FBF7F0']; let s = '';
  for (let r = 0; r < rows; r++) {
    s += rect(0, r * h, w, 0.12, M.woodD);
    const n = Math.floor(w / 0.6);
    for (let i = 0; i < n; i++) s += rect(0.12 + i * (w / n), r * h + 0.12, w / n - 0.2, h * 0.6, cs[(i + r * 3) % cs.length], ' rx=".08"');
  }
  return onL(x, yf, z, s);
}
// A saw-tooth ring roof lying flat (the AstraZeneca disc).
function ringSaw(cx, cy, z, r0, r1, n) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283, b = ((i + 1) / n) * 6.283, m = (a + b) / 2;
    const p = (r, t) => `${(r * Math.cos(t)).toFixed(2)} ${(r * Math.sin(t)).toFixed(2)}`;
    s += `<path d="M${p(r0, a)}L${p(r1, a)}L${p(r1, m)}L${p(r0, m)}z" fill="#E4EEF0"/><path d="M${p(r0, m)}L${p(r1, m)}L${p(r1, b)}L${p(r0, b)}z" fill="${M.steel}"/>`;
  }
  return onT(cx, cy, z, s);
}
// A tall screen on a left front (a phone, a monitor).
const phone = (x, y, z, w = 1.4, h = 2.6, col = M.mint) => G(board(x, y, z, w, h, 'none', M.dark), onL(x, y, z, rect(0.15, 0.3, w - 0.3, h - 0.6, col, ' rx=".1"') + rect(w * 0.3, h * 0.55, w * 0.4, 0.14, '#fff') + rect(w * 0.25, h * 0.4, w * 0.5, 0.14, '#fff')));
const pad = (x, y, z, r = 1.2) => G(cyl(x, y, z, r, 0.12, '#9AA3A6'), onT(x, y, z + 0.13, `<circle r="${r * 0.7}" fill="none" stroke="#fff" stroke-width=".12"/><path d="M-.3 -.4V.4M.3 -.4V.4M-.3 0H.3" stroke="#fff" stroke-width=".14"/>`));
// A document with a seal on a left front.
const deed = (x, yf, z, w, h) => onL(x, yf, z, rect(0, 0, w, h, '#FBF7F0', ' rx=".1"') + [0.78, 0.62, 0.46].map(v => rect(w * 0.15, h * v, w * 0.7, 0.13, M.dark, ' opacity=".55"')).join('') + `<path d="M${w * 0.2} ${h * 0.25}q${w * 0.15} ${h * 0.12} ${w * 0.3} 0" stroke="${M.dark}" stroke-width=".09" fill="none"/><circle cx="${w * 0.74}" cy="${h * 0.22}" r="${w * 0.13}" fill="${M.rose}"/>`);

/* ------------------------------ R&D ------------------------------ */
export const rnd = [
  // 1 Chelsea Physic Garden: walled garden, herb beds, a small glasshouse
  () => [flat(0.5, 0.5, 11, 11, M.grass), yard(0.5, 0.5, 11, 11, 1.3, M.brick, { gate: 0.5 }), glasshouse(1.4, 1.4, 0, 4.2, 2.6, 1.7), beds(6.6, 1.5, 4, 2.4, 2), beds(1.5, 5.3, 4, 2.3, 2, M.sage), beds(6.6, 5.3, 4, 2.3, 2), beds(1.5, 8.5, 3.2, 1.8, 2), tree(9, 9.2, 1.1)],
  // 2 Apothecaries' Hall still room: brick, furnaces, copper stills
  () => [G(bl(1.5, 2, 7.5, 5, 3.6, M.brick, { fl: 1, per: 3, ws: 'arch', roof: 'x', r: 2.4, rc: M.tile, door: 0.5 }), chimney(3.5, 4.5, 5.6, 2.6, M.brickD), chimney(7, 4.5, 5.6, 2, M.brickD)), still(10.2, 8.2), still(8.6, 9.8, 0.6, 1), cyl(2.5, 9, 0, 0.55, 1.1, M.wood, { ring: 2, rc: M.woodD, rw: 0.8 }), cyl(3.9, 9.6, 0, 0.55, 1.1, M.wood, { ring: 2, rc: M.woodD, rw: 0.8 })],
  // 3 Timber-framed German town pharmacy, Paderborn
  () => [G(bl(3, 3, 6, 5, 2.6, M.white, { fl: 1, per: 3, door: 0.5 }), timber(3, 3, 0, 6, 5, 2.6), box(2.7, 2.7, 2.6, 6.6, 5.6, 2.6, M.white, { noTop: true }), timber(2.7, 2.7, 2.6, 6.6, 5.6, 2.6), winsL(2.7, 2.7, 2.6, 6.6, 5.6, 2.6, 1, 3), roofY(2.7, 2.7, 5.2, 6.6, 5.6, 3.8, M.tile, M.white)), sign(10, 8.8, 3.4, M.leafD, 'Rx'), tree(1.3, 9.6, 1), cyl(10.2, 4, 0, 0.5, 1, M.wood)],
  // 4 Tawangmangu: low Javanese clinic among herb terraces on Mount Lawu
  () => [box(0.5, 0.5, 0, 11, 2, 2.4, '#BFD6B0'), box(0.5, 2.5, 0, 11, 1.7, 1.3, M.grass), [2, 4.5, 7, 9.5].map(x => bush(x, 1.5, 0.55, M.leafD, 2.4)), [1.5, 3.8, 6, 8.2, 10.4].map(x => bush(x, 3.3, 0.5, M.leaf, 1.3)),
    bl(3.2, 5, 6, 3.8, 2, M.cream, { fl: 1, per: 3, roof: 'tier', r: 3.2, rc: M.tile, door: 0.5 }), beds(1, 9.6, 4.4, 1.7, 1), beds(6.8, 9.6, 4.4, 1.7, 1, M.sage), palm(1.5, 6.6, 1), palm(10.8, 6.2, 0.9)],
  // 5 Bayer works, Elberfeld: red-brick factory laboratory, tall windows
  () => [bl(1, 1.8, 9, 5.4, 5, M.brick, { fl: 1, per: 5, ws: 'tall', roof: 'saw', n: 4, r: 1.4, rc: M.slate, door: 0.12, base: M.brickD }), chimney(11, 3, 0, 11, M.brickD, true, 0.5), bl(1, 8.2, 4.2, 2.4, 2.6, M.brickD, { fl: 1, per: 2, roof: 'x', r: 1.2, rc: M.slate }), crate(7, 8.6, 0), crate(8.2, 9.2, 0, 0.9, M.woodD), cyl(10, 9.5, 0, 0.5, 1, M.wood)],
  // 6 Georg-Speyer-Haus, Frankfurt: a stone institute villa
  () => [flat(0.5, 0.5, 11, 11, M.grass), G(bl(2.5, 1.8, 7, 5.6, 5.6, M.stone, { fl: 2, per: 5, roof: 'hip', r: 2.6, rc: M.slate, base: M.conc }), stack(4, 4.5, 6.6, 0.6, 1.8, M.stone), stack(8, 4.5, 6.6, 0.6, 1.8, M.stone)), portico(4.6, 7.4, 0.3, 2.8, 3.4, 3), steps(4.6, 8.6, 2.8, 2), tree(1.3, 9.6, 1.2), tree(10.9, 9.2, 1), bush(3, 10.5), bush(9, 10.8)],
  // 7 Burroughs Wellcome, Tuckahoe: mid-century brick laboratory block
  () => [G(bl(1, 2.4, 10, 4.6, 6.2, M.brick, { fl: 3, ws: 'rib', wc: '#E3EFF0' }), box(2, 3.2, 6.2, 2.4, 1.6, 0.9, M.conc), box(6.8, 3.4, 6.2, 1.8, 1.8, 1.3, M.conc), stack(9.8, 3.6, 6.2, 0.5, 2.4, M.steel)), G(bl(4.3, 7, 3.4, 1.5, 2, M.white, { door: 0.5 }), box(4, 7, 2, 4, 1.9, 0.25, M.conc)), tree(1.5, 9.6, 1.2), tree(10.5, 9.4, 1.1), flag(9.2, 10.4, 0, M.sage)],
  // 8 China Academy of Chinese Medical Sciences, Beijing: grey block round a courtyard
  () => [bl(1, 1, 10, 2.6, 5, '#C9CCCB', { fl: 3, per: 7, roof: 'hip', r: 1.2, rc: M.slate }), bl(1, 3.6, 2.6, 7, 4.2, '#C9CCCB', { fl: 3, roof: 'hip', r: 1, rc: M.slate }), flat(3.6, 3.6, 4.8, 4.8, M.path), tree(6, 6, 1.2, M.leafD),
    bl(8.4, 3.6, 2.6, 7, 4.2, '#C9CCCB', { fl: 3, roof: 'hip', r: 1, rc: M.slate }), G(bl(3.6, 8.6, 4.8, 2, 2.6, '#C9CCCB', { roof: 'hip', r: 1.3, rc: M.slate }), strip(5.2, 10.6, 0, 1.6, 2, M.rose, 0.9), strip(5.6, 10.6, 0, 0.8, 1.6, M.dark, 0.8))],
  // 9 Pfizer, Groton: long, low laboratory campus by a river
  () => [water(0.5, 9.8, 11, 1.7), bl(1, 1, 10, 2.2, 2.8, M.white, { fl: 2, ws: 'rib', wc: '#BCD9DE' }), bl(1, 4, 6.4, 2, 2.2, M.white, { fl: 1, ws: 'rib', wc: '#BCD9DE' }), G(bl(8.2, 4, 2.8, 3.6, 3.6, M.conc, { fl: 2 }), stack(9.6, 5, 3.6, 0.5, 1.6, M.steel)), bl(1, 6.9, 6, 1.8, 2, M.cream, { fl: 1, ws: 'rib', wc: '#BCD9DE' }), tank(10, 8.6, 0, 0.6, 1.5), tree(7.8, 8.6, 0.9), tree(0.9, 9.2, 0.8)],
  // 10 NIH screening centre: a hall of robot arms and plate stackers
  () => [flat(1, 1, 10, 9.5, '#E6E9EA'), box(1, 1, 0, 10, 0.4, 5.2, M.steel), box(1, 1.4, 0, 0.4, 9, 5.2, shade(M.steel, 1.05)), G(box(1.6, 1.6, 0, 1.4, 1.4, 3.4, M.white), jars(1.6, 3, 0.2, 1.4, 4, 0.75)), G(box(8.6, 1.6, 0, 1.4, 1.4, 3.4, M.white), jars(8.6, 3, 0.2, 1.4, 4, 0.75)),
    robot(4.5, 4), robot(8, 5.2, 0, M.sage), robot(3.5, 7.4, 0, M.rose), G(box(2, 9.2, 0, 8.5, 0.9, 0.7, M.grey), box(3, 9.3, 0.7, 0.8, 0.7, 0.25, M.mint), box(5, 9.3, 0.7, 0.8, 0.7, 0.25, M.blush), box(7, 9.3, 0.7, 0.8, 0.7, 0.25, M.mint), box(9, 9.3, 0.7, 0.8, 0.7, 0.25, '#FBF7F0'))],
  // 11 Wellcome Genome Campus, Hinxton: glass pavilions in parkland
  () => [flat(0.5, 0.5, 11, 11, M.grass), G(bl(1, 1.2, 5, 3, 3.2, M.glass, { glassy: true }), box(0.7, 0.9, 3.2, 5.6, 3.6, 0.3, M.white)), G(bl(7, 2.5, 4, 3.4, 4.2, M.glass, { glassy: true }), box(6.7, 2.2, 4.2, 4.6, 4, 0.3, M.white)), G(bl(2, 6.2, 4.4, 2.8, 2.6, M.glass, { glassy: true }), box(1.7, 5.9, 2.6, 5, 3.4, 0.3, M.white)),
    cyl(8.8, 8.8, 0, 1.5, 0.06, M.water, { top: M.water }), tree(6.3, 5.2, 1), tree(1.2, 10, 1.1), tree(6.6, 10.6, 0.9), tree(11, 6.6, 0.9)],
  // 12 Moderna, Harwell: glass-and-steel research centre
  () => [G(bl(1.2, 1.4, 9.4, 6.4, 6.6, M.glass, { glassy: true, band: M.steel, base: M.steel }), box(2.4, 2.2, 6.6, 4, 2.6, 1, M.steel), stack(8.5, 3, 6.6, 0.5, 2, M.steel), stack(9.4, 3.6, 6.6, 0.5, 1.5, M.steel)), G(bl(3.4, 7.8, 4, 1.4, 2.4, M.white, { door: 0.5 }), band(3.4, 7.8, 2.4, 4, 1.4, M.rose, 0.4)), tank(10.6, 9.4, 0, 0.6, 2.2), tank(9.2, 10.2, 0, 0.6, 1.8), flag(1.2, 10.4, 0, M.rose), tree(2.6, 10.6, 0.9)],
  // 13 MRC Laboratory of Molecular Biology, Cambridge: the X-shaped building
  () => [G(bl(5, 0.8, 2.2, 4.2, 5.4, M.white, { fl: 3, ws: 'rib', wc: '#BCD9DE' }), stack(6.1, 1.4, 5.4, 0.7, 3, M.steel)), G(bl(0.8, 5, 4.2, 2.2, 5.4, M.white, { fl: 3, ws: 'rib', wc: '#BCD9DE' }), stack(1.5, 6.1, 5.4, 0.7, 3, M.steel)),
    bl(5, 5, 2.2, 2.2, 7, M.glass, { glassy: true }), G(bl(7.2, 5, 4.2, 2.2, 5.4, M.white, { fl: 3, ws: 'rib', wc: '#BCD9DE' }), stack(10.7, 6.1, 5.4, 0.7, 3, M.steel)), G(bl(5, 7.2, 2.2, 4.2, 5.4, M.white, { fl: 3, ws: 'rib', wc: '#BCD9DE' }), stack(6.1, 10.7, 5.4, 0.7, 3, M.steel)), tree(2, 2, 1), tree(10, 10, 1), tree(2.4, 10, 0.9)],
  // 14 AstraZeneca Discovery Centre, Cambridge: a glass disc, saw-tooth roof, courtyard
  () => [G(cyl(6, 6, 0, 5.2, 4, M.glass, { ring: 3, rc: '#fff', rw: 1 }), ringSaw(6, 6, 4, 5.2, 2.6, 22), onT(6, 6, 4.02, `<circle r="2.6" fill="${M.grass}"/>`), tree(6.2, 6.2, 0.9, M.leafD, 4), bush(5, 6.6, 0.5, M.leaf, 4)), tree(1, 10.6, 0.9), tree(11, 10.8, 0.8), flag(10.8, 1.6, 0, M.violet)],
  // 15 King's Cross, London: glass blocks between the canal and the railway lands
  () => [flat(0.5, 0.4, 11, 1.4, '#B9B2A6'), container(1.5, 0.5, 0.1, M.rose, 2.6), container(4.3, 0.5, 0.1, M.sky, 2.6), container(7.1, 0.5, 0.1, M.amber, 2.6), water(0.5, 10.1, 11, 1.5),
    G(bl(1, 2.6, 3.2, 3.4, 13, M.glass, { glassy: true }), box(1.4, 3, 13, 2.4, 2.6, 0.5, M.leaf)), G(bl(4.9, 2.4, 3, 4.2, 16.5, M.glassD, { glassy: true }), box(5.3, 2.8, 16.5, 2.2, 3.4, 0.8, M.steel)), G(bl(8.6, 3, 2.8, 3.6, 10.5, M.glass, { glassy: true, band: M.sage })), bl(1.8, 7.3, 7.4, 2, 3, M.white, { fl: 2, ws: 'rib', wc: '#BCD9DE' }), tree(10.4, 8.4, 1), tree(1, 9.2, 0.8)],
];

/* ---------------------------- Clinical ---------------------------- */
export const clinical = [
  // 1 Sick bay of a wooden warship (HMS Salisbury, 1747)
  // The ship herself lies in the river (city.js, CITY.ship). Her plot is the quay garden: the orange and lemon trees of the trial, crates and a flag.
  () => [flat(0.6, 0.6, 10.8, 10.8, M.grass), flat(5.2, 0.6, 1.4, 10.8, M.path), ...[[2.4, 2.4], [2.6, 5.8], [2.4, 9.2], [9.4, 2.6], [9.6, 6], [9.4, 9.4]].map(([x, y], i) => [tree(x, y, 1.15, i % 2 ? M.leafD : M.leaf), bush(x + 0.9, y + 0.7, 0.24, i % 2 ? '#E6D38A' : '#E8A23C'), bush(x + 0.2, y + 1.1, 0.2, i % 2 ? '#E8A23C' : '#E6D38A')]),
    crate(5.4, 8.6, 0, 0.9), crate(6.3, 9.2, 0, 0.8, M.woodD), crate(5.5, 8.7, 0.9, 0.7, '#E8A23C'), flag(5.9, 3.4, 0, M.rose, 3.4)],
  // 2 Franklin's house at Passy: a salon with a curtain between tester and patient
  () => [flat(0.5, 0.5, 11, 11, M.grass), G(bl(2.8, 2.4, 6.4, 5, 4.4, M.cream, { fl: 2, per: 4, ws: 'tall' }), bl(3, 2.6, 6, 4.6, 1.5, M.navy, { z: 4.4, fl: 1, per: 3, roof: 'hip', r: 0.9, rc: M.navy }), stack(4, 4, 5.9, 0.6, 1.6, M.cream), stack(8, 4, 5.9, 0.6, 1.6, M.cream),
    strip(5.1, 7.4, 0, 1.8, 2.6, M.dark, 0.85), hung(5.1, 7.4, 0.15, 1.1, 2.4, M.blush)), steps(5, 7.4, 2, 2), bush(2, 9, 0.7, M.leafD), bush(10, 9, 0.7, M.leafD), tree(1.4, 3.5, 1.1), fence(0.8, 0.8, 10.4, 10.4, M.navy)],
  // 3 Blegdamshospitalet, Copenhagen: brick pavilion fever hospital
  () => [flat(0.5, 0.5, 11, 11, M.grass), [0, 1, 2].map(i => bl(1, 1 + i * 3.7, 10, 2.2, 2.4, M.brick, { fl: 1, per: 6, ws: 'tall', roof: 'x', r: 1.4, rc: M.tile, door: 0.08 })), tree(3, 3.9, 0.7), tree(8, 3.9, 0.7), tree(5.5, 7.6, 0.7), tree(10.5, 7.6, 0.7), flag(1, 11.2, 0, M.rose, 3.4, '#FBF7F0')],
  // 4 Royal Brompton Hospital, London: Victorian brick ward, long windows
  () => [G(bl(1, 2.2, 10, 4.6, 5.4, M.brick, { fl: 2, per: 6, ws: 'arch', roof: 'x', r: 2, rc: M.slate, base: M.stone }), stack(3, 4.5, 7, 0.6, 1.6, M.brickD), stack(9, 4.5, 7, 0.6, 1.6, M.brickD)), G(bl(4.8, 6.8, 2.4, 0.9, 6.6, M.brickD, { fl: 2, per: 1, ws: 'arch', roof: 'y', r: 1.5, rc: M.slate, door: 0.5 }), clock(6, 7.7, 5.9, 0.5)), fence(0.6, 8.6, 10.8, 2.8, M.dark), tree(2, 9.8, 1), tree(10, 9.8, 1)],
  // 5 Helsinki, 1964: a small panelled office with a signed declaration
  () => [G(bl(3, 2.8, 6, 4.6, 3.6, '#EFD9A0', { fl: 1, per: 4, door: 0.2, roof: 'hip', r: 2.2, rc: M.copper, base: M.stone }), deed(6, 7.4, 0.7, 2.4, 2.5)), pine(1.5, 5, 1.3), pine(10.6, 4.4, 1.5), pine(10.2, 9.6, 1.1), flag(2, 9.6, 0, '#FBF7F0', 3.6, M.blue)],
  // 6 Keppel Street, London: art deco stone, gilded insects on the balconies
  () => [G(bl(1.4, 1.8, 9.2, 6.2, 5.6, M.stone, { fl: 3, per: 6, base: M.conc }), bl(2.4, 2.4, 7.2, 5, 1.8, M.stone, { z: 5.6, fl: 1, per: 5 }), bl(4.4, 3, 3.2, 3.8, 1.2, M.stone, { z: 7.4 }),
    onL(1.4, 8, 1.95, [0, 1, 2, 3, 4, 5].map(i => `<circle cx="${0.77 + i * 1.53}" cy="0" r=".32" fill="${M.gold}"/>`).join('') + rect(0, -0.25, 9.2, 0.14, M.gold)), strip(5.2, 8, 0, 1.6, 3, M.dark, 0.85), strip(5.2, 8, 3, 1.6, 0.3, M.gold)), steps(5, 8, 2, 2), tree(1, 10.2, 0.9), tree(11, 10.2, 0.9)],
  // 7 Northwick Park, Harrow: 1970s concrete hospital with a small first-in-human unit
  () => [bl(1, 1.8, 10, 6.6, 2, M.conc, { fl: 1, ws: 'rib', wc: '#DCE9EA' }), G(bl(2, 2.4, 8, 3.2, 8, '#D8D4CC', { z: 2, fl: 5, ws: 'rib', wc: '#DCE9EA' }), box(3, 3, 10, 2, 1.6, 0.9, M.grey)),
    G(bl(8, 9, 3, 2, 2, M.white, { door: 0.5, band: M.rose }), cross(8.7, 11, 1.1, M.rose, 0.4)), G(van(2, 9.6), strip(2, 10.7, 0.75, 2.2, 0.25, M.rose)), tree(6.4, 10.4, 0.8)],
  // 8 Richard Doll Building, Oxford: modern university research building
  () => [G(bl(1.4, 2, 6.2, 6, 6, M.glass, { glassy: true }), onL(1.4, 8, 0, [0.5, 1.7, 2.9, 4.1, 5.3].map(u => rect(u, 0, 0.3, 6, '#D9B48A')).join('')), poly([[0.9, 1.6, 6.2], [8.2, 1.6, 7.8], [8.2, 8.4, 7.8], [0.9, 8.4, 6.2]], M.steel), poly([[0.9, 8.4, 6.2], [8.2, 8.4, 7.8], [8.2, 8.4, 7.5], [0.9, 8.4, 5.9]], shade(M.steel, 0.8))),
    G(cyl(9.6, 6.6, 0, 1.9, 4.4, '#D9B48A', { ring: 4, rc: '#fff', rw: 0.6 }), cone(9.6, 6.6, 4.4, 2.1, 0.8, M.steel)), tree(2, 10.4, 1), tree(6.5, 10.6, 0.8)],
  // 9 UCLH Clinical Research Facility: a research ward inside a teaching hospital
  () => [bl(1, 1.8, 10, 7, 2.5, '#D9E4DC', { fl: 1, ws: 'rib', wc: '#fff' }), G(bl(2, 2.4, 5, 4, 12, M.white, { z: 2.5, fl: 8, ws: 'rib', wc: '#9CCFB8' }), strip(2, 6.4, 8.5, 5, 1.2, M.rose, 0.85), cross(4.5, 6.4, 13.2, M.leafD, 0.7)), bl(7.6, 3, 3, 3.6, 6, '#CFE5DA', { z: 2.5, fl: 4, ws: 'rib', wc: '#fff' }), G(van(3, 9.6), strip(3, 10.7, 0.75, 2.2, 0.25, M.leafD)), tree(9.5, 10.2, 0.9)],
  // 10 The 4S trial office, Scandinavia: a wall map of 94 hospitals
  () => [bl(3.4, 2.6, 6.6, 4.4, 4, '#C98574', { fl: 2, per: 4, roof: 'x', r: 2.2, rc: M.slate, door: 0.15, base: M.stone }), board(1, 9, 0.9, 6, 3.8, 'map'), flag(9, 8.6, 0, M.blue, 4, M.gold), flag(10.4, 9.8, 0, M.rose, 3.6, '#FBF7F0'), pine(1.4, 4, 1.3), pine(11, 5, 1.1)],
  // 11 NIH Clinical Center, Bethesda: hospital tower, a closed committee room at the top
  () => [bl(0.8, 3, 10.4, 4, 6, M.brick, { fl: 4, per: 8 }), K(G(bl(4, 2.2, 4, 5.8, 14, M.brick, { fl: 9, per: 3 }), bl(4.3, 2.5, 3.4, 5.2, 2, M.conc, { z: 14 }), band(4.3, 2.5, 15.3, 3.4, 5.2, M.gold, 0.4), flag(6, 4, 16, M.blue, 2.6)), 12), G(box(4.4, 8, 0, 3.2, 1.6, 1.8, M.conc), strip(5.3, 9.6, 0, 1.4, 1.4, M.dark, 0.8)), tree(1.6, 9, 1), tree(10.4, 9, 1)],
  // 12 Quintiles headquarters, Durham NC: a glass corporate office
  () => [bl(1, 2.6, 4.4, 6, 7, M.glass, { glassy: true }), bl(5.4, 3.6, 1.2, 4, 5, M.white, { fl: 3, per: 1, door: 0.5 }), G(bl(6.6, 1.6, 4.4, 6, 9.5, M.glassD, { glassy: true }), box(7.4, 2.4, 9.5, 2.6, 2.4, 0.7, M.steel)), pine(1.2, 10.2, 1.2), pine(3.4, 10.6, 1), pine(10.6, 9.4, 1.3), cyl(7.4, 10, 0, 1.3, 0.06, M.water, { top: M.water })],
  // 13 John Radcliffe Hospital, Oxford: long white blocks stepping down Headington hill
  () => [box(0.6, 0.6, 0, 10.8, 8.2, 1.6, M.grass), box(0.6, 8.8, 0, 10.8, 2.6, 0.5, '#C7D9BB'), G(bl(1.4, 1.4, 9.2, 2.6, 7, M.white, { z: 1.6, fl: 6, ws: 'rib', wc: '#A9CFE0' }), box(2.4, 2, 8.6, 2.2, 1.4, 0.9, M.grey), box(7, 2, 8.6, 1.6, 1.4, 0.7, M.grey)),
    bl(2.6, 4.2, 7.4, 2.2, 4.4, M.white, { z: 1.6, fl: 4, ws: 'rib', wc: '#A9CFE0' }), G(bl(1.2, 6.6, 6, 2, 2.2, '#EEF1F0', { z: 1.6, fl: 2, ws: 'rib', wc: '#A9CFE0' }), pad(3.2, 7.6, 3.8, 0.8)), G(bl(7.6, 6.6, 3.2, 2, 2.6, '#EEF1F0', { z: 1.6, fl: 1, ws: 'big', per: 2, wc: M.glass }), box(7.4, 6.4, 4.2, 3.6, 2.4, 0.25, M.rose)),
    stack(10.4, 1.6, 1.6, 0.6, 9, M.conc), G(van(2, 9.4), strip(2, 10.5, 0.75, 2.2, 0.25, M.rose)), tree(6, 10, 0.9, M.leaf, 0.5), tree(8, 10.4, 0.8, M.leafD, 0.5), tree(10.6, 9.6, 1, M.leaf, 0.5)],
  // 14 Science 37, Los Angeles: a hub with vans, nurses and phone screens instead of wards
  () => [G(bl(4, 3, 4.4, 3.2, 2.8, M.white, { fl: 1, ws: 'big', per: 2, band: M.rose })), phone(1.2, 6.4, 0.8), phone(9.6, 7.6, 0.8, 1.4, 2.6, M.blush), van(1, 9.4), van(5, 10.2, M.blush), van(8.6, 4.6, M.mint), person(4.4, 8.4, '#FBF7F0'), person(7.4, 8.6, M.mint), palm(1.6, 2.6, 1), palm(10.6, 2.4, 1.1), palm(11, 10.6, 0.8)],
  // 15 Insilico Medicine, Suzhou: a robot-run laboratory with no people on the floor
  () => [G(bl(1.4, 1.8, 9.2, 6.6, 5.2, '#EDEFF0', { band: M.dark }), strip(1.4, 8.4, 1, 9.2, 2.2, M.dark, 0.9), stripR(10.6, 1.8, 1, 6.6, 2.2, M.dark, 0.75), strip(1.4, 8.4, 0.7, 9.2, 0.18, '#7FE0D8'), strip(1.4, 8.4, 3.3, 9.2, 0.18, '#7FE0D8'), robot(3.4, 8.4, 1.1, M.amber, 1), robot(6.4, 8.4, 1.1, '#7FE0D8', 1), robot(9, 8.4, 1.1, M.rose, 1), dome(8, 4.4, 5.2, 1.2, '#FBF7F0', 0.8)),
    G(box(2, 10, 0.15, 1.3, 0.9, 0.5, M.dark), strip(2, 10.9, 0.3, 1.3, 0.12, '#7FE0D8')), G(box(5.4, 10.4, 0.15, 1.3, 0.9, 0.5, M.dark), strip(5.4, 11.3, 0.3, 1.3, 0.12, '#7FE0D8')), G(box(8.8, 9.8, 0.15, 1.3, 0.9, 0.5, M.dark), strip(8.8, 10.7, 0.3, 1.3, 0.12, '#7FE0D8'))],
];

/* ------------------------ Manufacturing (CMC) ------------------------ */
const press = (x, y) => G(box(x, y, 0, 1.6, 1.2, 0.5, M.dark), box(x + 0.1, y + 0.4, 0.5, 0.25, 0.25, 2, M.dark), box(x + 1.25, y + 0.4, 0.5, 0.25, 0.25, 2, M.dark), box(x, y + 0.3, 2.5, 1.6, 0.5, 0.35, M.dark), onL(x + 0.8, y + 0.8, 3.3, `<circle r=".8" fill="none" stroke="${M.dark}" stroke-width=".2"/><path d="M-.8 0H.8M0 -.8V.8" stroke="${M.dark}" stroke-width=".12"/>`), box(x + 0.65, y + 0.45, 0.5, 0.3, 0.3, 2, M.steel));
const pills = (x, y, z = 0, n = 5, col = '#FBF7F0') => Array.from({ length: n }, (_, i) => cyl(x + (i % 3) * 0.75, y + Math.floor(i / 3) * 0.75 + (i % 2) * 0.2, z, 0.3, 0.14, i % 2 ? col : M.blush));
const ahu = (x, y, z, w = 2, d = 1.4) => G(box(x, y, z, w, d, 0.9, M.steel), onL(x, y + d, z, `<circle cx="${w / 2}" cy=".45" r=".3" fill="${M.dark}" opacity=".6"/>`));
export const cmc = [
  // 1 German Pharmacy Museum, Heidelberg: a wooden counter with mortar, scales and drug jars
  () => [flat(2, 2, 8.5, 8, '#E6D8C2'), G(box(2.5, 2.5, 0, 7, 0.9, 4, M.wood), jars(2.5, 3.4, 0.3, 7, 4, 0.9)), G(box(2.5, 6, 0, 7, 1.5, 1.5, M.woodD, { top: M.wood }), cyl(4, 6.8, 1.5, 0.6, 0.7, M.stone), line([[4, 6.8, 2], [4.8, 6.8, 3.2]], M.woodD, 1.4),
    line([[7.4, 6.8, 1.5], [7.4, 6.8, 3.2]], M.gold, 1), line([[6.6, 6.8, 3], [8.2, 6.8, 3]], M.gold, 1), line([[6.6, 6.8, 3], [6.6, 6.8, 2.3]], M.gold, 0.5), line([[8.2, 6.8, 3], [8.2, 6.8, 2.3]], M.gold, 0.5), cyl(6.6, 6.8, 2.2, 0.4, 0.08, M.gold), cyl(8.2, 6.8, 2.2, 0.4, 0.08, M.gold)), cyl(2.2, 9.4, 0, 0.55, 1.1, M.wood, { ring: 2, rc: M.woodD, rw: 0.8 })],
  // 2 Apothecaries' Hall, London: courtyard workshop with stills and a chimney
  () => [flat(1, 1, 10, 10, '#E3D8C8'), bl(1, 1, 10, 3, 3.4, M.brick, { fl: 1, per: 5, ws: 'arch', roof: 'x', r: 1.8, rc: M.tile }), bl(1, 4, 3, 6.6, 3, M.brick, { fl: 1, roof: 'y', r: 1.6, rc: M.tile, door: 0.5 }), chimney(10, 5.2, 0, 8, M.brickD, true, 0.65), still(6.2, 6.6, 1, 1.5), still(8.4, 8.6, 0.7, 1.1), cyl(5, 9.6, 0, 0.55, 1.1, M.wood, { ring: 2, rc: M.woodD, rw: 0.8 }), crate(6.4, 9.8, 0)],
  // 3 A small Victorian workshop with a hand-worked tablet press, London
  () => [G(bl(2.2, 2.2, 6.4, 4.6, 3.4, M.brick, { fl: 1, per: 2, ws: 'big', roof: 'x', r: 2.2, rc: M.slate, door: 0.85, base: M.brickD }), chimney(3.4, 4.5, 5.2, 2, M.brickD)), press(3, 8.4), G(box(6.6, 8.6, 0, 2.6, 1.8, 0.7, M.wood), pills(7, 8.9, 0.7, 6)), crate(10, 6.4, 0)],
  // 4 Bandung quinine factory, 1896: Dutch colonial works with a chimney
  () => [bl(1, 2.2, 8, 5, 3.6, M.white, { fl: 1, per: 5, ws: 'tall', roof: 'hip', r: 2.6, rc: M.tile, base: M.conc }), bl(3.6, 7.2, 2.8, 0.7, 4.8, M.white, { fl: 1, per: 1, ws: 'arch', roof: 'y', r: 1.4, rc: M.tile, door: 0.5 }), chimney(10.6, 3.2, 0, 11, M.brickD, true, 0.6), bl(9.4, 5.6, 2, 4.6, 2.4, M.white, { roof: 'y', r: 1.3, rc: M.tile, fl: 1, noR: false }), palm(1.4, 9.8, 1), bush(5, 10.4, 0.6, M.leafD), bush(7, 10.8, 0.6, M.leafD), crate(7.4, 8.4, 0)],
  // 5 Bayer, Elberfeld on the Wupper: riverside chemical works, rows of chimneys
  () => [water(0.5, 10, 11, 1.6), bl(1, 1.2, 10, 3, 3.4, M.brick, { fl: 1, per: 7, ws: 'tall', roof: 'saw', n: 5, r: 1.2, rc: M.slate }), [0, 1, 2, 3].map(i => chimney(2 + i * 2.6, 5.1, 0, 7.5 + (i % 2) * 2, M.brickD, true, 0.45)), bl(1, 6.2, 10, 2.8, 3, M.brickD, { fl: 1, per: 7, ws: 'tall', roof: 'saw', n: 5, r: 1.2, rc: M.slate, door: 0.5 }), ship(6.5, 10.3, 3.6, 'boat')],
  // 6 Pfizer, Marcy Avenue, Brooklyn: a converted ice factory holding fourteen tall steel tanks
  () => [box(1, 1, 0, 10, 0.5, 7, M.brick), box(1, 1.5, 0, 0.5, 7.5, 7, shade(M.brick, 1.05)), flat(1.5, 1.5, 9.5, 7.5, '#DDD6CC'), [0, 1].map(r => [0, 1, 2, 3, 4, 5, 6].map(i => tank(2.3 + i * 1.25, 2.6 + r * 2.6, 0, 0.55, 5 - r * 0.6, M.steel, { ring: 3 }))),
    G(box(1.5, 7.4, 0, 9.5, 1.6, 2.2, M.brick), winsL(1.5, 7.4, 0, 9.5, 1.6, 2.2, 1, 6, 'arch'), strip(9, 9, 0, 1.4, 1.7, M.dark, 0.8)), G(truck(2, 10)), crate(8, 10, 0)],
  // 7 A clean white tablet plant with air-handling units on the roof
  () => [G(bl(1, 1.6, 10, 7, 5, M.white, { fl: 1, per: 6, band: M.blue, base: M.conc }), ahu(2, 2.4, 5), ahu(5, 2.4, 5), ahu(8, 2.4, 5), box(2.6, 4.6, 5, 6.6, 0.5, 0.5, M.steel), stack(9.8, 6, 5, 0.5, 2, M.steel)), G(box(2, 8.6, 0, 3, 1.2, 1.1, M.conc), strip(2.4, 9.8, 0, 2.2, 1, M.dark, 0.6)), van(6.4, 9.6, M.white), G(box(10, 9.4, 0, 1.2, 1.2, 0.2, M.wood), pills(10.1, 9.6, 0.2, 5))],
  // 8 A windowless clean-room box with gowning rooms, Nottingham
  () => [G(bl(2.4, 1.6, 8, 6.4, 5.6, M.white, { band: M.steel }), ahu(3.4, 2.4, 5.6, 2.4, 1.6), ahu(7, 2.4, 5.6, 2.4, 1.6), strip(2.4, 8, 2.4, 8, 0.2, M.blue, 0.8)), G(bl(1, 5, 1.4, 3, 2.6, '#E6EEF0', { door: false }), ''), G(bl(3.4, 8, 3.4, 2, 2.6, '#E6EEF0', { door: 0.3, fl: 1, per: 2 }), strip(5.4, 10, 0, 1, 1.8, M.sky, 0.9)), G(bl(7.4, 8, 2.2, 1.4, 2.2, '#E6EEF0', {})), tree(11, 10.6, 0.8)],
  // 9 A bulk drug (API) plant, Hyderabad: pipe racks, reactors and solvent tanks
  () => [bl(1, 1, 4, 3, 3.6, M.cream, { fl: 2, per: 3, band: M.blue }), [0, 1, 2].map(i => G(tank(6.6 + i * 1.7, 2.2, 1.2, 0.7, 2.6, M.steel), line([[6.6 + i * 1.7 - 0.6, 2.2, 0], [6.6 + i * 1.7 - 0.6, 2.2, 1.4]], M.dark, 0.8), line([[6.6 + i * 1.7 + 0.6, 2.2, 0], [6.6 + i * 1.7 + 0.6, 2.2, 1.4]], M.dark, 0.8))),
    K(G({ k: 0, s: '', b: [1, 5, 11, 5.6] }, [1.2, 4, 6.8, 9.6].map(x => line([[x, 5.3, 0], [x, 5.3, 3.4]], M.dark, 0.9)).join(''), line([[1, 5.3, 3.4], [11, 5.3, 3.4]], M.blue, 1.6), line([[1, 5.3, 2.9], [11, 5.3, 2.9]], M.amber, 1.4), line([[1, 5.3, 2.4], [11, 5.3, 2.4]], M.steel, 1.4)), 6),
    [0, 1, 2, 3].map(i => tank(2 + i * 2.2, 8, 0, 0.9, 2 + (i % 2) * 0.6, i % 2 ? M.cream : M.steel)), G(cyl(10.6, 9.6, 0, 0.45, 8, M.steel, { ring: 6, rc: M.dark, rw: 0.5 }), chimney(10.6, 9.6, 8, 0.4, M.steel, true, 0.3)), yard(0.6, 6.6, 9, 3.4, 0.4, M.conc)],
  // 10 MIT, Cambridge MA: one enclosed line the length of a room, powder in and tablets out
  () => [flat(1, 2.4, 10.4, 6.6, '#E6E9EA'), box(1, 2.4, 0, 10.4, 0.3, 4.4, M.glass), box(1, 2.7, 0, 0.3, 6.3, 4.4, M.glass), G(cone(2.4, 5.6, 2, 0.9, -0.01, M.amber), cyl(2.4, 5.6, 2.1, 0.9, 1.2, M.amber), box(1.8, 5, 0, 1.2, 1.2, 2, M.steel)),
    box(3.2, 5.1, 0.6, 1.4, 1, 1.4, M.blue), box(4.8, 5.1, 0.6, 1.4, 1, 1.9, M.steel), box(6.4, 5.1, 0.6, 1.4, 1, 1.4, M.teal), box(8, 5.1, 0.6, 1.4, 1, 1.7, M.steel), G(box(9.6, 5.1, 0, 1.2, 1, 0.8, M.white), pills(9.75, 5.3, 0.8, 4)), line([[3, 5.6, 1.3], [9.8, 5.6, 1.3]], M.dark, 0.8),
    G({ k: 99, s: '' }, poly([[1, 9, 0], [11.4, 9, 0], [11.4, 9, 4.4], [1, 9, 4.4]], M.glass, ' opacity=".35"'), poly([[11.4, 2.4, 0], [11.4, 9, 0], [11.4, 9, 4.4], [11.4, 2.4, 4.4]], M.glassD, ' opacity=".3"'), line([[1, 9, 4.4], [11.4, 9, 4.4], [11.4, 2.4, 4.4]], '#fff', 0.8), line([[11.4, 9, 0], [11.4, 9, 4.4]], '#fff', 0.8))],
  // 11 BioNTech BioNTainer, Kigali: stacked shipping-container clean rooms
  () => [flat(0.8, 0.8, 10.4, 10.4, '#E3DED5'), [0, 1, 2].map(i => [container(2, 2 + i * 1.5, 0.1, '#FBF7F0', 6), container(2, 2 + i * 1.5, 1.3, i === 1 ? M.mint : '#FBF7F0', 6)]), container(2, 6.5, 0.1, M.blue, 6), G(box(8.4, 2.4, 0, 1.6, 1.6, 1.2, M.steel), stack(9.2, 3.2, 1.2, 0.5, 1.6, M.steel)), line([[8, 7.7, 0], [9.4, 7.7, 1.3], [9.4, 6.6, 1.3]], M.dark, 1), tank(10.4, 6, 0, 0.6, 2.2), fence(0.8, 0.8, 10.4, 10.4), palm(1.6, 9.8, 0.9), flag(10, 10, 0, M.sage, 3.6, M.amber)],
  // 12 Bio Farma, Jalan Pasteur, Bandung: Dutch colonial main building, later vaccine halls behind
  () => [G(bl(1, 0.8, 4.6, 4, 6, M.white, { band: M.blue }), ahu(2, 1.6, 6)), G(bl(6.2, 0.8, 4.8, 4, 7.4, '#EDF1F2', { band: M.blue, fl: 1, per: 3 }), stack(9.8, 2, 7.4, 0.5, 2, M.steel)),
    bl(1.4, 5.6, 9.2, 3.2, 3, M.white, { fl: 1, per: 7, ws: 'arch', roof: 'hip', r: 2, rc: M.tile, base: M.conc }), G(bl(4.8, 8.4, 2.4, 0.9, 4.2, M.white, { fl: 1, per: 1, ws: 'arch', roof: 'hip', r: 1.6, rc: M.tile, door: 0.5, z: 0 })), palm(1.4, 10.4, 0.9), palm(10.6, 10.2, 0.9), flag(8.6, 10.6, 0, M.rose, 3.6, '#FBF7F0')],
  // 13 Samsung Biologics, Songdo: huge white blocks of bioreactor halls
  () => [G(bl(0.8, 0.8, 10.4, 3.2, 10, M.white, { band: M.blue, fl: 1, per: 8 }), ahu(2, 1.4, 10), ahu(6, 1.4, 10), stack(9.6, 2, 10, 0.6, 2.4, M.steel)), G(bl(0.8, 4.4, 6.4, 3, 8, '#EEF1F2', { band: M.blue, fl: 1, per: 5 }), ahu(2, 5, 8)), G(bl(7.6, 4.4, 3.6, 3, 6.4, M.white, { band: M.blue })),
    bl(1.6, 8, 8.8, 2.4, 4, '#E4ECF0', { fl: 3, ws: 'rib', wc: M.glassD, door: 0.5 }), tank(11, 9.2, 0, 0.5, 2.6), tree(1, 11, 0.7)],
  // 14 Novo Nordisk, Kalundborg: harbour-side campus of fermenter towers and tank farms
  () => [water(0.5, 9.6, 11, 2), bl(1, 0.8, 5, 3, 5, M.white, { fl: 3, ws: 'rib', wc: M.glassD, band: M.blue }), [0, 1, 2, 3].map(i => tank(7.2 + (i % 2) * 2.2, 1.6 + Math.floor(i / 2) * 2.2, 0, 0.95, 8 - Math.floor(i / 2) * 1.5, M.steel, { ring: 4 })),
    bl(1, 4.4, 4.4, 2.6, 3.4, M.cream, { fl: 1, per: 4, roof: 'saw', n: 3, r: 1, rc: M.slate }), [0, 1, 2, 3, 4].map(i => tank(1.6 + i * 1.5, 8.2, 0, 0.6, 1.8 + (i % 2) * 0.5, i % 2 ? M.white : M.steel, { ring: 1 })), tank(9.6, 7.4, 0, 1.2, 2.4, M.white), ship(2.4, 10, 6, 'cargo', M.navy)],
  // 15 Catalent, Bloomington, Indiana: a world map of linked plants, one model site
  () => [G(bl(1, 4.6, 10, 5, 4.6, M.white, { fl: 2, ws: 'rib', wc: M.glassD, band: M.blue }), ahu(2, 5.4, 4.6), ahu(7.6, 5.4, 4.6)),
    K(G({ k: 0, s: '', b: [3, 2, 9, 3] }, (() => { const [cx, cy] = P(6, 3, 9.5); return `<line x1="${cx}" y1="${cy + 40}" x2="${cx}" y2="${cy + 62}" stroke="${M.steel}" stroke-width="4"/><circle cx="${cx}" cy="${cy}" r="42" fill="${M.water}"/><path d="M${cx - 30} ${cy - 12}q10 -16 24 -10t10 14q-6 10 -18 8t-16 -12zM${cx + 6} ${cy + 6}q12 -6 22 2t-2 18q-12 4 -18 -6zM${cx - 26} ${cy + 14}q8 -4 12 4t-6 12q-8 -4 -6 -16z" fill="${M.grass}"/><path d="M${cx - 16} ${cy - 10}Q${cx} ${cy - 34} ${cx + 18} ${cy + 12}M${cx - 16} ${cy - 10}Q${cx - 30} ${cy + 6} ${cx - 20} ${cy + 20}M${cx + 18} ${cy + 12}Q${cx} ${cy + 30} ${cx - 20} ${cy + 20}M${cx + 2} ${cy - 14}Q${cx + 26} ${cy - 22} ${cx + 28} ${cy - 2}" stroke="${M.dark}" stroke-width="1" fill="none" stroke-dasharray="3 2"/>` + [[-16, -10], [18, 12], [-20, 20], [2, -14], [28, -2]].map(([a, b]) => `<circle cx="${cx + a}" cy="${cy + b}" r="3.2" fill="${M.rose}"/>`).join('') + `<circle cx="${cx}" cy="${cy}" r="42" fill="none" stroke="#fff" stroke-width="2" opacity=".7"/>`; })()), 5),
    truck(2, 10), truck(7, 10.4, '#FBF7F0', M.blue)],
];

/* --------------------------- Regulatory --------------------------- */
const book = (x, y) => G(box(x, y, 0, 1, 1, 1.6, M.wood), poly([[x - 0.4, y + 0.5, 2.3], [x + 0.5, y + 0.5, 1.9], [x + 0.5, y + 1.3, 1.5], [x - 0.4, y + 1.3, 1.9]], '#FBF7F0'), poly([[x + 0.5, y + 0.5, 1.9], [x + 1.4, y + 0.5, 2.3], [x + 1.4, y + 1.3, 1.9], [x + 0.5, y + 1.3, 1.5]], '#F1E6D4'), line([[x + 0.5, y + 0.5, 1.9], [x + 0.5, y + 1.3, 1.5]], M.rose, 1));
const scope = (x, y) => { const [cx, cy] = P(x, y, 0); return G({ k: x + y, s: '', b: [x - 0.6, y - 0.6, x + 0.6, y + 0.6] }, `<ellipse cx="${cx}" cy="${cy}" rx="10" ry="4.5" fill="${M.dark}"/><path d="M${cx - 5} ${cy - 1}v-14q0 -12 14 -16" stroke="${M.dark}" stroke-width="3.4" fill="none" stroke-linecap="round"/><path d="M${cx + 12} ${cy - 36}l-9 17" stroke="${M.gold}" stroke-width="5.5" stroke-linecap="round"/><rect x="${cx - 6}" y="${cy - 13}" width="13" height="2.6" rx="1" fill="${M.gold}"/>`); };
const files = (x, y, z, n, col = M.cream) => Array.from({ length: n }, (_, i) => box(x + (i % 2) * 0.08, y, z + i * 0.32, 0.9, 1.1, 0.28, [col, M.blush, M.mint, '#FBF7F0'][i % 4]));
const flags = (x, y, n, dx, dy, cs = [M.blue, M.rose, M.amber, M.sage, M.violet, M.teal, '#FBF7F0', M.navy], h = 3.4) => Array.from({ length: n }, (_, i) => flag(x + i * dx, y + i * dy, 0, cs[i % cs.length], h));
const table = (x, y, r = 0.9) => G(cyl(x, y, 0, 0.2, 0.8, M.woodD), cyl(x, y, 0.8, r, 0.15, '#FBF7F0'), [0, 1, 2, 3, 4, 5].map(i => { const a = i * 1.047; return cyl(x + Math.cos(a) * (r + 0.45), y + Math.sin(a) * (r + 0.45), 0, 0.22, 0.6, [M.blue, M.rose, M.amber, M.sage, M.violet, M.teal][i]).s; }).join(''));
export const regulatory = [
  // 1 Apothecaries' Hall, Blackfriars: the guild hall courtyard
  () => [flat(1, 1, 10, 10, '#E3D8C8'), bl(1, 1, 10, 2.8, 4.4, M.brick, { fl: 2, per: 6, ws: 'tall', roof: 'x', r: 1.8, rc: M.slate, base: M.stone }), bl(1, 3.8, 2.6, 7.2, 4, M.brick, { fl: 2, roof: 'y', r: 1.6, rc: M.slate }), G(cyl(6.4, 6.4, 0, 0.18, 2.6, M.dark), cyl(6.4, 6.4, 2.6, 0.4, 0.7, M.gold)),
    bl(8.4, 3.8, 2.6, 7.2, 4, M.brick, { fl: 2, roof: 'y', r: 1.6, rc: M.slate }), G(bl(3.6, 9.6, 4.8, 1.4, 3.4, M.brick, { roof: 'x', r: 1, rc: M.slate }), strip(5, 11, 0, 2, 2.6, M.stone), archesL(5.2, 11, 0, 1.6, 1, 2.3, M.dark, 0.85), onL(6, 11, 2.95, `<circle r=".42" fill="${M.gold}"/>`))],
  // 2 Royal College of Physicians, London: a college room, a great bound book on a lectern
  () => [G(bl(2.4, 2, 7.2, 5, 4.4, M.stone, { fl: 1, per: 4, ws: 'tall', roof: 'y', r: 1.9, rc: M.slate, base: M.conc })), portico(4, 7, 0.3, 4, 3.6, 4), steps(4, 8.2, 4, 2), book(9.4, 9), tree(1.4, 9.6, 1)],
  // 3 A Victorian analyst's room with microscope and reagent shelves, London, 1850s
  () => [G(bl(3, 2.4, 5.6, 4.6, 5, M.brick, { fl: 2, per: 3, ws: 'tall', roof: 'x', r: 1.8, rc: M.slate, door: 0.2, base: M.stone }), stack(4, 4.6, 6.6, 0.6, 1.6, M.brickD)), G(box(1, 8.4, 0, 3.2, 0.7, 2.6, M.wood), jars(1, 9.1, 0.2, 3.2, 3, 0.8)), scope(9.6, 9), fence(8.6, 2.4, 2.6, 4.6, M.dark)],
  // 4 Department of Agriculture South Building, Washington DC: 1930s government office block
  () => [G(bl(0.8, 1.6, 10.4, 6.2, 6.4, M.stone, { fl: 4, per: 9, base: M.conc, band: shade(M.stone, 0.92) })), cols(3.6, 7.8, 0.5, 4.8, 4.4, 6, '#FBF7F0', 0.4), steps(3.4, 7.8, 5.2, 2), flag(6, 9.4, 0, M.blue, 4.4, M.rose), tree(1.4, 10, 0.9), tree(10.8, 10, 0.9)],
  // 5 FDA, Washington, 1960: a single reviewer's desk stacked with files
  () => [bl(1.4, 1.6, 9, 4, 4.4, M.conc, { fl: 3, per: 7, door: 0.5, base: shade(M.conc, 0.9) }), G(box(3.6, 7.6, 0.9, 4.8, 2.2, 0.3, M.wood), box(3.8, 7.8, 0, 0.3, 0.3, 0.9, M.woodD), box(7.9, 7.8, 0, 0.3, 0.3, 0.9, M.woodD), box(3.8, 9.3, 0, 0.3, 0.3, 0.9, M.woodD), box(7.9, 9.3, 0, 0.3, 0.3, 0.9, M.woodD),
    ...files(4, 8, 1.2, 9), ...files(5.3, 8.2, 1.2, 5), ...files(7, 8, 1.2, 12, '#FBF7F0'), cyl(6.3, 9.2, 1.2, 0.25, 0.5, M.rose)), G(box(5.4, 10.4, 0, 1, 1, 0.9, M.woodD), box(5.4, 10.4, 0.9, 1, 0.2, 1, M.woodD))],
  // 6 Uppsala Monitoring Centre: sorting trays of yellow cards; a riverside office
  () => [water(0.5, 9.8, 11, 1.7), bl(2, 2, 7.6, 4.6, 4.4, '#F0DFA8', { fl: 2, per: 5, roof: 'hip', r: 2, rc: M.tile, door: 0.5, base: M.stone }), G(box(1.6, 7.6, 0, 3.4, 1.4, 1, M.wood), [0, 1, 2, 3, 4].map(i => box(1.8 + i * 0.6, 7.75, 1, 0.45, 1.1, 0.7 + (i % 2) * 0.3, '#F2D25C').s).join('')), G(box(6.6, 7.8, 0, 3, 1.3, 1, M.wood), [0, 1, 2, 3].map(i => box(6.8 + i * 0.65, 7.95, 1, 0.45, 1, 0.5 + (i % 3) * 0.3, '#F2D25C').s).join('')),
    flag(10.6, 6, 0, M.blue, 4, '#F2D25C'), tree(1, 4, 1)],
  // 7 NIBSC, South Mimms: a low laboratory campus in the country
  () => [flat(0.5, 0.5, 11, 11, M.grass), G(bl(1, 1.4, 6, 2.6, 2.6, M.brick, { fl: 1, ws: 'rib', wc: '#E3EFF0' }), stack(2, 2.6, 2.6, 0.45, 1.6, M.steel), stack(5, 2.6, 2.6, 0.45, 1.6, M.steel)), G(bl(7.6, 2.4, 3.4, 4, 3, M.brickD, { fl: 2, per: 2 }), stack(9.4, 4, 3, 0.45, 1.8, M.steel)), G(bl(1.4, 5.4, 5, 2.4, 2.4, M.brick, { fl: 1, ws: 'rib', wc: '#E3EFF0', door: 0.8 }), stack(2.6, 6.4, 2.4, 0.45, 1.4, M.steel)),
    [1.2, 3, 4.8, 6.6, 8.4, 10.2].map(x => bush(x, 9.4, 0.6, M.leafD)), tree(9.6, 8, 1), tree(1.6, 10.8, 0.9), tree(11, 10.6, 1)],
  // 8 GMP inspection: inspectors with clipboards on a factory floor; a small Geneva secretariat
  () => [bl(1, 1.4, 6.4, 4.6, 3.4, M.cream, { fl: 1, per: 4, roof: 'saw', n: 3, r: 1.3, rc: M.slate, door: 0.8 }), G(bl(8.2, 2.4, 3, 3, 3.6, M.white, { fl: 2, per: 2, door: 0.5 }), flag(9.6, 3.8, 3.6, '#FBF7F0', 2.6, M.rose)),
    G(board(2.2, 8.4, 0.9, 2.6, 3.4, 'tick'), onL(3, 8.4, 4.2, rect(0, 0, 1, 0.4, M.steel, ' rx=".1"'))), person(6, 8.6, '#FBF7F0'), person(7.6, 9.4, M.violet), G(box(9, 8.4, 0, 2, 1.2, 0.8, M.grey), pills(9.2, 8.6, 0.8, 5))],
  // 9 BPOM, Jalan Percetakan Negara, Jakarta: ministry-style headquarters compound
  () => [flat(0.6, 0.6, 10.8, 10.8, '#E6E0D4'), bl(1, 2.4, 2.6, 5, 3.4, M.cream, { fl: 2, roof: 'hip', r: 1.2, rc: M.tile }), G(bl(3.6, 1.6, 5, 5.6, 7.4, M.white, { fl: 5, per: 4, band: M.violet, door: 0.5 }), bl(4.2, 2.2, 3.8, 4.4, 0.6, M.white, { z: 7.4, roof: 'tier', r: 2.6, rc: M.tile })), bl(8.6, 2.4, 2.6, 5, 3.4, M.cream, { fl: 2, roof: 'hip', r: 1.2, rc: M.tile }),
    flag(6.1, 9.2, 0, M.rose, 4.6, '#FBF7F0'), fence(0.6, 0.6, 10.8, 10.8, M.dark), palm(1.8, 9.8, 0.9), palm(10.2, 9.8, 0.9)],
  // 10 ICH, Geneva: a meeting house with round tables and flags
  () => [G(bl(1.6, 1.4, 8.8, 4, 3, M.white, { fl: 1, ws: 'big', per: 6, wc: M.glass }), box(1.2, 1, 3, 9.6, 4.8, 0.35, M.stone)), flat(1, 6, 10, 5.2, M.path), table(3.2, 8), table(6.6, 9.4), table(9.4, 7.4, 0.7), flags(1.2, 10.9, 6, 1.8, 0)],
  // 11 WHO headquarters, Geneva: a long modern slab raised on columns, above the lake
  () => [water(0.4, 10, 11.2, 1.6), box(0.6, 0.6, 0, 10.8, 9.2, 0.6, M.grass), flat(1, 6.8, 10, 1.4, M.path, 0.62), K(cols(1.4, 2.6, 0.6, 9.4, 2, 6, M.conc, 0.45), 12.1), K(box(4.6, 3, 0.6, 3, 2.6, 2, M.glass), 12.2),
    K(G(bl(1, 2.2, 10.2, 3.8, 6.6, '#DDE6EA', { z: 2.6, fl: 7, per: 14, perR: 5, wc: '#8FB3CC' }), cols(1.4, 5.5, 0.6, 9.4, 2, 6, M.conc, 0.45), box(0.8, 2, 9.2, 10.6, 4.2, 0.4, M.white), box(4, 2.8, 9.6, 3.4, 2, 0.8, M.white), flag(2, 4, 9.6, M.sky, 2.6)), 12.5),
    G(cyl(9.2, 8, 0.6, 1.4, 1.5, M.white, { ring: 1, rc: '#8FB3CC', rw: 2.4 }), cone(9.2, 8, 2.1, 1.55, 0.5, M.steel)), [0, 1, 2, 3].map(i => flag(1.4 + i * 1.3, 8.6, 0.6, [M.sky, '#FBF7F0', M.rose, M.amber][i], 2.8)), tree(6.6, 8.8, 0.8, M.leaf, 0.6)],
  // 12 MHRA, 10 South Colonnade, Canary Wharf: an office tower in the docklands
  () => [water(0.5, 9, 11, 2.6), bl(1, 2, 3, 3.6, 8, M.glassD, { glassy: true }), G(bl(4.4, 1.6, 4, 4.6, 15, M.glass, { glassy: true, band: M.steel }), hip(4.4, 1.6, 16.6, 4, 4.6, 2, M.steel, 0)), bl(8.8, 2.4, 2.4, 3.6, 10.5, '#C9D5DA', { fl: 9, ws: 'rib', wc: M.glassD }), box(0.8, 6.4, 0, 10.6, 2.4, 0.6, M.conc), tree(2, 7.6, 0.7, M.leaf, 0.6), tree(9.6, 7.6, 0.7, M.leaf, 0.6), ship(3, 9.8, 3.4, 'boat')],
  // 13 European Medicines Agency, Zuidas, Amsterdam: glass tower with a green atrium
  () => [bl(1, 2.4, 10, 6, 2.4, M.white, { fl: 1, ws: 'big', per: 7, wc: M.glass }), G(bl(2.4, 2.8, 7, 4.6, 14.4, M.glass, { z: 2.4, glassy: true }), strip(5, 7.4, 2.4, 1.8, 14.4, '#A9D6A0', 0.95), [3.4, 6.2, 9, 11.8, 14.6].map(z => onL(5.9, 7.4, z, `<circle r=".65" fill="${M.leafD}"/><circle cx="-.2" cy=".3" r=".3" fill="${M.leaf}"/>`)).join(''), box(2.2, 2.6, 16.8, 7.4, 5, 0.3, M.white)),
    flags(1.4, 10.4, 5, 1, 0, [M.blue, M.gold, M.blue, M.gold, M.blue], 3), tree(9, 10.2, 0.9), tree(10.8, 9.6, 0.8)],
  // 14 WHO Listed Authorities: a hall of flags with a wall listing the trusted authorities
  () => [G(bl(1.4, 1.4, 9.2, 4.4, 4.6, M.stone, { roof: 'flat', base: M.conc }), box(1, 1, 4.6, 10, 5.2, 0.4, M.white), onL(2.2, 5.8, 0.6, rect(0, 0, 7.6, 3.6, '#FBF7F0', ' rx=".15"') + [0, 1, 2, 3, 4].map(i => `<circle cx=".6" cy="${0.5 + i * 0.65}" r=".2" fill="${M.leafD}"/>` + rect(1.1, 0.42 + i * 0.65, 2.2, 0.16, M.dark, ' opacity=".55"') + `<circle cx="4.3" cy="${0.5 + i * 0.65}" r=".2" fill="${M.leafD}"/>` + rect(4.8, 0.42 + i * 0.65, 2.2 - (i % 2) * 0.5, 0.16, M.dark, ' opacity=".55"')).join(''))),
    flags(1, 7.6, 6, 1.9, 0), flags(1.9, 9.2, 5, 1.9, 0, [M.teal, M.navy, M.gold, M.rose, M.sage]), flags(1, 10.8, 6, 1.9, 0, [M.violet, M.amber, M.blue, '#FBF7F0', M.rose, M.sage])],
  // 15 FDA White Oak, Silver Spring: a large wooded federal campus
  () => [flat(0.4, 0.4, 11.2, 11.2, M.grass), bl(1.6, 1.4, 3.6, 2.4, 4.6, M.brick, { fl: 3, ws: 'rib', wc: M.glass }), bl(6.4, 1.2, 4.2, 2.4, 5.6, M.brick, { fl: 4, ws: 'rib', wc: M.glass }), bl(1.2, 4.6, 2.4, 3.6, 4, M.brick, { fl: 3, ws: 'rib', wc: M.glass }),
    G(cyl(6, 6, 0, 2.1, 3.4, M.glass, { ring: 3, rc: '#fff', rw: 0.8 }), cone(6, 6, 3.4, 2.3, 0.6, M.steel), flag(6, 6, 4, M.blue, 3, M.rose)), bl(8.6, 4.6, 2.4, 3.6, 4.6, M.brick, { fl: 3, ws: 'rib', wc: M.glass }), bl(3.2, 8.8, 5.6, 1.8, 3, M.brickD, { fl: 2, ws: 'rib', wc: M.glass, door: 0.5 }),
    [[0.8, 0.8], [5.4, 0.9], [11, 0.9], [0.7, 3.6], [11.2, 3.8], [0.8, 8.8], [1.8, 10.6], [10.2, 9], [11, 11], [9.2, 11], [4.4, 4.4], [8, 8.2]].map(([x, y], i) => (i % 3 ? tree : pine)(x, y, 0.8 + (i % 3) * 0.12, i % 2 ? M.leaf : M.leafD))],
];
