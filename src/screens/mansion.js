// Her mansion upstairs: the shelf with her titles and finds, the letters where real dilemmas are decided, her study (study.js)
// and the record of what she has done so far (record.js).
// Her wardrobe and the window seat are pages of their own (rooms.js).
import { S, on } from '../core/store.js';
import { TITLES } from '../content/titles.js';
import { PILLAR, TOTAL_LEVELS } from '../content/pillars.js';
import { titleMet, titleGaps, titleOf } from '../sim/campus.js';
import { folk, likeOf } from '../sim/economy.js';
import { $, esc, sheet, closeSheet, toast } from '../ui/dom.js';
import { ICON } from '../ui/icons.js';
import { mansionSvg } from '../ui/buildings/index.js';
import { renderCards } from './committee.js';
import { studyRoom, studyTap } from './study.js';
import { recordRoom, recordTap } from './record.js';
import { onAccount } from '../core/account.js';
import { HONOURS } from '../content/honours.js';
import { honourSvg } from '../ui/shelf-art.js';
import { THINGS, thingSvg } from '../ui/shelf-things.js';
import { STATUES, STATUE, statueNext } from '../content/statues.js';
import { statueUrl } from '../ui/statue-art.js';
import { herbShelf, drawHerbs, openHerb } from './herbs.js';
import { toolShelf, openTool } from './tools.js';

const SHOW_ALL = (() => { try { return new URLSearchParams(location.search).get('shelf') === 'all'; } catch (e) { return false; } })(); // ?shelf=all shows the full shelf, to judge the design
const TABS = [['titles', 'Shelf'], ['cards', 'Letters'], ['study', 'Study'], ['record', 'Record']];
let tab = 'titles', nav = null, bare = false;   // bare: only the empty room so far, on its way in (ui/flow.js)

