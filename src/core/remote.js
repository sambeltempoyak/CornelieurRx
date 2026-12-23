// Live content from the game server (Apps Script reading the content sheet).
//
// Rule for a phone on a weak signal: the game never waits for the network.
//  - At start it applies the last content it saved on this phone (instant).
//  - Then, in the background, it asks the server once: "I have version X".
//    The server answers "same" (a few bytes) or sends the new bundle.
//  - A new bundle is saved and used from the next time the game opens, so a
//    shift in progress never loses the medicine it is filling.
// Anything that fails validation is ignored and the bundled content stays.
import { CFG } from './config.js';
import { CLASS, MEDS, MED, NAMES } from '../content/formulary.js';
import { CASES } from '../content/cases.js';
import { LINES } from '../content/lines.js';
import { useText } from '../content/text.js';

const KEY = 'crx-content';
export const LIVE = { version: 'bundled', built: null, applied: false, assets: {}, strings: {}, error: '' };

const str = v => (v == null ? '' : String(v)).trim();
const num = (v, d = 0) => (Number.isFinite(+v) && str(v) !== '' ? +v : d);

// Pure: turns a server bundle into game shapes, or null parts when they do not pass.
export function normaliseContent(raw, classIds = Object.keys(CLASS)) {
  if (!raw || typeof raw !== 'object') return null;
  const out = { version: str(raw.version) || 'unknown', built: raw.built || null, medicines: null, patients: null, cases: null, lines: null, text: null, strings: {}, assets: {} };

  if (Array.isArray(raw.medicines)) {
    const seen = new Set();
    const meds = raw.medicines.map(r => ({
      id: str(r.id), cls: str(r.cls).toUpperCase(), name: str(r.name), tier: Math.max(0, Math.min(9, Math.round(num(r.tier)))),
      use: str(r.use), why: str(r.why), atc: str(r.atc), reviewed: r.reviewed === true || str(r.reviewed).toLowerCase() === 'true',
    })).filter(m => m.id && m.name && m.use && classIds.includes(m.cls) && !seen.has(m.id) && seen.add(m.id));
    // Every starting class needs something to ask for on day one.
    const starters = ['A', 'C', 'J', 'N', 'R'].filter(c => classIds.includes(c));
    const ok = starters.every(c => meds.some(m => m.cls === c && m.tier === 0));
    out.medicines = ok && meds.length >= 10 ? meds : null;
  }
  if (Array.isArray(raw.patients)) {
    const names = [...new Set(raw.patients.map(p => str(typeof p === 'object' ? p && p.name : p)).filter(Boolean))];
    out.patients = names.length >= 5 ? names : null;
  }
  if (Array.isArray(raw.cases)) {
    const cases = raw.cases.map(c => ({
      id: str(c.id), pillar: str(c.pillar), kind: str(c.kind), status: str(c.status), title: str(c.title), method: str(c.method), ask: str(c.ask), learn: str(c.learn), real: str(c.real), src: str(c.src) || undefined,
      best: c.best === null || str(c.best) === '' ? null : Math.round(num(c.best, -1)),
      options: (Array.isArray(c.options) ? c.options : []).map(o => ({ label: str(o.label), detail: str(o.detail), cost: num(o.cost), hy: num(o.hy), note: str(o.note) })).filter(o => o.label),
    })).filter(c => c.id && c.title && c.ask && !/^(draft|cut|drop)/i.test(c.status) && c.options.length >= 2 && (c.best === null || (c.best >= 0 && c.best < c.options.length)));
    out.cases = cases.length ? cases : null;
  }
  // her lines on the home screen: live rows only, and facts only once checked
  if (Array.isArray(raw.lines)) {
    const yes = v => v === true || str(v).toLowerCase() === 'true';
    const lines = raw.lines.map(l => ({ id: str(l.id), kind: str(l.kind) || 'cheer', text: str(l.text), mood: str(l.mood), when: str(l.when) || 'any', src: str(l.src),
      checked: yes(l.checked) || str(l.checked) === '', status: str(l.status) || 'live', minLevel: num(l.min_level), pillar: str(l.pillar) || undefined }))
      .filter(l => l.id && l.text && l.text.length <= 140 && l.status === 'live');
    out.lines = lines.length >= 10 ? lines : null;
  }
  // storylines, conditions and clients go to the match-3 text as they are; it checks them itself
  const text = {};
  for (const k of ['storylines', 'conditions', 'clients']) if (Array.isArray(raw[k]) && raw[k].length) text[k] = raw[k];
  if (Object.keys(text).length) out.text = text;
  if (raw.strings && typeof raw.strings === 'object') for (const [k, v] of Object.entries(raw.strings)) out.strings[str(k)] = str(v);
  if (raw.assets && typeof raw.assets === 'object') out.assets = raw.assets;
  return out;
}

function apply(c) {
  if (c.medicines) {
    MEDS.splice(0, MEDS.length, ...c.medicines);
    for (const k of Object.keys(MED)) delete MED[k];
    for (const m of MEDS) MED[m.id] = m;
  }
  if (c.patients) NAMES.splice(0, NAMES.length, ...c.patients);
  // the sheet can reword a dilemma or add one; those it does not list stay as they are in the code
  if (c.cases) for (const x of c.cases) { const i = CASES.findIndex(y => y.id === x.id); if (i >= 0) CASES[i] = { ...CASES[i], ...x }; else CASES.push(x); }
  if (c.lines) LINES.splice(0, LINES.length, ...c.lines);
  if (c.text) { try { useText(c.text); } catch (e) { LIVE.error = 'text tabs unreadable'; } }
  Object.assign(LIVE, { version: c.version, built: c.built, applied: true, strings: c.strings, assets: c.assets });
}

// Call once, before the screens are built. Synchronous: uses only what this phone already has.
export function bootContent() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    const c = raw && normaliseContent(raw);
    if (c) apply(c);
  } catch (e) { LIVE.error = 'saved content unreadable'; }
  return LIVE;
}

async function call(params, ms = 9000) {
  const url = new URL(CFG.api);
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    const res = await fetch(url, { signal: ctl.signal, redirect: 'follow' });
    if (!res.ok) throw new Error('server said ' + res.status);
    const body = await res.json();
    if (body && body.ok === false) throw new Error(body.error || 'server error');
    return body;
  } finally { clearTimeout(t); }
}

export const ping = () => call({ action: 'ping' }, 8000);

// Background check. Resolves to { updated, version } or { error }.
export async function refreshContent() {
  if (!CFG.api || (typeof navigator !== 'undefined' && navigator.onLine === false)) return { updated: false };
  try {
    const params = { action: 'content', have: LIVE.version };
    if (CFG.draftKey) Object.assign(params, { channel: 'draft', key: CFG.draftKey });
    const body = await call(params);
    if (body.same) return { updated: false, version: LIVE.version };
    const c = normaliseContent(body.content);
    if (!c) return { error: 'the server sent content the game could not read' };
    localStorage.setItem(KEY, JSON.stringify(body.content));
    return { updated: c.version !== LIVE.version, version: c.version };
  } catch (e) {
    LIVE.error = e.name === 'AbortError' ? 'server too slow' : e.message;
    return { error: LIVE.error };
  }
}

export function forgetContent() { try { localStorage.removeItem(KEY); } catch (e) { /* fine */ } }

// A game-ready file by its row id (G101, H012...), from the release manifest.
// Heavy files are served from the game's own site, not from Drive.
export const assetUrl = id => (LIVE.assets && LIVE.assets[id] && LIVE.assets[id].url) || null;
