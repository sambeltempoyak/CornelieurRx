/* THE TOWN SIMULATION. Pure functions over the save state; no DOM.
   One "day" passes per counter shift; 3 days = a quarter (pipeline rolls);
   12 days = a year (patents end, generic makers enter). */
import { MEDICINES, CONDITIONS } from '../data/content.js';
import { COMMITTEE, CANDIDATES, TOWN_THRESHOLD } from '../data/committee.js';
import { PILLAR_BY_ID } from '../data/pillars.js';
import { PHASES, PHASE_P, pillarCost, icer } from './curves.js';
import { levers, lv, coursePrice, listedMeds } from './effects.js';

export const DAYS_PER_YEAR = 12;
export const SHIFT_GRANT = 120;   // capitation into the fund per shift
export const IDLE_FUND_PER_SEC = 0.05;
export const OFFLINE_CAP_S = 6 * 3600;

function log(S, ev) { S.log.unshift(ev); S.log.length = Math.min(S.log.length, 30); return ev; }

/* ---------- campus ---------- */
export function buildCost(S, id) { return pillarCost(PILLAR_BY_ID[id].base, lv(S, id)); }
export function build(S, id) {
  const c = buildCost(S, id);
  if (S.fund < c) return false;
  S.fund -= c; S.levels[id]++;
  return true;
}

/* ---------- the day tick ---------- */
export function advanceDay(S, rng) {
  const L = levers(S);
  const events = [];
  S.day++;
  S.fund += SHIFT_GRANT;

  // restock toward full; shortages count down
  for (const m of MEDICINES) {
    const st = S.meds[m.id];
    if (!st.listed) continue;
    if (st.short > 0) { st.short--; S.yr.shortDays++; }
    if (st.short === 0) st.stock = Math.min(1, st.stock + L.restock);
  }

  // import-driven shortage: chance grows with API import share, shrinks with resilience
  for (const m of listedMeds(S)) {
    const st = S.meds[m.id];
    if (m.id === 'abx' && S.flags.amrSubscription) continue; // subscription guarantees supply
    const p = 0.04 * m.imported * (1 - L.resilience);
    if (st.short === 0 && rng() < p) {
      st.stock = 0.15; st.short = 2;
      events.push(log(S, { type: 'shortage', med: m.id, text: `${m.name} is short: an imported ingredient did not arrive.`, source: 'api_id2024' }));
    }
  }

  // contamination recall
  if (rng() < L.recallChance) {
    const m = rng.pick(listedMeds(S));
    const st = S.meds[m.id];
    st.stock = 0; st.short = 3; S.yr.recalls++;
    events.push(log(S, { type: 'recall', med: m.id, text: `A batch of ${m.name} failed testing and was recalled.`, source: 'who_aki2023' }));
    if (!S.flags.batchTesting && !S.queue.includes('recall')) S.queue.push('recall');
  }

  // prevention and subscriptions
  S.health += L.preventionHealth;
  if (S.flags.amrSubscription && S.meds.abx.listed) S.fund -= 10;

  // quarter: trials report
  if (S.day % 3 === 0) events.push(...rollPipeline(S, rng));

  // year: patents end, generic makers enter
  if (S.day % DAYS_PER_YEAR === 0) {
    const rep = yearReport(S); if (rep.some(a => a.stars >= 5)) S.flags.fiveStar = true;
    events.push({ type: 'year', report: rep, text: `Year ${S.year + 1} report` });
    S.yr = { shortDays: 0, recalls: 0, treated: 0, hazOk: 0, hazHit: 0, cases: 0, best: 0, spent: 0, brandCost: 0 };
    S.year++;
    for (const m of MEDICINES) {
      const st = S.meds[m.id];
      if (m.patentEnd === S.year) events.push(log(S, { type: 'patent', med: m.id, text: `The patent on ${m.name} has ended. Generic makers may now enter.`, source: 'fda2019' }));
      if (S.year >= m.patentEnd && st.listed && st.generics < 7 && rng() < L.genericEntry) {
        st.generics++;
        events.push(log(S, { type: 'generic', med: m.id, text: `A new generic maker for ${m.name}: ${st.generics} now. The price falls.`, source: 'fda2019' }));
      }
    }
  }
  return events;
}

