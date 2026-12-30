/**
 * Cornelieur Rx game server (Google Apps Script, deployed as a web app).
 *
 * Every id and address lives in Script Properties (Project Settings > Script
 * Properties), never in this file. You set two by hand:
 *   ROOT_FOLDER_ID  the Drive folder that holds the whole game
 *   GAME_URL        the game's site, e.g. https://<user>.github.io/<repo>/
 * Optional: DRAFT_KEY (any word) lets your own phone read the sheet before
 * publish(); SEED_URL overrides where importSeed() reads from.
 * setup() writes the rest (one FOLDER_* per folder, CONTENT_SHEET_ID, ...).
 *
 * Run from the editor:  setup()  importSeed()  publish()  showConfig()  indexKit()
 *                       installAutoPublish()  removeAutoPublish()
 * Web app, POST {fn, args} (accounts and saves, see the PLAYERS section):
 *   google me logout loadSave putSave (which also writes the readable tabs, see THE LEDGER)
 *   kitInfo kitFiles screen screenAnswer admin adminApprove adminScreen adminOpen
 * Web app (GET, read only):
 *   ?action=ping
 *   ?action=content&have=<version>[&channel=draft&key=<DRAFT_KEY>]
 *   ?action=manifest
 * The web app never lists Drive folders while a player waits: publish() does
 * the slow reading once and the answer is served from cache.
 */

var SHEET_NAME = 'CRX content';
var CACHE_KEY = 'crx-content';
var CACHE_SECONDS = 21600; // 6 hours, the longest the cache allows

// The Drive tree. Keys become Script Properties: FOLDER_<key>.
// Numbered so Drive sorts them the same on every screen.
var TREE = [
  ['ADMIN', '00 ADMIN'],
  ['CONCEPT', '10 CONCEPT'],
  ['CONCEPT_STORY', '10 CONCEPT/11 STORY'],
  ['CONCEPT_REAL', '10 CONCEPT/12 REAL WORLD'],
  ['CONCEPT_MECH', '10 CONCEPT/13 MECHANICS'],
  ['CONCEPT_ART', '10 CONCEPT/14 ART BRIEFS'],
  ['SOURCE', '20 ASSETS SOURCE'],
  ['SRC_A', '20 ASSETS SOURCE/A FACE'],
  ['SRC_B', '20 ASSETS SOURCE/B HAIR'],
  ['SRC_C', '20 ASSETS SOURCE/C BODY'],
  ['SRC_D', '20 ASSETS SOURCE/D ACCESSORIES'],
  ['SRC_E', '20 ASSETS SOURCE/E CLIPS'],
  ['SRC_F', '20 ASSETS SOURCE/F BUILDINGS'],
  ['SRC_G', '20 ASSETS SOURCE/G SHELF TILES AND MEDICINES'],
  ['SRC_H', '20 ASSETS SOURCE/H PEOPLE'],
  ['SRC_J', '20 ASSETS SOURCE/J SCENES'],
  ['SRC_K', '20 ASSETS SOURCE/K UI'],
  ['SRC_L', '20 ASSETS SOURCE/L AUDIO'],
  ['SRC_M', '20 ASSETS SOURCE/M EFFECTS'],
  ['SRC_W', '20 ASSETS SOURCE/W WARDROBE BUILDS'],
  ['READY', '30 GAME READY'],
  ['RELEASE', '40 RELEASE'],
  ['PLAYTEST', '50 PLAYTEST'],
  ['PLAYERS', '60 PLAYERS'],
  ['SAVES', '60 PLAYERS/saves'],
  ['PRIVATE', '70 PRIVATE'],
  ['ARCHIVE', '90 ARCHIVE'],
];

// Tabs of the content sheet and their header rows (same as data/seed.json).
var TABS = {
  Classes: ['id', 'name', 'col', 'shape', 'unlock'],
  Medicines: ['id', 'cls', 'name', 'tier', 'use', 'why', 'reviewed', 'atc', 'form', 'strength', 'essential', 'notes'],
  Patients: ['name', 'origin', 'notes'],
  Buyers: ['tier', 'reach', 'name'],
  Cases: ['id', 'title', 'method', 'ask', 'best', 'learn', 'real', 'src'],
  CaseOptions: ['case_id', 'ix', 'label', 'detail', 'cost', 'hy', 'note'],
  Buildings: ['id', 'name', 'short', 'dim', 'color', 'concept', 'counter'],
  Stages: ['building', 'stage', 'name', 'look', 'real_title', 'real_text', 'src', 'art_id'],
  Stories: ['id', 'chapter', 'title', 'text', 'unlocks_at', 'status'],
  Issues: ['id', 'topic', 'issue', 'game_hook', 'src', 'status'],
  Sources: ['id', 'cite', 'url', 'checked'],
  Strings: ['key', 'en', 'id_ID'],
  Assets: ['id', 'kind', 'name', 'file', 'status', 'kb', 'notes'],
};

/* ---------------- properties ---------------- */

function props_() { return PropertiesService.getScriptProperties(); }
function prop_(key, required) {
  var v = props_().getProperty(key);
  if (required && !v) throw new Error('Script Property ' + key + ' is not set. See apps-script/README.md.');
  return v || '';
}
function gameUrl_() {
  var u = prop_('GAME_URL');
  return u && u.slice(-1) !== '/' ? u + '/' : u;
}

/** Logs every property the game uses, so you can check the set-up. */
function showConfig() {
  var all = props_().getProperties();
  Object.keys(all).sort().forEach(function (k) { Logger.log(k + ' = ' + all[k]); });
}

/* ---------------- setup ---------------- */

/** Builds the folder tree and the content sheet under ROOT_FOLDER_ID. Safe to run again. */
function setup() {
  var root = DriveApp.getFolderById(prop_('ROOT_FOLDER_ID', true));
  var store = {};
  TREE.forEach(function (row) {
    var folder = root;
    row[1].split('/').forEach(function (name) { folder = child_(folder, name); });
    store['FOLDER_' + row[0]] = folder.getId();
  });
  props_().setProperties(store);

  var sheetId = prop_('CONTENT_SHEET_ID');
  var ss = null;
  if (sheetId) { try { ss = SpreadsheetApp.openById(sheetId); } catch (e) { ss = null; } }
  if (!ss) {
    var concept = DriveApp.getFolderById(store.FOLDER_CONCEPT);
    var found = concept.getFilesByName(SHEET_NAME);
    if (found.hasNext()) ss = SpreadsheetApp.open(found.next());
    else {
      ss = SpreadsheetApp.create(SHEET_NAME);
      DriveApp.getFileById(ss.getId()).moveTo(concept);
    }
    props_().setProperty('CONTENT_SHEET_ID', ss.getId());
  }
  Object.keys(TABS).forEach(function (name) {
    var sh = ss.getSheetByName(name) || ss.insertSheet(name);
    if (sh.getLastRow() === 0) {
      sh.getRange(1, 1, 1, TABS[name].length).setValues([TABS[name]]).setFontWeight('bold');
      sh.setFrozenRows(1);
    }
  });
  var blank = ss.getSheetByName('Sheet1');
  if (blank && ss.getSheets().length > 1 && blank.getLastRow() === 0) ss.deleteSheet(blank);

  setupPlayers_(store.FOLDER_PLAYERS);
  indexKit();
  writeReadme_(root);
  Logger.log('Done. Folders and the sheet are ready: ' + ss.getUrl());
  Logger.log('Next: set GAME_URL if you have not, then run importSeed(), then publish().');
}

function child_(parent, name) {
  var it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}

