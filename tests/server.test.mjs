// The server's sign-in and the gate on her files, run from Code.gs as written.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeServer } from './gas-stub.mjs';

const AUD = 'test-client.apps.googleusercontent.com';
const claims = (over = {}) => ({ aud: AUD, iss: 'https://accounts.google.com', exp: String(Math.floor(Date.now() / 1000) + 3000), sub: '1001', email: 'Friend@gmail.com', email_verified: 'true', given_name: 'Friend', jti: Math.random().toString(36), ...over });
// A "token" here is just a key into this table; Google's answer about it is what the script must judge.
function server(extra = {}) {
  const book = {};
  const s = makeServer({ props: { ROOT_FOLDER_ID: 'root', GOOGLE_CLIENT_ID: AUD, ADMIN_EMAILS: 'owner@gmail.com', ...extra },
    tokeninfo: url => { const t = decodeURIComponent(url.split('id_token=')[1]); return book[t] ? { code: 200, body: JSON.stringify(book[t]) } : { code: 400, body: '{"error":"invalid_token"}' }; } });
  s.ctx.setup();
  let n = 0;
  s.token = c => { const t = `aaa.bbb.c${n++}`; book[t] = c; return t; };
  s.signIn = (over) => s.call('google', s.token(claims(over)));
  s.putKit = (name, data) => s.folder(s.props.FOLDER_PRIVATE).getFoldersByName('kit').next().createFile(name, Buffer.from(data));
  return s;
}

test('a real Google token makes an account that is not approved', () => {
  const s = server(), r = s.signIn();
  assert.equal(r.ok, true);
  assert.deepEqual({ ...r.result.user, savedAt: 0 }, { name: 'Friend', email: 'friend@gmail.com', approved: false, admin: false, savedAt: 0 });
  assert.equal(s.call('me', r.result.token).result.email, 'friend@gmail.com');
  // the sheet holds a fingerprint, never the session key itself
  assert.ok(!JSON.stringify(s.players().rows).includes(r.result.token));
});

test('tokens that must be refused', () => {
  const s = server();
  const no = (c, code) => { const r = s.call('google', typeof c === 'string' ? c : s.token(c)); assert.equal(r.ok, false); assert.equal(r.code, code); };
  no('not-a-token', 'BAD_TOKEN');
  no('aaa.bbb.unknown', 'BAD_TOKEN');                                   // Google does not know it
  no(claims({ aud: 'someone-else.apps.googleusercontent.com' }), 'BAD_TOKEN'); // made for another app
  no(claims({ iss: 'https://evil.example' }), 'BAD_TOKEN');
  no(claims({ exp: String(Math.floor(Date.now() / 1000) - 5) }), 'BAD_TOKEN');
  no(claims({ email_verified: 'false' }), 'UNVERIFIED');
  no(claims({ email: '' }), 'UNVERIFIED');
  const t = s.token(claims());
  assert.equal(s.call('google', t).ok, true);
  assert.equal(s.call('google', t).code, 'BAD_TOKEN');                  // the same token twice
});

test('with no client id on the server nobody signs in', () => {
  const s = server({ GOOGLE_CLIENT_ID: '' });
  s.ctx.GOOGLE_CLIENT_ID = ''; // the line in Code.gs too
  assert.equal(s.signIn().code, 'NOT_SET');
});

test('password sign-in is gone', () => {
  const s = server();
  assert.equal(s.call('login', { who: 'x', password: 'y' }).code, 'UNKNOWN');
  assert.equal(s.call('register', { name: 'xx', password: 'yyyyyy' }).code, 'UNKNOWN');
});

