// Money in real pounds: who orders, who receives it, what buildings bring in.
//
// Two purses, and nothing moves by hand from one to the other:
//
//   the Foundation (S.coins)  builds the Quarter. It receives the orders, the rest of the
//                             day's prescriptions, what the buildings take, and gifts.
//   her own purse (S.purse)   buys her clothes. It receives her part of every order, fees
//                             for advice and for the committee, a salary, and jogging coins.
//
// Beside the money there is S.known: how many people have heard of her. Buildings, orders
// and good judgement add to it, nothing takes from it, and every title asks for a number of
// them (content/titles.js). A building pays the Foundation, adds to her salary and to her
// name, and so the round is closed: orders, buildings, name, title, salary.
//
// Each number has a real one behind it: docs/economy.md has the list and the links.
// `node tools/journey.mjs` plays the whole journey with them.
import { boardDays } from './puzzle-pay.js';

export const START_MONEY = 4000;   // the Foundation's first gift: a little more than one first building, so that is a real choice
export const START_PURSE = 40;     // what she has on her the first morning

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
// What is in a purse, to the penny while it is small: £17.50, £1,234.
export const change = n => (n < 100 && n % 1 ? '£' + n.toFixed(2) : gbp(Math.floor(n)));

// Pack counts, written short: 2,000 / 40k / 600k / 8m.
export const packs = n => (n < 10000 ? n.toLocaleString('en-GB') : n < 1e6 ? `${Math.round(n / 1e3)}k` : `${+(n / 1e6).toFixed(1)}m`);

// People, three figures at most: 940, 12,400, 1.24 million. Short for tight places: 12.4k, 1.24m.
export function folk(n, short = false) {
  n = Math.floor(n || 0); const p = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(1, n))) - 2); n = Math.floor(n / p) * p;
  if (n < (short ? 1e4 : 1e6)) return n.toLocaleString('en-GB');
  const [d, a, b] = n < 1e6 ? [1e3, 'k', ''] : n < 1e9 ? [1e6, 'm', 'million'] : [1e9, 'bn', 'billion'];
  return `${+(n / d).toFixed(2)}${short ? a : ' ' + b}`;
}

// Names to fall back on when the Clients sheet has none of a size.
export const REACH = [
  { id: 'patient', badge: 'Patient', name: 'Patients', rank: 0, buyers: [] },
  { id: 'clinic', badge: 'Clinic', name: 'Clinics', rank: 1,
    buyers: ['Puskesmas Gondokusuman', 'Klinik Pratama Kaliurang', 'a village midwife practice', 'Puskesmas Waingapu', 'a mission clinic in Sumba', 'a GP surgery in Leeds'] },
  { id: 'city', badge: 'City', name: 'Cities and hospitals', rank: 2,
    buyers: ['Yogyakarta city hospital', 'the Surabaya city health office', 'a Jakarta teaching hospital', 'Kupang general hospital', 'Manchester hospitals trust', 'the Semarang city health office'] },
  { id: 'nation', badge: 'National', name: 'Provinces and national programmes', rank: 3,
    buyers: ['the East Nusa Tenggara health office', 'the national TB programme', 'the national malaria programme', 'the national health insurance (JKN)', 'the West Java health office'] },
  { id: 'country', badge: 'Country', name: 'Countries', rank: 4,
    buyers: ['the Ministry of Health, Timor-Leste', 'the Ministry of Health, Papua New Guinea', 'the Ministry of Health, Fiji', 'the Ministry of Health, the Philippines', 'a pooled order for the Pacific islands'] },
];
export const reachOf = rankIx => Math.min(REACH.length - 1, rankIx);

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

// Levels she owns across every ladder (works for any shape of the levels map).
export const levelsOwned = levels => Object.values(levels || {}).reduce((a, b) => a + (+b || 0), 0);
// The price of her next building when she owns L levels in all.
export const typicalPrice = L => PATH[Math.max(0, Math.min(PATH.length - 1, Math.floor(L)))];
// Two figures are enough for a price: 1,234 becomes 1,200.
const nice = n => { if (n < 10) return Math.max(1, Math.round(n)); const p = 10 ** (Math.floor(Math.log10(n)) - 1); return Math.round(n / p) * p; };
const sum = (levels, one) => Object.keys(LADDER).reduce((s, id) => { for (let n = 1; n <= Math.min(LADDER_LEVELS, (levels || {})[id] || 0); n++) s += one(id, n); return s; }, 0);

