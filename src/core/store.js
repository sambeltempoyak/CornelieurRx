// One saved state, one place that changes it.
// Screens read `S`, call the actions below, and listen with `on()`.
import { PILLARS, MAX_LEVEL } from '../content/pillars.js';
import { OUTFITS, HAIR } from '../content/outfits.js';
import { JEWELS, JEWEL, SLOTS } from '../content/jewels.js';
import { FOCUS_START, FOCUS_PER_SHIFT, FOCUS_DECAY_PER_DAY, OFFLINE_DECAY_CAP, clampFocus, jogFocus } from '../sim/focus.js';
import { boardFocus } from '../sim/puzzle-pay.js';
import { START_MONEY, START_PURSE, backPay, moreKnown, usuallyKnown, boardGift, boardFee } from '../sim/economy.js';
import { RUN, SHIFT, addTime, allTimes, cleanPlayed, cleanTimes } from '../sim/times.js';
import { levelCost, useBoon, advance, rankOf, stagesBuilt, titlesEarned, knownForTitles, DAY_SECONDS, OFFLINE_CAP_DAYS } from '../sim/campus.js';

const KEY = 'crx-save-05';
export const VERSION = 5;   // raise it when the shape of a save changes, and read docs/autosave.md first
export const MANSION = 'mansion';
export const LOTS = PILLARS.length * MAX_LEVEL; // one plot for every level of every pillar

function fresh() {
  return {
    v: VERSION,
    coins: START_MONEY,     // the Foundation's money, in pounds: it builds the Quarter
    purse: START_PURSE,     // her own money: clothes, hair, the tailor (sim/economy.js has both purses)
    known: 0,               // how many people have heard of her; it only grows, and her titles ask for it
    note: '',               // something to tell her once when she is home: 'purses' = her money is now her own
    health: 0,              // healthy years gained in total (her impact score)
    focus: FOCUS_START,     // Ocha's own health, 0-100; jogging raises it
    jogBest: 0, jogs: 0,
    jogTotal: 0,            // metres jogged in all
    statues: [],            // ids of the London statues she has come upon while jogging
    plushies: [],           // ids of the soft toys she has found there (content/plushies.js); nobody is told how many exist
    herbs: [],              // ids of the healing plants she has found there, one for every three buildings (content/herbs.js)
    jogBag: [], jogLast: null, // landmarks still to come on the Thames jog, and the last one seen
    cleared: {},            // puzzle boards she has finished, by game and level: 'tatami:easy' -> how many (screens/games.js)
    times: {},              // how long the boards took, by the same names, and her shifts and jogs, with the ten best of each (sim/times.js); older ones have no time
    played: {},             // all the time she has played, for every page of the game: page -> ms (sim/times.js)
    playedFrom: 0,          // since when that is counted (ms); 0 = from her first day
    levels: Object.fromEntries(PILLARS.map(p => [p.id, 0])),
    lots: Array(LOTS).fill(null), // what stands on each plot of the Quarter: 'pillar:level' or nothing
    told: [], titles: 0,    // the titles she has been told about (their `at`, content/titles.js), and how many that is
    lineIx: 0,              // where she is in her lines
    mode: 0,                // how prescriptions read at the counter
    skin: 'macaron',        // the board's skin at the counter
    signs: {},              // the shop signs she has changed on Oxford Street: shop -> sign (ui/street-signs.js; none = the first in its list)
    looks: {},              // how each puzzle board looks: game -> look (ui/board-skins.js; none = the first in its list)
    order: null,            // the current big-batch order: { cls, need, got, pay, buyer }
    fresh: null,            // the building just upgraded, for the campus animation
    bought: {},             // when each building was bought: 'pillar:level' -> time in ms (those from before version 5 have none)
    shifts: 0,
    caseIx: 0, caseReady: false, decided: {},   // dilemmas: decided = id -> the answer she gave
    caseNow: null, caseAt: -1,                  // the dilemma waiting in the town, and the plot its asker stands on
    boon: null,                                 // { id, pct }: a ladder whose next level costs less, after a good answer
    owned: [OUTFITS[0].id], wear: OUTFITS[0].id,
    dyes: {},               // the colour an outfit is worn in now: id -> '#rrggbb' (none = as it was made); couture has two more, under 'id.second' and 'id.shoes'
    colours: {},            // every colour the tailor has made for her: id -> ['#rrggbb', ...], the oldest first
    dropped: {},            // the ones she gave away, so that an older save does not bring them back (in both lists: ordered again since)
    hairs: [HAIR[0].id], hair: HAIR[0].id,
    jewels: [],             // glasses and jewellery she owns (content/jewels.js), and what she has on: place -> id, one of each kind at a time
    adorn: {},
    perch: {},              // how low she wears a pair of glasses: id -> up over her brows (-1) to low on her nose (1); none = where they rest
    seenMeds: {},
    intro: false,
    last: Date.now(),
  };
}

