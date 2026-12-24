// Plays many shifts with a simple bot and prints how they end, so the dials in
// src/sim/balance.js (DIAL) and src/sim/match3.js (TUNE) can be turned with
// numbers in hand.   node tools/balance.mjs [shifts-per-row]
// The bot is no expert: for each move it looks one step ahead and takes the
// swap that lands the most wanted tiles. A person plays a little better.
import { createBoard, step, swap, canSwap, hasMatch, igniteFor, luckFor, reshuffle, findMove, TUNE } from '../src/sim/match3.js';
import { shiftPlan, DIAL, SHELVES, DAYS, dayFor, pickShelf, shelfCells, MIX, mixBatch, FLAIR } from '../src/sim/balance.js';
import { shake } from '../src/sim/match3.js';
import { cluster, placeStarters, keepSpecial, toolAfter, TOOL_CAP, REGULARS, serveClient, drawClient, servedOf, dayChoices } from '../src/sim/loop.js';
import { PAY, gbp } from '../src/sim/economy.js';
import { journey, PLAYERS } from './journey.mjs';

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
for (const player of Object.keys(PLAYERS)) {
  const j = journey({ player });
  console.log(`${player.padEnd(8)} ${j.shifts} good shifts to own all 120 levels, about ${Math.round(j.shifts * 3 / 60)} hours at 3 minutes a shift; ${gbp(j.earned)} through her own purse`);
}
console.log('(node tools/journey.mjs prints the way there, step by step)');


