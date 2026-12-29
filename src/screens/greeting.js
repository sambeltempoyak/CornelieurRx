// A card for one account: the street in its lights, snow, a present to open, and she is in it.
//
// Nothing here says whom it is for or what it says. Both are in greeting.json among her private files,
// which only an account that was let in receives (core/kit.js). No such file: nothing happens.
//   { "for": ["part of a name"], "to", "title", "lines": [], "from", "button", "versions": ["1.0.0"], "first" }
// In the versions it names it opens the game every time. A card that names none is shown once, to a game
// that has not begun. S.intro is only read here: the save is never touched.
// `first` names the soft toy this account finds before any other ("viola"); it holds in every version, card or no card.
// ?greeting=preview shows it to any approved account and marks nothing.
import { S } from '../core/store.js';
import { ACC } from '../core/account.js';
import { greetOcha, ochaSay, herFile } from '../ui/ocha.js';
import { esc } from '../ui/dom.js';
import { onBack } from '../ui/back.js';
import { carol, sfx, music } from '../ui/sound.js';
import { gap, nextPicture, noPicture } from '../ui/rest.js';

const SEEN = 'crx-greeting';
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// The name Google gives, or the part of the address before the @, holds one of the card's names.
export function isFor(card, user) {
  const who = `${(user && user.name) || ''} ${String((user && user.email) || '').split('@')[0]}`.toLowerCase();
  return !!(user && user.approved) && (Array.isArray(card.for) ? card.for : []).some(n => String(n).trim().length > 2 && who.includes(String(n).trim().toLowerCase()));
}

const seen = () => { try { return localStorage.getItem(SEEN) === '1'; } catch (e) { return false; } };
// Is this version of the game one the card opens every time?
export const everyTime = (card, ver) => (Array.isArray(card.versions) ? card.versions : []).some(v => String(v).replace(/^v/, '') === String(ver).replace(/^v/, ''));
const previewing = () => new URLSearchParams(location.search).get('greeting') === 'preview';

// then() always runs, at once when there is no card for this account.
export async function greeting(then) {
  let card = null;
  const preview = previewing();
  try {
    card = await Promise.race([read(preview), new Promise(ok => setTimeout(ok, S.intro ? 2500 : 6000))]);   // a card is never worth a wait
  } catch (e) { /* the game opens as it always does */ }
  if (!card) return then();
  try { show(card, () => { if (!preview) { try { localStorage.setItem(SEEN, '1'); } catch (e) { /* fine */ } } then(); }); }
  catch (e) { document.querySelector('.gift')?.remove(); then(); }
}
async function read(preview) {
  const blob = await herFile('greeting.json');
  if (!blob) return null;
  const card = JSON.parse(await blob.text());
  if (!card.title) return null;
  if (preview) return card;
  if (!isFor(card, ACC.user)) return null;
  return everyTime(card, document.documentElement.dataset.ver) || (!S.intro && !seen()) ? card : null;
}

// The soft toy chosen to come first for this account, or ''. Kept on the phone once read, so a run without a signal knows it too.
const FIRST = 'crx-first-toy';
export async function firstToy() {
  const known = () => { try { return (ACC.user && localStorage.getItem(FIRST)) || ''; } catch (e) { return ''; } };
  try {
    const blob = await herFile('greeting.json'); if (!blob) return known();
    const card = JSON.parse(await blob.text()), id = isFor(card, ACC.user) && typeof card.first === 'string' ? card.first : '';
    try { if (id) localStorage.setItem(FIRST, id); else localStorage.removeItem(FIRST); } catch (e) { /* fine */ }
    return id;
  } catch (e) { return known(); }
}

const GIFT = `<svg viewBox="0 0 240 250" aria-hidden="true"><defs>
  <linearGradient id="gfBox" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFB27A"/><stop offset=".5" stop-color="#F2709C"/><stop offset="1" stop-color="#8E46B4"/></linearGradient>
  <linearGradient id="gfLid" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFC391"/><stop offset=".55" stop-color="#F7829F"/><stop offset="1" stop-color="#A757C4"/></linearGradient>
  <linearGradient id="gfSilk" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFDF8"/><stop offset="1" stop-color="#F5D6DC"/></linearGradient>
  <linearGradient id="gfShade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3E1C69" stop-opacity=".42"/><stop offset=".55" stop-color="#3E1C69" stop-opacity="0"/></linearGradient></defs>
  <ellipse cx="112" cy="236" rx="104" ry="12" fill="#1C0D38" opacity=".45"/>
  <g class="gift-box"><rect x="32" y="112" width="176" height="122" rx="9" fill="url(#gfBox)"/><rect x="32" y="112" width="176" height="122" rx="9" fill="url(#gfShade)"/>
    <rect x="104" y="112" width="32" height="122" fill="url(#gfSilk)"/><rect x="32" y="112" width="176" height="13" fill="#3E1C69" opacity=".22"/></g>
  <g class="gift-lid"><rect x="22" y="78" width="196" height="40" rx="9" fill="url(#gfLid)"/><rect x="22" y="78" width="196" height="40" rx="9" fill="url(#gfShade)" opacity=".7"/><rect x="102" y="78" width="36" height="40" fill="url(#gfSilk)"/>
    <path d="M120 78C96 32 46 22 45 52c0 25 48 26 75 26z" fill="url(#gfSilk)"/><path d="M120 78c24-46 74-56 75-26 0 25-48 26-75 26z" fill="url(#gfSilk)"/>
    <path d="M112 72C98 52 70 42 66 54c-3 11 26 17 46 18zM128 72c14-20 42-30 46-18 3 11-26 17-46 18z" fill="#D989A6" opacity=".55"/>
    <ellipse cx="120" cy="75" rx="15" ry="12.500" fill="#FFF7F2"/></g></svg>`;

