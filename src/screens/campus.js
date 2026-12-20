// Campus: her university and pharmacy centre. Eight buildings, free choice,
// five real-world stages each. Every stage changes the counter and the view.
import { S, on, upgrade, patch } from '../core/store.js';
import { PILLARS, PILLAR, MAX_STAGE } from '../content/pillars.js';
import { SOURCES } from '../content/sources.js';
import { stageCost, counterChange, effects, rankOf, stagesBuilt } from '../sim/campus.js';
import { $, fmt, esc, sheet, closeSheet, toast } from '../ui/dom.js';
import { ICON } from '../ui/icons.js';
import { campusSvg, buildingSvg } from '../ui/campus-art.js';

let nav = null;

function card(p) {
  const lv = S.levels[p.id], maxed = lv >= MAX_STAGE, cost = stageCost(p.id, lv);
  const next = maxed ? null : p.stages[lv];
  return `<div class="bcard" data-id="${p.id}" role="button" tabindex="0" style="--c:${p.color}">
    <span class="thumb">${buildingSvg(p.id, lv, 64)}</span>
    <span class="info">
      <span class="dim">${esc(p.dim)}</span>
      <span class="nm">${esc(p.name)}</span>
      <span class="stg">${lv ? `Stage ${lv}: ${esc(p.stages[lv - 1].name)}` : 'Empty plot'}</span>
      ${next ? `<span class="two"><span>${ICON.counter}${esc(counterChange(S.levels, p.id))}</span><span>${ICON.town}Next: ${esc(next.name)}</span></span>` : '<span class="two"><span>Complete.</span></span>'}
    </span>
    ${maxed ? '<span class="tag">Done</span>' : `<button class="btn small up" data-up="${p.id}" data-cost="${cost}"><span class="coin">${ICON.coin}</span>${fmt(cost)}</button>`}
  </div>`;
}

function render() {
  const built = stagesBuilt(S.levels), rank = rankOf(built), fx = effects(S.levels);
  $('scr-town').innerHTML = `
  <section class="hero">
    <div class="row spread"><span class="eyebrow">${esc(rank.name)}${rank.next ? ` · next: ${esc(rank.next.name)}` : ''}</span><span class="muted num">${built} / 40 stages</span></div>
    <div class="rankbar"><div style="width:${rank.progress * 100}%"></div></div>
    <h1>Her campus</h1>
    <p class="muted">Build in any order. Every stage is a real chapter in how medicines are found, proven, made, moved, priced, taught and given, and every stage changes the counter.</p>
  </section>
  <div class="mapwrap campus" id="map">${campusSvg(S.levels, S.fresh)}</div>
  <div class="perday">
    <div><b class="num">${fx.classes.length}</b>formulary classes</div>
    <div><b class="num">${fx.meds.length}</b>medicines</div>
    <div><b class="num">${fx.patients}</b>patients a shift</div>
  </div>
  <section class="invest">
    <h2>Eight buildings, your order</h2>
    ${PILLARS.map(card).join('')}
  </section>`;
  if (S.fresh) { S.fresh = null; }
  live();
}

function live() {
  $('scr-town').querySelectorAll('[data-up]').forEach(b => { b.disabled = S.coins < +b.dataset.cost; });
}

function buy(id) {
  if (!upgrade(id)) { toast('Not enough coins yet. A shift at the counter fills the purse.'); return false; }
  const p = PILLAR[id], st = p.stages[S.levels[id] - 1];
  toast(`${p.name}: ${st.name}.`);
  return true;
}

export function openPillar(id) {
  const p = PILLAR[id], lv = S.levels[id], cost = stageCost(id, lv), maxed = lv >= MAX_STAGE;
  const ladder = p.stages.map((st, i) => {
    const src = SOURCES[st.real.src], state = i < lv ? 'built' : i === lv ? 'next' : 'later';
    return `<li class="${state}"><span class="n">${i + 1}</span><div>
      <b>${esc(st.name)}</b><span class="look">${esc(st.look)}</span>
      <span class="real"><span class="eyebrow">In the real world · ${esc(st.real.title)}</span>${esc(st.real.text)} ${src ? `<a href="${src.url}" target="_blank" rel="noopener">Source</a>` : ''}</span>
      ${state === 'next' ? `<span class="boardfx"><b>At the counter.</b> ${esc(counterChange(S.levels, id))}</span>` : ''}
    </div></li>`;
  }).join('');
  const el = sheet(`
    <div class="row"><span class="bigthumb">${buildingSvg(id, Math.max(lv, 0), 120)}</span>
      <div><span class="eyebrow">${esc(p.dim)} · stage ${lv} of 5</span><h2>${esc(p.name)}</h2><p class="muted" style="margin:4px 0 0">${esc(p.counter)}</p></div></div>
    <p>${esc(p.concept)}</p>
    <ol class="ladder" style="--c:${p.color}">${ladder}</ol>
    ${maxed ? '<p class="muted">All five stages are built.</p>' : `<button class="btn" id="sheetUp" ${S.coins < cost ? 'disabled' : ''}><span class="coin">${ICON.coin}</span>${fmt(cost)} · Build ${esc(p.stages[lv].name)}</button>`}
    <button class="btn ghost" id="sheetClose">Close</button>`);
  el.querySelector('#sheetClose').onclick = closeSheet;
  const up = el.querySelector('#sheetUp');
  if (up) up.onclick = () => { if (buy(id)) { closeSheet(); $('main').scrollTop = 0; } };
  const next = el.querySelector('.ladder li.next');
  if (next && lv > 1) setTimeout(() => next.scrollIntoView({ block: 'center' }), 50);
}

export function initCampus(navigate) {
  nav = navigate;
  const scr = $('scr-town');
  scr.addEventListener('click', e => {
    const up = e.target.closest('[data-up]');
    if (up) { e.stopPropagation(); buy(up.dataset.up); return; }
    const hit = e.target.closest('[data-id]');
    if (hit) openPillar(hit.dataset.id);
  });
  scr.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const hit = e.target.closest('[data-id]');
    if (hit && e.target === hit) { e.preventDefault(); openPillar(hit.dataset.id); }
  });
  on(what => {
    if (what === 'tick' || what === 'gain') live();
    else if (what !== 'wardrobe') render();
  });
  void patch; void nav;
  return { show: render };
}
