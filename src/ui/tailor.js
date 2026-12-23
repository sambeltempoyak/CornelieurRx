// The tailor's colour wheel: hue round, strength outward, light on the slider
// beside it. It floats over the floor of the room she stands in, and the cloth
// changes on her while the finger moves. Used in the shops (a piece can be
// ordered in any colour) and in her wardrobe (a piece she owns goes back to
// the tailor). The recolouring itself: ui/ocha-dye.js.
// Mauveine, the first synthetic dye, came out of an attempt to make quinine:
// so the ready colours here are all things from a pharmacy shelf.
import { esc } from './dom.js';

const SHELF = [['Mauveine', '#8D4E9F'], ['Calamine', '#EBA3AE'], ['Methylene blue', '#2A5CA8'], ['Gentian violet', '#4A2B86'], ['Iodine', '#7A3414'], ['Peppermint', '#8CCDB2'], ['Bone', '#EFE6D8'], ['Charcoal', '#232329']];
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

// Build it into `el`. start = the colour it opens with (null: as it was made), made = the cloth's own colour, cloth = what it is
// called, done = the words on the button. Calls onPick(hex or null) while choosing, onDone(hex or null) at the end, onCancel().
export function tailor(el, { start, made, cloth, done, onPick, onDone, onCancel }) {
  let hex = start || null, [h, s, v] = toHsv(start || made || '#8D4E9F');
  el.innerHTML = `<div class="tl"><p class="tl-say">What colour for the ${esc(cloth)}?</p>
    <div class="tl-row"><div class="tl-wheel" id="tlWheel" role="slider" tabindex="0" aria-label="Colour" aria-valuetext=""><i class="tl-dark"></i><i class="tl-dot"></i></div>
      <div class="tl-light" id="tlLight" role="slider" tabindex="0" aria-label="Lighter or darker" aria-valuemin="0" aria-valuemax="100"><i class="tl-dot"></i></div>
      <div class="tl-shelf">${SHELF.map(([n, c]) => `<button data-c="${c}" style="--c:${c}" aria-label="${n}" title="${n}"></button>`).join('')}</div></div>
    <div class="tl-act"><button class="tl-link" data-tl="back">Leave it</button><button class="tl-link" data-tl="made">As it was made</button><button class="btn" data-tl="done"><span>${esc(done)}</span></button></div></div>`;
  const wheel = el.querySelector('#tlWheel'), light = el.querySelector('#tlLight'), dots = el.querySelectorAll('.tl-dot');
  const show = () => {
    const a = h * Math.PI / 180; dots[0].style.left = 50 + 50 * s * Math.sin(a) + '%'; dots[0].style.top = 50 - 50 * s * Math.cos(a) + '%'; dots[0].style.background = toHex(h, s, v);
    dots[1].style.top = 100 - 100 * (v - LOW) / (HIGH - LOW) + '%'; dots[1].style.background = toHex(h, s, v);
    light.style.setProperty('--c', toHex(h, s, HIGH)); el.querySelector('.tl-dark').style.opacity = (1 - v) * .75;
    wheel.setAttribute('aria-valuetext', toHex(h, s, v)); light.setAttribute('aria-valuenow', Math.round(100 * v)); el.classList.toggle('made', !hex);
  };
  let due = 0;
  const say = () => { if (!due) due = requestAnimationFrame(() => { due = 0; onPick(hex); }); };
  const set = (a, b, c) => { h = (a + 360) % 360; s = Math.max(0, Math.min(1, b)); v = Math.max(LOW, Math.min(HIGH, c)); hex = toHex(h, s, v); show(); say(); };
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
  el.querySelector('.tl').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; e.stopPropagation();
    if (b.dataset.c) set(...toHsv(b.dataset.c));
    else if (b.dataset.tl === 'made') { hex = null; [h, s, v] = toHsv(made || '#8D4E9F'); v = Math.max(LOW, Math.min(HIGH, v)); show(); say(); }
    else if (b.dataset.tl === 'back') onCancel();
    else if (b.dataset.tl === 'done') onDone(hex);
  });
  show();
}
