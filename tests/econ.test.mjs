import test from 'node:test';
import assert from 'node:assert/strict';
import { makeRng } from '../src/core/rng.js';
import { defaultState, normalise, fromDraft01, load } from '../src/core/state.js';
import { genericPriceRatio, likelihoodOfApproval, icer, PHASE_P } from '../src/econ/curves.js';
import { levers, coursePrice } from '../src/econ/effects.js';
import * as sim from '../src/econ/sim.js';

test('BIO 2021 phase rates multiply to the reported 7.9% LOA', () => {
  assert.equal(Math.round(likelihoodOfApproval() * 1000) / 10, 7.9);
});

test('FDA 2019 generic curve: 1 maker −39%, 2 −54%, 4 −79%, 6+ >94%', () => {
  assert.equal(genericPriceRatio(0), 1);
  assert.equal(Math.round((1 - genericPriceRatio(1)) * 100), 39);
  assert.ok(Math.abs((1 - genericPriceRatio(2)) * 100 - 54) < 1);
  assert.equal(Math.round((1 - genericPriceRatio(4)) * 100), 79);
  assert.ok(genericPriceRatio(9) <= 0.05);
});

test('ICER', () => { assert.equal(icer(10000, 0.5), 20000); assert.equal(icer(1, 0), Infinity); });

test('generics make a dispense cheaper for the fund', () => {
  const S = defaultState();
  const before = coursePrice(S, 'ppi');
  S.meds.ppi.generics = 6;
  assert.ok(coursePrice(S, 'ppi') < before * 0.2);
});

test('on-patent medicines ignore generics but get the payer discount', () => {
  const S = defaultState();
  const p0 = coursePrice(S, 'ah'); // patentEnd 2, year 0
  S.levels.payer = 10;
  assert.ok(coursePrice(S, 'ah') < p0);
  assert.ok(levers(S).payerDiscount <= 0.3);
});

test('factory resilience reduces shortages over many days', () => {
  const count = lvl => { const S = defaultState(); S.levels.factory = lvl; S.levels.reg = 20; const rng = makeRng(42); let n = 0; for (let d = 0; d < 600; d++) n += sim.advanceDay(S, rng).filter(e => e.type === 'shortage').length; return n; };
  assert.ok(count(15) < count(0) / 2, `${count(15)} vs ${count(0)}`);
});

test('pipeline: unfunded lab cannot fund; funded candidate eventually reaches approval and queues listing', () => {
  const S = defaultState(); S.fund = 1e6;
  assert.equal(sim.fundPhase(S, 'cand-abx'), false);
  S.levels.lab = 10; S.levels.hta = 1;
  const rng = makeRng(7);
  let guard = 0;
  while (!S.pipeline['cand-abx'].done && guard++ < 2000) { sim.fundPhase(S, 'cand-abx'); sim.rollPipeline(S, rng); }
  assert.ok(S.pipeline['cand-abx'].done);
  assert.ok(S.queue.includes('list:abx'));
  const c = sim.currentCase(S);
  assert.equal(c.id, 'list:abx');
  const res = sim.decide(S, c.id, 0);
  assert.equal(res.best, true);
  assert.equal(S.meds.abx.listed, true);
});

test('locked managed-entry option cannot be chosen without payer level 3', () => {
  const S = defaultState(); S.levels.hta = 1;
  S.cardIdx = 3; // mea
  const c = sim.currentCase(S); assert.equal(c.id, 'mea');
  assert.equal(sim.decide(S, 'mea', 1), null);
  S.levels.payer = 3;
  assert.equal(sim.decide(S, 'mea', 1).best, true);
});

test('purse and fund are separate ledgers', () => {
  const S = defaultState(); const f0 = S.fund;
  const r = sim.treatPatient(S, 'para');
  assert.ok(S.purse > 0); assert.ok(S.fund < f0); assert.equal(S.fund, f0 - r.cost);
});

test('draft 0.1 saves migrate', () => {
  const S = fromDraft01({ coins: 512.7, owned: ['coat', 'C001'], wear: 'C001', levels: { apotek: 3 }, tier: 2 });
  assert.equal(S.purse, 512); assert.equal(S.wear, 'C001'); assert.equal(S.tier, 2); assert.ok(S.fund > 200);
  const mem = { d: { 'crx-draft-0.1': JSON.stringify({ coins: 5 }) }, getItem(k) { return this.d[k] ?? null; } };
  assert.equal(load(mem).purse, 5);
});

test('normalise fills fields added later', () => {
  const S = normalise({ purse: 3, meds: { para: { stock: 0.2 } } });
  assert.equal(S.meds.para.stock, 0.2); assert.equal(S.meds.para.listed, true); assert.ok(S.pipeline['cand-ins']);
});

test('prevention lowers preventable conditions', () => {
  const S = defaultState(); const w0 = sim.conditionWeights(S);
  S.levels.square = 20; const w1 = sim.conditionWeights(S);
  assert.ok(w1[0] < w0[0]); assert.equal(w1[1], w0[1]);
});

test('idle fund capped at 6 hours', () => { assert.equal(sim.idleFund({}, 1e9), sim.idleFund({}, 6 * 3600)); });

test('year report has six areas with 0..5 stars; goals pay once', () => {
  const S = defaultState(); const rng = makeRng(5);
  let rep = null;
  for (let d = 0; d < 12; d++) { sim.treatPatient(S, 'para'); const ev = sim.advanceDay(S, rng); rep = ev.find(e => e.type === 'year') || rep; }
  assert.equal(rep.report.length, 6);
  assert.ok(rep.report.every(a => a.stars >= 0 && a.stars <= 5));
  assert.equal(S.year, 1);
  S.shifts = 1;
  assert.ok(sim.claimGoals(S).some(g => g.id === 'first'));
  assert.equal(sim.claimGoals(S).some(g => g.id === 'first'), false);
});
