// Her mansion upstairs: the shelf with her titles and finds in four rooms, the letters where real dilemmas are decided, her study (study.js)
// and the record of what she has done so far (record.js).
// Her wardrobe and the window seat are pages of their own (rooms.js).
import { S, on } from '../core/store.js';
import { TITLES } from '../content/titles.js';
import { PILLAR, TOTAL_LEVELS } from '../content/pillars.js';
import { titleMet, titleGaps, titleOf } from '../sim/campus.js';
import { folk, likeOf } from '../sim/economy.js';
import { $, esc, sheet, closeSheet, toast, reducedMotion } from '../ui/dom.js';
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
import { herbShelf, herbDrawing, openHerb } from './herbs.js';
import { toolShelf, openTool } from './tools.js';
import { HERBS } from '../content/herbs.js';
import { toolsFrom, toolUrl } from '../content/tools.js';
import { shelfPic, allPics } from '../content/shelf-pics.js';
import { quietly } from '../ui/quiet.js';

const SHOW_ALL = (() => { try { return new URLSearchParams(location.search).get('shelf') === 'all'; } catch (e) { return false; } })(); // ?shelf=all shows the full shelf, to judge the design
const TABS = [['titles', 'Shelf'], ['cards', 'Letters'], ['study', 'Study'], ['record', 'Record']];
let tab = 'titles', nav = null, bare = false;   // bare: only the empty room so far, on its way in (ui/flow.js)