export let S = fresh();
export let lost = false; // this phone had no readable game: the cloud save goes first (core/account.js)
useBoon(() => S.boon);
const listeners = new Set();
export const on = fn => { listeners.add(fn); return () => listeners.delete(fn); };
const emit = what => listeners.forEach(fn => fn(what));

// Every built level stands on exactly one plot. Keep what is validly placed,
// then find a free plot (nearest her house first) for anything left over.
export function settle(lots, levels) {
  const out = Array(LOTS).fill(null), seen = new Set();
  if (Array.isArray(lots)) lots.slice(0, LOTS).forEach((v, i) => {
    const [id, n] = String(v || '').split(':');
    if (id in levels && +n >= 1 && +n <= levels[id] && !seen.has(v)) { out[i] = v; seen.add(v); }
  });
  let free = 0;
  for (let n = 1; n <= MAX_LEVEL; n++) for (const id of Object.keys(levels)) {
    const key = id + ':' + n;
    if (n > levels[id] || seen.has(key)) continue;
    while (out[free] !== null) free++;
    out[free] = key;
  }
  return out;
}

// Things this game does not know (an outfit taken out, a pillar renamed) are never thrown away: they wait
// in s.kept, travel with every save, and come back by themselves when a later game knows them again.
const list = v => (Array.isArray(v) ? v : []);
const num = (v, d) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
// How many of each: whole numbers above nothing, under whatever names the save has (a later game may count more kinds).
const counts = v => Object.fromEntries(Object.entries(v || {}).filter(([, n]) => typeof n === 'number' && Number.isFinite(n) && n >= 1).map(([k, n]) => [k, Math.floor(n)]));
function sortIds(raw, key, known, first) {
  const all = [...new Set([...(first ? [first] : []), ...list(raw[key]), ...list((raw.kept || {})[key])])].filter(id => typeof id === 'string');
  return [all.filter(id => known.some(o => o.id === id)), all.filter(id => !known.some(o => o.id === id))];
}
function sortLevels(raw, ids) {
  const was = { ...((raw.kept || {}).levels || {}) }, now = {}, over = {};
  for (const [id, n] of Object.entries(raw.levels || {})) was[id] = Math.max(+was[id] || 0, +n || 0);
  for (const id of ids) now[id] = Math.max(0, Math.min(MAX_LEVEL, Math.floor(was[id] || 0)));
  for (const [id, n] of Object.entries(was)) if (n > (now[id] || 0)) over[id] = n;
  return [now, over];
}

// Before version 5 she had one purse and no name. The whole old balance is the Foundation's; her own purse opens
// with three days of back pay, and she is as well known as others with as many buildings, enough for every title she
// had. The fields are looked for in the save itself, so this happens once, and also mends one that was damaged.
function twoPurses(s, raw) {
  const has = k => typeof raw[k] === 'number' && Number.isFinite(raw[k]), built = stagesBuilt(s.levels);
  if (!has('known')) s.known = Math.max(usuallyKnown(built), knownForTitles(s.levels));
  if (!has('purse')) s.purse = backPay(built, titlesEarned(s.levels, s.known).length, s.shifts);
  if (typeof raw.note !== 'string') s.note = s.shifts > 0 && !has('purse') ? 'purses' : '';
}

