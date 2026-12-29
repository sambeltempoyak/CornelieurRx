// How low her glasses sit. While they are looked at close by (screens/wardrobe.js) she can be given a hand with them: a finger drawn up or down over her
// face takes them along, and a small rail beside her does the same. Sideways still turns her (ui/turntable.js).
// A value is -1 (up over her brows) to 1 (low on her nose, she looks over them); 0 is where they rest, and near it they fall into place.
const cut = v => Math.max(-1, Math.min(1, v)), settle = v => (Math.abs(v) < .1 ? 0 : cut(Math.round(v * 50) / 50));
const say = v => (v === 0 ? 'where they rest' : v < 0 ? `higher, ${Math.round(-v * 100)} of 100` : `lower, ${Math.round(v * 100)} of 100`);
const place = v => `style="--at:${v}" aria-valuenow="${Math.round(-v * 100)}" aria-valuetext="${say(v)}"`;      // for a reader up is more
export const rail = (v, mark) => `<div class="perch" role="slider" tabindex="0" aria-orientation="vertical" aria-label="How high her glasses sit" aria-valuemin="-100" aria-valuemax="100" ${place(settle(v))}>
  <svg viewBox="0 0 44 132" preserveAspectRatio="none" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.500 9L22 4.500 26.500 9M22 5v122M17.500 123l4.500 4.500 4.500-4.500"/></svg><i></i><b>${mark}</b></div>`;

// el: the page, which holds the stage and, when there is something to move, the rail. read(): where they sit; show(v): while they move; keep(v): she let go
export function perching(el, { read, show, keep }) {
  let g = null, due = 0, now = 0;
  const box = () => el.querySelector('.perch');
  const set = v => { v = settle(v); if (v === now) return; now = v; const r = box(); if (r) { r.style.setProperty('--at', v); r.setAttribute('aria-valuenow', Math.round(-v * 100)); r.setAttribute('aria-valuetext', say(v)); } if (!due) due = requestAnimationFrame(() => { due = 0; show(now); }); };      // once a picture at most
  // first in line for every finger, so that the turntable never sees one that is taken here
  const on = (type, f) => el.addEventListener(type, f, true);
  on('pointerdown', e => {
    const r = box(); if (g || !r) return; const bar = e.target.closest('.perch'); if (!bar && (!e.target.closest('.rm-stage') || e.target.closest('button, a, .rm-foot, .shstory'))) return;
    now = settle(read()); g = { id: e.pointerId, x: e.clientX, y: e.clientY, v: now, was: now, px: bar ? (r.clientHeight - 44) / 2 : Math.max(34, Math.min(60, el.clientWidth * .13)), on: false };
    if (bar) { hold(e); const at = r.getBoundingClientRect(), v = (e.clientY - at.top - at.height / 2) / g.px; if (Math.abs(v - now) > 22 / g.px) { set(v); g.v = cut(v); } }      // beside the handle: it comes to the finger
  });
  const hold = e => { g.on = true; try { el.setPointerCapture(e.pointerId); } catch (x) { /* already gone */ } el.classList.add('perching'); };
  on('pointermove', e => {
    if (!g || e.pointerId !== g.id) return; const dx = e.clientX - g.x, dy = e.clientY - g.y;
    if (!g.on) { if (Math.abs(dx) > 7 && Math.abs(dx) >= Math.abs(dy)) { g = null; return; } if (Math.abs(dy) < 8) return; hold(e); g.y = e.clientY; }
    e.stopImmediatePropagation(); set(g.v + (e.clientY - g.y) / g.px);
  });
  const up = e => { if (!g || e.pointerId !== g.id) return; const { on: held, was } = g; g = null; el.classList.remove('perching'); if (held && now !== was) keep(now); };
  on('pointerup', up); on('pointercancel', up);
  on('keydown', e => {
    if (!e.target.closest('.perch')) return; now = settle(read()); const to = { ArrowUp: now - .1, ArrowDown: now + .1, PageUp: now - .5, PageDown: now + .5, Home: -1, End: 1 }[e.key]; if (to === undefined) return;
    e.preventDefault(); set(Math.abs(now) < .01 && Math.abs(to) < .11 ? to * 1.2 : to); keep(now);
  });
}
