// The tailor's table, in the shops. Under her stand the colour wheel (hue round, strength outward), the light beside it, and
// on reels of thread the colours this piece already has. The slip below is the order: what is asked, for how much, and one
// button. The cloth changes on her while the finger moves; nothing is paid before the button.
// When it is ordered, the needle runs once along the slip in the new thread, and the reel joins the others.
// The recolouring itself: ui/ocha-dye.js. What it costs: tailorFee in content/outfits.js.
import { esc, reducedMotion } from './dom.js';
import { hueName, farewell, NEEDLE, BIN } from './hues.js';

const LOW = .1, HIGH = .97;   // cloth is never quite black nor quite white, so its folds stay readable

export function toHex(h, s, v) {
  const f = n => { const k = (n + h / 60) % 6; return Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)))).toString(16).padStart(2, '0'); };
  return '#' + f(5) + f(3) + f(1);
}
export function toHsv(hex) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255), v = Math.max(r, g, b), d = v - Math.min(r, g, b);
  const h = !d ? 0 : v === r ? ((g - b) / d + 6) % 6 : v === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, v ? d / v : 0, v];
}
const reel = (c, on, name) => `<button class="reel ${on ? 'on' : ''}" data-reel="${c || 'made'}" aria-pressed="${on}" aria-label="${esc(name)}"><svg viewBox="0 0 34 38" aria-hidden="true"><ellipse cx="17" cy="33" rx="13" ry="3.600" fill="#7A5238"/><ellipse cx="17" cy="31.500" rx="13" ry="3.600" fill="#C99A6B"/><path d="M7 9v20c0 2 4.500 3.600 10 3.600S27 31 27 29V9z" fill="var(--c)"/><path d="M7 13c2 2 18 2 20 0M7 17.500c2 2 18 2 20 0M7 22c2 2 18 2 20 0M7 26.500c2 2 18 2 20 0" fill="none" stroke="#1E1420" stroke-opacity=".2" stroke-width="1"/><path d="M22 10.500v20.800c3-.5 5-1.400 5-2.300V9z" fill="#fff" opacity=".28"/><ellipse cx="17" cy="8" rx="13" ry="3.800" fill="#C99A6B"/><ellipse cx="17" cy="7" rx="13" ry="3.800" fill="#E8C396"/><ellipse cx="17" cy="7" rx="3.200" ry="1.100" fill="#7A5238"/></svg></button>`;

