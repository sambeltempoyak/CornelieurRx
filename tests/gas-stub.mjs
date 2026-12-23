// A small stand-in for the Apps Script services, so apps-script/Code.gs can
// run under node exactly as written. Used by server.test.mjs and by
// tools/mock-server.mjs (a local game server for trying the sign-in flow).
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { createHash, randomUUID } from 'node:crypto';

class Sheet {
  constructor(name) { this.name = name; this.rows = []; }
  getLastRow() { return this.rows.length; }
  getLastColumn() { return this.rows.reduce((m, r) => Math.max(m, r.length), 0); }
  getMaxRows() { return Math.max(1000, this.rows.length); }
  getMaxColumns() { return this.wide || Math.max(26, this.getLastColumn()); } insertColumnsAfter(at, n) { this.wide = this.getMaxColumns() + n; }
  getName() { return this.name; } setName(n) { this.name = n; } setFrozenRows() {} insertRowsAfter() {} deleteRow(n) { this.rows.splice(n - 1, 1); }
  appendRow(r) { this.rows.push(r.slice()); }
  getDataRange() { return this.getRange(1, 1, Math.max(1, this.getLastRow()), Math.max(1, this.getLastColumn())); }
  getRange(r, c, nr = 1, nc = 1) {
    const sh = this, cell = (i, j) => { while (sh.rows.length < i) sh.rows.push([]); const row = sh.rows[i - 1]; while (row.length < j) row.push(''); return row; };
    const api = {
      getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => (sh.rows[r - 1 + i] || [])[c - 1 + j] ?? '')),
      setValues: v => { v.forEach((row, i) => row.forEach((x, j) => { cell(r + i, c + j)[c + j - 1] = x; })); return api; },
      setValue: v => { cell(r, c)[c - 1] = v; return api; },
      clearContent: () => { for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) if (sh.rows[r - 1 + i]) cell(r + i, c + j)[c + j - 1] = ''; return api; },
      setFontWeight: () => api, setNumberFormat: () => api, insertCheckboxes: () => api, clearDataValidations: () => api,
    };
    return api;
  }
}

export function makeServer({ props = {}, tokeninfo = () => ({ code: 400, body: '{}' }) } = {}) {
  const P = { ...props }, cache = new Map(), sheets = new Map(), files = new Map(), folders = new Map();
  const book = id => { if (!sheets.has(id)) sheets.set(id, { tabs: [new Sheet('Sheet1')] }); const b = sheets.get(id); return {
    getId: () => id, getUrl: () => 'sheet://' + id, getSheets: () => b.tabs,
    getSheetByName: n => b.tabs.find(t => t.name === n) || null,
    insertSheet: n => { const t = new Sheet(n); b.tabs.push(t); return t; }, deleteSheet: t => { b.tabs.splice(b.tabs.indexOf(t), 1); },
  }; };
  const iter = list => { let i = 0; return { hasNext: () => i < list.length, next: () => list[i++] }; };
  const file = f => ({
    getId: () => f.id, getName: () => f.name, getSize: () => f.data.length, getLastUpdated: () => new Date(f.at), moveTo: d => { f.parent = d.getId(); },
    setContent: t => { f.data = Buffer.from(t); f.at = Date.now(); },
    getBlob: () => ({ getDataAsString: () => f.data.toString('utf8'), getBytes: () => f.data, getContentType: () => f.type || '' }),
  });
  const folder = id => {
    if (!folders.has(id)) folders.set(id, { id, name: id, parent: null });
    return {
      getId: () => id,
      getFoldersByName: n => iter([...folders.values()].filter(d => d.parent === id && d.name === n).map(d => folder(d.id))),
      createFolder: n => { const nid = 'fd-' + randomUUID(); folders.set(nid, { id: nid, name: n, parent: id }); return folder(nid); },
      getFilesByName: n => iter([...files.values()].filter(f => f.parent === id && f.name === n).map(file)),
      getFiles: () => iter([...files.values()].filter(f => f.parent === id).map(file)),
      createFile: (n, t, type) => { const f = { id: 'fl-' + randomUUID(), name: n, parent: id, data: Buffer.isBuffer(t) ? t : Buffer.from(String(t)), type, at: Date.now() }; files.set(f.id, f); return file(f); },
    };
  };
  const ctx = {
    console, JSON, get Date() { return globalThis.Date; }, Math, String, Number, Array, Object, Error, RegExp, isNaN, encodeURIComponent,
    Logger: { log() {} },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => P[k] ?? null, setProperty: (k, v) => { P[k] = String(v); }, setProperties: o => Object.assign(P, o), getProperties: () => ({ ...P }) }) },
    CacheService: { getScriptCache: () => ({ get: k => cache.get(k) ?? null, put: (k, v) => cache.set(k, v), putAll: o => Object.entries(o).forEach(([k, v]) => cache.set(k, v)), getAll: ks => Object.fromEntries(ks.filter(k => cache.has(k)).map(k => [k, cache.get(k)])) }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    Session: { getEffectiveUser: () => ({ getEmail: () => P.__OWNER || '' }) },
    ScriptApp: { getProjectTriggers: () => [], newTrigger: () => ({}) },
    Utilities: {
      getUuid: randomUUID, sleep() {}, Charset: { UTF_8: 'utf8' }, DigestAlgorithm: { SHA_256: 'sha256' },
      computeDigest: (a, text) => [...createHash('sha256').update(String(text), 'utf8').digest()],
      base64Encode: b => Buffer.from(b).toString('base64'),
      formatDate: d => d.toISOString().replace(/[-:T]/g, '').slice(0, 14),
    },
    UrlFetchApp: { fetch: url => { const r = tokeninfo(url); return { getResponseCode: () => r.code, getContentText: () => r.body }; } },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: t => ({ text: t, setMimeType() { return this; } }) },
    SpreadsheetApp: { flush() {}, openById: id => { if (!sheets.has(id)) throw new Error('no sheet'); return book(id); }, open: f => book(f.getId()), create: () => book('ss-' + randomUUID()) },
    DriveApp: { getFolderById: folder, getFileById: id => { if (sheets.has(id)) return { moveTo() {}, getLastUpdated: () => new Date() }; return file(files.get(id)); } },
  };
  vm.createContext(ctx);
  vm.runInContext(readFileSync(new URL('../apps-script/Code.gs', import.meta.url), 'utf8'), ctx);
  const call = (fn, ...args) => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify({ fn, args }) } }).text);
  return { ctx, props: P, cache, call, folder, files,
    tab: n => { const t = sheets.get(P.PLAYERS_SHEET_ID).tabs.find(x => x.name === n); if (!t) return null; const [h, ...rows] = t.rows; return rows.map(v => Object.fromEntries(h.map((k, i) => [k, v[i]]))); },
    players: () => sheets.get(P.PLAYERS_SHEET_ID).tabs.find(t => t.name === 'Players') };
}
