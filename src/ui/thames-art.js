// Canvas drawings for the Thames jog: the landmarks on the far bank and the
// ordinary city between them. Each landmark is drawn from its bottom-left
// corner, y going up as negative numbers, in skyline units.

const STONE = '#E4DACA', STONE_D = '#C9BCA6', STONE_DD = '#A99C86';
const GOLD = '#D8C496', GOLD_D = '#BCA673';
const GLASS = '#B9CEDA', GLASS_D = '#93AFBF';
const SLATE = '#7F8C93', INK = '#4E5D63';

function box(cx, x, y, w, h, col) { cx.fillStyle = col; cx.fillRect(x, -y - h, w, h); }
function windows(cx, x, y, w, h, col, sx = 5, sy = 6) {
  cx.fillStyle = col;
  for (let r = y + 3; r < y + h - 3; r += sy) for (let c = x + 2; c < x + w - 2; c += sx) cx.fillRect(c, -r - 2, 1.6, 2.4);
}
function tri(cx, x0, y0, x1, y1, x2, y2, col) { cx.fillStyle = col; cx.beginPath(); cx.moveTo(x0, -y0); cx.lineTo(x1, -y1); cx.lineTo(x2, -y2); cx.closePath(); cx.fill(); }
function pinnacles(cx, x, y, w, every, h, col) { for (let p = x; p <= x + w + 0.1; p += every) tri(cx, p - 1.4, y, p, y + h, p + 1.4, y, col); }