// The colours she has had made. Until v0.20.0 an outfit had one, in `dyes`: whatever is worn is always one of hers. An older
// copy of the game may still change `dyes` alone, so this is looked at every time. Nothing asks whether the outfit itself is
// known here: colours of one that is kept for later wait with it.
// The dresses of the couture house have three colours each. The second cloth and the shoes are kept as if they were outfits of
// their own, 'C021.second' and 'C021.shoes', so everything said here goes for them too. A copy of the game from before that
// shows them as they were made, and keeps what she paid for.
const HEX = /^#[0-9a-f]{6}$/i, dressOf = key => String(key).split('.')[0];
const hexes = v => [...new Set(list(v).filter(c => typeof c === 'string' && HEX.test(c)).map(c => c.toLowerCase()))];
const byOutfit = v => Object.fromEntries(Object.entries(v && typeof v === 'object' && !Array.isArray(v) ? v : {}).map(([id, l]) => [id, hexes(l)]).filter(([, l]) => l.length));
function herColours(s, raw) {
  s.colours = byOutfit(raw.colours); s.dropped = byOutfit(raw.dropped);
  for (const [id, c] of Object.entries(raw.dyes && typeof raw.dyes === 'object' ? raw.dyes : {})) if (hexes([c]).length) s.colours[id] = hexes([...(s.colours[id] || []), c]);
}

// All the time she played is counted since 29 December 2026. A game from before knows only what its boards took, so it begins with that and says
// since when: the moment that game was last kept. Nothing else is made up. The field is looked for in the save itself, so this happens once.
function theTime(s, raw) {
  if (raw.played && typeof raw.played === 'object' && !Array.isArray(raw.played)) { s.played = cleanPlayed(raw.played); return; }
  const ms = ['tatami', 'sudoku', 'fillomino'].reduce((a, g) => a + allTimes(s.times, g).ms, 0);
  s.played = ms ? { games: ms } : {}; s.playedFrom = num(raw.last, s.last);
}

export function migrate(raw) {
  if (!raw || typeof raw !== 'object') return fresh();
  const s = Object.assign(fresh(), raw);
  const f = fresh();
  // a value of the wrong kind falls back to a new game's, one by one: a single damaged field never costs the rest
  for (const [k, v] of Object.entries(f)) {
    if (typeof v === 'number') s[k] = num(raw[k], v);
    else if (Array.isArray(v)) s[k] = Array.isArray(raw[k]) ? raw[k] : v;
    else if (v && typeof v === 'object') s[k] = raw[k] && typeof raw[k] === 'object' && !Array.isArray(raw[k]) ? raw[k] : v;
  }
  const [levels, over] = sortLevels(raw, Object.keys(f.levels)), [owned, ownedKept] = sortIds(raw, 'owned', OUTFITS, OUTFITS[0].id), [hairs, hairsKept] = sortIds(raw, 'hairs', HAIR, HAIR[0].id), [jewels, jewelsKept] = sortIds(raw, 'jewels', JEWELS);
  s.levels = levels; s.owned = owned; s.hairs = hairs; s.jewels = jewels;
  if (ownedKept.length || hairsKept.length || jewelsKept.length || Object.keys(over).length) s.kept = { owned: ownedKept, hairs: hairsKept, levels: over, ...(jewelsKept.length ? { jewels: jewelsKept } : null) }; else delete s.kept;
  s.lots = settle(raw.lots, s.levels);
  delete s.plots;
  if (!OUTFITS.some(o => o.id === s.wear)) s.wear = OUTFITS[0].id;
  s.dyes = Object.fromEntries(Object.entries(raw.dyes && typeof raw.dyes === 'object' ? raw.dyes : {}).filter(([id, c]) => s.owned.includes(dressOf(id)) && HEX.test(c)));
  herColours(s, raw);
  if (!HAIR.some(h => h.id === s.hair)) s.hair = HAIR[0].id;
  s.adorn = Object.fromEntries(SLOTS.map(p => [p.id, s.adorn[p.id]]).filter(([slot, id]) => s.jewels.includes(id) && JEWEL[id].slot === slot));
  twoPurses(s, raw);
  s.cleared = counts(s.cleared);
  s.times = cleanTimes(s.times);
  theTime(s, raw);
  s.signs = Object.fromEntries(Object.entries(s.signs).filter(([, g]) => typeof g === 'string' && g.length < 30));   // a sign this game does not know stays written down
  s.perch = Object.fromEntries(Object.entries(s.perch).filter(([id, v]) => id.length < 30 && typeof v === 'number' && v >= -1 && v <= 1));
  s.looks = Object.fromEntries(Object.entries(s.looks).filter(([, g]) => typeof g === 'string' && g.length < 30));
  const got = titlesEarned(s.levels, s.known).map(t => t.at);
  s.told = Array.isArray(raw.told) ? got.filter(at => raw.told.includes(at)) : got.slice(0, Math.max(0, s.titles)); s.titles = s.told.length;
  s.v = VERSION;
  return s;
}

