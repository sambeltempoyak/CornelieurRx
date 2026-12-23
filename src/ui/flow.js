// Changing page. Nothing is wiped over the change: both pages are real while
// they move, and she belongs to neither. Her picture is lifted onto a layer
// above them (ui/ocha3d.js lift and land), she makes her move, the next page
// comes in the way that move asked for, and she glides into the place it has
// for her. Coming back plays the same way in reverse.
import { reducedMotion } from './dom.js';
import { ochaLift, ochaLand, ochaDrop, ochaGo } from './ocha.js';

// How the next page arrives, by the move she makes for it: the clip's code, the
// way, and at which part of the clip the page starts to follow.
const MOVES = { E121: ['up', 0.42], E122: ['left', 0.12], E123: ['right', 0.38], E125: ['round', 0.3] };
const PLAIN = { jog: 'up', counter: 'left', mansion: 'round', shops: 'right' };   // without her
const MS = 720, EASE = 'cubic-bezier(.62,.04,.2,1)';
const came = {};          // the way each page came in, for the way back
let now = null;           // the change under way

const wait = ms => new Promise(r => setTimeout(r, ms));
const frames = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
export const flowing = () => !!now;
// Another change was asked for before this one ended: end it where it was going.
export function flowEnd() { if (now) now.end(); }

// The pages as they move: [the page that comes, the page that goes], from and to.
function paths(way, at) {
  const x = n => `translate3d(${n}%,0,0)`, y = n => `translate3d(0,${n}%,0)`, still = 'translate3d(0,0,0)';
  const c = r => `circle(${r} at ${at.x}px ${at.y}px)`;
  return {
    right: [[{ transform: x(100) }, { transform: still }], [{ transform: still }, { transform: x(-32) }]],
    left: [[{ transform: x(-100) }, { transform: still }], [{ transform: still }, { transform: x(32) }]],
    up: [[{ transform: y(100) }, { transform: still }], [{ transform: still }, { transform: y(-32) }]],
    round: [[{ clipPath: c('0px') }, { clipPath: c(`${at.r}px`) }], [{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }]],
  }[way];
}

// open() puts the next page up beside the old one; shut() takes the old one away.
// page(name) is the element that moves for a page.
export function flow(from, to, { open, shut, page }) {
  flowEnd();
  if (reducedMotion() || !document.body.animate) { open(); shut(); return; }
  const layer = document.createElement('div'); layer.className = 'flowlayer'; document.body.appendChild(layer);
  const edge = document.createElement('i'); edge.className = 'flowedge';
  let opened = false, over = false, playing = []; const a = page(from), b = page(to), app = document.getElementById('app').getBoundingClientRect();
  Object.assign(layer.style, { left: `${app.left}px`, top: `${app.top}px`, width: `${app.width}px`, height: `${app.height}px` });
  const put = () => { if (!opened) { opened = true; open(); } };
  const me = now = {
    end() {
      if (over) return; over = true; if (now === me) now = null;
      put(); ochaDrop(); playing.forEach(p => p.cancel()); shut();
      for (const e of [a, b]) e.classList.remove('coming', 'going', 'above', 'waiting');
      edge.remove(); layer.remove();
    },
  };
  (async () => {
    const t0 = performance.now(), aloft = ochaLift(layer);
    const move = aloft && from !== 'jog' && to !== 'home' ? ochaGo(to === 'mansion' ? 'wardrobe' : to) : null;
    const [way, part] = to === 'home' ? [came[from] || PLAIN[from] || 'round', 0] : (move && MOVES[move.code]) || [PLAIN[to] || 'round', 0];
    if (to !== 'home') came[to] = way;
    a.classList.add('going'); b.classList.add('coming', 'waiting');
    await frames(); if (over) return;
    put();                                   // the new page is made while she reaches, so nothing waits when it moves
    await frames(); if (over) return;
    await wait(Math.max(0, (move ? move.ms * part : 0) - (performance.now() - t0))); if (over) return;
    const w = app.width, h = app.height, at = { x: w * (from === 'home' || to === 'home' ? 0.32 : 0.5), y: h * 0.72, r: Math.ceil(Math.hypot(w, h)) };
    const [comes, goes] = paths(way, at), back = to === 'home', turned = k => k.slice().reverse();   // on the way back the same two pages play in reverse
    const inn = back ? turned(goes) : comes, out = back ? turned(comes) : goes, top = back ? a : b;
    top.classList.add('above');
    const o = { duration: MS, easing: EASE, fill: 'both' };
    const landing = ochaLand(MS, from === 'jog' || to === 'jog' ? 0 : -1.2);   // measured before the pages start to move
    playing = [b.animate(inn, o), a.animate(out, o)];
    if (way !== 'round') {   // the lit edge of the page on top
      edge.dataset.side = way; document.body.insertBefore(edge, layer);
      Object.assign(edge.style, { left: layer.style.left, top: layer.style.top, width: layer.style.width, height: layer.style.height });
      playing.push(edge.animate(back ? out : inn, o));
    }
    b.classList.remove('waiting');
    await Promise.race([Promise.all([landing, ...playing.map(p => p.finished)]), wait(MS + 600)]).catch(() => {});
    me.end();
  })().catch(e => { console.warn(e); me.end(); });
}