/* ---------- pipeline ---------- */
export function candidateSlotsUsed(S) { return Object.values(S.pipeline).filter(p => p.running).length; }
export function canFundPhase(S, candId) {
  const p = S.pipeline[candId]; const c = CANDIDATES.find(x => x.id === candId);
  return lv(S, 'lab') > 0 && !p.running && !p.done && S.fund >= c.phaseCost[p.phase]
    && candidateSlotsUsed(S) < levers(S).labSlots;
}
export function fundPhase(S, candId) {
  if (!canFundPhase(S, candId)) return false;
  const p = S.pipeline[candId]; const c = CANDIDATES.find(x => x.id === candId);
  S.fund -= c.phaseCost[p.phase]; p.running = true;
  return true;
}
export function rollPipeline(S, rng) {
  const L = levers(S); const events = [];
  for (const c of CANDIDATES) {
    const p = S.pipeline[c.id];
    if (!p.running) continue;
    p.running = false;
    const chance = Math.min(0.95, PHASE_P[p.phase] * L.labLift);
    if (rng() < chance) {
      p.phase++;
      if (p.phase >= PHASES.length) {
        p.done = true; S.meds[c.med].approved = true;
        S.queue.push('list:' + c.med);
        events.push(log(S, { type: 'approved', med: c.med, text: `${c.name} is approved. The HTA house will decide whether to list it.`, source: 'bio2021' }));
      } else {
        events.push(log(S, { type: 'phase', text: `${c.name} passed ${PHASES[p.phase - 1]}. Fund ${PHASES[p.phase]} when ready.`, source: 'bio2021' }));
      }
    } else {
      const failedIn = PHASES[p.phase];
      p.fails++; p.phase = 0;
      events.push(log(S, { type: 'fail', text: `${c.name} failed in ${failedIn}. The lab starts again with a new molecule. (Most do: about 8 in 100 reach approval from Phase I.)`, source: 'bio2021' }));
    }
  }
  return events;
}

/* ---------- committee ---------- */
const LISTING = {
  abx: { dCost: 9000, dQaly: 0.6 },   // illustrative
  ins: { dCost: 4800, dQaly: 0.4 },
};
export function listingCase(medId) {
  const m = MEDICINES.find(x => x.id === medId); const d = LISTING[medId];
  const r = Math.round(icer(d.dCost, d.dQaly));
  return {
    id: 'list:' + medId, topic: 'Listing a new medicine',
    q: `${m.name} is approved. Compared with current care it costs ${d.dCost.toLocaleString('en-GB')} more and adds ${d.dQaly} QALY: ${r.toLocaleString('en-GB')} per QALY. The town pays up to ${TOWN_THRESHOLD.toLocaleString('en-GB')}.`,
    options: [
      { label: 'List it', best: r <= TOWN_THRESHOLD, fx: { list: medId, health: 6 } },
      { label: 'Not this year', best: r > TOWN_THRESHOLD, fx: {} },
    ],
    why: 'Approval says a medicine works and is safe. Listing is a separate question: is it good value for this budget? Once listed, it joins the counter shelf.',
    source: 'nice2025',
  };
}
export function caseById(id) { return id.startsWith('list:') ? listingCase(id.slice(5)) : COMMITTEE.find(c => c.id === id); }

