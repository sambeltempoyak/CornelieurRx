/* Save state: one plain object, versioned, migrated on load.
   Two ledgers on purpose:
     purse  = her own pay (wardrobe)          — earned at the counter and on runs
     fund   = the town health fund (campus)   — capitation, savings, case outcomes
   so a fur coat never competes with flu jabs. */
import { MEDICINES } from '../data/content.js';
import { PILLARS } from '../data/pillars.js';
import { CANDIDATES } from '../data/committee.js';

export const SAVE_KEY = 'crx-save';
export const VERSION = 2;
const DRAFT_KEY = 'crx-draft-0.1';

export function defaultState(now = Date.now()) {
  return {
    v: VERSION,
    purse: 0, fund: 200, health: 0,
    day: 0, year: 0, shifts: 0,
    tier: 0,
    levels: Object.fromEntries(PILLARS.map(p => [p.id, 0])),
    meds: Object.fromEntries(MEDICINES.map(m => [m.id, { stock: 1, generics: m.generics, listed: m.listed, approved: !m.pipeline, short: 0 }])),
    pipeline: Object.fromEntries(CANDIDATES.map(c => [c.id, { phase: 0, running: false, fails: 0, done: false }])),
    flags: {},
    queue: [], cardIdx: 0, caseDay: 0, cases: 0,
    goalsDone: {}, intro: false,
    yr: { shortDays: 0, recalls: 0, treated: 0, hazOk: 0, hazHit: 0, cases: 0, best: 0, spent: 0, brandCost: 0 },
    log: [],
    owned: ['coat'], wear: 'coat',
    seen: {}, facts: {},
    last: now,
  };
}

/* Fill in anything a newer version added, so old saves never crash. */
export function normalise(S, now = Date.now()) {
  const d = defaultState(now);
  const out = Object.assign({}, d, S);
  out.levels = Object.assign({}, d.levels, S.levels);
  out.meds = Object.assign({}, d.meds);
  for (const id in d.meds) out.meds[id] = Object.assign({}, d.meds[id], S.meds?.[id]);
  out.pipeline = Object.assign({}, d.pipeline);
  for (const id in d.pipeline) out.pipeline[id] = Object.assign({}, d.pipeline[id], S.pipeline?.[id]);
  out.flags = Object.assign({}, S.flags);
  out.goalsDone = Object.assign({}, S.goalsDone);
  out.yr = Object.assign({}, d.yr, S.yr);
  out.v = VERSION;
  return out;
}

/* Draft 0.1 had one purse and different pillars. Keep what she earned and
   owns; the old campus levels do not map onto the new pillars, so the
   campus starts fresh with a fund grant worth the old spend. */
export function fromDraft01(old, now = Date.now()) {
  const S = defaultState(now);
  S.purse = Math.floor(old.coins || 0);
  S.owned = Array.isArray(old.owned) ? old.owned : S.owned;
  S.wear = old.wear || S.wear;
  S.seen = old.seen || {};
  S.facts = old.facts || {};
  S.tier = Math.min(3, old.tier || 0);
  S.shifts = old.shifts || 0;
  const oldLevels = Object.values(old.levels || {}).reduce((s, x) => s + (x || 0), 0);
  S.fund += oldLevels * 60;
  return S;
}

export function load(storage, now = Date.now()) {
  try {
    const raw = storage.getItem(SAVE_KEY);
    if (raw) return normalise(JSON.parse(raw), now);
    const draft = storage.getItem(DRAFT_KEY);
    if (draft) return fromDraft01(JSON.parse(draft), now);
  } catch (e) { /* corrupt save: start fresh */ }
  return defaultState(now);
}

export function save(storage, S, now = Date.now()) {
  S.last = now;
  try { storage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* private mode */ }
}
