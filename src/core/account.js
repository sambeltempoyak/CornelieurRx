// Accounts and cloud saves, on the game server (Apps Script doPost).
// People sign in with Google: the game hands Google's signed ID token to the
// server, the server checks it with Google and answers with a session key.
// No password exists. New accounts are players; the game's owner ticks
// `approved` for people he knows. Guests play on this phone only.
//
// Saving is never the player's job. The phone keeps every change at once; the
// cloud gets it a few seconds after something is added, within a minute for
// small things, and when the game is put away (times: core/autosave.js, the
// whole plan: docs/autosave.md). If another phone went further, that game is
// taken; the player is asked only when each game has something the other lacks.
import { CFG } from './config.js';
import { S, VERSION, lost, migrate, on, replaceState, reset } from './store.js';
import { ledgerView } from './ledger.js';
import { AWAY, SMALL_WAIT, covers, planner, retryWait, waitFor } from './autosave.js';
import { rankOf, stagesBuilt } from '../sim/campus.js';
import { longest } from '../sim/times.js';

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

export const post = (fn, ...args) => send(fn, args);

// last: the page may be closing, so the browser is asked to finish the request without it.
async function send(fn, args, last = false) {
  if (!CFG.api) throw new ServerError('NO_SERVER', 'The game server is not set yet (Ocha > Settings > Game server).');
  if (navigator.onLine === false) throw new ServerError('OFFLINE', 'No connection. Your game is safe on this phone.');
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 25000);
  try {
    // text/plain keeps this a "simple" request, so the browser sends no preflight Apps Script cannot answer.
    const text = JSON.stringify({ fn, args });
    const res = await fetch(CFG.api, { method: 'POST', body: text, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, signal: ctl.signal, redirect: 'follow',
      keepalive: last && text.length < 30000 }); // browsers refuse a parting request over 64 KB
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
  return { shifts: raw.shifts || 0, stages: Object.values(levels).reduce((a, b) => a + (+b || 0), 0), coins: +raw.coins || 0, purse: +raw.purse || 0 };
}

// Whose game is on this phone. Another account signing in must not inherit it:
// the first one's game is put aside here and comes back with its owner.
// Answers whether the game now on this phone has changes its cloud save has not seen.
const OWNER = 'crx-save-owner', aside = who => 'crx-save-aside:' + who;
const whoIs = user => String((user && (user.email || user.name)) || '');
function changeHands(user) {
  const who = whoIs(user);
  let unsent = ACC.dirty;
  try {
    const was = localStorage.getItem(OWNER);
    if (was && was !== who) {
      localStorage.setItem(aside(was), JSON.stringify({ S, unsent }));
      const mine = JSON.parse(localStorage.getItem(aside(who)) || 'null');
      if (mine) replaceState(mine.S); else reset();
      unsent = !!(mine && mine.unsent);
      localStorage.removeItem(aside(who));
    }
    localStorage.setItem(OWNER, who);
  } catch (e) { /* no storage: nothing was kept from the other account either */ }
  return unsent;
}