/* The case on the table today, or null. Priority cases (listing, recall) jump the queue. */
export function currentCase(S) {
  if (lv(S, 'hta') === 0) return null;
  if (S.queue.length) return caseById(S.queue[0]);
  if (S.day < S.caseDay) return null;
  return COMMITTEE[S.cardIdx % COMMITTEE.length];
}
export function optionLocked(S, opt) {
  if (!opt.needs) return false;
  const [id, n] = opt.needs.split(':');
  return lv(S, id) < +n;
}
export function decide(S, caseId, optIndex) {
  const c = caseById(caseId); const o = c.options[optIndex];
  if (!o || optionLocked(S, o)) return null;
  const fx = o.fx || {}; const L = levers(S);
  if (fx.fund) S.fund += fx.fund;
  if (fx.health) S.health += fx.health * (fx.health > 0 ? L.htaMult : 1);
  if (fx.flag) S.flags[fx.flag] = true;
  if (fx.list) { S.meds[fx.list].listed = true; S.meds[fx.list].stock = 1; }
  if (fx.stock) for (const [id, d] of Object.entries(fx.stock)) { S.meds[id].stock = Math.max(0, S.meds[id].stock + d); if (d < 0) S.meds[id].short = 3; }
  if (fx.stockAll) for (const id in S.meds) if (S.meds[id].listed) S.meds[id].stock = Math.max(0.1, S.meds[id].stock + fx.stockAll);
  if (fx.generics) for (const [id, d] of Object.entries(fx.generics)) S.meds[id].generics = Math.min(7, S.meds[id].generics + d);
  S.cases++; S.yr.cases++; if (o.best) S.yr.best++;
  if (S.queue[0] === caseId) S.queue.shift();
  else { S.cardIdx++; S.caseDay = S.day + L.caseEvery; }
  return { best: !!o.best, why: c.why, source: c.source };
}

/* ---------- counter economics ---------- */
export function patientCost(S, medId) { return coursePrice(S, medId); }
export function treatPatient(S, medId, { hazard = false, hit = false, tier = 0 } = {}) {
  const L = levers(S);
  const cost = patientCost(S, medId);
  S.fund -= cost;
  let pay = 20 * (1 + 0.5 * tier) * L.purseMult;
  if (hazard) pay *= hit ? 0.8 : 1.3;
  S.purse += Math.round(pay);
  const health = 1 * L.reach * (hazard && !hit ? 2 : 1);
  S.health += health;
  S.seen[medId] = 1;
  S.yr.treated++; S.yr.spent += cost; S.yr.brandCost += MEDICINES.find(m => m.id === medId).brand;
  if (hazard) hit ? S.yr.hazHit++ : S.yr.hazOk++;
  return { pay: Math.round(pay), cost, health };
}

/* Which conditions walk in today, weighted by what is listed and prevention. */
export function conditionWeights(S) {
  const L = levers(S);
  return CONDITIONS.map(c => (S.meds[c.med]?.listed ? (c.preventable ? 1 - L.prevention : 1) : 0));
}
/* Spawn weight of each listed medicine on the board follows its stock. */
export function spawnWeights(S, medIds) { return medIds.map(id => 0.08 + 0.92 * S.meds[id].stock); }

/* ---------- idle ---------- */
export function idleFund(S, seconds) { return IDLE_FUND_PER_SEC * Math.min(OFFLINE_CAP_S, Math.max(0, seconds)); }

/* ---------- yearly report card ----------
   Five stars per area. The areas are the Lancet Commission's five (Wirtz
   et al. 2017) plus availability, so the year is judged on what the town's
   people got, not on money left over. */