// Her achievements: twenty-four honours, one for each title, three to a board beside one of her own things.
// What she has not earned stands in the dark; the next one has a lamp on it. Each opens its story.
const OWN = Object.keys(THINGS);
function titles() {
  const now = titleOf(S.levels, S.known), all = SHOW_ALL, mine = t => titleMet(S.levels, t, S.known);
  const next = all ? null : TITLES.find(t => !mine(t));
  const piece = t => { const got = all || mine(t);
    return `<button class="piece ${got ? 'got' : ''} ${t === next ? 'next' : ''}" data-honour="${t.at}" aria-label="${got ? esc(t.name) : `Not earned yet: it asks for a popularity of ${folk(t.known)}`}"><svg viewBox="0 0 60 72" aria-hidden="true">${honourSvg(HONOURS[t.at])}</svg><em>${got ? esc(t.name) : folk(t.known, true)}</em></button>`; };
  const boards = OWN.map((k, i) => { const own = `<i class="own" title="${esc(THINGS[k][0])}"><svg viewBox="0 0 60 72" aria-hidden="true">${thingSvg(k)}</svg></i>`, row = TITLES.slice(i * 3, i * 3 + 3).map(piece);
    row.splice([3, 0, 2, 0, 3, 1, 3, 0][i], 0, own); return `<div class="board">${row.join('')}</div>`; });
  // what the next one still waits for: popularity, parts of her work, or both
  const short = next ? titleGaps(S.levels, next, S.known).pillars.filter(x => x.have < x.need) : [], like = likeOf(S.known);
  const wait = next ? [S.known < next.known ? `a popularity of ${folk(next.known)}` : '', short.length > 3 ? `${short.length} parts of her work` : short.map(x => `${esc(PILLAR[x.id].short)} at level ${x.need}`).join(' and ')].filter(Boolean) : [];
  return `<div class="shelfhead"><h2>${esc(now ? now.name : 'A shelf with room on it')}</h2>
      <p class="muted">Popularity ${folk(S.known)}${like ? `, more than ${like}` : ''}. ${next ? `The next honour waits for ${wait.join(', and ')}.` : 'Every place is filled.'}</p></div>
    <svg width="0" height="0" style="position:absolute"><defs><radialGradient id="thGlow"><stop offset="0" stop-color="#FFD58A" stop-opacity=".75"/><stop offset="1" stop-color="#FFB070" stop-opacity="0"/></radialGradient></defs></svg>
    <div class="shelf">${boards.join('')}</div>${finds()}${herbShelf(all)}${toolShelf(all)}`;
}
// What she has come upon while jogging: thirty statues of London. Only an outline until she finds one.
function finds() {
  const have = S.statues || [], all = SHOW_ALL, n = all ? STATUES.length : have.length, next = statueNext(have), km = (S.jogTotal || 0) / 1000;
  const piece = s => { const got = all || have.includes(s.id);
    return `<button class="find ${got ? 'got' : ''}" data-statue="${s.id}" aria-label="${got ? esc(s.name) : 'Not found yet'}"><img src="${statueUrl(s.id)}" alt="" loading="lazy" draggable="false"><em>${got ? esc(s.name) : '?'}</em></button>`; };
  const rows = []; for (let i = 0; i < STATUES.length; i += 5) rows.push(STATUES.slice(i, i + 5));
  return `<div class="shelfhead finds"><span class="eyebrow">${n} of ${STATUES.length} found on her jogs · ${km < 10 ? km.toFixed(2) : km.toFixed(1)} km in all</span><h2>Statues of London</h2>
      <p class="muted">${next && !all ? `They wait along the river, further and further apart. The next one at about ${next.km} km.` : 'She has found them all.'}</p></div>
    <div class="shelf">${rows.map(r => `<div class="board five">${r.map(piece).join('')}</div>`).join('')}</div>`;
}
function openStatue(id) {
  const s = STATUE[id]; if (!s) return; const got = SHOW_ALL || (S.statues || []).includes(id);
  sheet(`<div class="honour statue"><img class="${got ? '' : 'sil'}" src="${statueUrl(id)}" alt=""><div><span class="eyebrow">${got ? (s.med ? 'Medicine and pharmacy' : 'Found on a jog') : 'Not found yet'}</span><h2>${got ? esc(s.name) : 'Somewhere along the river'}</h2>${got ? `<span class="muted">${esc(s.by)} · ${esc(s.place)} · ${esc(s.year)}</span>` : ''}</div></div>
    ${got ? `<div class="real"><span class="eyebrow">Its story</span><span>${esc(s.story)}</span></div>` : `<p class="muted">It comes by once she has jogged about ${s.km} km in all. So far: ${((S.jogTotal || 0) / 1000).toFixed(2)} km.</p>`}`);
}
function openHonour(at) {
  const t = TITLES.find(x => x.at === at), h = HONOURS[at]; if (!t) return;
  const got = SHOW_ALL || titleMet(S.levels, t, S.known), g = titleGaps(S.levels, t, S.known), heard = folk(t.known);
  const needs = g.pillars.length === 8 ? [`<i class="${g.pillars.every(x => x.have >= x.need) ? 'ok' : ''}">every pillar at level ${g.pillars[0].need}</i>`]
    : g.pillars.map(x => `<i class="${x.have >= x.need ? 'ok' : ''}">${esc(PILLAR[x.id].short)} ${x.need}</i>`);
  const why = g.pillars.length === 8 ? 'every part of her work' : g.pillars.map(x => PILLAR[x.id].full).join(g.pillars.length > 2 ? ', ' : ' and ');
  const el = sheet(`<div class="honour ${got ? '' : 'dark'}"><svg viewBox="0 0 60 72" aria-hidden="true">${honourSvg(h)}</svg><div><span class="eyebrow">${got ? 'On her shelf' : 'An empty place'} · popularity ${folk(t.known, true)}</span><h2>${got ? esc(t.name) : 'Not hers yet'}</h2>${got ? `<p class="learn">${esc(t.meaning)}</p>` : ''}</div></div>
    ${got ? `<div class="real"><span class="eyebrow">Its story</span><span>${esc(h.story)}</span></div><div class="real"><span class="eyebrow">Why it is hers</span><span>It came when her popularity reached ${heard}, carried by ${esc(why)}. Each title adds to her salary.</span></div>
      <button class="btn" type="button" data-again>See the moment again</button>`
      : `<p class="muted">Something will stand here when her popularity reaches ${heard} and these are in place:</p><span class="needs"><i class="${S.known >= t.known ? 'ok' : ''}">popularity ${folk(Math.min(S.known, t.known), true)} of ${folk(t.known, true)}</i>${needs.join('')}</span>`}`);
  const again = el.querySelector('[data-again]');
  if (again) again.onclick = () => import('./award.js').then(m => { closeSheet(); m.award(t, { again: true }); }, () => toast('That needs a connection the first time.'));
}

