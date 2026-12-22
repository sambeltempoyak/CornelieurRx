// Plays many shifts with a simple bot and prints how they end, so the dials in
// src/sim/balance.js (DIAL) and src/sim/match3.js (TUNE) can be turned with
// numbers in hand.   node tools/balance.mjs [shifts-per-row]
// The bot is no expert: for each move it looks one step ahead and takes the
// swap that lands the most wanted tiles. A person plays a little better.
import { createBoard, step, swap, canSwap, hasMatch, igniteFor, luckFor, reshuffle, findMove, TUNE } from '../src/sim/match3.js';
import { shiftPlan, DIAL } from '../src/sim/balance.js';
import { PAY, journey, gbp } from '../src/sim/economy.js';

const N = +process.argv[2] || 300;
const clone = g => g.map(row => row.map(t => ({ ...t })));
function play(g, kinds, a, b, want, luck, rng) {
  swap(g, a, b);
  const ignite = igniteFor(g, a, b);
  if (!ignite.length && !hasMatch(g)) { swap(g, a, b); return null; }
  const counts = {}; let res, moved = [a, b], first = true;
  while ((res = step(g, kinds, rng, moved, { want, luck, ignite: first ? ignite : [] }))) {
    for (const [k, n] of Object.entries(res.counts)) counts[k] = (counts[k] || 0) + n;
    moved = []; first = false;
  }
  return counts;
}
function shift(n) {
  const plan = shiftPlan(n), rng = Math.random;
  const g = createBoard(7, 7, plan.kinds, rng, plan.parcels);
  const queue = Array.from({ length: plan.clients }, () => ({ k: Math.floor(rng() * plan.kinds), got: 0 }));
  let slots = [], left = plan.moves, dry = 0, served = 0;
  const fill = () => { slots = slots.filter(p => p.got < plan.doses); while (slots.length < plan.slots && queue.length) slots.push(queue.shift()); };
  fill();
  while (left > 0 && slots.length) {
    const want = [...new Set(slots.map(p => p.k))];
    let best = null, bestScore = -1;
    for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) for (const [dr, dc] of [[0, 1], [1, 0]]) {
      const a = { r, c }, b = { r: r + dr, c: c + dc };
      if (b.r > 6 || b.c > 6 || !canSwap(g, a, b)) continue;
      const counts = play(clone(g), plan.kinds, a, b, want, 0, rng);
      if (!counts) continue;
      const score = want.reduce((s, k) => s + (counts[k] || 0), 0) + 0.01 * Object.values(counts).reduce((x, y) => x + y, 0);
      if (score > bestScore) { bestScore = score; best = [a, b]; }
    }
    if (!best) { reshuffle(g, plan.kinds, rng); continue; }
    const counts = play(g, plan.kinds, best[0], best[1], want, luckFor(dry), rng);
    left--;
    let hit = false;
    for (const p of slots) { const take = Math.min(counts[p.k] || 0, plan.doses - p.got); if (take > 0) { p.got += take; counts[p.k] -= take; hit = true; } }
    dry = hit ? 0 : dry + 1;
    served += slots.filter(p => p.got >= plan.doses).length;
    fill();
    if (!findMove(g)) reshuffle(g, plan.kinds, rng);
  }
  return { served, of: plan.clients, left };
}
console.log(`TUNE ${JSON.stringify(TUNE)}\nDIAL ${JSON.stringify(DIAL)}\n`);
console.log('shift  clients kinds parcels | all served  avg served  moves spare');
for (const n of [0, 6, 12, 20, 30, 45]) {
  const plan = shiftPlan(n); let all = 0, sv = 0, sp = 0;
  for (let i = 0; i < N; i++) { const r = shift(n); if (r.served >= r.of) all++; sv += r.served; sp += r.left; }
  console.log(`${String(n).padStart(5)}  ${String(plan.clients).padStart(7)} ${String(plan.kinds).padStart(5)} ${String(plan.parcels).padStart(7)} | ${(100 * all / N).toFixed(0).padStart(9)}%  ${(sv / N).toFixed(2).padStart(10)}  ${(sp / N).toFixed(1).padStart(11)}`);
}
console.log(`\nPAY ${JSON.stringify(PAY)}`);
const j = journey();
console.log(`${j.shifts} good shifts to own all 120 levels, about ${Math.round(j.shifts * 3 / 60)} hours at 3 minutes a shift`);
console.log('levels owned | after shifts | next level costs | a good shift earns');
for (const m of j.marks) console.log(`${String(m.owned).padStart(12)} | ${String(m.shifts).padStart(12)} | ${gbp(m.next).padStart(16)} | ${gbp(m.perShift)}`);
