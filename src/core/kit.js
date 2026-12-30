// Her private files (model, pictures, clips), for approved accounts only.
// They are in a Drive folder that is never shared. The server hands them out
// by name to a signed-in account its owner has ticked, checking the tick on
// every request. This file asks for them, keeps them on this phone after the
// first load, and removes them when the account signs out or loses the tick.
// It protects who receives the files; it cannot stop someone who has
// received them from keeping a copy.
import { ACC, signedIn, post, onAccount } from './account.js';

const NOTE = 'crx-kit';                 // { version, sizes, at } as last told by the server
// Three kits, each with its own note and its own store on this device: the light one everybody plays with, the dense one a laptop asks for,
// and the finest (ui/device.js says which one this device plays with, docs/laptop.md). era: raised when a store is emptied by hand. They never share a store, so nothing that looks after one can touch another.
const LIGHT = { era: 0, which: 'kit', note: NOTE, store: 'her-kit-', memory: new Map() }, DENSE = { era: 0, which: 'hd', note: NOTE + '-hd', store: 'her-hd-', memory: new Map() },
  FINEST = { era: 0, which: 'max', note: NOTE + '-max', store: 'her-max-', memory: new Map() }, KITS = [LIGHT, DENSE, FINEST];
const CACHE = (k, v) => k.store + v;      // Cache Storage, one per kit version
const PATH = '/__her/';                 // names inside that cache (never fetched from the network)
// (memory: where Cache Storage is not available)

export const kitAllowed = () => signedIn() && !!ACC.user.approved;

const note = k => { try { return JSON.parse(localStorage.getItem(k.note) || 'null'); } catch (e) { return null; } };
const hasCaches = () => typeof caches !== 'undefined';

export async function forgetKit() {
  for (const k of KITS) { k.memory.clear(); try { localStorage.removeItem(k.note); } catch (e) { /* fine */ } }
  if (!hasCaches()) return;
  try { for (const k of await caches.keys()) if (KITS.some(x => k.startsWith(x.store))) await caches.delete(k); } catch (e) { /* fine */ }
}

// What one of the sets weighs and how much of it is on this device already, in bytes; null when nobody can say. Nothing is fetched but the list.
export async function kitHolds(which) {
  const k = KITS.find(x => x.which === which), old = note(k); if (!k) return null; let of = 0, here = 0; const sum = o => Object.values(o || {}).reduce((a, n) => a + (+n || 0), 0);
  if (old) { of = sum(old.sizes); for (const n of Object.keys(old.sizes || {})) if (k.memory.has(n)) here += +old.sizes[n] || 0;
    if (hasCaches()) try { for (const r of await (await caches.open(CACHE(k, old.version))).keys()) here += +old.sizes[decodeURIComponent(r.url.split(PATH)[1] || '')] || 0; } catch (e) { /* none here */ } }
  if (kitAllowed()) try { const now = await post('kitInfo', ACC.token, ...(k === LIGHT ? [] : [which])); if (k === LIGHT || now.which === which) of = sum(now.files) || of; } catch (e) { /* no signal: what was told last */ }
  return of ? { of, here: Math.min(here, of) } : null;
}
// Takes one of the two heavy sets off this device. The light one stays, and so does everything that is not a file of hers: a save is nowhere near this.
export async function clearKit(which) {
  const k = KITS.find(x => x.which === which); if (!k || k === LIGHT) return false;
  k.era++; k.memory.clear(); try { localStorage.removeItem(k.note); } catch (e) { /* fine */ }
  if (hasCaches()) for (const c of await caches.keys()) if (c.startsWith(k.store)) await caches.delete(c);
  return true;
}