function writeReadme_(root) {
  var text = [
    'CORNELIEUR RX GAME. Made by setup() in the game server script.',
    '',
    '00 ADMIN          release notes, backups of the script, the set-up checklist',
    '10 CONCEPT        the content sheet (the game reads it) and design notes',
    '20 ASSETS SOURCE  heavy working files by row letter. The game never loads these',
    '30 GAME READY     optimised files, same names as their rows (C002.glb, F103.webp)',
    '40 RELEASE        what publish() writes: content.json and manifest.json',
    '50 PLAYTEST       feedback, screen recordings, exported saves',
    '60 PLAYERS        the private players sheet and one save file per player. Never share',
    '70 PRIVATE        files only approved players receive (her model, in the folder kit). Never share',
    '90 ARCHIVE        old versions. Nothing is deleted, it moves here',
    '',
    'Row letters: A face, B hair, C body, D accessories, E clips (from the 3D pipeline),',
    'F buildings (F<building><stage>, e.g. F103 = building 1, stage 3), G shelf tiles and',
    'medicines, H people (patients, buyers, committee), J scenes (campus ground, jog track),',
    'K UI, L audio, M effects, W wardrobe builds.',
  ].join('\n');
  var it = root.getFilesByName('README.txt');
  if (it.hasNext()) it.next().setContent(text); else root.createFile('README.txt', text);
}

/** Fills empty tabs from data/seed.json on the game's site. Never overwrites a tab that has rows. */
function importSeed() {
  var url = prop_('SEED_URL') || (gameUrl_() + 'data/seed.json');
  if (!/^https:\/\//.test(url)) throw new Error('Set GAME_URL (or SEED_URL) first.');
  var seed = JSON.parse(UrlFetchApp.fetch(url, { muteHttpExceptions: false }).getContentText());
  var ss = SpreadsheetApp.openById(prop_('CONTENT_SHEET_ID', true));
  Object.keys(seed.tabs).forEach(function (name) {
    var rows = seed.tabs[name];
    var sh = ss.getSheetByName(name) || ss.insertSheet(name);
    if (sh.getLastRow() > 1) { Logger.log(name + ': has rows, left alone'); return; }
    sh.getRange(1, 1, rows.length, rows[0].length).setValues(rows.map(function (r) {
      return r.map(function (v) { return v === null ? '' : v; });
    }));
    sh.getRange(1, 1, 1, rows[0].length).setFontWeight('bold');
    sh.setFrozenRows(1);
    Logger.log(name + ': ' + (rows.length - 1) + ' rows');
  });
}

/* ---------------- reading the sheet ---------------- */

function table_(ss, name) {
  var sh = ss.getSheetByName(name);
  if (!sh || sh.getLastRow() < 2) return [];
  var values = sh.getDataRange().getValues();
  var head = values.shift().map(function (h) { return String(h).trim(); });
  return values.filter(function (r) { return r.some(function (v) { return v !== ''; }); }).map(function (r) {
    var o = {};
    head.forEach(function (h, i) { if (h) o[h] = r[i]; });
    return o;
  });
}

/** A tab that may not exist yet: its rows, or an empty list. */
function optional_(ss, name) {
  try { return ss.getSheetByName(name) ? table_(ss, name) : []; } catch (e) { return []; }
}

function buildBundle_() {
  var ss = SpreadsheetApp.openById(prop_('CONTENT_SHEET_ID', true));
  var opts = {};
  table_(ss, 'CaseOptions').forEach(function (o) {
    (opts[o.case_id] = opts[o.case_id] || []).push(o);
  });
  var strings = {};
  table_(ss, 'Strings').forEach(function (s) { if (s.key) strings[s.key] = s.en; });
  var base = gameUrl_();
  var assets = {};
  table_(ss, 'Assets').forEach(function (a) {
    if (String(a.status).toLowerCase() === 'ready' && a.file) {
      assets[a.id] = { kind: a.kind, url: base + 'game-assets/' + a.file, kb: Number(a.kb) || null };
    }
  });
  return {
    schema: 'crx-content/1',
    version: Utilities.formatDate(new Date(), 'Etc/UTC', 'yyyy-MM-dd.HHmmss'),
    built: new Date().toISOString(),
    classes: table_(ss, 'Classes'),
    medicines: table_(ss, 'Medicines').map(function (m) {
      return { id: m.id, cls: m.cls, name: m.name, tier: m.tier, use: m.use, why: m.why, atc: m.atc || '', reviewed: m.reviewed === true || String(m.reviewed).toUpperCase() === 'TRUE' };
    }),
    patients: table_(ss, 'Patients').map(function (p) { return p.name; }),
    buyers: table_(ss, 'Buyers'),
    cases: table_(ss, 'Cases').map(function (c) {
      c.options = (opts[c.id] || []).sort(function (a, b) { return a.ix - b.ix; });
      return c;
    }),
    // text tabs added in v0.1.0; a sheet without them still publishes
    lines: optional_(ss, 'Lines'),
    storylines: optional_(ss, 'Storylines'),
    conditions: optional_(ss, 'Conditions'),
    clients: optional_(ss, 'Clients'),
    stories: table_(ss, 'Stories').filter(function (s) { return String(s.status).toLowerCase() === 'live'; }),
    strings: strings,
    assets: assets,
  };
}

/* ---------------- publishing ---------------- */

/** Reads the sheet once, writes 40 RELEASE/content.json and manifest.json, and refreshes the cache. */
function publish() {
  var bundle = buildBundle_();
  var json = JSON.stringify(bundle);
  var release = DriveApp.getFolderById(prop_('FOLDER_RELEASE', true));
  var contentId = putFile_(release, 'content.json', json);
  var manifest = { version: bundle.version, built: bundle.built, contentKb: Math.round(json.length / 1024), assets: bundle.assets };
  putFile_(release, 'manifest.json', JSON.stringify(manifest, null, 1));
  // Keep a dated copy for the archive, so any release can be restored.
  var archive = DriveApp.getFolderById(prop_('FOLDER_ARCHIVE', true));
  archive.createFile('content-' + bundle.version + '.json', json, 'application/json');
  props_().setProperties({ CONTENT_VERSION: bundle.version, CONTENT_FILE_ID: contentId, PUBLISHED_AT: String(Date.now()) });
  cachePut_(json);
  Logger.log('Published ' + bundle.version + ' (' + manifest.contentKb + ' KB, ' + bundle.medicines.length + ' medicines, ' + bundle.cases.length + ' cases).');
  return bundle.version;
}

function putFile_(folder, name, text) {
  var it = folder.getFilesByName(name);
  if (it.hasNext()) { var f = it.next(); f.setContent(text); return f.getId(); }
  return folder.createFile(name, text, 'application/json').getId();
}

// The cache holds at most 100 KB a key, so the bundle is stored in pieces.
function cachePut_(json) {
  var cache = CacheService.getScriptCache(), size = 90000, parts = {}, n = Math.ceil(json.length / size);
  for (var i = 0; i < n; i++) parts[CACHE_KEY + '.' + i] = json.substr(i * size, size);
  parts[CACHE_KEY + '.n'] = String(n);
  cache.putAll(parts, CACHE_SECONDS);
}
function cacheGet_() {
  var cache = CacheService.getScriptCache(), n = Number(cache.get(CACHE_KEY + '.n'));
  if (!n) return null;
  var keys = [];
  for (var i = 0; i < n; i++) keys.push(CACHE_KEY + '.' + i);
  var got = cache.getAll(keys), out = '';
  for (var j = 0; j < n; j++) { if (got[keys[j]] == null) return null; out += got[keys[j]]; }
  return out;
}
function liveJson_() {
  var json = cacheGet_();
  if (json) return json;
  var id = prop_('CONTENT_FILE_ID');
  if (!id) return null;
  json = DriveApp.getFileById(id).getBlob().getDataAsString();
  cachePut_(json);
  return json;
}

/** Publishes every hour, only when the sheet changed since the last release. */
function autoPublish() {
  var id = prop_('CONTENT_SHEET_ID');
  if (!id) return;
  var changed = DriveApp.getFileById(id).getLastUpdated().getTime();
  if (changed > Number(prop_('PUBLISHED_AT') || 0)) publish();
}
function installAutoPublish() {
  removeAutoPublish();
  ScriptApp.newTrigger('autoPublish').timeBased().everyHours(1).create();
  Logger.log('autoPublish will run every hour.');
}
function removeAutoPublish() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'autoPublish') ScriptApp.deleteTrigger(t); });
}

