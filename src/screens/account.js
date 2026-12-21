// Ocha > Settings > Account: sign up, sign in, and what the account holds.
import { ACC, signedIn, register, login, logout, push, take } from '../core/account.js';
import { CFG, loadConfig } from '../core/config.js';
import { esc, toast, sheet, closeSheet } from '../ui/dom.js';

const ago = t => {
  if (!t) return 'not yet';
  const m = Math.round((Date.now() - new Date(t).getTime()) / 60000);
  return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : new Date(t).toLocaleDateString('en-GB');
};
const badge = u => (u.admin ? 'Owner' : u.approved ? 'Approved friend' : 'Player');

export function accountCard() {
  if (!signedIn()) {
    return `<div class="servercard"><div><span class="eyebrow">Account</span><b>Guest</b>
      <span class="muted">Your game is saved on this phone only.</span></div>
      <button class="btn small" id="accBtn">Sign in</button></div>`;
  }
  const u = ACC.user;
  return `<div class="servercard"><div><span class="eyebrow">Account · ${esc(badge(u))}</span><b>${esc(u.name)}</b>
    <span class="muted">${ACC.dirty ? 'Changes waiting to go up' : 'Saved to the cloud ' + esc(ago(ACC.syncedAt))}${ACC.error ? ' · ' + esc(ACC.error) : ''}</span></div>
    <button class="btn small ghost" id="accBtn">Account</button></div>`;
}

export function chooseSave(c) {
  const line = d => `${d.shifts} ${d.shifts === 1 ? 'shift' : 'shifts'}, ${d.stages} of 40 stages`;
  const el = sheet(`<span class="eyebrow">Two games</span><h2>Which game should this phone keep?</h2>
    <div class="opts">
      <button class="opt" id="useCloud"><b>The cloud save</b><span>${esc(line(c.cloud))}, saved ${esc(ago(c.savedAt))}</span></button>
      <button class="opt" id="usePhone"><b>This phone’s game</b><span>${esc(line(c.phone))}. It replaces the cloud save.</span></button>
    </div>
    <p class="muted">The one you do not pick is replaced.</p>`, { closable: false });
  el.querySelector('#useCloud').onclick = () => { take(c.cloudRaw, c.savedAt); closeSheet(); toast('The cloud save is on this phone now.'); };
  el.querySelector('#usePhone').onclick = async () => {
    closeSheet();
    try { await push(true); toast('This phone’s game is saved to your account.'); } catch (e) { toast(e.message, 4000); }
  };
}

let gateDone = null; // set while the sign-in is the game's first screen
const GUEST = 'crx-guest';
function leaveGate() { const fn = gateDone; gateDone = null; if (fn) fn(); }

function after(r) {
  closeSheet();
  const wasGate = !!gateDone; leaveGate();
  if (wasGate && !(r && r.choice)) { toast(r && r.done === 'downloaded' ? `Welcome back, ${ACC.user.name}. Your campus is here.` : `Welcome, ${ACC.user.name}. Your game saves to your account.`, 3800); return; }
  if (r && r.choice) chooseSave(r.choice);
  else toast(r && r.done === 'downloaded' ? `Welcome back, ${ACC.user.name}. Your campus is here.` : `Signed in as ${ACC.user.name}. Your game now saves to your account.`, 3800);
}

