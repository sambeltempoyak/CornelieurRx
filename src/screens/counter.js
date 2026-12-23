// Counter: the match-3 shift. Rules live in sim/match3.js; this file is the
// patients, the orders, the drawing and the touch input.
//
// Tiles are formulary classes (ATC main groups), each with a colour and a
// shape. Patients ask for real medicines; the player matches the class the
// medicine belongs to.
import { S, on, gain, tire } from '../core/store.js';
import { focusBand } from '../sim/focus.js';
import { CLASS, MED, MEDS, NAMES } from '../content/formulary.js';
import { createBoard, step, swap, canSwap, findMove, hasMatch, findRuns, findSquares, igniteFor, luckFor, reshuffle, CRATE, HOLE } from '../sim/match3.js';
import { STORY_FACTS } from '../content/story-facts.js';
import { shiftPlan, slipKind, pickShelf, shelfCells, FLAIR, DAYS, dayFor, MIX, mixBatch } from '../sim/balance.js';
import { REACH, packs, gbp, PAY, levelsOwned, shiftIncome, clientOrder, orderHealth } from '../sim/economy.js';
import { $, esc, toast, sheet, closeSheet, reducedMotion } from '../ui/dom.js';
import { macaron, giftBox, cellArt, letterStyle, seal, SKINS, flower, leaf, butterfly, bow, asUrl, SHELL, dropArt } from '../ui/sugar.js';
import { stampArt } from '../content/events.js';
import { STORIES, CONDITIONS, CLIENTS } from '../content/text.js';
import { hallUrl } from '../ui/hall-art.js';
import { sfx } from '../ui/sound.js';
import { ochaDance } from '../ui/ocha.js';