/* ---------- orders: what a client pays, and who receives it ---------- */
// Who orders grows with what she owns: 0 a person, 1 a clinic or pharmacy, 2 a hospital or
// city, 3 a national body, 4 a world organisation. TIER_FROM[t] is the number of levels at
// which that kind of client becomes her usual one.
export const TIER_FROM = [0, 8, 30, 60, 95];
export const usualTier = L => { let t = 0; for (let i = 1; i < TIER_FROM.length; i++) if (L >= TIER_FROM[i]) t = i; return t; };
// How far she is on the way to the next kind of client, 0 to 1.
export function tierWay(L) { const t = usualTier(L), from = TIER_FROM[t], to = t < 4 ? TIER_FROM[t + 1] : PATH.length; return Math.max(0, Math.min(1, (L - from) / (to - from))); }

// List price of one pack, by how new the medicine is (formulary tier 0 to 5).
const PACK_PRICE = [2.5, 4, 7, 12, 22, 40];
export const packPrice = med => PACK_PRICE[Math.min(PACK_PRICE.length - 1, med.tier)];
export const DISPENSING = 8;    // the work on one prescription, on top of its pack
export const BULK = 0.6;        // what a bulk buyer pays of the list price (it only sets how many packs the slip shows)
// One bulk order: the first ones when that kind of client starts to come, and the last before the next kind takes over.
export const ORDERS = [null, [150, 2000], [2000, 1e5], [1e5, 1e7], [1e7, 4e8]];
export function orderWorth(L, tier) {
  if (!tier) return PACK_PRICE[2] + DISPENSING;
  const u = usualTier(L), [a, b] = ORDERS[tier], way = tier === u ? tierWay(L) : tier > u ? 0 : 1;
  return a * (b / a) ** way;
}
// Most clients are of her usual kind. While a kind is new some of the smaller ones still come,
// and the further she is the oftener a bigger one looks in.
export function whoComes(L, r = Math.random()) {
  const u = usualTier(L), way = tierWay(L), bigger = u < 4 ? 0.3 * way * way : 0, smaller = u ? 0.08 + 0.5 * (1 - way) ** 1.5 : 0;
  return r < bigger ? u + 1 : r < bigger + smaller ? u - 1 : u;
}
// One order: { tier, packs, pay }. `size` is how large the orders are today (a bulk day, a rush hour).
// On a bulk day nobody comes for one box: her usual kind of client or a bigger one, a clinic at the least.
export function clientOrder(L, med, size = 1, r = Math.random(), bulk = false) { return priceOrder(L, med, bulk ? Math.max(1, usualTier(L), whoComes(L, r)) : whoComes(L, r), size, r); }
export function priceOrder(L, med, tier, size = 1, r = Math.random()) {
  if (!tier) { const n = Math.max(1, Math.round(size)); return { tier, packs: n, pay: Math.round(packPrice(med) * n + DISPENSING) }; }
  const pay = nice(orderWorth(L, tier) * size * (0.85 + 0.3 * ((r * 7.31) % 1)));
  return { tier, packs: Math.max(10, nice(pay / (packPrice(med) * BULK))), pay };
}
// Her own part of an order: two thirds of the first £15, which is her work, and a twentieth
// of the rest, until that makes £100 (an order of about £1,800). From there her part grows with
// a small root of the order (HERS.root). So £10 of a £15 prescription, £101 of a £2,000 hospital
// order, £162 of £100,000, £281 of ten million and £438 of £400 million: an ever smaller share,
// and never a standstill. The rest is the Foundation's. The root is set by Ejak's measure: when
// her 120th building stands she has earned what two gowns of Hygieia and ten other outfits cost.
// Until v1.5.1 her part stopped at £100, and with it her whole income from 30 buildings on, while
// her clothes went on getting dearer (docs/economy.md, "The late game").
export const HERS = { first: 15, work: 2 / 3, rest: 0.05, most: 100, root: 0.12 };
const TURN = HERS.first + (HERS.most - HERS.first * HERS.work) / HERS.rest;   // the order that leaves her £100
export const herPart = pay => Math.round(pay <= TURN ? Math.min(pay, HERS.first) * HERS.work + Math.max(0, pay - HERS.first) * HERS.rest : HERS.most * (pay / TURN) ** HERS.root);
// Healthy years one filled order is worth.
export const orderHealth = (med, tier) => (1 + 0.4 * med.tier) * (1 + 2 * tier);