// Returns what the town earned while the app was closed, if anything.
export function load(hotData) {
  let text = null;
  lost = false;
  try {
    text = localStorage.getItem(KEY);
    const raw = hotData && hotData.S ? hotData.S : JSON.parse(text || 'null');
    if (raw && typeof raw === 'object') S = migrate(raw); else lost = true;
  } catch (e) { // unreadable: set aside as it is, never overwritten without a copy
    lost = true;
    try { if (text) localStorage.setItem(KEY + '-damaged', text); } catch (e2) { /* storage may be blocked; play on */ }
  }
  const days = Math.min(OFFLINE_CAP_DAYS, Math.max(0, (Date.now() - S.last) / 1000 / DAY_SECONDS));
  let away = null;
  if (days >= 1) {
    const got = advance(S.levels, days);
    S.coins += got.coins;
    S.focus = clampFocus(S.focus - Math.min(OFFLINE_DECAY_CAP, days * FOCUS_DECAY_PER_DAY));
    away = { days: Math.floor(days), ...got };
  }
  save();
  return away;
}

export function save() {
  S.last = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ }
}

// A save from the cloud replaces this phone's game (accounts, core/account.js).
export function replaceState(raw) {
  S = migrate(raw);
  save();
  emit('reset');
}

export function reset() {
  S = fresh();
  save();
  emit('reset');
}

export function tick(days) {
  S.coins += advance(S.levels, days).coins;
  S.focus = clampFocus(S.focus - days * FOCUS_DECAY_PER_DAY);
  emit('tick');
}

// Something came in: coins for the Foundation, purse for herself, healthy years, and people who have heard of her.
// Tells listeners 'title' too when enough of them now know her. Answers how many had not heard of her before.
export function gain({ coins = 0, purse = 0, health = 0, people = 0 }) {
  const titles = titlesEarned(S.levels, S.known).length, knew = S.known;
  S.coins += coins; S.purse += purse; S.health += health; S.known = moreKnown(S.known, people);
  save();
  emit('gain');
  if (titlesEarned(S.levels, S.known).length > titles) emit('title');
  return S.known - knew;
}

// A shift at the counter tires her a little.
export function tire(n = FOCUS_PER_SHIFT) {
  S.focus = clampFocus(S.focus - n);
  save(); emit('focus');
}

// Something that was timed goes on its list (sim/times.js). Answers where it stands among the ten best, 0 = not there.
function timed(key, run) {
  if (!run || !(run.ms > 0)) return 0;
  const t = addTime(S.times[key], run, key);
  S.times = { ...S.times, [key]: t.rec };
  return t.place;
}
// A shift that has closed: { ms, pills, orders }, or nothing when it was begun before the watch came. Kept with the gain that follows it.
export const timedShift = run => timed(SHIFT, run);
// She played on this page of the game for so long. Kept with the next save: it changes nothing else, so nobody is told.
export function playedAt(page, ms) { S.played[page] = (S.played[page] || 0) + ms; }