let ROWS = 7, COLS = 7; // set by the shelf of the day (SHELVES in sim/balance.js)
const rng = Math.random;
const pick = arr => arr[Math.floor(rng() * arr.length)];
const shuffled = arr => arr.map(v => [rng(), v]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
const sleep = ms => new Promise(r => setTimeout(r, ms));

let cv, cx, CELL = 46, grid = null, shift = null, busy = false, sel = null, ghosts = [], sparks = [], hint = null, hintTimer = 0, mood = 'idle', nav = null;

// A class as a small macaron, for slips and the contract.
let skin = 'macaron';
const look = () => SKINS[skin].look;
const chip = c => macaron(c.id, c.shape, null, true, look());

/* ---------- shift and clients ---------- */
// A shift is shaped by how long she has worked (sim/balance.js), its clients
// pay by how far her investments have come (sim/economy.js), and the day's
// story chooses which classes are on the shelf.
function newShift() {
  const plan = { ...shiftPlan(S.shifts) }, L = levelsOwned(S.levels);
  // Variety (sim/balance.js): the shelf's shape is drawn at random, and most shifts are a kind of day.
  const shelf = pickShelf(S.shifts, rng(), shift && shift.shelf.id), cells = shelfCells(shelf), dayId = dayFor(S.shifts), day = DAYS[dayId];
  ROWS = shelf.rows.length; COLS = shelf.rows[0].length;
  plan.doses = Math.max(4, Math.round(plan.doses * (day.doses || 1) * cells / 49));
  plan.clients = day.clientsTo || plan.clients + (day.clients || 0);
  plan.slots = day.slots || plan.slots;
  plan.parcels += day.parcels || 0;
  // The storyline runs for three shifts, then the next one her medicines allow.
  const open = STORIES.filter(st => st.tierFrom <= plan.tierCap), story = (open.length ? open : STORIES)[Math.floor(S.shifts / 3) % (open.length || STORIES.length)];
  const all = Object.keys(CLASS);
  let kinds = shuffled(story.classes.filter(c => CLASS[c]));
  kinds = kinds.concat(shuffled(all.filter(c => !kinds.includes(c)))).slice(0, plan.kinds);
  // Medicines up to today's tier; a class with nothing that general offers its most general ones.
  const pool = kinds.flatMap(k => {
    const mine = MEDS.filter(m => m.cls === k), low = Math.min(...mine.map(m => m.tier));
    return mine.filter(m => m.tier <= Math.max(plan.tierCap, low));
  });
  const told = pool.filter(m => story.meds.includes(m.id)); // medicines the story names are asked for first
  const queue = [];
  let last = null;
  for (let i = 0; i < plan.clients; i++) {
    let from = (told.length && rng() < 0.7 ? told : pool).filter(m => m.cls !== last); // never the same class twice in a row
    if (!from.length) from = pool.filter(m => m.cls !== last);
    const med = pick(from.length ? from : pool), mode = slipKind(plan, rng());
    last = med.cls;
    let choices = [];
    if (mode) choices = shuffled([med.cls, ...shuffled(kinds.filter(k => k !== med.cls)).slice(0, 2)]);
    const o = clientOrder(L, med, plan.clients, rng());
    // Clients come from the Clients sheet by their scale (1 a person .. 5 a world body), those who order this class first.
    const size = CLIENTS.filter(c => c.scale === o.tier + 1 && c.tierFrom <= plan.tierCap), fits = size.filter(c => c.classes.includes(med.cls));
    const name = (fits.length && rng() < 0.7 ? pick(fits) : size.length ? pick(size) : { name: o.tier ? pick(REACH[o.tier].buyers) : pick(NAMES) }).name;
    const cond = CONDITIONS.filter(c => c.cls === med.cls && c.meds.includes(med.id));
    queue.push({ name, condition: cond.length ? pick(cond).name : med.use[0].toUpperCase() + med.use.slice(1), tier: o.tier, packs: o.packs, pay: o.pay, need: plan.doses, med: med.id, cls: med.cls, mode, got: 0, known: mode === 0, firstTry: true, choices, wrong: [], done: false });
  }
  const band = focusBand(S.focus);
  const moves = Math.max(8, plan.moves + band.moves);
  shift = { plan, band, L, story, moves, kinds, queue, slots: Array(plan.slots).fill(null), served: 0, movesLeft: moves, shelf, dayId, day, tally: 0, extra: 0, flair: 0, mix: null, batch: 0, coins: 0, health: 0, tidy: 0, dry: 0, over: false };
  fillSlots();
  shift.mix = mixBatch(kinds, 0, cells);
  grid = createBoard(ROWS, COLS, kinds.length, rng, plan.parcels + band.crates, shelf.rows);
  busy = false; sel = null; ghosts = []; mood = 'idle';
  $('scr-counter').classList.remove('closed');
  renderAll(); size(); bakeGround(); draw(); armHint();
  cards.length = 0; nextCard(); tellShift();
}
function fillSlots() {
  shift.slots = shift.slots.map(p => (p && !p.done ? p : shift.queue.shift() || null));
}
const active = () => shift.slots.filter(p => p && !p.done);

// Kinds (shelf indexes) somebody at the desk is still waiting for.
const wantKinds = () => [...new Set(active().filter(p => p.known && p.got < p.need).map(p => shift.kinds.indexOf(p.cls)))];
// Hands cleared tiles to the slips that asked for them. True when any landed.
function giveDoses(counts) {
  let hit = false;
  for (const [k, n] of Object.entries(counts)) {
    let left = n;
    const cls = shift.kinds[k];
    for (const p of active()) {
      if (!p.known || p.cls !== cls || left <= 0) continue;
      const take = Math.min(left, p.need - p.got);
      p.got += take; left -= take; if (take) hit = true;
    }
    shift.tidy += left;
  }
  return hit;
}
// A slip she had to answer pays more, if her first answer was right.
const payOf = p => Math.round(p.pay * (1 + (p.mode && p.firstTry ? PAY.askBonus * p.mode : 0)));
function settle(p) {
  const med = MED[p.med];
  p.done = true; shift.served++;
  shift.coins += payOf(p);
  shift.health += orderHealth(med, p.tier) * (p.mode && p.firstTry ? 1.25 : 1);
  S.seenMeds[p.med] = 1;
  mood = 'happy';
}
function choose(slot, val) {
  const p = shift.slots[slot];
  if (!p || p.known) return;
  const med = MED[p.med];
  if (val === 'skip') {
    // no bonus, no penalty: the slip simply shows its class and the lesson
    p.known = true; p.firstTry = false; sfx('tap');
    toast(`${med.name} · ${p.cls}, ${CLASS[p.cls].name}. ${med.why}`, 3200);
  } else if (val === p.cls) {
    p.known = true; sfx('right');
    toast(`${med.name} · ${p.cls}, ${CLASS[p.cls].name}. ${med.why}`, 3800);
  } else {
    p.firstTry = false; p.wrong.push(val); sfx('wrong');
    toast(`Not ${val}, ${CLASS[val].name}.`, 2400);
  }
  renderDesk();
}

/* ---------- extras: the day's twist and the week's mixture ---------- */
// Both pay a share of a shift's income on top of the slips (DAYS, MIX in sim/balance.js).
const dayTag = () => {
  const d = shift.day;
  if (!d.name) return '';
  return `<small class="day">${esc(d.name)}${d.per ? ` · ${Math.min(shift.tally, d.cap)}/${d.cap}` : ''}</small>`;
};
function extras(res) {
  const d = shift.day, income = shiftIncome(shift.L);
  // the day: parcels opened, or pieces made
  const n = shift.dayId === 'delivery' ? res.crates : shift.dayId === 'craft' ? res.made.length : 0;
  if (n && shift.tally < d.cap) {
    const paid = Math.min(n, d.cap - shift.tally);
    shift.tally += paid; shift.extra += Math.round(paid * d.per * income);
    renderEvent();
  }
  // the mixture: any pill of its classes counts, wanted by a slip or not
  let moved = false;
  for (const m of shift.mix) { const got = res.counts[shift.kinds.indexOf(m.cls)] || 0; if (got && m.got < m.need) { m.got = Math.min(m.need, m.got + got); moved = true; } }
  if (moved && shift.mix.every(m => m.got >= m.need)) {
    const pay = Math.round(MIX.pay * (shift.batch + 1) * income);
    shift.extra += pay; shift.batch++; sfx('served');
    tell(null, `<em>✓</em><span><b>Mixture made · +${gbp(pay)}</b>A bigger batch starts now, and pays more.</span>`, 3200);
    shift.mix = mixBatch(shift.kinds, shift.batch, shelfCells(shift.shelf));
  }
  if (moved) renderLegend();
}

// Flair (FLAIR in sim/balance.js): a combination of two pieces, or a long chain, pays a little.
function flair(combo, chain) {
  const share = Math.min(FLAIR.cap - shift.flair, (combo ? FLAIR.combo : 0) + Math.max(0, chain - FLAIR.chainFrom + 1) * FLAIR.chain);
  if (share <= 0) return;
  const pay = Math.round(share * shiftIncome(shift.L));
  shift.flair += share; shift.extra += pay;
  toast(`${combo ? 'Combination' : `Chain of ${chain}`} · +${gbp(pay)}`, 1600);
}

/* ---------- learning the shelf ---------- */
// Every special piece and every change of rule is named the first time it
// turns up, on a small card over the box, and all of them are kept behind "?".
// What she has already been told is remembered on this device only.
const PIECES = [
  { s: 'h', name: 'Snake', made: 'Four in a line', does: 'Swap it and it eats the whole row or column it lies along.', dots: ['....', 'xxxx', '....'] },
  { s: 'fly', name: 'Dropper', made: 'Four in a square', does: 'Swap it and one drop flies to a pill somebody is waiting for.', dots: ['xx', 'xx'] },
  { s: 'bomb', name: 'Mortar', made: 'An L or a T', does: 'Swap it and it grinds every pill around it.', dots: ['x..', 'x..', 'xxx'] },
  { s: 'jar', name: 'Flask', made: 'Five in a line', does: 'Swap it with a pill: it breaks and takes every pill of that class.', dots: ['.....', 'xxxxx', '.....'] },
];
const piece = s => PIECES.find(p => p.s === (s === 'v' ? 'h' : s));
const SEEN_KEY = 'crx-m3-seen';
let seen = null;
function seenAll() {
  if (!seen) { try { seen = JSON.parse(localStorage.getItem(SEEN_KEY)) || {}; } catch (e) { seen = {}; } }
  return seen;
}
function markSeen(key, val = 1) { seenAll()[key] = val; try { localStorage.setItem(SEEN_KEY, JSON.stringify(seen)); } catch (e) { /* this visit only */ } }
const pieceTile = s => { const c = CLASS[(shift && shift.kinds[0]) || Object.keys(CLASS)[0]]; return macaron(c.id, c.shape, s, s !== 'jar', look()); };
const dots = rows => `<svg class="dots" viewBox="0 0 ${rows[0].length * 10} ${rows.length * 10}" aria-hidden="true">${rows.map((row, r) => [...row].map((ch, c) => `<circle cx="${c * 10 + 5}" cy="${r * 10 + 5}" r="${ch === 'x' ? 4 : 1.5}" class="${ch === 'x' ? 'on' : ''}"/>`).join('')).join('')}</svg>`;
// One card at a time; the rest wait. A tap puts it away.
const cards = [];
let cardTimer = 0;
function tell(key, html, ms = 5200) {
  if (key && seenAll()[key]) return;
  if (key) markSeen(key);
  cards.push({ html, ms });
  if (!$('m3card').classList.contains('on')) nextCard();
}
function nextCard() {
  const el = $('m3card'), c = cards.shift();
  clearTimeout(cardTimer);
  if (!c) { el.classList.remove('on'); return; }
  el.innerHTML = c.html; el.classList.add('on');
  cardTimer = setTimeout(nextCard, c.ms);
}
function tellMade(list) {
  for (const s of new Set(list.map(x => (x === 'v' ? 'h' : x)))) {
    const p = piece(s);
    if (p) tell('piece-' + s, `${pieceTile(s)}<span><b>New: the ${p.name.toLowerCase()}</b>${p.does}</span>`);
  }
}
// What is different about this shift, said once each.
function tellShift() {
  const st = shift.story, was = seenAll().story;
  if (was !== st.id) {
    markSeen('story', st.id);
    tell(null, `<svg viewBox="0 0 40 40" aria-hidden="true">${stampArt(st.stamp, st.id)}</svg><span><b>${was ? 'A new story' : 'This week'}: ${esc(st.name)}</b>${was ? 'The shelf changes with it. Now on it:' : 'The story chooses the classes on the shelf:'} <i class="row">${shift.kinds.map(k => chip(CLASS[k])).join('')}</i></span>`, 6000);
  }
  if (shift.shelf.id !== 'box') tell('shelves', `<em>▦</em><span><b>A new shelf</b>The shelf changes shape from shift to shift. Pills fall past the gaps.</span>`);
  if (shift.day.name) { const d = shift.day; tell(null, `<em>★</em><span><b>${esc(d.name)}</b>${esc(d.line)}${d.per ? ` ${gbp(Math.round(d.per * shiftIncome(shift.L)))}` : ''}.</span>`, 4600); }
  tell('mix', `<em>14</em><span><b>The mixture</b>The numbers on the pills above are this week’s mixture. Clear that many of each for a bonus.</span>`);
  if (shift.plan.parcels + shift.band.crates > 0) tell('parcels', `${giftBox(look())}<span><b>New: tied parcels</b>They do not move. Clear something beside one and it opens.</span>`);
  const kinds = new Set(shift.queue.concat(shift.slots.filter(Boolean)).map(p => p.mode));
  if (kinds.has(1)) tell('ask1', `<em>?</em><span><b>New: bonus questions</b>Some slips ask which class the medicine belongs to. A right first answer pays more. Skip costs nothing.</span>`);
  if (kinds.has(2)) tell('ask2', `<em>?</em><span><b>New: condition slips</b>Some clients name only what is wrong. Choose the class that treats it, and the slip shows the medicine.</span>`);
}
function spendMove() {
  if (shift.movesLeft <= 0) return;
  shift.movesLeft--; renderBar();
  if (!shift.movesLeft) tell(null, `<em class="lt"></em><span><b>The light has gone out</b>That was the quick-hands bonus. No hurry: the shift lasts until everyone is served.</span>`, 4200);
}
function guide() {
  const el = sheet(`<span class="eyebrow">The shelf</span><h2>Line up three of a class</h2>
    <p class="muted">Three in a line, or four in a square, fill the slips waiting on that class. Bigger shapes leave a special piece.</p>
    <div class="pieces">${PIECES.map(p => `<div>${pieceTile(p.s)}${dots(p.dots)}<span><b>${p.name}</b><small>${p.made}</small>${p.does}</span></div>`).join('')}
      <div>${pieceTile('h')}${pieceTile('bomb')}<span><b>Two together</b>Swap two special pieces into each other and they go off as one bigger thing.</span></div>
      <div>${giftBox(look())}<span><b>Tied parcel</b>Does not move. Opens when something clears beside it.</span></div></div>
    <span class="eyebrow">What changes from shift to shift</span>
    <div class="steps">
      <div><i>1</i><span><b>The story</b> at the top runs for three shifts and chooses which classes are on the shelf. Tap it to read why.</span></div>
      <div><i>2</i><span><b>The slips</b> grow harder: first the medicine with its class, later a bonus question about the class, later only the condition.</span></div>
      <div><i>3</i><span><b>The clients</b> grow with what she has built in town: bigger buyers, bigger orders, bigger payments.</span></div>
      <div><i>4</i><span><b>The shelf</b> changes shape from shift to shift: taller, wider, with gaps. Pills fall past a gap.</span></div>
      <div><i>5</i><span><b>The day</b> may have a twist, named under the story: delivery day, rush hour, a bulk order, compounding day.</span></div>
      <div><i>6</i><span><b>The mixture</b> is the numbers on the pills at the top. Clear that many of each class and it pays, then a bigger batch begins.</span></div>
      <div><i>7</i><span><b>Flair</b> pays: two special pieces swapped into each other, or a long chain of falls, add a little money.</span></div>
      <div><i>8</i><span><b>The line of light</b> on the box is a quick-hands bonus. It dims with each move and never ends the shift.</span></div>
    </div>
    <span class="eyebrow">On today’s shelf</span><div class="legend shelf">${shift.kinds.map(k => `<span>${chip(CLASS[k])}${k} · ${esc(CLASS[k].name)}</span>`).join('')}</div>
    <button class="btn" id="tipsOk">Back to the counter</button>`);
  el.querySelector('#tipsOk').onclick = closeSheet;
}

// The story page: its picture on the left, what the story is about, and one
// true story from the real world. A different one each time the page opens
// (content/story-facts.js); "Another" turns to the next.
function storyPage() {
  const st = shift.story, info = STORY_FACTS[st.id], facts = (info && info.facts) || [];
  let at = (+seenAll()['fact-' + st.id] || 0) % (facts.length || 1);
  const fact = () => { const f = facts[at]; return f ? `<small>${esc(f[0])}</small><b>${esc(f[1])}</b><p>${esc(f[2])}</p>` : ''; };
  const el = sheet(`<span class="eyebrow">This week’s story</span>
    <div class="storyhead"><div class="eventart"><svg viewBox="0 0 40 40" aria-hidden="true">${stampArt(st.stamp, st.id)}</svg></div>
      <div><h2>${esc(st.name)}</h2><p>${esc((info && info.about) || st.why)}</p></div></div>
    ${facts.length ? `<div class="realworld"><span class="eyebrow">It really happened</span><div id="fact" aria-live="polite">${fact()}</div>
      <button class="btn ghost small" id="factNext">Another true story</button></div>` : ''}
    <span class="eyebrow">So the shelf holds</span><div class="legend shelf story">${shift.kinds.map(k => `<span>${chip(CLASS[k])}${esc(CLASS[k].name)}</span>`).join('')}</div>
    <button class="btn" id="evOk">Back to the counter</button>`);
  markSeen('fact-' + st.id, at + 1); // the next visit opens on the next one
  el.querySelector('#evOk').onclick = closeSheet;
  const nx = el.querySelector('#factNext');
  if (nx) nx.onclick = () => { at = (at + 1) % facts.length; markSeen('fact-' + st.id, at + 1); el.querySelector('#fact').innerHTML = fact(); };
}

function endShift() {
  shift.over = true; sfx('shift');
  cards.length = 0; nextCard(); // no card is left hanging over the closing sheet
  $('scr-counter').classList.add('closed'); // the box steps aside: the hall and its tree are seen
  const waiting = active().length + shift.queue.length;
  const spare = waiting ? 0 : Math.round(shift.movesLeft * PAY.spareMove * shiftIncome(shift.L));
  const coins = shift.coins + spare + shift.extra;
  S.shifts++;
  tire();
  gain({ coins, health: shift.health });
  const lesson = waiting > 0
    ? `${waiting} ${waiting === 1 ? 'client was' : 'clients were'} still waiting at closing time. They will be back.`
    : spare ? 'Everyone was served while the light was still on: a quick-hands bonus.' : 'Everyone was served.';
  const el = sheet(`
    <span class="eyebrow">Shift ${S.shifts} closed</span>
    <h2>${shift.served} ${shift.served === 1 ? 'client' : 'clients'} served</h2>
    <div class="perday">
      <div><b class="num">+${shift.health.toFixed(1)}</b>healthy years</div>
      <div><b class="num">+${gbp(coins)}</b>earned${spare ? `, ${gbp(spare)} of it for quick hands` : ''}${shift.extra ? `, ${gbp(shift.extra)} in bonuses` : ''}</div>
    </div>
    <div class="boardfx">${lesson}</div>
    <div class="row" style="flex-wrap:wrap">
      <button class="btn" id="again" style="flex:1">Next shift</button>
      <button class="btn ghost" id="toTown" style="flex:1">Home</button>
    </div>`, { closable: false });
  el.querySelector('#again').onclick = () => { closeSheet(); newShift(); };
  el.querySelector('#toTown').onclick = () => { closeSheet(); newShift(); goHome(); };
}

const goHome = () => nav(document.getElementById('scr-home') ? 'home' : 'town');

/* ---------- desk (clients) ---------- */
// A buyer's name on a narrow slip: drop the leading article, start with a capital.
const slipName = n => { const t = n.replace(/^(the|a|an) /, ''); return t[0].toUpperCase() + t.slice(1); };
// Three kinds of slip (p.mode): 0 shows the medicine and its class; 1 shows the
// medicine and she says the class; 2 gives only the condition and she says the class,
// then learns the medicine. The words come from the Conditions sheet.
function slipHtml(p, slot) {
  if (!p) return `<div class="slip empty">${shift.queue.length ? 'Next, please' : 'No one waiting'}</div>`;
  const med = MED[p.med], c = CLASS[p.cls], hide = p.mode === 2 && !p.known;
  const what = hide ? p.condition : med.name;
  const line = p.tier ? `${packs(p.packs)} packs · ${what}` : what;
  const pay = `<span class="num pay">${gbp(payOf(p))}</span>`;
  let body;
  if (p.known) {
    body = `<div class="need">${chip(c)}${pay}</div><div class="pips" style="--pc:${SHELL[c.id].shell};--pd:${SHELL[c.id].dark}"><i style="width:${100 * p.got / p.need}%"></i></div>`;
  } else if (p.mode === 1) {
    body = `<div class="ask"><span>Bonus · which class?</span><button class="skipq" data-slot="${slot}" data-val="skip" aria-label="Skip the question and show the class">Skip</button></div><div class="choices pills">${p.choices.map(id => `<button data-slot="${slot}" data-val="${id}" aria-label="${esc(CLASS[id].name)}" ${p.wrong.includes(id) ? 'disabled' : ''}>${chip(CLASS[id])}</button>`).join('')}</div>`;
  } else {
    body = `<div class="ask"><span>Bonus · what does it need?</span><button class="skipq" data-slot="${slot}" data-val="skip" aria-label="Skip the question and show the class">Skip</button></div><div class="choices pills">${p.choices.map(id => `<button data-slot="${slot}" data-val="${id}" aria-label="${esc(CLASS[id].name)}" ${p.wrong.includes(id) ? 'disabled' : ''}>${chip(CLASS[id])}</button>`).join('')}</div>`;
  }
  // Once the class is known the slip names it (and a condition slip now shows its medicine): that is the lesson.
  const learnt = p.known ? `<div class="cls">${esc(c.name)}</div>` : '';
  return `<div class="slip ${p.done ? 'done' : ''} t${p.tier}"><div class="nm"><span>${esc(slipName(p.name))}</span>${seal(p.tier) || '<span class="rx">Rx</span>'}</div><div class="say">${esc(line)}</div>${learnt}${p.known ? '' : `<div class="lot">${pay}</div>`}${body}</div>`;
}
// Her picture at the counter comes from outside the public repo (CRX_ART);
// without it the place stays empty until her figure is mounted there.
function renderWho() {
  const art = globalThis.CRX_ART && globalThis.CRX_ART.counter, el = $('deskWho');
  if (el.dataset.live) return; // the shell has mounted her 3D figure here
  if (!art) el.innerHTML = '';
  else if (!el.querySelector('img')) el.innerHTML = `<img src="${art}" alt="At the counter">`;
  el.classList.toggle('happy', mood === 'happy');
}
// The classes on today's shelf, as a row of pills. One lights up while a
// patient or the contract is waiting for it. A tap names it.
function renderLegend() {
  const want = new Set(active().filter(p => p.known && p.got < p.need).map(p => p.cls));
  const mix = k => (shift.mix || []).find(m => m.cls === k);
  $('legend').innerHTML = shift.kinds.map(k => {
    const m = mix(k), left = m ? Math.max(0, m.need - m.got) : 0;
    return `<button data-cls="${k}" class="${want.has(k) ? 'want' : ''}" aria-label="${esc(CLASS[k].name)}${want.has(k) ? ', asked for now' : ''}${m ? `, ${left} more for the mixture` : ''}">${chip(CLASS[k])}${m ? `<em class="${left ? '' : 'ok'}">${left || '✓'}</em>` : ''}</button>`;
  }).join('');
}
function renderEvent() {
  const st = shift.story;
  $('eventStamp').innerHTML = `<svg viewBox="0 0 40 40" aria-hidden="true">${stampArt(st.stamp, st.id)}</svg><b>${esc(st.name)}</b>${dayTag()}`;
  $('eventStamp').setAttribute('aria-label', `${st.name}. Tap for the story.`);
}
function renderDesk() {
  $('slips').style.gridTemplateColumns = `repeat(${shift.slots.length}, minmax(0, 1fr))`;
  $('slips').parentElement.classList.toggle('three', shift.slots.length > 2);
  $('slips').innerHTML = shift.slots.map(slipHtml).join('');
  renderWho();
  requestAnimationFrame(size); // the desk may have changed height
  renderLegend();
}
function renderBar() {
  // The line of light along the box is the quick-hands bonus: each move dims it,
  // and what is left when everyone is served is paid. It never ends the shift.
  const el = $('light'), left = shift.movesLeft;
  el.firstElementChild.style.width = `${100 * left / shift.moves}%`;
  el.classList.toggle('low', left <= 3);
  el.setAttribute('aria-label', left ? `Quick-hands bonus: ${left} moves of light left` : 'The quick-hands bonus has gone. No hurry.');
  $('lidRank').textContent = `Shift ${S.shifts + 1}`;
}
function rattle() {
  if (!reducedMotion()) document.querySelector('.mbox').animate([0, -5, 5, -3, 3, 0].map(x => ({ transform: `translateX(${x}px)` })), { duration: 340 });
}
// Matched macarons hop out of the box to the slip (or the contract) that
// asked for them. Called before the doses are counted, so the first patient
// still waiting on the class is the one who gets them.
function hopTargets(counts) {
  const to = {};
  for (const k of Object.keys(counts)) {
    const cls = shift.kinds[k], i = shift.slots.findIndex(p => p && !p.done && p.known && p.cls === cls && p.got < p.need);
    if (i >= 0) to[k] = () => $('slips').children[i]?.querySelector('.need svg');
  }
  return to;
}
function hop(cleared, to) {
  if (reducedMotion()) return;
  const b = cv.getBoundingClientRect(), app = $('app').getBoundingClientRect(), sent = {}, k = b.width / (CELL * COLS) || 1;
  cleared.forEach(g => {
    if (!to[g.k] || (sent[g.k] = (sent[g.k] || 0) + 1) > 5) return;
    const end = to[g.k](), pic = tileSprite({ k: g.k }); if (!end || !pic) return;
    const e = end.getBoundingClientRect(), m = document.createElement('canvas');
    m.width = pic.width; m.height = pic.height; m.getContext('2d').drawImage(pic, 0, 0);
    m.className = 'hopper'; m.style.width = m.style.height = CELL + 'px';
    const x0 = (b.left - app.left) / k + g.c * CELL, y0 = (b.top - app.top) / k + g.r * CELL;
    const x1 = (e.left - app.left + e.width / 2) / k - CELL / 2, y1 = (e.top - app.top + e.height / 2) / k - CELL / 2;
    $('app').append(m);
    m.animate([
      { transform: `translate(${x0}px,${y0}px) scale(1)` },
      { transform: `translate(${x0 * .55 + x1 * .45}px,${Math.min(y0, y1) - 26}px) scale(1.12)`, offset: .45 },
      { transform: `translate(${x1}px,${y1}px) scale(.5)`, opacity: .9 },
    ], { duration: 520, delay: (sent[g.k] - 1) * 55, easing: 'ease-in-out', fill: 'backwards' }).finished.catch(() => {}).then(() => m.remove());
  });
}
function renderAll() { renderBar(); renderDesk(); renderEvent(); }

/* ---------- drawing ---------- */
function size() {
  const wrap = cv && $('boardWrap');
  if (!wrap || !wrap.clientWidth) return;
  // The counter fills the screen without scrolling: the shelf takes whatever
  // room the slips leave, as a square, never wider than the column.
  const h = wrap.clientHeight > 120 ? wrap.clientHeight : Infinity;
  CELL = Math.max(22, Math.floor(Math.min((Math.min(440, wrap.clientWidth) - RIM) / COLS, (Math.min(560, h) - RIM) / ROWS)));
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  cv.width = CELL * COLS * dpr; cv.height = CELL * ROWS * dpr;
  cv.style.width = CELL * COLS + 'px'; cv.style.height = CELL * ROWS + 'px';
  cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (bakedAt !== CELL * dpr) { bakedAt = CELL * dpr; sprites.clear(); }
  bakeGround(dpr); draw();
}
// The shelf itself: its ground only where pills can stand, and a border that
// follows its outline. Gaps are left clear, so the hall and its tree show through.
const GROUND = { macaron: ['#ABBFDE', '#94ABD1', '#FFF8F4', 'rgba(150,120,190,.55)'], drawer: ['#56756A', '#48645A', '#E9CFA9', 'rgba(120,84,50,.7)'], blister: ['#D6DAE7', '#C3C8DA', '#FFFFFF', 'rgba(110,118,150,.55)'] };
let ground = null;
function bakeGround(dpr = Math.min(3, window.devicePixelRatio || 1)) {
  if (!grid || !cv) return;
  const W = CELL * COLS, H = CELL * ROWS, [g0, g1, rim, hair] = GROUND[skin] || GROUND.macaron;
  ground = document.createElement('canvas'); ground.width = W * dpr; ground.height = H * dpr;
  const g = ground.getContext('2d'); g.scale(dpr, dpr);
  const open = (r, c) => r >= 0 && r < ROWS && c >= 0 && c < COLS && grid[r][c] && grid[r][c].k !== HOLE;
  const fill = g.createLinearGradient(W, 0, 0, H); fill.addColorStop(0, g0); fill.addColorStop(1, g1);
  g.fillStyle = fill;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (open(r, c)) g.fillRect(c * CELL - .5, r * CELL - .5, CELL + 1, CELL + 1);
  // the border: every side of a place that faces a gap or the outside
  const edges = new Path2D(), d = 2.5;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    if (!open(r, c)) continue;
    const x0 = c * CELL, y0 = r * CELL, x1 = x0 + CELL, y1 = y0 + CELL;
    // each side is drawn a little inside its place and runs on round the corner, so the outline joins up
    const xa = open(r, c - 1) ? x0 : x0 + d, xb = open(r, c + 1) ? x1 : x1 - d, ya = open(r - 1, c) ? y0 : y0 + d, yb = open(r + 1, c) ? y1 : y1 - d;
    if (!open(r - 1, c)) { edges.moveTo(xa, y0 + d); edges.lineTo(xb, y0 + d); }
    if (!open(r + 1, c)) { edges.moveTo(xa, y1 - d); edges.lineTo(xb, y1 - d); }
    if (!open(r, c - 1)) { edges.moveTo(x0 + d, ya); edges.lineTo(x0 + d, yb); }
    if (!open(r, c + 1)) { edges.moveTo(x1 - d, ya); edges.lineTo(x1 - d, yb); }
  }
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = hair; g.lineWidth = 6.5; g.stroke(edges);
  g.strokeStyle = rim; g.lineWidth = 4.5; g.stroke(edges);
}
// Each picture is baked once at screen size into its own small canvas: an SVG
// drawn straight to the board would be re-rendered on every frame.
const RIM = 26; // the box's walls around the shelf, both sides together
const sprites = new Map();
let bakedAt = 0;
function sprite(key, make, after) {
  const hit = sprites.get(key);
  if (hit) return hit.ready ? hit.c : null;
  const px = Math.max(8, Math.round(bakedAt)), c = document.createElement('canvas'), rec = { c, ready: false };
  c.width = c.height = px; sprites.set(key, rec);
  const img = new Image();
  img.onload = () => {
    const g = c.getContext('2d'); g.drawImage(img, 0, 0, px, px);
    if (after) { g.scale(px / 100, px / 100); after(g); }
    rec.ready = true; if (sprites.get(key) === rec) draw();
  };
  img.src = asUrl(make().replace('<svg ', `<svg width="${px}" height="${px}" `));
  return null;
}
function tileSprite(t) {
  const lk = look();
  if (t.k === CRATE) return sprite('crate', () => giftBox(lk));
  const m = CLASS[shift.kinds[t.k]];
  return sprite(m.id + (t.s || ''), () => macaron(m.id, m.shape, t.s || null, false, lk), g => {
    if (t.s === 'jar') return;
    const L = letterStyle(m.id, m.shape, t.s || null, lk);
    g.font = `650 ${L.size}px Fraunces, Georgia, serif`; g.textAlign = 'center'; g.lineJoin = 'round';
    if (L.halo) { g.strokeStyle = L.halo; g.lineWidth = L.haloW; g.strokeText(m.id, L.x, L.y); }
    if (L.lite) { g.fillStyle = L.lite; g.fillText(m.id, L.x, L.y + 1.8); }
    g.fillStyle = L.fill; g.fillText(m.id, L.x, L.y);
  });
}
function drawTile(t, x, y, sc = 1, alpha = 1) {
  const c = tileSprite(t); if (!c) return;
  const w = CELL * .94 * sc;
  cx.globalAlpha = alpha; cx.drawImage(c, x - w / 2, y - w / 2, w, w); cx.globalAlpha = 1;
}
function draw() {
  if (!cx || !grid) return;
  cx.clearRect(0, 0, CELL * COLS, CELL * ROWS);
  if (ground) cx.drawImage(ground, 0, 0, CELL * COLS, CELL * ROWS);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    if (grid[r][c] && grid[r][c].k === HOLE) continue; // a gap: the hall shows through
    const cup = sprite('cup', () => cellArt(look())); if (cup) cx.drawImage(cup, c * CELL, r * CELL, CELL, CELL);
  }
  const ring = (cell, col, grow = 0) => { cx.strokeStyle = col; cx.lineWidth = 3.5; cx.beginPath(); cx.arc((cell.c + .5) * CELL, (cell.r + .5) * CELL, CELL * .46 + grow, 0, Math.PI * 2); cx.stroke(); };
  if (sel) ring(sel, SKINS[skin].sel);
  if (hint) { const g = Math.sin(performance.now() / 260) * 1.5; hint.forEach(h => ring(h, SKINS[skin].hint, g)); }
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const t = grid[r][c]; if (!t || t.k === HOLE) continue;
    drawTile(t, (c + (t.ox || 0)) * CELL + CELL / 2, (r + (t.oy || 0)) * CELL + CELL / 2);
  }
  ghosts.forEach(g => drawTile(g, g.c * CELL + CELL / 2, g.r * CELL + CELL / 2, g.sc, g.a));
  sparks.forEach(drawSpark);
}
// What a special does, shown for a moment: the snake's slither along its line,
// the mortar's ring, the flask's splashes to every pill it takes, the dropper's drop.
function drawSpark(f) {
  const k = f.k || 0, x = (f.c + .5) * CELL, y = (f.r + .5) * CELL, W = CELL * COLS, H = CELL * ROWS;
  cx.save(); cx.lineCap = 'round';
  if (f.s === 'h' || f.s === 'v') {
    const reach = Math.max(W, H) * Math.min(1, k * 1.6);
    cx.globalAlpha = 1 - k * k; cx.strokeStyle = '#FFF6D8'; cx.lineWidth = CELL * .42 * (1 - k * .6);
    cx.shadowColor = '#FFD779'; cx.shadowBlur = 10;
    // the snake slithers out both ways along its line
    const wave = d => Math.sin(d / CELL * 3.1 + k * 9) * CELL * .13;
    cx.lineWidth = CELL * .3 * (1 - k * .5); cx.lineJoin = 'round';
    cx.beginPath();
    if (f.s === 'h') { const a = Math.max(0, x - reach), b = Math.min(W, x + reach); for (let d = a; d <= b; d += 4) cx.lineTo(d, y + wave(d)); }
    else { const a = Math.max(0, y - reach), b = Math.min(H, y + reach); for (let d = a; d <= b; d += 4) cx.lineTo(x + wave(d), d); }
    cx.stroke();
  } else if (f.s === 'bomb') {
    const R = ((f.size || 2) + .6) * CELL * (.25 + .75 * k);
    cx.globalAlpha = (1 - k) * .8; cx.fillStyle = '#FFF1C9'; cx.beginPath(); cx.arc(x, y, R, 0, 7); cx.fill();
    cx.globalAlpha = 1 - k * k; cx.strokeStyle = '#F3A9B5'; cx.lineWidth = 4; cx.beginPath(); cx.arc(x, y, R, 0, 7); cx.stroke();
  } else if (f.s === 'jar') {
    cx.globalAlpha = (1 - k) * .9; cx.strokeStyle = '#FFE08A'; cx.lineWidth = 2.5;
    (f.hits || []).forEach(h => { cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x + ((h.c + .5) * CELL - x) * Math.min(1, k * 2), y + ((h.r + .5) * CELL - y) * Math.min(1, k * 2)); cx.stroke(); });
  } else if (f.s === 'flight') {
    const x1 = (f.to[1] + .5) * CELL, y1 = (f.to[0] + .5) * CELL, e = ease(k);
    const bx = x + (x1 - x) * e, by = y + (y1 - y) * e - Math.sin(Math.PI * e) * CELL * .8;
    const pic = sprite('drop', dropArt);
    if (pic) { const w = CELL * .7; cx.drawImage(pic, bx - w / 2, by - w / 2, w, w); }
  }
  cx.restore();
}
function tween(ms, fn) {
  if (reducedMotion()) { fn(1); draw(); return Promise.resolve(); }
  return new Promise(res => {
    const t0 = performance.now();
    const f = now => { const k = Math.min(1, (now - t0) / ms); fn(k); draw(); if (k < 1) requestAnimationFrame(f); else res(); };
    requestAnimationFrame(f);
  });
}
const ease = k => k * k * (3 - 2 * k);

