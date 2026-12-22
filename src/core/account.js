// Accounts and cloud saves, on the game server (Apps Script doPost).
// People sign in with Google: the game hands Google's signed ID token to the
// server, the server checks it with Google and answers with a session key.
// No password exists. New accounts are players; the game's owner ticks
// `approved` for people he knows. Guests play on this phone only.
//
// Saving: the phone always saves locally first. When signed in, the game
// also sends the save to the server a little after anything changes, and at
// once when a shift closes. On opening, if another device saved more
// recently and this phone has nothing unsent, the cloud save is taken.
import { CFG } from './config.js';
import { S, on, replaceState } from './store.js';
import { rankOf, stagesBuilt } from '../sim/campus.js';

const KEY = 'crx-account';
export const ACC = { token: '', user: null, syncedAt: null, dirty: false, busy: false, error: '' };
const listeners = new Set();
export const onAccount = fn => { listeners.add(fn); return () => listeners.delete(fn); };
const emit = (what, data) => listeners.forEach(fn => { try { fn(what, data); } catch (e) { /* a screen's problem */ } });

function keep() {
  try { localStorage.setItem(KEY, JSON.stringify({ token: ACC.token, user: ACC.user, syncedAt: ACC.syncedAt, dirty: ACC.dirty })); } catch (e) { /* fine */ }
}
function restore() {
  try { Object.assign(ACC, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* fine */ }
}

export class ServerError extends Error { constructor(code, msg) { super(msg); this.code = code; } }

export async function post(fn, ...args) {
  if (!CFG.api) throw new ServerError('NO_SERVER', 'The game server is not set yet (Ocha > Settings > Game server).');
  if (navigator.onLine === false) throw new ServerError('OFFLINE', 'No connection. Your game is safe on this phone.');
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 25000);
  try {
    // text/plain keeps this a "simple" request, so the browser sends no preflight Apps Script cannot answer.
    const res = await fetch(CFG.api, { method: 'POST', body: JSON.stringify({ fn, args }), headers: { 'Content-Type': 'text/plain;charset=utf-8' }, signal: ctl.signal, redirect: 'follow' });
    const body = await res.json();
    if (!body.ok) throw new ServerError(body.code || 'SERVER', body.error || 'The server said no.');
    return body.result;
  } catch (e) {
    if (e instanceof ServerError) throw e;
    throw new ServerError('NETWORK', e.name === 'AbortError' ? 'The server took too long. Try again.' : 'Could not reach the server.');
  } finally { clearTimeout(t); }
}

export const signedIn = () => !!(ACC.token && ACC.user);

function stats() {
  return { hy: S.health, stages: stagesBuilt(S.levels), rank: rankOf(stagesBuilt(S.levels)).name, shifts: S.shifts };
}
// What a save says about itself, for choosing between two.
export function describe(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const levels = raw.levels || {};
  return { shifts: raw.shifts || 0, stages: Object.values(levels).reduce((a, b) => a + (+b || 0), 0), last: raw.last || 0 };
}
const isFresh = () => S.shifts === 0 && stagesBuilt(S.levels) === 0;

function signedInAs(result) {
  Object.assign(ACC, { token: result.token, user: result.user, error: '' });
  keep(); emit('user');
}

// credential: the ID token Google's button hands over.
export async function googleSignIn(credential) {
  signedInAs(await post('google', credential));
  return firstSync();
}
export async function logout() {
  try { await push(); } catch (e) { /* keep going */ }
  try { await post('logout', ACC.token); } catch (e) { /* the token dies on its own */ }
  Object.assign(ACC, { token: '', user: null, syncedAt: null, dirty: false });
  keep(); emit('user');
}

// Ask the server who this session is (the owner's tick may have changed). A dead session signs this phone out.
export async function refreshMe() {
  if (!signedIn()) return null;
  try {
    const me = await post('me', ACC.token);
    if (me && me.name) { ACC.user = me; keep(); emit('user'); }
    return ACC.user;
  } catch (e) {
    if (e.code === 'SIGNED_OUT') { Object.assign(ACC, { token: '', user: null }); keep(); emit('user'); }
    throw e;
  }
}

// After signing in. Returns { choice } when both sides have a real game and the player must pick.
async function firstSync() {
  const got = await post('loadSave', ACC.token);
  const cloud = got.save ? JSON.parse(got.save) : null;
  ACC.syncedAt = got.savedAt; keep();
  if (!cloud || !describe(cloud) || (describe(cloud).shifts === 0 && describe(cloud).stages === 0)) { await push(true); return { done: 'uploaded' }; }
  if (isFresh()) { take(cloud, got.savedAt); return { done: 'downloaded' }; }
  return { choice: { cloud: describe(cloud), phone: describe(S), cloudRaw: cloud, savedAt: got.savedAt } };
}
export function take(cloud, savedAt) {
  replaceState(cloud);
  Object.assign(ACC, { syncedAt: savedAt, dirty: false }); keep(); emit('synced');
}

// force: replace the cloud save even if another device saved since (the player chose this phone's game).
export async function push(force = false) {
  if (!signedIn() || ACC.busy || (!ACC.dirty && !force)) return;
  ACC.busy = true;
  try {
    const r = await post('putSave', ACC.token, JSON.stringify(S), stats(), ACC.syncedAt, force);
    Object.assign(ACC, { syncedAt: r.savedAt, dirty: false, error: '' }); keep(); emit('synced');
  } catch (e) {
    ACC.error = e.message;
    if (e.code === 'CONFLICT') {
      ACC.busy = false;
      const got = await post('loadSave', ACC.token).catch(() => null);
      const cloud = got && got.save ? JSON.parse(got.save) : null;
      if (cloud) emit('choice', { cloud: describe(cloud), phone: describe(S), cloudRaw: cloud, savedAt: got.savedAt });
    }
    if (e.code === 'SIGNED_OUT') { Object.assign(ACC, { token: '', user: null }); keep(); emit('user'); }
    throw e;
  } finally { ACC.busy = false; }
}

let timer = 0;
function soon(ms) { clearTimeout(timer); timer = setTimeout(() => push().catch(() => { /* retried on the next change */ }), ms); }

// On opening: refresh who we are (approval may have changed) and take a newer cloud save if safe.
async function onOpen() {
  if (!signedIn()) return;
  try {
    const me = await post('me', ACC.token);
    if (!me || !me.name) return;
    ACC.user = me; keep(); emit('user');
    if (me.savedAt && me.savedAt !== ACC.syncedAt) {
      if (!ACC.dirty) {
        const got = await post('loadSave', ACC.token);
        if (got.save) { take(JSON.parse(got.save), got.savedAt); emit('pulled'); }
      } else {
        const got = await post('loadSave', ACC.token);
        const cloud = got.save ? JSON.parse(got.save) : null;
        if (cloud) emit('choice', { cloud: describe(cloud), phone: describe(S), cloudRaw: cloud, savedAt: got.savedAt });
      }
    } else if (ACC.dirty) soon(3000);
  } catch (e) {
    ACC.error = e.message;
    if (e.code === 'SIGNED_OUT') { Object.assign(ACC, { token: '', user: null }); keep(); emit('user'); }
  }
}

export function initAccount() {
  restore();
  on(what => {
    if (what === 'tick' || !signedIn()) return;
    ACC.dirty = true; keep();
    // A closed shift (gain), a building or a reset goes up quickly; small changes wait.
    soon(what === 'gain' || what === 'upgrade' || what === 'rank' ? 2500 : 20000);
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && ACC.dirty) push().catch(() => {}); });
  window.addEventListener('online', () => { if (ACC.dirty) soon(2000); });
  return onOpen;
}
