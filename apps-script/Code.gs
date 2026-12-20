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
 * Run from the editor:  setup()  importSeed()  publish()  showConfig()
 *                       installAutoPublish()  removeAutoPublish()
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
      return { id: m.id, cls: m.cls, name: m.name, tier: m.tier, use: m.use, why: m.why, reviewed: m.reviewed === true || String(m.reviewed).toUpperCase() === 'TRUE' };
    }),
    patients: table_(ss, 'Patients').map(function (p) { return p.name; }),
    buyers: table_(ss, 'Buyers'),
    cases: table_(ss, 'Cases').map(function (c) {
      c.options = (opts[c.id] || []).sort(function (a, b) { return a.ix - b.ix; });
      return c;
    }),
    stages: table_(ss, 'Stages'),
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

/* ---------------- web app ---------------- */

function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  var p = (e && e.parameter) || {};
  try {
    switch (p.action || 'ping') {
      case 'ping':
        return out_({ ok: true, game: 'cornelieur-rx', version: prop_('CONTENT_VERSION') || null, time: new Date().toISOString() });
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
