// Boot, navigation and the town clock.
import { S, on, load, save, tick, patch } from './core/store.js';
import { DAY_SECONDS, rankOf, stagesBuilt } from './sim/campus.js';
import { MODES } from './content/formulary.js';
import { HEROINE } from './content/outfits.js';
import { gbp } from './sim/economy.js';
import { $, fmt, toast, sheet, closeSheet, initSheet } from './ui/dom.js';
import { ICON } from './ui/icons.js';
import { initCampus } from './screens/campus.js';
import { initCounter, setHall, setSkin } from './screens/counter.js';
import { initCommittee } from './screens/committee.js';
import { initOcha } from './screens/ocha.js';
import { initJog } from './screens/jog.js';
import { focusBand } from './sim/focus.js';
import { loadConfig } from './core/config.js';
import { bootContent, refreshContent } from './core/remote.js';
import { initAccount, onAccount } from './core/account.js';
import { chooseSave, gateOnOpen } from './screens/account.js';

const TABS = [['town', 'Campus'], ['counter', 'Counter'], ['jog', 'Jog'], ['committee', 'Committee'], ['ocha', HEROINE]];
let current = 'town';
const screens = {};

function header() {
  const set = (id, v) => { const el = $(id); if (el.textContent !== v) { el.textContent = v; } };
  set('coins', gbp(S.coins)); set('health', fmt(S.health)); set('focus', String(Math.round(S.focus)));
  $('focusStat').className = 'stat focus ' + focusBand(S.focus).id;
  $('rank').textContent = rankOf(stagesBuilt(S.levels)).name;
  const dot = $('caseDot'); if (dot) dot.hidden = !(S.caseReady && S.levels.value >= 1);
}

function go(name) {
  current = name;
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === 'scr-' + name));
  document.querySelectorAll('nav.tabs button').forEach(b => { const on = b.dataset.tab === name; b.classList.toggle('on', on); b.setAttribute('aria-current', on ? 'page' : 'false'); });
  $('main').scrollTop = 0;
  $('app').classList.toggle('at-counter', name === 'counter');
  $('main').classList.toggle('full', name === 'counter'); // the counter fills the screen, no scrolling
  // Like the jog, the counter takes the whole screen where the browser allows it.
  try {
    if (name === 'counter' && !PREVIEW && document.documentElement.requestFullscreen && !document.fullscreenElement) document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
    else if (name !== 'counter' && name !== 'jog' && document.fullscreenElement) document.exitFullscreen().catch(() => {});
  } catch (e) { /* not offered here */ }
  screens[name].show();
}

function intro() {
  const el = sheet(`
    <span class="eyebrow">Welcome</span>
    <h2>A garden plot, and a pharmacist with plans</h2>
    <div class="steps">
      <div><i>1</i><span><b>Work a shift.</b> Shelf tiles are coloured by formulary class. Patients ask for real medicines: match the class each one belongs to.</span></div>
      <div><i>2</i><span><b>Build her campus.</b> Eight buildings, in any order you like, from a hut by the herb garden to a university. Each stage is a real chapter of the pharmaceutical economy, and each one changes the counter.</span></div>
      <div><i>3</i><span><b>Go for a jog.</b> Jogging picks up a little money and builds her focus. A focused Ocha gets hints and shelf refreshes; a tired one finds the counter harder.</span></div>
      <div><i>4</i><span><b>Sit on the committee.</b> Once the health economics institute stands, decide what a health system pays for.</span></div>
    </div>
    <p class="muted">There is no timer and nothing to lose.</p>
    <button class="btn" id="start">See the plot</button>`, { closable: true, closed: () => patch({ intro: true }) });
  el.querySelector('#start').onclick = closeSheet;
}

// A design preview opens on one screen with a game already under way: no
// sign-in, no server, no saved state from before.
const PREVIEW = globalThis.CRX_PREVIEW;

function start(hot) {
  bootContent(); // last content this phone saved; instant, no network
  const away = load(hot);
  $('tabs').innerHTML = TABS.map(([id, label]) => `<button data-tab="${id}">${ICON[id]}<span>${label}</span>${id === 'committee' ? '<i class="dot" id="caseDot" hidden></i>' : ''}</button>`).join('');
  $('coinIcon').innerHTML = ICON.coin; $('healthIcon').innerHTML = ICON.health; $('focusIcon').innerHTML = ICON.focus;
  initSheet();
  const nav = name => go(name);
  screens.town = initCampus(nav);
  screens.counter = initCounter(nav);
  screens.committee = initCommittee(nav);
  screens.ocha = initOcha();
  screens.jog = initJog(nav);
  $('tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) go(b.dataset.tab); });

  on(what => {
    header();
    if (what === 'rank') {
      const r = rankOf(stagesBuilt(S.levels));
      const opened = MODES.find(m => m.rank === r.ix);
      toast(`Her campus has grown: ${r.name}.${opened && opened.id ? ` ${opened.name} prescriptions are open at the counter.` : ''}`, 4200);
    }
    if (what === 'reset') go('town');
  });
  header();
  go(PREVIEW ? PREVIEW.screen : 'town');
  if (PREVIEW) { window.addEventListener('crx-hall', e => setHall(e.detail)); window.addEventListener('crx-skin', e => setSkin(e.detail)); return; }

  // The town clock: one town day a minute, while the app is open.
  setInterval(() => tick(1 / DAY_SECONDS), 1000);
  setInterval(save, 5000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

  // Like the browser's dinosaur: when the connection drops, offer a jog.
  const offerJog = () => {
    if (current === 'jog' || $('scrim').classList.contains('on')) return;
    const el = sheet(`<span class="eyebrow">You are offline</span><h2>No signal. Time for a jog?</h2>
      <p class="muted">Everything still works offline. A jog picks up a little money and brings back her focus.</p>
      <div class="row"><button class="btn" id="offJog" style="flex:1">Jog</button><button class="btn ghost" id="offStay" style="flex:1">Not now</button></div>`);
    el.querySelector('#offJog').onclick = () => { closeSheet(); go('jog'); };
    el.querySelector('#offStay').onclick = closeSheet;
  };
  window.addEventListener('offline', offerJog);

  const accountOpen = initAccount(); // reads the saved sign-in before the gate looks at it
  // First the sign-in (or guest), then the welcome for a new game.
  gateOnOpen(() => {
    if (!S.intro) intro();
    else if (navigator.onLine === false) offerJog();
    else if (away && away.coins >= 1) toast(`While you were away, the teaching pharmacy earned ${gbp(away.coins)}.`, 4500);
  });

  // Then, quietly: find the server, check the account, ask for newer content for next time.
  onAccount((what, data) => {
    if (what === 'choice') chooseSave(data);
    if (what === 'pulled') toast('Your newer game from another device is here.', 3600);
  });
  setTimeout(() => loadConfig().then(async cfg => {
    await accountOpen();
    const r = await refreshContent();
    if (r && r.updated) toast(`New medicines and cases (${r.version}) are ready. They join next time you open the game.`, 4200);
  }).catch(() => { /* play on */ }), 1200);

  try { window.claude?.hot?.snapshot?.(() => ({ S })); } catch (e) { /* not in a host */ }
  if ('serviceWorker' in navigator && location.protocol === 'https:' && window.top === window) {
    navigator.serviceWorker.register('./sw.js').catch(() => { /* offline play is optional */ });
  }
}

const hot = PREVIEW ? null : window.claude?.hot;
if (hot && hot.ready) hot.ready(d => start(d || {})); else start(PREVIEW ? { S: PREVIEW.S } : (hot && hot.data) || {});
