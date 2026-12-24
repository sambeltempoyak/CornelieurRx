// How hard a shift is, and what it asks, by how many shifts she has worked.
// Investments do not change the shelf: the game gets fuller as she plays.
// Everything that can be tuned sits in DIAL; tools/balance.mjs shows the effect.
export const DIAL = {
  moves: [14, 20],      // moves of light (the quick-hands bonus) with five classes on the shelf, first and at most
  movesFrom: 6,         // shift from which the light grows with the orders
  moveEvery: 3,         // one more move of light every this many shifts
  movesSix: 24,         // moves of light with six classes
  doses: [9, 12],       // tiles a client needs, first and at most
  doseEvery: 8,         // one more tile every this many shifts
  clients: [3, 5],      // clients on day one, and at most
  clientEvery: 6,       // one more client every this many shifts
  slots: 2,             // slips on the desk at once
  kinds: [5, 6],        // classes on the shelf, early and late
  sixKindsFrom: 30,     // shift when the sixth class arrives
  parcels: [0, 4],      // tied parcels on a fresh shelf, first and at most
  parcelEvery: 5,       // one more parcel every this many shifts
  tierEvery: 8,         // a newer tier of medicines every this many shifts
  askClassFrom: 8,      // shift when "which class is it?" slips begin
  illnessFrom: 22,      // shift when "only the illness" slips begin
  askShare: 0.5,        // at most this share of slips ask something
};

// What shift number n (0 = her first) looks like.
export function shiftPlan(n, D = DIAL) {
  const lerp = (from, every, [a, b]) => Math.min(b, a + Math.max(0, Math.floor((n - from) / every)));
  return {
    moves: n >= D.sixKindsFrom ? D.movesSix : lerp(D.movesFrom, D.moveEvery, D.moves), slots: D.slots,
    doses: lerp(0, D.doseEvery, D.doses),
    clients: lerp(0, D.clientEvery, D.clients),
    kinds: n >= D.sixKindsFrom ? D.kinds[1] : D.kinds[0],
    parcels: lerp(0, D.parcelEvery, D.parcels),
    tierCap: Math.min(5, Math.floor(n / D.tierEvery)),
    // Chance that a slip is plain (0), asks the class (1), or gives only the illness (2).
    ask: n < D.askClassFrom ? [1, 0, 0] : (() => {
      const share = Math.min(D.askShare, 0.15 + 0.03 * (n - D.askClassFrom));
      const ill = n < D.illnessFrom ? 0 : Math.min(share * 0.6, 0.1 + 0.03 * (n - D.illnessFrom));
      return [1 - share, share - ill, ill];
    })(),
  };
}
// 0 name and class shown, 1 name only (she says the class), 2 condition only (she says the class, then learns the medicine).
export function slipKind(plan, r = Math.random()) {
  return r < plan.ask[0] ? 0 : r < plan.ask[0] + plan.ask[1] ? 1 : 2;
}

/* ---------- variety: the shelf's shape, the kind of day, the week's mixture ---------- */
// Shelves. '#' is a gap, and the hall shows through it. The first two shifts have the
// plain box, so the rules are learnt on an easy one; after that the shape is drawn at
// random for every shift, never the same twice running.
// No shelf is wider than 8: on a phone a pill must stay big enough for a thumb.
export const SHELVES = [
  { id: 'box', name: 'The box', rows: ['.......', '.......', '.......', '.......', '.......', '.......', '.......'] },
  { id: 'tall', name: 'The tall cabinet', rows: ['.......', '.......', '.......', '.......', '.......', '.......', '.......', '.......', '.......'] },
  { id: 'twin', name: 'Two cabinets', rows: ['...#...', '...#...', '...#...', '...#...', '...#...', '.......', '.......', '.......'] },
  { id: 'wide', name: 'The long counter', rows: ['#......#', '........', '........', '........', '........', '........', '........', '#......#'] },
  { id: 'window', name: 'The window shelf', rows: ['.......', '.......', '..#.#..', '.......', '.......', '..#.#..', '.......', '.......', '.......'] },
  { id: 'steps', name: 'The steps', rows: ['###....', '##.....', '#......', '.......', '.......', '.......', '......#', '.....##'] },
  { id: 'cross', name: 'The apothecary cross', rows: ['##....##', '##....##', '........', '........', '........', '........', '##....##', '##....##'] },
  { id: 'ring', name: 'The wreath', rows: ['........', '........', '..####..', '..####..', '..####..', '..####..', '........', '........'] },
  { id: 'frame', name: 'The picture frame', rows: ['.......', '.......', '.......', '..###..', '..###..', '..###..', '.......', '.......', '.......'] },
  { id: 'glass', name: 'The hourglass', rows: ['.......', '.......', '#.....#', '##...##', '#.....#', '.......', '.......', '.......'] },
];
export const PLAIN_SHIFTS = 2;
export function pickShelf(n, r = Math.random(), lastId = null) {
  if (n < PLAIN_SHIFTS) return SHELVES[0];
  const pool = SHELVES.filter(s => s.id !== lastId);
  return pool[Math.floor(r * pool.length) % pool.length];
}
export const shelfCells = sh => sh.rows.join('').split('.').length - 1;

// Days. From the third shift on, most shifts are a kind of day with its own twist
// and its own small bonus (a share of the Foundation's ordinary day, usualDay in sim/economy.js).
//   delivery  many tied parcels; each one opened pays
//   rush      three slips at once, more clients, smaller orders: more of the money is her own work
//   bulk      two clients with very large orders: more of it is the Foundation's (worth: how much dearer the day is)
//   craft     making special pieces pays, up to a few
export const DAYS = {
  plain: { name: '', pick: 'A quiet day', line: 'Only the slips' },
  delivery: { name: 'Delivery day', line: 'Parcels everywhere. Every one you open pays', short: 'Parcels that pay', parcels: 7, per: 0.03, cap: 12 },
  rush: { name: 'Rush hour', line: 'Three clients at the desk at once, small orders. Good for her own purse', short: 'Three at once. Good for her purse', slots: 3, clients: 3, doses: 0.6 },
  bulk: { name: 'Bulk order', line: 'Only two clients, with very large orders. Good for the Foundation', short: 'Two large orders. Good for the Foundation', clientsTo: 2, doses: 2.6, worth: 1.3 },
  craft: { name: 'Compounding day', line: 'Every special piece you make pays', short: 'Special pieces that pay', per: 0.05, cap: 6 },
};
const DAY_ROUND = ['plain', 'delivery', 'rush', 'plain', 'craft', 'bulk'];
export const DAYS_FROM = 2;
export const dayFor = n => (n < DAYS_FROM ? 'plain' : DAY_ROUND[(n - DAYS_FROM + 1) % DAY_ROUND.length]);

// The mixture: a few classes to collect, any pill of the class counts, slips or not.
// A finished batch pays the Foundation MIX.pay of its ordinary day, then a bigger batch begins.
export const MIX = { classes: 3, first: [14, 12, 10], grow: 1.3, pay: 0.1 };
export const mixBatch = (kinds, batch, cells = 49) => kinds.slice(0, MIX.classes).map((cls, i) => ({ cls, need: Math.round(MIX.first[i % MIX.first.length] * Math.pow(MIX.grow, batch) * cells / 49), got: 0 }));

// Flair: playing with care pays. Two special pieces swapped into each other, and a
// long chain of falls, each pay her a share of what a day's orders leave her, up to FLAIR.cap a shift.
export const FLAIR = { combo: 0.04, chainFrom: 4, chain: 0.02, cap: 0.3 };
