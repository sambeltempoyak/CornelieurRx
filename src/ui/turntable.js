// Fingers in a room where she stands dressed (her wardrobe, a shop). Drawn sideways on her or anywhere round her, she turns
// with the finger and coasts a little when it lets go. Drawn sideways on the plate below her, the clothes change.
import { ochaSpin, ochaCoast, ochaIs3d } from './ocha.js';

const PER_PX = 0.0115, KEY = 'crx-turned';
let known = false; try { known = !!localStorage.getItem(KEY); } catch (e) { /* storage may be blocked */ }

// el: the room. plate: what a sideways stroke on it changes the clothes. next(by): the clothes before (-1) or after (1).
export function turntable(el, plate, next) {
  let g = null;
  const drop = () => { if (g && g.foot) g.foot.style.removeProperty('--slide'); g = null; };
  el.addEventListener('pointerdown', e => {
    if (g || e.target.closest('button, a, [role="slider"], .hues')) return; const foot = e.target.closest(plate); if (!foot && !e.target.closest('.rm-stage')) return;
    g = { id: e.pointerId, foot, x0: e.clientX, y0: e.clientY, x: e.clientX, t: e.timeStamp, t0: e.timeStamp, v: 0, on: false };
  });
  el.addEventListener('pointermove', e => {
    if (!g || e.pointerId !== g.id) return; const dx = e.clientX - g.x0;
    if (!g.on) { if (Math.abs(dx) < 7 || Math.abs(dx) < Math.abs(e.clientY - g.y0)) return; g.on = true; g.x = e.clientX; g.t = e.timeStamp; try { el.setPointerCapture(e.pointerId); } catch (x) { /* already gone */ } return; }
    const d = e.clientX - g.x, dt = Math.max(1, e.timeStamp - g.t); g.x = e.clientX; g.t = e.timeStamp;
    if (g.foot) { g.foot.style.setProperty('--slide', `${Math.max(-46, Math.min(46, dx * .5))}px`); return; }
    ochaSpin(d * PER_PX); g.v = g.v * .5 + d * PER_PX / dt * .5;
    if (!known && Math.abs(dx) > 40) { known = true; el.classList.add('turned'); try { localStorage.setItem(KEY, '1'); } catch (x) { /* ignore */ } }
  });
  const up = e => {
    if (!g || e.pointerId !== g.id) return; const { foot, on, x0, t, v } = g; drop(); if (!on) return;
    if (!foot) ochaCoast(e.timeStamp - t > 90 ? 0 : v * 260); else if (e.type === 'pointerup' && Math.abs(e.clientX - x0) > 34) next(e.clientX < x0 ? 1 : -1);
  };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
}
// The same with keys: left and right change the clothes, up and down turn her. True when the key was one of these.
export function tableKey(e, next) {
  const k = { ArrowRight: () => next(1), ArrowLeft: () => next(-1), ArrowUp: () => ochaCoast(.8), ArrowDown: () => ochaCoast(-.8) }[e.key];
  if (!k || e.target.closest('[role="slider"]')) return false; k(); return true;
}
// A quiet mark on the floor, until she has been turned once.
export const turnHint = () => (known || !ochaIs3d() ? '' : '<div class="rm-hint" aria-hidden="true"><svg viewBox="0 0 120 34" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M8 10c8 22 96 22 104 0"/><path d="M4 19l4-10 9 5M116 19l-4-10-9 5"/></svg></div>');