// Her kit folder is read again every ten minutes, so a file added or replaced in
// 70 PRIVATE/kit reaches phones by itself. The version only changes when a file did.
function installKitWatch() {
  removeKitWatch();
  ScriptApp.newTrigger('indexKit').timeBased().everyMinutes(10).create();
  Logger.log('Her kit folder will be read again every ten minutes.');
}
function removeKitWatch() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'indexKit') ScriptApp.deleteTrigger(t); });
}

/* ---------------- web app ---------------- */

function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  var p = (e && e.parameter) || {};
  try {
    switch (p.action || 'ping') {
      case 'ping':
        return out_({ ok: true, game: 'cornelieur-rx', version: prop_('CONTENT_VERSION') || null, google: !!clientId_(), time: new Date().toISOString() });
      case 'content': {
        // Straight from the sheet, for testing before publish(). Only with DRAFT_KEY.
        if (p.channel === 'draft') {
          var key = prop_('DRAFT_KEY');
          if (!key || p.key !== key) return out_({ ok: false, error: 'draft needs the right key' });
          return out_({ ok: true, content: buildBundle_() });
        }
        var version = prop_('CONTENT_VERSION');
        if (!version) return out_({ ok: true, same: true, note: 'nothing published yet' });
        if (p.have === version) return out_({ ok: true, same: true, version: version });
        var json = liveJson_();
        if (!json) return out_({ ok: true, same: true, note: 'release file missing' });
        // Spliced as text so a large bundle is not parsed and re-serialised on every call.
        return ContentService.createTextOutput('{"ok":true,"version":' + JSON.stringify(version) + ',"content":' + json + '}')
          .setMimeType(ContentService.MimeType.JSON);
      }
      case 'manifest': {
        var j = liveJson_();
        var b = j ? JSON.parse(j) : {};
        return out_({ ok: true, version: b.version || null, assets: b.assets || {} });
      }
      default:
        return out_({ ok: false, error: 'unknown action' });
    }
  } catch (err) {
    return out_({ ok: false, error: String(err && err.message || err) });
  }
}

/* ================= PLAYERS: accounts and saves =================
 * People sign in with Google. The game sends Google's signed ID token; this
 * script asks Google whether it is real and was made for this game, and only
 * then trusts the email in it. No password is stored anywhere.
 * New accounts are `player`. You tick `approved` on a row in CRX players >
 * Players for people you know; only approved accounts receive the private
 * files (her model, see HER FILES below). Untick to take it away again.
 * You can also write a row yourself (email + tick) before the person has ever
 * signed in: their first sign-in with that address takes the row.
 * Admins: ADMIN_EMAILS (comma separated), set to the script owner by setup().
 * GOOGLE_CLIENT_ID: the "sign in with Google" client the game uses. It is a
 * public value. A Script Property of that name wins over the line below.
 */
var GOOGLE_CLIENT_ID = '104355065613-39hb9l3uknt749q8ca2nu4vjvf62pan2.apps.googleusercontent.com';
var PLAYERS_SHEET = 'CRX players';
var PLAYER_COLS = ['id', 'email', 'name', 'google_sub', 'role', 'approved', 'token', 'token_expires', 'registered', 'last_login', 'logins',
  'saved_at', 'save_kb', 'hy', 'stages', 'rank', 'shifts', 'last_played', 'note', 'screen_tries'];
var TOKEN_DAYS = 90;

function setupPlayers_(folderId) {
  var ss = null, id = prop_('PLAYERS_SHEET_ID');
  if (id) { try { ss = SpreadsheetApp.openById(id); } catch (e) { ss = null; } }
  if (!ss) {
    var folder = DriveApp.getFolderById(folderId);
    var found = folder.getFilesByName(PLAYERS_SHEET);
    if (found.hasNext()) ss = SpreadsheetApp.open(found.next());
    else { ss = SpreadsheetApp.create(PLAYERS_SHEET); DriveApp.getFileById(ss.getId()).moveTo(folder); }
    props_().setProperty('PLAYERS_SHEET_ID', ss.getId()); BOOK_ = null;
  }
  var sh = ss.getSheetByName('Players');
  if (!sh) { sh = ss.getSheets()[0]; sh.setName('Players'); }
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, PLAYER_COLS.length).setValues([PLAYER_COLS]).setFontWeight('bold');
    sh.setFrozenRows(1);
  } else {
    // Add any column a newer script knows and the sheet does not.
    var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
    PLAYER_COLS.forEach(function (c) { if (head.indexOf(c) < 0) { sh.getRange(1, sh.getLastColumn() + 1).setValue(c).setFontWeight('bold'); } });
  }
  // A real checkbox for approving people, on the rows that hold a player and nowhere else:
  // a column of empty checkboxes makes Sheets add new players below row 1000.
  // insertCheckboxes() unticks whatever it touches, so the ticks are read first and written back.
  var col = colOf_(sh, 'approved'), idc = colOf_(sh, 'id'), last = sh.getLastRow();
  if (last > 1) {
    var width = sh.getLastColumn(), all = sh.getRange(2, 1, last - 1, width).getValues();
    var kept = all.filter(function (r) { return r[idc - 1] || r[colOf_(sh, 'email') - 1]; });
    if (kept.length < all.length) {
      sh.getRange(2, 1, sh.getMaxRows() - 1, width).clearContent().clearDataValidations();
      var gcol = colOf_(sh, 'google_sub');
      if (gcol) kept.forEach(function (r) { var g = r[gcol - 1]; if (typeof g === 'string' && /^\d+$/.test(g)) r[gcol - 1] = 'g:' + g; });
      if (kept.length) sh.getRange(2, 1, kept.length, width).setValues(kept);
    }
    if (kept.length) {
      var ticks = kept.map(function (r) { return [r[col - 1] === true || String(r[col - 1]).toUpperCase() === 'TRUE']; });
      sh.getRange(2, col, kept.length, 1).insertCheckboxes().setValues(ticks);
    }
  }
  // Password sign-in is gone: old sessions and password hashes are wiped, rows and saves stay.
  ['hash', 'salt'].forEach(function (name) {
    var c = colOf_(sh, name);
    if (c && sh.getLastRow() > 1) sh.getRange(2, c, sh.getLastRow() - 1, 1).clearContent();
  });
  var tc = colOf_(sh, 'token'), gc = colOf_(sh, 'google_sub');
  if (tc && gc && sh.getLastRow() > 1) {
    var subs = sh.getRange(2, gc, sh.getLastRow() - 1, 1).getValues();
    subs.forEach(function (r, i) { if (!r[0]) sh.getRange(i + 2, tc).clearContent(); });
  }
  if (!prop_('ADMIN_EMAILS')) {
    var me = '';
    try { me = Session.getEffectiveUser().getEmail(); } catch (e) { /* scope missing: set ADMIN_EMAILS by hand */ }
    if (me) props_().setProperty('ADMIN_EMAILS', me);
    else Logger.log('Add a Script Property ADMIN_EMAILS with your email, so your account counts as the owner.');
  }
  if (!clientId_()) Logger.log('Google sign-in is not set yet: add a Script Property GOOGLE_CLIENT_ID.');
}