function signedInAs(result) {
  const dirty = changeHands(result.user);
  Object.assign(ACC, { token: result.token, user: result.user, syncedAt: null, dirty, error: '' });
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
  Object.assign(ACC, { token: '', user: null, syncedAt: null }); // `dirty` stays true if that last save failed: the next sign-in sends it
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

// After signing in. Returns { choice } when both sides have something of their own and the player must pick.
async function firstSync() {
  const got = await post('loadSave', ACC.token);
  const r = await settle(got, ACC.dirty);
  return r === 'choice' ? { choice: asking } : { done: r === 'cloud' ? 'downloaded' : 'uploaded' };
}

// Two games, one account. The one that holds everything the other has wins by itself; when
// they are equal, `mine` says whether this phone has changes the cloud has not seen.
let asking = null; // the choice in front of the player; nothing goes up until it is made
async function settle(got, mine) {
  const cloud = got.save ? JSON.parse(got.save) : null;
  // A save from a newer game than this one: neither read nor overwritten here.
  if (cloud && +cloud.v > VERSION) throw new ServerError('OLD_GAME', 'Your game was saved by a newer version. Close this one and open it again to update.');
  // Compared as this game would open it: a save from before a field existed is given that field first.
  const theirs = cloud && migrate(cloud);
  // The time she played is no progress, so it decides nothing; but the game that goes on keeps the longer count of the two.
  const played = cloud ? longest(S.played, theirs.played) : S.played;
  if (!cloud || (mine && covers(S, theirs))) { S.played = played; await push(true); return 'phone'; }
  if (covers(theirs, S)) { take({ ...cloud, played, playedFrom: theirs.playedFrom }, got.savedAt); return 'cloud'; }
  if (covers(S, theirs)) { S.played = played; await push(true); return 'phone'; }
  asking = { cloud: describe(theirs), phone: describe(S), cloudRaw: cloud, savedAt: got.savedAt };
  return 'choice';
}
export function take(cloud, savedAt) {
  asking = null;
  replaceState(cloud);
  clock.stop();
  Object.assign(ACC, { syncedAt: savedAt, dirty: false }); keep(); emit('synced');
}

let changes = 0, tries = 0, flying = null;
const clock = planner(() => push().catch(() => { /* planned again below */ }));

// force: replace the cloud save even if another device saved since (this phone's game was chosen).
// last: the game is being put away.
export function push(force = false, last = false) {
  if (flying) return flying;
  if (!signedIn() || (!force && (asking || !ACC.dirty))) return Promise.resolve();
  flying = upload(force, last).finally(() => { flying = null; ACC.busy = false; });
  return flying;
}
async function upload(force, last) {
  const upTo = changes;
  let wait = SMALL_WAIT;
  clock.stop(); clock.sent(); ACC.busy = true;
  try {
    const r = await send('putSave', [ACC.token, JSON.stringify(S), stats(), ACC.syncedAt, force, ledgerView(S, document.documentElement.dataset.ver)], last);
    asking = null; tries = 0;
    Object.assign(ACC, { syncedAt: r.savedAt, dirty: changes !== upTo, error: '' }); keep(); emit('synced');
  } catch (e) {
    ACC.error = e.message;
    wait = retryWait(++tries);
    if (e.code === 'SIGNED_OUT') { Object.assign(ACC, { token: '', user: null }); keep(); emit('user'); }
    if (e.code !== 'CONFLICT') throw e;
    // Settled after this upload is over, because settling may upload again.
    setTimeout(() => meet().catch(err => { ACC.error = err.message; }), 0);
  } finally {
    if (signedIn() && ACC.dirty && !asking) clock.plan(wait);
  }
}

// Everything is up when this returns, or it throws: for the "Save now" button.
export async function saveNow() {
  if (flying) await flying.catch(() => {});
  await push();
  if (asking) throw new ServerError('CONFLICT', 'Choose which game to keep first.');
  if (ACC.dirty) throw new ServerError('NETWORK', ACC.error || 'Not everything is up yet. It goes by itself in a moment.');
}

// Another device saved since this one last did: bring the two together.
async function meet() {
  if (asking) return;
  const r = await settle(await post('loadSave', ACC.token), ACC.dirty);
  if (r === 'cloud') emit('pulled');
  if (r === 'choice') emit('choice', asking);
}

// On opening, and on coming back after a while: refresh who we are (approval may have changed) and meet a newer cloud save.
async function look() {
  if (!signedIn() || asking) return;
  try {
    const me = await post('me', ACC.token);
    if (!me || !me.name) return;
    ACC.user = me; ACC.error = ''; keep(); emit('user');
    if (flying) await flying.catch(() => {});
    else if (me.savedAt && me.savedAt !== ACC.syncedAt) await meet();
    if (ACC.dirty) clock.plan(3000);
  } catch (e) {
    ACC.error = e.message;
    if (e.code === 'SIGNED_OUT') { Object.assign(ACC, { token: '', user: null }); keep(); emit('user'); }
  }
}

export function initAccount() {
  restore();
  // The game on this phone is gone but the sign-in is not: forget the last sync, so the cloud save is fetched and not overwritten.
  if (lost && signedIn()) { Object.assign(ACC, { syncedAt: null, dirty: false }); keep(); }
  try { if (signedIn() && !localStorage.getItem(OWNER)) localStorage.setItem(OWNER, whoIs(ACC.user)); } catch (e) { /* fine */ }
  on(what => {
    if (what === 'tick' || !signedIn()) return;
    changes++; ACC.dirty = true; keep();
    if (!asking) clock.plan(tries ? retryWait(tries) : waitFor(what));
  });
  let left = 0;
  const away = () => { left = left || Date.now(); if (ACC.dirty) push(false, true).catch(() => { /* it goes when the game is next open */ }); };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return away();
    const gone = left ? Date.now() - left : 0; left = 0;
    if (gone > AWAY) look(); else if (ACC.dirty) clock.plan(3000);
  });
  window.addEventListener('pagehide', away);
  window.addEventListener('online', () => { tries = 0; if (ACC.dirty) clock.plan(2000); });
  return look;
}