// A finished jog: what she picked up is her own, and focus from the time she ran. ms: that time on a real watch.
// Answers the focus it brought, and where the jog stands among the ten longest (0 = not there).
export function jogged({ purse, seconds, metres, ms, bag, last, found, toys, herbs }) {
  const before = S.focus, place = timed(RUN, ms > 0 ? { ms, m: Math.floor(metres) } : null);
  S.focus = clampFocus(S.focus + jogFocus(seconds));
  S.purse += purse;
  S.jogs++;
  S.jogBest = Math.max(S.jogBest, Math.floor(metres));
  S.jogTotal = (S.jogTotal || 0) + Math.max(0, metres);
  if (!Array.isArray(S.statues)) S.statues = [];
  for (const id of found || []) if (!S.statues.includes(id)) S.statues.push(id);
  for (const id of toys || []) if (!S.plushies.includes(id)) S.plushies.push(id);
  for (const id of herbs || []) if (!S.herbs.includes(id)) S.herbs.push(id);
  if (Array.isArray(bag)) { S.jogBag = bag; S.jogLast = last || null; }
  save(); emit('gain');
  return { focus: S.focus - before, place };
}

// A puzzle board finished: it is counted for her journal, a quiet game clears her head a little, and the
// friends of the Foundation give for it, with a fee for her own time (boardGift, boardFee in sim/economy.js). Answers what it brought.
// run: { ms, hints, no } when the whole board was timed; place is then where it stands among the ten best, 0 = not there.
export function clearedBoard(game, level, run = null) {
  const key = `${game}:${level}`, before = S.focus, coins = boardGift(S.levels, game, level), purse = boardFee(stagesBuilt(S.levels), titlesEarned(S.levels, S.known).length, game, level);
  const place = timed(key, run);
  S.cleared = { ...S.cleared, [key]: (S.cleared[key] || 0) + 1 };
  S.focus = clampFocus(S.focus + boardFocus(game, level));
  S.coins += coins; S.purse += purse;
  save(); emit('game'); emit('gain');
  return { focus: S.focus - before, coins, purse, place };
}
export const boardsCleared = (game, level) => (level ? S.cleared[`${game}:${level}`] || 0 : Object.entries(S.cleared).reduce((a, [k, n]) => a + (k.startsWith(game + ':') ? n : 0), 0));

// The Foundation builds the next level of a pillar and stands it on a plot (the
// one asked for, or the free one nearest her house). Tells listeners 'title' when
// it brings one, 'rank' when her reach grows, otherwise 'upgrade'.
export function upgrade(id, lot) {
  const lv = S.levels[id];
  const cost = levelCost(id, lv);
  if (lv === undefined || lv >= MAX_LEVEL || S.coins < cost) return false;
  if (!(lot >= 0 && lot < LOTS && S.lots[lot] === null)) lot = S.lots.indexOf(null);
  if (lot < 0) return false;
  const before = rankOf(stagesBuilt(S.levels)).ix, titles = titlesEarned(S.levels, S.known).length;
  S.coins -= cost;
  S.levels[id] = lv + 1;
  if (S.boon && S.boon.id === id) S.boon = null;
  S.lots[lot] = id + ':' + (lv + 1);
  S.bought = { ...S.bought, [S.lots[lot]]: Date.now() };
  S.fresh = lot;
  save();
  emit('upgrade');
  if (rankOf(stagesBuilt(S.levels)).ix > before) emit('rank');
  if (titlesEarned(S.levels, S.known).length > titles) emit('title');
  return true;
}

// Long press on the home screen: two plots change places (one may be empty).
export function swapLots(i, j) {
  if (i === j || !(i in S.lots) || !(j in S.lots)) return;
  [S.lots[i], S.lots[j]] = [S.lots[j], S.lots[i]];
  save(); emit('plots');
}

// What she wears, she pays for herself.
export function buyHair(h) {
  if (S.hairs.includes(h.id) || S.purse < h.price) return false;
  S.purse -= h.price; S.hairs.push(h.id); S.hair = h.id;
  save(); emit('wardrobe');
  return true;
}
export function wearHair(id) {
  if (!S.hairs.includes(id)) return;
  S.hair = id; save(); emit('wardrobe');
}