// Opened once per request: opening it again for every cell is slow and eats the daily allowance of property reads.
var BOOK_ = null;
function playersBook_() { return BOOK_ || (BOOK_ = SpreadsheetApp.openById(prop_('PLAYERS_SHEET_ID', true))); }
function playersSheet_() { return playersBook_().getSheetByName('Players'); }
function colOf_(sh, name) {
  return sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].indexOf(name) + 1;
}
function players_() {
  var sh = playersSheet_(), values = sh.getDataRange().getValues(), head = values.shift();
  return values.map(function (r, i) {
    var o = { _row: i + 2 };
    head.forEach(function (h, j) { if (h) o[h] = r[j]; });
    return o;
  });
}
function setRow_(row, patch) {
  var sh = playersSheet_();
  var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  Object.keys(patch).forEach(function (k) {
    var c = head.indexOf(k);
    if (c >= 0) sh.getRange(row, c + 1).setValue(patch[k]);
  });
}
function addRow_(o) {
  var sh = playersSheet_();
  var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  sh.appendRow(head.map(function (h) { return o[h] === undefined ? '' : o[h]; }));
  var row = sh.getLastRow();
  var c = head.indexOf('approved');
  if (c >= 0) sh.getRange(row, c + 1).insertCheckboxes().setValue(false);
  return row;
}

var norm_ = function (s) { return String(s || '').trim().toLowerCase().replace(/\s+/g, ' '); };
function sha_(text) {
  return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(text), Utilities.Charset.UTF_8));
}
function clientId_() { return (prop_('GOOGLE_CLIENT_ID') || GOOGLE_CLIENT_ID || '').trim(); }
function isAdmin_(u) {
  var admins = prop_('ADMIN_EMAILS').toLowerCase().split(/[\s,;]+/).filter(String);
  return u.role === 'admin' || (!!u.email && admins.indexOf(norm_(u.email)) >= 0);
}
function approved_(u) { return u.approved === true || String(u.approved).toUpperCase() === 'TRUE' || isAdmin_(u); }
// saved_at is kept as milliseconds (a plain number), so Sheets never turns it into a date.
var savedAt_ = function (u) { return Number(u.saved_at) || null; };
function pub_(u) {
  return { name: String(u.name), email: String(u.email || ''), approved: approved_(u), admin: isAdmin_(u), savedAt: savedAt_(u) };
}
// One account can be signed in on a few devices: `token` holds up to five, newest first.
// The sheet keeps only a fingerprint of each session key, so reading the sheet does not let anyone sign in.
var tokens_ = function (u) { return String(u.token || '').split(/\s+/).filter(String); };
function user_(token) {
  if (!token) throw new Error('SIGNED_OUT|Please sign in again.');
  var print = sha_(token);
  var u = players_().filter(function (r) { return tokens_(r).indexOf(print) >= 0; })[0];
  // A row that Google has never vouched for cannot hold a session.
  if (!u || !u.google_sub || !(new Date(u.token_expires) > new Date())) throw new Error('SIGNED_OUT|Your session ended. Please sign in again.');
  return u;
}
function newToken_(u) {
  // Sheets reads a cell that starts with + or = as a formula, so the fingerprint written first must not.
  var token;
  do { token = Utilities.getUuid() + Utilities.getUuid() + Utilities.getUuid().slice(0, 8); } while (!/^[A-Za-z0-9]/.test(sha_(token)));
  setRow_(u._row, { token: [sha_(token)].concat(tokens_(u)).slice(0, 5).join(' '), token_expires: new Date(Date.now() + TOKEN_DAYS * 864e5).toISOString(), last_login: new Date().toISOString(), logins: (Number(u.logins) || 0) + 1 });
  return token;
}
function locked_(fn) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { var r = fn(); SpreadsheetApp.flush(); return r; } finally { lock.releaseLock(); }
}

/**
 * Asks Google about an ID token and returns its claims, or throws.
 * Google checks the signature and the expiry; this checks the rest: that the
 * token was made for this game (aud), by Google (iss), is still in date, has
 * not been used here before, and carries an email Google has verified.
 */
function verifyGoogle_(idToken) {
  var want = clientId_();
  if (!want) throw new Error('NOT_SET|Google sign-in is not set up on the server yet.');
  idToken = String(idToken || '');
  if (!/^[\w-]+\.[\w-]+\.[\w-]+$/.test(idToken) || idToken.length > 4096) throw new Error('BAD_TOKEN|That sign-in did not come through. Try again.');
  var res = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(idToken), { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) throw new Error('BAD_TOKEN|Google did not confirm that sign-in. Try again.');
  var c = JSON.parse(res.getContentText());
  if (c.aud !== want) throw new Error('BAD_TOKEN|That sign-in was made for another app.');
  if (c.iss !== 'https://accounts.google.com' && c.iss !== 'accounts.google.com') throw new Error('BAD_TOKEN|That sign-in is not from Google.');
  if (!(Number(c.exp) * 1000 > Date.now())) throw new Error('BAD_TOKEN|That sign-in has expired. Try again.');
  if (!c.sub || !c.email || String(c.email_verified) !== 'true') throw new Error('UNVERIFIED|Google has not verified that email address.');
  // One token, one sign-in: a copied token is useless once it has been used.
  var cache = CacheService.getScriptCache(), key = 'jti.' + sha_(c.jti || idToken);
  if (cache.get(key)) throw new Error('BAD_TOKEN|That sign-in was already used. Try again.');
  cache.put(key, '1', Math.min(21600, Math.max(60, Math.ceil(Number(c.exp) - Date.now() / 1000) + 60)));
  return c;
}

// Google's id for an account is 21 digits: written bare, Sheets keeps it as a number and rounds it.
// So it is stored as text, 'g:' in front. An older bare or rounded cell is still recognised, and rewritten.
function sameSub_(cell, sub) {
  if (typeof cell === 'number') return cell === Number(sub);
  var s = String(cell || '');
  return s === 'g:' + sub || s === sub;
}

/** Sign in (or make the account) with a Google ID token. */
function apiGoogle(idToken) {
  var c = verifyGoogle_(idToken), email = norm_(c.email), sub = String(c.sub);
  var name = cell_(String(c.given_name || c.name || email.split('@')[0]).trim().replace(/\s+/g, ' '), 40);
  return locked_(function () {
    var all = players_();
    // The Google account itself first; else a row waiting for this address (an older account, or one you wrote by hand).
    var u = all.filter(function (r) { return sameSub_(r.google_sub, sub); })[0]
      || all.filter(function (r) { return !r.google_sub && norm_(r.email) === email; })[0];
    var row;
    if (u) {
      row = u._row;
      var patch = { google_sub: 'g:' + sub, email: email };
      if (!u.name) patch.name = name;
      if (!u.google_sub) patch.token = ''; // nothing from before Google vouched for it carries over
      setRow_(row, patch);
    } else {
      row = addRow_({ id: Utilities.getUuid().slice(0, 13), email: email, name: name, google_sub: 'g:' + sub, role: 'player', registered: new Date().toISOString() });
    }
    var fresh = players_().filter(function (r) { return r._row === row; })[0];
    var token = newToken_(fresh);
    return { token: token, user: pub_(user_(token)) };
  });
}

/* ---- The friends' question (a few days only) ----
 * While SCREEN_ON is 1, a signed-in account that is not approved yet may answer
 * one question. It is approved by itself only if the answer is right AND its
 * Google name or address contains one of SCREEN_NAMES. The question, its
 * choices, the right one and the names live in Script Properties, never in the
 * code: SCREEN_QUESTION, SCREEN_OPTIONS (a|b|c), SCREEN_ANSWER, SCREEN_NAMES
 * (comma separated). Each account gets SCREEN_TRIES answers (2), and is never
 * told which half failed. This is a weak lock: a Google name is whatever its
 * owner typed. Turn it off on the owner's page when the friends are in.
 */
