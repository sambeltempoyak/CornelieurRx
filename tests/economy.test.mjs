// The money of the game against the promises made about it in docs/economy.md: what each purse receives, what
// buildings bring, what things cost, how a title is earned, and how long the whole journey takes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TITLES } from '../src/content/titles.js';
import { LADDER, LADDER_LEVELS, PATH, START_MONEY, START_PURSE, ORDERS, TIER_FROM, PAY, HERS, WORLD, REST_OF_DAY, gbp, change, folk, investPrice, usualTier, orderWorth, whoComes, clientOrder, priceOrder, herPart, herDay, herShift, backPay,
  YIELD, boardGift, boardFee, takingOf, takings, usualDay, heardOf, heardAll, heardFrom, moreKnown, newToHer, FAMOUS, usuallyKnown, likeOf, brings, bringsAll } from '../src/sim/economy.js';
import { titlesEarned, knownForTitles } from '../src/sim/campus.js';
import { shiftPlan } from '../src/sim/balance.js';
import { PILLARS } from '../src/content/pillars.js';
import { EARNS } from '../src/content/earns.js';
import { MEDS } from '../src/content/formulary.js';
import { OUTFITS, HAIR, TIERS, DYE_FEE, outfitCost, hairCost } from '../src/content/outfits.js';
import { reward } from '../src/screens/committee.js';
import { S, replaceState } from '../src/core/store.js';
import { WORK, boardMinutes, boardDays, boardFocus } from '../src/sim/puzzle-pay.js';
import { jogFocus } from '../src/sim/focus.js';
import { journey, PLAYERS } from '../tools/journey.mjs';
import { minutes } from '../tools/puzzle-work.mjs';

const levels = n => Object.fromEntries(Object.keys(LADDER).map(id => [id, n]));
const near = (a, b, by) => assert.ok(Math.abs(a / b - 1) <= by, `${a} is not within ${by * 100}% of ${b}`);

test('money and people are written the short way', () => {
  assert.equal(gbp(850), '£850'); assert.equal(gbp(1234), '£1,234'); assert.equal(gbp(12300), '£12.3k'); assert.equal(gbp(4.5e6), '£4.5m'); assert.equal(gbp(1.2e9), '£1.2bn');
  assert.equal(change(17.5), '£17.50'); assert.equal(change(1234.5), '£1,234');
  assert.equal(folk(940), '940'); assert.equal(folk(12468), '12,400'); assert.equal(folk(12468, true), '12.4k'); assert.equal(folk(1243000), '1.24 million'); assert.equal(folk(8.25e9, true), '8.25bn');
});

test('the 120 prices: each level dearer, and the first gift buys one first building, not all of them', () => {
  assert.equal(Object.keys(LADDER).length, 8); assert.equal(PATH.length, 120);
  for (const [id, prices] of Object.entries(LADDER)) {
    assert.equal(prices.length, LADDER_LEVELS, id);
    prices.forEach((p, i) => { if (i) assert.ok(p > prices[i - 1], `${id} level ${i + 1}`); });
    assert.equal(investPrice(id, 0), prices[0]); assert.equal(investPrice(id, 15), Infinity);
  }
  const firsts = Object.values(LADDER).map(p => p[0]);
  assert.ok(START_MONEY >= Math.max(...firsts) && START_MONEY < firsts.reduce((x, y) => x + y, 0));
});

test('her part of an order: most of a small one, an ever smaller share of a large one, and never a standstill', () => {
  assert.equal(herPart(15), 10); assert.equal(herPart(500), 34); assert.equal(herPart(1815), 100); assert.equal(herPart(2000), 101); assert.equal(herPart(1e5), 162); assert.equal(herPart(1e7), 281); assert.equal(herPart(4e8), 438);
  let was = 0; for (let pay = 1; pay < 5000; pay += 7) { const h = herPart(pay); assert.ok(h >= was && h <= pay, String(pay)); was = h; }
  // until v1.5.1 it stopped at £100. Now it grows with a small root of the order (about 320 times the order doubles her part), and her share goes on shrinking
  for (let pay = 2000; pay < 4e8; pay *= 3) { near(herPart(pay * 16) / herPart(pay), 16 ** HERS.root, .02); assert.ok(herPart(pay * 3) > herPart(pay) && herPart(pay * 3) / (pay * 3) < herPart(pay) / pay, String(pay)); }
  assert.ok(herPart(4e8) > 300 && herPart(4e8) < 600, 'the largest order there is leaves her a fee, not a fortune');
});