function show(card, done) {
  const el = document.createElement('div');
  el.className = 'gift'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', card.title);
  el.innerHTML = `<div class="gift-street"></div><div class="gift-dusk"></div><canvas class="gift-snow" aria-hidden="true"></canvas>
    <div class="gift-her"></div><div class="gift-glow"></div>
    <button class="gift-open" type="button" data-quiet><span class="gift-hop">${GIFT}</span><b class="gift-tag">${card.to ? 'For ' + esc(card.to) : 'For you'}</b><em>Tap to open</em></button>
    <article class="gift-card" hidden><h2>${esc(card.title)}</h2>${(card.lines || []).map(l => `<p>${esc(l)}</p>`).join('')}
      ${card.from ? `<p class="gift-from">${esc(card.from)}</p>` : ''}<button class="btn" type="button">${esc(card.button || 'Come in')}</button></article>`;
  document.body.appendChild(el);
  music(null);
  const rest = snow(el.querySelector('.gift-snow'));
  let quiet = () => {}, home = () => {}, opened = false, over = false;

  const close = () => {
    if (over) return; over = true;
    offBack(); quiet(); el.classList.add('leaving');
    setTimeout(() => { home(); rest(); el.remove(); music('home'); done(); }, calm() ? 0 : 480);
  };
  const open = () => {
    if (opened) return; opened = true;
    el.classList.add('open'); sfx('open'); quiet = carol();
    setTimeout(() => {
      if (over) return;
      home = greetOcha(el.querySelector('.gift-her')); el.classList.add('met');
      setTimeout(() => ochaSay('cheer'), 700);
    }, calm() ? 0 : 520);
    setTimeout(() => {
      if (over) return;
      const c = el.querySelector('.gift-card'); c.hidden = false; el.querySelector('.gift-open').hidden = true;
      requestAnimationFrame(() => c.classList.add('on'));
      c.querySelector('.btn').focus({ preventScroll: true });
    }, calm() ? 0 : 1050);
  };
  // The phone's back button opens the present first: it cannot be lost by a slip of the thumb.
  let offBack = onBack(function back() { if (opened) return close(); open(); offBack = onBack(back); });
  el.querySelector('.gift-open').onclick = open;
  el.querySelector('.gift-card .btn').onclick = close;
}

// Snow in two depths, one small canvas. Answers how to stop it.
function snow(cv) {
  const c = cv.getContext('2d'); let W = 0, H = 0, raf = 0, last = 0;
  const flakes = Array.from({ length: 90 }, (_, i) => ({ x: Math.random(), y: Math.random(), near: i % 4 === 0, s: Math.random(), w: Math.random() * 6.28 }));
  const fit = () => { const k = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * k; cv.height = H * k; c.setTransform(k, 0, 0, k, 0, 0); };
  const draw = dt => {
    c.clearRect(0, 0, W, H); c.fillStyle = '#FFF8F4';
    for (const f of flakes) {
      f.w += dt * (.6 + f.s); f.y += dt * (f.near ? .085 : .045) * (.7 + f.s * .6); f.x += Math.sin(f.w) * dt * .012 - dt * .006;
      if (f.y > 1.02) { f.y = -.02; f.x = Math.random(); } if (f.x < -.02) f.x = 1.02;
      c.globalAlpha = f.near ? .85 : .5; c.beginPath(); c.arc(f.x * W, f.y * H, f.near ? 1.9 + f.s * 1.5 : .8 + f.s, 0, 6.284); c.fill();
    }
  };
  const frame = t => { raf = nextPicture(frame, gap(16, 80)); draw(Math.min(.09, (t - last) / 1000 || 0)); last = t; };
  fit(); window.addEventListener('resize', fit);
  if (calm()) draw(0); else raf = nextPicture(frame);
  return () => { noPicture(raf); window.removeEventListener('resize', fit); };
}
