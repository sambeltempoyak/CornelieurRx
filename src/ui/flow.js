// Changing page. Nothing is wiped over the change: both pages are real while they move, and she belongs to neither. Her picture is lifted
// onto a layer above them (ui/ocha3d.js lift and land), she makes her move, the next page comes in the way that move asked for, and she
// glides into the place it has for her. Coming back plays the same way in reverse.
//
// Two pages have no place for her, and she sends them in: she leaps to the upper edge and pulls her shelf down like a blind ('mansion'),
// or throws one of her soft toys up and it falls back into the window seat, which has risen meanwhile ('plushies'). The puzzle room she
// brings up herself: she bends for its upper edge, lifts it as high as her arm goes, and it rises the rest of the way while she steps onto it ('games').
//
// To stay smooth: the next page is painted, unseen, before it moves; after that only transforms change; the town holds its breath
// (body[data-flow], ui/street-life.js); nothing is blurred on the way.
import { reducedMotion } from './dom.js';
import { ochaLift, ochaLand, ochaDrop, ochaGo, ochaAway } from './ocha.js';

// How the next page arrives, by the move she makes for it: the clip's code, the way, and at which part of the clip the page starts to follow.
const MOVES = { E121: ['up', 0.42], E122: ['left', 0.12], E123: ['right', 0.38], E125: ['round', 0.3] };
const PLAIN = { jog: 'up', counter: 'left', wardrobe: 'round', shops: 'right', mansion: 'down', plushies: 'up', ledger: 'right', games: 'up' };   // without her
const ALONE = ['mansion', 'plushies', 'ledger'], GO = { mansion: 'study' };   // pages she does not stand on; what her drawing calls a page
const MS = 720, EASE = 'cubic-bezier(.62,.04,.2,1)', TOSS = 560, LIFT = 600;
const WIDE = 1.25, ASIDE = .19;   // she throws with an arm held out: a wider picture of her, and she steps this far aside, in widths of the page
const came = {};          // the way each page came in, for the way back
let now = null;           // the change under way

// How those two pages come: 'live', with everything on them from the start, or 'still', as an empty room that fills once it stands still.
// Both are kept until one is chosen (?moves=compare, ui/moves-compare.js).
const HOW = 'crx-moves';
export const waysIn = () => { try { return localStorage.getItem(HOW) === 'live' ? 'live' : 'still'; } catch (e) { return 'still'; } };
export function setWaysIn(how) { try { localStorage.setItem(HOW, how); } catch (e) { /* private window */ } }

const wait = ms => new Promise(r => setTimeout(r, ms));
const frames = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
const tell = (what, detail) => window.dispatchEvent(new CustomEvent('crx-flow', { detail: { what, ...detail } }));
export const flowing = () => !!now;
// Another change was asked for before this one ended: end it where it was going.
export function flowEnd() { if (now) now.end(); }

const x = n => `translate3d(${n}%,0,0)`, y = n => `translate3d(0,${n}%,0)`, still = 'translate3d(0,0,0)';
// The pages as they move: [the page that comes, the page that goes], from and to.
const PATHS = {
  right: [[x(100), still], [still, x(-32)]],
  left: [[x(-100), still], [still, x(32)]],
  up: [[y(100), still], [still, y(-32)]],
  down: [[y(-100), still], [still, y(14)]],
};
const pair = l => l.map(transform => ({ transform }));

// A page that opens as a circle. The page stands in a ring (index.html): the ring grows and the page in it shrinks by as much, so the page
// stays as it is and only the edge travels. Both are transforms, so nothing is painted again on the way.
function ringOf(page, at, w, h) {
  const ring = page.parentElement, r = at.r, keep = ring.getAttribute('style');
  if (!ring.classList.contains('pagering')) return null;
  Object.assign(ring.style, { left: `${at.x - r}px`, top: `${at.y - r}px`, width: `${2 * r}px`, height: `${2 * r}px`, right: 'auto', bottom: 'auto' });
  Object.assign(page.style, { left: `${r - at.x}px`, top: `${r - at.y}px`, right: 'auto', bottom: 'auto', transformOrigin: `${at.x}px ${at.y}px` });
  page.style.setProperty('width', `${w}px`, 'important'); page.style.setProperty('height', `${h}px`, 'important');   // the page keeps its size in the larger ring
  ring.classList.add('open');
  const N = 48, k = i => 0.012 + 0.988 * ease(i / N), a = [], b = [];
  for (let i = 0; i <= N; i++) { a.push({ transform: `scale(${k(i)})` }); b.push({ transform: `scale(${1 / k(i)})` }); }
  return { ring, a, b, away() { ring.classList.remove('open'); if (keep === null) ring.removeAttribute('style'); else ring.setAttribute('style', keep); page.removeAttribute('style'); } };
}
// the same curve as EASE, as numbers
function ease(t) { let lo = 0, hi = 1, s = t; const c = (a, b, u) => 3 * (1 - u) * (1 - u) * u * a + 3 * (1 - u) * u * u * b + u * u * u; for (let i = 0; i < 24; i++) { s = (lo + hi) / 2; if (c(.62, .2, s) < t) lo = s; else hi = s; } return c(.04, 1, s); }

