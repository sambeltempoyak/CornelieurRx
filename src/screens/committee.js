// The dilemmas: sixty real questions of the medicines world. One turns up in the town after every second
// level she builds: someone waits at one of her buildings, she steps forward, and the answers stand round her
// head (home.js). This file holds what a dilemma pays, the page that follows an answer, and the letters kept
// in her mansion (mansion.js gives them a place to draw, #cardsRoom).
import { S, on, gain, patch } from '../core/store.js';
import { CASES } from '../content/cases.js';
import { SOURCES } from '../content/sources.js';
import { PILLAR } from '../content/pillars.js';
import { rankOf, stagesBuilt } from '../sim/campus.js';
import { gbp, shiftIncome } from '../sim/economy.js';
import { $, fmt, esc, sheet, closeSheet } from '../ui/dom.js';

export const CASE = new Proxy({}, { get: (_, id) => CASES.find(c => c.id === id) }); // looked up each time: the sheet may reword a dilemma after start
export const answered = () => CASES.filter(c => S.decided[c.id] !== undefined);
// One dilemma for every second level, and never more than there are.
export const caseDue = () => Math.min(CASES.length, Math.floor(stagesBuilt(S.levels) / 2)) > answered().length;
// A new one, by chance, from those not yet answered; the ladders she has built on come first.
export function drawCase() {
  const open = CASES.filter(c => S.decided[c.id] === undefined); if (!open.length) return null;
  const near = open.filter(c => !c.pillar || (S.levels[c.pillar] || 0) > 0), pool = near.length ? near : open;
  return pool[Math.floor(Math.random() * pool.length)];
}
export const WHO = { rnd: 'A researcher', clinical: 'A trial nurse', cmc: 'The plant manager', regulatory: 'An inspector', commercial: 'The sales lead', supply: 'A driver from the depot', lnd: 'A student', medaffairs: 'A doctor' };

// An answer pays a fee on the scale of a shift, and a good one leaves a mark: the next level of that ladder costs a tenth less.
export function reward(c, ix) {
  const L = stagesBuilt(S.levels), fee = shiftIncome(L), scale = rankOf(L).ix + 1;
  if (c.best === null) return { health: 18 * scale, coins: Math.round(fee * 0.3), good: true };
  return ix === c.best ? { health: 25 * scale, coins: Math.round(fee * 0.4), good: true } : { health: 8 * scale, coins: Math.round(fee * 0.15), good: false };
}

function page(c, picked, foot) {
  const src = SOURCES[c.src] || null, url = src ? src.url : c.url;
  const sums = c.options.some(o => o.hy > 0 && o.cost > 0);
  const per = c.options.map(o => (o.hy > 0 ? o.cost / o.hy : Infinity));
  const worst = Math.max(...per.filter(v => v !== Infinity), 1);
  const verdict = c.best === null ? 'A fair choice. There was no single right answer.' : picked === c.best ? 'Well judged.' : 'Worth another look.';
  return `<span class="eyebrow">${esc(c.method)} · ${esc(c.title)}</span>
    <h2>${verdict}</h2>
    ${!sums ? `<div class="cmp">${c.options.map((o, i) => `<div class="line ${c.best === i ? 'good' : ''} ${i === picked ? 'mine' : ''}"><span><b>${esc(o.label)}</b>${i === picked ? ' (your choice)' : ''}${o.note ? ': ' + esc(o.note) : ''}</span></div>`).join('')}</div>` : `<div class="cmp">${c.options.map((o, i) => `<div class="line ${c.best === i ? 'good' : ''} ${i === picked ? 'mine' : ''}">
      <span><b>${esc(o.label)}</b>${i === picked ? ' (your choice)' : ''}: ${per[i] === Infinity ? 'no health gained' : `${gbp(per[i])} for each healthy year`}. ${esc(o.note)}</span>
      <div class="bar"><i style="width:${per[i] === Infinity ? 0 : Math.max(3, 100 * per[i] / worst)}%"></i></div></div>`).join('')}
      <span class="muted">A shorter bar is a cheaper healthy year.</span></div>`}
    <p class="learn">${esc(c.learn)}</p>
    <div class="real"><span class="eyebrow">In the real world</span><span>${esc(c.real)}</span>${url ? `<a href="${url}" target="_blank" rel="noopener">Source</a>` : ''}</div>
    ${foot}`;
}

// She has answered: what each answer buys, the idea, the real case, and what it leaves behind.
export function answerCase(c, ix, pillar) {
  const r = reward(c, ix), p = PILLAR[c.pillar || pillar], can = r.good && p && (S.levels[p.id] || 0) < p.levels.length;
  S.decided[c.id] = ix;
  patch({ caseNow: null, caseAt: -1, caseReady: false, ...(can ? { boon: { id: p.id, pct: 10 } } : {}) }, 'case');
  gain({ coins: r.coins, health: r.health });
  sheet(page(c, ix, `<div class="leaves"><span class="eyebrow">What it leaves</span><span><b class="num">+${gbp(r.coins)}</b> fee · <b class="num">+${fmt(r.health)}</b> healthy years${can ? ` · the next level of <b>${esc(p.short)}</b> costs 10% less` : ''}</span></div>
    <button class="btn" id="caseKeep">Keep the letter</button>`)).querySelector('#caseKeep').onclick = closeSheet;
}

// Her letters: every dilemma she has answered, newest first.
function letters() {
  const done = answered().reverse(), left = CASES.length - done.length, built = stagesBuilt(S.levels), next = (done.length + 1) * 2;
  const head = `<div class="shelfhead"><span class="eyebrow">${done.length} of ${CASES.length} dilemmas answered</span><h2>Her letters</h2>
    <p class="muted">${S.caseNow ? 'Someone is waiting in the town with a question.' : left ? (built >= next ? 'A new question is on its way.' : `A new question comes with every second level she builds. The next at ${next} levels.`) : 'Every question has been answered.'}</p></div>`;
  return head + (done.length ? `<div class="letters">${done.map(c => `<button class="letter" data-letter="${c.id}"><span class="eyebrow">${esc(c.method)}</span><b>${esc(c.title)}</b><span>${esc(c.learn)}</span></button>`).join('')}</div>`
    : '<div class="card lockbox"><p class="muted">Nothing here yet. Her answers are kept as letters, each with the real case behind it.</p></div>');
}
function render() { const scr = $('cardsRoom'); if (scr) scr.innerHTML = letters(); }

export const renderCards = render;
export function initCommittee() {
  document.addEventListener('click', e => {
    const b = e.target.closest('#cardsRoom [data-letter]'); if (!b) return;
    const c = CASE[b.dataset.letter]; if (c) sheet(page(c, S.decided[c.id], ''));
  });
  on(what => { if (what === 'reset' || what === 'case') render(); });
  return { show: render };
}
