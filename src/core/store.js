// One saved state, one place that changes it.
// Screens read `S`, call the actions below, and listen with `on()`.
import { PILLARS, MAX_STAGE } from '../content/pillars.js';
import { FOCUS_START, FOCUS_PER_SHIFT, FOCUS_DECAY_PER_DAY, OFFLINE_DECAY_CAP, clampFocus, jogFocus } from '../sim/focus.js';
import { START_MONEY } from '../sim/economy.js';
import { stageCost, advance, rankOf, stagesBuilt, DAY_SECONDS, OFFLINE_CAP_DAYS } from '../sim/campus.js';

const KEY = 'crx-save-04';
const VERSION = 3;

function fresh() {
  return {
    v: VERSION,
    coins: START_MONEY,  // pounds sterling
    health: 0,              // healthy years gained in total (her impact score)
    focus: FOCUS_START,     // Ocha's own health, 0-100; jogging raises it
    jogBest: 0, jogs: 0,
    jogBag: [], jogLast: null, // landmarks still to come on the Thames jog, and the last one seen
    levels: Object.fromEntries(PILLARS.map(p => [p.id, 0])),
    mode: 0,                // how prescriptions read at the counter
    skin: 'macaron',        // the board's skin at the counter
    order: null,            // the current big-batch order: { cls, need, got, pay, buyer }
    fresh: null,            // the building just upgraded, for the campus animation
    shifts: 0,
    caseIx: 0, caseReady: false, decided: {},   // committee
    owned: ['coat'], wear: 'coat',
    seenMeds: {},
    intro: false,
    last: Date.now(),
  };
}

export let S = fresh();
const listeners = new Set();
export const on = fn => { listeners.add(fn); return () => listeners.delete(fn); };
const emit = what => listeners.forEach(fn => fn(what));

function migrate(raw) {
  if (!raw || typeof raw !== 'object') return fresh();
  const s = Object.assign(fresh(), raw);
  s.levels = Object.assign(fresh().levels, raw.levels || {});
  delete s.thames;   // v0.0.5 kept a place on a fixed route
  s.v = VERSION;
  return s;
}

// Returns what the town earned while the app was closed, if anything.
export function load(hotData) {
  try {
    const raw = hotData && hotData.S ? hotData.S : JSON.parse(localStorage.getItem(KEY) || 'null');
    if (raw) S = migrate(raw);
  } catch (e) { /* storage may be blocked; play on without a save */ }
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

export function gain({ coins = 0, health = 0 }) {
  S.coins += coins; S.health += health;
  save();
  emit('gain');
}

// A shift at the counter tires her a little.
export function tire(n = FOCUS_PER_SHIFT) {
  S.focus = clampFocus(S.focus - n);
  save(); emit('focus');
}

// A finished jog: coins picked up, and focus from the time she ran.
export function jogged({ coins, seconds, metres, bag, last }) {
  const before = S.focus;
  S.focus = clampFocus(S.focus + jogFocus(seconds));
  S.coins += coins;
  S.jogs++;
  S.jogBest = Math.max(S.jogBest, Math.floor(metres));
  if (Array.isArray(bag)) { S.jogBag = bag; S.jogLast = last || null; }
  save(); emit('gain');
  return S.focus - before;
}

export function upgrade(id) {
  const lv = S.levels[id];
  const cost = stageCost(id, lv);
  if (lv >= MAX_STAGE || S.coins < cost) return false;
  const before = rankOf(stagesBuilt(S.levels)).ix;
  S.coins -= cost;
  S.levels[id] = lv + 1;
  S.fresh = id;
  if (id === 'value' && lv === 0) S.caseReady = true;
  save();
  emit(rankOf(stagesBuilt(S.levels)).ix > before ? 'rank' : 'upgrade');
  return true;
}

export function buyOutfit(o) {
  if (S.owned.includes(o.id) || S.coins < o.price) return false;
  S.coins -= o.price; S.owned.push(o.id); S.wear = o.id;
  save(); emit('wardrobe');
  return true;
}

export function wear(id) {
  if (!S.owned.includes(id)) return;
  S.wear = id; save(); emit('wardrobe');
}

export function patch(obj, what = 'patch') {
  Object.assign(S, obj); save(); emit(what);
}
