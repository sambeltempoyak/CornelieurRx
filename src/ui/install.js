// On the website (not installed), each visit opens with a nudge to install it.
import { sheet, closeSheet, esc } from './dom.js';
import { installed } from './fullscreen.js';

let offer = null; // Chrome's own install offer, when it makes one
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; });
window.addEventListener('appinstalled', () => { offer = null; });

const LINES = [
  ['Ocha prefers a home screen to a tab', 'Installed on your phone the game fills the screen, opens in a blink and works with no signal.'],
  ['Side effects of playing in a browser', 'An address bar staring at her, and slower mornings. Installed on your phone it plays much better.'],
  ['Prescription: install once', 'Take the game out of the browser and keep it on your phone. Full screen, faster, and it works offline.'],
  ['This town is too pretty for a browser tab', 'It is better played installed on your phone: no bars, no reloads, her whole street to yourself.'],
  ['The pharmacist recommends', 'One install, taken with tea. The game then opens from your home screen like any other app.'],
];
const ios = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

// Returns true when the nudge was shown. `then` runs when it closes.
export function installTip(then = () => {}) {
  if (installed()) { then(); return false; }
  const [h, p] = LINES[Math.floor(Math.random() * LINES.length)];
  const how = offer ? '' : ios()
    ? '<p class="how"><b>On iPhone:</b> tap Share, then <b>Add to Home Screen</b>.</p>'
    : '<p class="how"><b>How:</b> open the browser menu, then <b>Install app</b> or <b>Add to Home screen</b>.</p>';
  const el = sheet(`<span class="eyebrow">A small suggestion</span><h2>${esc(h)}</h2><p class="muted">${esc(p)}</p>${how}
    <div class="row">${offer ? '<button class="btn" id="insYes" style="flex:1">Install</button>' : ''}<button class="btn ${offer ? 'ghost' : ''}" id="insNo" style="flex:1">${offer ? 'Play here' : 'Play here for now'}</button></div>`, { closable: true, closed: then });
  el.querySelector('#insNo').onclick = closeSheet;
  const yes = el.querySelector('#insYes');
  if (yes) yes.onclick = () => { const o = offer; offer = null; closeSheet(); try { o.prompt(); } catch (e) { /* the browser changed its mind */ } };
  return true;
}