const clamp5 = x => Math.max(0, Math.min(5, Math.round(x)));
export function yearReport(S) {
  const y = S.yr; const listed = listedMeds(S).length;
  const priceRatio = y.brandCost > 0 ? y.spent / y.brandCost : 1;
  const pipe = Object.values(S.pipeline);
  return [
    { id: 'paying', name: 'Paying for medicines', stars: clamp5(S.fund >= 0 ? 2 + Math.min(3, lv(S, 'payer') / 3) : 0), note: S.fund < 0 ? 'The fund ended the year in debt.' : 'The fund stayed solvent.' },
    { id: 'afford', name: 'Affordable prices', stars: clamp5(5 * (1 - priceRatio) + 1), note: `The town paid ${Math.round(priceRatio * 100)}% of brand prices on average.` },
    { id: 'quality', name: 'Quality and safety', stars: clamp5(5 - 2 * y.recalls - (lv(S, 'reg') ? 0 : 1)), note: y.recalls ? `${y.recalls} recall${y.recalls > 1 ? 's' : ''} this year.` : 'No recalls this year.' },
    { id: 'use', name: 'Quality use', stars: clamp5(3 + y.hazOk - 2 * y.hazHit + (y.cases ? 2 * y.best / y.cases - 1 : 0)), note: `${y.hazOk} hazard${y.hazOk === 1 ? '' : 's'} caught, ${y.best}/${y.cases} cases judged well.` },
    { id: 'avail', name: 'Availability', stars: clamp5(5 - y.shortDays / Math.max(1, listed) * 2.5), note: `${y.shortDays} medicine-days of shortage.` },
    { id: 'innov', name: 'Missing medicines', stars: clamp5(pipe.reduce((s, p) => s + (p.done ? 2.5 : p.phase * 0.6 + (p.running ? 0.3 : 0)), 0)), note: `${pipe.filter(p => p.done).length} new medicine${pipe.filter(p => p.done).length === 1 ? '' : 's'} approved so far.` },
  ];
}

/* ---------- town plan (goals) ---------- */
export const GOALS = [
  { id: 'first', text: 'Finish her first shift at the counter', done: S => S.shifts >= 1, fund: 60 },
  { id: 'apotek', text: 'Build Apotek row', done: S => lv(S, 'apotek') >= 1, purse: 40 },
  { id: 'hta', text: 'Build the HTA house', done: S => lv(S, 'hta') >= 1, fund: 80 },
  { id: 'case', text: 'Judge a committee case', done: S => S.cases >= 1, fund: 60 },
  { id: 'factory', text: 'Build the factory and cold chain', done: S => lv(S, 'factory') >= 1, fund: 80 },
  { id: 'run', text: 'Learn three facts on the morning run', done: S => Object.keys(S.facts).length >= 3, purse: 60 },
  { id: 'tier2', text: 'Finish a shift on Symptoms or History', done: S => S.shifts >= 1 && S.tier >= 2 && S.yr.treated >= 4, purse: 80 },
  { id: 'gen4', text: 'Get four generic makers on one medicine', done: S => MEDICINES.some(m => S.year >= m.patentEnd && S.meds[m.id].generics >= 4 && m.generics < 4), fund: 150 },
  { id: 'lab', text: 'Build the laboratory and fund a Phase I trial', done: S => Object.values(S.pipeline).some(p => p.running || p.phase > 0 || p.done || p.fails > 0), fund: 120 },
  { id: 'health100', text: 'Reach 100 town health', done: S => S.health >= 100, purse: 150 },
  { id: 'all8', text: 'Have all eight buildings on the street', done: S => Object.values(S.levels).every(x => x >= 1), fund: 300 },
  { id: 'list', text: 'List a medicine the lab discovered', done: S => S.meds.abx.listed || S.meds.ins.listed, purse: 400 },
  { id: 'year5', text: 'Earn a 5-star area in a year report', done: S => !!S.flags.fiveStar, purse: 300 },
];
/* Pays out newly met goals; returns them. */
export function claimGoals(S) {
  const won = [];
  for (const g of GOALS) {
    if (S.goalsDone[g.id] || !g.done(S)) continue;
    S.goalsDone[g.id] = true; S.fund += g.fund || 0; S.purse += g.purse || 0; won.push(g);
  }
  return won;
}
export const openGoals = (S, n = 3) => GOALS.filter(g => !S.goalsDone[g.id]).slice(0, n);
