// Boot, navigation and the town clock.
import { S, on, load, save, tick, patch } from './core/store.js';
import { DAY_SECONDS, rankOf } from './sim/town.js';
import { MODES } from './content/medicines.js';
import { HEROINE } from './content/outfits.js';
import { $, fmt, toast, sheet, closeSheet, initSheet } from './ui/dom.js';
import { ICON } from './ui/icons.js';
import { initTown } from './screens/town.js';
import { initCounter } from './screens/counter.js';
import { initCommittee } from './screens/committee.js';
import { initOcha } from './screens/ocha.js';

const TABS = [['town', 'Town'], ['counter', 'Counter'], ['committee', 'Committee'], ['ocha', HEROINE]];
let current = 'town';
const screens = {};

function header() {
  const set = (id, v) => { const el = $(id); if (el.textContent !== v) { el.textContent = v; } };
  set('coins', fmt(S.coins)); set('health', fmt(S.health));
  $('rank').textContent = rankOf(S.health).name;
  const dot = $('caseDot'); if (dot) dot.hidden = !(S.caseReady && S.levels.committee >= 1);
}

function go(name) {
  current = name;
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === 'scr-' + name));
  document.querySelectorAll('nav.tabs button').forEach(b => { const on = b.dataset.tab === name; b.classList.toggle('on', on); b.setAttribute('aria-current', on ? 'page' : 'false'); });
  $('main').scrollTop = 0;
  screens[name].show();
}

function intro() {
  const el = sheet(`
    <span class="eyebrow">Welcome</span>
    <h2>A small town needs its pharmacist</h2>
    <div class="steps">
      <div><i>1</i><span><b>Work a shift.</b> Line up three medicines to fill each neighbour’s prescription.</span></div>
      <div><i>2</i><span><b>Invest in the road.</b> A medicine travels from the lab on the hill to your counter. Neighbours are lost at every weak stop.</span></div>
      <div><i>3</i><span><b>Sit on the committee.</b> Decide what the town pays for, the way real health systems do.</span></div>
    </div>
    <p class="muted">There is no timer and nothing to lose. Today, only 5 of 100 neighbours get the medicine they need.</p>
    <button class="btn" id="start">See the town</button>`, { closable: true, closed: () => patch({ intro: true }) });
  el.querySelector('#start').onclick = closeSheet;
}

function start(hot) {
  const away = load(hot);
  $('tabs').innerHTML = TABS.map(([id, label]) => `<button data-tab="${id}">${ICON[id]}<span>${label}</span>${id === 'committee' ? '<i class="dot" id="caseDot" hidden></i>' : ''}</button>`).join('');
  $('coinIcon').innerHTML = ICON.coin; $('healthIcon').innerHTML = ICON.health;
  initSheet();
  const nav = name => go(name);
  screens.town = initTown();
  screens.counter = initCounter(nav);
  screens.committee = initCommittee(nav);
  screens.ocha = initOcha();
  $('tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) go(b.dataset.tab); });

  on(what => {
    header();
    if (what === 'rank') {
      const r = rankOf(S.health);
      const opened = MODES.find(m => m.rank === r.ix);
      toast(`The town is now a ${r.name}.${opened && opened.id ? ` ${opened.name} practice is open at the counter.` : ''}`, 4200);
    }
    if (what === 'reset') go('town');
  });
  header();
  go('town');

  // The town clock: one town day a minute, while the app is open.
  setInterval(() => tick(1 / DAY_SECONDS), 1000);
  setInterval(save, 5000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

  if (!S.intro) intro();
  else if (away) toast(`While you were away for ${away.days} town days: +${fmt(away.health)} healthy years, +${fmt(away.coins)} coins.`, 4500);

  try { window.claude?.hot?.snapshot?.(() => ({ S })); } catch (e) { /* not in a host */ }
  if ('serviceWorker' in navigator && location.protocol === 'https:' && window.top === window) {
    navigator.serviceWorker.register('./sw.js').catch(() => { /* offline play is optional */ });
  }
}

const hot = window.claude?.hot;
if (hot && hot.ready) hot.ready(d => start(d || {})); else start((hot && hot.data) || {});