function signForm(mode) {
  const up = mode === 'up', gate = !!gateDone;
  const el = sheet(`
    <span class="eyebrow">${gate ? 'Cornelieur Rx' : 'Account'}</span>
    <h2>${gate ? (up ? 'Make your account' : 'Welcome to her pharmacy') : up ? 'Make an account' : 'Sign in'}</h2>
    <div class="seg modes"><button id="mIn" class="${up ? '' : 'on'}">Sign in</button><button id="mUp" class="${up ? 'on' : ''}">New account</button></div>
    ${up ? `
      <label class="field"><span>Name <small>(shown to other players)</small></span><input id="fName" autocomplete="nickname" maxlength="40"></label>
      <label class="field"><span>Email <small>(optional; friends use it so the owner knows them)</small></span><input id="fEmail" type="email" autocomplete="email"></label>`
    : `<label class="field"><span>Name or email</span><input id="fWho" autocomplete="username"></label>`}
    <label class="field"><span>Password <small>${up ? '(at least 6 characters)' : ''}</small></span><input id="fPw" type="password" autocomplete="${up ? 'new-password' : 'current-password'}"></label>
    <div class="servstat" id="fMsg" hidden></div>
    <button class="btn" id="fGo">${up ? 'Make my account' : 'Sign in'}</button>
    <p class="muted">${up ? 'Your game so far comes with you. The game’s owner may approve your account if he knows you.' : 'Forgot your password? Ask the game’s owner to clear it, then make the account again with the same name.'}</p>
    ${gate ? '<button class="btn ghost" id="fGuest">Play as a guest</button><p class="muted" style="text-align:center">A guest’s game stays on this phone. You can make an account later in Ocha’s room.</p>' : ''}`, { closable: !gate });
  if (gate) el.querySelector('#fGuest').onclick = () => { try { localStorage.setItem(GUEST, '1'); } catch (e) { /* fine */ } closeSheet(); leaveGate(); };
  const msg = t => { const m = el.querySelector('#fMsg'); m.hidden = !t; m.textContent = t || ''; };
  el.querySelector('#mIn').onclick = () => signForm('in');
  el.querySelector('#mUp').onclick = () => signForm('up');
  const go = el.querySelector('#fGo');
  go.onclick = async () => {
    const pw = el.querySelector('#fPw').value;
    go.disabled = true; msg(up ? 'Making your account…' : 'Signing in…');
    try {
      after(up ? await register(el.querySelector('#fName').value, el.querySelector('#fEmail').value, pw)
        : await login(el.querySelector('#fWho').value, pw));
    } catch (e) { msg(e.message); go.disabled = false; }
  };
  el.querySelectorAll('input').forEach(i => i.addEventListener('keydown', e => { if (e.key === 'Enter') go.click(); }));
}

export async function openAccount() {
  if (!CFG.api) await loadConfig();
  if (!CFG.api) { toast('Set the game server first (Settings below).', 3200); return; }
  if (!signedIn()) { signForm('in'); return; }
  const u = ACC.user;
  const el = sheet(`
    <span class="eyebrow">Account · ${esc(badge(u))}</span>
    <h2>${esc(u.name)}</h2>
    ${u.email ? `<p class="muted">${esc(u.email)}</p>` : ''}
    <div class="servstat">${u.approved ? 'Approved: this account receives the private files when they arrive.' : 'Not approved yet. You play the full game; the owner approves people he knows.'}</div>
    <div class="servstat" id="aMsg">Cloud save: ${esc(ACC.dirty ? 'changes waiting' : ago(ACC.syncedAt))}</div>
    <div class="row"><button class="btn" id="aSave" style="flex:1">Save now</button><button class="btn ghost" id="aOut" style="flex:1">Sign out</button></div>
    <p class="muted">Signing out keeps the game on this phone too.</p>`);
  el.querySelector('#aSave').onclick = async () => {
    const m = el.querySelector('#aMsg'); m.textContent = 'Saving…';
    try { await push(true); m.textContent = 'Saved just now.'; } catch (e) { m.textContent = e.message; }
  };
  el.querySelector('#aOut').onclick = async () => {
    closeSheet(); await logout();
    try { localStorage.setItem(GUEST, '1'); } catch (e) { /* fine */ }
    toast('Signed out. This phone keeps playing as a guest.');
  };
}

// The first screen when the game opens: sign in, make an account, or play as a guest.
// Skipped when already signed in, after choosing guest once, or with no server to reach.
export async function gateOnOpen(done) {
  let guest = false;
  try { guest = localStorage.getItem(GUEST) === '1'; } catch (e) { /* fine */ }
  if (signedIn() || guest) { done(); return; }
  if (!CFG.api) await loadConfig();
  if (!CFG.api || navigator.onLine === false) { done(); return; }
  gateDone = done;
  signForm('in');
}
