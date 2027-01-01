// Boot and navigation. The home town is the hub: the counter, the jog and her
// mansion each take the whole screen and come back to it.
import { S, on, load, save, tick, patch, playedAt } from './core/store.js';
import { DAY_SECONDS } from './sim/campus.js';
import { $, toast, sheet, closeSheet, initSheet } from './ui/dom.js';
import { initHome } from './screens/home.js';
import { showOcha, ochaIs3d } from './ui/ocha.js';
import { initCounter, setHall, setSkin } from './screens/counter.js';
import { initCommittee } from './screens/committee.js';
import { initMansion } from './screens/mansion.js';
import { initWardrobe, initPlushies } from './screens/rooms.js';
import { initJog } from './screens/jog.js';
import { loadConfig } from './core/config.js';
import { bootContent, refreshContent } from './core/remote.js';
import { initAccount, onAccount } from './core/account.js';
import { watchKit } from './core/kit.js';
import { chooseSave } from './screens/account.js';
import { door } from './screens/door.js';
import { greeting } from './screens/greeting.js';
import { wireSound, screenSound } from './ui/sound-wire.js';
import { initLedger } from './screens/ledger-book.js';
import { initShops } from './screens/shops.js';
import { initGames } from './screens/games.js';
import { onBack, allShut } from './ui/back.js';
import { flow, flowEnd, flowing } from './ui/flow.js';
import { watchNewer } from './ui/newer.js';
import { initFull } from './ui/fullscreen.js';
import { installTip } from './ui/install.js';
import { wireWake } from './ui/wake.js';
import { every, wireRest } from './ui/rest.js';
import { watch } from './ui/watch.js';
import { initDevice } from './ui/device.js';

const VERSION = 'v1.8.2';
document.documentElement.dataset.ver = VERSION;
let current = 'home', shiftsSeen = 0, offAway = null;
const screens = {};
// Older names other screens still use.
const ALIAS = { town: ['home'], campus: ['home'], committee: ['mansion', 'cards'], ocha: ['wardrobe'] };
const OWN = { wardrobe: 'wardrobe', toys: 'plushies' };   // rooms of the mansion that are pages of their own
function where(name, arg) {
  if (ALIAS[name]) [name, arg = ALIAS[name][1]] = [ALIAS[name][0], arg];
  if (name === 'mansion' && OWN[arg]) [name, arg] = [OWN[arg]];
  return [screens[name] ? name : 'home', arg];
}

// Take a page away, and give the frame to the one that is up.
function leave(old) {
  if (old !== current && screens[old] && screens[old].hide) screens[old].hide();
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === 'scr-' + current));
  $('main').classList.toggle('full', current !== 'jog'); // every screen fills the phone; only sheets scroll
}
// The phone's back button brings her home from any other page, unless the page has something to finish first.
function backHome() {
  offAway = null; if (current === 'home') return;
  if (screens[current].stay && screens[current].stay()) { offAway = onBack(backHome); return; }
  travel('home');
}

// both: the old page stays up beside the new one until leave() (a page change that moves, ui/flow.js)
// how: whether it comes with everything on it (ui/flow.js)
function go(name, arg, both = false, how = null) {
  [name, arg] = where(name, arg);
  const from = current; current = name;
  if (both) $('scr-' + name).classList.add('on'); else leave(from);
  $('main').scrollTop = 0;
  $('app').classList.toggle('at-counter', name === 'counter');
  if (name !== 'home' && !offAway) offAway = onBack(backHome);
  if (name === 'home' && offAway) { offAway(); offAway = null; }
  // at the counter her real figure takes the picture's place, where it is available
  if (name === 'counter' && ochaIs3d() && $('deskWho')) { $('deskWho').dataset.live = '1'; $('deskWho').innerHTML = ''; showOcha($('deskWho'), { scene: 'counter' }); }
  screenSound(name === 'wardrobe' || name === 'plushies' || name === 'ledger' ? 'mansion' : name);
  screens[name].show(arg !== undefined ? arg : name === 'home' ? ({ counter: 'after_match', jog: 'after_jog' })[from] : undefined, how);
}

// A change of page asked for by a screen: she makes her move and both pages follow it.
function travel(name, arg) {
  [name, arg] = where(name, arg);
  if (name === current || PREVIEW) return go(name, arg);
  flowEnd();
  const from = current, s = screens[name];
  flow(from, name, { open: how => go(name, arg, true, how), shut: () => leave(from), page: n => $(n === 'jog' ? 'jogFull' : 'scr-' + n), ready: s.ready, arrive: s.arrive, prop: s.prop });
}