const ART = {
  stthomas(cx) {
    // Three Victorian pavilions in brick with white stone bands, and a newer block.
    for (let i = 0; i < 3; i++) {
      const x = 4 + i * 26;
      box(cx, x, 0, 20, 30, '#C99A80'); box(cx, x, 9, 20, 1.6, '#F1EAE0'); box(cx, x, 19, 20, 1.6, '#F1EAE0');
      tri(cx, x - 1, 30, x + 10, 36, x + 21, 30, '#9E8F86'); windows(cx, x, 0, 20, 30, '#8C6F60', 4, 6);
    }
    box(cx, 0, 0, 96, 6, '#D9CDBE');
  },
  parliament(cx) {
    // Victoria Tower, the long river front with its pinnacles, the central spire, the Elizabeth Tower.
    box(cx, 0, 0, 24, 86, GOLD); box(cx, 0, 0, 3, 86, GOLD_D); box(cx, 21, 0, 3, 86, GOLD_D);
    pinnacles(cx, 1.5, 86, 21, 7, 8, GOLD_D); windows(cx, 4, 10, 16, 70, GOLD_D, 4, 9);
    box(cx, 24, 0, 128, 34, GOLD); pinnacles(cx, 26, 34, 124, 8, 6, GOLD_D);
    for (let x = 28; x < 150; x += 8) box(cx, x, 2, 1.2, 28, GOLD_D);
    box(cx, 84, 34, 8, 14, GOLD); tri(cx, 84, 48, 88, 68, 92, 48, GOLD_D);
    // Elizabeth Tower
    const T = 154;
    box(cx, T, 0, 16, 98, GOLD); box(cx, T, 0, 2.5, 98, GOLD_D); box(cx, T + 13.5, 0, 2.5, 98, GOLD_D);
    for (let y = 8; y < 94; y += 10) box(cx, T + 3, y, 10, 1, GOLD_D);
    box(cx, T - 1.5, 98, 19, 17, GOLD);
    cx.fillStyle = '#FBF7EC'; cx.beginPath(); cx.arc(T + 8, -106.5, 6.2, 0, Math.PI * 2); cx.fill();
    cx.strokeStyle = INK; cx.lineWidth = 0.7; cx.beginPath(); cx.arc(T + 8, -106.5, 6.2, 0, Math.PI * 2); cx.stroke();
    cx.lineWidth = 0.9; cx.beginPath(); cx.moveTo(T + 8, -106.5); cx.lineTo(T + 8, -111); cx.moveTo(T + 8, -106.5); cx.lineTo(T + 11, -106); cx.stroke();
    box(cx, T, 115, 16, 9, GOLD_D); for (let x = T + 2; x < T + 15; x += 3) box(cx, x, 116, 1.2, 6, '#8E7C55');
    tri(cx, T - 1, 124, T + 8, 156, T + 17, 124, '#8A8F86'); pinnacles(cx, T, 124, 16, 16, 7, GOLD_D);
    box(cx, T + 7.5, 156, 1, 5, GOLD_D);
  },
  eye(cx, t) {
    // The wheel turns slowly, about once every half hour in life; faster here.
    const hx = 72, hy = 70, r = 62, a0 = t * 0.12;
    cx.strokeStyle = '#BCC8CD'; cx.lineWidth = 0.5;
    for (let i = 0; i < 16; i++) { const a = a0 + i * Math.PI / 8; cx.beginPath(); cx.moveTo(hx, -hy); cx.lineTo(hx + Math.cos(a) * r, -hy + Math.sin(a) * r); cx.stroke(); }
    cx.lineWidth = 3.4; cx.strokeStyle = '#A9B7BD'; cx.beginPath(); cx.arc(hx, -hy, r, 0, Math.PI * 2); cx.stroke();
    cx.lineWidth = 2.2; cx.strokeStyle = '#F4F7F8'; cx.beginPath(); cx.arc(hx, -hy, r, 0, Math.PI * 2); cx.stroke();
    cx.lineWidth = 0.8; cx.strokeStyle = '#CFD8DC'; cx.beginPath(); cx.arc(hx, -hy, r - 3, 0, Math.PI * 2); cx.stroke();
    for (let i = 0; i < 32; i++) {
      const a = a0 + i * Math.PI / 16, x = hx + Math.cos(a) * (r + 2.4), y = -hy + Math.sin(a) * (r + 2.4);
      cx.fillStyle = '#C3D6DF'; cx.beginPath(); cx.ellipse(x, y + 1.2, 2.2, 1.6, 0, 0, Math.PI * 2); cx.fill();
    }
    cx.strokeStyle = '#C6D0D4'; cx.lineWidth = 2.2;
    cx.beginPath(); cx.moveTo(hx, -hy); cx.lineTo(hx + 22, 0); cx.moveTo(hx, -hy); cx.lineTo(hx + 34, 0); cx.stroke();
    cx.fillStyle = '#CBD3D6'; cx.beginPath(); cx.arc(hx, -hy, 3.4, 0, Math.PI * 2); cx.fill();
    box(cx, 40, 0, 70, 3, '#B7C0C2');
  },
  nt(cx) {
    // Stacked concrete terraces and two fly towers.
    const C = '#C4BFB5', D = '#8E8A82';
    box(cx, 0, 0, 124, 12, C); box(cx, 0, 10, 124, 2.4, D);
    box(cx, 10, 12, 102, 10, C); box(cx, 10, 20, 102, 2.2, D);
    box(cx, 22, 22, 76, 8, C); box(cx, 22, 28, 76, 2, D);
    box(cx, 30, 30, 30, 28, '#CEC9BF'); box(cx, 72, 30, 22, 18, '#CEC9BF');
    box(cx, 0, 0, 124, 9, '#B9B3A8'); windows(cx, 2, 0, 120, 9, '#F3D9A6', 6, 5);
    cx.fillStyle = INK; cx.font = '600 4px Inter, system-ui, sans-serif'; cx.textAlign = 'center';
    cx.fillText('NATIONAL', 45, -48); cx.fillText('THEATRE', 45, -43);
  },
  kcl(cx) {
    // A classical river front: long stone range, a portico, and a flag.
    box(cx, 0, 0, 144, 30, '#E8E0CF'); box(cx, 0, 0, 144, 9, '#D8CDB8'); box(cx, 0, 30, 144, 2, STONE_D);
    windows(cx, 2, 10, 140, 20, '#A59A86', 7, 8);
    for (let a = 0; a < 9; a++) { const x = 6 + a * 15; cx.fillStyle = '#C5B9A3'; cx.beginPath(); cx.arc(x + 4, -4, 3.4, Math.PI, 0); cx.fill(); }
    box(cx, 56, 9, 32, 25, '#EFE8DA'); for (let c = 58; c < 88; c += 6.4) box(cx, c, 9, 2, 22, '#D3C7B1');
    tri(cx, 54, 34, 72, 44, 90, 34, '#E8E0CF');
    box(cx, 71.5, 44, 1, 16, INK);
    cx.fillStyle = '#C97D7A'; cx.beginPath(); cx.moveTo(72.5, -60); cx.lineTo(82, -58); cx.lineTo(72.5, -55); cx.fill();
  },
  stpauls(cx) {
    box(cx, 8, 0, 88, 28, STONE); windows(cx, 10, 4, 84, 22, STONE_D, 6, 9);
    for (const x of [8, 78]) {
      box(cx, x, 28, 18, 24, STONE); box(cx, x + 3, 52, 12, 6, STONE_D);
      cx.fillStyle = '#B9B3A6'; cx.beginPath(); cx.ellipse(x + 9, -58, 6, 5, 0, Math.PI, 0); cx.fill(); box(cx, x + 8.4, 63, 1.2, 5, GOLD_D);
    }
    tri(cx, 30, 28, 52, 38, 74, 28, STONE_D);
    box(cx, 34, 30, 36, 18, STONE); for (let x = 36; x < 70; x += 4) box(cx, x, 31, 1.2, 15, STONE_D);
    cx.fillStyle = '#C8C3B8'; cx.beginPath(); cx.ellipse(52, -48, 20, 24, 0, Math.PI, 0); cx.fill();
    cx.strokeStyle = '#ACA699'; cx.lineWidth = 0.6;
    for (let k = -3; k <= 3; k++) { cx.beginPath(); cx.moveTo(52 + k * 6, -48); cx.quadraticCurveTo(52 + k * 4, -66, 52, -72); cx.stroke(); }
    box(cx, 49, 72, 6, 10, STONE); cx.fillStyle = GOLD; cx.beginPath(); cx.arc(52, -84, 1.8, 0, Math.PI * 2); cx.fill();
    box(cx, 51.5, 85, 1, 5, GOLD); box(cx, 50, 87.5, 4, 1, GOLD);
  },
  tate(cx) {
    const B = '#B08A73', BD = '#93705C';
    box(cx, 0, 0, 116, 38, B); for (let x = 6; x < 112; x += 9) box(cx, x, 6, 2.2, 28, BD);
    box(cx, 18, 38, 80, 6, '#EDE6D6');
    box(cx, 52, 38, 12, 58, B); for (let y = 44; y < 92; y += 6) box(cx, 52, y, 12, 0.8, BD);
    box(cx, 51, 92, 14, 6, '#F2EBDA');
  },
  millennium(cx) {
    const S = '#9EAAB0';
    box(cx, 0, 5, 156, 2.2, S);
    for (const x of [48, 108]) { box(cx, x - 1, 0, 2.2, 6, S); cx.strokeStyle = S; cx.lineWidth = 1.4; cx.beginPath(); cx.moveTo(x - 4, -11); cx.lineTo(x, -6); cx.lineTo(x + 4, -11); cx.stroke(); }
    cx.strokeStyle = '#B5BFC4'; cx.lineWidth = 0.7;
    cx.beginPath(); cx.moveTo(0, -8); cx.quadraticCurveTo(24, -6, 44, -11); cx.quadraticCurveTo(78, -7, 104, -11); cx.quadraticCurveTo(130, -6, 156, -8); cx.stroke();
  },
  globe(cx) {
    box(cx, 4, 0, 48, 20, '#F3EEE3');
    cx.fillStyle = '#7E6A55'; for (let x = 6; x < 52; x += 6) cx.fillRect(x, -20, 1, 20); cx.fillRect(4, -11, 48, 1);
    cx.fillStyle = '#BFA26B'; cx.beginPath(); cx.moveTo(1, -20); cx.lineTo(55, -20); cx.lineTo(49, -29); cx.lineTo(7, -29); cx.fill();
    box(cx, 27.5, 29, 0.9, 10, INK); cx.fillStyle = '#F3EEE3'; cx.fillRect(28.4, -39, 7, 4);
  },
  gherkin(cx) {
    cx.fillStyle = '#7F9CAB';
    cx.beginPath(); cx.moveTo(11, 0); cx.bezierCurveTo(4, -50, 6, -96, 25, -122); cx.bezierCurveTo(44, -96, 46, -50, 39, 0); cx.closePath(); cx.fill();
    cx.save(); cx.clip();
    cx.strokeStyle = '#A8C1CD'; cx.lineWidth = 1.6;
    for (let k = -8; k < 14; k++) { cx.beginPath(); cx.moveTo(0, -k * 12); cx.lineTo(50, -k * 12 - 30); cx.stroke(); }
    cx.restore();
  },
  shard(cx) {
    const g = cx.createLinearGradient(0, -180, 60, 0); g.addColorStop(0, '#DCE8EE'); g.addColorStop(1, GLASS);
    cx.fillStyle = g; cx.beginPath(); cx.moveTo(4, 0); cx.lineTo(27, -172); cx.lineTo(31, -180); cx.lineTo(33, -170); cx.lineTo(56, 0); cx.closePath(); cx.fill();
    cx.strokeStyle = GLASS_D; cx.lineWidth = 0.6;
    cx.beginPath(); cx.moveTo(30, 0); cx.lineTo(30, -176); cx.moveTo(16, 0); cx.lineTo(28, -150); cx.moveTo(44, 0); cx.lineTo(32, -150); cx.stroke();
  },
  tower(cx) {
    const W = '#EDE6D6', Wd = '#D2C8B4';
    box(cx, 0, 0, 96, 14, STONE_D); for (let x = 0; x < 96; x += 5) box(cx, x, 14, 3, 2.4, STONE_D);
    box(cx, 26, 14, 44, 38, W); windows(cx, 28, 16, 40, 34, Wd, 7, 10);
    for (const x of [24, 64]) { box(cx, x, 14, 8, 46, W); cx.fillStyle = '#8E949A'; cx.beginPath(); cx.ellipse(x + 4, -60, 4.6, 6, 0, Math.PI, 0); cx.fill(); box(cx, x + 3.6, 66, 0.8, 4, INK); }
    box(cx, 44, 52, 8, 8, W); cx.fillStyle = '#8E949A'; cx.beginPath(); cx.ellipse(48, -60, 4.4, 5, 0, Math.PI, 0); cx.fill();
  },
  towerbridge(cx) {
    const T = '#E8E1D0', B = '#7FA6BF';
    // side spans hang from chains, the road crosses low, the walkways high
    cx.strokeStyle = B; cx.lineWidth = 2;
    cx.beginPath(); cx.moveTo(0, -16); cx.quadraticCurveTo(40, -16, 60, -76); cx.moveTo(214, -16); cx.quadraticCurveTo(174, -16, 154, -76); cx.stroke();
    cx.lineWidth = 0.6; for (let x = 10; x < 56; x += 6) { cx.beginPath(); cx.moveTo(x, -14); cx.lineTo(x, -16 - Math.max(0, (x - 30) * 1.6)); cx.stroke(); cx.beginPath(); cx.moveTo(214 - x, -14); cx.lineTo(214 - x, -16 - Math.max(0, (x - 30) * 1.6)); cx.stroke(); }
    box(cx, 0, 12, 214, 3, B);
    box(cx, 74, 78, 66, 3, B); box(cx, 74, 86, 66, 3, B);
    for (let x = 76; x < 140; x += 5) { cx.strokeStyle = '#9DBDD0'; cx.lineWidth = 0.5; cx.beginPath(); cx.moveTo(x, -81); cx.lineTo(x + 5, -86); cx.stroke(); }
    for (const x of [50, 140]) {
      box(cx, x, 0, 24, 100, T); box(cx, x, 0, 3, 100, '#D3CAB5'); box(cx, x + 21, 0, 3, 100, '#D3CAB5');
      windows(cx, x + 4, 18, 16, 76, '#B7AE98', 5, 12);
      box(cx, x + 8, 22, 8, 18, '#9C9483');
      tri(cx, x - 1, 100, x + 12, 120, x + 25, 100, '#8E949A');
      for (const p of [x + 1, x + 23]) { box(cx, p - 1.5, 100, 3, 8, T); tri(cx, p - 2, 108, p, 116, p + 2, 108, '#8E949A'); }
      box(cx, x + 11.5, 120, 1, 6, GOLD_D);
    }
  },
  canary(cx) {
    const g = cx.createLinearGradient(0, -170, 0, 0); g.addColorStop(0, '#D7E1E6'); g.addColorStop(1, '#B4C3CB');
    box(cx, 8, 0, 34, 118, '#A9BCC6'); for (let y = 4; y < 116; y += 5) box(cx, 10, y, 30, 0.7, '#C5D3DA');
    cx.fillStyle = g; cx.fillRect(56, -150, 38, 150); for (let x = 59; x < 92; x += 4) box(cx, x, 2, 0.8, 146, '#A3B4BD');
    tri(cx, 56, 150, 75, 166, 94, 150, '#C9D3D8'); cx.fillStyle = '#F7E6B4'; cx.beginPath(); cx.arc(75, -158, 1.6, 0, Math.PI * 2); cx.fill();
    box(cx, 106, 0, 34, 118, '#B8C6CD'); box(cx, 106, 108, 34, 10, '#9FB1BA'); for (let y = 4; y < 106; y += 5) box(cx, 108, y, 30, 0.7, '#CFDBE0');
    box(cx, 0, 0, 156, 12, '#C2CDD2');
  },
  battersea(cx) {
    // The brick cathedral of power: a long hall, four corner towers, four pale chimneys.
    const BR = '#B98568', BR_D = '#9B6B52', CH = '#F1EBDD';
    box(cx, 14, 0, 122, 44, BR); for (let x = 22; x < 132; x += 9) box(cx, x, 6, 2.4, 32, BR_D);
    box(cx, 44, 0, 62, 10, GLASS_D);
    for (const x of [8, 44, 88, 124]) { box(cx, x, 0, 18, 58, BR); box(cx, x, 54, 18, 4, BR_D); box(cx, x + 5, 58, 8, 44, CH); box(cx, x + 5, 58, 2, 44, '#DDD5C4'); box(cx, x + 4, 58, 10, 3, '#DDD5C4'); }
  },
  lambeth(cx) {
    // Morton's Tower in red brick, the great hall, the old church tower beside it.
    const R = '#B5745F', R_D = '#955C4A';
    box(cx, 30, 0, 60, 24, STONE); tri(cx, 28, 24, 60, 38, 92, 24, SLATE); windows(cx, 34, 4, 52, 16, STONE_D, 7, 9);
    for (const x of [4, 22]) { box(cx, x, 0, 14, 44, R); for (let b = x; b < x + 14; b += 4) box(cx, b, 44, 2.4, 3, R_D); windows(cx, x + 2, 6, 10, 34, R_D, 4, 8); }
    box(cx, 18, 0, 4, 30, R_D); cx.fillStyle = '#5E4A42'; cx.beginPath(); cx.moveTo(18, 0); cx.lineTo(18, -10); cx.quadraticCurveTo(20, -14, 22, -10); cx.lineTo(22, 0); cx.fill();
    box(cx, 94, 0, 14, 50, STONE_D); pinnacles(cx, 95, 50, 12, 4, 5, STONE_DD); windows(cx, 97, 30, 8, 14, STONE_DD, 4, 7);
  },
  waterloo(cx) {
    // The Victory Arch on its steps, and the long glazed train shed behind.
    box(cx, 0, 0, 150, 30, '#C9C2B6');
    cx.fillStyle = GLASS; for (let i = 0; i < 5; i++) { cx.beginPath(); cx.ellipse(15 + i * 30, -30, 15, 10, 0, Math.PI, 0); cx.fill(); }
    cx.strokeStyle = GLASS_D; cx.lineWidth = 0.6; for (let i = 0; i < 5; i++) { cx.beginPath(); cx.ellipse(15 + i * 30, -30, 15, 10, 0, Math.PI, 0); cx.stroke(); }
    windows(cx, 4, 6, 142, 18, '#A9A295', 7, 9);
    box(cx, 52, 0, 46, 50, STONE); box(cx, 48, 50, 54, 4, STONE_D); box(cx, 60, 54, 30, 8, STONE); tri(cx, 62, 62, 75, 70, 88, 62, STONE_D);
    cx.fillStyle = '#6E7A80'; cx.beginPath(); cx.moveTo(64, 0); cx.lineTo(64, -26); cx.quadraticCurveTo(75, -42, 86, -26); cx.lineTo(86, 0); cx.fill();
    box(cx, 44, 0, 62, 4, STONE_DD); cx.fillStyle = '#FBF7EC'; cx.beginPath(); cx.arc(75, -45, 3, 0, Math.PI * 2); cx.fill();
  },
  festival(cx) {
    // A pale box on thin legs with a gently curved roof and a long glass front.
    box(cx, 6, 0, 108, 8, '#8FA1AA'); box(cx, 0, 8, 120, 34, '#EDE8DF'); box(cx, 8, 14, 104, 18, GLASS); for (let x = 12; x < 112; x += 8) box(cx, x, 14, 0.8, 18, GLASS_D);
    cx.fillStyle = '#B9C7B9'; cx.beginPath(); cx.moveTo(0, -42); cx.quadraticCurveTo(60, -58, 120, -42); cx.closePath(); cx.fill();
    box(cx, 0, 40, 120, 2, '#CFC8BC');
  },
  trafalgar(cx) {
    // The National Gallery's portico and dome, the column with Nelson on top, a lion, a fountain.
    box(cx, 0, 0, 170, 26, STONE); windows(cx, 6, 6, 158, 14, STONE_D, 8, 9);
    box(cx, 64, 0, 42, 30, STONE); for (let x = 67; x < 104; x += 5) box(cx, x, 2, 1.6, 26, STONE_D); tri(cx, 62, 30, 85, 40, 108, 30, STONE_D);
    cx.fillStyle = '#C8C3B8'; cx.beginPath(); cx.ellipse(85, -42, 9, 10, 0, Math.PI, 0); cx.fill(); box(cx, 84.400, 52, 1.2, 4, STONE_DD);
    for (const x of [14, 150]) { cx.fillStyle = '#C8C3B8'; cx.beginPath(); cx.ellipse(x, -28, 5, 6, 0, Math.PI, 0); cx.fill(); box(cx, x - 5, 26, 10, 2, STONE_D); }
    box(cx, 120, 0, 12, 8, STONE_DD); box(cx, 124, 8, 4, 70, '#D5CDBF'); box(cx, 122, 78, 8, 3, STONE_DD); box(cx, 125, 81, 2, 7, INK);
    cx.fillStyle = INK; cx.beginPath(); cx.ellipse(112, -4, 6, 3, 0, 0, Math.PI * 2); cx.fill(); cx.beginPath(); cx.arc(117, -7, 2.6, 0, Math.PI * 2); cx.fill();
    cx.fillStyle = GLASS; cx.beginPath(); cx.ellipse(40, -2, 14, 3, 0, 0, Math.PI * 2); cx.fill(); box(cx, 39.400, 2, 1.2, 8, '#DCE8EE');
  },
  needle(cx) {
    // The obelisk on its plinth between two bronze sphinxes.
    box(cx, 22, 0, 16, 8, STONE_D); cx.fillStyle = '#D9A9A0'; cx.beginPath(); cx.moveTo(26, -8); cx.lineTo(28, -66); cx.lineTo(30, -72); cx.lineTo(32, -66); cx.lineTo(34, -8); cx.closePath(); cx.fill();
    cx.fillStyle = '#C58F87'; cx.beginPath(); cx.moveTo(30, -72); cx.lineTo(32, -66); cx.lineTo(34, -8); cx.lineTo(30, -8); cx.closePath(); cx.fill();
    for (const [x, d] of [[4, 1], [56, -1]]) { box(cx, d > 0 ? x : x - 14, 0, 14, 4, STONE_DD); cx.fillStyle = '#4E5D63'; cx.beginPath(); cx.ellipse(d > 0 ? x + 7 : x - 7, -6, 6, 2.6, 0, 0, Math.PI * 2); cx.fill(); cx.beginPath(); cx.arc(d > 0 ? x + 12 : x - 12, -9, 2.4, 0, Math.PI * 2); cx.fill(); }
  },
  somerset(cx) {
    // The long river front on its arcade, a small green dome in the middle.
    box(cx, 0, 0, 170, 12, STONE_D); cx.fillStyle = '#8F8676'; for (let x = 6; x < 166; x += 12) { cx.beginPath(); cx.moveTo(x, 0); cx.lineTo(x, -6); cx.quadraticCurveTo(x + 3.5, -10, x + 7, -6); cx.lineTo(x + 7, 0); cx.fill(); }
    box(cx, 4, 12, 162, 24, STONE); windows(cx, 8, 15, 154, 18, STONE_D, 6, 8); box(cx, 2, 36, 166, 2, STONE_D);
    for (const x of [4, 146]) { box(cx, x, 36, 20, 6, STONE); tri(cx, x, 42, x + 10, 47, x + 20, 42, STONE_D); }
    box(cx, 70, 36, 30, 8, STONE); tri(cx, 68, 44, 85, 51, 102, 44, STONE_D);
    cx.fillStyle = '#9DB7A8'; cx.beginPath(); cx.ellipse(85, -51, 8, 9, 0, Math.PI, 0); cx.fill(); box(cx, 84.400, 60, 1.2, 4, STONE_DD);
  },
  oxo(cx) {
    // A brick wharf with its slim Art Deco tower; a circle, a cross, a circle for windows.
    const B = '#C7A58C', B_D = '#A9866E';
    box(cx, 0, 0, 90, 30, B); windows(cx, 4, 4, 82, 22, B_D, 7, 8); box(cx, 0, 28, 90, 2, B_D);
    box(cx, 36, 30, 18, 46, B); box(cx, 38, 76, 14, 6, B_D); tri(cx, 40, 82, 45, 92, 50, 82, '#8FB0A0');
    cx.strokeStyle = '#FBF2DC'; cx.lineWidth = 1.6;
    cx.beginPath(); cx.arc(45, -68, 4, 0, Math.PI * 2); cx.stroke(); cx.beginPath(); cx.arc(45, -44, 4, 0, Math.PI * 2); cx.stroke();
    cx.beginPath(); cx.moveTo(41, -60); cx.lineTo(49, -52); cx.moveTo(49, -60); cx.lineTo(41, -52); cx.stroke();
  },
  belfast(cx) {
    // The grey cruiser at her mooring: long hull, bridge, two funnels, two masts, gun turrets.
    const G = '#9AA6AD', G_D = '#7B8890', G_L = '#B7C1C6';
    cx.fillStyle = G; cx.beginPath(); cx.moveTo(0, -10); cx.lineTo(150, -12); cx.lineTo(140, 0); cx.lineTo(8, 0); cx.closePath(); cx.fill();
    box(cx, 8, 0, 132, 2, '#6B5A5A'); box(cx, 44, 10, 62, 8, G_L); box(cx, 52, 18, 22, 10, G_L); box(cx, 54, 28, 14, 5, G);
    for (const x of [78, 94]) { box(cx, x, 18, 8, 16, G_D); box(cx, x, 32, 8, 2, INK); }
    for (const x of [62, 108]) { box(cx, x, 18, 1, 40, INK); box(cx, x - 5, 46, 11, 0.8, INK); }
    for (const x of [22, 34, 114, 126]) { box(cx, x, 10, 9, 5, G_D); box(cx, x < 60 ? x - 9 : x + 9, 12.500, 9, 1.2, G_D); }
    tri(cx, 62.500, 58, 70, 55, 62.500, 52, '#C8605C');
  },
  cuttysark(cx) {
    // The clipper in her dry dock: a dark hull over a glass skirt, three masts and their yards.
    box(cx, 14, 0, 92, 8, GLASS); for (let x = 18; x < 104; x += 6) box(cx, x, 0, 0.7, 8, GLASS_D);
    cx.fillStyle = '#3F4A4E'; cx.beginPath(); cx.moveTo(4, -20); cx.quadraticCurveTo(10, -8, 22, -8); cx.lineTo(100, -8); cx.quadraticCurveTo(112, -10, 118, -22); cx.lineTo(4, -20); cx.fill();
    box(cx, 8, 19, 106, 1.2, GOLD);
    cx.strokeStyle = '#5A4A40'; cx.lineWidth = 1.2; for (const [x, h] of [[30, 76], [58, 88], [86, 72]]) { cx.beginPath(); cx.moveTo(x, -20); cx.lineTo(x, -h - 20); cx.stroke(); cx.lineWidth = 0.9; for (let y = 22; y < h; y += 18) { const w = 15 - y * 0.08; cx.beginPath(); cx.moveTo(x - w, -y - 20); cx.lineTo(x + w, -y - 20); cx.stroke(); } cx.lineWidth = 1.2; }
    cx.lineWidth = 0.4; cx.beginPath(); cx.moveTo(118, -22); cx.lineTo(86, -92); cx.moveTo(4, -20); cx.lineTo(30, -96); cx.stroke();
  },
  navalcollege(cx) {
    // Two matching courts with colonnades and Wren's twin domes, the Queen's House small and white between.
    for (const x0 of [0, 112]) {
      box(cx, x0, 0, 78, 26, STONE); for (let x = x0 + 3; x < x0 + 76; x += 5) box(cx, x, 2, 1.5, 20, STONE_D); box(cx, x0 - 1, 26, 80, 2.5, STONE_D);
      const d = x0 === 0 ? x0 + 62 : x0 + 16;
      box(cx, d - 9, 28, 18, 16, STONE); for (let x = d - 8; x < d + 8; x += 3) box(cx, x, 29, 1, 14, STONE_D); box(cx, d - 10, 44, 20, 2, STONE_D);
      cx.fillStyle = '#B9B3A6'; cx.beginPath(); cx.ellipse(d, -46, 9, 12, 0, Math.PI, 0); cx.fill(); box(cx, d - 1.500, 58, 3, 5, STONE); box(cx, d - 0.500, 63, 1, 5, GOLD_D);
    }
    box(cx, 84, 0, 22, 14, '#F4F0E8'); windows(cx, 86, 3, 18, 9, STONE_D, 4, 6); box(cx, 83, 14, 24, 1.5, STONE_D);
  },
  observatory(cx) {
    // On its hill: Flamsteed House in brick with the red time ball, and the onion dome of the great telescope.
    cx.fillStyle = '#A9C3A0'; cx.beginPath(); cx.moveTo(0, 0); cx.quadraticCurveTo(55, -44, 110, 0); cx.closePath(); cx.fill();
    for (const x of [8, 24, 92]) { cx.fillStyle = '#8FB08A'; cx.beginPath(); cx.arc(x, -10 - (x % 7), 7, 0, Math.PI * 2); cx.fill(); }
    const R = '#B5745F';
    box(cx, 34, 20, 26, 22, R); windows(cx, 37, 24, 20, 14, '#F1EAE0', 5, 7); box(cx, 33, 42, 28, 2, STONE);
    for (const x of [34, 56]) { box(cx, x, 44, 4, 8, R); cx.fillStyle = SLATE; cx.beginPath(); cx.ellipse(x + 2, -52, 3, 3.5, 0, Math.PI, 0); cx.fill(); }
    box(cx, 57.500, 55, 1, 12, INK); cx.fillStyle = '#C8605C'; cx.beginPath(); cx.arc(58, -64, 3, 0, Math.PI * 2); cx.fill();
    box(cx, 66, 18, 16, 16, R); cx.fillStyle = '#D9D4C8'; cx.beginPath(); cx.moveTo(64, -34); cx.quadraticCurveTo(62, -48, 74, -54); cx.quadraticCurveTo(86, -48, 84, -34); cx.closePath(); cx.fill();
    box(cx, 73.300, 34, 1.4, 19, '#B9B3A6');
  },
  o2(cx) {
    // The great white tent and its twelve yellow masts leaning outwards.
    cx.fillStyle = '#F3F0E8'; cx.beginPath(); cx.moveTo(4, 0); cx.quadraticCurveTo(20, -40, 95, -44); cx.quadraticCurveTo(170, -40, 186, 0); cx.closePath(); cx.fill();
    cx.strokeStyle = '#D9D4C8'; cx.lineWidth = 0.6; for (let i = 1; i < 10; i++) { const x = 4 + i * 18.200; cx.beginPath(); cx.moveTo(x, 0); cx.quadraticCurveTo(95 + (x - 95) * 0.6, -36, 95, -44); cx.stroke(); }
    cx.strokeStyle = '#E3B93C'; cx.lineWidth = 1.6;
    for (let i = 0; i < 12; i++) { const u = (i + 0.5) / 12, x = 14 + u * 162, lean = (u - 0.5) * 26, yb = 22 + Math.sin(u * Math.PI) * 16; cx.beginPath(); cx.moveTo(x, -yb); cx.lineTo(x + lean, -yb - 34); cx.stroke(); }
    box(cx, 0, 0, 190, 3, '#C9D3D8');
  },
  barrier(cx) {
    // A row of shining steel shells across the river, each on its pier.
    box(cx, 0, 0, 200, 3, '#9DB5C2');
    for (let i = 0; i < 6; i++) {
      const x = 10 + i * 33;
      box(cx, x + 3, 0, 14, 9, '#B9B1A4');
      const g = cx.createLinearGradient(x, 0, x + 22, 0); g.addColorStop(0, '#EEF2F3'); g.addColorStop(0.55, '#C9D3D8'); g.addColorStop(1, '#93A3AC');
      cx.fillStyle = g; cx.beginPath(); cx.moveTo(x, -9); cx.quadraticCurveTo(x + 2, -34, x + 16, -38); cx.quadraticCurveTo(x + 24, -24, x + 22, -9); cx.closePath(); cx.fill();
      box(cx, x + 6, 9, 9, 3, '#E3B93C');
    }
  },
};

