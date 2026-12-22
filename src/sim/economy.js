// Money in real pounds, and who buys from her as the campus grows.
//
// A single prescription earns a few pounds, which is what a real pharmacy
// earns. So the buyers grow with the campus: first patients at the counter,
// then clinics, then a city or a hospital, then a national programme, and in
// the late game a whole country. Each reach tier is about ten to fifteen times
// the one before, so each new stage price (also about ten times the last) can
// be paid from the tier it opens.

export const START_MONEY = 15000;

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
// One idea: a well-played shift earns a fixed share of the price of her next
// typical investment. So however far she is, the next level is always about
// PAY.shiftsPerLevel shifts away. To make the whole game faster or slower,
// change that one number. To follow a change in the investment prices, change
// price0 and growth (they describe the ladder prices: about £3k at level 1,
// times 2.7 for each level, up to billions at level 15).
export const PAY = {
  price0: 3000,        // typical price of a ladder's first level
  growth: 2.7,         // each level costs about this many times the one before
  ladders: 8,          // ladders she spreads her levels over
  shiftsPerLevel: 3,   // good shifts needed to afford the next level
  askBonus: 0.25,      // extra for a slip where she named the class or the medicine
  spareMove: 0.02,     // share of a shift's income for each unused move
  patientShare: 0.25,  // early on, this share of slips are single patients
  patientsUntil: 16,   // levels owned after which single patients stop coming
  discount: 0.6,       // share of list price a bulk buyer pays
};
// Levels she owns across every ladder (works for any shape of the levels map).
export const levelsOwned = levels => Object.values(levels || {}).reduce((a, b) => a + (+b || 0), 0);
// The price of a typical next investment when she owns L levels in all.
export const typicalPrice = (L, P = PAY) => P.price0 * P.growth ** (L / P.ladders);
// What one well-played shift should earn.
export const shiftIncome = (L, P = PAY) => typicalPrice(L, P) / P.shiftsPerLevel;

// Who orders is read from the size of the order, so the story stays believable:
// a clinic buys hundreds of packs, a ministry buys millions.
const BAND = [0, 20, 20000, 400000, 5e6]; // fewest packs for tiers 0-4
export const tierForPacks = n => { let t = 0; for (let i = 1; i < BAND.length; i++) if (n >= BAND[i]) t = i; return t; };
const nice = n => { if (n < 10) return Math.max(1, Math.round(n)); const p = 10 ** (Math.floor(Math.log10(n)) - 1); return Math.round(n / p) * p; };

// One client's order: { tier, packs, pay }. `clients` is how many share the shift.
export function clientOrder(L, med, clients, r = Math.random(), P = PAY) {
  if (L < P.patientsUntil && r < P.patientShare) return { tier: 0, packs: 1, pay: REACH[0].fee + packPrice(med) };
  const share = shiftIncome(L, P) / Math.max(1, clients * (L < P.patientsUntil ? 1 - P.patientShare : 1));
  const packsN = Math.max(20, nice(share * (0.8 + 0.4 * r) / (packPrice(med) * P.discount)));
  return { tier: tierForPacks(packsN), packs: packsN, pay: Math.round(packsN * packPrice(med) * P.discount) };
}
// Healthy years one filled order is worth.
export const orderHealth = (med, tier) => (1 + 0.4 * med.tier) * (1 + 2 * tier);

// One scale for small sums that should keep mattering as she grows:
// spare moves, jog coins, committee fees.
export const SCALE = [1, 20, 200, 2500, 25000];
export const scaleOf = reach => SCALE[Math.min(SCALE.length - 1, reach)];
export const JOG_COIN = 10;      // one jog coin at reach 0
export const SPARE_MOVE = 20;    // one unused move at reach 0
