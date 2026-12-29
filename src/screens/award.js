// She is given a title: the whole screen for a moment. What it brings her comes down into her hands (ui/ocha-award.js), she holds it, lifts it,
// reads it or bows for it, and then a card comes up under her: the title, what she did for it, and a true story of people who were given such an honour.
//
// It opens once for each title (home.js asks core/store.js which were not told yet) and again from her shelf, as often as one likes.
// Nothing of it is saved. A tap goes on to the card. Where her figure or its new moves are not here, and where the phone asks for less movement, the card comes at once.
import { S } from '../core/store.js';
import { TITLES } from '../content/titles.js';
import { HONOURS } from '../content/honours.js';
import { AWARD_STORIES } from '../content/award-stories.js';
import { PILLAR } from '../content/pillars.js';
import { titleGaps, nextTitle } from '../sim/campus.js';
import { folk, gbp, PAY } from '../sim/economy.js';
import { greetOcha, ochaGive, ochaCanGive, ochaCloser, ochaHand, ochaIs3d, ochaSay } from '../ui/ocha.js';
import { honourSvg } from '../ui/shelf-art.js';
import { sources } from '../ui/building-words.js';
import { esc, reducedMotion } from '../ui/dom.js';
import { onBack } from '../ui/back.js';
import { sfx } from '../ui/sound.js';
import { rosette, flourish, seal, goldDust } from '../ui/award-art.js';
import { stir } from '../ui/rest.js';

let open = null;
export const awardOpen = () => !!open;

// the names of her work hold an 'and' of their own: 'in talent and education, and in quality and law'
const list = l => (l.length > 1 ? `${l.slice(0, -1).map(x => `in ${x}`).join(', ')}, and in ${l.at(-1)},` : `in ${l[0]}`);
// What she did for it, in one sentence: how many had heard of her, and through which of her work
export function because(t) {
  const g = titleGaps(S.levels, t, S.known).pillars;
  return `${folk(t.known)} people had heard of her, and ${g.length === 8 ? 'every part of her work' : `her work ${list(g.map(x => PILLAR[x.id].full.toLowerCase()))}`} had grown far enough.`;
}

function card(t, again) {
  const at = TITLES.indexOf(t) + 1, h = HONOURS[t.at], [heading, when, text, ...from] = AWARD_STORIES[t.at], nx = nextTitle(S.levels, S.known);
  const day = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  return `<article class="aw-card" tabindex="-1" style="--tint:${h.tint}" hidden>${seal()}
    <div class="aw-page"><div class="aw-mark" aria-hidden="true">${rosette(t.at)}</div>
      <p class="aw-no">Title ${at} of ${TITLES.length}${again ? '' : `<i></i>${day}`}</p><h2>${esc(t.name)}</h2><p class="aw-mean">${esc(t.meaning)}</p>
      <p class="aw-why">${esc(because(t))} It adds ${gbp(PAY.honour)} to her salary for every shift.</p>
      ${flourish()}
      <p class="aw-eye">A true story</p><h3>${esc(heading)}</h3>
      <ol class="aw-when">${when.map(([y, what]) => `<li><b>${esc(y)}</b><span>${esc(what)}</span></li>`).join('')}</ol>
      ${text.map(p => `<p class="aw-text">${esc(p)}</p>`).join('')}<div class="aw-src">${sources(from)}</div>
      ${again || !nx ? '' : `<p class="aw-next">Next comes ${esc(nx.name)}${S.known < nx.known ? `, when ${folk(nx.known)} people have heard of her` : ', once its buildings stand'}.</p>`}</div>
    <div class="aw-do">${again ? '' : '<button class="btn ghost" type="button" data-aw="shelf">See her shelf</button>'}<button class="btn" type="button" data-aw="done">${again ? 'Back to her shelf' : 'Thank you'}</button></div></article>`;
}

// t: one of TITLES. again: opened from her shelf. shelf(): what 'See her shelf' does; done(): the page has gone
export function award(t, { again = false, shelf = () => {}, done = () => {} } = {}) {
  if (open) return;
  const h = HONOURS[t.at], still = reducedMotion(), can = ochaIs3d() ? ochaCanGive(h.kind) : 'no', moves = can === 'yes' && !still;
  const el = document.createElement('div');
  el.className = `award${ochaIs3d() ? '' : ' alone'}${can === 'yes' ? '' : ' plain'}`;
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', `A title: ${t.name}`);
  el.innerHTML = `<div class="aw-sky"></div><div class="aw-rose">${rosette(t.at, { lit: TITLES.indexOf(t) + 1, of: TITLES.length })}</div><div class="aw-beam"></div><div class="aw-her"></div>
    ${can === 'yes' ? '' : `<div class="aw-thing" aria-hidden="true"><svg viewBox="0 0 60 72">${honourSvg(h)}</svg></div>`}
    <canvas class="aw-dust" aria-hidden="true"></canvas>
    <div class="aw-name" aria-hidden="true"><span>${again ? 'Once more' : 'A new title'}</span><b>${esc(t.name)}</b><em>Tap to go on</em></div>${card(t, again)}`;
  document.body.appendChild(el); stir();

  const paper = el.querySelector('.aw-card'), dust = goldDust(el.querySelector('.aw-dust'), h.tint, still), timers = [];
  let shown = false, over = false, home = () => {};
  const later = (f, ms) => timers.push(setTimeout(() => { if (!over) f(); }, ms));
  const spark = n => { const p = ochaHand(); dust.burst(n, p ? (p[0].x + p[1].x) / 2 : null, p ? (p[0].y + p[1].y) / 2 : null); };

  // the card, under her
  const show = () => {
    if (shown || over) return;
    shown = true; el.classList.add('carded'); ochaCloser(); paper.hidden = false; void paper.offsetWidth; paper.classList.add('on'); sfx('page');
    paper.focus({ preventScroll: true });
  };
  // the moments of her move, as she reaches them
  const MOMENT = {
    give() { el.classList.add('given'); sfx('title'); spark(26); },
    high() { spark(54); },
    bow() { spark(34); },
    end() { later(show, 450); },
    stand: show,
  };
  const close = (then = done) => {
    if (over) return;
    over = true; timers.forEach(clearTimeout); offBack(); el.classList.add('leaving');
    setTimeout(() => { open = null; home(); dust.stop(); el.remove(); then(); }, still ? 0 : 420);
  };
  // a tap before the card is there brings it: she already stands with what she was given
  const goOn = () => { if (shown || over) return; if (moves) ochaGive(h, t.name, { after: true }); el.classList.add('given'); show(); };
  let offBack = onBack(function back() { if (shown) return close(); goOn(); offBack = onBack(back); });
  open = { close };
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-aw]');
    if (b) close(b.dataset.aw === 'shelf' ? () => { done(); shelf(); } : done);
    else if (!e.target.closest('.aw-card')) goOn();
  });

  home = greetOcha(el.querySelector('.aw-her'), 'award');
  const ms = moves ? ochaGive(h, t.name, { tell: mark => { if (!over && !shown && MOMENT[mark]) MOMENT[mark](); } }) : null;
  requestAnimationFrame(() => el.classList.add('on'));
  if (ms) { sfx('dawn'); later(show, ms + 6000); return; }      // a phone that draws very slowly still gets the card
  if (can === 'yes') ochaGive(h, t.name, { after: true }); else ochaSay('cheer');
  el.classList.add('given'); sfx('title'); if (!still) later(() => dust.burst(40), 500); later(show, still ? 0 : 1900);
}
