// A small test switch for Ocha's soft light: Off, Soft, Strong, and how long
// each picture of her takes to draw on this device. Only loaded in test builds
// (set globalThis.CRX_LIGHT_SWITCH = true before main.js); the game itself
// does not need it.
import { LIGHT } from './ocha-light.js';

const LEVELS = [['Off', 0], ['Soft', 1], ['Strong', 1.7]];
const KEY = 'crx-light-level';

export function lightSwitch() {
  if (document.getElementById('lightSwitch')) return;
  let at = 1; try { const s = +localStorage.getItem(KEY); if (s >= 0 && s < LEVELS.length && localStorage.getItem(KEY) !== null) at = s; } catch (e) { /* fine */ }
  const box = document.createElement('div'); box.id = 'lightSwitch';
  box.style.cssText = 'position:fixed;right:8px;top:calc(env(safe-area-inset-top,0px) + 64px);z-index:9999;font:600 11px/1.2 system-ui,sans-serif;color:#4b3a4f;background:linear-gradient(135deg,#ffe9dcee,#ecdcffee);border-radius:14px;padding:6px 8px;box-shadow:0 2px 10px #5a3c6a33;text-align:center;user-select:none;-webkit-user-select:none';
  const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:4px';
  const read = document.createElement('div'); read.style.cssText = 'margin-top:4px;font-weight:500;font-variant-numeric:tabular-nums;opacity:.8'; read.textContent = 'light';
  const btns = LEVELS.map(([name], i) => { const b = document.createElement('button'); b.textContent = name; b.style.cssText = 'border:0;border-radius:10px;padding:5px 8px;font:inherit;color:inherit'; b.onclick = () => set(i); row.appendChild(b); return b; });
  function set(i) {
    at = i; LIGHT.amount.value = LEVELS[i][1]; try { localStorage.setItem(KEY, String(i)); localStorage.setItem('crx-light', i ? '1' : '0'); } catch (e) { /* fine */ }
    btns.forEach((b, j) => { b.style.background = j === i ? 'linear-gradient(135deg,#ff9f8a,#b48cf2)' : '#ffffffaa'; b.style.color = j === i ? '#fff' : 'inherit'; });
    times.length = 0;
  }
  box.append(row, read); document.body.appendChild(box); set(at);

  // How long her picture takes: the time between her drawn pictures (she aims for about 33 ms), and the slowest of the last few seconds.
  const times = []; let lastDraw = 0, shown = 0;
  globalThis.CRX_LIGHT_METER = now => {
    if (lastDraw) { times.push(now - lastDraw); if (times.length > 90) times.shift(); } lastDraw = now;
    if (now - shown > 700 && times.length > 10) { shown = now; const avg = times.reduce((a, b) => a + b, 0) / times.length, worst = Math.max(...times); read.textContent = `${(1000 / avg).toFixed(0)} a second · slowest ${worst.toFixed(0)} ms`; }
  };
}
if (globalThis.CRX_LIGHT_SWITCH) { if (document.body) lightSwitch(); else addEventListener('DOMContentLoaded', lightSwitch); }