test('her files: only a ticked, signed-in account receives them', () => {
  const s = server();
  s.putKit('kit.json', '{"a":1}'); s.putKit('A000_head.glb', 'HEADBYTES'); s.ctx.indexKit();
  assert.equal(s.call('kitInfo', '').code, 'SIGNED_OUT');
  assert.equal(s.call('kitFiles', 'made-up', ['kit.json']).code, 'SIGNED_OUT');
  const tok = s.signIn().result.token;
  assert.equal(s.call('kitInfo', tok).code, 'NOT_APPROVED');
  assert.equal(s.call('kitFiles', tok, ['kit.json']).code, 'NOT_APPROVED');
  // the owner ticks the box
  const sh = s.players(), col = sh.rows[0].indexOf('approved');
  sh.rows[1][col] = true;
  const info = s.call('kitInfo', tok).result;
  assert.deepEqual(info.files, { 'kit.json': 7, 'A000_head.glb': 9 });
  assert.deepEqual(Object.keys(info.at).sort(), ['A000_head.glb', 'kit.json']);
  assert.ok(!JSON.stringify(info).includes('fl-'), 'no Drive id leaves the server');
  const got = s.call('kitFiles', tok, ['A000_head.glb', '../secret', 'constructor']).result;
  assert.equal(Buffer.from(got.files['A000_head.glb'].b64, 'base64').toString(), 'HEADBYTES');
  assert.equal(got.files['../secret'], null); assert.equal(got.files.constructor, null);
  // untick: refused at the very next request, with the same session
  sh.rows[1][col] = false;
  assert.equal(s.call('kitFiles', tok, ['kit.json']).code, 'NOT_APPROVED');
  // signed out: the key is dead
  sh.rows[1][col] = true; s.call('logout', tok);
  assert.equal(s.call('kitFiles', tok, ['kit.json']).code, 'SIGNED_OUT');
});

test('big files travel in several answers', () => {
  const s = server();
  s.putKit('a.glb', 'x'.repeat(2000000)); s.putKit('b.glb', 'y'.repeat(2000000)); s.putKit('c.glb', 'z'.repeat(5000000)); s.ctx.indexKit();
  const tok = s.signIn({ email: 'owner@gmail.com', sub: '1' }).result.token; // the owner counts as approved
  const one = s.call('kitFiles', tok, ['a.glb', 'b.glb', 'c.glb']).result;
  assert.deepEqual(one.left, ['b.glb', 'c.glb']);
  const two = s.call('kitFiles', tok, one.left).result;
  assert.deepEqual(two.left, ['c.glb']);
  assert.equal(s.call('kitFiles', tok, two.left).result.files['c.glb'].b64.length > 6e6, true);
});

test('an old password row is taken over by its verified address, and old sessions die', () => {
  const s = server(), sh = s.players(), head = sh.rows[0];
  const row = head.map(() => ''); const set = (k, v) => { row[head.indexOf(k)] = v; };
  set('id', 'old1'); set('email', 'friend@gmail.com'); set('name', 'Old name'); set('approved', true);
  set('token', s.ctx.sha_('stolen-session')); set('token_expires', new Date(Date.now() + 9e9).toISOString());
  sh.appendRow(row);
  assert.equal(s.call('me', 'stolen-session').code, 'SIGNED_OUT'); // no Google account behind it
  const r = s.signIn().result;
  assert.equal(r.user.name, 'Old name'); assert.equal(r.user.approved, true);
  assert.equal(sh.rows.length, 2, 'no second row');
  assert.equal(s.call('me', 'stolen-session').code, 'SIGNED_OUT');
  // someone else's Google account with another address does not get that row
  assert.equal(s.signIn({ sub: '2002', email: 'other@gmail.com' }).result.user.approved, false);
});

