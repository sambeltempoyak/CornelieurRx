// The door: the first screen, before the town. Sign in with Google, be let in
// (the owner's tick, or the friends' question while he keeps it on), then all
// of what she needs at once comes onto this phone behind one progress bar, and she
// says hello. Her other clothes follow while the game is played. A private build that carries
// her files in a folder has no door.
import { ACC, signedIn, googleSignIn, logout, post, refreshMe, onAccount } from '../core/account.js';
import { googleButton, googleReady, googleForget } from '../core/google.js';
import { CFG, loadConfig } from '../core/config.js';
import { kitAllowed } from '../core/kit.js';
import { kitUrl, bringOcha, greetOcha, ochaSay } from '../ui/ocha.js';
import { esc } from '../ui/dom.js';

let el = null, finish = null, signInResult = null;
const first = () => esc(String((ACC.user && ACC.user.name) || '').split(' ')[0] || 'there');
const mb = n => (n / 1048576).toFixed(1);

function view(html) {
  el.querySelector('.door-panel').innerHTML = html;
  return el.querySelector('.door-panel');
}
const fail = (e, again) => {
  const p = view(`<h2>That did not go through</h2><p class="muted">${esc(e.message || 'Something went wrong.')}</p>
    <button class="btn" id="dAgain">Try again</button>`);
  p.querySelector('#dAgain').onclick = again;
};

function askSignIn() {
  const p = view(`<h2>Welcome to her pharmacy</h2>
    <p class="muted">Sign in with your Google account. The game receives your name and email address, nothing else, and keeps no password.</p>
    <div class="door-g" id="dG"></div><p class="door-msg" id="dMsg" hidden></p>`);
  const msg = t => { const m = p.querySelector('#dMsg'); m.hidden = !t; m.textContent = t || ''; };
  if (!googleReady()) { msg('Signing in is not set up on this copy of the game.'); return; }
  let busy = false;
  googleButton(p.querySelector('#dG'), async token => {
    if (busy) return;
    busy = true; msg('Signing in…');
    try { signInResult = await googleSignIn(token); step(); } catch (e) { msg(e.message); busy = false; }
  }).catch(e => msg(e.message));
}

function waiting() {
  const p = view(`<h2>Thank you, ${first()}</h2>
    <p class="muted">For now this is a small preview for her friends. The owner can see that you signed in and will let you in.</p>
    <div class="door-row"><button class="btn" id="dCheck">Check again</button><button class="btn ghost" id="dOther">Use another account</button></div>`);
  p.querySelector('#dCheck').onclick = () => { view('<p class="muted">Checking…</p>'); step(); };
  p.querySelector('#dOther').onclick = async () => { view('<p class="muted">Signing out…</p>'); await logout(); googleForget(); step(); };
}

async function screening(note = '') {
  view('<p class="muted">One moment…</p>');
  let q;
  try { q = await post('screen', ACC.token); } catch (e) { if (e.code === 'SIGNED_OUT') return step(); return fail(e, () => screening()); }
  if (q.approved) { await refreshMe().catch(() => {}); return step(); }
  if (q.closed || !q.options) return waiting();
  const p = view(`<span class="eyebrow">One question first</span><h2>${esc(q.question)}</h2>
    ${note ? `<p class="door-msg">${esc(note)}</p>` : ''}
    <div class="door-opts">${q.options.map((o, i) => `<button class="btn ghost" data-i="${i}">${esc(o)}</button>`).join('')}</div>`);
  p.querySelectorAll('[data-i]').forEach(b => { b.onclick = async () => {
    const choice = q.options[+b.dataset.i];
    view('<p class="muted">One moment…</p>');
    try {
      const r = await post('screenAnswer', ACC.token, choice);
      if (r.approved) { await refreshMe().catch(() => { if (r.user) ACC.user = r.user; }); return step(); }
      return r.left > 0 ? screening('Not that one. One more try.') : waiting();
    } catch (e) { fail(e, () => screening()); }
  }; });
}

async function loading() {
  const p = view(`<h2 id="dTitle">Getting her ready</h2>
    <div class="door-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100"><i id="dFill"></i></div>
    <p class="muted" id="dNote">Looking at what this phone already has…</p>`);
  let fresh = false, seen = false;
  const onProgress = (done, total) => {
    if (!seen) { seen = true; fresh = done < total; }
    const pct = total ? Math.round(done / total * 100) : 100;
    const f = p.querySelector('#dFill'); if (f) { f.style.width = pct + '%'; f.parentNode.setAttribute('aria-valuenow', pct); }
    const n = p.querySelector('#dNote');
    if (n) n.textContent = done < total ? `${mb(done)} of ${mb(total)} MB. This happens once; after that she is kept on this phone.` : 'Dressing her…';
  };
  try { await bringOcha(onProgress); }
  catch (e) {
    if (e.code === 'NOT_APPROVED' || e.code === 'SIGNED_OUT' || !kitAllowed()) { await refreshMe().catch(() => {}); return step(); }
    return fail(e, loading);
  }
  if (!fresh) return open();
  // the first time, she says hello before the town opens
  el.classList.add('met');
  const back = greetOcha(el.querySelector('.door-stage'));
  setTimeout(() => ochaSay('cheer'), 500);
  const g = view(`<h2>Hello, ${first()}</h2><p class="muted">She is here, and her other clothes are on their way. The town is waiting.</p>
    <button class="btn" id="dIn">Come in</button>`);
  g.querySelector('#dIn').onclick = () => { back(); open(); };
}

function open() {
  const fn = finish, r = signInResult; finish = null; signInResult = null;
  el.classList.add('leaving');
  setTimeout(() => { el.remove(); el = null; }, 420);
  if (fn) fn(r);
}

async function step() {
  try {
    if (!CFG.api) await loadConfig();
    if (!CFG.api) return fail(new Error('This copy of the game has no server set.'), step);
    if (!signedIn()) return askSignIn();
    if (navigator.onLine !== false) await refreshMe().catch(() => { /* play on with what this phone knows */ });
    if (!signedIn()) return askSignIn();
    return ACC.user.approved ? loading() : screening();
  } catch (e) { fail(e, step); }
}

// done(result of a sign-in made at the door, or null) runs once she is ready.
export function door(done) {
  if (kitUrl()) { done(null); return; }
  el = document.createElement('div'); el.className = 'door';
  el.innerHTML = `<div class="door-in"><div class="door-stage"></div>
    <div class="door-card"><span class="eyebrow door-brand">Cornelieur Rx</span><div class="door-panel"></div></div></div>`;
  document.body.appendChild(el);
  finish = r => {
    done(r);
    // Signed out, or the tick taken away: back to the door, with nothing of hers left behind.
    onAccount(what => { if (what === 'user' && !kitAllowed()) setTimeout(() => location.reload(), 300); });
  };
  step();
}