// Glasses and jewellery: bought at the jeweller's, one of each kind worn at a time. She puts on what she buys.
export function buyJewel(id) {
  const j = JEWEL[id]; if (!j || S.jewels.includes(id) || S.purse < j.price) return false;
  S.purse -= j.price; S.jewels.push(id); S.adorn = { ...S.adorn, [j.slot]: id };
  save(); emit('wardrobe');
  return true;
}
// She puts on one she has (id: null takes off what is there).
export function wearJewel(slot, id) {
  if (id && !(S.jewels.includes(id) && JEWEL[id].slot === slot)) return false;
  const { [slot]: was, ...rest } = S.adorn; S.adorn = id ? { ...rest, [slot]: id } : rest;
  save(); emit('wardrobe');
  return true;
}

// Her glasses, moved up or down her nose. She sees it while it happens, so nobody has to be told: it is only written down.
export function setPerch(id, v) {
  if (!S.jewels.includes(id)) return; const { [id]: was, ...rest } = S.perch, to = Math.round(Math.max(-1, Math.min(1, +v || 0)) * 100) / 100;
  S.perch = to ? { ...rest, [id]: to } : rest; save();
}

export function buyOutfit(o) {
  if (S.owned.includes(o.id) || S.purse < o.price) return false;
  S.purse -= o.price; S.owned.push(o.id); S.wear = o.id;
  for (const [part, c] of Object.entries(typeof o.dye === 'string' ? { '': o.dye } : o.dye || {})) if (HEX.test(c)) addColour(o.id + part, c);   // ordered in a colour of her own, or several by part; o.price then holds the tailor's share too
  save(); emit('wardrobe');
  return true;
}

// A new colour from the tailor joins the others, and she wears it.
function addColour(id, hex) {
  const c = hex.toLowerCase();
  S.colours = { ...S.colours, [id]: [...(S.colours[id] || []).filter(x => x !== c), c] };
  S.dyes = { ...S.dyes, [id]: c };
}
export const coloursOf = id => S.colours[id] || [];
// The tailor makes a new colour for something she owns. id: the outfit, or one of the other parts of a couture dress ('C021.shoes').
export function orderColour(id, hex, fee) {
  if (!S.owned.includes(dressOf(id)) || !HEX.test(hex) || coloursOf(id).includes(hex.toLowerCase()) || S.purse < fee) return false;
  S.purse -= fee; addColour(id, hex); S.wear = dressOf(id);
  save(); emit('wardrobe');
  return true;
}
// She puts it on in a colour she has (null: as it was made). Always free.
export function wearColour(id, hex) {
  const c = hex && hex.toLowerCase(); if (!S.owned.includes(dressOf(id)) || (c && !coloursOf(id).includes(c))) return false;
  const { [id]: was, ...rest } = S.dyes; S.dyes = c ? { ...rest, [id]: c } : rest; S.wear = dressOf(id);
  save(); emit('wardrobe');
  return true;
}
// She gives a colour away. The one it was made in is not in the list, so it can never go.
export function dropColour(id, hex) {
  const c = String(hex).toLowerCase(), l = coloursOf(id); if (!l.includes(c)) return false;
  const { [id]: a, ...rest } = S.colours, left = l.filter(x => x !== c); S.colours = left.length ? { ...rest, [id]: left } : rest;
  S.dropped = { ...S.dropped, [id]: [...(S.dropped[id] || []).filter(x => x !== c), c] };
  if ((S.dyes[id] || '').toLowerCase() === c) { const { [id]: b, ...others } = S.dyes; S.dyes = others; }
  save(); emit('wardrobe');
  return true;
}

export function wear(id) {
  if (!S.owned.includes(id)) return;
  S.wear = id; save(); emit('wardrobe');
}

// Titles she has earned and not heard of yet, the first one first. They do not always come in the order of the shelf.
export const newTitles = () => titlesEarned(S.levels, S.known).filter(t => !S.told.includes(t.at));
export const toldTitles = list => patch({ told: [...S.told, ...list.map(t => t.at)], titles: S.told.length + list.length });

export function patch(obj, what = 'patch') {
  Object.assign(S, obj); save(); emit(what);
}