// The shelf has four rooms, and only the one she looks at is there: a page with everything on it grew too heavy to slide (docs/speed.md).
// On the ledge above them stands the newest thing of each; there is no fourth before she has a tool (screens/tools.js).
let room = 'titles';
const mineOf = id => SHOW_ALL || titleMet(S.levels, TITLES[id], S.known);
const ROOMS = [
  ['titles', 'Titles', titles, () => { let i = TITLES.length - 1; while (i > 0 && !mineOf(i)) i--; return `<svg class="${mineOf(i) ? '' : 'sil'}" viewBox="0 0 60 72" aria-hidden="true">${honourSvg(HONOURS[TITLES[i].at])}</svg>`; }],
  ['finds', 'Statues', finds, () => newest('statue', S.statues, STATUES)],
  ['herbs', 'Plants', () => herbShelf(SHOW_ALL), () => newest('herb', S.herbs, HERBS)],
  ['tools', 'Tools', () => toolShelf(SHOW_ALL), () => { const t = toolsFrom(S.cleared).at(-1); return `<img src="${toolUrl(t ? t.id : 'mortar')}" alt="">`; }, () => SHOW_ALL || toolsFrom(S.cleared).length > 0],
];
const newest = (kind, have, all) => { const id = (have || []).at(-1); return `<img class="${id ? '' : 'sil'}" src="${shelfPic(kind, id || all[0].id)}" alt="">`; };
const roomsNow = () => ROOMS.filter(r => !r[4] || r[4]());
const ledge = () => roomsNow().map(([id, name, , thing]) => `<button data-room="${id}" class="${room === id ? 'on' : ''}" aria-current="${room === id ? 'page' : 'false'}">${thing()}<span>${name}</span></button>`).join('');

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
    <div class="shelf">${boards.join('')}</div>`;
}
// What she has come upon while jogging: thirty statues of London. Only an outline until she finds one.
function finds() {
  const have = S.statues || [], all = SHOW_ALL, n = all ? STATUES.length : have.length, next = statueNext(have), km = (S.jogTotal || 0) / 1000;
  const piece = s => { const got = all || have.includes(s.id);
    return `<button class="find ${got ? 'got' : ''}" data-statue="${s.id}" aria-label="${got ? esc(s.name) : 'Not found yet'}"><img src="${shelfPic('statue', s.id)}" data-pic="statue:${s.id}" alt="" loading="lazy" decoding="async" draggable="false"><em>${got ? esc(s.name) : '?'}</em></button>`; };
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
  const body = $('mansionBody'), l = $('shelfLedge'), at = `${tab}.${tab === 'titles' ? room : ''}`, stay = !bare && body.dataset.at === at ? body.scrollTop : 0;
  body.classList.toggle('bare', bare); body.dataset.at = at; l.hidden = tab !== 'titles';
  if (tab === 'titles') { if (!roomsNow().some(r => r[0] === room)) room = 'titles'; l.innerHTML = ledge(); }
  if (bare) body.innerHTML = tab === 'titles' ? `<div class="shelfhead"></div><div class="shelf">${'<div class="board"></div>'.repeat(OWN.length)}</div>` : '';
  else if (tab === 'cards') { body.innerHTML = '<div id="cardsRoom" class="cards"></div>'; renderCards(); }
  else body.innerHTML = tab === 'titles' ? ROOMS.find(r => r[0] === room)[2]() : tab === 'record' ? recordRoom() : studyRoom();
  body.scrollTop = stay;      // something came in while she was reading: the page stays where it is
}
// Another room of the shelf comes in from its side.
function enter(id) {
  const order = ROOMS.map(r => r[0]), way = Math.sign(order.indexOf(id) - order.indexOf(room)); if (!way) return void $('mansionBody').scrollTo({ top: 0, behavior: 'smooth' });
  room = id; render(); const body = $('mansionBody'); if (reducedMotion() || !body.animate) return;
  for (const e of body.children) e.animate([{ opacity: 0, transform: `translate3d(${way * 26}px,0,0)` }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.3,1)' });
}
// The pictures of the other rooms, quietly, once she has settled: then each of them opens at once.
let fetched = false;
function ahead() {
  if (fetched) return; fetched = true;
  const fetchThem = function* () { for (const src of allPics()) { const i = new Image(); i.fetchPriority = 'low'; i.src = src; yield; } }; setTimeout(() => quietly(fetchThem()), 2500);
}
// The empty room stands: what is hers takes its place, board after board. Each board really comes on its own, so no picture has to carry them all.
function fill() {
  if (!bare) return; bare = false; if (tab !== 'titles') return void render();
  const body = $('mansionBody'), made = document.createElement('template'); made.innerHTML = ROOMS.find(r => r[0] === room)[2]();
  const boards = [...made.content.querySelectorAll('.board')], things = boards.map(b => [...b.children]); for (const b of boards) b.textContent = '';
  body.classList.remove('bare'); body.classList.add('filling'); body.replaceChildren(made.content);
  const put = i => { const b = boards[i]; if (!b || !b.isConnected) return; things[i].forEach((c, k) => c.style.setProperty('--d', `${i < 7 ? k * 28 : 0}ms`)); b.append(...things[i]); setTimeout(put, i < 6 ? 75 : 20, i + 1); };
  requestAnimationFrame(() => put(0)); setTimeout(() => body.classList.remove('filling'), 1500);
}

export function initMansion(navigate) {
  nav = navigate;
  const scr = $('scr-mansion');
  scr.innerHTML = `<header class="mhead"><button class="back" id="mansionBack" aria-label="Back to the town">${ICON.back || '‹'}</button><h1>Her journal</h1></header>
    <nav class="mtabs" id="mansionTabs" aria-label="Rooms"></nav><nav class="ledge" id="shelfLedge" aria-label="Her shelf" hidden></nav><div class="mbody den" id="mansionBody"></div>`;
  $('mansionBack').onclick = () => nav('home');
  scr.addEventListener('click', e => {
    const hb = e.target.closest('[data-honour]'); if (hb) { openHonour(+hb.dataset.honour); return; }
    const sb = e.target.closest('[data-statue]'); if (sb) { openStatue(sb.dataset.statue); return; }
    const tl = e.target.closest('[data-tool]'); if (tl) { openTool(tl.dataset.tool, SHOW_ALL); return; }
    const pl = e.target.closest('[data-herb]'); if (pl) { openHerb(pl.dataset.herb, SHOW_ALL); return; }
    const r = e.target.closest('[data-room]'); if (r) { if (bare) fill(); enter(r.dataset.room); return; }
    const t = e.target.closest('[data-mtab]'); if (t) { bare = false; tab = t.dataset.mtab; $('mansionBody').dataset.at = ''; render(); return; }
    if (studyTap(e.target) || recordTap(e)) return;
    if (e.target.closest('[data-ask]')) nav('home', 'ask');
  });
  // without a signal, and never seen before: the drawing itself stands in for its picture
  scr.addEventListener('error', async e => { const i = e.target, k = i.dataset && i.dataset.pic; if (!k) return; delete i.dataset.pic; const [kind, id] = k.split(':'), src = kind === 'statue' ? statueUrl(id) : await herbDrawing(id); if (src) i.src = src; }, true);
  on(what => {
    if (what === 'tick' || !scr.classList.contains('on')) return;
    if (what !== 'wardrobe' && tab !== 'cards') render();
  });
  onAccount(() => { if (scr.classList.contains('on') && tab === 'study') render(); });
  return {
    // to: a page of the journal ('titles', 'cards' ...), or a room of the shelf ('finds', 'herbs', 'tools')
    show(to, how) { if (TABS.some(t => t[0] === to)) tab = to; if (ROOMS.some(r => r[0] === to)) { tab = 'titles'; room = to; } $('mansionBody').dataset.at = ''; bare = !!how && how.way === 'still'; render(); },
    // every statue drawn, before a page that is to move with all of them on it
    ready: () => Promise.all([...$('mansionBody').querySelectorAll('img')].slice(0, 5).map(i => { i.loading = 'eager'; return i.decode().catch(() => {}); })),
    arrive() { fill(); ahead(); },
    hide() { $('mansionBody').textContent = ''; $('shelfLedge').textContent = ''; },      // what nobody sees is not kept: the town had to carry it along
  };
}
