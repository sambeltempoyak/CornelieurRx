/* THE AVATAR SLOT. Every game asks this module for the heroine; none of
   them draws her directly. Today it returns a placeholder SVG doll / canvas
   runner. When the 3D pipeline lands (face rig, C001/C002 outfits, B00x
   hair), swap the renderer here (e.g. a pre-rendered sprite sheet per
   outfit, or a small three.js/GLB viewer) without touching the games.

   Contract
     avatarSVG(fit, {height, pose})        → markup string for DOM slots
     drawRunner(ctx, fit, x, y, lift)      → canvas draw for the run
     setRenderer({ svg, canvas })          → plug in a real renderer        */
import { FITS } from '../data/fits.js';

const SKIN = '#E9CDB6', HAIR = '#2E2A2A';
const fitOf = id => FITS.find(f => f.id === id) || FITS[0];

function placeholderSVG(fitId, { height = 110, legs = true } = {}) {
  const f = fitOf(fitId);
  return `<svg viewBox="0 0 60 110" height="${height}" role="img" aria-label="Her, wearing ${f.name}"><circle cx="30" cy="18" r="11" fill="${SKIN}"/>
  <path d="M18 18 Q18 4 30 4 Q43 4 42 20 L44 40 L38 34 L38 20 Q30 12 22 20 L22 34 L16 40 Z" fill="${HAIR}"/>
  <path d="M19 34 Q30 30 41 34 L47 96 Q30 102 13 96 Z" fill="${f.col}" stroke="${f.trim}" stroke-width="2"/>
  ${legs ? `<rect x="24" y="96" width="4" height="12" fill="${SKIN}"/><rect x="32" y="96" width="4" height="12" fill="${SKIN}"/>` : ''}</svg>`;
}

function placeholderRunner(ctx, fitId, x, y, lift) {
  const f = fitOf(fitId);
  ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.beginPath(); ctx.ellipse(x, y + 18, 14 - lift / 4, 5, 0, 0, Math.PI * 2); ctx.fill();
  const yy = y - lift; ctx.fillStyle = f.col; ctx.strokeStyle = f.trim; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - 11, yy - 14, 22, 30, 10) : ctx.rect(x - 11, yy - 14, 22, 30); ctx.fill(); ctx.stroke();
  ctx.fillStyle = SKIN; ctx.beginPath(); ctx.arc(x, yy - 22, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = HAIR; ctx.beginPath(); ctx.arc(x, yy - 25, 9, Math.PI, 0); ctx.fill(); ctx.fillRect(x - 9, yy - 25, 4, 14); ctx.fillRect(x + 5, yy - 25, 4, 14);
}

let R = { svg: placeholderSVG, canvas: placeholderRunner };
export function setRenderer(r) { R = Object.assign({}, R, r); }
export const avatarSVG = (fitId, opts) => R.svg(fitId, opts);
export const drawRunner = (ctx, fitId, x, y, lift) => R.canvas(ctx, fitId, x, y, lift);
