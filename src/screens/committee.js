// The card room: one real dilemma of the medicines world after each shift.
// It lives in her mansion; mansion.js gives it a place to draw (#cardsRoom).
import { S, on, gain, patch } from '../core/store.js';
import { CASES } from '../content/cases.js';
import { SOURCES } from '../content/sources.js';
import { rankOf, stagesBuilt } from '../sim/campus.js';
import { gbp, shiftIncome } from '../sim/economy.js';
import { $, fmt, esc } from '../ui/dom.js';
import { ICON } from '../ui/icons.js';

let picked = null, nav = null;

// A card pays a fee on the same scale as a shift, so it always matters a little.
function reward(c, ix) {
  const L = stagesBuilt(S.levels), fee = shiftIncome(L), scale = rankOf(L).ix + 1;
  if (c.best === null) return { health: 18 * scale, coins: Math.round(fee * 0.3) };
  return ix === c.best ? { health: 25 * scale, coins: Math.round(fee * 0.4) } : { health: 8 * scale, coins: Math.round(fee * 0.15) };
}

function minutes() {
  const done = CASES.filter(c => S.decided[c.id] !== undefined);
  if (!done.length) return '';
  return `<h2 class="sec">Minutes</h2><div class="minutes">${done.map(c => `<div><b>${esc(c.title)}</b>${esc(c.learn)}</div>`).join('')}</div>`;
}

function render() {
  const scr = $('cardsRoom'); if (!scr) return;
  const c = CASES[S.caseIx % CASES.length];
  if (!S.caseReady && picked === null) {
    scr.innerHTML = `<div class="card lockbox">${ICON.committee}<h2>The next card comes after your next shift</h2>
      <p class="muted">Each shift at the counter brings one new question, the kind real health systems face.</p>
      <button class="btn" id="goCounter">Open the counter</button></div>${minutes()}`;
    scr.querySelector('#goCounter').onclick = () => nav('counter');
    return;
  }
  if (picked === null) {
    scr.innerHTML = `<article class="agenda">
      <span class="eyebrow">Item ${S.caseIx + 1} · ${esc(c.method)}</span>
      <h2>${esc(c.title)}</h2>
      <p>${esc(c.ask)}</p>
      <div class="opts">${c.options.map((o, i) => `<button class="opt" data-opt="${i}"><b>${esc(o.label)}</b><span>${esc(o.detail)}</span></button>`).join('')}</div>
    </article>${minutes()}`;
    return;
  }
  // The debrief: what each option buys, the idea, and the real case.
  const r = reward(c, picked), src = SOURCES[c.src] || null;
  const sums = c.options.some(o => o.hy > 0 && o.cost > 0);
  const per = c.options.map(o => (o.hy > 0 ? o.cost / o.hy : Infinity));
  const worst = Math.max(...per.filter(v => v !== Infinity), 1);
  const verdict = c.best === null ? 'A fair choice. There was no single right answer.' : picked === c.best ? 'Well judged.' : 'Worth another look.';
  scr.innerHTML = `<article class="agenda">
    <span class="eyebrow">Item ${S.caseIx + 1} · ${esc(c.method)}</span>
    <h2>${verdict}</h2>
    ${!sums ? `<div class="cmp">${c.options.map((o, i) => `<div class="line"><span><b>${esc(o.label)}</b>${i === picked ? ' (your choice)' : ''}${o.note ? ': ' + esc(o.note) : ''}</span></div>`).join('')}</div>` : `<div class="cmp">${c.options.map((o, i) => `<div class="line ${c.best === i ? 'good' : ''}">
      <span><b>${esc(o.label)}</b>${i === picked ? ' (your choice)' : ''}: ${per[i] === Infinity ? 'no health gained' : `${gbp(per[i])} for each healthy year`}. ${esc(o.note)}</span>
      <div class="bar"><i style="width:${per[i] === Infinity ? 0 : Math.max(3, 100 * per[i] / worst)}%"></i></div></div>`).join('')}
      <span class="muted">A shorter bar is a cheaper healthy year.</span></div>`}
    <p class="learn">${esc(c.learn)}</p>
    <div class="real"><span class="eyebrow">In the real world</span><span>${esc(c.real)}</span>${src ? `<a href="${src.url}" target="_blank" rel="noopener">Source</a>` : ''}</div>
    <div class="row spread"><span><b class="num">+${fmt(r.health)}</b> healthy years · <b class="num">+${gbp(r.coins)}</b> fee</span><button class="btn" id="closeCase">Close the meeting</button></div>
  </article>`;
  scr.querySelector('#closeCase').onclick = () => {
    const ix = picked; picked = null;
    S.decided[c.id] = ix;
    patch({ caseReady: false, caseIx: S.caseIx + 1 });
    gain(reward(c, ix));
    render();
  };
}

export const renderCards = render;
export function initCommittee(navigate) {
  nav = navigate;
  document.addEventListener('click', e => {
    const b = e.target.closest('#cardsRoom [data-opt]');
    if (b) { picked = +b.dataset.opt; render(); const m = $('mansionBody'); if (m) m.scrollTop = 0; }
  });
  on(what => { if (what === 'reset') { picked = null; render(); } });
  return { show: render };
}
