// Autosave from end to end: the game's own store and account code on a pretend
// phone, talking to Code.gs as written, with the clock in the test's hands.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeServer } from './gas-stub.mjs';
import { covers, planner, waitFor, retryWait, BIG_WAIT, SMALL_WAIT, GAP } from '../src/core/autosave.js';
import { VERSION } from '../src/core/store.js';

const AUD = 'test-client.apps.googleusercontent.com';
const book = {};
const server = makeServer({ props: { ROOT_FOLDER_ID: 'root', GOOGLE_CLIENT_ID: AUD, ADMIN_EMAILS: 'owner@gmail.com' },
  tokeninfo: url => { const c = book[decodeURIComponent(url.split('id_token=')[1])]; return c ? { code: 200, body: JSON.stringify(c) } : { code: 400, body: '{}' }; } });
server.ctx.setup();
let n = 0;
const token = (sub, over = {}) => { const t = `aaa.bbb.c${n++}`; book[t] = { aud: AUD, iss: 'https://accounts.google.com', exp: '99999999999', sub, email: sub + '@gmail.com', email_verified: 'true', given_name: sub, jti: t, ...over }; return t; };

// A phone: its own storage and its own copy of the game's modules.
const net = { up: true, calls: [], hold: null };
globalThis.fetch = async (url, o) => {
  const { fn, args } = JSON.parse(o.body); net.calls.push({ fn, at: Date.now(), last: !!o.keepalive });
  if (!net.up) throw new Error('down');
  const r = server.call(fn, ...args);
  if (net.hold) { const h = net.hold; net.hold = null; await h; }
  return { json: async () => r };
};
const saves = () => net.calls.filter(c => c.fn === 'putSave');
let phones = 0;
async function phone(store = new Map()) {
  const heard = {};
  const hear = (k, f) => { (heard[k] = heard[k] || []).push(f); };
  const page = { hidden: false, documentElement: { dataset: { ver: 'vTest' } }, addEventListener: hear };
  const self = { store, use() {
    globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
    globalThis.document = page; globalThis.window = { addEventListener: hear };
  }, fire: k => (heard[k] || []).forEach(f => f()), page };
  self.use();
  const q = '?phone=' + (++phones);
  // each phone needs separate module state: load the files through a small hook that tags every import with the phone's number
  const { load } = await import('./phone-loader.mjs');
  Object.assign(self, await load(q));
  self.cfg.CFG.api = 'https://server/exec';
  self.st.load();
  self.open = self.acc.initAccount();
  self.asked = []; self.acc.onAccount((w, d) => { if (w === 'choice') self.asked.push(d); });
  return self;
}
const settle = async () => { for (let i = 0; i < 40; i++) await Promise.resolve(); };
const pass = async (t, ms) => { for (let left = ms; left > 0; left -= 1000) { t.mock.timers.tick(Math.min(1000, left)); await settle(); } };
const clock = t => t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: Date.now() + 1e6 * n });

test('which of two games is the further one', () => {
  const a = { shifts: 3, levels: { rnd: 2 }, owned: ['C001'], statues: ['eros'], decided: { x: 1 } };
  assert.ok(covers(a, { shifts: 2, levels: { rnd: 1 }, owned: ['C001'] }));
  assert.ok(covers(a, a)); assert.ok(covers(a, null)); assert.ok(covers(a, {}));
  assert.ok(!covers(a, { ...a, statues: ['hodge'] }));
  assert.ok(!covers(a, { ...a, levels: { cmc: 1 } }));
  assert.ok(!covers({ ...a, decided: {} }, a));
});