export function drawLandmark(cx, id, x, base, k, t) {
  const f = ART[id]; if (!f) return;
  cx.save(); cx.translate(x, base); cx.scale(k, k); f(cx, t); cx.restore();
}

// The ordinary city between landmarks: a seeded run of low buildings and the
// trees along the far embankment, the same every lap.
function seeded(n) { let s = n * 9301 + 49297; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); }
const CITY = ['#D9D2C7', '#CFC9C0', '#D6D9D4', '#C9D2D3', '#DCCFC6', '#CDD4CC'];
export function makeFiller(seed, width) {
  const r = seeded(seed + 1), out = [];
  let x = 6;
  while (x < width - 20) {
    const w = 14 + r() * 22, h = 12 + r() * 34;
    out.push({ kind: 'b', x, w, h, col: CITY[Math.floor(r() * CITY.length)], roof: r() < 0.25 });
    x += w + 2 + r() * 8;
  }
  for (let t = 8 + r() * 20; t < width - 8; t += 16 + r() * 22) out.push({ kind: 't', x: t, r: 5 + r() * 3 });
  return out;
}
export function drawFiller(cx, items, x0, base, k) {
  cx.save(); cx.translate(x0, base); cx.scale(k, k);
  for (const b of items) if (b.kind === 'b') {
    box(cx, b.x, 0, b.w, b.h, b.col); windows(cx, b.x, 2, b.w, b.h - 2, 'rgba(120,128,130,.35)', 5, 7);
    if (b.roof) tri(cx, b.x, b.h, b.x + b.w / 2, b.h + 7, b.x + b.w, b.h, '#B9B4AC');
  }
  for (const t of items) if (t.kind === 't') {
    cx.fillStyle = '#A9BC98'; cx.beginPath(); cx.arc(t.x, -t.r - 2, t.r, 0, Math.PI * 2); cx.arc(t.x + t.r * 0.8, -t.r, t.r * 0.8, 0, Math.PI * 2); cx.fill();
  }
  cx.restore();
}

