// Her study: an apothecary's chest. One drawer for each class of the ATC, the code most formularies use;
// a drawer pulls out and every medicine she has dispensed lies in its own compartment. On top of the chest
// stand her papers (the account), her books (the reading list) and the wireless (sound and settings).
import { S, reset } from '../core/store.js';
import { MEDS, CLASSES } from '../content/formulary.js';
import { esc, sheet, closeSheet, reducedMotion } from '../ui/dom.js';
import { onBack } from '../ui/back.js';
import { classIcon } from '../ui/icons.js';
import { serverCard, openServer } from './server.js';
import { signedIn, ACC } from '../core/account.js';
import { openAccount } from './account.js';
import { soundToggles } from '../ui/sound.js';
import { toolsFrom } from '../content/tools.js';

const inClass = id => MEDS.filter(m => m.cls === id), met = m => !!S.seenMeds[m.id];

// The three things on top. Light from the right, shadow to the left, as in her dressing room.
const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  <linearGradient id="stA" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E89A8C"/><stop offset="1" stop-color="#8E3F62"/></linearGradient>
  <linearGradient id="stB" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8F7BC4"/><stop offset="1" stop-color="#46356E"/></linearGradient>
  <linearGradient id="stC" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F3C68E"/><stop offset="1" stop-color="#A9643F"/></linearGradient>
  <linearGradient id="stW" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C98F63"/><stop offset=".5" stop-color="#94593D"/><stop offset="1" stop-color="#5A3230"/></linearGradient>
  <linearGradient id="stP" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF4E2"/><stop offset="1" stop-color="#D9BBAF"/></linearGradient>
  <radialGradient id="stL" cx=".62" cy=".4" r=".7"><stop offset="0" stop-color="#FFE9B8"/><stop offset="1" stop-color="#D98A52"/></radialGradient></defs></svg>`;
const PASS = `<svg viewBox="0 0 120 110" aria-hidden="true"><path d="M30 104l-22 4 6-6z" fill="#2A1830" opacity=".35"/><g transform="rotate(-7 62 66)"><rect x="30" y="20" width="62" height="84" rx="6" fill="url(#stA)"/><path d="M36 20v84" stroke="#5C2546" stroke-width="2" opacity=".5"/><circle cx="65" cy="52" r="15" fill="none" stroke="#F8D9A4" stroke-width="2.200"/><path d="M50 52h30M65 37c-9 9-9 21 0 30M65 37c9 9 9 21 0 30" fill="none" stroke="#F8D9A4" stroke-width="1.500"/><path d="M50 80h30M55 88h20" stroke="#F8D9A4" stroke-width="2.600" stroke-linecap="round"/></g></svg>`;
const BOOKS = `<svg viewBox="0 0 120 110" aria-hidden="true"><path d="M16 105h92l-22-5H26z" fill="#2A1830" opacity=".35"/><rect x="14" y="86" width="92" height="18" rx="3" fill="url(#stB)"/><path d="M98 89v12M22 89v12" stroke="#E9CF9A" stroke-width="2"/><rect x="22" y="68" width="80" height="18" rx="3" fill="url(#stA)"/><path d="M30 71v12M36 71v12" stroke="#F8D9A4" stroke-width="1.600"/><rect x="17" y="53" width="78" height="15" rx="3" fill="url(#stC)"/><path d="M85 55v11" stroke="#6A3527" stroke-width="2"/>
  <g transform="rotate(-5 60 44)"><path d="M58 48C46 39 32 38 20 42V22c13-4 27-2 38 7z" fill="url(#stP)"/><path d="M58 48c12-9 26-10 38-6V22c-13-4-27-2-38 7z" fill="#FFF4E2"/><path d="M27 28c9-2 17-1 25 4M27 34c9-2 17-1 25 4M66 32c8-5 16-6 24-4M66 38c8-5 16-6 24-4" fill="none" stroke="#A8829A" stroke-width="1.500"/></g></svg>`;
const RADIO = `<svg viewBox="0 0 120 110" aria-hidden="true"><path d="M14 105h94l-20-4H22z" fill="#2A1830" opacity=".35"/><path d="M84 36L102 8" stroke="#E9CF9A" stroke-width="2"/><circle cx="102" cy="8" r="3" fill="#F8E2B4"/><rect x="12" y="34" width="96" height="70" rx="14" fill="url(#stW)"/><rect x="12.800" y="34.800" width="94.400" height="68.400" rx="13" fill="none" stroke="#FFD9A8" stroke-opacity=".5" stroke-width="1.400"/><circle cx="42" cy="69" r="22" fill="#4A2A34"/>${[-14, -7, 0, 7, 14].map(y => `<path d="M${42 - Math.sqrt(400 - y * y)} ${69 + y}h${2 * Math.sqrt(400 - y * y)}" stroke="#C7936C" stroke-width="2.200"/>`).join('')}<rect x="71" y="47" width="28" height="19" rx="4" fill="url(#stL)"/><path d="M75 60h20M90 50v13" stroke="#7A3A36" stroke-width="1.500"/><circle cx="78" cy="83" r="7" fill="url(#stC)"/><circle cx="94" cy="83" r="5" fill="url(#stC)"/></svg>`;

export function studyRoom() {
  const all = MEDS.length, got = MEDS.filter(met).length;
  return `${DEFS}<div class="st"><div class="st-top">
      <button data-st="acc">${PASS}<span>${signedIn() ? esc(ACC.user.name) : 'Sign in'}</span></button>
      <button data-st="books">${BOOKS}<span>Reading list</span></button>
      <button data-st="radio">${RADIO}<span>Settings</span></button></div>
    <div class="st-chest"><p class="st-brass">The formulary · ${got} of ${all}</p>
      <div class="st-drawers">${CLASSES.map(c => { const m = inClass(c.id), n = m.filter(met).length;
    return `<button class="st-drawer ${n ? 'some' : ''}" data-drawer="${c.id}" style="--c:${c.col}" aria-label="${esc(c.full || c.name)}, ${n} of ${m.length}"><span class="st-plate"><i>${classIcon(c)}</i><b class="${c.plain.length > 34 ? 'long' : ''}">${esc(c.plain[0].toUpperCase() + c.plain.slice(1))}</b></span><em>${n}/${m.length}</em></button>`; }).join('')}</div></div>
    <div class="st-feet"></div></div>`;
}

// What lies in a compartment: a tin, a jar, a bottle or a strip, always the same one for the same medicine.
const THINGS = [
  '<rect x="13" y="23" width="38" height="29" rx="8" fill="var(--c)"/><rect x="11" y="15" width="42" height="11" rx="4" fill="#F0CF9A"/><rect x="18" y="33" width="28" height="12" rx="2" fill="#FFF6EA"/>',
  '<path d="M24 12h16v9l7 8v19a5 5 0 01-5 5H22a5 5 0 01-5-5V29l7-8z" fill="var(--c)"/><rect x="22" y="7" width="20" height="8" rx="2.500" fill="#6A3F4C"/><rect x="17" y="34" width="30" height="12" fill="#FFF6EA"/>',
  '<ellipse cx="32" cy="35" rx="23" ry="18" fill="var(--c)"/><ellipse cx="32" cy="31" rx="23" ry="17" fill="#F0CF9A"/><ellipse cx="32" cy="31" rx="17" ry="12" fill="#FFF6EA"/>',
  '<rect x="11" y="14" width="42" height="36" rx="5" fill="#DAD3E6"/><g fill="var(--c)"><circle cx="21" cy="25" r="5"/><circle cx="32" cy="25" r="5"/><circle cx="43" cy="25" r="5"/><circle cx="21" cy="39" r="5"/><circle cx="32" cy="39" r="5"/><circle cx="43" cy="39" r="5"/></g>'];
const thing = m => `<svg viewBox="0 0 64 60" aria-hidden="true">${THINGS[[...m.id].reduce((a, c) => a + c.charCodeAt(0), 0) % 4]}<path d="M46 20v26" stroke="#fff" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/></svg>`;

// The longer words on each medicine and their papers are a file of their own, fetched when a drawer first opens.
let told = null;
const stories = () => told || (told = import('../content/medicine-stories.js').catch(() => { told = null; return null; }));

// The pages of one medicine: { title, care: is it the caution page, html }. A text from before the cards is one page without a title.
const CAUTION = 'Precautions', paras = s => s.split('\n\n').map(p => `<p>${esc(p)}</p>`).join('');
function leafPages(x, t, b) {
  const src = `<div class="lf-src"><span>${t[0].length > 1 ? 'Sources' : 'Source'}</span>${t[0].map(p => `<a href="${esc(b.paperUrl(p))}" target="_blank" rel="noopener">${esc(b.PAPERS[p][0])}</a>`).join('')}</div>`;
  const cards = t.slice(1), list = Array.isArray(cards[0]) ? cards : [['', cards.join('\n\n')]];
  return list.map(([title, text], i) => ({ title, care: title === CAUTION, html: `${title || i ? '' : `<p class="lf-why">${esc(x.why)}</p>`}${paras(text)}${i === list.length - 1 ? src : ''}` }));
}
// They lie side by side and the finger pulls them, as on the cards of the town (ui/spot.js). A mouse can pull them too, the
// arrow keys turn them, and so do the dots and the name of the page that comes next.
function layPages(box, pages) {
  const n = pages.length; let at = 0, g = null;
  box.innerHTML = `<div class="lf-pages" tabindex="0" role="group" aria-label="${n} page${n > 1 ? 's, swipe to turn' : ''}">${pages.map(p => `<section class="lf-page${p.care ? ' care' : ''}"><div>${p.title ? `<h4>${esc(p.title)}</h4>` : ''}${p.html}</div></section>`).join('')}</div>
    ${n > 1 ? `<div class="lf-nav"><span class="lf-dots">${pages.map((p, i) => `<button data-page="${i}" aria-label="Page ${i + 1} of ${n}: ${esc(p.title)}"></button>`).join('')}</span><button class="lf-next" data-page="next"></button></div>` : ''}`;
  const strip = box.querySelector('.lf-pages'), leaves = [...strip.children], dots = [...box.querySelectorAll('.lf-dots button')], next = box.querySelector('.lf-next');
  const mark = () => {
    at = Math.max(0, Math.min(n - 1, Math.round(strip.scrollLeft / Math.max(1, strip.clientWidth))));
    dots.forEach((d, i) => (i === at ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current')));
    if (next) { const to = at < n - 1 ? pages[at + 1].title : 'From the start'; if (next.textContent !== to) next.textContent = to; next.classList.toggle('first', at === n - 1); }
  };
  const turn = i => { const to = Math.max(0, Math.min(n - 1, i)); leaves[to].scrollTop = 0; strip.scrollTo({ left: to * strip.clientWidth, behavior: reducedMotion() ? 'auto' : 'smooth' }); };
  mark(); strip.addEventListener('scroll', mark, { passive: true });
  strip.onpointerdown = e => { g = e.pointerType === 'mouse' && !e.target.closest('a') ? [e.clientX, e.clientY] : null; };
  strip.onpointerup = e => { if (!g) return; const dx = e.clientX - g[0], far = Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(e.clientY - g[1]); g = null; if (far) { getSelection().removeAllRanges(); turn(at + (dx < 0 ? 1 : -1)); } };
  box.onclick = e => { const b = e.target.closest('[data-page]'); if (b) turn(b.dataset.page === 'next' ? (at + 1) % n : +b.dataset.page); };
  return e => {
    const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key], down = { ArrowDown: 60, ArrowUp: -60 }[e.key];
    if (e.altKey || e.ctrlKey || e.metaKey || !(by || down)) return;
    e.preventDefault(); if (by) turn(at + by); else leaves[at].scrollBy(0, down);
  };
}

// A drawer seen from above. A tap takes a medicine out: its paper lies over the compartments, with its story and, under
// it, what the story was read in. The arrows go through the ones she has; back (hers or the phone's) puts it away again.
function openDrawer(id) {
  const c = CLASSES.find(x => x.id === id), m = inClass(id), got = m.filter(met);
  let off = null, at = -1, keys = null;
  const el = sheet(`<div class="dr" style="--c:${c.col}"><div class="dr-head"><i>${classIcon(c)}</i><h2>${esc(c.full || c.name)}</h2><em>${got.length}/${m.length}</em></div>
    <div class="dr-in">${m.map(x => (met(x) ? `<button data-med="${x.id}">${thing(x)}<span>${esc(x.name)}</span></button>` : '<i></i>')).join('')}</div>
    <p class="dr-tip">${got.length ? 'Each has a story. Tap one to read it.' : 'A medicine lies here once she has dispensed it at the counter.'}</p>
    <div class="dr-leaf" hidden></div></div>`, { closed: () => { if (off) off(); off = null; } });
  el.classList.add('drawersheet');
  if (got.length) stories();
  const box = el.querySelector('.dr'), leaf = el.querySelector('.dr-leaf');
  const away = () => { if (off) off(); off = null; box.classList.remove('read'); el.classList.remove('reading'); keys = null; leaf.hidden = true; el.scrollTop = 0; const b = el.querySelector(`[data-med="${got[at] && got[at].id}"]`); if (b) { b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'nearest' }); } };
  const take = async i => {
    at = (i + got.length) % got.length; const x = got[at];
    leaf.innerHTML = `<div class="lf-top">${thing(x)}<div><h3 tabindex="-1">${esc(x.name)}</h3><small>For ${esc(x.use)} · <span class="nw">ATC ${esc(x.atc || c.id)}</span></small></div></div>
      <div class="lf-text" aria-live="polite"></div>
      <div class="lf-foot">${got.length > 1 ? '<button data-turn="-1" aria-label="The medicine before"></button>' : ''}<button data-turn="0">Back to the drawer</button>${got.length > 1 ? '<button data-turn="1" aria-label="The next medicine"></button>' : ''}</div>`;
    keys = null; leaf.hidden = false; box.classList.add('read'); el.classList.add('reading'); el.scrollTop = 0; leaf.querySelector('h3').focus({ preventScroll: true });
    if (!off) off = onBack(() => { off = null; away(); });
    const b = await stories(), t = b && b.STORIES[x.id];
    if (got[at] !== x || leaf.hidden) return;
    const text = leaf.querySelector('.lf-text');
    if (t) keys = layPages(text, leafPages(x, t, b));
    else text.innerHTML = `<p class="lf-why">${esc(x.why)}</p><p>Its story could not be fetched just now. It will be here when there is a signal.</p>`;
  };
  leaf.addEventListener('keydown', e => { if (keys) keys(e); });
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-med]'); if (b) { take(got.findIndex(x => x.id === b.dataset.med)); return; }
    const t = e.target.closest('[data-turn]'); if (t) { if (+t.dataset.turn) take(at + +t.dataset.turn); else away(); }
  });
}

// Her books, lying in a pile: one for each part of the game, and in each every page and paper that part leans on.
// The list is fetched when the pile is first looked at. Back, hers or the phone's, shuts the book.
const CLOTH = ['#7A3B69', '#A8505F', '#4C4A86', '#B4703F', '#3F6B66', '#8A4A7E', '#5B5796', '#96563A', '#4A6277'];
const PILE = [[0, 4], [5, 0], [2, 7], [0, 1], [7, 3], [1, 5], [4, 0], [0, 6], [3, 2]];
async function openBooks() {
  let off = null, on = null;
  const el = sheet('<div class="bk"><div class="bk-head"><h2>Reading list</h2><p>One moment</p></div><div class="bk-pile"></div><div class="bk-open" hidden></div></div>', { closed: () => { if (off) off(); off = null; } });
  el.classList.add('booksheet');
  const lib = await import('../content/reading.js').catch(() => null); if (!el.isConnected) return;
  const line = el.querySelector('.bk-head p'), pile = el.querySelector('.bk-pile'), open = el.querySelector('.bk-open'), box = el.querySelector('.bk');
  if (!lib) { line.textContent = 'The books could not be fetched just now. They will be here when there is a signal.'; return; }
  const list = lib.shelves(toolsFrom(S.cleared)), many = s => s.groups.reduce((n, g) => n + g.items.length, 0);
  line.textContent = `${lib.readings(list)} pages and papers stand behind the game. Take a book from the pile.`;
  pile.innerHTML = list.map((s, i) => `<button data-book="${s.id}" style="--c:${CLOTH[i % 9]};margin:0 ${PILE[i % 9][1]}% 0 ${PILE[i % 9][0]}%"><b>${esc(s.name)}</b><em>${many(s)}</em></button>`).join('') + '<i></i>';
  const shut = () => { if (off) off(); off = null; box.classList.remove('read'); open.hidden = true; el.scrollTop = 0; const b = pile.querySelector(`[data-book="${on}"]`); if (b) b.focus({ preventScroll: true }); };
  const item = x => `<li>${x.label ? `<b>${esc(x.label)}</b>` : ''}<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.cite)}</a>${x.rec ? '<small>Known here from its library record, not its text</small>' : ''}</li>`;
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-book]'); if (e.target.closest('[data-shut]')) { shut(); return; } if (!b) return;
    const k = list.findIndex(s => s.id === b.dataset.book), s = list[k]; on = s.id;
    open.style.setProperty('--c', CLOTH[k % 9]);
    open.innerHTML = `<h3 tabindex="-1">${esc(s.name)}</h3><p>${esc(s.line)}</p>${s.groups.map(g => `<details name="bk"><summary><span>${esc(g.name)}</span><em>${g.items.length}</em></summary><ul>${g.items.map(item).join('')}</ul></details>`).join('')}<button data-shut>Back to the pile</button>`;
    open.hidden = false; box.classList.add('read'); el.scrollTop = 0; open.querySelector('h3').focus({ preventScroll: true });
    if (!off) off = onBack(() => { off = null; shut(); });
  });
}

// When this phone's copy of the game was put on the site. The browser answers with the present moment when it does not know: then nothing.
function madeOn() {
  const d = new Date(document.lastModified); if (!(Date.now() - d > 60000)) return '';
  return ', ' + d.toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}
let toggles = null;
function openRadio() {
  const el = sheet(`<h2>Sound and settings</h2><div id="sndSlot"></div><div class="st-plain">${serverCard()}</div>
    <div class="row spread"><button class="btn ghost small" id="resetBtn">Start again</button><span class="muted ver">${esc(document.documentElement.dataset.ver || '')}${madeOn()}</span></div>`);
  el.querySelector('#sndSlot').appendChild(toggles || (toggles = soundToggles()));
  el.querySelector('#serverBtn').onclick = openServer;
  el.querySelector('#resetBtn').onclick = () => {
    const q = sheet(`<h2>Start again?</h2><p>This clears the money, the buildings, her name, the wardrobe and the notebook on this device.</p>
      <div class="row"><button class="btn ghost" id="no" style="flex:1">Keep my town</button><button class="btn" id="yes" style="flex:1;background:var(--rose)">Start again</button></div>`);
    q.querySelector('#no').onclick = closeSheet;
    q.querySelector('#yes').onclick = () => { closeSheet(); reset(); };
  };
}

// A tap anywhere in the study; true when it was one of ours.
export function studyTap(target) {
  const d = target.closest('[data-drawer]'); if (d) { openDrawer(d.dataset.drawer); return true; }
  const t = target.closest('[data-st]'); if (!t) return false;
  ({ acc: openAccount, books: openBooks, radio: openRadio })[t.dataset.st](); return true;
}
