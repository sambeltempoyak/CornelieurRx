// Changing page: a short wipe in her colours hides the change, a different one
// each time, chosen for where she is going. On the town page the town itself
// joins in (it dives toward the river for a jog, slides away for the counter).
import { reducedMotion } from './dom.js';

// [wipe, what the town does]
const WAYS = {
  jog: [['rise', 'dive'], ['iris-river', 'dive'], ['rise', '']],
  counter: [['from-left', 'slide-right'], ['diag', 'slide-right'], ['iris-her', '']],
  mansion: [['iris-her', 'lean'], ['from-right', ''], ['bloom', 'lean']],
  shops: [['from-right', 'slide-left'], ['diag-right', 'slide-left'], ['bloom', '']],
  home: [['bloom', ''], ['fall', ''], ['from-left', '']],
};
const last = {};
let busy = false;
const wait = ms => new Promise(r => setTimeout(r, ms));

// swap() puts the next page up; it runs while the wipe covers the screen.
export async function flow(to, swap, { from = '', lead = 0 } = {}) {
  if (busy || reducedMotion() || !document.body.animate) { swap(); return; }
  busy = true;
  const ways = WAYS[to] || WAYS.home;
  let i = Math.floor(Math.random() * ways.length); if (ways.length > 1 && i === last[to]) i = (i + 1) % ways.length; last[to] = i;
  const [wipe, town] = ways[i];
  const veil = document.createElement('div'); veil.className = 'flow f-' + wipe; veil.innerHTML = '<i></i>';
  const app = document.getElementById('app') || document.body, home = document.getElementById('scr-home');
  try {
    if (lead) await wait(lead);
    if (from === 'home' && town && home) {
      const box = document.getElementById('homeCity'), t = document.getElementById('homeTown');
      if (town === 'dive' && box && t) t.style.transformOrigin = `${box.scrollLeft + box.clientWidth / 2}px 88%`;
      home.dataset.flow = town;
    }
    app.appendChild(veil);
    await wait(330);
    swap();
    if (home) delete home.dataset.flow;
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    veil.classList.add('out');
    await wait(340);
  } finally { veil.remove(); if (home) delete home.dataset.flow; busy = false; }
}