// Lit windows for the night: a seeded share of each building's windows, warm.
export function drawFillerLights(cx, items, x0, base, k, a) {
  cx.save(); cx.translate(x0, base); cx.scale(k, k);
  cx.fillStyle = `rgba(255,214,140,${(0.9 * a).toFixed(2)})`;
  items.forEach((b, n) => {
    if (b.kind !== 'b') return;
    let i = 0;
    for (let r = 5; r < b.h - 3; r += 7) for (let c = b.x + 2; c < b.x + b.w - 2; c += 5) if ((i++ * 7 + n * 3) % 5 < 2) cx.fillRect(c, -r - 2, 1.6, 2.4);
  });
  cx.restore();
}

// Boats on the river: a river bus and a sightseeing boat.
export function drawBoat(cx, kind, x, y, dir) {
  cx.save(); cx.translate(x, y); cx.scale(dir, 1);
  if (kind === 'clipper') {
    cx.fillStyle = '#34474A'; cx.beginPath(); cx.moveTo(-26, 0); cx.lineTo(24, 0); cx.lineTo(30, -6); cx.lineTo(-28, -6); cx.closePath(); cx.fill();
    cx.fillStyle = '#F4F2EE'; cx.fillRect(-20, -12, 38, 6); cx.fillStyle = '#4D7B90'; cx.fillRect(-18, -10.5, 34, 2.2);
    cx.fillStyle = '#F4F2EE'; cx.fillRect(-6, -15, 12, 3);
  } else {
    cx.fillStyle = '#F2EFE9'; cx.beginPath(); cx.moveTo(-22, 0); cx.lineTo(20, 0); cx.lineTo(25, -5); cx.lineTo(-24, -5); cx.closePath(); cx.fill();
    cx.fillStyle = '#C9DCE3'; cx.fillRect(-18, -10, 34, 5); cx.fillStyle = '#E8B8B0'; cx.fillRect(-19, -12, 36, 2);
  }
  cx.fillStyle = 'rgba(255,255,255,.55)'; cx.fillRect(-30 * dir, -1, 10, 1);
  cx.restore();
}