test('the timer: the earliest appointment stands, and uploads keep their distance', t => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1e6 });
  const ran = [], p = planner(() => { ran.push(Date.now() - 1e6); p.sent(); });
  p.plan(BIG_WAIT); t.mock.timers.tick(3000); p.plan(SMALL_WAIT); p.plan(BIG_WAIT); t.mock.timers.tick(2000);
  assert.deepEqual(ran, [BIG_WAIT]);                 // small changes did not push it back
  p.plan(BIG_WAIT); t.mock.timers.tick(GAP - 1); assert.equal(ran.length, 1);
  t.mock.timers.tick(1); assert.equal(ran[1] - ran[0], GAP);
  assert.equal(waitFor('upgrade'), BIG_WAIT); assert.equal(waitFor('plots'), SMALL_WAIT);
  assert.equal(retryWait(1, 0), 30000); assert.equal(retryWait(99, 0), 600000);
});

test('a building reaches the sheet by itself, with its plot and coordinates; silence costs nothing', async t => {
  clock(t); net.calls.length = 0;
  const a = await phone();
  await a.acc.googleSignIn(token('ann')); await pass(t, 90000); net.calls.length = 0;
  a.st.gain({ coins: 1e6 }); a.st.upgrade('rnd', 7); a.st.upgrade('rnd', 9);
  a.st.jogged({ coins: 5, seconds: 60, metres: 1500, found: ['nightingale'], toys: ['larry'] });
  await pass(t, 25000);
  assert.equal(saves().length, 1, 'a burst is one parcel');
  const [row] = server.tab('Saves').filter(r => r.player === 'ann');
  assert.equal(row.money, Math.round(a.st.S.coins)); assert.equal(row.buildings, 2); assert.equal(row['R&D'], 2);
  assert.equal(row.statues, 1); assert.match(row.statue_names, /Nightingale/i); assert.equal(row.plushie_names, 'Larry'); assert.equal(row.km_jogged, 1.5);
  const { CITY } = await import('../src/ui/buildings/city.js');
  const b = server.tab('Buildings').filter(r => r.player === 'ann');
  assert.deepEqual(b.map(r => [r.key, r.plot, r.x, r.y]), [['rnd:1', 8, Math.round(CITY.plots[7].x), Math.round(CITY.plots[7].y)], ['rnd:2', 10, Math.round(CITY.plots[9].x), Math.round(CITY.plots[9].y)]]);
  assert.equal(b[0].building, 'Physic garden plot');
  const what = server.tab('Additions').filter(r => r.player === 'ann').map(r => r.what);
  assert.deepEqual(what, ['First save', 'Building', 'Building', 'Statue', 'Plushie']);

  a.st.swapLots(7, 30); await pass(t, 30000); assert.equal(saves().length, 1);
  await pass(t, 35000); assert.equal(saves().length, 2, 'a move goes within a minute');
  const moved = server.tab('Buildings').filter(r => r.player === 'ann' && r.key === 'rnd:1');
  assert.equal(moved.length, 1); assert.equal(moved[0].plot, 31); assert.ok(moved[0].moved_at);
  await pass(t, 600000); assert.equal(saves().length, 2, 'nothing changed, nothing sent');
});

test('a change made while an upload is on its way still goes up', async t => {
  clock(t); const a = await phone();
  await a.acc.googleSignIn(token('bea')); await pass(t, 90000);
  let letGo; net.hold = new Promise(r => { letGo = r; });
  a.st.gain({ coins: 10 }); await pass(t, 21000);
  a.st.gain({ coins: 5 }); letGo(); await settle();
  assert.equal(a.acc.ACC.dirty, true);
  await pass(t, 61000);
  assert.equal(a.acc.ACC.dirty, false);
  assert.equal(server.tab('Saves').find(r => r.player === 'bea').money, 4015);
});

test('lost signal: it keeps trying, slower, and arrives; putting the game away sends at once', async t => {
  clock(t); const a = await phone();
  await a.acc.googleSignIn(token('cat')); await pass(t, 90000); net.calls.length = 0;
  net.up = false; a.st.gain({ coins: 7 }); await pass(t, 300000);
  assert.ok(saves().length >= 3 && saves().length <= 5, 'tries: ' + saves().length);
  net.up = true; await pass(t, 400000);
  assert.equal(a.acc.ACC.dirty, false);
  assert.equal(server.tab('Saves').find(r => r.player === 'cat').money, 4007);
  net.calls.length = 0; a.st.wear('C001'); a.page.hidden = true; a.fire('visibilitychange'); await settle();
  assert.equal(saves().length, 1); assert.equal(saves()[0].last, true);
});