var SCREEN_TRIES = 2;
function screenSet_() {
  var opts = prop_('SCREEN_OPTIONS').split('|').map(function (x) { return x.trim(); }).filter(String);
  var names = prop_('SCREEN_NAMES').toLowerCase().split(/[\s,;]+/).filter(function (x) { return x.length >= 3; });
  var ok = !!prop_('SCREEN_QUESTION') && opts.length >= 2 && !!prop_('SCREEN_ANSWER') && names.length > 0;
  return { on: prop_('SCREEN_ON') === '1', ready: ok, question: prop_('SCREEN_QUESTION'), options: opts, answer: norm_(prop_('SCREEN_ANSWER')), names: names };
}
function triesLeft_(u) { return Math.max(0, SCREEN_TRIES - (Number(u.screen_tries) || 0)); }

/* ---- The open door ----
 * While OPEN_ON is 1, any signed-in account is approved the moment it reaches
 * the door: no name, no question, no tick. Closing it stops new people; those
 * who came in stay ticked. Somebody the owner unticked by hand is not let back
 * in by it (KEPT_OUT in the row's note). The switch is on the owner's page.
 */
var KEPT_OUT = 'kept out by the owner';
function open_() { return prop_('OPEN_ON') === '1'; }
function keptOut_(u) { return String(u.note || '').indexOf(KEPT_OUT) >= 0; }
function noteWithout_(note) { return String(note || '').split(' · ').filter(function (x) { return x && x !== KEPT_OUT; }).join(' · '); }
function letInOpen_(token) {
  return locked_(function () {
    var u = user_(token); // read again inside the lock: the door or the tick may just have changed
    if (approved_(u)) return true;
    if (!open_() || keptOut_(u)) return false;
    setRow_(u._row, { approved: true, note: ('let in while the door was open ' + new Date().toISOString().slice(0, 10) + (u.note ? ' · ' + u.note : '')).slice(0, 200) });
    return true;
  });
}

function apiScreen(token) {
  var u = user_(token), set = screenSet_();
  if (approved_(u)) return { approved: true };
  if (open_() && letInOpen_(token)) return { approved: true };
  if (!set.on || !set.ready || !triesLeft_(u)) return { closed: true };
  // The choices come in a new order each time.
  var opts = set.options.slice();
  for (var i = opts.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = opts[i]; opts[i] = opts[j]; opts[j] = t; }
  return { question: set.question, options: opts, left: triesLeft_(u) };
}
function apiScreenAnswer(token, choice) {
  return locked_(function () {
    var u = user_(token), set = screenSet_();
    if (approved_(u)) return { approved: true, user: pub_(u) };
    if (!set.on || !set.ready || !triesLeft_(u)) return { approved: false, left: 0 };
    var who = norm_(u.name) + ' ' + norm_(u.email).split('@')[0];
    var known = set.names.some(function (n) { return who.indexOf(n) >= 0; });
    var right = norm_(choice) === set.answer;
    var tries = (Number(u.screen_tries) || 0) + 1;
    if (right && known) {
      setRow_(u._row, { approved: true, screen_tries: tries, note: ((u.note ? u.note + ' · ' : '') + 'let in by the friends\' question ' + new Date().toISOString().slice(0, 10)).slice(0, 200) });
      u.approved = true;
      return { approved: true, user: pub_(u) };
    }
    setRow_(u._row, { screen_tries: tries });
    return { approved: false, left: Math.max(0, SCREEN_TRIES - tries) };
  });
}

function apiMe(token) { return pub_(user_(token)); }
function apiLogout(token) {
  var u = user_(token), print = sha_(token);
  setRow_(u._row, { token: tokens_(u).filter(function (t) { return t !== print; }).join(' ') });
  return true;
}

function saveFile_(u, create) {
  var folder = DriveApp.getFolderById(prop_('FOLDER_SAVES', true));
  var id = String(u.id || '');
  if (!id) { id = Utilities.getUuid().slice(0, 13); setRow_(u._row, { id: id }); u.id = id; }
  var name = 'save-' + id + '.json';
  var it = folder.getFilesByName(name);
  if (it.hasNext()) return it.next();
  return create ? folder.createFile(name, '{}', 'application/json') : null;
}

function apiLoadSave(token) {
  var u = user_(token), f = saveFile_(u, false);
  return { save: f ? f.getBlob().getDataAsString('UTF-8') : '', savedAt: savedAt_(u) };
}

/**
 * Spare copies, made before a save is replaced (60 PLAYERS/backups):
 *   save-<id>-day1..7.json   the game as it stood at the first save of that weekday, a week back
 *   save-<id>-v<n>.json      the last game before its shape changed to a newer version; never replaced
 *   save-<id>-before-<date>.json   the game just before one with fewer buildings took its place
 * To put one back: copy its text into 60 PLAYERS/saves/save-<id>.json and add 1 to saved_at on the player's row.
 * If no copy can be made, the save is refused and the phone tries again later: an old game is never lost for a new one.
 */
function buildings_in_(s) { var l = (s && s.levels) || {}; return Object.keys(l).reduce(function (n, k) { return n + (Number(l[k]) || 0); }, 0); }
function spare_(u, before, save, at) {
  var was = new Date(savedAt_(u) || 0).toISOString().slice(0, 10), now = new Date(at).toISOString(), names = [];
  if (was !== now.slice(0, 10)) names.push('day' + (new Date(at).getUTCDay() || 7));
  if (Number(save.v || 0) > Number(before.v || 0)) names.push('v' + (Number(before.v) || 0));
  if (buildings_in_(save) < buildings_in_(before)) names.push('before-' + now.slice(0, 16).replace(':', ''));
  if (!names.length) return;
  var dir = child_(DriveApp.getFolderById(prop_('FOLDER_PLAYERS', true)), 'backups'), text = JSON.stringify(before);
  names.forEach(function (n) {
    var name = 'save-' + u.id + '-' + n + '.json';
    if (n.charAt(0) === 'v' && dir.getFilesByName(name).hasNext()) return;
    putFile_(dir, name, text);
  });
}

// base: the savedAt this device last saw. If another device saved since, the
// save is refused with CONFLICT (unless force), so one phone never silently
// overwrites a newer game from another.
// view: names and places for the ledger below (src/core/ledger.js). The save is safe before the ledger is touched.
function apiPutSave(token, json, stats, base, force, view) {
  var u = user_(token);
  if (!force && savedAt_(u) && Number(base || 0) !== savedAt_(u)) throw new Error('CONFLICT|Another device saved a newer game.');
  json = String(json || '');
  if (json.length > 500000) throw new Error('TOO_BIG|The save is too large.');
  var save = JSON.parse(json);
  if (!save || typeof save !== 'object' || Array.isArray(save)) throw new Error('BAD_SAVE|That is not a game.');
  stats = stats || {};
  var at = Date.now(), file = saveFile_(u, true), before = null;
  try { before = JSON.parse(file.getBlob().getDataAsString('UTF-8')); } catch (e) { /* unreadable: counts as a first save */ }
  // An old copy of the game, still open somewhere, may not write over a save of a newer kind.
  if (before && Number(before.v) > Number(save.v || 0)) throw new Error('OLD_GAME|Your game was saved by a newer version. Close this one and open it again to update.');
  if (before && before.levels) spare_(u, before, save, at);
  file.setContent(json);
  setRow_(u._row, {
    saved_at: at, save_kb: Math.round(json.length / 102.4) / 10, last_played: new Date(at),
    hy: Math.round(Number(stats.hy) || 0), stages: Number(stats.stages) || 0, rank: cell_(stats.rank, 40), shifts: Number(stats.shifts) || 0,
  });
  try { ledger_(u, before && before.levels ? before : null, save, stats, view, new Date(at)); }
  catch (e) { console.error('ledger: ' + (e && e.message || e)); } // the next save writes the whole line again
  return { savedAt: at };
}