// open(how) puts the next page up beside the old one; shut() takes the old one away; page(name) is the element that moves for a page.
// how: null for a page that comes as it is, or { way: 'live' | 'still', toy }. ready(how): resolves when a live page is drawn.
// arrive(how) is told once the page stands: the room fills, the toy falls. prop(): what she throws, { id, toy }.
export function flow(from, to, { open, shut, page, ready = () => null, arrive = () => {}, prop = () => null }) {
  flowEnd();
  const alone = ALONE.includes(to);
  if (reducedMotion() || !document.body.animate) { open(null); shut(); if (alone) ochaAway(); return; }
  const layer = document.createElement('div'); layer.className = 'flowlayer'; document.body.appendChild(layer);
  const edge = document.createElement('i'); edge.className = 'flowedge';
  const a = page(from), b = page(to), app = document.getElementById('app').getBoundingClientRect(), w = app.width, h = app.height;
  Object.assign(layer.style, { left: `${app.left}px`, top: `${app.top}px`, width: `${to === 'plushies' ? w * WIDE : w}px`, height: `${h}px` });
  const how = alone ? { way: waysIn(), toy: '', x: .5 } : null;
  let opened = false, over = false, playing = [], ring = null, thrown = null, pull = null;
  const put = () => { if (!opened) { opened = true; open(how); } };
  const play = (el, keys, o) => { const p = el.animate(keys, o); playing.push(p); return p; };
  const lit = side => { edge.dataset.side = side; Object.assign(edge.style, { left: `${app.left}px`, top: `${app.top}px`, width: `${w}px`, height: `${h}px` }); document.body.insertBefore(edge, layer); };
  const me = now = {
    end() {
      if (over) return; over = true; if (now === me) now = null;
      put(); if (alone) ochaAway(); else ochaDrop(); playing.forEach(p => p.cancel()); shut();
      for (const e of [a, b]) { e.classList.remove('coming', 'going', 'above', 'waiting'); e.style.transform = ''; }
      if (ring) ring.away(); if (thrown) thrown.toy.free();
      edge.remove(); layer.remove(); delete document.body.dataset.flow; tell('end', { from, to });
      if (how) arrive(how);
    },
  };
  tell('start', { from, to, how: how && how.way });
  (async () => {
    document.body.dataset.flow = to;
    if (to === 'plushies') { thrown = await Promise.race([prop(), wait(1200)]) || null; if (over) { if (thrown) thrown.toy.free(); return; } if (thrown) how.toy = thrown.id; }
    // no toy in time (a slow phone, no signal): the room comes plainly, for she must never hug the air
    const t0 = performance.now(), aloft = ochaLift(layer);
    const follow = (hands, ms) => { if (pull) pull(hands, ms); };
    const move = aloft && from !== 'jog' && to !== 'home' && !(to === 'plushies' && !thrown) ? ochaGo(GO[to] || to, { toy: thrown && thrown.toy, follow }) : null, marks = move && move.marks;
    if (thrown && marks) play(layer, [{ transform: still }, { transform: `translate3d(${-ASIDE * w}px,0,0)` }], { duration: marks.low || 460, easing: 'cubic-bezier(.4,0,.3,1)', fill: 'both' });
    const till = ms => wait(Math.max(0, ms - (performance.now() - t0)));
    const [way, part] = to === 'home' ? [came[from] || PLAIN[from] || 'round', 0] : (move && MOVES[move.code]) || [PLAIN[to] || 'round', 0];
    const back = to === 'home', top = back ? a : b;
    if (!back) came[to] = way;
    const at = { x: w * (back ? 0.32 : 0.5), y: h * 0.72 }; at.r = Math.ceil(Math.hypot(Math.max(at.x, w - at.x), Math.max(at.y, h - at.y))) + 2;
    a.classList.add('going'); b.classList.add('coming', 'waiting');
    await frames(); if (over) return;
    put();                                   // the new page is made, and painted unseen, while she reaches: nothing is left to do when it moves
    if (way === 'round') ring = ringOf(top, at, w, h);
    const drawn = how && how.way === 'live' ? Promise.race([ready(how), wait(600)]) : null;
    await frames(); if (over) return;
    if (alone && marks && marks.catch) return void await pulled();
    if (alone && marks && marks.gone) return void await tossed();
    if (to === 'games' && marks && marks.off) return void await lifted();
    await Promise.all([till(move ? move.wait + (move.ms - move.wait) * part : 0), drawn]); if (over) return;
    await frames(); if (over) return;
    const o = { duration: MS, easing: EASE, fill: 'both' }, turned = k => back ? k.slice().reverse() : k;   // on the way back the same two pages play in reverse
    top.classList.add('above');
    const landing = ochaLand(MS, from === 'jog' || to === 'jog' ? 0 : -1.2);   // measured before the pages start to move
    if (ring) {
      const l = { duration: MS, easing: 'linear', fill: 'both' };
      play(ring.ring, turned(ring.a), l); play(top, turned(ring.b), l); play(back ? b : a, turned([{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }]), o);
    } else {
      const [comes, goes] = PATHS[way || 'up'].map(pair), inn = turned(back ? goes : comes), out = turned(back ? comes : goes);
      play(b, inn, o); play(a, out, o); lit(way); play(edge, back ? out : inn, o);
    }
    b.classList.remove('waiting');
    await Promise.race([Promise.all([landing, ...playing.map(p => p.finished)]), wait(MS + 600)]).catch(() => {});
    me.end();

    // She hangs on the page's lower edge and brings it down with her; when she lets go it is all there, and she sinks away below it.
    async function pulled() {
      let low = 0, gone = false; b.style.transform = y(-100); await Promise.all([till(marks.catch - 60), drawn]); if (over) return;
      b.classList.add('above'); b.classList.remove('waiting'); lit('down');
      const set = v => { low = Math.max(low, Math.min(h, v)); const t = `translate3d(0,${(low - h).toFixed(1)}px,0)`; b.style.transform = edge.style.transform = t; a.style.transform = `translate3d(0,${(low * .14).toFixed(1)}px,0)`; };
      set(0);
      await new Promise(done => {
        pull = (hands, ms) => { if (ms >= marks.catch) set(Math.min(hands[0].y, hands[1].y)); if (ms >= marks.end || low >= h - 1) { pull = null; done(); } };
        setTimeout(done, marks.end - marks.catch + 900);
      }); if (over) return;
      pull = null; const rest = low, t1 = performance.now(), T = 340;   // the last of the way, at the speed it had
      play(layer, [{ transform: still }, { transform: y(100) }], { duration: T, easing: 'cubic-bezier(.45,0,.9,.6)', fill: 'both' });
      await new Promise(done => { const f = t => { if (over) return done(); const k = Math.min(1, Math.max(0, (t - t1) / T)); if (!gone) set(rest + (h - rest) * (1 - (1 - k) ** 2)); if (k < 1) requestAnimationFrame(f); else { gone = true; done(); } }; requestAnimationFrame(f); });
      me.end();
    }
    // The board comes up from the floor in her hand: its upper edge stays at her palm until she lets go, then it rises the rest of the way
    // at the speed she gave it, and she glides into her place on it.
    async function lifted() {
      let top = h, was = h, at = 0, speed = 0; b.style.transform = y(100); await Promise.all([till(marks.low - 30), drawn]); if (over) return;
      b.classList.add('above'); b.classList.remove('waiting'); lit('up');
      const set = v => { top = Math.min(top, Math.max(0, v)); const t = `translate3d(0,${top.toFixed(1)}px,0)`; b.style.transform = edge.style.transform = t; a.style.transform = `translate3d(0,${((top - h) * .32).toFixed(1)}px,0)`; };
      set(h);
      await new Promise(done => {
        pull = (hands, ms) => {
          if (ms >= marks.low) { const k = Math.min(1, (ms - marks.low) / 180), now = performance.now(); set(h + (hands[move.hand].y - h) * k * k * (3 - 2 * k)); if (at && now > at) speed = speed * .5 + (was - top) / (now - at) * .5; was = top; at = now; }   // the first moment eases in, so the edge does not jump to her hand
          if (ms >= marks.off) { pull = null; done(); }
        };
        setTimeout(done, marks.off - marks.low + 900);
      }); if (over) return;
      pull = null; const rest = top, t1 = performance.now(), v0 = rest > 1 ? Math.max(.4, Math.min(2.6, speed * LIFT / rest)) : 0;
      const keep = b.style.transform; b.style.transform = ''; const landing = ochaLand(LIFT + 120, -1.2); b.style.transform = keep;   // her place is measured where the page will stand
      await new Promise(done => { const f = t => { if (over) return done(); const k = Math.min(1, Math.max(0, (t - t1) / LIFT)); set(rest * (1 - (v0 * (k * k * k - 2 * k * k + k) + 3 * k * k - 2 * k * k * k))); if (k < 1) requestAnimationFrame(f); else done(); }; requestAnimationFrame(f); });
      await Promise.race([landing, wait(700)]).catch(() => {});
      me.end();
    }
    // The toy leaves over the upper edge; the room rises over her and the page she stands on.
    async function tossed() {
      how.x = Math.max(.14, Math.min(.86, move.x * WIDE - ASIDE)); await Promise.all([till(marks.gone - 120), drawn]); if (over) return;
      const o = { duration: TOSS, easing: 'cubic-bezier(.5,.02,.2,1)', fill: 'both' };
      b.classList.add('above'); lit('up'); const [comes, goes] = PATHS.up.map(pair);
      layer.style.zIndex = 1; document.getElementById('main').appendChild(layer); Object.assign(layer.style, { position: 'absolute', left: 0, top: 0 });
      play(layer, [`translate3d(${-ASIDE * w}px,0,0)`, `translate3d(${-ASIDE * w}px,-32%,0)`].map(transform => ({ transform })), o); play(b, comes, o); play(a, goes, o); play(edge, comes, o); b.classList.remove('waiting');
      await Promise.race([Promise.all(playing.map(p => p.finished)), wait(TOSS + 500)]).catch(() => {});
      me.end();
    }
  })().catch(e => { console.warn(e); me.end(); });
}
