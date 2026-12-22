// Simple stand-ins for the drawn buildings, in the shared plot box
// (viewBox 0 0 200 220, ground diamond centred on 100,170). Used wherever
// art.js has nothing yet, so the home screen always has something to show.
const shade = (hex, k) => {
  const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(v * k)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
};

// One isometric box: centre of its footprint (cx, cy), half width a, height h.
function box(cx, cy, a, h, wall, roof, floors = 0) {
  const b = a / 2, L = [cx - a, cy], F = [cx, cy + b], R = [cx + a, cy], B = [cx, cy - b];
  const up = ([x, y]) => [x, y - h], P = pts => pts.map(p => p.join(',')).join(' ');
  let s = `<polygon points="${P([L, F, up(F), up(L)])}" fill="${shade(wall, 0.86)}"/><polygon points="${P([F, R, up(R), up(F)])}" fill="${wall}"/><polygon points="${P([up(L), up(F), up(R), up(B)])}" fill="${roof}"/>`;
  // windows: small slanted panes on both faces
  for (let f = 0; f < floors; f++) {
    const y0 = -h + 9 + f * (h - 10) / floors, wh = Math.min(9, (h - 10) / floors - 5);
    for (const t of [0.25, 0.6]) {
      const lx = L[0] + a * t, ly = L[1] + b * t, rx = F[0] + a * t, ry = F[1] - b * t, w = a * 0.2;
      s += `<polygon points="${lx},${ly + y0} ${lx + w},${ly + y0 + w / 2} ${lx + w},${ly + y0 + w / 2 + wh} ${lx},${ly + y0 + wh}" fill="#5E7F92" opacity=".75"/>`;
      s += `<polygon points="${rx},${ry + y0} ${rx + w},${ry + y0 - w / 2} ${rx + w},${ry + y0 - w / 2 + wh} ${rx},${ry + y0 + wh}" fill="#DCEBF2" opacity=".9"/>`;
    }
  }
  return s;
}
// A pitched roof on a box top.
function gable(cx, cy, a, h, rise, col) {
  const b = a / 2, y = cy - h;
  return `<polygon points="${cx - a},${y} ${cx},${y + b} ${cx + a / 2},${y + b / 2 - rise} ${cx - a / 2},${y - b / 2 - rise}" fill="${shade(col, 0.88)}"/><polygon points="${cx},${y + b} ${cx + a},${y} ${cx + a / 2},${y + b / 2 - rise}" fill="${col}"/><polygon points="${cx + a},${y} ${cx},${y - b} ${cx - a / 2},${y - b / 2 - rise} ${cx + a / 2},${y + b / 2 - rise}" fill="${shade(col, 1.08)}"/>`;
}
const tree = (x, y, r = 9) => `<rect x="${x - 1.5}" y="${y - r}" width="3" height="${r}" fill="#7D6447"/><circle cx="${x}" cy="${y - r - 4}" r="${r}" fill="#8FBF9A"/><circle cx="${x - 3}" cy="${y - r - 7}" r="${r * 0.55}" fill="#A9D3AE"/>`;

export function building(pillar, level, color = '#9DB7E0') {
  const tier = level <= 4 ? 0 : level <= 8 ? 1 : level <= 12 ? 2 : 3, k = (level - 1) % 4; // new building at 1, 5, 9, 13
  const wall = ['#F3E9DA', '#F6F1E7', '#EEF1F3', '#E6EEF4'][tier];
  let s = '';
  if (tier === 0) {
    const a = 34 + k * 6, h = 20 + k * 5;
    s += box(100, 170, a, h, wall, color) + gable(100, 170, a, h, 14 + k * 2, color) + tree(42, 176, 7 + k) + (k > 1 ? tree(160, 180, 8) : '');
  } else if (tier === 1) {
    const h = 44 + k * 9;
    s += box(78, 164, 34, h * 0.6, wall, shade(color, 1.05), 1) + gable(78, 164, 34, h * 0.6, 12, color) + box(120, 176, 44, h, wall, color, 2 + (k > 1)) + tree(40, 180, 9);
  } else if (tier === 2) {
    const h = 74 + k * 10;
    s += box(70, 160, 38, h * 0.55, wall, color, 2) + box(124, 172, 50, h, wall, shade(color, 0.95), 3 + (k > 1)) + box(124, 172 - h, 30, 8, shade(color, 0.9), color);
  } else {
    const h = 112 + k * 12;
    s += box(64, 162, 36, 50, wall, color, 2) + box(140, 160, 30, 64, wall, color, 3) + box(104, 178, 44, h, '#DCEBF2', shade(color, 0.95), 5 + k) + `<rect x="103" y="${178 - h - 22}" width="2" height="22" fill="#5E7F92"/><circle cx="104" cy="${178 - h - 24}" r="3" fill="${color}"/>`;
  }
  return `<g>${s}</g>`;
}