/* ================= THE LEDGER: every game, readable =================
 * Three tabs beside Players in the CRX players sheet, written by each save:
 *   Saves      one line per player: money, levels, finds, wardrobe, her purse, who knows her
 *   Buildings  one line per building: which plot, its x and y on the town plan
 *   Additions  one line for each new thing, with the time and the money left
 * They are for reading. The game itself comes back from the save file in
 * 60 PLAYERS/saves, so changing a cell here changes nothing on a phone.
 * The tabs make themselves at the first save. Do not rename their headers;
 * sorting, filtering, colours and extra columns to the right are fine.
 */
var PILLAR_COLS = [['rnd', 'R&D'], ['clinical', 'Clinical'], ['cmc', 'CMC'], ['regulatory', 'Regulatory'], ['commercial', 'Commercial'], ['supply', 'Supply'], ['lnd', 'L&D'], ['medaffairs', 'Medical affairs']];
var LEDGER = {
  Saves: ['player_id', 'player', 'saved_at', 'money', 'healthy_years', 'focus', 'buildings'].concat(PILLAR_COLS.map(function (p) { return p[1]; }),
    ['reach', 'title', 'titles', 'shifts', 'jogs', 'km_jogged', 'statues', 'statue_names', 'plushies', 'plushie_names',
      'outfits', 'outfit_names', 'hair', 'wearing', 'dilemmas', 'version', 'town_mark']),
  Buildings: ['player_id', 'player', 'key', 'building', 'pillar', 'level', 'plot', 'x', 'y', 'first_seen', 'moved_at'],
  Additions: ['time', 'player_id', 'player', 'what', 'which', 'money'],
};
// Columns the tabs were given later: in `money` is the Foundation's money, beside it now her own purse and how many people know her (game v0.18).
// They stand after everything else and are found by their name, so a tab from before simply gets them at its right end.
var LEDGER_LATER = { Saves: ['her_purse', 'known_by'], Additions: ['her_purse'] };
var LEDGER_DATES = { saved_at: 1, first_seen: 1, moved_at: 1, time: 1 };

// What a phone sends ends up in the owner's sheet, where a text that starts like a formula would run. This makes it plain text.
function cell_(v, max) {
  var t = String(v === null || v === undefined ? '' : v).replace(/[\u0000-\u001f]+/g, ' ').slice(0, max || 80);
  return /^\s*[=+\-@']/.test(t) ? "'" + t : t;
}
function num_(v, d) { v = Number(v); if (!isFinite(v)) return 0; var k = Math.pow(10, d || 0); return Math.round(v * k) / k; }
function list_(v) { return Array.isArray(v) ? v.slice(0, 200).map(function (x) { return String(x).slice(0, 40); }) : []; }
function own_(o, k) { return o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined; }

function ledgerTab_(name) {
  var ss = playersBook_(), sh = ss.getSheetByName(name), head = LEDGER[name];
  if (sh && sh.getLastRow() > 0) return sh;
  return locked_(function () {
    sh = ss.getSheetByName(name) || ss.insertSheet(name);
    if (sh.getLastRow() === 0) {
      sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold');
      sh.setFrozenRows(1);
      head.forEach(function (h, i) { if (LEDGER_DATES[h]) sh.getRange(2, i + 1, sh.getMaxRows() - 1, 1).setNumberFormat('yyyy-mm-dd hh:mm'); });
    }
    return sh;
  });
}
/** The column number of each later header of a tab, e.g. { her_purse: 30 }. What is missing is written first. */
function later_(sh) {
  var want = LEDGER_LATER[sh.getName()], find = function () {
    var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String), at = {};
    want.forEach(function (h) { if (head.indexOf(h) >= 0) at[h] = head.indexOf(h) + 1; });
    return at;
  };
  var at = find(), short = function () { return want.filter(function (h) { return !at[h]; }); };
  if (short().length) locked_(function () {
    at = find(); // another save may have been first
    short().forEach(function (h) {
      at[h] = sh.getLastColumn() + 1;
      if (at[h] > sh.getMaxColumns()) sh.insertColumnsAfter(sh.getMaxColumns(), 1);
      sh.getRange(1, at[h]).setValue(h).setFontWeight('bold');
    });
  });
  return at;
}
function below_(sh, rows) { // answers with the row where they start
  if (!rows.length) return 0;
  var at = sh.getLastRow() + 1, dates = LEDGER[sh.getName()];
  if (at + rows.length - 1 > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), at + rows.length - 1 - sh.getMaxRows() + 200);
  sh.getRange(at, 1, rows.length, rows[0].length).setValues(rows);
  dates.forEach(function (h, i) { if (LEDGER_DATES[h]) sh.getRange(at, i + 1, rows.length, 1).setNumberFormat('yyyy-mm-dd hh:mm'); });
  return at;
}

/** The save as a person would tell it. Works without `view` too (an older game): ids then stand in for names. */
function reading_(save, view) {
  var name = function (kind, id) { return cell_(own_(own_(view, kind), id) || id, 60); };
  var named = function (kind, ids) { return ids.map(function (id) { return name(kind, id); }); };
  var town = {}, built = own_(view, 'built');
  (Array.isArray(save.lots) ? save.lots.slice(0, 400) : []).forEach(function (key, i) {
    var m = /^([a-z]{2,20}):(\d{1,2})$/.exec(String(key || ''));
    if (!m) return;
    var b = own_(built, key) || {};
    town[key] = { plot: i + 1, x: b.x === undefined ? '' : num_(b.x), y: b.y === undefined ? '' : num_(b.y), name: cell_(b.name || key, 80), pillar: name('pillars', m[1]), level: Number(m[2]) };
  });
  var titles = list_(own_(view, 'titles')).map(function (t) { return cell_(t, 60); });
  return { town: town, titles: titles, name: name, named: named };
}

