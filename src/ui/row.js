// One part of her work as a street: its fifteen buildings stand side by side on
// one pavement, those she has built in daylight, the next one still a ghost with
// its price, the later ones dark. Slide along it; the words below belong to the
// building in front. Used for an investment (home.js: a ring on top) and for a
// building tapped in the town: the same street, opened at that building.
import { S } from '../core/store.js';
import { PILLAR, MAX_LEVEL } from '../content/pillars.js';
import { PAPERS, HISTORY } from '../content/paper-links.js';
import { levelCost } from '../sim/campus.js';
import { gbp, folk, brings } from '../sim/economy.js';
import { EARNS } from '../content/earns.js';
import { ICON } from './icons.js';
import { buildingSvg } from './buildings/index.js';
import { esc, sheet, closeSheet } from './dom.js';

// Every building as a picture of its own: a phone slides fifteen pictures, not fifteen drawings.
const made = {};
const picUrl = (id, n) => made[id + n] ||= URL.createObjectURL(new Blob([`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="600" height="660" viewBox="0 0 200 220">${buildingSvg(id, n)}</svg>`], { type: 'image/svg+xml' }));

// London far behind the street: roofs, a dome, a tower, drawn once in two depths.
const FAR = `<svg class="rw-far" viewBox="0 0 900 150" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <path opacity=".34" d="M0 150V96h30V84h24v12h40V70l14-10 14 10v26h44V88h30v8h26V60h8V34l4-16 4 16v26h8v36h54V78h36v18h30c0-26 16-40 34-42V40h4v14c18 2 34 16 34 42h44V80h26V66h22v14h30v16h38V50h12V24h10v26h12v46h46V82h50v14h32V72h30v24h44V90h50v60z"/>
  <path opacity=".5" d="M0 150v-34h52v-12h30v12h62v-20l22-12 22 12v20h70v-10h44v10h60v-22h16v-10h20v10h16v22h74v-14h58v14h66v-24l18-10 18 10v24h70v-12h40v12h58v-18h30v18h54v34z"/></svg>`;

const link = c => (c ? `<a class="rw-cite" href="${esc(c[1])}" target="_blank" rel="noopener noreferrer">${esc(c[0])}</a>` : '');

// What a building gives back when a shift closes (sim/economy.js), and how such a place earns its keep in the real world.
const gives = (id, n) => { const b = brings(id, n); return `<p class="rw-gives"><span>${ICON.foundation}<b class="num">${gbp(b.coins)}</b> every shift</span><span>${ICON.purse}<b class="num">${gbp(b.purse)}</b> more salary</span><span>${ICON.people}<b class="num">${folk(b.people)}</b> more know her</span></p>`; };
const earns = id => { const e = EARNS[id]; return `<p class="rw-learn"><b>How it pays its way.</b> ${esc(e.how)} ${esc(e.real)}${link([e.src, e.url])}</p>`; };

function words(id, n, lot) {
  const p = PILLAR[id], l = p.levels[n - 1], lv = S.levels[id] || 0, key = id + ':' + n;
  // further down the street nothing stands yet, so nothing is told: not even its name
  if (n > lv + 1) return `<p class="rw-of">${esc(p.measure.name)} · ${n} of ${MAX_LEVEL}</p><h2>Not built yet</h2><p class="rw-learn">Its name and its story come when it stands. ${n - lv - 1 === 1 ? 'One building comes' : `${n - lv - 1} buildings come`} before it.</p>
    <div class="rw-do"><button class="btn ghost" data-to="${lv + 1}">Back to the next one</button></div>`;
  const head = `<p class="rw-of">${esc(p.measure.name)} · ${n} of ${MAX_LEVEL}</p><h2>${esc(l.building)}</h2><p class="rw-after">after ${esc(l.example.replace(/^(A|An|The) /, x => x.toLowerCase()))}</p>`;
  if (n <= lv) return `${head}${gives(id, n)}<p class="rw-stage">${esc(l.stage)}</p>
    <p class="rw-story">${esc(l.history)}${link(HISTORY[key])}</p>
    <p class="rw-learn">${esc(l.learn)}${link(PAPERS[key])}</p>${earns(id)}
    <div class="rw-do"><button class="btn ghost" data-find="${n}">Find it in the town</button></div>`;
  const cost = levelCost(id, lv), short = cost - S.coins;
  return `${head}${gives(id, n)}<p class="rw-stage">${esc(l.stage)}</p>
    <div class="rw-do"><button class="btn" data-buy="1" ${short > 0 ? 'disabled' : ''}>${lv ? 'Build it' : 'Break ground'} · ${gbp(cost)}</button>
    ${short > 0 ? `<small>The Foundation needs ${gbp(short)} more. Every shift brings it closer.</small>` : S.boon && S.boon.id === id ? '<small>10% less, thanks to a good answer in the town.</small>' : ''}</div>
    <p class="rw-learn"><b>What it costs.</b> ${esc(l.basis)}</p>${earns(id)}`;
}

