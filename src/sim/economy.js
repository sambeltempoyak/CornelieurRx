// Money in real pounds, and who buys from her as the campus grows.
//
// A single prescription earns a few pounds, which is what a real pharmacy
// earns. So the buyers grow with the campus: first patients at the counter,
// then clinics, then a city or a hospital, then a national programme, and in
// the late game a whole country. Each reach tier is about ten to fifteen times
// the one before, so each new stage price (also about ten times the last) can
// be paid from the tier it opens.

export const START_MONEY = 4000;   // a little more than a level 1 investment, so the first plot is a real choice

// Pounds, written the short way: £850, £1,234, £12.3k, £4.5m, £1.2bn.
export function gbp(n) {
  const neg = n < 0; n = Math.abs(n);
  let s;
  if (n < 10000) s = Math.round(n).toLocaleString('en-GB');
  else if (n < 1e6) s = (n / 1e3).toFixed(n < 1e5 ? 1 : 0).replace(/\.0$/, '') + 'k';
  else if (n < 1e9) s = (n / 1e6).toFixed(n < 1e8 ? 1 : 0).replace(/\.0$/, '') + 'm';
  else s = (n / 1e9).toFixed(n < 1e11 ? 1 : 0).replace(/\.0$/, '') + 'bn';
  return (neg ? '−£' : '£') + s;
}

// Pack counts, written short: 2,000 / 40k / 600k / 8m.
export const packs = n => (n < 10000 ? n.toLocaleString('en-GB') : n < 1e6 ? `${Math.round(n / 1e3)}k` : `${+(n / 1e6).toFixed(1)}m`);

// Who orders, by campus rank. `packs` is the size of one order, `factor` the
// share of the list price a buyer of that size pays (bulk buyers pay less).
export const REACH = [
  { id: 'patient', badge: 'Patient', name: 'Patients', rank: 0, packs: 1, factor: 1, fee: 8,
    buyers: [] },
  { id: 'clinic', badge: 'Clinic', name: 'Clinics', rank: 1, packs: 2000, factor: 0.7, fee: 0,
    buyers: ['Puskesmas Gondokusuman', 'Klinik Pratama Kaliurang', 'a village midwife practice', 'Puskesmas Waingapu', 'a mission clinic in Sumba', 'a GP surgery in Leeds'] },
  { id: 'city', badge: 'City', name: 'Cities and hospitals', rank: 2, packs: 40000, factor: 0.55, fee: 0,
    buyers: ['Yogyakarta city hospital', 'the Surabaya city health office', 'a Jakarta teaching hospital', 'Kupang general hospital', 'Manchester hospitals trust', 'the Semarang city health office'] },
  { id: 'nation', badge: 'National', name: 'Provinces and national programmes', rank: 3, packs: 600000, factor: 0.45, fee: 0,
    buyers: ['the East Nusa Tenggara health office', 'the national TB programme', 'the national malaria programme', 'the national health insurance (JKN)', 'the West Java health office'] },
  { id: 'country', badge: 'Country', name: 'Countries', rank: 4, packs: 8000000, factor: 0.4, fee: 0,
    buyers: ['the Ministry of Health, Timor-Leste', 'the Ministry of Health, Papua New Guinea', 'the Ministry of Health, Fiji', 'the Ministry of Health, the Philippines', 'a pooled order for the Pacific islands'] },
];
export const reachOf = rankIx => Math.min(REACH.length - 1, rankIx);

// List price of one pack, by how new the medicine is (formulary tier 0-5).
const PACK_PRICE = [2.5, 4, 7, 12, 22, 40];
export const packPrice = med => PACK_PRICE[Math.min(PACK_PRICE.length - 1, med.tier)];

// ---------------------------------------------------------------------------
// What clients pay, tied to what investments cost.
//
// One idea: a well-played shift earns a fixed share of the price of the next
// investment she can reach.
//
//   PATH[L]         the L-th cheapest of the 120 investment levels
//   shiftIncome(L)  = PATH[L] / PAY.shiftsPerLevel
//
// L is the number of levels she owns over all eight ladders. So however far
// she is, the next level is always about PAY.shiftsPerLevel good shifts away,
// and when a price in LADDER changes, the counter follows by itself.
// To make the whole game faster or slower, change that one number.
// Investments do not change the shelf; only who orders and what they pay.
// `node tools/balance.mjs` prints the whole journey.