function intro(then) {
  const el = sheet(`
    <span class="eyebrow">Welcome</span>
    <h2>A plot by the river, and a pharmacist with plans</h2>
    <div class="steps">
      <div><i>1</i><span><b>Play.</b> Fill prescriptions on the match-3 shelf. Of every order she keeps a part for her work, and the rest goes to her foundation.</span></div>
      <div><i>2</i><span><b>Build.</b> The Cornelieur Foundation has 120 plots around her house. Tap an empty one and choose. Every building pays something back when a shift closes, and adds to her popularity.</span></div>
      <div><i>3</i><span><b>Live.</b> Her own purse buys her clothes on Oxford Street. A jog along the Thames finds her a little pocket money and clears her head.</span></div>
      <div><i>4</i><span><b>Her journal.</b> Her titles, which come as her popularity grows, her study, her record, and her letters: real questions with no easy answer.</span></div>
    </div>
    <p class="muted">There is no timer and nothing to lose.</p>
    <button class="btn" id="start">See the town</button>`, { closable: true, closed: () => { patch({ intro: true }); if (then) then(); } });
  el.querySelector('#start').onclick = closeSheet;
}

// A design preview opens on one screen with a game already under way: no
// sign-in, no server, no saved state from before.
const PREVIEW = globalThis.CRX_PREVIEW;

function start(hot) {
  initDevice();  // phone or laptop, before any page is made
  bootContent(); // last content this phone saved; instant, no network
  load(hot);
  initSheet();
  wireSound();
  const nav = (name, arg) => travel(name, arg);
  screens.home = initHome(nav);
  screens.counter = initCounter(nav);
  initCommittee(nav);
  screens.wardrobe = initWardrobe(nav);
  screens.plushies = initPlushies(nav);
  screens.mansion = initMansion(nav);
  screens.jog = initJog(nav);
  screens.shops = initShops(nav);
  screens.ledger = initLedger(nav);
  screens.games = initGames(nav);

  shiftsSeen = S.shifts;
  on(what => {
    // each shift worked brings one card to the mansion
    if (S.shifts > shiftsSeen) { shiftsSeen = S.shifts; if (!S.caseReady) patch({ caseReady: true }); }
    if (what === 'title' && current === 'home') setTimeout(() => { if (current === 'home') screens.home.announce(); }, 1400);        // first the building that brought it is seen to rise
    if (what === 'title' && current === 'ledger') setTimeout(() => { if (current === 'ledger') screens.home.announce(); }, 1500);   // the new line is written first
    if (what === 'reset') { shiftsSeen = S.shifts; go('home'); }
  });
  go(PREVIEW ? PREVIEW.screen : 'home');
  if (PREVIEW) { window.addEventListener('crx-hall', e => setHall(e.detail)); window.addEventListener('crx-skin', e => setSkin(e.detail)); return; }

  // The town clock: one town day a minute, while the game is on the screen. Leaving saves once more, and then all of it rests (docs/battery.md).
  every(1000, () => tick(1 / DAY_SECONDS));
  every(5000, save);
  // All the time she plays, page by page (her journal shows it); not at the door, where she only signs in.
  watch(() => !document.querySelector('.door'), ms => playedAt(current, ms));
  if (new URLSearchParams(location.search).get('moves') === 'compare') import('./ui/moves-compare.js').then(m => m.compare(travel, () => current));
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  wireWake();
  wireRest();

  // Like the browser's dinosaur: when the connection drops, offer a jog.
  const offerJog = () => {
    if (current === 'jog' || $('scrim').classList.contains('on')) return;
    const el = sheet(`<span class="eyebrow">You are offline</span><h2>No signal. Time for a jog?</h2>
      <p class="muted">Everything still works offline. A jog finds her a little pocket money and brings back her focus.</p>
      <div class="row"><button class="btn" id="offJog" style="flex:1">Jog</button><button class="btn ghost" id="offStay" style="flex:1">Not now</button></div>`);
    el.querySelector('#offJog').onclick = () => { closeSheet(); travel('jog'); };
    el.querySelector('#offStay').onclick = closeSheet;
  };
  window.addEventListener('offline', offerJog);

  // On the website each visit starts with a nudge to install; an installed game fills the screen by itself.
  const hosted = location.protocol === 'https:' && window.top === window && !globalThis.CRX_KIT;
  const tip = () => { if (hosted) installTip(); };
  initFull();

  const accountOpen = initAccount(); // reads the saved sign-in before the gate looks at it
  watchKit();
  // First the door (sign in, be let in, her files onto the phone), then the welcome for a new game.
  door(r => {
    if (r && r.choice) return chooseSave(r.choice);
    greeting(() => {
      if (!S.intro) intro(tip);
      else if (navigator.onLine === false) offerJog();
      else tip();
    });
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
    // The game opens from the phone's own copy. A newer version is fetched beside it and takes over at a quiet moment (ui/newer.js):
    // on the town page, with nothing open, before the game is touched or when it comes back from a sleep. Else a button offers it.
    const quiet = () => current === 'home' && allShut() && !flowing() && !$('scrim').classList.contains('on') && !document.querySelector('.door, .gift, .award');
    navigator.serviceWorker.register('./sw.js').then(reg => watchNewer(reg, { quiet, save, offer: open => toast('A newer version is ready.', 12000, ['Open it now', open]) })).catch(() => { /* offline play is optional */ });
  }
}

const hot = PREVIEW ? null : window.claude?.hot;
if (hot && hot.ready) hot.ready(d => start(d || {})); else start(PREVIEW ? { S: PREVIEW.S } : (hot && hot.data) || {});
