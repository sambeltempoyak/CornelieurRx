// The owner's page. This file and its address are public, like the whole
// site; it carries no data. Everything shown comes from the game server,
// which answers only a signed-in Google account whose verified email is in
// the server's ADMIN_EMAILS. Anyone else who opens the page sees the door.
import { listInBrowser } from '../src/core/google.js';

const KEY = 'crx-admin';
const $ = id => document.getElementById(id);
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
const EXEC = /^https:\/\/script\.google(usercontent)?\.com\/macros\/s\/[\w-]+\/(exec|dev)$/;
const CLIENT = /^[\w-]+\.apps\.googleusercontent\.com$/;
let cfg = { api: '', googleClientId: '' }, token = '';

async function post(fn, ...args) {
  const res = await fetch(cfg.api, { method: 'POST', body: JSON.stringify({ fn, args }), headers: { 'Content-Type': 'text/plain;charset=utf-8' }, redirect: 'follow' });
  const body = await res.json();
  if (!body.ok) { const e = new Error(body.error || 'The server said no.'); e.code = body.code; throw e; }
  return body.result;
}
const ago = t => {
  if (!t) return 'never';
  const m = Math.round((Date.now() - new Date(t).getTime()) / 60000);
  return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : m < 43200 ? `${Math.round(m / 1440)} d ago` : new Date(t).toLocaleDateString('en-GB');
};
const day = t => (t ? new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '');