test('two phones, one account: the further game wins by itself, a real fork is asked', async t => {
  clock(t); const a = await phone();
  await a.acc.googleSignIn(token('dee')); a.st.gain({ coins: 1e6 }); a.st.upgrade('cmc'); await pass(t, 30000);
  const b = await phone(); await b.acc.googleSignIn(token('dee')); await settle();
  assert.equal(b.st.S.levels.cmc, 1);                               // the town is on the second phone
  b.st.upgrade('cmc'); b.st.upgrade('supply'); await pass(t, 30000);
  a.use(); await a.open(); await settle();                          // phone A opens again with nothing of its own
  assert.equal(a.st.S.levels.cmc, 2); assert.equal(a.st.S.levels.supply, 1); assert.equal(a.asked.length, 0);
  // now both go on without seeing each other
  a.st.upgrade('lnd'); await pass(t, 30000);
  b.use(); b.st.upgrade('rnd'); await pass(t, 30000);
  assert.equal(b.asked.length, 1); assert.equal(b.asked[0].cloud.stages, 4);
  const before = saves().length; b.st.gain({ coins: 1 }); await pass(t, 120000);
  assert.equal(saves().length, before, 'nothing goes up until the player has chosen'); assert.equal(b.asked.length, 1);
  await b.acc.push(true); assert.equal(b.acc.ACC.dirty, false);
  assert.equal(server.tab('Buildings').filter(r => r.player === 'dee').length, 4);
  assert.ok(server.tab('Additions').some(r => r.player === 'dee' && r.what === 'Another game'));
});

test('two accounts on one phone keep their own games', async t => {
  clock(t); const a = await phone();
  await a.acc.googleSignIn(token('eve')); a.st.gain({ coins: 1e6 }); a.st.upgrade('rnd'); await pass(t, 30000);
  net.up = false; a.st.upgrade('rnd'); await a.acc.logout(); net.up = true;   // her last save did not get through
  await a.acc.googleSignIn(token('fay')); await settle();
  assert.equal(a.st.S.levels.rnd, 0); assert.equal(a.st.S.coins, 4000);
  assert.equal(server.tab('Saves').find(r => r.player === 'fay').buildings, 0);
  await a.acc.logout(); await a.acc.googleSignIn(token('eve')); await settle();
  assert.equal(a.st.S.levels.rnd, 2, 'even the building that never reached the cloud');
  assert.equal(server.tab('Saves').find(r => r.player === 'eve').buildings, 2);
});

test('the sheet takes text as text, survives an older game, and never costs a save', () => {
  const s = server.call('google', token('gus', { given_name: '=IMPORTXML("x")' })), key = s.result.token;
  assert.equal(s.result.user.name[0], "'");
  const save = { levels: { rnd: 1 }, lots: ['rnd:1', '=1+1', null], coins: 12, owned: ['=HYPERLINK("x")'], statues: 'no', decided: null };
  let r = server.call('putSave', key, JSON.stringify(save), { rank: '+1' }, null, false);          // no view: an older game
  assert.equal(r.ok, true);
  const mine = t => server.tab(t).filter(x => x.player_id === server.tab('Saves').at(-1).player_id);
  assert.equal(mine('Buildings').length, 1); assert.equal(mine('Buildings')[0].building, 'rnd:1');
  for (const x of [...mine('Saves'), ...mine('Buildings'), ...mine('Additions')]) for (const v of Object.values(x)) assert.ok(!/^[=+@-]/.test(String(v)), String(v));
  const real = server.ctx.ledger_; server.ctx.ledger_ = () => { throw new Error('sheet is busy'); };
  const err = console.error; console.error = () => {};
  r = server.call('putSave', key, JSON.stringify({ ...save, coins: 99 }), {}, r.result.savedAt, false);
  server.ctx.ledger_ = real; console.error = err;
  assert.equal(r.ok, true); assert.equal(JSON.parse(server.call('loadSave', key).result.save).coins, 99);
  assert.equal(server.call('putSave', key, '[]', {}, r.result.savedAt, false).code, 'BAD_SAVE');
});