test('orders are the size such an order really is, and grow with what she owns', () => {
  for (let L = 0; L <= 120; L += 5) for (const med of MEDS.filter((m, i) => i % 9 === 0)) for (const r of [0, .2, .5, .9, .999]) {
    const o = clientOrder(L, med, 1, r);
    assert.ok(Math.abs(o.tier - usualTier(L)) <= 1, `L${L}`); assert.equal(o.pay % 1, 0);
    if (!o.tier) { assert.ok(o.pay >= 10 && o.pay <= 48, `one prescription for ${o.pay}`); assert.equal(o.packs, 1); }
    else { const [a, b] = ORDERS[o.tier]; assert.ok(o.pay >= a * .8 && o.pay <= b * 1.2, `L${L} tier ${o.tier}: ${o.pay}`); assert.ok(o.packs >= 10); near(o.pay / o.packs, [2.5, 4, 7, 12, 22, 40][med.tier] * .6, o.packs > 10 ? .15 : 9); }
  }
  for (let L = 0; L <= 120; L += 3) for (const r of [0, .2, .5, .9]) assert.ok(clientOrder(L, MEDS[0], 1.9, r, true).tier >= Math.max(1, usualTier(L)), 'a bulk order is never one box');
  assert.deepEqual(TIER_FROM.map(L => usualTier(L)), [0, 1, 2, 3, 4]);
  for (let L = 1; L <= 120; L++) assert.ok(orderWorth(L, usualTier(L)) >= orderWorth(L - 1, usualTier(L - 1)), `L${L}`);
  assert.equal(whoComes(0, 0), 0); assert.ok(priceOrder(20, MEDS[0], 1, 2, .5).pay > priceOrder(20, MEDS[0], 1, 1, .5).pay);
});

test('every building brings something for the Foundation, for her and for her name', () => {
  for (const p of PILLARS) {
    const e = EARNS[p.id]; assert.ok(e && e.how && e.real && e.src && /^https:/.test(e.url), p.id);
    for (let n = 1; n <= 15; n++) {
      const b = brings(p.id, n); assert.ok(b.coins > 0 && b.purse > 0 && b.people > 0);
      const share = b.coins / LADDER[p.id][n - 1]; assert.ok(share > .026 && share < .065, `${p.id} ${n} brings ${share}`);   // a shift is half a year: 6 to 12% a year
      if (n > 1) { assert.ok(takingOf(p.id, n) > takingOf(p.id, n - 1)); assert.ok(heardOf(p.id, n) > heardOf(p.id, n - 1)); }
    }
  }
  const all = PILLARS.reduce((a, p) => { const b = bringsAll(p.id, levels(4)); return { coins: a.coins + b.coins, people: a.people + b.people, purse: a.purse + b.purse }; }, { coins: 0, people: 0, purse: 0 });
  assert.equal(all.coins, takings(levels(4))); assert.equal(all.people, heardAll(levels(4))); assert.equal(all.purse, 32 * PAY.salary);
  assert.equal(takings(levels(0)), 0); assert.ok(usualDay(levels(0)) >= REST_OF_DAY);
});

test('her name only grows, and never past everybody there is', () => {
  assert.equal(moreKnown(10, 5), 15); assert.equal(moreKnown(10, -5), 10); assert.equal(moreKnown(WORLD, 1e9), WORLD); assert.equal(moreKnown(WORLD + 5, 1e9), WORLD + 5); assert.ok(heardFrom(1) >= 1);
  let was = -1; for (let L = 0; L <= 120; L++) { const k = usuallyKnown(L); assert.ok(k > was, `L${L}`); was = k; }
  assert.equal(likeOf(100), ''); assert.equal(likeOf(6e6), 'all of Scotland');
  // with every building of the first levels she still needs people, and the other way round
  assert.equal(titlesEarned(levels(15), 0).length, 0); assert.equal(titlesEarned(levels(0), WORLD).length, 0);
  assert.equal(titlesEarned(levels(15), knownForTitles(levels(15))).length, 24);
});

test('the finished town: every title in reach, then each shift adds less, and the world is never passed', () => {
  assert.equal(FAMOUS, Math.max(...TITLES.map(t => t.known)));      // nothing slows down before the last title
  assert.equal(newToHer(1e6, 5e5), 5e5); assert.equal(newToHer(FAMOUS - 10, 10), 10);
  const shift = heardAll(levels(15)); let k = FAMOUS, was = Infinity;
  for (let n = 0; n < 2000; n++) { const add = newToHer(k, shift); assert.ok(add <= was && add < shift / 5, `shift ${n}`); was = add; k = moreKnown(k, shift); assert.ok(k <= WORLD); }
  assert.ok(k > WORLD * .99);
  // a game finished before this, standing at the old ceiling, keeps its number and still grows a little
  assert.ok(moreKnown(8.25e9, shift) > 8.25e9 && newToHer(8.25e9, shift) < 2e6);
});

