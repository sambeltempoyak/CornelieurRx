/* SHELL: boot, save, header, navigation, timers. Games get one `game`
   object and never talk to each other directly. */
import { $, fmt, toast, closeModal } from './ui/ui.js';
import { load, save, SAVE_KEY } from './core/state.js';
import { makeRng } from './core/rng.js';
import { emit } from './core/bus.js';
import * as sim from './econ/sim.js';
import { initCounter, showCounter, resizeCounter } from './games/counter/counter.js';
import { initCampus, renderCampus, tickCampus } from './games/campus/campus.js';
import { initRun, showRun, leaveRun } from './games/run/run.js';
import { initWardrobe, renderWardrobe } from './games/wardrobe/wardrobe.js';

const store = window.localStorage;
const S = load(store);
let current = 'counter';

const game = {
  S,
  rng: makeRng(),
  commit() { save(store, S); renderHeader(); emit('change', S); },
  go,
};

function renderHeader() {
  $('purse').textContent = fmt(S.purse);
  $('fund').textContent = fmt(S.fund);
  $('health').textContent = fmt(S.health);
}

function go(s) {
  if (current === 'run' && s !== 'run') leaveRun();
  current = s;
  document.querySelectorAll('.screen').forEach(x => x.classList.toggle('on', x.id === 'scr-' + s));
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.s === s));
  if (s === 'counter') showCounter();
  if (s === 'campus') renderCampus();
  if (s === 'run') showRun();
  if (s === 'wardrobe') renderWardrobe();
}

/* offline: the fund keeps receiving its small drip, capped at 6 h */
const away = (Date.now() - S.last) / 1000;
const got = sim.idleFund(S, away);
if (got >= 1) { S.fund += got; setTimeout(() => toast(`While you were away the health fund received ${fmt(got)}`), 600); }

initCounter(game); initCampus(game); initRun(game); initWardrobe(game);
$('nav').querySelectorAll('button').forEach(b => b.onclick = () => go(b.dataset.s));
$('modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
window.addEventListener('resize', () => { if (current === 'counter') resizeCounter(); if (current === 'run') showRun(); });
$('resetBtn').onclick = () => { if (confirm('Reset this save?')) { store.removeItem(SAVE_KEY); store.removeItem('crx-draft-0.1'); location.reload(); } };

setInterval(() => {
  if (document.hidden) return;
  S.fund += sim.IDLE_FUND_PER_SEC; $('fund').textContent = fmt(S.fund);
  if (current === 'campus') tickCampus();
}, 1000);
setInterval(() => save(store, S), 5000);
document.addEventListener('visibilitychange', () => { if (document.hidden) save(store, S); });

renderHeader(); go('counter');
game.commit();

if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('./sw.js').catch(() => {});
window.__crx = game; // debug handle
