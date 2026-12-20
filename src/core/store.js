// One saved state, one place that changes it.
// Screens read `S`, call the actions below, and listen with `on()`.
import { PILLARS } from '../content/pillars.js';
import { upgradeCost, advance, rankOf, MAX_LEVEL, DAY_SECONDS, OFFLINE_CAP_DAYS } from '../sim/town.js';

const KEY = 'crx-save';
const VERSION = 2;

function fresh() {
  return {
    v: VERSION,
    coins: 60,
    health: 0,              // healthy years gained in total
    levels: Object.fromEntries(PILLARS.map(p => [p.id, 0])),
    mode: 0,                // practice level at the counter
    shifts: 0,
    caseIx: 0, caseReady: false, decided: {},   // committee
    owned: ['coat'], wear: 'coat',
    seenMeds: {}, lessons: {},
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
    S.coins += got.coins; S.health += got.health;
    away = { days: Math.floor(days), ...got };
  }
  save();
  return away;
}

export function save() {
  S.last = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ }
}

export function reset() {
  S = fresh();
  save();
  emit('reset');
}

export function tick(days) {
  const before = rankOf(S.health).ix;
  const got = advance(S.levels, days);
  S.coins += got.coins; S.health += got.health;
  emit(rankOf(S.health).ix > before ? 'rank' : 'tick');
}

export function gain({ coins = 0, health = 0 }) {
  const before = rankOf(S.health).ix;
  S.coins += coins; S.health += health;
  save();
  emit(rankOf(S.health).ix > before ? 'rank' : 'gain');
}

export function upgrade(id) {
  const lv = S.levels[id];
  const cost = upgradeCost(id, lv);
  if (lv >= MAX_LEVEL || S.coins < cost) return false;
  S.coins -= cost;
  S.levels[id] = lv + 1;
  if (id === 'committee' && lv === 0) S.caseReady = true;
  save();
  emit('upgrade');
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