function bytes(b64) {
  const bin = atob(b64), out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
const TYPES = { glb: 'model/gltf-binary', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', json: 'application/json', js: 'text/javascript' };
const typeOf = name => TYPES[name.split('.').pop().toLowerCase()] || 'application/octet-stream';

async function kept(k, version, name) {
  if (k.memory.has(name)) return k.memory.get(name);
  if (!hasCaches()) return null;
  try { const hit = await (await caches.open(CACHE(k, version))).match(PATH + encodeURIComponent(name)); return hit ? await hit.blob() : null; } catch (e) { return null; }
}
async function keep(k, version, name, blob) {
  if (!hasCaches()) { k.memory.set(name, blob); return; }
  try { await (await caches.open(CACHE(k, version))).put(PATH + encodeURIComponent(name), new Response(blob, { headers: { 'Content-Type': blob.type } })); }
  catch (e) { k.memory.set(name, blob); }
}

// The files that are the same in both kits: same size, and not replaced since. A server that
// does not tell when a file was replaced (`at`) gives no way to know, so then none are.
export function unchanged(old, now) {
  if (!old || !old.at || !old.sizes || !now.at) return [];
  return Object.keys(now.sizes).filter(n => now.at[n] && old.at[n] === now.at[n] && old.sizes[n] === now.sizes[n]);
}
// A newer kit: what did not change moves over to it, the rest is dropped and asked for again.
async function moveOn(k, old, now) {
  const same = new Set(unchanged(old, now));
  for (const n of [...k.memory.keys()]) if (!same.has(n)) k.memory.delete(n);
  if (!hasCaches()) return;
  try {
    if (same.size) {
      const from = await caches.open(CACHE(k, old.version)), to = await caches.open(CACHE(k, now.version));
      for (const n of same) { const at = PATH + encodeURIComponent(n), hit = await from.match(at); if (hit) await to.put(at, hit); }
    }
    for (const c of await caches.keys()) if (c.startsWith(k.store) && c !== CACHE(k, now.version)) await caches.delete(c);
  } catch (e) { /* what did not move is asked for again */ }
}

// Opens the kit for this account. Resolves to null when the account may not have it
// (or the server has none); otherwise to { version, has(name), url(name) }.
// openDenseKit() is the same for the dense files: null too when there are none, or when the server is one that does not know of them yet.
export const openPrivateKit = () => openKept(LIGHT);
export const openDenseKit = () => openKept(DENSE);
export const openFinestKit = () => openKept(FINEST);
async function openKept(k) {
  if (!kitAllowed()) return null;
  const era = k.era, put = (name, blob) => (k.era === era ? keep(k, info.version, name, blob) : null);      // a parcel still on its way when the set is cleared is not kept
  let info = note(k); const more = k === LIGHT ? [] : [k.which];
  try {
    const fresh = await post('kitInfo', ACC.token, ...more);
    if (k !== LIGHT && fresh.which !== k.which) return null;      // an older server answers with the light kit
    const now = { version: fresh.version, sizes: fresh.files, at: fresh.at };
    if (info && info.version !== now.version) await moveOn(k, info, now);
    info = now;
    try { localStorage.setItem(k.note, JSON.stringify(info)); } catch (e) { /* fine */ }
  } catch (e) {
    // A clear no from the server removes what this phone holds. With no signal, what is kept still works.
    if (e.code === 'NOT_APPROVED' || e.code === 'SIGNED_OUT') { await forgetKit(); return null; }
    if (!info) return null;
  }
  if (!info.sizes || !Object.keys(info.sizes).length) return null;

  // Files asked for in the same moment travel in one request.
  let waiting = new Map(), timer = 0;
  async function flush() {
    const batch = waiting; waiting = new Map(); timer = 0;
    let names = [...batch.keys()];
    try {
      while (names.length) {
        const got = await post('kitFiles', ACC.token, names, ...more);
        for (const [name, f] of Object.entries(got.files || {})) {
          const w = batch.get(name); if (!w) continue;
          if (!f) { w.no(new Error('not in the kit: ' + name)); continue; }
          const blob = new Blob([bytes(f.b64)], { type: typeOf(name) });
          await put(name, blob); w.ok(blob);
        }
        const left = (got.left || []).filter(n => batch.has(n));
        if (left.length >= names.length) throw new Error('the server sent nothing');
        names = left;
      }
    } catch (e) { for (const n of names) batch.get(n).no(e); }
  }
  const fetching = new Map();
  function blobOf(name) {
    if (!fetching.has(name)) {
      fetching.set(name, kept(k, info.version, name).then(hit => hit || new Promise((ok, no) => {
        waiting.set(name, { ok, no });
        timer ||= setTimeout(flush, 30);
      })).catch(e => { fetching.delete(name); throw e; }));
    }
    return fetching.get(name);
  }
  return {
    version: info.version, which: k.which,
    kept: async name => !!(await kept(k, info.version, name)),
    has: name => Object.prototype.hasOwnProperty.call(info.sizes, name),
    // A short-lived address for a loader. The picture or model is read from it once.
    async url(name) {
      const u = URL.createObjectURL(await blobOf(name));
      setTimeout(() => URL.revokeObjectURL(u), 120000);
      return u;
    },
    // Files onto this phone: those `want(name)` says yes to. What is already kept is not asked for again.
    // onProgress(doneBytes, totalBytes). lanes: how many requests travel at a time. before(): awaited ahead of each parcel.
    async load(want = () => true, onProgress = () => {}, lanes = 3, before = null) {
      const size = n => +info.sizes[n] || 0, names = Object.keys(info.sizes).filter(want);
      const total = names.reduce((a, n) => a + size(n), 0);
      let done = 0; const lack = [];
      for (const n of names) { if (await kept(k, info.version, n)) done += size(n); else lack.push(n); }
      onProgress(done, total);
      // parcels of about 2 MB: small enough for one answer, large enough to keep the round trips few
      const parcels = []; let cur = [], w = 0;
      for (const n of lack) { if (cur.length && (w + size(n) > 2e6 || cur.length >= 12)) { parcels.push(cur); cur = []; w = 0; } cur.push(n); w += size(n); }
      if (cur.length) parcels.push(cur);
      const one = async parcel => {
        let ask = parcel, tries = 0;
        while (ask.length) {
          let got;
          try { got = await post('kitFiles', ACC.token, ask, ...more); }
          catch (e) { if (e.code === 'NOT_APPROVED' || e.code === 'SIGNED_OUT' || ++tries > 2) throw e; continue; }
          for (const [name, f] of Object.entries(got.files || {})) {
            if (!f) continue;
            await put(name, new Blob([bytes(f.b64)], { type: typeOf(name) }));
            done += size(name); onProgress(done, total);
          }
          const left = (got.left || []).filter(n => ask.includes(n));
          if (left.length >= ask.length) throw new Error('The server sent nothing. Try again.');
          ask = left;
        }
      };
      let next = 0;
      const lane = async () => { while (next < parcels.length) { if (before) await before(); if (next < parcels.length) await one(parcels[next++]); } };
      await Promise.all(Array.from({ length: lanes }, lane));
      onProgress(total, total);
    },
  };
}

// Sign-out, or the tick taken away: nothing of hers stays on this phone.
export function watchKit() {
  onAccount(what => { if (what === 'user' && !kitAllowed()) forgetKit(); });
}