/* ---------- playing a move ---------- */
// The hint only ever points at a colour a client has ordered: a swap that lines
// up (or squares) pills somebody is waiting for. When there is none, it stays quiet.
function findWanted() {
  const want = wantKinds();
  if (!want.length) return null;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) for (const [dr, dc] of [[0, 1], [1, 0]]) {
    const a = { r, c }, b = { r: r + dr, c: c + dc };
    if (b.r >= ROWS || b.c >= COLS || !canSwap(grid, a, b)) continue;
    swap(grid, a, b);
    const ok = findRuns(grid).some(x => want.includes(x.k)) || findSquares(grid).some(x => want.includes(x.k));
    swap(grid, a, b);
    if (ok) return [a, b];
  }
  return null;
}
function armHint() {
  clearTimeout(hintTimer); hint = null;
  if (!shift || !shift.band.hintDelay) return; // too tired for hints
  hintTimer = setTimeout(() => {
    if (busy || !shift || shift.over) return;
    hint = findWanted();
    const loop = () => { if (!hint) return; draw(); requestAnimationFrame(loop); };
    if (hint && !reducedMotion()) loop(); else draw();
  }, shift.band.hintDelay);
}
async function slide(a, b) {
  const ta = grid[a.r][a.c], tb = grid[b.r][b.c];
  await tween(130, k => { const e = 1 - ease(k); ta.ox = (b.c - a.c) * e; ta.oy = (b.r - a.r) * e; tb.ox = (a.c - b.c) * e; tb.oy = (a.r - b.r) * e; });
  ta.ox = ta.oy = tb.ox = tb.oy = 0;
}
async function tryMove(a, b) {
  if (busy || !shift || shift.over || !canSwap(grid, a, b)) { sel = null; draw(); return; }
  busy = true; sel = null; hint = null; clearTimeout(hintTimer);
  sfx('swap'); swap(grid, a, b); await slide(a, b);
  // A special goes off when it is swapped, match or not.
  let ignite = igniteFor(grid, a, b);
  const combo = ignite.some(i => i.combo);
  if (!ignite.length && !hasMatch(grid)) { sfx('nope'); swap(grid, a, b); await slide(a, b); busy = false; draw(); armHint(); return; }
  spendMove();
  let moved = [a, b], res, hit = false, chain = 0;
  const madeNow = [];
  while ((res = step(grid, shift.kinds.length, rng, moved, { ignite, want: wantKinds(), luck: luckFor(shift.dry) }))) {
    moved = []; ignite = [];
    res.made.forEach(m => madeNow.push(m.s));
    ghosts = res.cleared.map(g => ({ ...g, a: 1, sc: 1 }));
    grid.flat().forEach(t => { t.oy = -t.fall; });
    const to = hopTargets(res.counts);
    sfx('match', { n: ++chain });
    // the loudest special that went off speaks for the rest
    const boom = ['jar', 'bomb', 'h', 'v', 'rocket', 'fly'].find(k => res.burst.some(f => f.s === k) || (k === 'fly' && res.flights.length));
    if (boom) sfx(boom === 'jar' || boom === 'bomb' || boom === 'fly' ? boom : 'rocket');
    if (giveDoses(res.counts)) { hit = true; sfx('dose'); }
    extras(res);
    renderDesk(); hop(res.cleared, to);
    if (res.cleared.some(g => g.s)) rattle();
    // Each special that went off shows what it did; a butterfly is seen flying before its pill goes.
    sparks = reducedMotion() ? [] : [
      ...res.burst.filter(f => f.s !== 'fly').map(f => ({ ...f, k: 0, hits: f.s === 'jar' ? res.cleared.slice(0, 60) : null })),
      ...res.flights.map(f => ({ s: 'flight', r: f.from[0], c: f.from[1], to: f.to, k: 0 }))];
    const landing = g => res.flights.some(f => f.to[0] === g.r && f.to[1] === g.c);
    await tween(sparks.length ? (res.flights.length ? 330 : 260) : 170, k => {
      sparks.forEach(f => { f.k = k; });
      ghosts.forEach(g => { const q = landing(g) ? Math.max(0, k * 4 - 3) : Math.min(1, k * 1.5); g.a = 1 - q; g.sc = g.s ? 1 + .5 * q : 1 - .5 * q; });
    });
    ghosts = []; sparks = [];
    await tween(230, k => grid.flat().forEach(t => { t.oy = -t.fall * (1 - ease(k)); }));
    grid.flat().forEach(t => { t.oy = 0; t.fall = 0; });
  }
  flair(combo, chain);
  shift.dry = hit ? 0 : shift.dry + 1; // a dry spell brings a little luck (sim/match3.js TUNE)
  const finished = active().filter(p => p.got >= p.need);
  if (finished.length) {
    finished.forEach(settle); renderDesk(); sfx('served');
    if (!reducedMotion()) ochaDance();   // she dances for every medicine delivered, and only then
    await sleep(reducedMotion() ? 200 : 800);
    fillSlots(); mood = 'idle'; renderDesk();
  }
  if (!active().length) { busy = false; draw(); endShift(); return; } // no move limit: a shift lasts until everyone is served
  tellMade(madeNow);
  if (!findMove(grid)) { toast('No moves left on the shelf. Restocking.'); sfx('shuffle'); reshuffle(grid, shift.kinds.length, rng); }
  busy = false; draw(); armHint();
}