/* ---------- the Foundation: what comes in at closing time ---------- */
export const REST_OF_DAY = 600;   // the day's other prescriptions, after the counter's own costs
// What a building brings at the close of every shift, as a share of its price, after wages,
// power and upkeep. The town's clock is quick: for a building one shift stands for half a year,
// so these are 6 to 12 per cent a year. How each part earns: content/earns.js.
// This is the dial for the pace of the whole town. Until v1.0.0 a shift stood for a season
// (1.8 to 3.8 per cent); since then a shift brings the Foundation about a third more.
export const YIELD = { commercial: 0.06, cmc: 0.0575, supply: 0.0525, rnd: 0.045, regulatory: 0.0425, clinical: 0.0375, medaffairs: 0.0325, lnd: 0.03 };
export const takingOf = (id, n) => nice(LADDER[id][n - 1] * YIELD[id]);
export const takings = levels => sum(levels, takingOf);
// An ordinary day for the Foundation. Every bonus that goes to it is a share of this.
const CLIENTS = 4.5;   // clients on an ordinary day
export const usualDay = levels => { const L = levelsOwned(levels); return REST_OF_DAY + takings(levels) + CLIENTS * orderWorth(L, usualTier(L)); };
// A board cleared in the puzzle room is a sponsored one, as a sponsored walk is: friends of the
// Foundation give for it, more for a board that asks for more thinking (puzzle-pay.js). Like every gift it is
// a share of an ordinary day, so it stays worth clearing all the way: a medium tatami brings what such a day brings.
export const boardGift = (levels, game, level) => nice(boardDays(game, level) * usualDay(levels));

/* ---------- her own purse ---------- */
export const PAY = {
  advice: [0, 14, 17],                  // a slip answered right the first time: what a medicine is, and what an illness needs
  committee: [28, 83, 165, 325, 325],   // a dilemma, by how far her reach goes: an hour on a panel, half a day, a day, a national commission
  salary: 5,                            // a shift, for every building she runs: as much for a corner pharmacy as for a vaccine plant
  honour: 10,                           // and for every title she holds
  spareMove: 0.02,                      // quick hands: a share of her own day for each unused move
  jogCoin: 0.5,                         // a coin on the path is a fifty-pence piece
};
// What an ordinary day's orders leave her. Quick hands and flair are a share of this.
export const herDay = (L, clients = CLIENTS) => clients * herPart(orderWorth(L, usualTier(L)));
// What the Foundation pays her at the close of every shift.
export const salary = (L, titles) => PAY.salary * L + PAY.honour * titles;
// What an ordinary shift leaves in her purse.
export const herShift = (L, titles) => herDay(L) + salary(L, titles);
// A cleared puzzle board pays her as well: a fee for her time, the same share of her own ordinary shift as the Foundation
// receives of its day (boardGift). A medium tatami brings her what an ordinary shift brings her.
export const boardFee = (L, titles, game, level) => Math.round(boardDays(game, level) * herShift(L, titles));
// A game from before she had a purse opens it with the pay of her last three days: a dress to begin with, not a whole wardrobe at once.
export const backPay = (L, titles, shifts) => Math.max(START_PURSE, Math.round(Math.min(3, shifts) * herShift(L, titles)));