const spares = () => { const d = server.folder(server.props.FOLDER_PLAYERS).getFoldersByName('backups'); if (!d.hasNext()) return []; const it = d.next().getFiles(), out = []; while (it.hasNext()) { const f = it.next(); out.push([f.getName().replace(/^save-.{13}-/, '').replace('.json', ''), JSON.parse(f.getBlob().getDataAsString())]); } return out; };

test('a phone whose game is damaged fetches the cloud save and keeps the damaged text', async t => {
  clock(t); const a = await phone();
  await a.acc.googleSignIn(token('hal')); a.st.gain({ coins: 1e6 }); a.st.upgrade('rnd'); await pass(t, 30000);
  a.store.set('crx-save-05', '{"v":4,"coins":12,');
  const b = await phone(a.store); assert.equal(b.st.S.levels.rnd, 0);
  b.st.gain({ coins: 3 });                                          // she plays before the server has answered
  await pass(t, 30000); await b.open(); await settle();
  assert.equal(b.st.S.levels.rnd, 1); assert.equal(b.asked.length, 0);
  assert.equal(server.tab('Saves').find(r => r.player === 'hal').buildings, 1);
  assert.equal(a.store.get('crx-save-05-damaged'), '{"v":4,"coins":12,');
});

test('an older game neither reads nor overwrites a save of a newer kind', async t => {
  clock(t); const a = await phone();
  await a.acc.googleSignIn(token('ivy')); a.st.gain({ coins: 50 }); await pass(t, 30000);
  const key = a.acc.ACC.token, now = server.call('loadSave', key).result;
  const newer = { ...JSON.parse(now.save), v: VERSION + 1, coins: 77 };
  assert.equal(server.call('putSave', key, JSON.stringify(newer), {}, now.savedAt, false).ok, true);
  assert.equal(spares().filter(([n]) => n === 'v' + VERSION).length, 1);
  a.st.gain({ coins: 1 }); await pass(t, 30000);
  assert.equal(JSON.parse(server.call('loadSave', key).result.save).coins, 77);
  assert.match(a.acc.ACC.error, /newer version/); assert.equal(a.st.S.coins, 4051);
  assert.equal(server.call('putSave', key, now.save, {}, 0, true).code, 'OLD_GAME');
});

test('spare copies: one a weekday, and one whenever buildings would disappear', t => {
  clock(t); const key = server.call('google', token('jon')).result.token; let base = null;
  const put = (coins, rnd) => { const r = server.call('putSave', key, JSON.stringify({ v: 4, coins, levels: { rnd }, lots: [] }), {}, base, false); assert.equal(r.ok, true); base = r.result.savedAt; };
  const mine = c => spares().filter(([, s]) => s.coins === c).map(([n]) => n.replace(/\d.*/, ''));
  t.mock.timers.setTime(Date.parse('2027-01-04T10:00:00Z')); put(901, 5);
  t.mock.timers.setTime(Date.parse('2027-01-04T11:00:00Z')); put(902, 5); assert.deepEqual(mine(901), []);
  t.mock.timers.setTime(Date.parse('2027-01-05T09:00:00Z')); put(903, 6); assert.deepEqual(mine(902), ['day']);
  t.mock.timers.setTime(Date.parse('2027-01-05T10:00:00Z')); put(904, 1); assert.deepEqual(mine(903), ['before-']);
});