// Build the table into `el` for one piece.
//   made, cloth      the cloth's own colour and what it is called
//   start            the colour it opens with (null: as it was made)
//   list()           the colours it already has
//   slip(hex, name)  what the order says: { line, small, button, act, off, quiet }  (act: what onAct is told; quiet: nothing is paid)
//   parts, part      a dress of the couture house has more than one thing to dye: [{ key, name, col }] stand above the wheel, `part` is the one
//                    on the table, onPart(key) lays another
//   onPick(hex)      while choosing.  onAct(act, hex) -> true when it was done.  onDrop(hex): that colour is given away
// Returns { refresh() }.
export function tailor(el, { made, cloth, start, list, slip, parts = [], part = '', onPart, onPick, onAct, onDrop }) {
  let hex = start || null, [h, s, v] = toHsv(start || made || '#8D4E9F'), bye = false, sewing = false;
  const what = parts.length > 1 ? `<div class="tl-parts" role="tablist" aria-label="What he dyes">${parts.map(p => `<button role="tab" data-part="${p.key || 'main'}" aria-selected="${p.key === part}"><i style="--c:${p.col}"></i>${esc(p.name)}</button>`).join('')}</div>` : '';
  el.innerHTML = `<div class="tl">${what}<div class="tl-row"><div class="tl-wheel" id="tlWheel" role="slider" tabindex="0" aria-label="Colour of the ${esc(cloth)}" aria-valuetext=""><i class="tl-dark"></i><i class="tl-dot"></i></div>
      <div class="tl-light" id="tlLight" role="slider" tabindex="0" aria-label="Lighter or darker" aria-valuemin="0" aria-valuemax="100"><i class="tl-dot"></i></div>
      <div class="tl-hers"><small>Her colours</small><div class="tl-reels"></div></div></div><div class="tl-slip"></div></div>`;
  const wheel = el.querySelector('#tlWheel'), light = el.querySelector('#tlLight'), dots = el.querySelectorAll('.tl-dot'), reels = el.querySelector('.tl-reels'), paper = el.querySelector('.tl-slip');
  const write = () => {
    if (sewing) return;
    if (bye && hex) { paper.innerHTML = farewell(hex); return; } bye = false;
    const o = slip(hex, hex && hueName(hex)), own = hex && list().includes(hex);
    paper.innerHTML = `<svg class="tl-stitch" aria-hidden="true"><line x1="0" y1="50%" x2="100%" y2="50%" pathLength="100"/></svg>
      <p><b>${esc(o.line)}</b><small>${esc(o.small)}</small></p>${own ? `<button class="tl-bin" data-tl="bin" aria-label="Give this colour away">${BIN}</button>` : ''}
      <button class="tl-go ${o.quiet ? 'quiet' : ''}" data-tl="go" data-act="${o.act}" ${o.off ? 'disabled' : ''}>${o.quiet ? '' : NEEDLE}<span>${esc(o.button)}</span></button>`;
  };
  const threads = () => { reels.innerHTML = [reel('', !hex, 'As it was made'), ...list().map(c => reel(c, hex === c, hueName(c)))].join(''); reels.querySelectorAll('.reel').forEach(b => b.style.setProperty('--c', b.dataset.reel === 'made' ? made : b.dataset.reel)); };
  const show = () => {
    const a = h * Math.PI / 180; dots[0].style.left = 50 + 50 * s * Math.sin(a) + '%'; dots[0].style.top = 50 - 50 * s * Math.cos(a) + '%'; dots[0].style.background = toHex(h, s, v);
    dots[1].style.top = 100 - 100 * (v - LOW) / (HIGH - LOW) + '%'; dots[1].style.background = toHex(h, s, v);
    light.style.setProperty('--c', toHex(h, s, HIGH)); el.querySelector('.tl-dark').style.opacity = (1 - v) * .75; paper.style.setProperty('--c', hex || made);
    const here = el.querySelector('.tl-parts [aria-selected="true"] i'); if (here) here.style.setProperty('--c', hex || made);
    wheel.setAttribute('aria-valuetext', hueName(toHex(h, s, v))); light.setAttribute('aria-valuenow', Math.round(100 * v)); el.classList.toggle('made', !hex);
    reels.querySelectorAll('.reel').forEach(b => { const on = b.dataset.reel === (hex || 'made'); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  };
  let due = 0;
  const say = () => { if (!due) due = requestAnimationFrame(() => { due = 0; if (!el.contains(wheel)) return; write(); onPick(hex); }); };
  const set = (a, b, c) => { if (sewing) return; bye = false; h = (a + 360) % 360; s = Math.max(0, Math.min(1, b)); v = Math.max(LOW, Math.min(HIGH, c)); hex = toHex(h, s, v); show(); say(); };
  const take = c => { if (sewing) return; bye = false; hex = c; [h, s, v] = toHsv(c || made || '#8D4E9F'); v = Math.max(LOW, Math.min(HIGH, v)); show(); say(); };
  const drag = (node, move) => {
    let on = false;
    node.addEventListener('pointerdown', e => { on = true; node.setPointerCapture(e.pointerId); e.preventDefault(); move(e, node.getBoundingClientRect()); });
    node.addEventListener('pointermove', e => { if (on) move(e, node.getBoundingClientRect()); });
    for (const x of ['pointerup', 'pointercancel']) node.addEventListener(x, () => { on = false; });
  };
  drag(wheel, (e, r) => { const x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1; set(Math.atan2(x, -y) * 180 / Math.PI, Math.hypot(x, y), v); });
  drag(light, (e, r) => set(h, s, HIGH - (HIGH - LOW) * Math.max(0, Math.min(1, (e.clientY - r.top) / r.height))));
  wheel.addEventListener('keydown', e => { const k = { ArrowRight: [8, 0], ArrowLeft: [-8, 0], ArrowUp: [0, .06], ArrowDown: [0, -.06] }[e.key]; if (k) { e.preventDefault(); e.stopPropagation(); set(h + k[0], s + k[1], v); } });
  light.addEventListener('keydown', e => { const k = { ArrowUp: .05, ArrowDown: -.05 }[e.key]; if (k) { e.preventDefault(); e.stopPropagation(); set(h, s, v + k); } });
  // the needle runs along the slip, then the order is made and the new reel stands with the others
  async function sew(act) {
    const b = paper.querySelector('.tl-go'); sewing = true; b.disabled = true; paper.classList.add('sew');
    if (!reducedMotion()) await new Promise(r => setTimeout(r, 760));
    sewing = false; paper.classList.remove('sew'); if (!el.contains(wheel)) return;
    if (onAct(act, hex) && el.contains(wheel)) { threads(); show(); write(); const l = reels.querySelector('.on'); if (l) { l.classList.add('new'); reels.scrollTop = l.offsetTop; } } else if (el.contains(wheel)) write();
  }
  el.querySelector('.tl').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); if (sewing) return; const d = b.dataset;
    if (d.part) { const k = d.part === 'main' ? '' : d.part; if (k !== part) onPart(k); }
    else if (d.reel) take(d.reel === 'made' ? null : d.reel);
    else if (d.tl === 'bin') { bye = true; write(); }
    else if (d.keep) { bye = false; write(); }
    else if (d.bye) { onDrop(d.bye); take(null); threads(); show(); }
    else if (d.tl === 'go') { if (b.classList.contains('quiet')) { if (onAct(d.act, hex)) write(); } else sew(d.act); }
  });
  threads(); show(); write();
  return { refresh: write };
}
