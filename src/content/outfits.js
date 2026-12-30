// Wardrobe. ids follow the asset rows of the 3D pipeline (C = outfit, B = hair).
// top, bot, trim and cut draw the garment on its hanger and the placeholder
// doll (col = top) where her model is not available.
export const HEROINE = 'Ocha';
// Each name is set in lettering of its own (styles/titles.css): run tools/titles.py after renaming or adding a piece.
// A price is what the whole look costs in a London shop, shoes included, and it
// never changes: she pays it from her own purse. What real clothes of each kind
// cost is in docs/economy.md; inside a tier the order here is cheapest first.
export const TIERS = [
  { id: 0, name: 'Her own', note: 'The dress she arrived in.' },
  { id: 1, name: 'Active', note: 'Gym sets and things to run in.' },
  { id: 2, name: 'Casual', note: 'Weekends, lectures, the match.' },
  { id: 3, name: 'Smart', note: 'For the counter and the committee.' },
  { id: 4, name: 'Designer', note: 'Tailoring, leather, good wool.' },
  { id: 5, name: 'Evening', note: 'For the nights the town remembers.' },
];
// cut: dress | coat | set (top and slim legs) | shorts | skirt | wide (wide trousers)
const fit = (id, name, tier, price, cut, top, bot, trim, sleeve = 'long') => ({ id, name, tier, price, cut, top, bot, trim, sleeve, col: top });
export const OUTFITS = [
  fit('C001', 'Pearl white dress', 0, 0, 'dress', '#F1ECE3', null, '#C8BBA8', 'short'),
  fit('C014', 'White tank and shorts', 1, 95, 'shorts', '#F7F5F0', '#2B2B2E', '#C9C4BA', 'none'),
  fit('C007', 'Brown gym set', 1, 140, 'set', '#7A6557', '#6B574B', '#4E3E34'),
  fit('C008', 'Grey gym set', 1, 165, 'set', '#DDDEE2', '#8E8C9B', '#A9A8B3'),
  fit('C006', 'Crop hoodie and leggings', 1, 190, 'set', '#F4F2EE', '#232326', '#BDB8AE'),
  fit('C025', 'College hoodie', 2, 210, 'set', '#4B27A6', '#1F1F24', '#2F1670'),
  fit('C002', 'England jersey', 2, 230, 'shorts', '#FFFFFF', '#FFFFFF', '#C0605A', 'short'),
  fit('C020', 'Blue striped shirt', 2, 245, 'shorts', '#A9C1E6', '#F6F3EC', '#6F8EC2'),
  fit('C011', 'Casual autumn', 2, 280, 'set', '#DDB9BF', '#5E6442', '#B58D95'),
  fit('C012', 'Rose knit and jeans', 2, 320, 'wide', '#B07086', '#43628C', '#7E4A5C'),
  fit('C017', 'Riviera stripes', 2, 350, 'shorts', '#8FA6E0', '#F7F4EE', '#7A4526'),
  fit('C018', 'Summer linen', 2, 390, 'shorts', '#F6F1E8', '#E9DCC8', '#8A5A34'),
  fit('C027', 'Blouse and taupe trousers', 3, 520, 'wide', '#FBF8F2', '#A8957F', '#7D6C59'),
  fit('C015', 'Pink blouse, cream skirt', 3, 580, 'skirt', '#F4C3C8', '#F3EBDD', '#D99AA2'),
  fit('C013', 'All black chic', 3, 680, 'set', '#222326', '#1C1D20', '#55565C'),
  fit('C016', 'Plaid scarf, tall boots', 3, 780, 'skirt', '#E3DACB', '#4A3A33', '#5D4A42'),
  fit('C026', 'Tennis club', 3, 920, 'shorts', '#F6F4F0', '#F6F4F0', '#2E3240'),
  fit('C019', 'Parisian chic', 4, 2400, 'wide', '#1F2023', '#F6F2EA', '#C9983B'),
  fit('C003', 'Wool trench coat', 4, 3600, 'coat', '#7B5335', '#2A2422', '#EADFCB'),
  fit('C009', 'Leather chic', 4, 4800, 'coat', '#26262A', '#1B1B1E', '#E9DFCF'),
  fit('C022', 'Burgundy biker', 4, 5900, 'skirt', '#5E2430', '#1B1A1D', '#B9B3B0'),
  fit('C028', 'Christmas velvet', 4, 6500, 'skirt', '#8E1022', '#8E1022', '#F4F1EE', 'none'),
  fit('C023', 'Off the shoulder', 4, 7200, 'skirt', '#5A1022', '#EFE6D8', '#3C0A17'),
  fit('C024', 'Military blazer', 4, 8800, 'skirt', '#1D1C20', '#EFE7DA', '#C9983B'),
  fit('C029', 'Chocolate wrap dress', 4, 12000, 'dress', '#3E241E', null, '#C9A24E'),
  fit('C005', 'Cream cape dress', 5, 16000, 'dress', '#F3EDE1', null, '#D8CDB8'),
  fit('C010', 'Glam black', 5, 24000, 'dress', '#1E1F22', null, '#B2ABB4'),
  fit('C004', 'Fur coat', 5, 36000, 'coat', '#7E1F2B', '#E9D3BE', '#571019'),
  fit('C021', 'Burgundy kebaya', 5, 48000, 'dress', '#7A1526', null, '#C08A3E'),
  fit('C031', 'Champagne satin gown', 5, 60000, 'dress', '#E6D3C6', null, '#CDB3A4', 'none'),
  fit('C033', 'Burgundy satin dress', 5, 67500, 'dress', '#7A1020', null, '#B8893E', 'none'),
  fit('C030', 'Crimson sequin gown', 5, 75000, 'dress', '#8A0F22', null, '#5C0A17', 'short'),
  fit('C034', 'Ivory satin gown', 5, 82500, 'dress', '#EFE4D2', null, '#A8805A', 'none'),
  fit('C032', 'Black crystal gown', 5, 90000, 'dress', '#17161B', null, '#DCD8E4', 'none'),
  fit('C035', 'Ocean wave gown', 5, 120000, 'dress', '#4F8FA6', null, '#E9F4F6', 'none'),
];
// Which shop sells what goes by what she wears it for, not by its tier: Jacob Bell casual and sporty, Dorothy's for the office, Mauveine for dates,
// dinners and events, Hygieia the couture she reaches last. Every outfit with a price is in one list; the shops are in ui/shop-art.js.
const RAILS = {
  bell: ['C014', 'C007', 'C008', 'C006', 'C025', 'C002', 'C011', 'C020', 'C012', 'C017', 'C018', 'C026'],
  dorothy: ['C027', 'C015', 'C013', 'C016', 'C019', 'C003', 'C024'],
  mauveine: ['C009', 'C022', 'C028', 'C023', 'C029', 'C005', 'C010', 'C004'],
  hygieia: ['C021', 'C031', 'C033', 'C030', 'C034', 'C032', 'C035'],
};
export const SOLD_AT = Object.fromEntries(Object.entries(RAILS).flatMap(([shop, ids]) => ids.map(id => [id, shop])));
// The cloth the tailor can dye: the trousers, skirt or shorts of these, everything on those, the upper piece of the rest.
const DYE_BOT = ['C008', 'C014', 'C019', 'C024', 'C027'], DYE_ALL = ['C001', 'C002', 'C005', 'C007', 'C009', 'C010', 'C013', 'C018', 'C026', 'C028', 'C029', 'C030', 'C031', 'C032', 'C033', 'C034', 'C035'];
// the same outfit in a dyed colour, for the drawings on its hanger
export const dyed = (o, hex) => (!hex ? o : DYE_BOT.includes(o.id) ? { ...o, bot: hex } : DYE_ALL.includes(o.id) ? { ...o, top: hex, bot: o.bot && hex } : { ...o, top: hex });
export const HAIR = [
  { id: 'B001', name: 'Long', price: 0, col: '#2E2A2A' },
  { id: 'B004', name: 'Short bob', price: 80, col: '#2E2A2A' },
  { id: 'B005', name: 'Ponytail', price: 55, col: '#2E2A2A' },
  { id: 'B003', name: 'Pixie', price: 95, col: '#2E2A2A' },
];
export const tierOf = id => TIERS[(OUTFITS.find(o => o.id === id) || OUTFITS[0]).tier];
export const outfitCost = id => (OUTFITS.find(o => o.id === id) || OUTFITS[0]).price;
export const hairCost = id => (HAIR.find(h => h.id === id) || HAIR[0]).price;
// What the tailor asks for one new colour: a share of the outfit's own price that grows with it, from 7% of a £70 piece to a
// fifth of everything from £1,000 up. The dress she arrived in has no price, so it has a fee of its own.
// Couture has two more things to dye, each with its own fee: the second cloth at half of the main one, the shoes at a quarter.
export const DYE_FEE = 35;
const PART = { second: .5, shoes: .25 };
export function tailorFee(key) {
  const [id, part] = key.split('.'), p = outfitCost(id); if (!p) return DYE_FEE;
  const share = Math.max(.07, Math.min(.2, .07 + .13 * Math.log(p / 70) / Math.log(1000 / 70))) * (PART[part] || 1), fee = p * share, to = fee < 50 ? 1 : fee < 500 ? 5 : 10;
  return Math.round(fee / to) * to;
}
