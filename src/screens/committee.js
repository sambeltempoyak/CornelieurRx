// The dilemmas: sixty real questions of the medicines world. One turns up in the town after every second
// level she builds: someone waits at one of her buildings, she steps forward, and the answers stand round her
// head (home.js). This file holds what a dilemma pays, the page that follows an answer, and the letters kept
// in her mansion (mansion.js gives them a place to draw, #cardsRoom).
import { S, on, gain, patch } from '../core/store.js';
import { CASES } from '../content/cases.js';
import { SOURCES } from '../content/sources.js';
import { PILLAR } from '../content/pillars.js';
import { rankOf, stagesBuilt } from '../sim/campus.js';
import { gbp, folk, PAY, heardJudged } from '../sim/economy.js';
import { postDue, openPost } from './keepsakes.js';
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

// Whoever sits on a panel is paid for the sitting, not for being right: one fee, whatever she answers. A good answer
// gives more healthy years, is talked about, and leaves a grant: the next level of that ladder costs a tenth less.
export function reward(c, ix) {
  const { ix: rank } = rankOf(stagesBuilt(S.levels)), scale = rank + 1, how = c.best === null ? 'fair' : ix === c.best ? 'good' : 'other';
  return { purse: PAY.committee[rank], people: heardJudged(S.levels, how), health: { good: 25, fair: 18, other: 8 }[how] * scale, good: how !== 'other' };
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
  gain({ purse: r.purse, people: r.people, health: r.health });
  sheet(page(c, ix, `<div class="leaves"><span class="eyebrow">What it leaves</span><span><b class="num">${gbp(r.purse)}</b> for her time · <b class="num">${folk(r.people)}</b> people hear of it · <b class="num">+${fmt(r.health)}</b> healthy years${can ? ` · a grant: the next level of <b>${esc(p.short)}</b> costs 10% less` : ''}</span></div>
    <button class="btn" id="caseKeep">Keep the letter</button>`)).querySelector('#caseKeep').onclick = closeSheet;
}

// Her writing desk: every dilemma she has answered is a sealed envelope, the newest on top. Today's post and
// a question still waiting in the town lie above them; her pen rests on the sheet for the next one.
const INK = `<svg class="dk-ink" viewBox="0 0 120 90" aria-hidden="true"><defs><linearGradient id="dkG" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8C7BD0"/><stop offset="1" stop-color="#2E2350"/></linearGradient><linearGradient id="dkB" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#FBE3B0"/><stop offset="1" stop-color="#A9693F"/></linearGradient></defs>
  <ellipse cx="42" cy="78" rx="38" ry="8" fill="#1E1024" opacity=".45"/><path d="M36 44h32c14 6 18 16 18 26 0 8-7 11-34 11s-34-3-34-11c0-10 4-20 18-26z" fill="url(#dkG)"/><rect x="35" y="33" width="34" height="13" rx="4" fill="url(#dkB)"/><path d="M76 54c4 5 5 10 4 15" stroke="#D9CFFF" stroke-width="3" stroke-linecap="round" fill="none"/>
  <path d="M52 36C66 20 84 8 112 2c-6 20-22 32-50 36z" fill="#F7C6B4"/><path d="M52 36C70 22 88 12 112 2" stroke="#B8567A" stroke-width="1.600" fill="none"/></svg>`;
const SEAL = '<svg class="dk-seal" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 2c4 0 5 3 9 4s6 1 7 5 0 5 1 9-1 6-3 9-3 6-7 7-5 2-9 1-7 0-9-3-5-4-6-8 0-6 2-9 2-7 6-9 5-5 9-6z" fill="var(--w)"/><circle cx="20" cy="20" r="11" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.600"/><path d="M14 26V14h7a4 4 0 010 8h-5m5 0l5 5m0-5l-5 5" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function letters() {
  const done = answered().reverse(), left = CASES.length - done.length, built = stagesBuilt(S.levels), next = (done.length + 1) * 2;
  const say = S.caseNow ? '' : !left ? 'All sixty questions are answered.' : built >= next ? 'A new question is on its way.' : `The next question comes at ${next} levels.`;
  return `<div class="dk"><div class="dk-top"><div class="dk-sheet"><h2>Her letters</h2><p>${done.length ? `${done.length} of ${CASES.length} questions answered.` : 'Her answers will be kept here, each with the true case behind it.'}${say ? ' ' + say : ''}</p></div>${INK}</div>
    ${postDue() ? '<button class="dk-env post" data-post="1"><b>The morning post</b><span>Unopened</span></button>' : ''}
    ${S.caseNow ? `<button class="dk-env ask" data-ask="1"><b>Someone in the town has a question</b><span>${esc((CASE[S.caseNow] || {}).title || 'Go and see')}</span></button>` : ''}
    <div class="dk-pile">${done.map((c, i) => { const p = PILLAR[c.pillar], wax = ['#A8486E', '#7654BE', '#C4552F', '#4F7F86'][i % 4]; return `<button class="dk-env" data-letter="${c.id}" style="--w:${p ? p.color : wax};--r:${[-1.1, .8, -.4, 1.2, -.8][i % 5]}deg;--x:${[-4, 5, 0, 7, -7][i % 5]}px"><b>${esc(c.title)}</b><span>${esc(c.method)}</span>${SEAL}</button>`; }).join('')}</div></div>`;
}
function render() { const scr = $('cardsRoom'); if (scr) scr.innerHTML = letters(); }

export const renderCards = render;
export function initCommittee() {
  document.addEventListener('click', e => {
    if (e.target.closest('#cardsRoom [data-post]')) { openPost(render); return; }
    const b = e.target.closest('#cardsRoom [data-letter]'); if (!b) return;
    const c = CASE[b.dataset.letter]; if (c) sheet(page(c, S.decided[c.id], ''));
  });
  on(what => { if (what === 'reset' || what === 'case') render(); });
  return { show: render };
}