export function mansion(stage) {
  const wall = '#FBF3EC', roof = '#E8A6AE';
  let s = '';
  if (stage >= 2) s += box(52, 162, 26, 34 + stage * 4, wall, roof, 2) + gable(52, 162, 26, 34 + stage * 4, 12, roof);
  if (stage >= 3) s += box(152, 162, 26, 34 + stage * 4, wall, roof, 2) + gable(152, 162, 26, 34 + stage * 4, 12, roof);
  const h = 40 + stage * 8, a = 46 + stage * 2;
  s += box(100, 174, a, h, wall, roof, 2 + (stage > 1)) + gable(100, 174, a, h, 20, roof);
  s += `<polygon points="100,${174 + a / 2} 112,${174 + a / 2 - 6} 112,${174 + a / 2 - 26} 100,${174 + a / 2 - 20}" fill="#7D6447"/>`;
  if (stage >= 1) s += tree(30, 182, 8) + tree(172, 184, 8);
  if (stage >= 4) s += `<rect x="99" y="${174 - h - 44}" width="2" height="26" fill="#7D6447"/><polygon points="101,${174 - h - 44} 118,${174 - h - 38} 101,${174 - h - 32}" fill="#E9B872"/>`;
  return `<g>${s}</g>`;
}

// The far town, in a 390 x 300 box with the horizon near y 200.
export function backdrop(stage) {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let s = '<path d="M-10 200 Q60 150 140 186 T300 170 T400 190 V210 H-10z" fill="#BFD8C4"/><path d="M-10 206 Q100 176 200 198 T400 184 V214 H-10z" fill="#A9CDB0"/>';
  const trees = Math.max(4, 26 - stage * 2), houses = Math.max(0, stage - 1) * 3, towers = Math.max(0, stage - 5) * 2;
  for (let i = 0; i < towers; i++) { const x = 20 + rnd() * 350, h = 40 + rnd() * (20 + stage * 9), w = 12 + rnd() * 10; s += `<rect x="${x.toFixed(0)}" y="${(200 - h).toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}" fill="${rnd() > 0.5 ? '#C9D6E4' : '#D9DDE6'}"/>`; }
  for (let i = 0; i < houses; i++) { const x = 10 + rnd() * 370, w = 12 + rnd() * 8, h = 9 + rnd() * 8, y = 204 - rnd() * 6; s += `<rect x="${x.toFixed(0)}" y="${(y - h).toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}" fill="#F6F1E7"/><polygon points="${(x - 2).toFixed(0)},${(y - h).toFixed(0)} ${(x + w / 2).toFixed(0)},${(y - h - 7).toFixed(0)} ${(x + w + 2).toFixed(0)},${(y - h).toFixed(0)}" fill="${['#E8A6AE', '#E9B872', '#9DB7E0'][i % 3]}"/>`; }
  for (let i = 0; i < trees; i++) { const x = rnd() * 390, y = 198 + rnd() * 12, r = 5 + rnd() * 5; s += `<circle cx="${x.toFixed(0)}" cy="${(y - r).toFixed(0)}" r="${r.toFixed(1)}" fill="${rnd() > 0.5 ? '#8FBF9A' : '#7FB08C'}"/>`; }
  return `<g>${s}</g>`;
}