function render() {
  $('mansionTabs').innerHTML = TABS.map(([id, name]) => `<button data-mtab="${id}" class="${tab === id ? 'on' : ''}" aria-current="${tab === id ? 'page' : 'false'}">${name}${id === 'cards' && S.caseNow ? '<i class="dot"></i>' : ''}</button>`).join('');
  const body = $('mansionBody'); body.classList.toggle('bare', bare); body.dataset.room = tab;
  if (bare) body.innerHTML = tab === 'titles' ? `<div class="shelfhead"></div><div class="shelf">${'<div class="board"></div>'.repeat(OWN.length)}</div>` : '';
  else if (tab === 'cards') { body.innerHTML = '<div id="cardsRoom" class="cards"></div>'; renderCards(); }
  else body.innerHTML = tab === 'titles' ? titles() : tab === 'record' ? recordRoom() : studyRoom();
  if (!bare && tab === 'titles') drawHerbs(body);
  body.scrollTop = 0;
}
// The empty room stands: what is hers takes its place, board after board.
function fill() {
  if (!bare) return; bare = false; render(); const body = $('mansionBody'); body.classList.add('filling');
  body.querySelectorAll('.board').forEach((b, i) => [...b.children].forEach((c, k) => c.style.setProperty('--d', `${i < 7 ? i * 75 + k * 28 : 0}ms`)));
  setTimeout(() => body.classList.remove('filling'), 1300);
}

export function initMansion(navigate) {
  nav = navigate;
  const scr = $('scr-mansion');
  scr.innerHTML = `<header class="mhead"><button class="back" id="mansionBack" aria-label="Back to the town">${ICON.back || '‹'}</button><h1>Her journal</h1></header>
    <nav class="mtabs" id="mansionTabs" aria-label="Rooms"></nav><div class="mbody den" id="mansionBody"></div>`;
  $('mansionBack').onclick = () => nav('home');
  scr.addEventListener('click', e => {
    const hb = e.target.closest('[data-honour]'); if (hb) { openHonour(+hb.dataset.honour); return; }
    const sb = e.target.closest('[data-statue]'); if (sb) { openStatue(sb.dataset.statue); return; }
    const tl = e.target.closest('[data-tool]'); if (tl) { openTool(tl.dataset.tool, SHOW_ALL); return; }
    const pl = e.target.closest('[data-herb]'); if (pl) { openHerb(pl.dataset.herb, SHOW_ALL); return; }
    const t = e.target.closest('[data-mtab]'); if (t) { bare = false; tab = t.dataset.mtab; render(); return; }
    if (studyTap(e.target) || recordTap(e)) return;
    if (e.target.closest('[data-ask]')) nav('home', 'ask');
  });
  on(what => {
    if (what === 'tick' || !scr.classList.contains('on')) return;
    if (what !== 'wardrobe' && tab !== 'cards') render();
  });
  onAccount(() => { if (scr.classList.contains('on') && tab === 'study') render(); });
  return {
    show(room, how) { if (TABS.some(t => t[0] === room)) tab = room; bare = !!how && how.way === 'still'; render(); },
    // every statue drawn, before a page that is to move with all of them on it
    ready: () => Promise.all([...$('mansionBody').querySelectorAll('img')].slice(0, 5).map(i => { i.loading = 'eager'; return i.decode().catch(() => {}); })),
    arrive: fill,
  };
}
