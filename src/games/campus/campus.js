/* GAME 2 · THE CAMPUS. One street from molecule to patient. Buildings are
   paid from the town health fund (not her purse), and each one changes how
   the town simulation and the other games behave. */
import { $, esc, fmt, toast, modal, closeModal, sourceLink } from '../../ui/ui.js';
import { PILLARS } from '../../data/pillars.js';
import { MEDICINES } from '../../data/content.js';
import { CANDIDATES, TOWN_THRESHOLD } from '../../data/committee.js';
import { PHASES, likelihoodOfApproval } from '../../econ/curves.js';
import { lv, look, levers, coursePrice } from '../../econ/effects.js';
import * as sim from '../../econ/sim.js';

let G;
const open = new Set();

export function initCampus(game) { G = game; }

export function renderCampus() {
  renderStreet(); renderCase(); renderPipeline(); renderPillars(); renderShelf(); renderLog();
  const S = G.S;
  $('idleLbl').textContent = `Day ${S.day} · year ${S.year + 1}`;
}

/* Called every second by the shell: cheap refresh of affordability only. */
export function tickCampus() {
  document.querySelectorAll('#pillars [data-p]').forEach(b => { b.disabled = G.S.fund < sim.buildCost(G.S, b.dataset.p); });
}

function renderStreet() {
  const S = G.S, W = 400, base = 138;
  let g = `<rect x="0" y="${base}" width="${W}" height="40" fill="#DFDDD7"/><path d="M0 ${base} H${W}" stroke="#B2ABB4"/>
    <text x="8" y="170" font-size="8" fill="#6b7072">molecule</text><text x="${W - 8}" y="170" font-size="8" text-anchor="end" fill="#6b7072">patient</text>
    <path d="M48 167 H${W - 44}" stroke="#B2ABB4" stroke-dasharray="3 3" marker-end="url(#arr)"/>
    <defs><marker id="arr" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L6 3 L0 6 z" fill="#B2ABB4"/></marker></defs>`;
  const anyShort = MEDICINES.some(m => S.meds[m.id].listed && S.meds[m.id].short > 0);
  PILLARS.forEach((p, i) => {
    const L = lv(S, p.id), lk = look(S, p.id), x = 6 + i * 49, w = 40;
    const h = L === 0 ? 10 : 26 + lk * 18 + Math.min(4, L % 5) * 3;
    const y = base - h;
    g += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${L ? p.col : '#C9C6C0'}" opacity="${L ? 0.92 : 0.6}"/>`;
    if (L) {
      for (let f = 0; f < Math.floor((h - 8) / 12); f++) for (let wi = 0; wi < 2 + (lk > 1 ? 1 : 0); wi++)
        g += `<rect x="${x + 6 + wi * (lk > 1 ? 10 : 14)}" y="${y + 6 + f * 12}" width="5" height="5" fill="#F6F4EF" opacity=".75"/>`;
      if (lk >= 2) g += `<polygon points="${x},${y} ${x + w / 2},${y - 8 - lk * 2} ${x + w},${y}" fill="${p.col}"/>`;
    }
    if (p.id === 'factory' && anyShort) g += `<text x="${x + w / 2}" y="${y - 6}" font-size="12" text-anchor="middle" fill="#C0605A">!</text>`;
    if (p.id === 'lab') Object.values(S.pipeline).forEach((c, j) => { if (c.running) g += `<circle cx="${x + 8 + j * 10}" cy="${y - 6}" r="3.5" fill="#D6A84E"/>`; });
    g += `<text x="${x + w / 2}" y="${base + 11}" font-size="7.5" text-anchor="middle" fill="#33393B">${esc(p.short)}</text>`;
    g += `<text x="${x + w / 2}" y="${base + 21}" font-size="7" text-anchor="middle" fill="#6b7072">${L ? 'Lv ' + L : ''}</text>`;
  });
  $('skyline').innerHTML = g;
}

function renderCase() {
  const S = G.S, c = sim.currentCase(S), el = $('committee');
  if (!c) {
    el.innerHTML = lv(S, 'hta') ? '' : `<div class="card muted">Build the HTA house and the committee will bring one case at a time: listing, pricing and budget choices that real payers face.</div>`;
    return;
  }
  el.innerHTML = `<div class="card case"><div class="muted">HTA committee · ${esc(c.topic)}</div><p>${esc(c.q)}</p>
    <div class="choose">${c.options.map((o, i) => { const locked = sim.optionLocked(S, o);
      return `<button class="btn small ${i ? 'ghost' : ''}" data-a="${i}" ${locked ? 'disabled' : ''}>${esc(o.label)}${locked ? ` · needs ${esc(o.needs.replace(':', ' Lv '))}` : ''}</button>`; }).join('')}</div></div>`;
  el.querySelectorAll('[data-a]').forEach(b => b.onclick = () => {
    const res = sim.decide(S, c.id, +b.dataset.a); if (!res) return;
    G.commit();
    modal(`<h2>${res.best ? 'Well judged' : 'Worth another look'}</h2><div class="why">${esc(res.why)}</div><p class="muted">Source: ${sourceLink(res.source)}</p>
      <div class="row end"><button class="btn" id="okC">Back to campus</button></div>`);
    $('okC').onclick = () => { closeModal(); renderCampus(); };
  });
}