// at: the building to open at (none = the next one to build). buy(id) and find(id, n) are the town's.
export function openRow(id, { at, buy, find } = {}) {
  const p = PILLAR[id], lv = S.levels[id] || 0, first = Math.max(1, Math.min(MAX_LEVEL, at || lv + 1));
  const state = n => (n <= lv ? 'built' : n === lv + 1 ? 'next' : 'later');
  const el = sheet(`<div class="rw" style="--c:${p.color}">
    <div class="rw-sky">${FAR}<div class="rw-glow"></div>
      <div class="rw-strip" tabindex="0" aria-label="${esc(p.full)}: ${lv} of ${MAX_LEVEL} built. Slide to look along the street.">${p.levels.map((l, i) => `<button class="rw-lot ${state(i + 1)}" data-to="${i + 1}" aria-label="${state(i + 1) === 'later' ? `Building ${i + 1}, not built yet` : `${esc(l.building)}, ${state(i + 1)}`}"><i></i><img alt="" draggable="false" data-n="${i + 1}"></button>`).join('')}</div>
      <p class="rw-name">${esc(p.full)}</p></div>
    <div class="rw-rule" aria-hidden="true">${p.levels.map((l, i) => `<button data-to="${i + 1}" class="${state(i + 1)}" tabindex="-1"></button>`).join('')}</div>
    <div class="rw-words" aria-live="polite"></div></div>`);
  el.classList.add('rowsheet');
  const strip = el.querySelector('.rw-strip'), lots = [...strip.children], text = el.querySelector('.rw-words'), rule = [...el.querySelector('.rw-rule').children], far = el.querySelector('.rw-far');
  let now = 0, raf = 0, timer = 0;
  const step = () => lots[1].offsetLeft - lots[0].offsetLeft;
  let reach = 0; // while the card is still rising only the building in front is drawn; its neighbours follow
  setTimeout(() => { reach = 2; if (el.isConnected) near(now); }, 400);
  const near = n => { for (let i = Math.max(1, n - reach); i <= Math.min(MAX_LEVEL, n + reach); i++) { const im = lots[i - 1].querySelector('img'); if (!im.src) im.src = picUrl(id, i); } };
  function front(n) {
    if (n === now) return; const was = now; now = n; near(n);
    lots.forEach((x, i) => x.classList.toggle('front', i === n - 1)); rule.forEach((x, i) => x.classList.toggle('on', i === n - 1));
    clearTimeout(timer); if (was) text.classList.add('turn');
    timer = setTimeout(() => { text.innerHTML = words(id, n); text.scrollTop = 0; text.classList.remove('turn'); }, was ? 130 : 0);
  }
  const look = () => { raf = 0; const x = strip.scrollLeft / step(); front(Math.max(1, Math.min(MAX_LEVEL, Math.round(x) + 1))); far.style.transform = `translate3d(${(-x * 9).toFixed(1)}px,0,0)`; };
  const go = (n, smooth = true) => strip.scrollTo({ left: (n - 1) * step(), behavior: smooth ? 'smooth' : 'instant' });
  strip.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(look); }, { passive: true });
  strip.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); go(Math.max(1, Math.min(MAX_LEVEL, now + d))); } });
  go(first, false); look();
  el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.to) go(+b.dataset.to);
    else if (b.dataset.buy) buy(id);
    else if (b.dataset.find) { closeSheet(); find(id, +b.dataset.find); }
  });
  return el;
}