// Price in pounds of each level, level 1 first, from the research files
// (investment-ladders/pillars/*.json, price_gbp). The home screen charges
// these through investPrice().
export const LADDER = {
  rnd: [2000, 5500, 15000, 40000, 110000, 300000, 800000, 2200000, 6000000, 16000000, 45000000, 120000000, 300000000, 1000000000, 2500000000],
  clinical: [3000, 8000, 20000, 50000, 130000, 350000, 1000000, 3000000, 8000000, 20000000, 55000000, 150000000, 400000000, 1000000000, 3000000000],
  cmc: [4000, 10000, 26000, 70000, 190000, 520000, 1500000, 4500000, 14000000, 45000000, 130000000, 400000000, 1300000000, 4500000000, 13000000000],
  regulatory: [3000, 8000, 22000, 60000, 170000, 480000, 1300000, 3800000, 11000000, 30000000, 88000000, 200000000, 550000000, 1900000000, 5500000000],
  commercial: [2000, 5000, 15000, 45000, 130000, 400000, 1200000, 3500000, 10000000, 30000000, 90000000, 250000000, 750000000, 2000000000, 6000000000],
  supply: [2000, 5000, 14000, 40000, 110000, 330000, 1000000, 3000000, 10000000, 28000000, 75000000, 220000000, 650000000, 2000000000, 6000000000],
  lnd: [3000, 9000, 25000, 70000, 200000, 600000, 1700000, 5000000, 13000000, 36000000, 100000000, 250000000, 600000000, 1200000000, 2400000000],
  medaffairs: [2500, 7000, 20000, 55000, 160000, 450000, 1200000, 3500000, 10000000, 28000000, 80000000, 220000000, 600000000, 1500000000, 5000000000],
};
export const LADDER_LEVELS = 15;
// What the next level of a ladder costs, given the level she owns now (0 to 15).
export const investPrice = (ladder, owned) => (owned >= LADDER_LEVELS ? Infinity : LADDER[ladder][owned]);
// All 120 prices, cheapest first: the order a careful buyer would follow.
export const PATH = Object.values(LADDER).flat().sort((a, b) => a - b);

