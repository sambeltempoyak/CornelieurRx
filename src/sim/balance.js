// How hard a shift is, and what it asks, by how many shifts she has worked.
// Investments do not change the shelf: the game gets fuller as she plays.
// Everything that can be tuned sits in DIAL; tools/balance.mjs shows the effect.
export const DIAL = {
  moves: [14, 22],      // moves in a shift with five classes on the shelf, and with six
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
    moves: n >= D.sixKindsFrom ? D.moves[1] : D.moves[0], slots: D.slots,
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