test('the owner page answers the owner only', () => {
  const s = server();
  const friend = s.signIn().result.token;
  assert.equal(s.call('admin', friend).code, 'NOT_OWNER');
  assert.equal(s.call('adminApprove', friend, 'x', true).code, 'NOT_OWNER');
  assert.equal(s.call('admin', '').code, 'SIGNED_OUT');
  // an account that only claims the owner's address, unverified, never gets in
  assert.equal(s.signIn({ sub: '9', email: 'owner@gmail.com', email_verified: 'false' }).code, 'UNVERIFIED');
  const owner = s.signIn({ sub: '1', email: 'owner@gmail.com', given_name: 'Owner' }).result.token;
  const d = s.call('admin', owner).result;
  assert.equal(d.counts.players, 2); assert.equal(d.counts.approved, 1);
  const p = d.players.find(x => x.email === 'friend@gmail.com');
  assert.equal(p.approved, false); assert.equal(p.logins, 1);
  assert.ok(!('token' in p) && !JSON.stringify(d).includes('google_sub'));
  assert.equal(s.call('adminApprove', owner, p.id, true).result.approved, true);
  assert.equal(s.call('kitInfo', friend).ok, true);
  assert.equal(s.call('adminApprove', owner, p.id, false).result.approved, false);
  assert.equal(s.call('adminIndexKit', friend).code, 'NOT_OWNER');
  s.putKit('new.glb', 'abc');
  assert.equal(s.call('adminIndexKit', owner).result.files, 1);
  assert.equal(s.call('kitInfo', friend).code, 'NOT_APPROVED');
});

