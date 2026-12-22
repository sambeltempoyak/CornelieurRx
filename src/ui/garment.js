// A garment on its hanger, drawn from an outfit's cut and colours
// (content/outfits.js). Used on the wardrobe rail and the boutique rail.
const SLEEVE = {
  long: 'M20 15L30 18l10-3 10 7 3 22-6 1-3-17-3 2H19l-3-2-3 17-6-1 3-22z',
  short: 'M20 15L30 18l10-3 10 7-4 7-5-3H19l-5 3-4-7z',
  none: 'M22 15l8 3 8-3 3 4v8H19v-8z',
};
const BODY = { // the part below the shoulders, by cut: [path, hem y]
  top: 'M19 24H41V43H19z',
  dress: 'M19 24H41L47 66Q30 70 13 66z',
  coat: 'M19 24H41L45 76H15z',
};
const LEGS = {
  set: 'M20 42H40L41 80H32L30 52 28 80H19z',
  wide: 'M19 42H41L48 80H32L30 54 28 80H12z',
  shorts: 'M19 42H41L43 57H32L30 50 28 57H17z',
  skirt: 'M20 42H40L45 63Q30 66 15 63z',
};
export function garment(o, size = 72) {
  const long = o.cut === 'dress' || o.cut === 'coat';
  const edge = `stroke="${o.trim}" stroke-width="1" stroke-linejoin="round"`;
  const legs = !long && LEGS[o.cut] ? `<path d="${LEGS[o.cut]}" fill="${o.bot || o.top}" ${edge}/>` : '';
  const under = o.cut === 'coat' && o.bot ? `<path d="M24 24H36L38 70H22z" fill="${o.bot}"/>` : '';
  const detail = o.cut === 'coat' ? `<path d="M30 30V76M24 18l6 12 6-12" fill="none" stroke="${o.trim}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`
    : o.cut === 'dress' ? `<path d="M20 40Q30 43 40 40" fill="none" stroke="${o.trim}" stroke-width="1.2"/>` : '';
  return `<svg class="garment" viewBox="0 0 60 84" height="${size}" aria-hidden="true">
  <path d="M30 12V9a3 3 0 1 0-3-3" fill="none" stroke="#B88A3A" stroke-width="1.6" stroke-linecap="round"/>
  <path d="M11 19L30 12l19 7" fill="none" stroke="#B88A3A" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
  ${legs}${under}<path d="${BODY[long ? o.cut : 'top']}" fill="${o.top}" ${edge}/>
  <path d="${SLEEVE[o.sleeve] || SLEEVE.long}" fill="${o.top}" ${edge}/>${detail}</svg>`;
}
// A hairstyle as a small head seen from the side of the mirror.
const HAIRCUT = {
  B001: 'M12 26Q10 6 30 6q20 0 18 20l3 30q-8 4-12-2l1-26q-10-2-14-10-6 4-6 12l1 24q-6 6-12 2z',
  B004: 'M13 26Q11 6 30 6q19 0 17 20l1 14q-5 3-8-1V26q-8-2-12-9-5 4-5 11v12q-4 4-9 1z',
  B005: 'M14 24Q13 6 30 6q14 0 16 12 9-2 10 10 1 14-6 26-3-10-4-22-2-4-6-6-8 0-13-6-4 3-4 9z',
  B003: 'M14 24Q13 7 30 6q17 1 16 16-4-6-10-6-8 2-14-2-4 3-4 10z',
};
export function haircut(h, size = 56) {
  return `<svg class="haircut" viewBox="0 0 60 60" height="${size}" aria-hidden="true">
  <ellipse cx="30" cy="27" rx="13" ry="15.5" fill="#EBD0BA"/><rect x="26" y="40" width="8" height="10" rx="2" fill="#E3C3AA"/>
  <path d="${HAIRCUT[h.id] || HAIRCUT.B001}" fill="${h.col || '#2E2A2A'}"/></svg>`;
}