/* ---------- her name: how many people have heard of her ---------- */
// Everybody there is: 8.3 billion in the middle of 2026 (United Nations, World Population Prospects 2024; docs/economy.md).
export const WORLD = 8.3e9;
// Up to here her name travels freely: it is what the last title asks for (content/titles.js), so no title comes later for what follows.
// Beyond it most who hear of her have heard of her before, and only the few who are left can be added.
export const FAMOUS = 7e9;
// People who hear of her at the close of every shift through a building of level 1 to 15, and
// how much each part of her work is seen: patients and students talk about her, a factory does not.
export const HEARD = [50, 160, 900, 6500, 29000, 78000, 170000, 390000, 720000, 1000000, 1400000, 2200000, 3900000, 7800000, 14000000];
export const SEEN = { medaffairs: 2, lnd: 1.6, rnd: 1.2, clinical: 1.2, supply: 1, regulatory: 0.6, commercial: 0.5, cmc: 0.4 };
export const heardOf = (id, n) => nice(HEARD[n - 1] * SEEN[id]);
export const heardAll = levels => sum(levels, heardOf);
export const heardFrom = packs => Math.max(5, Math.round(packs / 10));   // one order: a neighbour tells the family, one pack in ten makes a friend
export const heardUsually = L => heardFrom(usualTier(L) ? orderWorth(L, usualTier(L)) / (PACK_PRICE[2] * BULK) : 1);   // through an ordinary order
// A dilemma answered: people talk about it, a good answer as much as about a whole shift.
const JUDGED = { good: 1, fair: 0.75, other: 0.35 };
export const heardJudged = (levels, how) => nice(Math.max(60, heardAll(levels)) * JUDGED[how]);
// Of the people who hear of her, how many had not heard of her before. Beyond FAMOUS that is the part of the world still left, so
// every shift adds a little less than the one before and the number comes near everybody without reaching it.
export function newToHer(known, people) {
  const all = Math.max(0, people || 0), was = Math.max(0, known || 0), free = Math.min(all, Math.max(0, FAMOUS - was)), left = Math.max(0, WORLD - Math.max(FAMOUS, was));
  return free + Math.floor((all - free) * left / WORLD);
}
// More people know her now. Nobody forgets her, and there are only so many people.
export const moreKnown = (known, people) => Math.max(0, known) + newToHer(known, people);
// What one building brings at the close of every shift: to the Foundation, to her own purse, and to her name.
// brings(id, n) for one, bringsAll(id, levels) for a whole ladder as far as it is built. The price of the next is levelCost (campus.js).
export const brings = (id, n) => ({ coins: takingOf(id, n), purse: PAY.salary, people: heardOf(id, n) });
export function bringsAll(id, levels) {
  const all = { coins: 0, purse: 0, people: 0 };
  for (let n = 1; n <= ((levels || {})[id] || 0); n++) { const b = brings(id, n); for (const k in all) all[k] += b[k]; }
  return all;
}
// How many usually know her at L levels. Games from before she had a name are given this.
const NAME = [[0, 0], [2, 100], [5, 1500], [10, 7500], [15, 22000], [20, 56000], [25, 150000], [30, 480000], [35, 1.4e6], [40, 3.5e6], [50, 1.8e7], [60, 6.5e7], [75, 3e8], [95, 1.35e9], [110, 4e9], [120, 7e9]];
export function usuallyKnown(L) {
  const i = Math.max(1, NAME.findIndex(p => p[0] >= Math.min(L, 120))), [l0, a] = NAME[i - 1], [l1, b] = NAME[i], x = (Math.min(L, 120) - l0) / (l1 - l0);
  return Math.round(a ? a * (b / a) ** x : b * x);
}
// Something to hold a big number against: the largest of these that fits in it.
const LIKE = [[1000, 'a whole village'], [5700, 'everyone an English pharmacy looks after'], [20000, 'a full O2 arena'], [90000, 'a full Wembley Stadium'], [531000, 'all of Edinburgh'], [1.15e6, 'all of Birmingham'], [5.6e6, 'all of Scotland'],
  [9.2e6, 'all of London'], [18.2e6, 'all of the Netherlands'], [69.5e6, 'the whole United Kingdom'], [122e6, 'all of Japan'], [213e6, 'all of Brazil'], [288e6, 'all of Indonesia'], [452e6, 'the whole European Union'], [1.48e9, 'all of India'], [2.89e9, 'India and China together'], [WORLD / 2, 'half the people alive'], [WORLD * .75, 'three in four of the people alive'], [WORLD * .9, 'nine in ten of the people alive'], [WORLD * .99, 'ninety-nine in a hundred of the people alive']];
export const likeOf = n => (LIKE.filter(l => l[0] <= n).pop() || [0, ''])[1];