function ledger_(u, before, save, stats, view, at) {
  var id = String(u.id), who = cell_(u.name, 40), r = reading_(save, view), money = num_(save.coins);
  // games before v0.18 have one purse and no name yet: those cells stay empty
  var purse = save.purse === undefined ? '' : num_(save.purse), known = save.known === undefined ? '' : num_(save.known);
  var keys = Object.keys(r.town), mark = sha_(JSON.stringify(r.town)).slice(-12, -1).replace(/[^A-Za-z0-9]/g, 'x');
  mark = 'm' + mark; // never a number, never a formula

  // What is new since the last save.
  var news = [], add = function (what, which) { news.push([at, id, who, what, cell_(which, 120), money]); };
  if (!before) add('First save', keys.length + (keys.length === 1 ? ' building' : ' buildings'));
  else {
    var had = {}, isNew = function (k) { var old = list_(before[k]); return list_(save[k]).filter(function (x) { return old.indexOf(x) < 0; }); };
    (Array.isArray(before.lots) ? before.lots : []).forEach(function (key, i) { if (key) had[key] = i + 1; });
    var gone = Object.keys(had).filter(function (k) { return !r.town[k]; }).length;
    if (gone) add(keys.length ? 'Another game' : 'Started again', gone + (gone === 1 ? ' building' : ' buildings') + ' no longer there');
    keys.forEach(function (k) {
      var b = r.town[k];
      if (!had[k]) add('Building', b.name + ' (' + b.pillar + ' ' + b.level + ') on plot ' + b.plot);
      else if (had[k] !== b.plot) add('Moved', b.name + ' from plot ' + had[k] + ' to ' + b.plot);
    });
    isNew('statues').forEach(function (x) { add('Statue', r.name('statues', x)); });
    isNew('plushies').forEach(function (x) { add('Plushie', r.name('plushies', x)); });
    isNew('owned').forEach(function (x) { add('Outfit', r.name('outfits', x)); });
    isNew('hairs').forEach(function (x) { add('Hair', r.name('hairs', x)); });
    if (Array.isArray(before.told) && Array.isArray(save.told)) isNew('told').forEach(function (x) { add('Title', r.name('honours', x)); });
    else for (var t = num_(before.titles); t < Math.min(num_(save.titles), r.titles.length); t++) add('Title', r.titles[t]);
    if (u.rank && stats.rank && String(u.rank) !== String(stats.rank)) add('Reach', stats.rank);
    var answered = Object.keys(save.decided || {}).length - Object.keys(before.decided || {}).length;
    if (answered > 0) add('Dilemma', answered === 1 ? 'one answered' : answered + ' answered');
  }

  // The player's line. Found by id every time, so the owner may sort the tab.
  var sh = ledgerTab_('Saves'), towns = ledgerTab_('Buildings'), log = ledgerTab_('Additions');
  var cols = LEDGER.Saves, more = later_(sh), logMore = news.length ? later_(log) : {}, row = rowOf_(sh, id), townWas = '';
  var beside = function (rw) { sh.getRange(rw, more.her_purse).setValue(purse); sh.getRange(rw, more.known_by).setValue(known); };
  if (row) townWas = String(sh.getRange(row, cols.indexOf('town_mark') + 1).getValues()[0][0]);
  var statues = list_(save.statues), toys = list_(save.plushies), owned = list_(save.owned), levels = save.levels || {};
  var line = [id, who, at, money, num_(save.health), num_(save.focus), keys.length].concat(
    PILLAR_COLS.map(function (p) { return num_(own_(levels, p[0])); }),
    [cell_(stats.rank, 40), r.titles.length ? r.titles[r.titles.length - 1] : '', r.titles.length || num_(save.titles), num_(save.shifts), num_(save.jogs), num_(Number(save.jogTotal) / 1000, 2),
      statues.length, r.named('statues', statues).join(', '), toys.length, r.named('plushies', toys).join(', '),
      owned.length, r.named('outfits', owned).join(', '), r.named('hairs', list_(save.hairs)).join(', '), save.wear ? r.name('outfits', save.wear) : '',
      Object.keys(save.decided || {}).length, cell_(own_(view, 'version'), 20), townWas]);
  if (row) { sh.getRange(row, 1, 1, line.length).setValues([line]); beside(row); }

  if (row && !news.length && townWas === mark) return; // most saves end here
  locked_(function () {
    if (!row && !(row = rowOf_(sh, id))) { row = below_(sh, [line]); beside(row); }
    if (townWas !== mark) {
      buildings_(towns, id, who, r.town, at);
      sh.getRange(row, cols.indexOf('town_mark') + 1).setValue(mark); // last, so a town that failed half way is done again
    }
    var fresh = news.slice(0, 150), from = below_(log, fresh);
    if (from) log.getRange(from, logMore.her_purse, fresh.length, 1).setValues(fresh.map(function () { return [purse]; }));
  });
}
function rowOf_(sh, id) {
  var n = sh.getLastRow() - 1, ids = n > 0 ? sh.getRange(2, 1, n, 1).getValues() : [];
  for (var i = 0; i < n; i++) if (String(ids[i][0]) === id) return i + 2;
  return 0;
}

/** Brings one player's lines in Buildings up to date: moved ones changed, new ones added, vanished ones taken out. */
function buildings_(sh, id, who, town, at) {
  var w = LEDGER.Buildings.length, n = sh.getLastRow() - 1, seen = {}, gone = [];
  var rows = n > 0 ? sh.getRange(2, 1, n, w).getValues() : [];
  var line = function (key, b, first, moved) { return [id, who, key, b.name, b.pillar, b.level, b.plot, b.x, b.y, first, moved]; };
  rows.forEach(function (v, i) {
    if (String(v[0]) !== id) return;
    var key = String(v[2]), b = town[key];
    if (!b || seen[key]) { gone.push(i + 2); return; }
    seen[key] = true;
    var moved = Number(v[6]) !== b.plot;
    if (moved || String(v[7]) !== String(b.x) || String(v[8]) !== String(b.y) || String(v[3]) !== b.name) sh.getRange(i + 2, 1, 1, w).setValues([line(key, b, v[9], moved ? at : v[10])]);
  });
  below_(sh, Object.keys(town).filter(function (k) { return !seen[k]; }).map(function (k) { return line(k, town[k], at, ''); }));
  gone.reverse().forEach(function (rw) { sh.deleteRow(rw); });
}

/* ================= HER FILES: only for approved accounts =================
 * Her model, pictures and clips live in 70 PRIVATE/kit in Drive. That folder
 * is never shared and nothing in it has a link. The game asks for a file by
 * its name with the player's session key; this script checks the tick box on
 * every single request and hands the bytes over itself. A guest, a signed-in
 * player without the tick, or anyone with a made-up name gets nothing.
 * After adding or replacing files in the folder: run indexKit().
 */
var KIT_FOLDER = 'kit';
var KIT_BUDGET = 3500000; // bytes of files in one answer; a bigger file travels alone
var KIT_CACHE = 'crx-kit-index';
// The dense files for laptops, in a folder of their own: a phone fetches everything that is in `kit`, so they must never lie there.
// kit-hd is what every laptop wears; kit-max, still finer, only comes to one where "Better quality" was chosen.
var KIT_FINE = { hd: { folder: 'kit-hd', id: 'KIT_HD_INDEX_ID', index: 'kit-hd-index.json', cache: 'crx-kit-index-hd' }, max: { folder: 'kit-max', id: 'KIT_MAX_INDEX_ID', index: 'kit-max-index.json', cache: 'crx-kit-index-max' } };
function kitFine_(which) { return which === 'hd' || which === 'max' ? KIT_FINE[which] : null; }

/** Reads 70 PRIVATE/kit once and remembers what is in it. Run after every change to that folder. */
function indexKit() {
  var priv = DriveApp.getFolderById(prop_('FOLDER_PRIVATE', true));
  child_(priv, KIT_FOLDER);
  // Trouble with the dense files must not hold up the ones everybody needs.
  Object.keys(KIT_FINE).forEach(function (w) {
    var k = KIT_FINE[w];
    try { if (priv.getFoldersByName(k.folder).hasNext()) indexFolder_(priv, k.folder, k.id, k.index, k.cache); } catch (e) { Logger.log(k.folder + ' was not read: ' + e.message); }
  });
  return indexFolder_(priv, KIT_FOLDER, 'KIT_INDEX_ID', 'kit-index.json', KIT_CACHE);
}
function indexFolder_(priv, folder, idProp, indexName, cacheKey) {
  // Drive allows two folders of one name (an upload beside the one setup() made): read them all, the newest file of a name wins.
  var files = {}, sig = [], dirs = priv.getFoldersByName(folder);
  while (dirs.hasNext()) {
    var it = dirs.next().getFiles();
    while (it.hasNext()) {
      var f = it.next(), name = f.getName(), at = f.getLastUpdated().getTime();
      if (files[name] && files[name].at >= at) continue;
      files[name] = { id: f.getId(), size: f.getSize(), at: at };
    }
  }
  Object.keys(files).sort().forEach(function (n) { sig.push(n + ':' + files[n].size + ':' + files[n].at); });
  var index = { version: sha_(sig.join('|')).replace(/[^A-Za-z0-9]/g, '').slice(0, 12), files: files };
  var json = JSON.stringify(index);
  props_().setProperty(idProp, putFile_(priv, indexName, json));
  if (json.length < 95000) CacheService.getScriptCache().put(cacheKey, json, CACHE_SECONDS); else CacheService.getScriptCache().remove(cacheKey);
  Logger.log('Her kit: ' + sig.length + ' files, version ' + index.version + (sig.length ? '' : '. The folder 70 PRIVATE/' + folder + ' is empty: put her files in it and run indexKit() again.'));
  return index;
}
function kitIndex_(which) {
  var fine = kitFine_(which), key = fine ? fine.cache : KIT_CACHE, cache = CacheService.getScriptCache(), json = cache.get(key);
  if (json) return JSON.parse(json);
  var id = prop_(fine ? fine.id : 'KIT_INDEX_ID');
  if (!id) return fine ? { version: '', files: {} } : indexKit();
  json = DriveApp.getFileById(id).getBlob().getDataAsString();
  if (json.length < 95000) cache.put(key, json, CACHE_SECONDS);
  return JSON.parse(json);
}
function kitUser_(token) {
  var u = user_(token);
  if (!approved_(u)) throw new Error('NOT_APPROVED|This account does not receive her files.');
  return u;
}