function door(message) {
  $('board').hidden = true; $('door').hidden = false; $('who').textContent = '';
  const m = $('doorMsg'); m.hidden = !message; m.textContent = message || '';
  if (!cfg.googleClientId) { m.hidden = false; m.textContent = 'Google sign-in is not set up for this site yet.'; return; }
  const draw = () => {
    google.accounts.id.initialize({ client_id: cfg.googleClientId, ux_mode: 'popup', use_fedcm_for_button: listInBrowser(), callback: async r => {
      m.hidden = false; m.textContent = 'Checking with the server…';
      try { token = (await post('google', r.credential)).token; localStorage.setItem(KEY, token); await show(); }
      catch (e) { m.textContent = e.message; }
    } });
    $('gBtn').innerHTML = '';
    google.accounts.id.renderButton($('gBtn'), { theme: 'outline', size: 'large', shape: 'pill', text: 'signin_with' });
  };
  if (globalThis.google?.accounts?.id) return draw();
  const s = el('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = draw;
  s.onerror = () => { m.hidden = false; m.textContent = 'Could not reach Google.'; };
  document.head.appendChild(s);
}

function tile(n, label, warm) { const t = el('div', null, 'tile' + (warm ? ' warm' : '')); t.append(el('b', String(n)), el('span', label)); return t; }
function fact(k, v) { const d = el('div'); d.append(el('span', k), el('span', v)); return d; }

function draw(d) {
  const b = $('board'); b.innerHTML = ''; b.hidden = false; $('door').hidden = true;
  $('who').textContent = `Read ${new Date(d.time).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}. Only your Google account can see this.`;
  const waiting = d.players.filter(p => p.google && !p.approved).length;
  const tiles = el('div', null, 'tiles');
  tiles.append(tile(d.counts.players, 'players'), tile(d.counts.week, 'signed in this week'), tile(d.counts.approved, 'may see her model'),
    tile(waiting, 'not approved', waiting > 0), tile(d.kit.files, `her files (${(d.kit.kb / 1024).toFixed(1)} MB)`), tile(d.content.medicines ?? 0, 'medicines live'));
  b.append(tiles);

  // The open door: anybody who signs in, until it is closed here.
  if (d.open) {
    const o = d.open, obox = el('div', null, 'bar'), ob = el('button', o.on ? 'Close the login' : 'Open the login to anybody', o.on ? '' : 'ghost');
    b.append(el('h2', o.on ? 'Login: open to anybody' : 'Login: closed'));
    b.append(el('p', o.on
      ? `Open${o.since ? ` since ${new Date(o.since).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}` : ''}. Anybody who signs in with Google is let in at once and receives her model. ${o.letIn} let in this way so far. Close it when your friends are in; they stay in.`
      : `Only your tick or the friends' question lets someone in. Open it, and anybody who signs in with Google comes in at once and receives her model.${o.letIn ? ` ${o.letIn} came in while it was open; untick them below if you wish.` : ''}`, o.on ? 'msg' : 'muted'));
    ob.onclick = async () => {
      ob.disabled = true;
      try { await post('adminOpen', token, !o.on); show(); } catch (e) { ob.textContent = e.message; ob.disabled = false; }
    };
    obox.append(ob); b.append(obox);
  }

  b.append(el('h2', 'Status'));
  const f = el('div', null, 'facts');
  f.append(fact('Google sign-in', d.server.google ? 'on' : 'not set on the server'),
    fact('Content version', d.server.contentVersion || 'nothing published'),
    fact('Published', d.server.publishedAt ? ago(d.server.publishedAt) : 'never'),
    fact('Her kit version', d.kit.version || (d.kit.error ? 'not readable' : 'none')),
    fact('Cases', String(d.content.cases ?? 0)), fact('Storylines', String(d.content.storylines ?? 0)),
    fact('Conditions', String(d.content.conditions ?? 0)), fact('Clients', String(d.content.clients ?? 0)),
    fact('Her lines', String(d.content.lines ?? 0)), fact('Listed assets', String(d.content.assets ?? 0)));
  b.append(f);
  if (!d.kit.files) b.append(el('p', 'Her kit folder is empty or not indexed: put her files in 70 PRIVATE/kit and run indexKit() in the script.', 'msg'));

  // The friends' question: a weak lock for a few days, with its switch here.
  const sc = d.screen || {};
  b.append(el('h2', "Friends' question"));
  const sbox = el('div', null, 'bar'), sw = el('button', sc.on ? 'Turn it off' : 'Turn it on', sc.on ? '' : 'ghost');
  b.append(el('p', !sc.ready ? 'Not filled in on the server, so nobody is let in without your tick.'
    : sc.on ? `On. A signed-in account whose Google name or address contains one of ${sc.names} names, and that picks the right answer, is approved by itself. ${sc.letIn || 0} let in this way so far. Anyone can type any name into a Google account, so this is a weak lock: turn it off once your friends are in.`
      : `Off. Only your tick lets someone in. ${sc.letIn || 0} were let in by the question while it was on; untick them below if you wish.`, sc.on ? 'msg' : 'muted'));
  sw.disabled = !sc.ready;
  sw.onclick = async () => {
    sw.disabled = true;
    try { await post('adminScreen', token, !sc.on); show(); } catch (e) { sw.textContent = e.message; sw.disabled = false; }
  };
  sbox.append(sw); b.append(sbox);

  b.append(el('h2', 'Players'));
  const wrap = el('div', null, 'wrap'), table = el('table'), head = el('tr');
  ['Her model', 'Name', 'Last sign-in', 'Sign-ins', 'Joined', 'Game', 'Saved'].forEach(h => head.append(el('th', h)));
  table.append(head);
  [...d.players].sort((a, z) => String(z.lastLogin).localeCompare(String(a.lastLogin))).forEach(p => {
    const tr = el('tr'), c0 = el('td'), lab = el('label', null, 'tick'), box = el('input');
    box.type = 'checkbox'; box.checked = !!p.approved; box.disabled = p.admin || !p.id;
    box.onchange = async () => {
      box.disabled = true;
      try { box.checked = (await post('adminApprove', token, p.id, box.checked)).approved; }
      catch (e) { box.checked = !box.checked; alert(e.message); if (e.code === 'SIGNED_OUT' || e.code === 'NOT_OWNER') door(e.message); }
      box.disabled = false;
    };
    lab.append(box, el('span', p.admin ? 'owner' : '')); c0.append(lab);
    const c1 = el('td'); c1.append(el('span', p.name || '(no name)'));
    if (!p.google) c1.append(el('span', 'old account', 'tag old'));
    c1.append(el('small', p.email || 'no email'));
    if (/friends' question/.test(p.note || '')) c1.append(el('span', 'by the question', 'tag old'));
    if (/while the door was open/.test(p.note || '')) c1.append(el('span', 'while open', 'tag old'));
    const c2 = el('td', ago(p.lastLogin)); if (p.devices) c2.append(el('small', `${p.devices} ${p.devices === 1 ? 'device' : 'devices'} signed in`));
    const c5 = el('td', p.rank || ''); c5.append(el('small', `${p.shifts} shifts, ${p.stages} levels`));
    tr.append(c0, c1, c2, el('td', String(p.logins)), el('td', day(p.registered)), c5, el('td', p.savedAt ? ago(p.savedAt) : 'no save'));
    table.append(tr);
  });
  wrap.append(table); b.append(wrap);
  b.append(el('p', 'A tick lets that account receive her model. Untick and her files are refused from the next request, and removed from that phone the next time it opens the game online. A copy someone already saved elsewhere cannot be taken back.', 'muted'));

  const bar = el('div', null, 'bar'), again = el('button', 'Read again'), out = el('button', 'Sign out', 'ghost');
  again.onclick = () => show();
  out.onclick = async () => { try { await post('logout', token); } catch (e) { /* ends on its own */ } token = ''; localStorage.removeItem(KEY); door(''); };
  const kit = el('button', 'Her files changed', 'ghost');
  kit.title = 'Reads 70 PRIVATE/kit again after files were added or replaced';
  kit.onclick = async () => {
    kit.disabled = true; kit.textContent = 'Reading the folder…';
    try { const r = await post('adminIndexKit', token); kit.textContent = `${r.files} files, version ${r.version}`; setTimeout(show, 1500); }
    catch (e) { kit.textContent = e.message; kit.disabled = false; }
  };
  bar.append(again, kit, out); b.append(bar);
}

async function show() {
  try { draw(await post('admin', token)); }
  catch (e) {
    if (e.code === 'NOT_OWNER') { try { await post('logout', token); } catch (x) { /* fine */ } }
    token = ''; localStorage.removeItem(KEY);
    door(e.code === 'SIGNED_OUT' ? '' : e.message || 'Could not reach the server.');
  }
}

(async () => {
  try {
    const file = await (await fetch('../config.json', { cache: 'no-cache' })).json();
    if (EXEC.test(String(file.api || '').trim())) cfg.api = file.api.trim();
    if (CLIENT.test(String(file.googleClientId || '').trim())) cfg.googleClientId = file.googleClientId.trim();
  } catch (e) { /* shown below */ }
  if (!cfg.api) { $('door').hidden = false; $('doorMsg').hidden = false; $('doorMsg').textContent = 'The game server is not set in config.json.'; return; }
  token = localStorage.getItem(KEY) || '';
  if (token) await show(); else door('');
})();