test('a dilemma pays for her time, whatever she answers; a good answer is talked about more', () => {
  replaceState({ v: 5, levels: levels(1), known: 100, purse: 10, note: '' });
  const c = { best: 0 }, good = reward(c, 0), other = reward(c, 1), fair = reward({ best: null }, 1);
  assert.equal(good.purse, other.purse); assert.equal(good.purse, PAY.committee[0]); assert.ok(good.people > fair.people && fair.people > other.people && other.people > 0); assert.ok(good.health > other.health && good.good && !other.good);
  assert.equal(S.known, 100);
});

test('clothes cost what clothes cost: dearer one by one, kinds in order, and a purse can reach the first at once', () => {
  assert.equal(outfitCost(OUTFITS[0].id), 0); assert.equal(hairCost(HAIR[0].id), 0);
  OUTFITS.forEach((o, i) => { assert.ok(TIERS[o.tier], o.id); if (i) { assert.ok(o.price > OUTFITS[i - 1].price, `${o.id} after ${OUTFITS[i - 1].id}`); assert.ok(o.tier >= OUTFITS[i - 1].tier, o.id); } });
  assert.ok(Math.max(...OUTFITS.map(o => o.price)) <= 130000); assert.ok(HAIR.every(h => h.price <= 120) && DYE_FEE < 60);
  const day = herShift(0, 0); assert.ok(START_PURSE + 3 * day > OUTFITS[1].price, 'a first gym set within three shifts');
  // and never all at once: the wardrobe is worth far more than she ever has in hand, and the dearest gown is many shifts even at the very end
  assert.ok(OUTFITS.reduce((n, o) => n + o.price, 0) > 100 * herShift(119, 23)); assert.ok(OUTFITS.at(-1).price > 30 * herShift(119, 23) && OUTFITS.at(-1).price < 60 * herShift(119, 23));
  // her pay goes on growing with the town: until v1.5.1 it stood still from 30 buildings on
  for (const [L, t, least] of [[45, 7, 1.15], [60, 10, 1.15], [75, 14, 1.15], [95, 20, 1.15], [119, 23, 1.15]]) { const before = { 45: 30, 60: 45, 75: 60, 95: 75, 119: 95 }[L]; assert.ok(herShift(L, t) > least * herShift(before, t), `${L} buildings`); }
});

test('back pay: three days at the most, a dress and never a whole wardrobe, nothing less than a new game has', () => {
  assert.equal(backPay(0, 0, 0), START_PURSE); assert.equal(backPay(40, 5, 400), backPay(40, 5, 3)); assert.ok(backPay(40, 5, 2) < backPay(40, 5, 3));
  assert.ok(backPay(119, 23, 400) < OUTFITS.at(-1).price / 3);
  assert.ok(herDay(0) >= 4 * 10 && shiftPlan(0).clients >= 3);
});

const FINALE = ['C031', 'C033', 'C030', 'C034', 'C032', 'C035'];
test('the whole journey takes about as long whatever she likes to build, with the town she can afford two gowns of Hygieia and ten other outfits, and the other gowns come after it', () => {
  for (const player of Object.keys(PLAYERS)) {
    // Ejak's measure, 30 December 2026: when the last building stands she has earned what two gowns of Hygieia and ten other outfits cost, about £325,000 (before v1.6.0 it was £209,000 and her pay stood still).
    // The other gowns are the reason to go on when the town stands; the living gowns (the fire, the sea) are the last
    const j = journey({ player }), at = i => j.titleAt[i], town = j.clothesAt.filter(([id]) => !FINALE.includes(id)), last = town.at(-1)[1], finale = j.clothesAt.at(-1);
    assert.equal(j.levels, 120, player); assert.ok(j.shifts >= 190 && j.shifts <= 250, `${player}: ${j.shifts} shifts`);
    assert.equal(j.clothesLeft, 0, player); assert.ok(j.clothesAt[0][1] <= 3); { const had = j.log.filter(x => x.n <= j.shifts).reduce((sum, x) => sum + x.mine, 0); assert.ok(had > 2.9e5 && had < 3.7e5, `${player}: ${Math.round(had)} earned when the town stands`); }
    assert.ok(last > 150 && last <= j.shifts, `${player}: the last one after shift ${last}`);
    assert.ok(FINALE.includes(finale[0]) && finale[1] > j.shifts && finale[1] <= j.shifts * 1.8 && j.clothesAt.find(([id]) => id === FINALE[0])[1] > j.shifts * .7, `${player}: the finale after shift ${finale[1]}, the town after ${j.shifts}`);
    assert.ok(at(0) <= 40 && j.titleAt.length === 24 && at(23) <= j.shifts, `${player}: titles ${j.titleAt}`);
    // the wait for the next building stays bearable all the way
    const waits = j.levelAt.map((n, i) => n - (j.levelAt[i - 1] || 0)); assert.ok(Math.max(...waits) <= 6, `${player}: ${Math.max(...waits)} shifts for one building`);
    // no purse of hers ever pays for a building: money stays money of its kind
    assert.ok(j.earned < 9.5e5);      // all her clothes and jewels together, six finale gowns among them
  }
});

