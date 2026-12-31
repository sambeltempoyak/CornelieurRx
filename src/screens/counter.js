// Counter: the match-3 shift. Rules live in sim/match3.js; this file is the
// patients, the orders, the drawing and the touch input.
//
// Tiles are formulary classes (ATC main groups), each with a colour and a
// shape. Patients ask for real medicines; the player matches the class the
// medicine belongs to.
import { wide } from '../ui/device.js';
import { S, on, gain, tire, patch, timedShift } from '../core/store.js';
import { focusBand } from '../sim/focus.js';
import { CLASS, MED, MEDS, NAMES } from '../content/formulary.js';
import { createBoard, step, swap, canSwap, findMove, hasMatch, findRuns, findSquares, igniteFor, luckFor, shake, CRATE, HOLE } from '../sim/match3.js';
import { STORY_FACTS } from '../content/story-facts.js';
import { shiftPlan, slipKind, pickShelf, shelfCells, FLAIR, DAYS, dayFor, MIX, mixBatch } from '../sim/balance.js';
import { TOOLS, toolAfter, toolsOf, addTool, cluster, REGULARS, regularLevel, servedOf, serveClient, drawClient, dayChoices, placeStarters, keepSpecial } from '../sim/loop.js';
import { THANKS } from '../content/thanks.js';
import { TOOL_ART, badge, openBook } from './keepsakes.js';
import { REACH, packs, gbp, folk, PAY, REST_OF_DAY, salary, levelsOwned, clientOrder, priceOrder, orderHealth, herPart, herDay, usualDay, takings, heardAll, heardFrom } from '../sim/economy.js';
import { titlesEarned } from '../sim/campus.js';
import { ICON } from '../ui/icons.js';
import { $, esc, toast, sheet, closeSheet, reducedMotion } from '../ui/dom.js';
import { macaron, giftBox, letterStyle, seal, SKINS, flower, leaf, butterfly, bow, asUrl, SHELL } from '../ui/sugar.js';
import { stampArt } from '../content/events.js';
import { STORIES, CONDITIONS, CLIENTS } from '../content/text.js';
import { hallUrl } from '../ui/hall-art.js';
import { hallPic } from '../content/shelf-pics.js';
import { sfx } from '../ui/sound.js';
import { ochaDance, ochaReact } from '../ui/ocha.js';
import { bakePill, canBake, forgetPills, wakePills } from '../ui/pill-bake.js';
import { onWake } from '../ui/wake.js';
import { every, gap, nextPicture } from '../ui/rest.js';
import { watch } from '../ui/watch.js';
import { shiftWords } from '../ui/puzzle-times.js';
import { clock, spoken } from '../sim/times.js';
import { paintTray, RIM as RIM1 } from '../ui/tray.js';
import { Jar } from '../ui/jar.js';
import { paperSvg, headOf, fitWords, fitLine, soft } from '../ui/papers.js';
import { fxMount, fxSize, fxClear, fxWake, crumbs, sparks as sparkle, flash, ring as ringOut, splash, drop as dropFly, snake as snakeOut, fly as flyPill } from '../ui/fx.js';

let ROWS = 7, COLS = 7; // set by the shelf of the day (SHELVES in sim/balance.js)
const rng = Math.random;
const pick = arr => arr[Math.floor(rng() * arr.length)];
const shuffled = arr => arr.map(v => [rng(), v]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
const sleep = ms => new Promise(r => setTimeout(r, ms));

let cv, cx, CELL = 46, grid = null, shift = null, busy = false, sel = null, ghosts = [], held = null, hint = null, hintTimer = 0, mood = 'idle', nav = null;

// A class as a small macaron, for slips and the contract.
let skin = 'macaron';
const look = () => SKINS[skin].look;
// The same rendered pill as on the shelf, inside an <svg> so every place that sized the drawn one still fits.
const shots = new Map(); // 'A||macaron' -> data address
function pillSvg(cls, special = null) {
  const lk = look(), key = [cls ? cls.id : 'parcel', special || '', lk].join('|'), img = u => `<image href="${u}" width="100" height="100"/>`;
  if (shots.has(key)) return `<svg viewBox="0 0 100 100" aria-hidden="true">${img(shots.get(key))}</svg>`;
  const drawn = cls ? macaron(cls.id, cls.shape, special, special !== 'jar', lk) : giftBox(lk);
  if (!canBake()) return drawn;
  bakePill(cls ? cls.id : null, cls && cls.shape, special, lk, 120).then(c => {
    if (!c) return;
    if (!shots.has(key)) shots.set(key, c.toDataURL());
    document.querySelectorAll(`svg[data-pill="${key}"]`).forEach(el => { el.removeAttribute('data-pill'); el.innerHTML = img(shots.get(key)); });
  });
  return drawn.replace('<svg ', `<svg data-pill="${key}" `);
}
const chip = c => pillSvg(c);

/* ---------- shift and clients ---------- */
// A shift is shaped by how long she has worked (sim/balance.js), its clients
// pay by how far her investments have come (sim/economy.js), and the day's
// story chooses which classes are on the shelf.
function newShift(chosen = null) {
  tool = null;
  const plan = { ...shiftPlan(S.shifts) }, L = levelsOwned(S.levels);
  // Variety (sim/balance.js): the shelf's shape is drawn at random, and most shifts are a kind of day.
  const shelf = pickShelf(S.shifts, rng(), shift && shift.shelf.id), cells = shelfCells(shelf), dayId = DAYS[chosen] ? chosen : dayFor(S.shifts), day = DAYS[dayId];
  ROWS = shelf.rows.length; COLS = shelf.rows[0].length;
  plan.doses = Math.max(4, Math.round(plan.doses * (day.doses || 1) * cells / 49));
  // more clients bring smaller orders, two bring large ones
  const usual = plan.clients; plan.clients = day.clientsTo || usual + (day.clients || 0); plan.size = (day.worth || 1) * usual / plan.clients;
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
    const o = clientOrder(L, med, plan.size, rng(), dayId === 'bulk');
    // Clients come from the Clients sheet by their scale (1 a person .. 5 a world body), those who order this class first.
    const size = CLIENTS.filter(c => c.scale === o.tier + 1 && c.tierFrom <= plan.tierCap), fits = size.filter(c => c.classes.includes(med.cls));
    // Nobody comes twice in one shift; those she knows come more often (sim/loop.js).
    const away = list => { const l = list.filter(c => !queue.some(q => q.who === c.id)); return l.length ? l : list; };
    const from2 = fits.length && rng() < 0.7 ? fits : size, who = from2.length ? drawClient(away(from2), S, rng(), rng()) : { name: o.tier ? pick(REACH[o.tier].buyers) : pick(NAMES) }, name = who.name;
    const cond = CONDITIONS.filter(c => c.cls === med.cls && c.meds.includes(med.id));
    queue.push({ name, who: who.id || null, condition: cond.length ? pick(cond).name : med.use[0].toUpperCase() + med.use.slice(1), tier: o.tier, packs: o.packs, pay: o.pay, need: plan.doses, med: med.id, cls: med.cls, mode, got: 0, landed: 0, known: mode === 0, firstTry: true, choices, wrong: [], done: false });
  }
  const band = focusBand(S.focus);
  const moves = plan.moves;
  shift = { plan, band, L, story, moves, kinds, queue, slots: Array(plan.slots).fill(null), served: 0, movesLeft: moves, shelf, dayId, day, tally: 0, extra: 0, flair: 0, sent: [], mix: null, batch: 0, tidy: 0, dry: 0, ms: 0, over: false, ...till(L, usual) };
  fillSlots();
  shift.mix = mixBatch(kinds, 0, cells);
  grid = createBoard(ROWS, COLS, kinds.length, rng, plan.parcels, shelf.rows);
  placeStarters(grid, band.starters, rng);
  busy = false; sel = null; ghosts = []; mood = 'idle';
  $('scr-counter').classList.remove('closed');
  renderAll(); size(); bakeGround(); draw(); armHint();
  cards.length = 0; nextCard(); tellShift(); fxClear(); keepShift();
}
// The till of one shift, with two drawers (sim/economy.js). What has come in for the Foundation: its part of the orders and
// the extras. What has come in for her: her part, the fees for advice, and flair. Beside it people who heard of her, and
// healthy years. `day` and `mine` are what an ordinary day leaves each of them: the extras are shares of these.
const till = (L, clients) => ({ purses: 2, coins: 0, extra: 0, hers: 0, advice: 0, flairPay: 0, people: 0, health: 0, base: usualDay(S.levels), mine: herDay(L, clients) });
// An order that has gone out goes into the till.
function takeIn(t, p) {
  const h = herPart(p.pay);
  t.hers += h; t.coins += p.pay - h; t.people += heardFrom(p.packs);
}
// A shift kept by a game from before there were two purses: its slips get today's prices, and the till is counted again.
function reprice(sh) {
  const all = [...sh.queue, ...sh.slots.filter(p => p && !p.done), ...sh.sent];
  for (const p of all) Object.assign(p, priceOrder(sh.L, MED[p.med], p.tier, 1, rng()));
  Object.assign(sh, till(sh.L, sh.plan.clients), { extra: sh.extra || 0, health: sh.health || 0 });
  sh.sent.forEach(p => takeIn(sh, p));
  for (const p of all) if (p.mode && p.known && p.firstTry) sh.advice += PAY.advice[p.mode];
}
// A shift waits for her: it is kept on this phone after every move, and going home
// or closing the game leaves everything on the counter as it was.
const SHIFT_KEY = 'crx-m3-shift', keeps = () => !globalThis.CRX_PREVIEW || globalThis.CRX_PREVIEW.keep;
function keepShift() {
  if (!keeps()) return;
  try {
    if (!shift || shift.over) { localStorage.removeItem(SHIFT_KEY); return; }
    localStorage.setItem(SHIFT_KEY, JSON.stringify({ n: S.shifts, L: levelsOwned(S.levels), shift: { ...shift, story: shift.story.id, day: null, sent: shift.sent.map(p => ({ ...p })) }, grid: grid.map(row => row.map(t => [t.k, t.s])) }));
  } catch (e) { /* no room: the shift lives until the page closes */ }
}
function wakeShift() {
  if (!keeps()) return false;
  try {
    const k = JSON.parse(localStorage.getItem(SHIFT_KEY)); if (!k || k.n !== S.shifts || k.L !== levelsOwned(S.levels)) return false;
    const story = STORIES.find(s => s.id === k.shift.story), day = DAYS[k.shift.dayId], rows = k.shift.shelf.rows;
    if (!story || !day || k.grid.length !== rows.length || k.shift.kinds.some(c => !CLASS[c]) || k.shift.queue.concat(k.shift.slots.filter(Boolean), k.shift.sent).some(p => !MED[p.med])) return false;
    shift = { ...k.shift, story, day }; if (shift.purses !== 2) reprice(shift);
    // how long she has worked on it, in ms; one that was under way before the watch came has no time (null), and none is made up
    if (!(shift.ms >= 0)) shift.ms = shift.movesLeft === shift.moves && !shift.served ? 0 : null;
    shift.slots.concat(shift.queue).forEach(p => { if (p) { p.landed = p.got; p.shown = false; } });
    if (!shift.slots.some(p => p && !p.done)) return false;
    ROWS = rows.length; COLS = rows[0].length; let id = -1;
    grid = k.grid.map(row => row.map(([t, s]) => ({ id: id--, k: t, s, fall: 0 })));
    keepSpecial(grid, rng);   // a shift kept by an older version may have none
    busy = false; sel = null; ghosts = []; mood = 'idle'; $('scr-counter').classList.remove('closed');
    fillSlots(); renderAll(); size(); bakeGround(); draw(); armHint();
    return true;
  } catch (e) { return false; }
}
// Her shift is timed like a puzzle board (ui/watch.js): only while the shelf is in front of her, not under a sheet. Told when the shift closes, never while she
// plays, for nothing here is a race.
let clockOn = null;
const startWatch = () => { stopWatch(); clockOn = watch(() => shift && !shift.over && !$('scrim').classList.contains('on'), ms => { if (shift.ms !== null) shift.ms += ms; }); };
const stopWatch = () => { if (clockOn) clockOn.stop(); clockOn = null; };