const SCREEN = { SCREEN_ON: '1', SCREEN_QUESTION: 'Which one?', SCREEN_OPTIONS: 'red|green|blue|grey', SCREEN_ANSWER: 'Green', SCREEN_NAMES: 'maple, birch' };
test('the friends\' question lets in a known name with the right answer, and nobody else', () => {
  const s = server(SCREEN);
  const known = s.signIn({ sub: '21', email: 'someone@gmail.com', given_name: 'Maple Tree' }).result.token;
  const q = s.call('screen', known).result;
  assert.equal(q.question, 'Which one?'); assert.deepEqual([...q.options].sort(), ['blue', 'green', 'grey', 'red']);
  assert.ok(!JSON.stringify(q).toLowerCase().includes('maple'));
  assert.equal(s.call('kitInfo', known).code, 'NOT_APPROVED');
  const yes = s.call('screenAnswer', known, 'green').result;
  assert.equal(yes.approved, true); assert.equal(yes.user.approved, true);
  assert.equal(s.call('kitInfo', known).ok, true);
  // the address counts too
  const byMail = s.signIn({ sub: '22', email: 'old.birch88@gmail.com', given_name: 'Q' }).result.token;
  assert.equal(s.call('screenAnswer', byMail, 'green').result.approved, true);
  // right answer, unknown name: no, and not told why
  const other = s.signIn({ sub: '23', email: 'x@gmail.com', given_name: 'Rowan' }).result.token;
  assert.deepEqual(s.call('screenAnswer', other, 'green').result, { approved: false, left: 1 });
  assert.deepEqual(s.call('screenAnswer', other, 'green').result, { approved: false, left: 0 });
  assert.equal(s.call('screen', other).result.closed, true);
  assert.equal(s.call('kitInfo', other).code, 'NOT_APPROVED');
  assert.equal(s.call('screen', '').code, 'SIGNED_OUT');
});
test('two wrong answers close the question, even for a known name', () => {
  const s = server(SCREEN);
  const t = s.signIn({ sub: '31', given_name: 'Birch' }).result.token;
  assert.equal(s.call('screenAnswer', t, 'red').result.left, 1);
  assert.equal(s.call('screenAnswer', t, 'blue').result.left, 0);
  assert.deepEqual(s.call('screenAnswer', t, 'green').result, { approved: false, left: 0 });
  assert.equal(s.call('kitInfo', t).code, 'NOT_APPROVED');
});
test('the question is off unless switched on and filled in; the owner holds the switch', () => {
  const off = server({ ...SCREEN, SCREEN_ON: '0' });
  const t = off.signIn({ sub: '41', given_name: 'Maple' }).result.token;
  assert.equal(off.call('screen', t).result.closed, true);
  assert.equal(off.call('screenAnswer', t, 'green').result.approved, false);
  assert.equal(off.call('adminScreen', t, true).code, 'NOT_OWNER');
  const owner = off.signIn({ sub: '1', email: 'owner@gmail.com' }).result.token;
  assert.deepEqual(off.call('adminScreen', owner, true).result, { on: true, ready: true });
  assert.equal(off.call('screenAnswer', t, 'green').result.approved, true);
  const d = off.call('admin', owner).result.screen;
  assert.deepEqual(d, { on: true, ready: true, names: 2, letIn: 1 });
  assert.equal(off.call('adminScreen', owner, false).result.on, false);
  // nothing filled in: on does nothing
  const bare = server({ SCREEN_ON: '1' });
  assert.equal(bare.call('screen', bare.signIn({ sub: '51', given_name: 'Maple' }).result.token).result.closed, true);
});
test('the open door lets anybody in until the owner closes it; those inside stay, those put out stay out', () => {
  const s = server(SCREEN);
  const owner = s.signIn({ sub: '1', email: 'owner@gmail.com' }).result.token;
  const a = s.signIn({ sub: '61', email: 'a@gmail.com', given_name: 'Rowan' }).result.token;
  assert.equal(s.call('adminOpen', a, true).code, 'NOT_OWNER');
  assert.equal(s.call('adminOpen', '', true).code, 'SIGNED_OUT');
  assert.ok(s.call('screen', a).result.question);                       // closed: the question, as before
  assert.equal(s.call('admin', owner).result.open.on, false);
  assert.equal(s.call('adminOpen', owner, true).result.on, true);
  assert.equal(s.call('screen', '').code, 'SIGNED_OUT');                // open is still for signed-in accounts only
  assert.deepEqual(s.call('screen', a).result, { approved: true });
  assert.equal(s.call('me', a).result.approved, true);
  assert.notEqual(s.call('kitInfo', a).code, 'NOT_APPROVED');
  const d = s.call('admin', owner).result;
  assert.equal(d.open.letIn, 1); assert.ok(d.open.since);
  // unticked by hand while it is open: not let back in, until ticked again
  const id = d.players.find(p => p.email === 'a@gmail.com').id;
  s.call('adminApprove', owner, id, false);
  assert.ok(!s.call('screen', a).result.approved);
  s.call('adminApprove', owner, id, true); s.call('adminApprove', owner, id, true);
  assert.equal(s.call('screen', a).result.approved, true);
  // closed again: a new account waits, the one inside stays
  assert.equal(s.call('adminOpen', owner, false).result.on, false);
  const b = s.signIn({ sub: '62', email: 'b@gmail.com', given_name: 'Hazel' }).result.token;
  assert.ok(!s.call('screen', b).result.approved);
  assert.equal(s.call('kitInfo', b).code, 'NOT_APPROVED');
  assert.equal(s.call('me', a).result.approved, true);
});
test('running setup again keeps the ticks and packs players at the top', () => {
  const s = server();
  const owner = s.signIn({ sub: '1', email: 'owner@gmail.com' }).result.token;
  const friend = s.signIn().result.token;
  const id = s.call('admin', owner).result.players.find(p => p.email === 'friend@gmail.com').id;
  s.call('adminApprove', owner, id, true);
  const sh = s.players(); sh.rows.splice(1, 0, [], []); // blank rows above, as the old checkbox column left them
  s.ctx.setup();
  assert.equal(sh.rows[1].length > 0 && !!sh.rows[1][0], true);
  assert.equal(s.call('kitInfo', friend).ok, true);
  assert.equal(s.call('me', owner).ok, true);
});
test('an account whose Google id was stored bare or rounded is still the same account', () => {
  const s = server(), big = '117257547297024564494';
  s.signIn({ sub: big, email: 'a@gmail.com' });
  const sh = s.players(), g = sh.rows[0].indexOf('google_sub');
  assert.equal(sh.rows[1][g], 'g:' + big);
  sh.rows[1][g] = Number(big); // what Sheets did to a bare id
  assert.equal(s.signIn({ sub: big, email: 'a@gmail.com' }).ok, true);
  assert.equal(sh.rows.length, 2); assert.equal(sh.rows[1][g], 'g:' + big);
  sh.rows[1][g] = big;
  s.signIn({ sub: big, email: 'a@gmail.com' }); assert.equal(sh.rows.length, 2);
  // another Google account is another row
  s.signIn({ sub: '117257547297024564495', email: 'b@gmail.com' }); assert.equal(sh.rows.length, 3);
});

