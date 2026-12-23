// The drawings of the ledger (screens/ledger-book.js): the seals and the cover.

// A seal is engraved the way banknotes are: rings of crossing waves. Each part of her work has its own number of petals
// and its own twist, so no two are alike. A building adds a ring; the rings still to come are a fine dotted line.
const CUT = { rnd: [9, .34], clinical: [12, .2], cmc: [8, .5], regulatory: [6, .7], commercial: [10, .12], supply: [14, .42], lnd: [7, .28], medaffairs: [5, .6] };
const f = v => v.toFixed(1);
// one wave round the middle, smooth through its crests
function wave(r, amp, k, turn) {
  const N = k * 4, p = i => { const t = i / N * 2 * Math.PI, q = r + amp * Math.sin(k * t + turn); return [100 + q * Math.cos(t), 100 + q * Math.sin(t)]; };
  let d = ''; for (let i = 0; i <= N; i++) { const [x0, y0] = p(i), [x1, y1] = p(i + 1), m = `${f((x0 + x1) / 2)} ${f((y0 + y1) / 2)}`; d += i ? `Q${f(x0)} ${f(y0)} ${m}` : `M${m}`; }
  return d;
}
export function seal(id, n) {
  const [k, twist] = CUT[id] || [8, .3], R = i => 33 + i * 4.1; let d = '', e = '', dots = '';
  for (let i = 1; i <= 15; i++) {
    if (i <= n) { const a = 2.6 + i * .34; d += wave(R(i), a, k, i * twist); e += wave(R(i), a, k, i * twist + Math.PI); }
    else if (i === n + 1 || i === 15) dots += `<circle cx="100" cy="100" r="${f(R(i))}"/>`;
  }
  return `<svg class="lg-seal" viewBox="0 0 200 200" aria-hidden="true"><defs><linearGradient id="lgs-${id}" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#6D4FB8"/><stop offset=".5" stop-color="#D8588A"/><stop offset="1" stop-color="#F08A4B"/></linearGradient></defs>
    <circle cx="100" cy="100" r="30" fill="url(#lgs-${id})"/><g fill="none" stroke="url(#lgs-${id})" stroke-width=".9"><path d="${d || 'M0 0'}"/><path d="${e || 'M0 0'}" opacity=".62"/></g><g fill="none" stroke="#8A5C8E" stroke-width=".9" stroke-dasharray=".1 4.200" stroke-linecap="round" opacity=".7">${dots}</g></svg>`;
}

// The desk under the book: marbled paper, a few slow veins pulled through dark plum.
export function cover() {
  const vein = (i, c, w, o) => { const y = -60 + i * 62, s = i % 2 ? 1 : -1; return `<path d="M-20 ${y}C60 ${y + 70 * s} 120 ${y - 50 * s} 200 ${y + 34}S340 ${y + 96 * s} 420 ${y + 40}" stroke="${c}" stroke-width="${w}" opacity="${o}"/>`; };
  const col = ['#8A5BB8', '#C4537F', '#E88A62', '#6E48A4', '#B9508C'];
  return `<svg class="lg-desk" viewBox="0 0 400 860" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="lgDesk" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7C4486"/><stop offset=".45" stop-color="#55307E"/><stop offset="1" stop-color="#341D5C"/></linearGradient></defs><rect width="400" height="860" fill="url(#lgDesk)"/><g fill="none" stroke-linecap="round">${Array.from({ length: 16 }, (_, i) => vein(i, col[i % 5], 26, .2) + vein(i + .3, col[(i + 2) % 5], 5, .34) + vein(i + .42, '#FFD9C4', 1, .3)).join('')}</g></svg>`;
}