/* ---------- input ---------- */
let down = null;
function cellAt(e) {
  // k: how much the page is scaled on screen (1 in the game itself)
  const r = cv.getBoundingClientRect(), k = r.width / (CELL * COLS) || 1, x = (e.clientX - r.left) / k, y = (e.clientY - r.top) / k;
  return { c: Math.floor(x / CELL), r: Math.floor(y / CELL), x, y };
}
const inside = p => p.r >= 0 && p.r < ROWS && p.c >= 0 && p.c < COLS;
function wireBoard() {
  cv.addEventListener('pointerdown', e => {
    if (busy) return;
    const p = cellAt(e); if (!inside(p)) return;
    down = p; try { cv.setPointerCapture(e.pointerId); } catch (err) { /* fine */ }
  });
  cv.addEventListener('pointermove', e => {
    if (!down || busy) return;
    const p = cellAt(e), dx = p.x - down.x, dy = p.y - down.y;
    if (Math.hypot(dx, dy) < CELL * .38) return;
    const b = Math.abs(dx) > Math.abs(dy) ? { r: down.r, c: down.c + Math.sign(dx) } : { r: down.r + Math.sign(dy), c: down.c };
    const a = { r: down.r, c: down.c }; down = null;
    if (inside(b)) tryMove(a, b);
  });
  cv.addEventListener('pointerup', () => {
    if (!down || busy) { down = null; return; }
    const here = { r: down.r, c: down.c }; down = null;
    if (sel && Math.abs(sel.r - here.r) + Math.abs(sel.c - here.c) === 1) tryMove(sel, here);
    else { sel = grid[here.r][here.c].k < 0 ? null : here; draw(); armHint(); }
  });
  cv.addEventListener('pointercancel', () => { down = null; });
}