// What buildings brought until v1.0.0, when a shift stood for a season. The wish for v1.0.1: a shift should bring
// 1.25 to 1.4 times as much, not twice. Only the buildings were turned, so the first shifts, which live on prescriptions, gain least.
const V100 = { commercial: 0.038, cmc: 0.036, supply: 0.033, rnd: 0.029, regulatory: 0.026, clinical: 0.023, medaffairs: 0.02, lnd: 0.018 };
test('since v1.0.1 a shift brings the Foundation about a third more than before, never twice as much', () => {
  const before = lv => usualDay(lv) - takings(lv) + Object.keys(LADDER).reduce((sum, id) => sum + LADDER[id].slice(0, lv[id]).reduce((x, price) => x + price * V100[id], 0), 0);
  for (const player of Object.keys(PLAYERS)) {
    const more = journey({ player }).log.filter(x => x.L < 120).map(x => [x.L, usualDay(x.lv) / before(x.lv)]), mean = more.reduce((x, m) => x + m[1], 0) / more.length;
    assert.ok(mean >= 1.25 && mean <= 1.4, `${player}: ${mean.toFixed(2)} times on the whole way`);
    for (const [L, m] of more) assert.ok(m > 1.05 && m < 1.5 && (L < 8 || m > 1.15), `${player} with ${L} buildings: ${m.toFixed(2)} times`);
  }
  for (const id in YIELD) assert.ok(YIELD[id] / V100[id] > 1.5 && YIELD[id] / V100[id] < 1.7, id);
});

test('a puzzle board pays by the thinking it asks for, never less than it did, and shortens the way', () => {
  const LEVEL = ['easy', 'medium', 'hard'], before = [.6, 1, 1.5];      // what a tatami or a sudoku of each level gave until 26 December 2026
  assert.deepEqual(Object.keys(WORK), ['tatami', 'sudoku', 'fillomino']);
  for (const n of [0, 1, 4, 9, 15]) {
    const lv = levels(n), day = usualDay(lv);
    for (const game in WORK) {
      const [e, m, h] = LEVEL.map(l => boardGift(lv, game, l)); assert.ok(e > 0 && e < m && m < h, `${game}, level ${n}`);
      LEVEL.forEach((l, k) => { near(boardGift(lv, game, l), WORK[game][l] / 6 * day, .06); if (game !== 'fillomino') assert.ok(boardDays(game, l) >= before[k], `${game} ${l}`); });
    }
    near(boardGift(lv, 'tatami', 'medium'), day, .06); assert.equal(boardGift(lv, 'tatami', 'nothing'), boardGift(lv, 'tatami', 'easy'));
  }
  // her focus follows the same measure, and a jog of the same length clears her head more
  for (const game in WORK) for (const l of LEVEL) assert.ok(boardFocus(game, l) >= 6 && boardFocus(game, l) < jogFocus(boardMinutes(game, l) * 60) / 2, `${game} ${l}`);
  // the minutes are still what the boards ask for (tools/puzzle-work.mjs); a few boards of each are enough to notice a change
  for (const game in WORK) for (const l of ['easy', 'medium']) { const found = minutes(game, l, 12); assert.ok(Math.abs(found / WORK[game][l] - 1) < .12, `${game} ${l}: ${found.toFixed(1)} minutes found, ${WORK[game][l]} written`); }
  // a board pays her too, by the same measure: a medium tatami one ordinary shift of hers
  for (const [L, t] of [[0, 0], [30, 3], [119, 23]]) { near(boardFee(L, t, 'tatami', 'medium'), herShift(L, t), .01); assert.ok(boardFee(L, t, 'sudoku', 'hard') > boardFee(L, t, 'tatami', 'medium') && boardFee(L, t, 'fillomino', 'easy') > 0); }
  assert.ok(journey({ boards: 2 / 3 }).clothesAt.at(-1)[1] < journey({}).clothesAt.at(-1)[1] * .7, 'who plays the boards has the last gown sooner too, not only the town');
  // two boards after every three shifts, as he sketched it: about a third fewer shifts, and never fewer than half
  const plain = journey({}).shifts, played = journey({ boards: 2 / 3 }).shifts;
  assert.ok(played < plain * .75 && played > plain * .5, `${played} shifts with boards, ${plain} without`);
});