/** What the kit holds: a version, each file's size and when it was last replaced, so a phone fetches only what changed. No Drive id leaves the script. */
function apiKitInfo(token, which) {
  kitUser_(token);
  var index = kitIndex_(which), sizes = {}, at = {};
  Object.keys(index.files).forEach(function (n) { sizes[n] = index.files[n].size; at[n] = index.files[n].at; });
  return { version: index.version, files: sizes, at: at, which: kitFine_(which) ? which : 'kit' };
}

/** A few files by name, as base64. `left` lists the names that did not fit in this answer. */
function apiKitFiles(token, names, which) {
  kitUser_(token);
  var index = kitIndex_(which), out = {}, left = [], used = 0;
  (Array.isArray(names) ? names : []).slice(0, 60).forEach(function (n) {
    n = String(n);
    var f = Object.prototype.hasOwnProperty.call(index.files, n) ? index.files[n] : null;
    if (!f) { out[n] = null; return; }
    if (used > 0 && used + f.size > KIT_BUDGET) { left.push(n); return; }
    var blob = DriveApp.getFileById(f.id).getBlob();
    out[n] = { type: blob.getContentType() || '', b64: Utilities.base64Encode(blob.getBytes()) };
    used += f.size;
  });
  return { version: index.version, files: out, left: left };
}

/* ================= OWNER'S PAGE =================
 * The page at <game>/admin/ is public like the rest of the site, but it holds
 * no data. These two calls answer only a signed-in Google account whose
 * verified email is in ADMIN_EMAILS; everyone else gets NOT_OWNER.
 */
function adminUser_(token) {
  var u = user_(token);
  if (!isAdmin_(u)) throw new Error('NOT_OWNER|This page is for the game\'s owner.');
  return u;
}
function iso_(v) {
  if (!v) return '';
  var d = v instanceof Date ? v : new Date(v);
  return isNaN(d.getTime()) ? '' : d.toISOString();
}
function apiAdmin(token) {
  adminUser_(token);
  var all = players_().filter(function (r) { return r.id || r.email || r.name; });
  var kit = { version: '', files: 0, kb: 0 };
  try {
    var index = kitIndex_();
    kit.version = index.version;
    Object.keys(index.files).forEach(function (n) { kit.files++; kit.kb += index.files[n].size / 1024; });
    kit.kb = Math.round(kit.kb);
  } catch (e) { kit.error = String(e && e.message || e); }
  var content = {};
  try {
    var b = JSON.parse(liveJson_() || '{}');
    content = { medicines: (b.medicines || []).length, cases: (b.cases || []).length, lines: (b.lines || []).length,
      storylines: (b.storylines || []).length, conditions: (b.conditions || []).length, clients: (b.clients || []).length,
      assets: Object.keys(b.assets || {}).length };
  } catch (e) { content.error = String(e && e.message || e); }
  var week = Date.now() - 7 * 864e5;
  return {
    time: new Date().toISOString(),
    screen: (function () { var x = screenSet_(); return { on: x.on, ready: x.ready, names: x.names.length,
      letIn: all.filter(function (r) { return /friends' question/.test(String(r.note || '')); }).length }; })(),
    open: { on: open_(), since: open_() ? iso_(Number(prop_('OPEN_AT')) || '') : '',
      letIn: all.filter(function (r) { return /while the door was open/.test(String(r.note || '')); }).length },
    server: { google: !!clientId_(), contentVersion: prop_('CONTENT_VERSION') || '', publishedAt: iso_(Number(prop_('PUBLISHED_AT')) || ''), gameUrl: gameUrl_() },
    content: content,
    kit: kit,
    counts: {
      players: all.length,
      google: all.filter(function (r) { return !!r.google_sub; }).length,
      approved: all.filter(function (r) { return !!r.google_sub && approved_(r); }).length,
      week: all.filter(function (r) { return r.last_login && new Date(r.last_login).getTime() > week; }).length,
    },
    players: all.map(function (r) {
      return { id: String(r.id), name: String(r.name || ''), email: String(r.email || ''), google: !!r.google_sub, approved: approved_(r), admin: isAdmin_(r),
        registered: iso_(r.registered), lastLogin: iso_(r.last_login), logins: Number(r.logins) || 0, devices: tokens_(r).length,
        savedAt: savedAt_(r), shifts: Number(r.shifts) || 0, stages: Number(r.stages) || 0, rank: String(r.rank || ''), note: String(r.note || '') };
    }),
  };
}
/** Tick or untick `approved` for one player, by the id on their row. */
function apiAdminApprove(token, id, yes) {
  adminUser_(token);
  return locked_(function () {
    var u = players_().filter(function (r) { return r.id && String(r.id) === String(id); })[0];
    if (!u) throw new Error('NO_ACCOUNT|No player with that id.');
    var note = noteWithout_(u.note);
    setRow_(u._row, { approved: yes === true, note: yes === true ? note : (KEPT_OUT + (note ? ' · ' + note : '')).slice(0, 200) });
    return { id: String(u.id), approved: yes === true || isAdmin_(u) };
  });
}

/** The friends' question: on or off. Off, nobody is approved without your tick. */
function apiAdminScreen(token, on) {
  adminUser_(token);
  props_().setProperty('SCREEN_ON', on === true ? '1' : '0');
  var x = screenSet_();
  return { on: x.on, ready: x.ready };
}

/** The open door: on, anybody who signs in is let in; off, back to the tick and the question. */
function apiAdminOpen(token, on) {
  adminUser_(token);
  return locked_(function () {
    if (on === true && !open_()) props_().setProperty('OPEN_AT', String(Date.now()));
    props_().setProperty('OPEN_ON', on === true ? '1' : '0');
    return { on: open_() };
  });
}

/** After her files changed in Drive: read the folder again, so phones fetch the new version. */
function apiAdminIndexKit(token) {
  adminUser_(token);
  var index = indexKit();
  return { version: index.version, files: Object.keys(index.files).length };
}

var API_ = { google: apiGoogle, me: apiMe, logout: apiLogout, loadSave: apiLoadSave, putSave: apiPutSave, kitInfo: apiKitInfo, kitFiles: apiKitFiles,
  admin: apiAdmin, adminApprove: apiAdminApprove, adminIndexKit: apiAdminIndexKit,
  screen: apiScreen, screenAnswer: apiScreenAnswer, adminScreen: apiAdminScreen, adminOpen: apiAdminOpen };

function doPost(e) {
  var out;
  try {
    var req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var fn = API_[req.fn];
    if (!fn) throw new Error('UNKNOWN|Unknown request.');
    out = { ok: true, result: fn.apply(null, Array.isArray(req.args) ? req.args : []) };
  } catch (err) {
    var msg = String((err && err.message) || err), bar = msg.indexOf('|');
    out = bar > 0 && /^[A-Z_]+$/.test(msg.slice(0, bar)) ? { ok: false, code: msg.slice(0, bar), error: msg.slice(bar + 1) }
      : { ok: false, code: 'SERVER', error: 'The server stumbled. Try again in a moment.' };
    if (!out.code || out.code === 'SERVER') console.error(msg);
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}