test('the time she played decides nothing, and two phones keep the longer count of it', async t => {
  clock(t); const a = await phone(); await a.acc.googleSignIn(token('tia')); a.st.playedAt('home', 5000); a.st.playedAt('jog', 9000); net.calls.length = 0; await pass(t, 70000); assert.equal(saves().length, 0, 'no upload for it alone');
  a.st.gain({ coins: 1 }); await pass(t, 70000);
  const b = await phone(); b.st.playedAt('home', 7000); b.st.playedAt('shops', 300); await b.acc.googleSignIn(token('tia')); await settle(); assert.deepEqual(b.st.S.played, { home: 7000, jog: 9000, shops: 300 }); assert.equal(b.asked.length, 0);
  b.st.jogged({ purse: 0, seconds: 60, metres: 900, ms: 61000 }); await pass(t, 70000);
  a.use(); a.st.playedAt('jog', 1000); await a.open(); await settle(); assert.equal(a.asked.length, 0, 'nothing to choose'); assert.deepEqual(a.st.S.played, { home: 7000, jog: 10000, shops: 300 }); assert.equal(a.st.S.times['jog:run'].best[0].ms, 61000);
});

// ---- the step from one purse to two (version 4 to 5 of the save) ----
// A real game as v0.17.1 left it, sent up the way that version did.
const OLD = JSON.parse(readFileSync(new URL('./saves/v0.17.1.json', import.meta.url)));
const sendOld = (key, save, base = null) => { const r = server.call('putSave', key, JSON.stringify(save), { rank: 'City', shifts: save.shifts }, base, false); assert.equal(r.ok, true); return r.result.savedAt; };
const line = who => server.tab('Saves').find(r => r.player === who);
const same = (a, b) => { for (const k of ['coins', 'purse', 'known', 'shifts', 'levels', 'owned', 'told', 'titles']) assert.deepEqual(a.st.S[k], b.st.S[k], k); };

test('one purse becomes two: the same on both phones, paid once, and the sheet can read it', async t => {
  clock(t); sendOld(server.call('google', token('kim')).result.token, OLD);
  assert.equal(line('kim').money, OLD.coins); assert.equal(line('kim').her_purse, ''); assert.equal(line('kim').known_by, '');
  const a = await phone(); await a.acc.googleSignIn(token('kim')); await settle();
  const b = await phone(); await b.acc.googleSignIn(token('kim')); await settle();
  same(a, b); assert.equal(a.st.S.coins, OLD.coins); assert.ok(a.st.S.purse > 40); assert.ok(a.st.S.known > 1000); assert.equal(a.st.S.note, 'purses');
  const pay = a.st.S.purse;
  a.use(); a.st.patch({ note: '' }); a.st.gain({ coins: 700, purse: 60, people: 900 }); assert.ok(a.st.buyOutfit({ id: 'C014', price: 95 })); a.st.toldTitles(a.st.newTitles()); await pass(t, 70000);
  assert.equal(a.st.S.purse, pay - 35);
  assert.equal(line('kim').her_purse, pay - 35); assert.equal(line('kim').known_by, a.st.S.known); assert.equal(line('kim').money, OLD.coins + 700);
  const log = server.tab('Additions').filter(r => r.player === 'kim' && r.what === 'Outfit'); assert.equal(log.length, 1); assert.equal(log[0].her_purse, pay - 35); assert.equal(log[0].money, OLD.coins + 700);
  b.use(); await b.open(); await settle(); same(a, b); assert.equal(b.asked.length, 0, 'nothing to choose'); assert.equal(b.st.S.note, '');
  // opening it again and again pays nothing more, not even when her purse is empty
  a.use(); a.st.patch({ purse: 0 }); await pass(t, 70000); for (let i = 0; i < 3; i++) { a.st.load(); assert.equal(a.st.S.purse, 0); }
  assert.equal(spares().find(([n, s]) => n === 'v4' && s.coins === OLD.coins)[1].purse, undefined, 'and her game as it was is kept');
});