function fillSlots() {
  shift.slots = shift.slots.map(p => (p && !p.done ? p : shift.queue.shift() || null));
}
const active = () => shift.slots.filter(p => p && !p.done);

// Kinds (shelf indexes) somebody at the desk is still waiting for.
const wantKinds = () => [...new Set(active().filter(p => p.known && p.got < p.need).map(p => shift.kinds.indexOf(p.cls)))];
// Hands cleared tiles to the orders that asked for them; says who got how many.
function giveDoses(counts) {
  const sent = [];
  for (const [k, n] of Object.entries(counts)) {
    let left = n;
    const cls = shift.kinds[k];
    for (const p of active()) {
      if (!p.known || p.cls !== cls || left <= 0) continue;
      const take = Math.min(left, p.need - p.got);
      p.got += take; left -= take; if (take) sent.push({ p, k: +k, n: take });
    }
    shift.tidy += left;
  }
  return sent;
}
function settle(p) {
  const med = MED[p.med];
  p.done = true; shift.served++; shift.sent.push(p);
  takeIn(shift, p);
  shift.health += orderHealth(med, p.tier) * (p.mode && p.firstTry ? 1.25 : 1);
  S.seenMeds[p.med] = 1;
  if (p.who) thank(p);
  mood = 'happy';
}
// One more order for this client. At some counts (REGULARS) a gift for the Foundation comes with it.
function thank(p) {
  const r = serveClient(S, p.who); S.clients = r.clients;
  if (r.step < 0) return;
  const g = REGULARS[r.step], pay = Math.max(1, Math.round(g.pay * p.pay)), person = p.tier === 0;
  shift.extra += pay; shift.thanks = (shift.thanks || []).concat({ name: p.name, step: r.step });
  tell(null, `${badge(p.tier)}<span><b>${esc(slipName(p.name))} · ${(person ? g.person : g.place).toLowerCase()}</b>${person ? `“${esc(pick(THANKS[r.step]))}” ` : ''}${gbp(pay)} for the Foundation</span>`, 4600);
}
function choose(slot, val) {
  const p = shift.slots[slot];
  if (!p || p.known) return;
  const med = MED[p.med];
  if (val === 'skip') {
    // no fee, no penalty: the slip simply shows its class and the lesson
    p.known = true; p.firstTry = false; sfx('tap');
    toast(`${med.name} · ${p.cls}, ${CLASS[p.cls].name}. ${med.why}`, 3200);
  } else if (val === p.cls) {
    p.known = true; sfx('right');
    if (p.firstTry) { // advice is her own work, and paid to her
      const fee = PAY.advice[p.mode], el = $('slips').children[slot], box = el && el.getBoundingClientRect(), at = $('scr-counter').getBoundingClientRect();
      shift.advice += fee; if (box) rise(box.left - at.left + box.width / 2, box.top - at.top + box.height * .7, `+${gbp(fee)}`, 'money hers', ICON.purse);
    }
    toast(`${med.name} · ${p.cls}, ${CLASS[p.cls].name}. ${med.why}`, 3800);
  } else {
    p.firstTry = false; p.wrong.push(val); sfx('wrong');
    toast(`Not ${val}, ${CLASS[val].name}.`, 2400);
  }
  renderDesk(); keepShift();
}

/* ---------- extras: the day's twist and the week's mixture ---------- */
// Both pay the Foundation a share of its ordinary day, on top of the slips (DAYS, MIX in sim/balance.js).
const dayTag = () => {
  const d = shift.day;
  if (!d.name) return '';
  return `<small class="day">${esc(d.name)}${d.per ? ` · ${Math.min(shift.tally, d.cap)}/${d.cap}` : ''}</small>`;
};
function extras(res) {
  const d = shift.day, income = shift.base;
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
    const id = toolAfter(shift.batch), tools = addTool(S, id), pay = Math.round(MIX.pay * (shift.batch + 1) * income * (tools ? 1 : 1.5));
    shift.extra += pay; shift.batch++; sfx('served');
    if (tools) { S.tools = tools; renderTools(id); }
    tell(null, `${tools ? TOOL_ART[id] : '<em>✓</em>'}<span><b>Mixture made · ${gbp(pay)} for the Foundation</b>${tools ? `${TOOLS[id].name} for the drawer. ${TOOLS[id].does}` : 'The drawer is full, so it pays more.'}</span>`, 4600);
    shift.mix = mixBatch(shift.kinds, shift.batch, shelfCells(shift.shelf));
  }
  if (moved) renderLegend();
}

