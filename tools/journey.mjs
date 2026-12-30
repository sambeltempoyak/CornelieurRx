// Plays the whole game on paper, one shift after another, with the numbers of
// src/sim/economy.js: what the Foundation receives, what she receives, who has
// heard of her, when the buildings, the titles, the clothes and the jewels come.
//   node tools/journey.mjs [careful|money|name|even] [medium puzzle boards cleared for every shift, 0 if left out]
// Used by tests/economy.test.mjs, so a changed price that breaks the pace is noticed.
import { LADDER, LADDER_LEVELS, YIELD, SEEN, START_MONEY, START_PURSE, PAY, REST_OF_DAY, salary, herShift, levelsOwned, clientOrder, herPart, herDay, takings, usualDay, boardGift, heardAll, heardFrom, heardJudged, moreKnown, gbp, folk } from '../src/sim/economy.js';
import { WORK, boardDays } from '../src/sim/puzzle-pay.js';
import { shiftPlan, DAYS, dayFor } from '../src/sim/balance.js';
import { titlesEarned, rankOf } from '../src/sim/campus.js';
import { OUTFITS, HAIR } from '../src/content/outfits.js';
import { JEWELS } from '../src/content/jewels.js';

const IDS = Object.keys(LADDER), GAMES = Object.keys(WORK);
// How each kind of player picks the next building.
const by = score => lv => IDS.filter(id => lv[id] < LADDER_LEVELS).sort((a, b) => score(a, lv[a], lv) - score(b, lv[b], lv))[0];
export const PLAYERS = {
  careful: by((id, n) => LADDER[id][n]),              // always the cheapest next one
  money: by((id, n) => LADDER[id][n] / YIELD[id]),    // what pays best
  name: by((id, n) => LADDER[id][n] / SEEN[id]),      // what people talk about
  even: by((id, n) => n * 1e12 + LADDER[id][n]),      // all eight parts level by level
};
// What the extras of a well-played shift add, measured with the bot in tools/balance.mjs.
const EXTRA = { foundation: 0.2, thanks: 0.11, spare: 8, flair: 0.08, right: 0.7 };

// `boards`: medium puzzle boards cleared for every shift, the three games by turns (2 / 3 is two boards after every three shifts).
// The journey goes on after the last building until the last dress is bought; `shifts` is when the last building stood.
export function journey({ player = 'careful', shop = true, max = 900, boards = 0 } = {}) {
  const lv = Object.fromEntries(IDS.map(id => [id, 0])), next = PLAYERS[player];
  const clothes = [...OUTFITS, ...HAIR, ...JEWELS].filter(o => o.price).sort((a, b) => a.price - b.price);
  let coins = START_MONEY, purse = START_PURSE, heard = 0, earned = 0, n = 0, seed = 0.5, built = 0;
  const all = IDS.length * LADDER_LEVELS;
  const log = [], levelAt = [], titleAt = [], clothesAt = [];
  const r = () => (seed = (seed + 0.6180339887) % 1);
  const build = () => { for (let id = next(lv); id && coins >= LADDER[id][lv[id]]; id = next(lv)) { coins -= LADDER[id][lv[id]]; lv[id]++; levelAt.push(n); } };
  const dress = () => { while (shop && clothes.length && purse >= clothes[0].price) { const c = clothes.shift(); purse -= c.price; clothesAt.push([c.id, n]); } };
  build();
  while ((levelAt.length < all || (shop && clothes.length)) && n < max) {
    const L = levelsOwned(lv), plan = shiftPlan(n), day = DAYS[dayFor(n)], bulk = dayFor(n) === 'bulk', clients = day.clientsTo || plan.clients + (day.clients || 0), size = (day.worth || 1) * plan.clients / clients;
    let orders = 0, hers = 0, people = heardAll(lv);
    for (let i = 0; i < clients; i++) { const o = clientOrder(L, { tier: Math.min(plan.tierCap, i % 6) }, size, r(), bulk), h = herPart(o.pay); orders += o.pay; hers += h; people += heardFrom(o.packs); }
    const titles = titlesEarned(lv, heard).length, asked = clients * (plan.ask[1] * PAY.advice[1] + plan.ask[2] * PAY.advice[2]) * EXTRA.right;
    const quick = herDay(L, plan.clients) * (EXTRA.spare * PAY.spareMove + EXTRA.flair);
    const dilemma = levelsOwned(lv) >= 2 * (log.filter(x => x.dilemma).length + 1) ? PAY.committee[rankOf(L).ix] : 0;
    if (dilemma) people += heardJudged(lv, ['good', 'fair', 'other'][log.length % 3]);
    const fees = boards * GAMES.reduce((a, g) => a + boardDays(g, 'medium'), 0) / GAMES.length * herShift(L, titles);   // what the boards pay her
    const mine = hers + asked + quick + salary(L, titles) + dilemma + fees, take = takings(lv);
    const foundation = orders - hers + REST_OF_DAY + take + EXTRA.foundation * usualDay(lv) + EXTRA.thanks * orders;
    coins += foundation + boards * GAMES.reduce((a, g) => a + boardGift(lv, g, 'medium'), 0) / GAMES.length; purse += mine; earned += mine; heard = moreKnown(heard, people); n++;
    build(); dress(); if (!built && levelAt.length >= all) built = n;
    const got = titlesEarned(lv, heard).length; while (titleAt.length < got) titleAt.push(n);
    log.push({ n, L, lv: { ...lv }, orders, hers, take, foundation, mine, heard, titles: got, dilemma });
  }
  return { shifts: built || n, levels: levelAt.length, levelAt, titleAt, clothesAt, clothesLeft: clothes.length, earned, heard, log };
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  const boards = +process.argv[3] || 0;
  for (const player of PLAYERS[process.argv[2]] ? [process.argv[2]] : Object.keys(PLAYERS)) {
    const j = journey({ player, boards });
    console.log(`\n${player}: ${j.levels} buildings in ${j.shifts} shifts${boards ? ` and ${Math.round(j.shifts * boards)} medium puzzle boards` : ` (about ${Math.round(j.shifts * 3 / 60)} hours)`}; her purse in all ${gbp(j.earned)}, popularity ${folk(j.heard)}`);
    console.log('owned | after shift | an order  | orders    | buildings | Foundation | hers   | of it orders | popularity | titles');
    for (const L of [2, 5, 8, 12, 20, 30, 45, 60, 75, 95, 110, 119]) {
      const x = j.log.find(y => y.L >= L); if (!x) continue;
      const near = j.log.filter(y => Math.abs(y.n - x.n) < 4), avg = k => near.reduce((s, y) => s + y[k], 0) / near.length;
      console.log([String(x.L).padStart(5), String(x.n).padStart(11), gbp(avg('orders') / 4.5).padStart(9), gbp(avg('orders')).padStart(9), gbp(avg('take')).padStart(9), gbp(avg('foundation')).padStart(10), gbp(avg('mine')).padStart(6), gbp(avg('hers')).padStart(12), folk(x.heard, true).padStart(10), String(x.titles).padStart(6)].join(' | '));
    }
    console.log('titles at shift:', j.titleAt.join(' ')); console.log('clothes at shift:', j.clothesAt.map(([id, at]) => `${id} ${at}`).join(', '), j.clothesLeft ? `, ${j.clothesLeft} left` : '');
  }
}