// ---------------------------------------------------------------------------
// The game as it is really played: shaped shelves, kinds of day, the mixture,
// flair, tools, the special pieces that wait on the shelf and regulars. A shift lasts until
// everyone is served, so what matters is how many moves it takes and how much
// the extras add to the slips.
const rnd = Math.random, pick = a => a[Math.floor(rnd() * a.length)];
const people = Array.from({ length: 78 }, (_, i) => ({ id: 'c' + i, scale: 1 + Math.floor(i / 15.6) }));
function real(n, save, { starters = 1, tools = false, dayId = dayFor(n) } = {}) {
  const day = DAYS[dayId], plan = shiftPlan(n), sh = pickShelf(n, rnd()), cells = shelfCells(sh), R = sh.rows.length, C = sh.rows[0].length;
  const doses = Math.max(4, Math.round(plan.doses * (day.doses || 1) * cells / 49)), clients = day.clientsTo || plan.clients + (day.clients || 0), wide = day.slots || plan.slots;
  const g = createBoard(R, C, plan.kinds, rnd, plan.parcels + (day.parcels || 0), sh.rows); placeStarters(g, starters, rnd);
  const queue = Array.from({ length: clients }, () => ({ k: Math.floor(rnd() * plan.kinds), got: 0 }));
  let slots = [], dry = 0, moves = 0, extra = 0, batch = 0, mix = mixBatch([...Array(plan.kinds).keys()], 0, cells), tally = 0, thanks = 0, used = 0;
  const fill = () => { slots = slots.filter(p => p.got < doses); while (slots.length < wide && queue.length) slots.push(queue.shift()); };
  const take = (counts, crates = 0, made = 0) => {
    const t = dayId === 'delivery' ? crates : dayId === 'craft' ? made : 0;
    if (t && tally < day.cap) { const p = Math.min(t, day.cap - tally); tally += p; extra += p * day.per; }
    for (const m of mix) m.got += counts[m.cls] || 0;
    if (mix.every(m => m.got >= m.need)) { const id = toolAfter(batch), full = save.tools[id] >= TOOL_CAP; extra += MIX.pay * (batch + 1) * (full ? 1.5 : 1); if (!full) save.tools[id]++; batch++; mix = mixBatch([...Array(plan.kinds).keys()], batch, cells); }
    let hit = false; const left = { ...counts };
    for (const p of slots) { const x = Math.min(left[p.k] || 0, doses - p.got); if (x > 0) { p.got += x; left[p.k] -= x; hit = true; } }
    for (const p of slots) if (p.got >= doses) { const tier = Math.min(5, 1 + Math.floor(n / 72)), c = drawClient(people.filter(x => x.scale === tier), save, rnd(), rnd()), r = serveClient(save, c.id); save.clients = r.clients; if (r.step >= 0) thanks += REGULARS[r.step].pay / clients; }
    fill(); dry = hit ? 0 : dry + 1;
  };
  const run = (moved, ignite) => { const counts = {}; let res, crates = 0, made = 0, chain = 0, first = true; const want = [...new Set(slots.map(p => p.k))];
    while ((res = step(g, plan.kinds, rnd, moved, { want, luck: luckFor(dry), ignite: first ? ignite : [] }))) { for (const [k, v] of Object.entries(res.counts)) counts[k] = (counts[k] || 0) + v; crates += res.crates; made += res.made.length; moved = []; first = false; chain++; }
    if (chain >= FLAIR.chainFrom) extra += Math.min(.06, (chain - FLAIR.chainFrom + 1) * FLAIR.chain);
    take(counts, crates, made); keepSpecial(g, rnd); };
  fill();
  while (slots.length && moves < 400) {
    const want = [...new Set(slots.map(p => p.k))];
    if (tools && dry >= 2 && save.tools.shaker) { save.tools.shaker--; used++; shake(g, plan.kinds, rnd, want); dry = 0; }
    if (tools && dry >= 1 && save.tools.tweezers) { let best = []; for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (want.includes(g[r][c].k)) { const x = cluster(g, r, c); if (x.length > best.length) best = x; } if (best.length > 2) { save.tools.tweezers--; used++; run([], best); continue; } }
    let best = null, top = -1;
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) for (const [dr, dc] of [[0, 1], [1, 0]]) {
      const a = { r, c }, b = { r: r + dr, c: c + dc }; if (b.r >= R || b.c >= C || !canSwap(g, a, b)) continue;
      const q = clone(g); swap(q, a, b); const ig = igniteFor(q, a, b), res = step(q, plan.kinds, rnd, [a, b], { want, ignite: ig }); if (!res) continue;
      const s = want.reduce((o, k) => o + (res.counts[k] || 0), 0) + .3 * res.made.length + .01 * res.cleared.length; if (s > top) { top = s; best = [a, b]; }
    }
    if (!best) { shake(g, plan.kinds, rnd, want); continue; }
    moves++; swap(g, best[0], best[1]); run([best[0], best[1]], igniteFor(g, best[0], best[1]));
  }
  return { moves, extra, thanks, used, batch, light: plan.moves, spare: Math.max(0, plan.moves - moves) };
}
console.log('\nThe real loop (shaped shelves, days, mixture, tools, special pieces kept on the shelf, regulars); extras as a share of an ordinary day for the Foundation, thanks as a share of the shift\'s orders');
console.log('how it is played            | moves a shift | slowest tenth | light left | light out | extras | thanks | mixtures | tools used');
for (const [name, o] of [['tired, one special piece', {}], ['steady, with tools', { tools: true, starters: 2 }], ['sharp, with tools', { tools: true, starters: 3 }]]) {
  const save = { tools: { tweezers: 0, shaker: 0 }, clients: {} }, out = []; let last = null;
  for (let n = 2; n < 2 + Math.max(60, Math.round(N * 1.2)); n++) { const dayId = dayChoices(n, last)[0]; last = dayId; out.push(real(n, save, { ...o, dayId })); }
  const avg = f => out.reduce((x, y) => x + f(y), 0) / out.length, slow = out.map(x => x.moves).sort((a, b) => b - a)[Math.floor(out.length / 10)];
  console.log(`${name.padEnd(27)} | ${avg(x => x.moves).toFixed(1).padStart(13)} | ${String(slow).padStart(13)} | ${avg(x => x.spare).toFixed(1).padStart(10)} | ${(100 * avg(x => +(x.moves > x.light))).toFixed(0).padStart(8)}% | ${(100 * avg(x => x.extra)).toFixed(0).padStart(5)}% | ${(100 * avg(x => x.thanks)).toFixed(0).padStart(5)}% | ${avg(x => x.batch).toFixed(2).padStart(8)} | ${avg(x => x.used).toFixed(2).padStart(10)}`);
}
