// Where the game finds its server. Nothing here is hard-coded.
//
// The game asks, in this order, and keeps the first answer it finds:
//   1. the page address:  ...?api=<Apps Script /exec URL>   (also saved, so it is asked once)
//   2. this phone's saved setting (Ocha > Settings > Game server)
//   3. config.json next to index.html (one file, written at release)
// With no answer the game plays offline on the content bundled in src/content.
//
// Drive folder ids never reach the game. They live in the Apps Script's
// Script Properties, and the script hands the game only what it needs.
const KEY = 'crx-config';
const EXEC = /^https:\/\/script\.google(usercontent)?\.com\/macros\/s\/[\w-]+\/(exec|dev)(\?.*)?$/;

export const CFG = { api: '', source: 'none', draftKey: '', googleClientId: '' };

// The "sign in with Google" client. A public value: it names the app, it does not unlock anything.
export const validClientId = id => typeof id === 'string' && /^[\w-]+\.apps\.googleusercontent\.com$/.test(id.trim());

export const validApi = url => typeof url === 'string' && EXEC.test(url.trim());

function readSaved() {
  try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; }
}
export function saveConfig(patch) {
  const next = Object.assign(readSaved(), patch);
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch (e) { /* storage blocked */ }
  Object.assign(CFG, next, { source: next.api ? 'phone' : CFG.source });
}

// Resolves CFG. Never waits longer than `ms` for config.json, so a slow
// network cannot hold up the first screen.
export async function loadConfig(ms = 1500) {
  const q = new URLSearchParams(location.search);
  const fromUrl = q.get('api');
  if (fromUrl && validApi(fromUrl)) {
    saveConfig({ api: fromUrl.trim() });
    // Tidy the address bar so the long URL is not bookmarked or shared by accident.
    try { q.delete('api'); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash); } catch (e) { /* fine */ }
    CFG.source = 'link';
  }
  const saved = readSaved();
  if (saved.draftKey) CFG.draftKey = String(saved.draftKey);
  if (validClientId(saved.googleClientId)) CFG.googleClientId = saved.googleClientId.trim(); // last one seen, for a slow start
  const own = saved.api && validApi(saved.api);
  if (own) { CFG.api = saved.api.trim(); if (CFG.source === 'none') CFG.source = 'phone'; }
  // config.json is read even when this phone has its own server: the Google client comes only from it.
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), ms);
    const res = await fetch('config.json', { cache: 'no-cache', signal: ctl.signal });
    clearTimeout(t);
    if (res.ok) {
      const file = await res.json();
      if (!own && file && validApi(file.api)) Object.assign(CFG, { api: file.api.trim(), source: 'config.json' });
      if (file && validClientId(file.googleClientId) && file.googleClientId.trim() !== saved.googleClientId) {
        CFG.googleClientId = file.googleClientId.trim();
        try { localStorage.setItem(KEY, JSON.stringify(Object.assign(readSaved(), { googleClientId: CFG.googleClientId }))); } catch (e) { /* fine */ }
      }
    }
  } catch (e) { /* offline, or no config.json: play on bundled content */ }
  return CFG;
}

export function forgetServer() {
  try { localStorage.removeItem(KEY); } catch (e) { /* fine */ }
  Object.assign(CFG, { api: '', source: 'none', draftKey: '' });
}