function renderPipeline() {
  const S = G.S, el = $('pipeline');
  if (!lv(S, 'lab')) { el.innerHTML = ''; return; }
  const L = levers(S);
  el.innerHTML = `<div class="card"><div class="row between"><b>Pipeline</b><span class="muted">${sim.candidateSlotsUsed(S)}/${L.labSlots} slots · approval from Phase I ≈ ${(likelihoodOfApproval(L.labLift) * 100).toFixed(1)}%</span></div>
    ${CANDIDATES.map(c => { const p = S.pipeline[c.id];
      const dots = PHASES.map((ph, i) => `<span class="ph ${p.done || i < p.phase ? 'done' : i === p.phase && p.running ? 'run' : ''}" title="${ph}"></span>`).join('');
      const state = p.done ? 'Approved' : p.running ? `${PHASES[p.phase]} running · reports next quarter` : `Next: ${PHASES[p.phase]}`;
      return `<div class="cand"><div><div class="nm">${esc(c.name)}</div><div class="phases">${dots}</div><div class="ef">${state}${p.fails ? ` · ${p.fails} failed molecule${p.fails > 1 ? 's' : ''}` : ''}</div></div>
        ${p.done ? '' : `<button class="btn small" data-f="${c.id}" ${sim.canFundPhase(S, c.id) ? '' : 'disabled'}>Fund<br>${fmt(c.phaseCost[p.phase])}</button>`}</div>`; }).join('')}
    <div class="ef">Each phase reports at the end of a quarter (three shifts). ${sourceLink('bio2021')}</div></div>`;
  el.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { if (sim.fundPhase(S, b.dataset.f)) { G.commit(); toast('Trial funded. Results next quarter.'); renderCampus(); } });
}

function renderPillars() {
  const S = G.S;
  $('pillars').innerHTML = PILLARS.map(p => {
    const c = sim.buildCost(S, p.id), L = lv(S, p.id), isOpen = open.has(p.id);
    return `<div class="card pillar"><div class="sw" style="background:${p.col}"></div>
      <div class="info"><div class="nm">${esc(p.name)}<span class="lv">Lv ${L}</span></div>
      <div class="ef dim">${esc(p.dimension)}</div>
      <div class="ef">${esc(p.lever)}</div>
      <button class="link" data-o="${p.id}">${isOpen ? 'Hide' : 'Why this is real'}</button>
      ${isOpen ? `<div class="real"><div><b>Framework</b> ${esc(p.framework)}</div><div><b>Mechanism</b> ${esc(p.mechanism)}</div>
        <div><b>Real case</b> ${esc(p.example)}</div><div><b>Trade-off</b> ${esc(p.tradeoff)}</div><div>${sourceLink(p.source)}</div></div>` : ''}</div>
      <button class="btn small" data-p="${p.id}" ${S.fund < c ? 'disabled' : ''}>${L ? 'Grow' : 'Build'}<br>${fmt(c)}</button></div>`;
  }).join('');
  $('pillars').querySelectorAll('[data-p]').forEach(b => b.onclick = () => {
    const id = b.dataset.p;
    if (!sim.build(S, id)) return;
    G.commit();
    if (lv(S, id) % 5 === 0) toast(`${PILLARS.find(p => p.id === id).name} has a new look`);
    renderCampus();
  });
  $('pillars').querySelectorAll('[data-o]').forEach(b => b.onclick = () => { const id = b.dataset.o; open.has(id) ? open.delete(id) : open.add(id); renderPillars(); });
}

function renderShelf() {
  const S = G.S;
  $('shelf').innerHTML = `<div class="card"><div class="row between"><b>The town shelf</b><span class="muted">price per course · makers</span></div>
    ${MEDICINES.filter(m => S.meds[m.id].listed).map(m => { const st = S.meds[m.id]; const onPatent = S.year < m.patentEnd;
      return `<div class="shelfrow"><span class="dot" style="background:${m.col}"></span><span class="nm">${esc(m.name)}</span>
        <span class="stock"><span style="width:${Math.round(st.stock * 100)}%;background:${st.stock < 0.5 ? '#C0605A' : '#6E9C7E'}"></span></span>
        <span class="pr">${coursePrice(S, m.id).toFixed(1)}</span><span class="mk">${onPatent ? 'patent' : st.generics ? st.generics + ' gen.' : 'brand'}</span></div>`; }).join('')}
    <div class="ef">Threshold ${TOWN_THRESHOLD.toLocaleString('en-GB')} per QALY · ${sourceLink('fda2019')}</div></div>`;
}

function renderLog() {
  const S = G.S;
  $('townlog').innerHTML = S.log.length ? `<div class="card"><b>Town news</b>${S.log.slice(0, 6).map(e => `<div class="ef">· ${esc(e.text)}</div>`).join('')}</div>` : '';
}