// Flair (FLAIR in sim/balance.js): a combination of two pieces, or a long chain, pays her a little.
function flair(combo, chain, at, pair) {
  const share = Math.min(FLAIR.cap - shift.flair, (combo ? FLAIR.combo : 0) + Math.max(0, chain - FLAIR.chainFrom + 1) * FLAIR.chain);
  if (share <= 0) return;
  const pay = Math.max(1, Math.round(share * shift.mine));
  shift.flair += share; shift.flairPay += pay;
  const [x, y] = spot(at.r, at.c);
  if (combo) { rise(x, y - 30, pair[0] === pair[1] ? `Two ${pair[0].toLowerCase()}s` : `${pair[0]} and ${pair[1].toLowerCase()}`, 'big'); const h = document.querySelector('#scr-counter .bloom'); if (h && !reducedMotion()) h.animate([{ opacity: 0 }, { opacity: 1, offset: .2 }, { opacity: 0 }], 1100); }
  setTimeout(() => rise(x, y + 14, `+${gbp(pay)}`, 'money hers', ICON.purse), combo ? 220 : 380);
}

/* ---------- the drawer of tools ---------- */
// They wait under the two round buttons at the top, only while she has some. Using one is never a move.
let tool = null;
function renderTools(fresh = null) {
  const have = toolsOf(S), el = $('tools');
  el.innerHTML = Object.keys(TOOLS).filter(id => have[id]).map(id => `<button data-tool="${id}" class="${tool === id ? 'on' : ''} ${fresh === id ? 'fresh' : ''}" aria-label="${TOOLS[id].name}, ${have[id]} left. ${esc(TOOLS[id].does)}" aria-pressed="${tool === id}">${TOOL_ART[id]}<b class="num">${have[id]}</b></button>`).join('');
}
const spendTool = id => { const t = toolsOf(S); patch({ tools: { ...t, [id]: Math.max(0, t[id] - 1) } }, 'tools'); tool = null; renderTools(); };
function takeTool(id) {
  if (busy || !shift || shift.over || !toolsOf(S)[id]) return;
  sel = null; hint = null; sfx('pick');
  if (id === 'shaker') { shakeShelf(); return; }
  tool = tool === id ? null : id; renderTools(); draw();
  if (tool) toast('Tap the pill to lift.', 1800);
}
async function shakeShelf() {
  busy = true; clearTimeout(hintTimer); spendTool('shaker'); sfx('shuffle'); buzz([10, 40, 10]);
  await reorder(() => shake(grid, shift.kinds.length, rng, wantKinds()));
  busy = false; draw(); armHint(); keepShift();
}
// Every pill slides from its old place to its new one.
async function reorder(fn) {
  const was = new Map(); grid.forEach((row, r) => row.forEach((t, c) => was.set(t, [r, c])));
  rattle(); fn();
  const moved = grid.flatMap((row, r) => row.map((t, c) => { const o = was.get(t); return o ? [t, o[1] - c, o[0] - r] : [t, 0, -r - 1]; }));
  await tween(520, k => { const e = 1 - ease(k), lift = 1 - .16 * Math.sin(k * Math.PI); moved.forEach(([t, x, y]) => { t.ox = x * e; t.oy = y * e; t.sx = t.sy = lift; }); });
  moved.forEach(([t]) => { t.ox = t.oy = 0; t.sx = t.sy = 1; });
}
function lift(at) {
  const cells = cluster(grid, at.r, at.c); if (!cells.length) return;
  spendTool('tweezers'); busy = true; clearTimeout(hintTimer); hint = null; sfx('pick');
  play([], cells, at);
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
const pieceTile = s => { const c = CLASS[(shift && shift.kinds[0]) || Object.keys(CLASS)[0]]; return pillSvg(c, s); };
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
  if (shift.day.name) { const d = shift.day; tell(null, `<em>★</em><span><b>${esc(d.name)}</b>${esc(d.line)}${d.per ? ` ${gbp(Math.round(d.per * shift.base))}` : ''}.</span>`, 4600); }
  tell('mix', `<em>14</em><span><b>The mixture</b>The numbers on the pills above are this week’s mixture. Clear that many of each: it pays the Foundation, and leaves a tool.</span>`);
  if (shift.plan.parcels > 0) tell('parcels', `${pillSvg(null)}<span><b>New: tied parcels</b>They do not move. Clear something beside one and it opens.</span>`);
  const kinds = new Set(shift.queue.concat(shift.slots.filter(Boolean)).map(p => p.mode));
  if (kinds.has(1)) tell('ask1', `<em>?</em><span><b>New: questions</b>Some slips ask which class the medicine belongs to. A right first answer is advice, and pays her ${gbp(PAY.advice[1])}. Skip costs nothing.</span>`);
  if (kinds.has(2)) tell('ask2', `<em>?</em><span><b>New: condition slips</b>Some clients name only what is wrong. Choose the class that treats it. Right the first time is a consultation: ${gbp(PAY.advice[2])} for her.</span>`);
}
function spendMove() {
  if (shift.movesLeft <= 0) return;
  shift.movesLeft--; renderBar();
  if (!shift.movesLeft) ochaReact('drop');
  if (!shift.movesLeft) tell(null, `<em class="lt"></em><span><b>The light has gone out</b>That was the quick-hands bonus. No hurry: the shift lasts until everyone is served.</span>`, 4200);
}
function guide() {
  const el = sheet(`<span class="eyebrow">The shelf</span><h2>Line up three of a class</h2>
    <p class="muted">Three in a line, or four in a square, fill the slips waiting on that class. Bigger shapes leave a special piece.</p>
    <div class="pieces">${PIECES.map(p => `<div>${pieceTile(p.s)}${dots(p.dots)}<span><b>${p.name}</b><small>${p.made}</small>${p.does}</span></div>`).join('')}
      <div>${pieceTile('h')}${pieceTile('bomb')}<span><b>Two together</b>Swap two special pieces into each other and they go off as one bigger thing.</span></div>
      ${Object.keys(TOOLS).map(id => `<div>${TOOL_ART[id]}<span><b>${TOOLS[id].name}</b><small>From a finished mixture</small>${TOOLS[id].does}</span></div>`).join('')}
      <div>${pillSvg(null)}<span><b>Tied parcel</b>Does not move. Opens when something clears beside it.</span></div></div>
    <span class="eyebrow">What changes from shift to shift</span>
    <div class="steps">
      <div><i>1</i><span><b>The story</b> at the top runs for three shifts and chooses which classes are on the shelf. Tap it to read why.</span></div>
      <div><i>2</i><span><b>The slips</b> grow harder: first the medicine with its class, later a question about the class, later only the condition. A right first answer pays her ${gbp(PAY.advice[1])} or ${gbp(PAY.advice[2])}.</span></div>
      <div><i>3</i><span><b>The clients</b> grow with what she has built in town. Of every order she keeps a part for her work, most of a small one and never more than £100. The rest is the Foundation’s.</span></div>
      <div><i>4</i><span><b>The shelf</b> changes shape from shift to shift: taller, wider, with gaps. Pills fall past a gap.</span></div>
      <div><i>5</i><span><b>The day</b> may have a twist, named under the story. When a shift closes, two kinds of day are offered for the next one.</span></div>
      <div><i>6</i><span><b>The mixture</b> is the numbers on the pills at the top. Clear that many of each class: it pays the Foundation, and leaves a tool to use whenever you like.</span></div>
      <div><i>7</i><span><b>Flair</b> pays her: two special pieces swapped into each other, or a long chain of falls, add a little to her purse.</span></div>
      <div><i>8</i><span><b>Regulars</b> come back. Serve one often and a gift for the Foundation comes with the order. Tap a client’s name for the book.</span></div>
      <div><i>9</i><span><b>A special piece</b> always waits on the shelf. When the last one has gone off, she finds another. A jog or a puzzle leaves more of them on the next shelf.</span></div>
      <div><i>10</i><span><b>The line of light</b> on the box is quick hands, a little for her purse. It dims with each move and never ends the shift. Leave whenever you like: the counter waits as it is.</span></div>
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
  if (clockOn) clockOn.look();
  shift.over = true; sfx('shift');
  cards.length = 0; nextCard(); // no card is left hanging over the closing sheet
  $('scr-counter').classList.add('closed'); // the box steps aside: the hall and its tree are seen
  const waiting = active().length + shift.queue.length;
  // The till is emptied into two purses (sim/economy.js), and the buildings settle up.
  const quick = waiting ? 0 : Math.round(shift.movesLeft * PAY.spareMove * shift.mine), titles = titlesEarned(S.levels, S.known).length;
  const hers = [['Of the orders', shift.hers], ['For advice', shift.advice], ['Quick hands, flair', quick + shift.flairPay], ['Salary', salary(levelsOwned(S.levels), titles)]];
  const theirs = [['Of the orders', shift.coins], ['Rest of the day', REST_OF_DAY], ['Her buildings', takings(S.levels)], ['Gifts, extras', shift.extra]];
  const sum = list => list.reduce((n, l) => n + l[1], 0), heard = shift.people + heardAll(S.levels);
  S.shifts++; keepShift();
  const done = { ms: shift.ms, pills: shift.sent.reduce((n, p) => n + p.need, 0), orders: shift.sent.length }, place = shift.ms ? timedShift(done) : 0;
  tire();
  const people = gain({ coins: sum(theirs), purse: sum(hers), health: shift.health, people: heard });   // those who had not heard of her before
  const promoted = titlesEarned(S.levels, S.known).length > titles;
  const column = (id, mark, name, list) => `<section class="${id}"><h3>${mark}${name}</h3><b class="num" aria-label="${gbp(sum(list))}">${gbp(sum(list))}</b>
      <dl>${list.filter(l => l[1]).map(([what, n]) => `<div><dt>${what}</dt><dd class="num">${gbp(n)}</dd></div>`).join('')}</dl></section>`;
  const next = dayChoices(S.shifts, shift.dayId, rng());
  const el = sheet(`
    <div class="m3end"><span class="eyebrow">Shift ${S.shifts} closed</span>${done.ms ? `<p class="m3time" aria-label="It took ${spoken(done.ms)}: ${shiftWords(done, place)}"><b class="num">${clock(done.ms)}</b><span>${shiftWords(done, place)}</span></p>` : done.ms === null ? '<p class="m3time"><span>No time for this shift: it was begun before the watch came.</span></p>' : ''}</div>
    <div class="m3till">${column('hers', ICON.purse, 'Her purse', hers)}${column('theirs', ICON.foundation, 'The Foundation', theirs)}</div>
    <p class="m3name">${ICON.people}<span>Her popularity grew by <b class="num">${folk(people)}</b>, and <b class="num">${shift.health.toFixed(1)}</b> healthy years were given.${promoted ? ' <b>A new title waits for her at home.</b>' : ''}</span></p>
    <div class="served ${shift.sent.length < 6 ? 'few' : ''}">${shift.sent.map((p, i) => `<figure style="--i:${i}"><canvas class="jar"></canvas><figcaption>${esc(slipName(p.name))}</figcaption></figure>`).join('')}</div>
    ${waiting > 0 ? `<p class="extras">${waiting} ${waiting === 1 ? 'client was' : 'clients were'} still waiting at closing time. They will be back.</p>` : ''}
    ${next.length > 1 ? '<p class="nextq">What kind of day next?</p>' : ''}
    <div class="nextday">${next.map(d => `<button class="btn" data-day="${d}"><b>${next.length > 1 ? esc(DAYS[d].pick || DAYS[d].name) : 'Next shift'}</b>${next.length > 1 ? `<small>${esc(DAYS[d].short || DAYS[d].line)}</small>` : ''}</button>`).join('')}</div>
    <button class="btn ghost small" id="toTown">Home</button>`, { closable: false });
  shift.sent.forEach((p, i) => { p.landed = p.need; new Jar(el.querySelectorAll('canvas.jar')[i], p, () => tileSprite({ k: shift.kinds.indexOf(p.cls) })); });
  countUp(el.querySelector('.hers > b'), sum(hers)); countUp(el.querySelector('.theirs > b'), sum(theirs));
  el.querySelectorAll('[data-day]').forEach(b => { b.onclick = () => { closeSheet(); newShift(b.dataset.day); }; });
  el.querySelector('#toTown').onclick = () => { closeSheet(); newShift(); goHome(); };
}

// The money counts up to its sum in a little under a second.
function countUp(el, to) {
  if (reducedMotion() || !to) return;
  const t0 = performance.now(), f = now => { const k = Math.min(1, (now - t0) / 900); el.textContent = gbp(Math.round(to * (1 - (1 - k) ** 3))); if (k < 1 && el.isConnected) requestAnimationFrame(f); else el.textContent = gbp(to); };
  requestAnimationFrame(f);
}
const goHome = () => nav(document.getElementById('scr-home') ? 'home' : 'town');

/* ---------- desk (clients) ---------- */
// A buyer's name on a narrow slip: drop the leading article, start with a capital.
const slipName = n => { const t = n.replace(/^(the|a|an) /, ''); return t[0].toUpperCase() + t.slice(1); };
// Three kinds of slip (p.mode): 0 shows the medicine and its class; 1 shows the
// medicine and she says the class; 2 gives only the condition and she says the class,
// then learns the medicine. The words come from the Conditions sheet.
const stars = p => { const n = p.who ? regularLevel(servedOf(S, p.who)) : 0; return n ? `<span class="known" aria-label="${esc((p.tier ? REGULARS[n - 1].place : REGULARS[n - 1].person))}">${'<u></u>'.repeat(n)}</span>` : ''; };
function slipHtml(p, slot) {
  if (!p) return `<div class="slip empty"></div>`;
  const med = MED[p.med], c = CLASS[p.cls], hide = p.mode === 2 && !p.known;
  const what = hide ? p.condition : med.name;
  const left = Math.max(0, p.need - p.landed), fresh = !p.shown; p.shown = true;
  const place = p.known
    ? `<div class="glass"><canvas class="jar"></canvas><div class="wants" aria-label="${left} more">${chip(c)}<b class="num">${left || '✓'}</b></div></div>`
    : `<div class="glass asks"><div class="choices pills">${p.choices.map(id => `<button data-slot="${slot}" data-val="${id}" aria-label="${esc(CLASS[id].name)}" ${p.wrong.includes(id) ? 'disabled' : ''}>${chip(CLASS[id])}</button>`).join('')}</div><button class="skipq" data-slot="${slot}" data-val="skip" aria-label="Skip the question and show the class">Skip</button></div>`;
  // Everything about the order is on its paper (ui/papers.js): who, what, the class (that is the lesson) and the pay.
  const ask = p.known ? esc(soft(c.name)) : p.mode === 1 ? 'Which class?' : 'What does it need?';
  return `<div class="slip ${p.done ? 'done' : ''} ${fresh ? 'new' : ''} t${p.tier}">
    <div class="paper" ${p.who ? `data-who="${esc(p.who)}" role="button" tabindex="0"` : ''}><div class="art"></div>
      <div class="head"><span>${esc(headOf(p.tier, clientOf(p)))}</span>${stars(p)}</div>
      <div class="words"><b class="nm">${esc(slipName(p.name))}</b>${p.tier ? `<span class="qty num">${packs(p.packs)} packs</span>` : ''}<span class="say">${esc(soft(what))}</span><span class="cls ${p.known ? '' : 'q'}">${ask}</span></div>
      <b class="num pay">${gbp(p.pay)}</b><i class="sent" aria-hidden="true">Sent</i></div>${place}</div>`;
}
const clientOf = p => CLIENTS.find(c => c.id === p.who) || null;
// The papers are drawn, and their words fitted, once their size on screen is known.
function dressPapers() {
  document.querySelectorAll('#slips .paper').forEach(el => {
    const i = [...$('slips').children].indexOf(el.parentElement), p = shift.slots[i], w = el.offsetWidth, h = el.offsetHeight, key = w + 'x' + h;
    if (!p || !w || el.dataset.at === key) return;
    el.dataset.at = key; el.querySelector('.art').innerHTML = paperSvg(p.tier, clientOf(p), w, h, i); fitWords(el.querySelector('.words'));
    fitLine(el.querySelector('.pay'), w - [58, 50, 50, 50, 64][p.tier]); const hd = el.querySelector('.head'); fitLine(hd.firstElementChild, hd.clientWidth - parseFloat(getComputedStyle(hd).paddingRight) - (hd.children[1] ? hd.children[1].offsetWidth + 4 : 0));
  });
}
// The jars of the known orders, one to a slot.
let jars = [];
function mountJars() {
  jars = shift.slots.map((p, i) => { const el = $('slips').children[i], cvs = el && el.querySelector('canvas.jar'); return p && cvs ? new Jar(cvs, p, () => tileSprite({ k: shift.kinds.indexOf(p.cls) })) : null; });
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
    const ringed = m ? `<svg class="arc" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="19.500"/><circle class="on" cx="22" cy="22" r="19.500" pathLength="100" stroke-dasharray="${100 * m.got / m.need} 100"/></svg>` : '';
    return `<button data-cls="${k}" class="${want.has(k) ? 'want' : ''} ${m ? 'mix' : ''}" aria-label="${esc(CLASS[k].name)}${want.has(k) ? ', asked for now' : ''}${m ? `, ${left} more for the mixture` : ''}">${ringed}${chip(CLASS[k])}${m ? `<em class="${left ? '' : 'ok'}">${left || '✓'}</em>` : ''}</button>`;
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
  mountJars(); renderWho();
  dressPapers();
  requestAnimationFrame(size); // the desk may have changed height
  renderLegend();
}
function renderBar() {
  // The line of light along the box is the quick-hands bonus: each move dims it,
  // and what is left when everyone is served is paid. It never ends the shift.
  const el = $('light'), left = shift.movesLeft;
  el.querySelector('.lit').style.strokeDasharray = `${100 * left / shift.moves} 100`;
  el.classList.toggle('low', left <= 3);
  el.setAttribute('aria-label', left ? `Quick-hands bonus: ${left} moves of light left` : 'The quick-hands bonus has gone. No hurry.');
  $('lidRank').textContent = `Shift ${S.shifts + 1}`;
}
function rattle() {
  if (!reducedMotion()) document.querySelector('.mbox').animate([0, -5, 5, -3, 3, 0].map(x => ({ transform: `translateX(${x}px)` })), { duration: 340 });
}
// Where a place on the shelf, or a jar's mouth, is on the effects canvas.
function spot(r, c) {
  const b = cv.getBoundingClientRect(), a = $('fx').getBoundingClientRect(), k = b.width / (CELL * COLS) || 1;
  return [(b.left - a.left) / k + (c + .5) * CELL, (b.top - a.top) / k + (r + .5) * CELL];
}
function mouth(p) {
  const el = $('slips').children[shift.slots.indexOf(p)], j = el && el.querySelector('canvas.jar'); if (!j) return null;
  const b = j.getBoundingClientRect(), a = $('fx').getBoundingClientRect(), k = a.width / $('fx').clientWidth || 1;
  return [(b.left - a.left + b.width / 2) / k, (b.top - a.top) / k + b.height / k * .12, b.height / k];
}
// One pill has dropped into its jar.
function landOne(p) {
  if (p.landed >= p.need) return;
  p.landed++;
  const i = shift.slots.indexOf(p), el = i >= 0 && $('slips').children[i]; if (!el) return;
  if (jars[i]) jars[i].land();
  const n = el.querySelector('.wants b'), left = p.need - p.landed; if (n) n.textContent = left || '✓';
}
// Matched pills fly out of the tray and drop into the jars that asked for them.
function send(sent, cleared, delay) {
  for (const { p, k, n } of sent) {
    const to = mouth(p), pic = tileSprite({ k }), from = cleared.filter(g => g.k === k);
    if (reducedMotion() || !to || !pic || !from.length) { for (let i = 0; i < n; i++) landOne(p); continue; }
    for (let i = 0; i < n; i++) {
      const g = from[i % from.length], [x, y] = spot(g.r, g.c);
      flyPill(pic, x, y, to[0], to[1], CELL * .94, CELL * .42, delay(g) / 1000 + i * .032, () => landOne(p), SHELL[shift.kinds[k]].shell);
    }
  }
}
// Waits for the last pill to land, but never longer than a second.
async function settled(list) {
  for (let i = 0; i < 20 && list.some(p => p.landed < p.need); i++) await sleep(50);
  list.forEach(p => { while (p.landed < p.need) landOne(p); });
}
// Words that rise from where something happened: a chain, a combination, the money.
function rise(x, y, text, kind = '', mark = '') {
  const el = document.createElement('div'), W = $('fx').clientWidth;
  el.className = 'rise ' + kind; el.innerHTML = mark; el.append(text); el.style.left = Math.max(70, Math.min(W - 70, x)) + 'px'; el.style.top = Math.max(120, y) + 'px';
  $('scr-counter').append(el); setTimeout(() => el.remove(), reducedMotion() ? 900 : 1300);
}
const buzz = ms => { try { if (!reducedMotion() && navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* no buzz here */ } };
function renderAll() { renderBar(); renderTools(); renderDesk(); renderEvent(); }

/* ---------- drawing ---------- */
// inTurn: the page is still out of sight, so its papers and its jars come one picture after the other instead of all in one long moment.
function size(inTurn) {
  const wrap = cv && $('boardWrap');
  if (!wrap || !wrap.clientWidth) return;
  // The counter fills the screen without scrolling: the shelf takes whatever
  // room the slips leave, as a square, never wider than the column.
  const h = wrap.clientHeight > 120 ? wrap.clientHeight : Infinity;
  CELL = Math.max(22, Math.floor(Math.min((Math.min(wide() ? 860 : 440, wrap.clientWidth) - RIM) / COLS, (Math.min(wide() ? 860 : 560, h) - RIM) / ROWS)));
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  cv.width = CELL * COLS * dpr; cv.height = CELL * ROWS * dpr;
  cv.style.width = CELL * COLS + 'px'; cv.style.height = CELL * ROWS + 'px';
  cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (bakedAt !== CELL * dpr) { bakedAt = CELL * dpr; sprites.clear(); }
  bakeGround(dpr); fxSize(); const glass = () => { jars.forEach(j => { if (j && j.cv.isConnected && (j.cv.clientWidth !== j.w || j.cv.clientHeight !== j.h)) { j.size(); j.draw(); } }); draw(); };
  if (inTurn === true) requestAnimationFrame(() => { dressPapers(); requestAnimationFrame(glass); }); else { dressPapers(); glass(); }
}
// The tray (ui/tray.js) is painted on its own canvas behind the pills. Gaps are left clear, so the hall and its tree show through.
let trayKey = '';
function bakeGround(dpr = Math.min(3, window.devicePixelRatio || 1)) {
  if (!grid || !cv) return;
  const open = (r, c) => r >= 0 && r < ROWS && c >= 0 && c < COLS && !!grid[r][c] && grid[r][c].k !== HOLE;
  const key = [CELL, dpr, skin, grid.map(row => row.map(t => (t && t.k === HOLE ? '#' : '.')).join('')).join('/')].join('|');
  if (key === trayKey) return; trayKey = key;
  const t = paintTray($('tray'), open, ROWS, COLS, CELL, Math.min(2, dpr), skin), el = $('light');
  el.setAttribute('viewBox', `${-t.pad} ${-t.pad} ${t.W} ${t.H}`); el.style.width = t.W + 'px'; el.style.height = t.H + 'px'; el.style.left = el.style.top = RIM1 - t.pad + 'px';
  $('tray').style.left = $('tray').style.top = RIM1 - t.pad + 'px';
  el.querySelectorAll('path').forEach(p => p.setAttribute('d', t.d));
  const bow = document.querySelector('#scr-counter .bow'); if (bow) { bow.style.left = t.bowX + RIM1 - 27 + 'px'; bow.style.top = t.bowY + RIM1 - 15 + 'px'; }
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
  const lk = look(), m = t.k === CRATE ? null : CLASS[shift.kinds[t.k]], key = (m ? m.id : 'crate') + (t.s || '');
  const hit = sprites.get(key);
  if (hit && hit.baked) return hit.baked;
  if (canBake()) {
    if (!hit || !hit.asked) {
      const rec = hit || {}; rec.asked = true; const at = bakedAt; sprites.set(key, rec);
      bakePill(m && m.id, m && m.shape, t.s || null, lk, Math.max(24, Math.round(at * .97))).then(c => { if (sprites.get(key) !== rec) return; rec.baked = c || null; if (!c) rec.asked = false; draw(); jars.forEach(j => j && j.draw()); });
    }
    // Until its picture is ready (a moment, on the first shelf) the drawn pill stands in.
    return drawnSprite(t, m, lk, key + '~');
  }
  return drawnSprite(t, m, lk, key + '~');
}
function drawnSprite(t, m, lk, key) {
  if (!m) return sprite(key, () => giftBox(lk));
  return sprite(key, () => macaron(m.id, m.shape, t.s || null, false, lk), g => {
    if (t.s === 'jar') return;
    const L = letterStyle(m.id, m.shape, t.s || null, lk);
    g.font = `650 ${L.size}px Fraunces, Georgia, serif`; g.textAlign = 'center'; g.lineJoin = 'round';
    if (L.lite) { g.fillStyle = L.lite; g.fillText(m.id, L.x, L.y + 1.8); }
    g.fillStyle = L.fill; g.fillText(m.id, L.x, L.y);
  });
}
function drawTile(t, x, y, sc = 1, alpha = 1) {
  const c = tileSprite(t); if (!c) return;
  const w = CELL * .97 * sc * (t.sx || 1), h = CELL * .97 * sc * (t.sy || 1);
  if (alpha !== 1) cx.globalAlpha = alpha;
  cx.drawImage(c, x - w / 2, y - CELL * .485 * sc + (CELL * .97 * sc - h), w, h); // squashed onto its foot, not its middle
  cx.globalAlpha = 1;
}
let glint = -1; // 0..1 while a band of light passes over the pills
function draw() {
  if (!cx || !grid) return;
  cx.clearRect(0, 0, CELL * COLS, CELL * ROWS);
  const S0 = SKINS[skin], halo = (cell, col, grow = 0) => { const x = (cell.c + .5) * CELL, y = (cell.r + .5) * CELL; cx.save(); cx.shadowColor = col; cx.shadowBlur = 12; cx.strokeStyle = col; cx.lineWidth = 3; cx.beginPath(); cx.arc(x, y, CELL * .47 + grow, 0, Math.PI * 2); cx.stroke(); cx.restore(); };
  if (sel) halo(sel, S0.sel);
  let lean = 0;
  if (hint) { const s = Math.sin(performance.now() / 300); lean = Math.max(0, s) * .07; hint.forEach(h => halo(h, S0.hint, s)); }
  const up = sel || held;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const t = grid[r][c]; if (!t || t.k === HOLE) continue;
    if (up && up.r === r && up.c === c) continue;
    let dx = t.ox || 0, dy = t.oy || 0;
    if (lean) for (const [a, b] of [[hint[0], hint[1]], [hint[1], hint[0]]]) if (a.r === r && a.c === c) { dx += (b.c - a.c) * lean; dy += (b.r - a.r) * lean; }
    drawTile(t, (c + dx) * CELL + CELL / 2, (r + dy) * CELL + CELL / 2);
  }
  if (up) { const t = grid[up.r][up.c]; if (t && t.k !== HOLE) drawTile(t, (up.c + (t.ox || 0) + .5) * CELL, (up.r + (t.oy || 0) + .5) * CELL - 3, 1.12); }
  ghosts.forEach(g => { if (g.a > 0) drawTile(g, (g.c + (g.gx || 0) + .5) * CELL, (g.r + (g.gy || 0) + .5) * CELL, g.sc, g.a); });
  if (glint >= 0) { // only pills are painted on this canvas, so only pills catch it
    const W = CELL * COLS, H = CELL * ROWS, x = (W + H + 160) * glint - H - 80, q = cx.createLinearGradient(x, H, x + 90, H - 52);
    q.addColorStop(0, 'rgba(255,250,235,0)'); q.addColorStop(.5, 'rgba(255,250,235,.42)'); q.addColorStop(1, 'rgba(255,250,235,0)');
    cx.save(); cx.globalCompositeOperation = 'source-atop'; cx.fillStyle = q; cx.fillRect(0, 0, W, H); cx.restore();
  }
}
// Now and then the light of the hall passes over the pills. Nothing is redrawn in between.
function shimmer() {
  if (busy || !shift || shift.over || document.hidden || hint || held || sel || reducedMotion() || !$('scr-counter').classList.contains('on')) return;
  const t0 = performance.now(), f = now => { const k = (now - t0) / 1100; glint = busy || k >= 1 ? -1 : k; draw(); if (glint >= 0) requestAnimationFrame(f); }; requestAnimationFrame(f);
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
    if (busy || !shift || shift.over || !$('scr-counter').classList.contains('on')) return;
    hint = findWanted(); if (hint && !reducedMotion()) ochaReact('point');
    let seen = 0; const loop = t => { if (!hint) return; const wait = gap(30, 80), left = wait - (t - seen); if (left <= 0) { seen = t; draw(); } nextPicture(loop, left > 0 ? left : wait); };      // it may wait for her answer a long time: no more pictures than Ocha herself
    if (hint && !reducedMotion()) nextPicture(loop); else draw();
  }, shift.band.hintDelay);
}
async function slide(a, b) {
  const ta = grid[a.r][a.c], tb = grid[b.r][b.c];
  await tween(150, k => { const e = 1 - ease(k), over = Math.sin(k * Math.PI) * .1; ta.sx = ta.sy = 1 + over; tb.sx = tb.sy = 1 - over; ta.ox = (b.c - a.c) * e; ta.oy = (b.r - a.r) * e; tb.ox = (a.c - b.c) * e; tb.oy = (a.r - b.r) * e; });
  ta.ox = ta.oy = tb.ox = tb.oy = 0; ta.sx = ta.sy = tb.sx = tb.sy = 1;
}
// How long each pill waits for the piece that takes it: the snake reaches it, the
// ring of the mortar passes it, the flask's splash lands on it.
function timing(res) {
  const far = Math.max(...res.burst.map(f => f.size || 0), 2);
  return g => {
    let w = 0;
    for (const f of res.burst) {
      const dr = Math.abs(g.r - f.r), dc = Math.abs(g.c - f.c);
      if (f.s === 'h' && !dr) w = Math.max(w, dc * 46); else if (f.s === 'v' && !dc) w = Math.max(w, dr * 46);
      else if (f.s === 'bomb' && dr + dc <= far) w = Math.max(w, 90 + (dr + dc) * 34); else if (f.s === 'jar') w = Math.max(w, 270);
    }
    if (res.flights.some(f => f.to[0] === g.r && f.to[1] === g.c)) w = Math.max(w, 330);
    return Math.min(420, w);
  };
}
// What is seen when pills go: crumbs of their own colours, and what each special piece does.
function show(res, gone) {
  const each = Math.max(2, Math.min(8, Math.round(130 / gone.length)));
  for (const g of gone) {
    const [x, y] = spot(g.r, g.c);
    if (g.k === CRATE) { crumbs(x, y, ['#E9CFC6', '#DE7F92', '#F6E7DC'], 12, 1.2, g.w / 1000); sparkle(x, y, '#FFE3A0', 6, 1, g.w / 1000); continue; }
    const c = SHELL[shift.kinds[g.k]]; if (g.m) continue;
    crumbs(x, y, [c.shell, c.shell, c.fill], each, 1, g.w / 1000 + .05); flash(x, y, CELL * .8, '#FFF1D2', .22, g.w / 1000);
  }
  for (const m of res.made) { const [x, y] = spot(m.r, m.c); flash(x, y, CELL * 1.5, '#FFD98A', .5, .12); sparkle(x, y, '#FFE3A0', 12, 1, .14); }
  for (const f of res.burst) {
    const [x, y] = spot(f.r, f.c), W = CELL * COLS, H = CELL * ROWS;
    if (f.s === 'h') { snakeOut(x, y, 0, W - (f.c + .5) * CELL, CELL); snakeOut(x, y, Math.PI, (f.c + .5) * CELL, CELL); }
    if (f.s === 'v') { snakeOut(x, y, Math.PI / 2, H - (f.r + .5) * CELL, CELL); snakeOut(x, y, -Math.PI / 2, (f.r + .5) * CELL, CELL); }
    if (f.s === 'bomb') { const R = ((f.size || 2) + .7) * CELL; flash(x, y, R, '#FFE2B0', .35, .06); ringOut(x, y, R, '#FFF3DA', .5, .07); sparkle(x, y, '#FFD98A', 14, 1.5, .08); }
    if (f.s === 'jar') { flash(x, y, CELL * 2, '#FFD98A', .4); crumbs(x, y, ['#FFFFFF', '#E9F2FF', '#CFE0F5'], 14, 1.4); gone.slice(0, 40).forEach((g, i) => { const [u, v] = spot(g.r, g.c), c = SHELL[shift.kinds[g.k]]; if (c) splash(x, y, u, v, c.shell, i * .004); }); }
  }
  for (const f of res.flights) { const [x, y] = spot(...f.from), [u, v] = spot(...f.to); dropFly(x, y, u, v); ringOut(u, v, CELL, '#FFF3DA', .35, .33); }
}
// An order is complete: the lid comes down, and the money rises in its two parts, hers first.
function deliver(p) {
  const i = shift.slots.indexOf(p), el = $('slips').children[i], at = mouth(p); if (!el) return;
  el.classList.add('done'); if (jars[i]) jars[i].close();
  if (!at) return;
  const hers = herPart(p.pay);
  rise(at[0], at[1] - 8, `+${gbp(hers)}`, 'money hers', ICON.purse);
  setTimeout(() => rise(at[0], at[1] + 8, `+${gbp(p.pay - hers)}`, 'money', ICON.foundation), 340);
  if (!reducedMotion()) { flash(at[0], at[1] + at[2] * .45, at[2] * 1.1, '#FFE2A8', .7, .25); sparkle(at[0], at[1] + 8, '#FFE3A0', 18, 1.3, .27); ringOut(at[0], at[1] + 6, 46, '#FFF3DA', .5, .27); }
}
async function tryMove(a, b) {
  if (busy || !shift || shift.over || !canSwap(grid, a, b)) { sel = null; draw(); return; }
  busy = true; sel = null; hint = null; clearTimeout(hintTimer);
  sfx('swap'); swap(grid, a, b); await slide(a, b);
  // A special goes off when it is swapped, match or not.
  let ignite = igniteFor(grid, a, b);
  const combo = ignite.some(i => i.combo), pair = [grid[a.r][a.c], grid[b.r][b.c]].map(t => t.s && piece(t.s) && piece(t.s).name);
  if (!ignite.length && !hasMatch(grid)) { sfx('nope'); swap(grid, a, b); await slide(a, b); busy = false; draw(); armHint(); return; }
  spendMove();
  await play([a, b], ignite, b, combo, pair);
}
// What follows a swap or a tool: clear, send, fall, again until the shelf is still.
async function play(moved, ignite, heart, combo = false, pair = []) {
  let res, hit = false, chain = 0;
  const madeNow = [];
  for (;;) {
    const was = grid.map(row => row.map(t => t.k));
    if (!(res = step(grid, shift.kinds.length, rng, moved, { ignite, want: wantKinds(), luck: luckFor(shift.dry) }))) break;
    moved = []; ignite = [];
    res.made.forEach(m => madeNow.push(m.s));
    grid.flat().forEach(t => { t.oy = -t.fall; });
    sfx('match', { n: ++chain }); buzz(res.burst.length ? 24 : 9);
    // the loudest special that went off speaks for the rest
    const boom = ['jar', 'bomb', 'h', 'v', 'rocket', 'fly'].find(k => res.burst.some(f => f.s === k) || (k === 'fly' && res.flights.length));
    if (boom) sfx(boom === 'jar' || boom === 'bomb' || boom === 'fly' ? boom : 'rocket');
    const sent = giveDoses(res.counts); if (sent.length) { hit = true; sfx('dose'); }
    const wait = res.burst.length || res.flights.length ? timing(res) : () => 0;
    ghosts = res.cleared.map(g => {
      // pills of a big shape run together into the piece they make
      const m = !g.s && res.made.find(m => was[m.r][m.c] === g.k && Math.abs(m.r - g.r) + Math.abs(m.c - g.c) < 5);
      return { ...g, a: 1, sc: 1, w: wait(g), m };
    });
    heart = ghosts.reduce((o, g) => ({ r: o.r + g.r / ghosts.length, c: o.c + g.c / ghosts.length }), { r: 0, c: 0 });
    if (!reducedMotion()) show(res, ghosts);
    extras(res); renderLegend(); send(sent, res.cleared, wait);
    if (chain >= 3) { const [x, y] = spot(heart.r, heart.c); rise(x, y, `× ${chain}`, chain >= 5 ? 'big' : ''); }
    if (res.burst.some(f => f.s === 'bomb' || f.s === 'jar')) rattle();
    const T = 190 + Math.max(0, ...ghosts.map(g => g.w));
    await tween(T, k => ghosts.forEach(g => {
      const q = Math.max(0, Math.min(1, (k * T - g.w) / 170));
      if (g.m) { const e = q * q; g.gx = (g.m.c - g.c) * e; g.gy = (g.m.r - g.r) * e; g.sc = 1 - .35 * e; g.a = q < .85 ? 1 : (1 - q) / .15; }
      else { g.sc = q < .3 ? 1 + .45 * q : 1.135 - 1.1 * (q - .3); g.a = q < .35 ? 1 : 1 - (q - .35) / .65; }
    }));
    ghosts = [];
    // Pills fall with weight, and give a little as they land.
    const tiles = grid.flat(), F = Math.max(1, ...tiles.map(t => (t.fall ? 135 * Math.sqrt(t.fall) + 120 : 0)));
    await tween(F, k => tiles.forEach(t => {
      if (!t.fall) return; const d = 135 * Math.sqrt(t.fall), q = k * F / d;
      if (q < 1) { t.oy = -t.fall * (1 - q * q); t.sy = 1.04; t.sx = .98; }
      else { const u = Math.min(1, (k * F - d) / 120), b = Math.sin(u * Math.PI) * (1 - u * .4); t.oy = 0; t.sy = 1 - .15 * b; t.sx = 1 + .08 * b; }
    }));
    tiles.forEach(t => { t.oy = 0; t.fall = 0; t.sx = t.sy = 1; });
  }
  flair(combo, chain, heart, pair);
  shift.dry = hit ? 0 : shift.dry + 1; // a dry spell brings a little luck (sim/match3.js TUNE)
  const finished = active().filter(p => p.got >= p.need);
  if (!finished.length && !reducedMotion()) { if (combo || chain >= 4) ochaReact('yes'); else if (madeNow.some(m => m === 'jar' || m === 'bomb')) ochaReact('clap'); }   // a small answer; a delivery has its dance
  if (finished.length) {
    await settled(finished);
    finished.forEach(p => { settle(p); deliver(p); }); renderWho(); renderLegend(); sfx('served'); buzz([14, 50, 22]);
    if (!reducedMotion()) ochaDance();   // she dances for every medicine delivered, and only then
    await sleep(reducedMotion() ? 200 : 950);
    finished.forEach(p => { const el = $('slips').children[shift.slots.indexOf(p)]; if (el) el.classList.add('gone'); });
    await sleep(reducedMotion() ? 0 : 230);
    fillSlots(); mood = 'idle'; renderDesk();
  }
  if (!active().length) { busy = false; draw(); endShift(); return; } // no move limit: a shift lasts until everyone is served
  tellMade(madeNow);
  const gift = keepSpecial(grid, rng); if (gift) await found(gift);
  if (!findMove(grid)) { toast('No swaps left. She gives the shelf a shake.'); sfx('shuffle'); await reorder(() => shake(grid, shift.kinds.length, rng, wantKinds())); }
  busy = false; draw(); armHint(); keepShift();
}

// The last special piece has gone off, and she finds another in the drawer: the shelf is never without one (sim/loop.js).
async function found(p) {
  tell('found', `${pieceTile(p.s)}<span><b>Never without one</b>When the last special piece has gone off, she finds another in the drawer. One always waits on the shelf.</span>`);
  sfx('pick');
  if (reducedMotion()) { draw(); return; }
  const [x, y] = spot(p.r, p.c), t = grid[p.r][p.c];
  flash(x, y, CELL * 1.2, '#FFD98A', .4); sparkle(x, y, '#FFE3A0', 10, 1, .05); ringOut(x, y, CELL * .9, '#FFF3DA', .45, .04);
  await tween(280, k => { t.sx = t.sy = 1 + .24 * Math.sin(k * Math.PI); });
  t.sx = t.sy = 1;
}

/* ---------- input ---------- */
let down = null;
function cellAt(e) {
  // k: how much the page is scaled on screen (1 in the game itself)
  const r = cv.getBoundingClientRect(), k = r.width / (CELL * COLS) || 1, x = (e.clientX - r.left) / k, y = (e.clientY - r.top) / k;
  return { c: Math.floor(x / CELL), r: Math.floor(y / CELL), x, y };
}
const inside = p => p.r >= 0 && p.r < ROWS && p.c >= 0 && p.c < COLS;
function letGo() { const t = held && grid[held.r][held.c]; if (t) t.ox = t.oy = 0; held = null; }
function wireBoard() {
  cv.addEventListener('pointerdown', e => {
    if (busy) return;
    const p = cellAt(e); if (!inside(p)) return;
    if (tool === 'tweezers') { if (grid[p.r][p.c].k >= 0) lift({ r: p.r, c: p.c }); return; }
    down = p; if (grid[p.r][p.c].k >= 0) { held = { r: p.r, c: p.c }; hint = null; draw(); } try { cv.setPointerCapture(e.pointerId); } catch (err) { /* fine */ }
  });
  cv.addEventListener('pointermove', e => {
    if (!down || busy) return;
    const p = cellAt(e), dx = p.x - down.x, dy = p.y - down.y;
    if (Math.hypot(dx, dy) < CELL * .38) { // the pill leans after the finger
      const t = held && grid[held.r][held.c]; if (t) { const x = Math.abs(dx) > Math.abs(dy); t.ox = x ? dx / CELL * .6 : 0; t.oy = x ? 0 : dy / CELL * .6; draw(); }
      return;
    }
    letGo();
    const b = Math.abs(dx) > Math.abs(dy) ? { r: down.r, c: down.c + Math.sign(dx) } : { r: down.r + Math.sign(dy), c: down.c };
    const a = { r: down.r, c: down.c }; down = null;
    if (inside(b)) tryMove(a, b);
  });
  cv.addEventListener('pointerup', () => {
    letGo();
    if (!down || busy) { down = null; return; }
    const here = { r: down.r, c: down.c }; down = null;
    if (sel && Math.abs(sel.r - here.r) + Math.abs(sel.c - here.c) === 1) tryMove(sel, here);
    else { sel = grid[here.r][here.c].k < 0 ? null : here; draw(); armHint(); }
  });
  cv.addEventListener('pointercancel', () => { down = null; letGo(); draw(); });
}

// For automated play-throughs: a move that makes a match on the live board.
export const debugMove = () => (busy || !grid ? null : findMove(grid));
export const debugSize = () => [ROWS, COLS];

// 'day' or 'night' (drawn), or the address of a picture. The night has a finished picture, for the drawing took a phone a tenth of a second at every way in
// (docs/speed.md, tools/shelf/pictures.cjs); without it the drawing itself comes.
export function setHall(what) {
  const drawn = what === 'day' || what === 'night';
  const im = $('hall'); im.onerror = () => { im.onerror = null; im.src = hallUrl(what); }; im.src = what === 'night' ? hallPic() : drawn ? hallUrl(what) : what;
  $('scr-counter').dataset.hall = drawn ? what : 'photo';
}

// The board's skin: 'macaron', 'drawer' or 'blister' (SKINS in ui/sugar.js).
export function setSkin(id) {
  if (!SKINS[id]) return;
  skin = id; $('scr-counter').dataset.skin = id; S.skin = id;
  sprites.clear(); bakeGround(); renderDesk(); draw();
}
// One way out: back to the town. The shift stays on the counter as it is.
function leave() {
  if (busy) return;
  if (shift && !shift.over && shift.movesLeft !== shift.moves) toast('The counter waits just as it is.', 2200);
  goHome();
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
    <div class="boardwrap" id="boardWrap"><div class="mbox"><canvas id="tray" aria-hidden="true"></canvas><svg class="rimlight" id="light" role="img"><defs><linearGradient id="rimg" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE9A8"/><stop offset=".5" stop-color="#FF9FB6"/><stop offset="1" stop-color="#B58CF0"/></linearGradient></defs><path class="halo" pathLength="100"/><path class="lit" pathLength="100"/></svg><canvas id="board" aria-label="Medicine shelf, coloured by formulary class. Swipe a tile into its neighbour to line up three."></canvas><svg class="charm bow" viewBox="-30 -16 60 50" aria-hidden="true">${bow(0, 0, 1, '#F4BFC0')}</svg><svg class="charm pull" viewBox="0 0 96 30" aria-hidden="true"><rect x="8" y="3" width="80" height="12" rx="3" fill="#E9CE96" stroke="#B48F4E" stroke-width="1"/><path d="M18 9C18 30 78 30 78 9" fill="none" stroke="#A8823F" stroke-width="6" stroke-linecap="round"/><path d="M18 8C18 28 78 28 78 8" fill="none" stroke="#E6C785" stroke-width="4.500" stroke-linecap="round"/><circle cx="18" cy="9" r="2.200" fill="#A8823F"/><circle cx="78" cy="9" r="2.200" fill="#A8823F"/></svg></div></div>
    <div class="tools" id="tools" role="group" aria-label="Tools"></div>
    <div class="desk"><div class="booth"><div class="who" id="deskWho"></div></div><div class="slips" id="slips"></div></div>
    <div class="bloom" aria-hidden="true"></div><canvas id="fx" aria-hidden="true"></canvas>`;
  setHall('night'); // always the lilac dawn hall
  skin = SKINS[S.skin] ? S.skin : 'macaron'; $('scr-counter').dataset.skin = skin;
  // The letters are written in Fraunces; bake them again once it has arrived.
  if (document.fonts) document.fonts.load('650 40px Fraunces').then(() => { sprites.clear(); shots.clear(); forgetPills(); renderDesk(); draw(); }).catch(() => { /* Georgia will do */ });
  cv = $('board'); cx = cv.getContext('2d');
  wireBoard(); fxMount($('fx'), $('scr-counter')); every(7000, shimmer);
  $('tips').onclick = guide;
  $('m3card').onclick = nextCard;
  $('leave').onclick = leave;
  $('legend').addEventListener('click', e => {
    const b = e.target.closest('[data-cls]'); if (!b) return;
    const c = CLASS[b.dataset.cls], n = MEDS.filter(m => m.cls === c.id).sort((x, y) => x.tier - y.tier).slice(0, 3).map(m => m.name);
    toast(`${c.id} · ${c.full} (${c.plain})${n.length ? `: ${n.join(', ')}` : ''}`, 4200);
  });
  $('eventStamp').onclick = storyPage;
  $('tools').onclick = e => { const b = e.target.closest('[data-tool]'); if (b) takeTool(b.dataset.tool); };
  $('slips').addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.paper[data-who]')) { e.preventDefault(); e.target.click(); } });
  $('slips').addEventListener('click', e => {
    const w = e.target.closest('[data-who]'); if (w && !busy) { openBook(w.dataset.who); return; }
    const ch = e.target.closest('[data-val]');
    if (ch) choose(+ch.dataset.slot, ch.dataset.val);
  });
  window.addEventListener('resize', size);
  onWake(() => {
    wakePills(); sprites.clear(); shots.clear(); trayKey = ''; fxWake();
    if ($('scr-counter').classList.contains('on')) { size(); jars.forEach(j => j && j.draw()); }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && clockOn) { clockOn.look(); if (!busy) keepShift(); } });      // with the time so far
  on(what => {
    if (what === 'reset') newShift();
    else if (what === 'wardrobe') renderDesk();
    else if ((what === 'upgrade' || what === 'rank') && shift && shift.movesLeft === shift.moves && !busy) newShift();
  });
  if (!wakeShift()) newShift();
  // she leaves: a hint that was showing no longer moves, or the board would go on being drawn with nobody there
  return { show: () => { size(!!document.body.dataset.flow); renderTools(); armHint(); startWatch(); }, hide() { stopWatch(); if (!busy) keepShift(); clearTimeout(hintTimer); if (hint) { hint = null; draw(); } } };
}