// For automated play-throughs: a move that makes a match on the live board.
export const debugMove = () => (busy || !grid ? null : findMove(grid));
export const debugSize = () => [ROWS, COLS];

// 'day' or 'night' (drawn), or the address of a picture.
export function setHall(what) {
  const drawn = what === 'day' || what === 'night';
  $('hall').src = drawn ? hallUrl(what) : what;
  $('scr-counter').dataset.hall = drawn ? what : 'photo';
}

// The board's skin: 'macaron', 'drawer' or 'blister' (SKINS in ui/sugar.js).
export function setSkin(id) {
  if (!SKINS[id]) return;
  skin = id; $('scr-counter').dataset.skin = id; S.skin = id;
  sprites.clear(); bakeGround(); renderDesk(); draw();
}
// One way out: back to the campus. A shift already begun is given up.
function leave() {
  if (busy) return;
  if (!shift || shift.over || shift.movesLeft === shift.moves) { goHome(); return; }
  const el = sheet(`<span class="eyebrow">Leave the counter</span><h2>Close this shift early?</h2>
    <p class="muted">What this shift has earned so far is not kept. A fresh shift waits when you come back.</p>
    <div class="row"><button class="btn ghost" id="stay" style="flex:1">Stay</button><button class="btn" id="leaveNow" style="flex:1">Leave</button></div>`);
  el.querySelector('#stay').onclick = closeSheet;
  el.querySelector('#leaveNow').onclick = () => { closeSheet(); newShift(); goHome(); };
}