test('an old game that never went up meets one with two purses', async t => {
  clock(t); const key = server.call('google', token('lee')).result.token, base = sendOld(key, OLD), who = JSON.stringify({ token: key, user: { name: 'lee', email: 'lee@gmail.com' }, syncedAt: base, dirty: true });
  const further = { ...OLD, coins: 5000, shifts: 14, levels: { ...OLD.levels, supply: 3 }, lots: OLD.lots.map((v, i) => (i === 3 ? 'supply:3' : v)) };
  const a = await phone(); await a.acc.googleSignIn(token('lee')); a.st.patch({ mode: 0 }); await pass(t, 70000); assert.equal(JSON.parse(server.call('loadSave', key).result.save).v, VERSION);
  // this phone played two shifts more with the old version, and its last upload was refused: the server had a newer kind
  const o = server.call('putSave', key, JSON.stringify(further), {}, base, true); assert.equal(o.code, 'OLD_GAME');
  const b = await phone(new Map([['crx-save-05', JSON.stringify(further)], ['crx-account', who]]));
  await b.open(); await pass(t, 30000);
  assert.equal(b.asked.length, 0, 'it holds everything the other has'); assert.equal(b.st.S.levels.supply, 3); assert.equal(b.st.S.coins, 5000); assert.equal(line('lee').buildings, 19); assert.equal(line('lee').her_purse, b.st.S.purse);
  // the other way round: an old copy with less in it takes the newer game, although that one is still of the old kind
  const key2 = server.call('google', token('moe')).result.token; sendOld(key2, further);
  const c = await phone(new Map([['crx-save-05', JSON.stringify(OLD)], ['crx-account', JSON.stringify({ token: key2, user: { name: 'moe', email: 'moe@gmail.com' }, syncedAt: 1, dirty: false })]]));
  await c.open(); await settle(); assert.equal(c.asked.length, 0); assert.equal(c.st.S.levels.supply, 3); assert.equal(c.st.S.shifts, 14);
});

test('a sheet from before gets the new columns at its right end, and nothing of the owner is touched', () => {
  const s = makeServer({ props: { ROOT_FOLDER_ID: 'root', GOOGLE_CLIENT_ID: AUD, ADMIN_EMAILS: 'owner@gmail.com' }, tokeninfo: url => ({ code: 200, body: JSON.stringify(book[decodeURIComponent(url.split('id_token=')[1])]) }) });
  s.ctx.setup(); const ss = s.ctx.playersBook_(), L = s.ctx.LEDGER;
  for (const tab of ['Saves', 'Buildings', 'Additions']) ss.insertSheet(tab).appendRow([...L[tab], ...(tab === 'Saves' ? ['my notes'] : [])]);
  const key = s.call('google', token('ned')).result.token, put = (save, base) => { const r = s.call('putSave', key, JSON.stringify(save), {}, base, false, { honours: { 5: 'Neighbourhood pharmacist', 15: 'City hero' }, titles: ['Neighbourhood pharmacist', 'City hero'] }); assert.equal(r.ok, true); return r.result.savedAt; };
  const saves = ss.getSheetByName('Saves'), log = ss.getSheetByName('Additions');
  let at = put({ v: 5, coins: 10, purse: 7.5, known: 12, levels: { rnd: 1 }, lots: ['rnd:1'], told: [15], titles: 1 }, null);
  assert.deepEqual(saves.rows[0].slice(-3), ['my notes', 'her_purse', 'known_by']); assert.equal(log.rows[0].at(-1), 'her_purse');
  saves.rows[1][L.Saves.length] = 'a friend';
  at = put({ v: 5, coins: 10, purse: 9, known: 90, levels: { rnd: 1 }, lots: ['rnd:1'], told: [15, 5], titles: 2 }, at);
  assert.equal(saves.rows.length, 2); assert.deepEqual(saves.rows[1].slice(-3), ['a friend', 9, 90]); assert.equal(saves.rows[0].filter(h => h === 'her_purse').length, 1);
  assert.deepEqual(log.rows.at(-1).slice(3), ['Title', 'Neighbourhood pharmacist', 10, 9], 'the title that came last, not the highest one');
});