export const PAY = {
  shiftsPerLevel: 3,   // good shifts needed to afford the next level
  askBonus: 0.25,      // extra for a slip where she named the class
  spareMove: 0.02,     // share of a shift's income for each unused move
  jogCoin: 0.004,      // one jog coin, as a share of a shift's income
  biggerShare: 0.15,   // share of slips from a client one size above her usual
  smallerShare: 0.3,   // share of slips from a client one size below
  sizeStep: 1.25,      // a bigger client pays this many times more, a smaller one that much less
  outfitShifts: 3,     // good shifts of work the first paid outfit costs
  outfitStep: 0.5,     // each later outfit costs this many shifts more
  outfitSpread: 0.85,  // the last outfit is priced as if she were this far along the ladder (0 to 1)
  discount: 0.6,       // share of list price a bulk buyer pays (only sets the pack count shown)
};
// Levels she owns across every ladder (works for any shape of the levels map).
export const levelsOwned = levels => Object.values(levels || {}).reduce((a, b) => a + (+b || 0), 0);
// The price of her next investment when she owns L levels in all.
export const typicalPrice = L => PATH[Math.max(0, Math.min(PATH.length - 1, Math.floor(L)))];
// What one well-played shift should earn.
export const shiftIncome = (L, P = PAY) => typicalPrice(L) / P.shiftsPerLevel;
// Small sums that should keep mattering as she grows.
export const jogCoinValue = (L, P = PAY) => Math.max(1, Math.round(shiftIncome(L, P) * P.jogCoin));
// A price for something else bought with the same money (an outfit, a treat):
// `share` of the way along the ladder (0 to 1), worth `shifts` good shifts there.
export const priceAlong = (share, shifts = 2, P = PAY) => nice(shiftIncome(share * (PATH.length - 1), P) * shifts);
// Outfits are bought with the same money, so their price follows the ladder too.
// Outfit i of n (0 is the free one she starts with) is priced in shifts of
// work: PAY.outfitShifts for the first, a little more for each later one.
// Those shifts are counted at the later of two points on the ladder: where
// the outfit sits (spread along it up to PAY.outfitSpread) and where she
// stands now (L). So a late outfit is a real goal early on, and no outfit
// ever becomes pocket change: it always costs at least a few shifts.
export function outfitPrice(i, n, L = 0, P = PAY) {
  if (i <= 0) return 0;
  const sitsAt = (PATH.length - 1) * P.outfitSpread * (n > 2 ? (i - 1) / (n - 2) : 0);
  return nice(shiftIncome(Math.max(L, sitsAt), P) * (P.outfitShifts + P.outfitStep * (i - 1)));
}
// Outfits can also be priced by what they are. A tier says how many good
// shifts a piece of that kind costs, and how far along the ladder (0 to 1)
// that kind of shopping belongs: gym clothes are for her first weeks, an
// evening piece for the years when the town is nearly built. As above, the
// shifts are counted at the later of that point and where she stands now.
// `place` is the piece's order inside its tier: each one a little dearer.
export const OUTFIT_TIERS = [
  { shifts: 0, at: 0 },       // 0  the dress she arrives in
  { shifts: 2, at: 0 },       // 1  gym and lounge
  { shifts: 3, at: 0.07 },    // 2  casual
  { shifts: 4.5, at: 0.22 },  // 3  smart
  { shifts: 6, at: 0.45 },    // 4  designer
  { shifts: 8, at: 0.72 },    // 5  evening
];
export const OUTFIT_PLACE = 0.12;   // each later piece in a tier costs this share more
// true: a piece never costs less than its shifts at her present income (the
// rule outfitPrice follows). false: the tag is fixed at the tier's own point.
export const OUTFIT_FOLLOWS = false;
export function outfitTierPrice(tier, place = 0, L = 0, P = PAY) {
  const t = OUTFIT_TIERS[tier];
  if (!t || !t.shifts) return 0;
  return nice(shiftIncome(Math.max(OUTFIT_FOLLOWS ? L : 0, (PATH.length - 1) * t.at), P) * t.shifts * (1 + OUTFIT_PLACE * place));
}
// The whole journey, for tuning: good shifts to own everything, with marks on the way.
export function journey(P = PAY) {
  const marks = [];
  for (let L = 0; L <= PATH.length; L += 15) marks.push({ owned: L, shifts: L * P.shiftsPerLevel, next: typicalPrice(L), perShift: Math.round(shiftIncome(L, P)) });
  return { shifts: PATH.length * P.shiftsPerLevel, marks };
}

// Who orders grows with what she owns: tier 0 a person, 1 a clinic or
// pharmacy, 2 a hospital or city, 3 a national body, 4 a world organisation.
// TIER_FROM[t] is the number of levels owned at which tier t becomes her usual client.
export const TIER_FROM = [0, 8, 30, 60, 95];
export const usualTier = L => { let t = 0; for (let i = 1; i < TIER_FROM.length; i++) if (L >= TIER_FROM[i]) t = i; return t; };
function nice(n) { if (n < 10) return Math.max(1, Math.round(n)); const p = 10 ** (Math.floor(Math.log10(n)) - 1); return Math.round(n / p) * p; }

// One client's order: { tier, packs, pay }. `clients` is how many share the
// shift. Most are her usual kind of client; some are one size smaller and pay
// less, now and then one is a size bigger and pays more. Together a shift's
// clients pay about shiftIncome(L).
export function clientOrder(L, med, clients, r = Math.random(), P = PAY) {
  const u = usualTier(L);
  const tier = r < P.biggerShare && u < 4 ? u + 1 : r < P.biggerShare + P.smallerShare && u > 0 ? u - 1 : u;
  const pay = nice(shiftIncome(L, P) / Math.max(1, clients) * P.sizeStep ** (tier - u) * (0.9 + 0.2 * ((r * 7.31) % 1)));
  return { tier, packs: tier ? Math.max(10, nice(pay / (packPrice(med) * P.discount))) : 1, pay };
}
// Healthy years one filled order is worth.
export const orderHealth = (med, tier) => (1 + 0.4 * med.tier) * (1 + 2 * tier);

// One scale for small sums that should keep mattering as she grows:
// spare moves, jog coins, committee fees.
export const SCALE = [1, 20, 200, 2500, 25000];
export const scaleOf = reach => SCALE[Math.min(SCALE.length - 1, reach)];
export const JOG_COIN = 10;      // one jog coin at reach 0
export const SPARE_MOVE = 20;    // one unused move at reach 0