export function initCounter(navigate) {
  nav = navigate;
  $('scr-counter').innerHTML = `
    <div class="hall" aria-hidden="true"><img id="hall" alt="">${[[12, 8], [88, 6], [28, 15], [71, 12], [6, 27], [94, 24], [50, 3], [40, 21], [62, 25], [10, 60], [92, 57]].map(([x, y], i) => `<i style="left:${x}%;top:${y}%;animation-delay:${-i * .73}s"></i>`).join('')}</div>
    <button class="leave" id="leave" aria-label="Leave the shift"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.500 5.500L8 12l6.500 6.500" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
    <button class="leave help" id="tips" aria-label="Every piece and rule of the shelf">?</button>
    <button class="m3card" id="m3card" aria-live="polite"></button>
    <div class="lid"><svg class="sugar l" viewBox="0 0 70 50" aria-hidden="true">${leaf(26, 30, 1.2, -20)}${leaf(18, 20, 1, -80)}${leaf(12, 36, 1, 60)}${flower(16, 27, 11, '#F7B9C2')}${flower(34, 36, 7, '#FFF6EE')}${flower(30, 17, 6, '#C9B6EA')}</svg>
      <h1>Cornelieur <i>Rx</i></h1><small id="lidRank"></small>
      <svg class="sugar r" viewBox="0 0 70 50" aria-hidden="true">${leaf(46, 34, 1.1, 190)}${flower(56, 34, 9, '#FBD9A6')}${butterfly(42, 20, .95, 16, '#F7BCCB', '#FFF0CE')}</svg></div>
    <div class="story"><button class="stamp" id="eventStamp"></button><div class="formulary" id="legend" role="group" aria-label="On the shelf today"></div></div>
    <div class="boardwrap" id="boardWrap"><div class="mbox"><span class="light" id="light" role="img"><i></i></span><canvas id="board" aria-label="Medicine shelf, coloured by formulary class. Swipe a tile into its neighbour to line up three."></canvas><svg class="charm bow" viewBox="-30 -16 60 50" aria-hidden="true">${bow(0, 0, 1, '#F4BFC0')}</svg><svg class="charm pull" viewBox="0 0 96 30" aria-hidden="true"><rect x="8" y="3" width="80" height="12" rx="3" fill="#E9CE96" stroke="#B48F4E" stroke-width="1"/><path d="M18 9C18 30 78 30 78 9" fill="none" stroke="#A8823F" stroke-width="6" stroke-linecap="round"/><path d="M18 8C18 28 78 28 78 8" fill="none" stroke="#E6C785" stroke-width="4.500" stroke-linecap="round"/><circle cx="18" cy="9" r="2.200" fill="#A8823F"/><circle cx="78" cy="9" r="2.200" fill="#A8823F"/></svg></div></div>
    <div class="desk"><div class="booth"><div class="who" id="deskWho"></div><div class="top-slab"></div><div class="front"><span>Pharmacist</span></div></div><div class="slips" id="slips"></div></div>`;
  setHall('night'); // always the lilac dawn hall
  skin = SKINS[S.skin] ? S.skin : 'macaron'; $('scr-counter').dataset.skin = skin;
  // The letters are written in Fraunces; bake them again once it has arrived.
  if (document.fonts) document.fonts.load('650 40px Fraunces').then(() => { sprites.clear(); draw(); }).catch(() => { /* Georgia will do */ });
  cv = $('board'); cx = cv.getContext('2d');
  wireBoard();
  $('tips').onclick = guide;
  $('m3card').onclick = nextCard;
  $('leave').onclick = leave;
  $('legend').addEventListener('click', e => {
    const b = e.target.closest('[data-cls]'); if (!b) return;
    const c = CLASS[b.dataset.cls], n = MEDS.filter(m => m.cls === c.id).sort((x, y) => x.tier - y.tier).slice(0, 3).map(m => m.name);
    toast(`${c.id} · ${c.full} (${c.plain})${n.length ? `: ${n.join(', ')}` : ''}`, 4200);
  });
  $('eventStamp').onclick = storyPage;
  $('slips').addEventListener('click', e => {
    const ch = e.target.closest('[data-val]');
    if (ch) choose(+ch.dataset.slot, ch.dataset.val);
  });
  window.addEventListener('resize', size);
  on(what => {
    if (what === 'reset') newShift();
    else if (what === 'wardrobe') renderDesk();
    else if ((what === 'upgrade' || what === 'rank') && shift && shift.movesLeft === shift.moves && !busy) newShift();
  });
  newShift();
  return { show: () => { size(); armHint(); } };
}