test('the dense files of a laptop: a kit of their own, behind the same tick, that nobody meets without asking', () => {
  const s = server(); s.putKit('kit.json', '{}'); s.putKit('C001.glb', 'light'); s.ctx.indexKit();
  const tok = s.signIn().result.token, sh = s.players(); assert.equal(s.call('kitInfo', tok, 'hd').code, 'NOT_APPROVED'); assert.equal(s.call('kitFiles', tok, ['C001.glb'], 'hd').code, 'NOT_APPROVED');
  sh.rows[1][sh.rows[0].indexOf('approved')] = true;
  assert.deepEqual(s.call('kitInfo', tok, 'hd').result, { version: '', files: {}, at: {}, which: 'hd' });      // no such folder yet
  const was = s.call('kitInfo', tok).result, hd = s.folder(s.props.FOLDER_PRIVATE).createFolder('kit-hd'); hd.createFile('hd.json', Buffer.from('{"v":1}')); hd.createFile('C001.glb', Buffer.from('dense one')); s.ctx.indexKit();
  assert.deepEqual(s.call('kitInfo', tok, 'hd').result.files, { 'hd.json': 7, 'C001.glb': 9 });
  assert.deepEqual(s.call('kitInfo', tok).result, was);      // a phone is told of nothing new, and fetches nothing anew
  const text = r => Buffer.from(r.result.files['C001.glb'].b64, 'base64').toString();
  assert.equal(text(s.call('kitFiles', tok, ['C001.glb'], 'hd')), 'dense one'); assert.equal(text(s.call('kitFiles', tok, ['C001.glb'])), 'light');
  assert.equal(s.call('kitFiles', tok, ['hd.json']).result.files['hd.json'], null);
});

test('the finest files (Better quality) are a third kit, apart from the other two', () => {
  const s = server(); s.putKit('C001.glb', 'light'); s.ctx.indexKit(); const tok = s.signIn().result.token, sh = s.players(), priv = s.folder(s.props.FOLDER_PRIVATE);
  assert.equal(s.call('kitInfo', tok, 'max').code, 'NOT_APPROVED'); sh.rows[1][sh.rows[0].indexOf('approved')] = true;
  assert.deepEqual(s.call('kitInfo', tok, 'max').result, { version: '', files: {}, at: {}, which: 'max' });
  priv.createFolder('kit-hd').createFile('C001.glb', Buffer.from('dense')); priv.createFolder('kit-max').createFile('C001.glb', Buffer.from('finest')); s.ctx.indexKit();
  const text = (...w) => Buffer.from(s.call('kitFiles', tok, ['C001.glb'], ...w).result.files['C001.glb'].b64, 'base64').toString();
  assert.deepEqual([text(), text('hd'), text('max'), text('anything else'), text('constructor')], ['light', 'dense', 'finest', 'light', 'light']);
});

test('a newer kit keeps the files that did not change', async () => {
  const { unchanged } = await import('../src/core/kit.js');
  const old = { version: 'a', sizes: { x: 1, y: 2, z: 3, gone: 4 }, at: { x: 10, y: 10, z: 10, gone: 10 } };
  assert.deepEqual(unchanged(old, { version: 'b', sizes: { x: 1, y: 2, z: 5, w: 1 }, at: { x: 10, y: 11, z: 10, w: 11 } }), ['x']);
  assert.deepEqual(unchanged({ ...old, at: undefined }, { ...old, version: 'b' }), []);
  assert.deepEqual(unchanged(old, { ...old, version: 'b', at: undefined }), []);
});
