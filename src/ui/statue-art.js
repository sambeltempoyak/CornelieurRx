// The thirty statues, drawn in code: one small SVG each (120 x 150, ground at y 140),
// lit from the right like everything else. The jog turns each into a picture once and
// slides the picture; the shelf shows the same drawing, or only its outline until found.
const G = 140;
const MAT = { // dark, middle, light
  bz: ['#27302B', '#55665A', '#A3B79E'],   // weathered bronze
  bk: ['#1E2024', '#3D4148', '#7C838E'],   // black iron, dark bronze
  gd: ['#9A6A1C', '#E2B043', '#FFEFB0'],   // gilding
  st: ['#93877A', '#CDC2B2', '#F3EBDD'],   // Portland stone
  mb: ['#B5AFC6', '#E9E5EE', '#FFFFFF'],   // white marble
  gr: ['#64606C', '#98929C', '#C6C0C8'],   // grey granite
  pk: ['#8E6660', '#C49A8E', '#E8C8BA'],   // red granite
  al: ['#788288', '#BFC8CC', '#F4F7F8'],   // aluminium
  sl: ['#363B48', '#5E6574', '#8E96A6'],   // slate
};
const f = k => `url(#m-${k})`;
const defs = used => `<defs>${used.map(k => `<linearGradient id="m-${k}" x1="0" x2="1"><stop offset="0" stop-color="${MAT[k][0]}"/><stop offset=".55" stop-color="${MAT[k][1]}"/><stop offset="1" stop-color="${MAT[k][2]}"/></linearGradient>`).join('')}<radialGradient id="m-sh"><stop offset="0" stop-color="#4A2F6A" stop-opacity=".5"/><stop offset=".6" stop-color="#8A4A6A" stop-opacity=".22"/><stop offset="1" stop-color="#E08A5A" stop-opacity="0"/></radialGradient><radialGradient id="m-glow"><stop offset="0" stop-color="#FFE9A8" stop-opacity=".9"/><stop offset="1" stop-color="#FFE9A8" stop-opacity="0"/></radialGradient></defs>`;
const sh = (x, w) => `<ellipse cx="${x - w * 0.18}" cy="${G + 1}" rx="${w * 0.72}" ry="${Math.max(3, w * 0.07)}" fill="url(#m-sh)"/>`;
const r = (x, y, w, h, k, rx = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f(k)}"/>`;
const line = (x, y, w, c = 'rgba(40,24,60,.22)') => `<rect x="${x}" y="${y}" width="${w}" height=".8" fill="${c}"/>`;
// A plinth standing on the ground, centred on x: a step, a shaft, a cap. Returns [svg, top y].
function plinth(x, w, h, k = 'st', o = {}) {
  const step = o.step ?? 4, cap = o.cap ?? 3.5, top = G - h;
  let s = sh(x, w + 14);
  if (step) s += r(x - w / 2 - 4, G - step, w + 8, step, k, 0.6);
  s += r(x - w / 2, top + cap, w, h - cap - step, k) + r(x - w / 2 - 2.5, top, w + 5, cap, k, 0.6) + line(x - w / 2, top + cap, w);
  if (o.plate) s += `<rect x="${x - w * 0.3}" y="${top + cap + (h - cap - step) * 0.3}" width="${w * 0.6}" height="${Math.min(9, h * 0.2)}" rx=".6" fill="rgba(40,24,60,.16)"/>`;
  return [s, top];
}
// A standing figure 100 units tall, feet at (x, y), scaled to h. Arms: [elbow x, elbow y, hand x, hand y] from the body's middle.
function fig(x, y, h, o = {}) {
  const k = o.k || 'bz', [d, m, l] = MAT[k], st = o.stride || 0, hx = o.hx || 0, hy = o.hy || 0;
  const arm = (a, side, col) => a === null ? '' : (([ex, ey, px, py]) => `<path d="M${side * 12} -77L${ex} ${ey}L${px} ${py}" fill="none" stroke="${col}" stroke-width="${o.aw || 6.4}" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${px}" cy="${py}" r="3.3" fill="${l}"/>`)(a || [side * 15, -61, side * 14, -45]);
  let s = `<g transform="translate(${x} ${y}) rotate(${o.lean || 0}) scale(${h / 100})">`;
  s += arm(o.al, -1, d);
  const body = o.kind || 'legs';
  if (body === 'legs' || body === 'coat') {
    s += `<path d="M-10 -52L-1 -52L${-1.5 - st} -2L${-9 - st} -2Z" fill="${d}"/><path d="M0 -52L10 -52L${9.5 + st} -2L${2 + st} -2Z" fill="${f(k)}"/>`;
    s += `<ellipse cx="${-4 - st + 2}" cy="-1.5" rx="6" ry="2.4" fill="${d}"/><ellipse cx="${7 + st + 2}" cy="-1.500" rx="6" ry="2.4" fill="${m}"/>`;
  }
  if (body === 'legs') s += `<path d="M-13 -80Q0 -86 13 -80L10.500 -49L-10.500 -49Z" fill="${f(k)}"/>`;
  if (body === 'coat') s += `<path d="M-13 -80Q0 -86 13 -80L12 -52L${16 + (o.flare || 0)} -22L${-16 - (o.back || 0)} -22L-12 -52Z" fill="${f(k)}"/><path d="M1 -78L2.500 -22" stroke="${d}" stroke-width=".9" opacity=".5"/>`;
  if (body === 'dress') s += `<path d="M-12.500 -80Q0 -86 12.500 -80L9 -58Q17 -28 ${21 + (o.flare || 0)} 0L${-21 - (o.back || 0)} 0Q-17 -28 -9 -58Z" fill="${f(k)}"/><path d="M-4 -52Q-7 -24 -9 0M5 -52Q8 -26 11 0" stroke="${d}" stroke-width=".9" fill="none" opacity=".45"/>`;
  if (body === 'robe') s += `<path d="M-13.500 -80Q0 -86 13.500 -80L${19 + (o.flare || 0)} 0L${-19 - (o.back || 0)} 0Z" fill="${f(k)}"/><path d="M-5 -74Q-8 -34 -10 0M4 -74Q7 -36 9 0" stroke="${d}" stroke-width=".9" fill="none" opacity=".45"/>`;
  s += `<rect x="${-3 + hx * 0.5}" y="-86" width="6" height="7" fill="${m}"/>`;
  s += o.hair ? `<ellipse cx="${hx - 1.2}" cy="${-91.500 + hy}" rx="${o.hair}" ry="${o.hair * 1.05}" fill="${d}"/>` : '';
  s += `<ellipse cx="${hx}" cy="${-91.500 + hy}" rx="6.800" ry="8" fill="${f(k)}"/>`;
  s += (o.extra || '') + arm(o.ar, 1, m) + (o.over || '') + '</g>';
  return s;
}
// A seated figure: the seat is at (x, y), she or he faces `dir` (1 right, -1 left). 100 units = standing height.
function sit(x, y, h, o = {}) {
  const k = o.k || 'bz', [d, m, l] = MAT[k], dir = o.dir || 1, hx = (o.hx || 0);
  const arm = (a, col) => a ? `<path d="M${a[0]} -30L${a[1]} ${a[2]}L${a[3]} ${a[4]}" fill="none" stroke="${col}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${a[3]}" cy="${a[4]}" r="3.200" fill="${l}"/>` : '';
  let s = `<g transform="translate(${x} ${y}) scale(${dir * h / 100} ${h / 100})">`;
  s += arm(o.al, d);
  s += o.gown ? `<path d="M-9 -3L22 -5Q30 -2 30 8L32 28L8 28L6 6L-9 6Z" fill="${f(k)}"/>` : `<path d="M-4 0L22 -1L24 27" fill="none" stroke="${d}" stroke-width="8.500" stroke-linecap="round" stroke-linejoin="round"/><path d="M-2 0L19 0L20 27" fill="none" stroke="${m}" stroke-width="8.500" stroke-linecap="round" stroke-linejoin="round" transform="translate(3 0)"/><ellipse cx="27" cy="27.500" rx="6" ry="2.400" fill="${d}"/>`;
  s += `<path d="M-10 4Q-12 -18 ${-9 + (o.bend || 0)} -33Q${o.bend || 0} -38 ${10 + (o.bend || 0)} -33L9 4Z" fill="${f(k)}"/>`;
  s += `<rect x="${-3 + (o.bend || 0) + hx * 0.4}" y="-40" width="6" height="7" fill="${m}"/>`;
  s += o.hair ? `<ellipse cx="${(o.bend || 0) + hx - 1}" cy="-45" rx="${o.hair}" ry="${o.hair}" fill="${d}"/>` : '';
  s += `<ellipse cx="${(o.bend || 0) + hx}" cy="-45" rx="6.800" ry="8" fill="${f(k)}"/>`;
  s += (o.extra || '') + arm(o.ar, m) + '</g>';
  return s;
}
// A horse in profile, facing right, hind feet at (x, y); `rear` tips it up on its hind legs.
function horse(x, y, sc, o = {}) {
  const k = o.k || 'bz', [d, m] = MAT[k], up = o.rear || 0;
  const leg = (p, col) => `<path d="${p}" fill="none" stroke="${col}" stroke-width="3.600" stroke-linecap="round" stroke-linejoin="round"/>`;
  return `<g transform="translate(${x} ${y}) scale(${sc}) rotate(${-up} 6 0)">
    ${leg('M9 -30L5 -15L8 0', d)}${leg(up ? 'M38 -30L46 -24L43 -15' : 'M36 -30L38 -15L36 0', d)}
    <path d="M2 -34Q-4 -30 -5 -12" fill="none" stroke="${d}" stroke-width="3" stroke-linecap="round"/>
    <path d="M3 -38Q4 -46 16 -45L36 -45Q41 -52 46 -62L54 -66L57 -60L64 -52L61 -48L54 -53Q51 -44 46 -34Q44 -27 34 -27L12 -27Q3 -28 3 -38Z" fill="${f(k)}"/>
    <path d="M45 -62Q39 -54 36 -45" fill="none" stroke="${d}" stroke-width="2.600" stroke-linecap="round"/><path d="M52 -66L53 -71L56 -66Z" fill="${m}"/>
    ${leg('M13 -29L11 -14L14 0', m)}${leg(up ? 'M42 -30L52 -27L50 -17' : 'M41 -29L45 -17L50 -8', m)}</g>`;
}
// A lion: lying down (couchant) or standing, facing right, base at (x, y).
function lion(x, y, sc, k = 'bz', stand = false) {
  const [d, m] = MAT[k];
  if (stand) return `<g transform="translate(${x} ${y}) scale(${sc})"><path d="M-22 -22Q-34 -24 -31 -8" fill="none" stroke="${m}" stroke-width="2.200" stroke-linecap="round"/><circle cx="-31" cy="-7" r="2.200" fill="${d}"/>
    <path d="M-18 -20L-19 0M-10 -18L-9 0M9 -18L8 0M16 -20L18 0" stroke="${d}" stroke-width="4.600" stroke-linecap="round" fill="none"/>
    <path d="M-24 -22Q-24 -32 -10 -31L12 -32Q20 -30 20 -20Q14 -14 0 -16L-14 -15Q-24 -15 -24 -22Z" fill="${f(k)}"/>
    <circle cx="17" cy="-31" r="8.200" fill="${d}"/><ellipse cx="20.500" cy="-32" rx="5" ry="5" fill="${f(k)}"/><path d="M24 -32L27.500 -30.500L24 -29Z" fill="${m}"/><circle cx="21.500" cy="-33.500" r=".7" fill="${d}"/></g>`;
  return `<g transform="translate(${x} ${y}) scale(${sc})"><path d="M-24 -6Q-34 -10 -30 -2" fill="none" stroke="${m}" stroke-width="2" stroke-linecap="round"/>
    <path d="M-26 0Q-28 -15 -14 -16L10 -17Q16 -10 14 0Z" fill="${f(k)}"/><ellipse cx="-17" cy="-7" rx="9" ry="7.500" fill="${m}" opacity=".55"/>
    <rect x="8" y="-5" width="24" height="5" rx="2.500" fill="${f(k)}"/>
    <circle cx="13" cy="-19" r="10.500" fill="${d}"/><ellipse cx="17" cy="-20" rx="6.500" ry="6.200" fill="${f(k)}"/><path d="M21 -19L25 -17.500L21 -15.500Z" fill="${m}"/><circle cx="18.500" cy="-22" r=".8" fill="${d}"/></g>`;
}
const wing = (x, y, sc, k, dir = 1) => `<path transform="translate(${x} ${y}) scale(${dir * sc} ${sc})" d="M0 0Q-6 -16 -22 -20Q-14 -12 -16 -6Q-10 -6 -8 0Q-4 2 0 0Z" fill="${f(k)}"/>`;

const A = {
  nightingale() { const [p, t] = plinth(60, 27, 70, 'pk', { plate: 1 });
    return [['pk', 'bz'], p + fig(60, t, 52, { kind: 'dress', hair: 8.2, al: [-14, -62, -9, -46], ar: [16, -64, 21, -74],
      over: '<circle cx="23" cy="-80" r="13" fill="url(#m-glow)"/><path d="M19 -76h8l-1.500 -5h-5z" fill="#E2B043"/><circle cx="23" cy="-83" r="1.800" fill="#FFF3C4"/>' })]; },
  hodge() { const [p, t] = plinth(60, 30, 56, 'st', { plate: 1 }); const [d, m] = MAT.bz;
    return [['st', 'bz'], p + `<path d="M40 ${t}L80 ${t}L78 ${t - 7}L42 ${t - 7}Z" fill="${f('bz')}"/><path d="M42 ${t - 7}L78 ${t - 7}L76 ${t - 9.500}L44 ${t - 9.500}Z" fill="${m}"/>${line(42, t - 3.5, 36, 'rgba(20,30,24,.4)')}
      <path d="M50 ${t - 9}Q44 ${t - 30} 54 ${t - 36}L62 ${t - 36}Q70 ${t - 24} 67 ${t - 9}Z" fill="${f('bz')}"/><path d="M66 ${t - 11}Q78 ${t - 10} 76 ${t - 19}" fill="none" stroke="${m}" stroke-width="2.600" stroke-linecap="round"/>
      <circle cx="58" cy="${t - 41}" r="7.500" fill="${f('bz')}"/><path d="M52 ${t - 45}L52.500 ${t - 53}L57 ${t - 47.500}ZM64 ${t - 45}L64 ${t - 53}L59.500 ${t - 47.500}Z" fill="${m}"/><circle cx="55.500" cy="${t - 42}" r=".9" fill="#E9D58A"/><circle cx="61" cy="${t - 42}" r=".9" fill="#E9D58A"/>
      <ellipse cx="45.500" cy="${t - 11}" rx="3.400" ry="1.700" fill="${MAT.bz[2]}"/><ellipse cx="73" cy="${t - 11}" rx="3" ry="1.500" fill="${MAT.bz[2]}"/>`]; },
  eros() { const [, m] = MAT.bz;
    return [['bz', 'al', 'st'], sh(60, 76) + r(22, G - 5, 76, 5, 'st', 1) + r(27, G - 9, 66, 4, 'st', 1) +
      `<path d="M32 ${G - 9}L36 ${G - 30}L84 ${G - 30}L88 ${G - 9}Z" fill="${f('bz')}"/><path d="M30 ${G - 30}L90 ${G - 30}L86 ${G - 35}L34 ${G - 35}Z" fill="${m}"/>
      <path d="M44 ${G - 35}Q46 ${G - 50} 54 ${G - 56}L66 ${G - 56}Q74 ${G - 50} 76 ${G - 35}Z" fill="${f('bz')}"/><path d="M40 ${G - 56}L80 ${G - 56}L76 ${G - 61}L44 ${G - 61}Z" fill="${m}"/>
      <path d="M53 ${G - 61}L55 ${G - 80}L65 ${G - 80}L67 ${G - 61}Z" fill="${f('bz')}"/><ellipse cx="60" cy="${G - 81}" rx="9" ry="2.600" fill="${m}"/>
      <g transform="translate(60 ${G - 82}) rotate(14)">${wing(-2, -27, 0.95, 'al')}
      <path d="M0 0L2 -17" stroke="${MAT.al[1]}" stroke-width="3.400" stroke-linecap="round"/><path d="M2 -17L-12 -11" stroke="${MAT.al[0]}" stroke-width="3.200" stroke-linecap="round"/>
      <path d="M-2 -17Q0 -32 6 -34L9 -30Q7 -22 6 -16Z" fill="${f('al')}"/><circle cx="9" cy="-38" r="3.800" fill="${f('al')}"/>
      <path d="M6 -30L17 -33M6 -29L15 -24" stroke="${MAT.al[1]}" stroke-width="2.400" stroke-linecap="round"/><path d="M20 -42Q27 -32 19 -21" fill="none" stroke="${MAT.al[2]}" stroke-width="1.300"/><path d="M20 -42L19 -21" stroke="${MAT.al[1]}" stroke-width=".5"/></g>`]; },
  paddington() { const [p, t] = plinth(60, 44, 20, 'st', { plate: 1 }); const [d, m, l] = MAT.bz;
    return [['st', 'bz'], p + `<rect x="40" y="${t - 20}" width="34" height="20" rx="2" fill="${f('bz')}"/><path d="M52 ${t - 20}v-3h10v3" fill="none" stroke="${m}" stroke-width="1.600"/><rect x="45" y="${t - 20}" width="2.200" height="20" fill="${d}" opacity=".5"/><rect x="67" y="${t - 20}" width="2.200" height="20" fill="${d}" opacity=".5"/>
      <path d="M44 ${t - 20}Q40 ${t - 50} 56 ${t - 54}Q72 ${t - 50} 70 ${t - 20}Z" fill="${f('bz')}"/><path d="M48 ${t - 22}L47 ${t - 8}M66 ${t - 22}L68 ${t - 8}" stroke="${m}" stroke-width="7" stroke-linecap="round"/><ellipse cx="47" cy="${t - 5}" rx="5" ry="3" fill="${l}"/><ellipse cx="69" cy="${t - 5}" rx="5" ry="3" fill="${l}"/>
      <path d="M46 ${t - 44}L40 ${t - 30}M68 ${t - 44}L74 ${t - 32}" stroke="${m}" stroke-width="6" stroke-linecap="round"/>
      <circle cx="57" cy="${t - 60}" r="11" fill="${f('bz')}"/><ellipse cx="61" cy="${t - 57}" rx="5.500" ry="4.400" fill="${l}"/><circle cx="64" cy="${t - 58.500}" r="1.500" fill="${d}"/><circle cx="56" cy="${t - 62}" r="1" fill="${d}"/>
      <path d="M40 ${t - 66}Q57 ${t - 73} 76 ${t - 65}L74 ${t - 62}Q57 ${t - 68} 42 ${t - 62}Z" fill="${d}"/><path d="M46 ${t - 67}Q48 ${t - 82} 57 ${t - 82}Q67 ${t - 82} 69 ${t - 67}Z" fill="${f('bz')}"/>
      <path d="M52 ${t - 48}L50 ${t - 40}" stroke="${l}" stroke-width=".7"/><rect x="46.500" y="${t - 40}" width="7" height="4.600" rx=".6" fill="#F3EADC"/>`]; },
  snow() { const [p, t] = plinth(60, 40, 16, 'gr', { cap: 2.5 }); const [d, m, l] = MAT.bk;
    return [['gr', 'bk', 'st'], p + r(46, t - 10, 28, 10, 'st', 1) +
      `<rect x="55" y="${t - 66}" width="10" height="56" rx="1.500" fill="${f('bk')}"/><rect x="53" y="${t - 30}" width="14" height="3" rx="1" fill="${m}"/><rect x="53" y="${t - 14}" width="14" height="4" rx="1" fill="${m}"/>
      <path d="M52 ${t - 66}L68 ${t - 66}L65 ${t - 74}L55 ${t - 74}Z" fill="${f('bk')}"/><path d="M56 ${t - 74}Q60 ${t - 86} 64 ${t - 74}Z" fill="${m}"/><circle cx="60" cy="${t - 84}" r="2.200" fill="${l}"/>
      <path d="M65 ${t - 50}L76 ${t - 50}Q79 ${t - 50} 79 ${t - 45}" fill="none" stroke="${m}" stroke-width="3.600" stroke-linecap="round"/>
      <circle cx="54" cy="${t - 60}" r="2.400" fill="${l}"/><circle cx="54" cy="${t - 60}" r="1" fill="${d}"/>
      <rect x="51" y="${t - 7.500}" width="18" height="5" rx=".6" fill="rgba(40,24,60,.2)"/>`]; },
  meeting() { const [p, t] = plinth(60, 46, 16, 'bz', { cap: 2, step: 3 }); const [d, m] = MAT.bz;
    return [['bz'], p + fig(50, t, 108, { kind: 'coat', hx: 5, hy: 1, al: [-15, -62, -13, -46], ar: [20, -66, 32, -60] }) +
      fig(70, t, 99, { kind: 'dress', flare: -8, back: -8, hx: -5, hy: -1, hair: 8.2, al: [-19, -84, -22, -98], ar: [13, -62, 10, -46] }) +
      `<path d="M44 ${t - 4}h32" stroke="${m}" stroke-width="1" opacity=".6"/>`]; },
  boadicea() { const [p, t] = plinth(60, 92, 44, 'gr', { plate: 1 }); const [d, m, l] = MAT.bz;
    return [['gr', 'bz'], p + horse(60, t, 0.72, { rear: 24 }) + horse(52, t, 0.76, { rear: 30 }) +
      `<circle cx="34" cy="${t - 11}" r="10.500" fill="none" stroke="${m}" stroke-width="2.400"/><path d="M34 ${t - 21}v20M24 ${t - 11}h20M27 ${t - 18}l14 14M41 ${t - 18}l-14 14" stroke="${d}" stroke-width="1"/><circle cx="34" cy="${t - 11}" r="2.200" fill="${l}"/><path d="M34 ${t - 11}L14 ${t - 13}" stroke="${l}" stroke-width="1.200"/>
      <path d="M16 ${t - 14}L50 ${t - 14}L54 ${t - 26}L20 ${t - 22}Z" fill="${f('bz')}"/>` +
      fig(27, t - 21, 25, { kind: 'dress', hair: 8, al: [-16, -66, -15, -50], ar: [14, -66, 13, -50] }) + fig(46, t - 23, 25, { kind: 'dress', hair: 8, al: [-15, -64, -12, -50], ar: [15, -64, 18, -52] }) +
      fig(37, t - 23, 40, { kind: 'dress', hair: 8.6, al: [-20, -88, -24, -106], ar: [20, -88, 25, -104], extra: `<path d="M26 -30L24 -132" stroke="${l}" stroke-width="1.500" stroke-linecap="round"/><path d="M24 -132l-2.500 9h5z" fill="${l}"/><path d="M-5 -100l2 -6 2.500 4 2.500 -5 2.500 5 2.500 -4 2 6z" fill="${l}"/>` })]; },
  seacole() { const [p, t] = plinth(64, 84, 9, 'sl', { cap: 2, step: 0 }); const [d, m] = MAT.bz;
    return [['sl', 'bk', 'bz'], p + `<circle cx="48" cy="${t - 48}" r="46" fill="${f('bk')}"/><circle cx="48" cy="${t - 48}" r="46" fill="none" stroke="rgba(255,236,220,.16)" stroke-width="1"/>
      <path d="M12 ${t - 62}q16 -8 30 2t34 -4M8 ${t - 40}q20 8 38 -2t40 6M16 ${t - 20}q18 -8 32 0t30 -2M22 ${t - 78}q14 6 26 -2t26 2" fill="none" stroke="rgba(255,236,220,.13)" stroke-width="1.400"/>` +
      fig(82, t, 74, { kind: 'dress', lean: 4, stride: 0, flare: 4, back: 7, hair: 8, al: [-16, -66, -22, -52], ar: [15, -62, 19, -47],
        extra: `<path d="M-12 -80Q-34 -66 -40 -40Q-26 -48 -13 -52Z" fill="${d}"/><rect x="15" y="-47" width="12" height="10" rx="2" fill="${m}"/><path d="M-8 -99Q0 -106 8 -99L8 -96L-8 -96Z" fill="${d}"/>` })]; },
  holmes() { const [p, t] = plinth(60, 28, 46, 'st', { plate: 1 }); const [d, m, l] = MAT.bz;
    return [['st', 'bz'], p + fig(60, t, 76, { kind: 'coat', flare: 3, back: 3, al: [-15, -62, -13, -46], ar: [16, -66, 9, -80],
      extra: `<path d="M-17 -80Q0 -90 17 -80L22 -50Q0 -58 -22 -50Z" fill="${m}"/><path d="M-8 -97Q0 -105 8 -97L13 -94L8 -94L-8 -94L-12 -93Z" fill="${d}"/><path d="M-3 -102h6v-2.500h-6z" fill="${m}"/>`,
      over: `<path d="M9 -82L16 -84Q19 -84 19 -88" fill="none" stroke="${l}" stroke-width="2" stroke-linecap="round"/>` })]; },
  lion() { const [p, t] = plinth(60, 62, 62, 'gr', { plate: 1 });
    return [['gr', 'mb'], p + lion(60, t, 1.3, 'mb', true)]; },
  newton() { const [p, t] = plinth(60, 50, 54, 'pk', { plate: 1 }); const [d, m, l] = MAT.bz;
    return [['pk', 'bz'], p + `<path d="M34 ${t}L34 ${t - 20}Q36 ${t - 26} 46 ${t - 24}L56 ${t - 22}L58 ${t}Z" fill="${f('bk' in MAT ? 'bz' : 'bz')}"/>
      <path d="M42 ${t - 22}Q38 ${t - 44} 52 ${t - 56}Q64 ${t - 64} 76 ${t - 54}L72 ${t - 44}Q62 ${t - 48} 58 ${t - 38}L56 ${t - 22}Z" fill="${f('bz')}"/>
      <path d="M46 ${t - 40}L62 ${t - 50}M44 ${t - 30}L57 ${t - 34}" stroke="${d}" stroke-width="1" opacity=".7"/><circle cx="52" cy="${t - 55}" r="2" fill="${l}"/><circle cx="57" cy="${t - 23}" r="2" fill="${l}"/>
      <path d="M52 ${t - 22}L72 ${t - 24}L74 ${t - 3}" fill="none" stroke="${m}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="72" cy="${t - 24}" r="2.200" fill="${l}"/><ellipse cx="78" cy="${t - 2.500}" rx="6" ry="2.500" fill="${m}"/>
      <circle cx="80" cy="${t - 52}" r="7.500" fill="${f('bz')}"/><path d="M74 ${t - 55}h12" stroke="${d}" stroke-width=".9"/>
      <path d="M66 ${t - 48}L78 ${t - 34}L84 ${t - 22}" fill="none" stroke="${m}" stroke-width="5.500" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M84 ${t - 22}L80 ${t - 1}M84 ${t - 22}L91 ${t - 1}" stroke="${l}" stroke-width="1.600" stroke-linecap="round"/><circle cx="84" cy="${t - 22}" r="2.200" fill="${l}"/>`]; },
  peterpan() { const [d, m, l] = MAT.bz;
    return [['bz', 'st'], sh(60, 60) + r(34, G - 5, 52, 5, 'st', 1) + `<path d="M38 ${G - 5}Q40 ${G - 40} 50 ${G - 64}Q54 ${G - 76} 60 ${G - 78}Q68 ${G - 76} 70 ${G - 62}Q80 ${G - 36} 84 ${G - 5}Z" fill="${f('bz')}"/>
      <path d="M48 ${G - 20}q8 -8 14 0M56 ${G - 44}q6 -6 12 0M44 ${G - 34}q4 -6 10 -2M64 ${G - 24}q6 -6 12 2M54 ${G - 60}q4 -4 8 0" fill="none" stroke="${d}" stroke-width="1.100" opacity=".7"/>
      <circle cx="47" cy="${G - 24}" r="3" fill="${l}"/><path d="M45 ${G - 27}l-1 -5 3 3zM49 ${G - 27}l1.500 -5 -3 3z" fill="${l}"/><circle cx="72" cy="${G - 40}" r="2.600" fill="${l}"/><path d="M70.500 ${G - 42}l-3 -4 4 1.500zM73.500 ${G - 42}l3 -4 -4 1.500z" fill="${m}"/><circle cx="58" cy="${G - 14}" r="2.400" fill="${l}"/>` +
      fig(60, G - 77, 46, { al: [-17, -72, -8, -84], ar: [17, -74, 12, -86], stride: 2, hair: 7.6, over: `<path d="M-9 -86L16 -90" stroke="${l}" stroke-width="2" stroke-linecap="round"/>` })]; },
  jenner() { const [p, t] = plinth(60, 40, 50, 'st', { plate: 1 }); const [d, m] = MAT.bz;
    return [['st', 'bz'], p + `<path d="M42 ${t}L42 ${t - 44}Q44 ${t - 48} 48 ${t - 44}L50 ${t - 20}L68 ${t - 20}L68 ${t}Z" fill="${f('bz')}"/>` +
      sit(55, t - 21, 62, { dir: 1, gown: 1, bend: 3, al: [-8, -10, -14, 0, -10], ar: [10, 14, -14, 10, -36], hair: 7.8, extra: `<rect x="12" y="-10" width="13" height="9" rx="1" fill="${MAT.bz[2]}" transform="rotate(-12 18 -6)"/>` })]; },
  nelson() { const [d, m, l] = MAT.bz;
    return [['gr', 'bz', 'st'], sh(60, 84) + r(22, G - 6, 76, 6, 'gr', 1) + r(34, G - 30, 52, 24, 'gr') + r(31, G - 33, 58, 3.500, 'gr', 0.6) + `<rect x="39" y="${G - 26}" width="42" height="15" fill="${f('bz')}"/>` +
      lion(27, G - 6, 0.5) + lion(93, G - 6, 0.5) +
      `<path d="M53 ${G - 33}L55.500 ${G - 106}L64.500 ${G - 106}L67 ${G - 33}Z" fill="${f('st')}"/><path d="M57 ${G - 34}L58.200 ${G - 105}M60 ${G - 34}V${G - 105}M63 ${G - 34}L61.800 ${G - 105}" stroke="rgba(60,44,60,.2)" stroke-width=".7"/>
      <path d="M51 ${G - 106}L69 ${G - 106}L67 ${G - 113}L53 ${G - 113}Z" fill="${f('bz')}"/><rect x="50" y="${G - 116}" width="20" height="3" fill="${f('st')}"/>` +
      fig(60, G - 116, 24, { k: 'st', kind: 'coat', al: [-15, -62, -13, -48], ar: [15, -64, 8, -54], extra: `<path d="M-13 -98Q0 -108 13 -98L9 -96L-9 -96Z" fill="${MAT.st[0]}"/><path d="M12 -30Q20 -16 12 0" fill="none" stroke="${MAT.st[0]}" stroke-width="3"/>` })]; },
  banksy() { const [p, t] = plinth(52, 34, 46, 'st', { plate: 1 }); const [d, m, l] = MAT.bk;
    return [['st', 'bk', 'gr'], p + `<path d="M74 ${t - 28}L82 ${t - 4}" stroke="${m}" stroke-width="5.400" stroke-linecap="round"/><ellipse cx="85" cy="${t - 3}" rx="5" ry="2" fill="${m}"/>` +
      fig(58, t, 70, { k: 'bk', kind: 'coat', lean: 9, stride: -3, al: [-18, -64, -24, -50], ar: [14, -68, 10, -86],
        over: `<path d="M10 -128L10 -60" stroke="${l}" stroke-width="1.800" stroke-linecap="round"/><path d="M10 -127Q-4 -122 -6 -106Q-10 -96 -9 -84Q0 -80 9 -86Q6 -98 10 -104Z" fill="${f('gr')}"/><path d="M4 -120Q-2 -104 -2 -86" fill="none" stroke="${MAT.gr[0]}" stroke-width=".9" opacity=".6"/>` })]; },
  fawcett() { const [p, t] = plinth(60, 46, 30, 'gr', { plate: 1 }); const [d] = MAT.bz;
    return [['gr', 'bz'], p + fig(60, t, 82, { kind: 'coat', flare: 2, back: 2, hair: 7.8, al: [-20, -70, -22, -60], ar: [20, -70, 22, -60],
      extra: `<path d="M-14 -22L14 -22L17 0L-17 0Z" fill="${d}"/>`,
      over: `<rect x="-25" y="-68" width="50" height="29" rx=".8" fill="#F6F1E6"/><rect x="-25" y="-68" width="6" height="29" fill="rgba(60,40,70,.12)"/><g font-family="Georgia, serif" font-size="5" font-weight="700" fill="#4A3A5C" text-anchor="middle"><text x="0" y="-61.500">COURAGE</text><text x="0" y="-55.500">CALLS TO</text><text x="0" y="-49.500">COURAGE</text><text x="0" y="-43" font-size="4.300">EVERYWHERE</text></g>` })]; },
  needle() { const [d, m, l] = MAT.bz;
    return [['st', 'pk', 'bz', 'gr'], sh(60, 100) + r(10, G - 5, 100, 5, 'gr', 1) + r(47, G - 24, 26, 19, 'gr') + r(45, G - 27, 30, 3.500, 'gr', 0.6) +
      `<path d="M49 ${G - 27}L60 ${G - 33}L71 ${G - 27}Z" fill="${f('bz')}"/><path d="M53.500 ${G - 30}L56.200 ${G - 120}L60 ${G - 128}L63.800 ${G - 120}L66.500 ${G - 30}Z" fill="${f('pk')}"/>
      <path d="M59 ${G - 112}v8M61 ${G - 98}v10M59 ${G - 80}v9M61 ${G - 64}v10M59.500 ${G - 48}v8" stroke="rgba(70,40,40,.3)" stroke-width="1.200" stroke-dasharray="2 1.500"/>` +
      [[26, 1], [94, -1]].map(([x, dir]) => r(x - 15, G - 15, 30, 10, 'gr', 0.6) + `<g transform="translate(${x} ${G - 15}) scale(${dir} 1)"><path d="M-13 0Q-14 -9 -6 -9L6 -10L9 0Z" fill="${f('bz')}"/><rect x="4" y="-3.500" width="11" height="3.500" rx="1.500" fill="${m}"/><path d="M3 -10L3 -19Q7 -22 11 -19L12 -8Z" fill="${f('bz')}"/><path d="M2 -18L0 -8L5 -9ZM12 -18L14 -9L10 -9Z" fill="${d}"/><circle cx="9" cy="-15" r=".7" fill="${l}"/></g>`).join('')]; },
  cavell() { const [d, m, l] = MAT.gr;
    return [['gr', 'mb', 'st'], sh(60, 70) + r(28, G - 5, 64, 5, 'gr', 1) + r(34, G - 10, 52, 5, 'gr') +
      `<path d="M42 ${G - 10}L45 ${G - 112}L75 ${G - 112}L78 ${G - 10}Z" fill="${f('gr')}"/><path d="M41 ${G - 112}L79 ${G - 112}L77 ${G - 116}L43 ${G - 116}Z" fill="${l}"/>
      <path d="M52 ${G - 116}h16v-6h-5v-12h-6v12h-5z" fill="${f('gr')}"/><path d="M53 ${G - 121}h14M57.500 ${G - 133}v11" stroke="rgba(255,255,255,.35)" stroke-width=".8"/>
      <rect x="50" y="${G - 104}" width="20" height="9" rx=".6" fill="rgba(40,24,60,.18)"/>` + r(48, G - 42, 24, 32, 'gr') + r(46, G - 45, 28, 3.500, 'gr', 0.6) +
      `<rect x="51" y="${G - 36}" width="18" height="12" rx=".6" fill="rgba(40,24,60,.16)"/>` +
      fig(60, G - 45, 40, { k: 'mb', kind: 'robe', flare: -3, back: -3, al: [-14, -62, -8, -50], ar: [14, -62, 8, -50], extra: `<path d="M-8 -98Q0 -104 8 -98L9 -86L-9 -86Z" fill="${MAT.mb[0]}"/>` })]; },
  betjeman() { const [d, m, l] = MAT.bz;
    return [['sl', 'bz'], sh(60, 70) + `<ellipse cx="60" cy="${G - 1}" rx="38" ry="4.500" fill="${f('sl')}"/><ellipse cx="60" cy="${G - 1.500}" rx="31" ry="3.200" fill="none" stroke="rgba(255,236,220,.25)" stroke-width=".7"/>` +
      fig(60, G - 3, 104, { kind: 'coat', lean: -3, flare: -2, back: 16, hy: 0, hx: 2, al: [-16, -62, -17, -44], ar: [19, -82, 9, -100],
        extra: `<path d="M-12 -52Q-34 -40 -40 -22L-22 -24L-14 -30Z" fill="${d}"/><path d="M-22 -44L-12 -44L-11 -30L-23 -30Z" fill="${m}"/><path d="M-19 -44v-4h4v4" fill="none" stroke="${m}" stroke-width="1.200"/><path d="M-11 -66L-9 -40" stroke="${l}" stroke-width="1.400" opacity=".5"/>`,
        over: `<path d="M-6 -99Q2 -108 12 -100L16 -98L-9 -96Z" fill="${d}"/>` })]; },
  allies() { const [d, m, l] = MAT.bz;
    return [['bz', 'st'], sh(60, 104) + r(8, G - 3, 104, 3, 'st', 1) + `<rect x="12" y="${G - 22}" width="96" height="4" rx="1" fill="${f('bz')}"/><rect x="12" y="${G - 46}" width="96" height="3.500" rx="1" fill="${f('bz')}"/><rect x="12" y="${G - 38}" width="96" height="3" rx="1" fill="${m}"/><rect x="12" y="${G - 31}" width="96" height="3" rx="1" fill="${m}"/>
      <path d="M14 ${G - 3}V${G - 48}M106 ${G - 3}V${G - 48}M12 ${G - 30}Q4 ${G - 30} 6 ${G - 20}M108 ${G - 30}Q116 ${G - 30} 114 ${G - 20}" fill="none" stroke="${d}" stroke-width="3" stroke-linecap="round"/>` +
      sit(30, G - 23, 62, { dir: 1, bend: 4, hx: 2, al: [-9, -14, -12, -8, 2], ar: [10, 22, -22, 30, -16], extra: `<path d="M-3 -33l3 2.500 3 -2.500v3l-3 -1.500 -3 1.500z" fill="${l}"/>` }) +
      sit(92, G - 23, 60, { dir: -1, bend: 5, hx: 2, al: [-9, -14, -10, -4, 2], ar: [10, 20, -18, 24, -6], extra: `<path d="M12 -43L19 -42" stroke="${l}" stroke-width="1.600" stroke-linecap="round"/>` })]; },
  victoria() { const [d, m, l] = MAT.mb, gd = MAT.gd;
    return [['mb', 'gd', 'bz', 'st'], sh(60, 116) + r(3, G - 4, 114, 4, 'st', 1) + r(10, G - 9, 100, 5, 'mb', 1) + r(20, G - 15, 80, 6, 'mb', 1) +
      `<path d="M10 ${G - 9}h100M20 ${G - 15}h80" stroke="rgba(90,70,120,.25)" stroke-width=".7"/>` + lion(13, G - 9, 0.34) + lion(105, G - 9, 0.34) +
      fig(26, G - 15, 20, { k: 'bz', al: [-16, -66, -18, -52], ar: [18, -80, 24, -96] }) + fig(94, G - 15, 20, { k: 'bz', kind: 'dress', al: [-18, -80, -22, -96], ar: [16, -66, 18, -52] }) +
      `<path d="M38 ${G - 15}L40 ${G - 52}L80 ${G - 52}L82 ${G - 15}Z" fill="${f('mb')}"/><path d="M36 ${G - 52}L84 ${G - 52}L81 ${G - 57}L39 ${G - 57}Z" fill="${l}"/>
      <path d="M50 ${G - 19}Q50 ${G - 47} 60 ${G - 48}Q70 ${G - 47} 70 ${G - 19}Z" fill="rgba(100,80,140,.22)"/>` +
      sit(60, G - 27, 30, { k: 'mb', dir: 1, gown: 1, al: [-8, -12, -12, -6, 0], ar: [9, 14, -14, 16, -30], extra: `<path d="M-5 -51l2 -5 2 3.500 2.500 -5 2.500 5 2 -3.500 2 5z" fill="${gd[1]}"/><path d="M16 -32V-2" stroke="${gd[1]}" stroke-width="1.600"/><circle cx="16" cy="-34" r="2.400" fill="${gd[2]}"/>` }) +
      `<path d="M46 ${G - 57}L49 ${G - 84}L71 ${G - 84}L74 ${G - 57}Z" fill="${f('mb')}"/><path d="M45 ${G - 84}L75 ${G - 84}L72 ${G - 88}L48 ${G - 88}Z" fill="${l}"/><path d="M49 ${G - 70}h22" stroke="rgba(90,70,120,.25)" stroke-width=".7"/>` +
      sit(52, G - 88, 16, { k: 'gd', dir: -1, gown: 1 }) + sit(68, G - 88, 16, { k: 'gd', dir: 1, gown: 1 }) +
      `<circle cx="60" cy="${G - 92}" r="4.500" fill="${f('gd')}"/>` + wing(57, G - 110, 0.85, 'gd', 1) + wing(63, G - 110, 0.85, 'gd', -1) +
      fig(60, G - 95, 30, { k: 'gd', kind: 'dress', flare: -6, back: -6, al: [-18, -84, -20, -100], ar: [18, -90, 22, -112], over: `<path d="M19 -112Q26 -124 22 -134" fill="none" stroke="${gd[2]}" stroke-width="3" stroke-linecap="round"/>` })]; },
  lister() { const [p, t] = plinth(64, 30, 76, 'gr', { step: 6 }); const [d, m, l] = MAT.bz;
    return [['gr', 'bz'], p + `<rect x="54" y="${t + 14}" width="20" height="13" rx=".6" fill="rgba(40,24,60,.18)"/>
      <path d="M52 ${t}Q50 ${t - 16} 58 ${t - 20}L70 ${t - 20}Q78 ${t - 16} 76 ${t}Z" fill="${f('bz')}"/><rect x="61" y="${t - 25}" width="6" height="6" fill="${m}"/><ellipse cx="62.800" cy="${t - 32}" rx="7.200" ry="7.600" fill="${d}"/><ellipse cx="64.200" cy="${t - 31}" rx="6.600" ry="8" fill="${f('bz')}"/><path d="M59 ${t - 26}q5 5 10 0" fill="none" stroke="${d}" stroke-width="2.400"/>` +
      r(26, G - 12, 26, 6, 'gr', 0.6) + fig(38, G - 12, 50, { kind: 'dress', hair: 8, al: [-15, -62, -12, -46], ar: [17, -86, 24, -106] }) +
      fig(24, G - 6, 30, { al: [-16, -66, -14, -52], ar: [16, -70, 24, -76], over: `<path d="M20 -70Q30 -78 38 -66" fill="none" stroke="${l}" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 3.500"/>` })]; },
  templebar() { const [d, m, l] = MAT.bz, s = MAT.st;
    return [['st', 'pk', 'bz', 'mb'], sh(60, 64) + r(34, G - 6, 52, 6, 'pk', 1) + r(39, G - 26, 42, 20, 'pk') + r(37, G - 29, 46, 3.500, 'st', 0.6) + `<rect x="44" y="${G - 22}" width="32" height="12" fill="${f('bz')}"/>` +
      r(41, G - 78, 38, 49, 'st') + `<path d="M48 ${G - 34}V${G - 62}Q48 ${G - 72} 60 ${G - 72}Q72 ${G - 72} 72 ${G - 62}V${G - 34}Z" fill="rgba(70,50,90,.3)"/>` +
      fig(60, G - 34, 34, { k: 'mb', kind: 'dress', flare: -6, back: -6 }) + r(42, G - 78, 3.500, 49, 'pk') + r(74.5, G - 78, 3.500, 49, 'pk') +
      r(38, G - 83, 44, 5, 'st', 0.6) + `<path d="M44 ${G - 83}L48 ${G - 94}L72 ${G - 94}L76 ${G - 83}Z" fill="${f('st')}"/><rect x="46" y="${G - 97}" width="28" height="3" rx=".6" fill="${s[2]}"/>
      <g transform="translate(60 ${G - 97})"><path d="M-6 0Q-12 -8 -4 -16L4 -18Q12 -14 8 0Z" fill="${f('bz')}"/><path d="M-4 -14Q-22 -22 -20 -40Q-12 -30 -8 -30Q-8 -24 -2 -22Z" fill="${d}"/><path d="M2 -18Q4 -34 18 -40Q14 -30 16 -26Q10 -24 8 -16Z" fill="${m}"/>
      <path d="M2 -16Q4 -28 10 -32L18 -30L22 -26L16 -24L12 -22Q10 -16 8 -12Z" fill="${f('bz')}"/><path d="M12 -32l2 -5 2 4z" fill="${l}"/><circle cx="15" cy="-28.500" r=".8" fill="#E9D58A"/>
      <path d="M8 -12L16 -10M6 -4L14 0M-6 0Q-16 2 -14 -8" fill="none" stroke="${m}" stroke-width="2.200" stroke-linecap="round"/><path d="M13 -14h8v7q-4 4 -8 0z" fill="#F3EADC"/><path d="M17 -14v9M13 -10.500h8" stroke="#B24E57" stroke-width="1.300"/></g>`]; },
  energy() { const [p, t] = plinth(60, 72, 40, 'gr', { plate: 1 }); const [d, m, l] = MAT.bz;
    return [['gr', 'bz'], p + horse(34, t, 1.02, { rear: 9 }) + `<g transform="translate(57 ${t - 46}) rotate(-12)"><path d="M-2 2L8 14L4 26" fill="none" stroke="${d}" stroke-width="5.500" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M-7 2Q-9 -14 -5 -24Q1 -28 7 -24L6 2Z" fill="${f('bz')}"/><path d="M-6 -22L-12 -10L-4 -2" fill="none" stroke="${d}" stroke-width="4.400" stroke-linecap="round" stroke-linejoin="round"/>
      <rect x="-1.500" y="-29" width="4" height="5" fill="${m}"/><ellipse cx="1" cy="-33" rx="4.800" ry="5.600" fill="${f('bz')}"/>
      <path d="M6 -22L14 -30L5 -37" fill="none" stroke="${m}" stroke-width="4.400" stroke-linecap="round" stroke-linejoin="round"/><path d="M0 2L12 12L9 25" fill="none" stroke="${m}" stroke-width="5.500" stroke-linecap="round" stroke-linejoin="round"/></g>`]; },
  burghers() { const [p, t] = plinth(60, 96, 22, 'st', { plate: 1, step: 3 }); const k = 'bz';
    return [['st', 'bz'], p + fig(30, t, 62, { kind: 'robe', lean: -3, hx: -2, hy: 3, al: [-14, -60, -10, -44], ar: [12, -60, 8, -44] }) + fig(66, t, 64, { kind: 'robe', hx: 2, al: [-16, -70, -10, -86], ar: [14, -62, 12, -46] }) + fig(92, t, 60, { kind: 'robe', lean: 4, hx: 3, hy: 2, al: [-14, -62, -12, -46], ar: [16, -66, 22, -54] }) +
      fig(46, t, 70, { kind: 'robe', hx: -1, hy: 2, hair: 7.6, al: [-15, -62, -13, -46], ar: [14, -58, 4, -48], over: `<path d="M-2 -50h14" stroke="${MAT[k][2]}" stroke-width="3" stroke-linecap="round"/>` }) +
      fig(78, t, 68, { kind: 'robe', lean: 2, hx: 3, hy: 1, al: [-15, -66, -10, -82], ar: [15, -68, 10, -84] }) + fig(16, t, 58, { kind: 'robe', lean: -5, hx: -3, hy: 4, al: [-12, -62, -4, -74], ar: [12, -62, 4, -76] })]; },
  arch() { const [d, m, l] = MAT.bz;
    return [['st', 'bz'], sh(60, 112) + r(6, G - 4, 108, 4, 'st', 1) + r(10, G - 70, 100, 66, 'st') +
      `<path d="M44 ${G - 4}V${G - 40}Q44 ${G - 56} 60 ${G - 56}Q76 ${G - 56} 76 ${G - 40}V${G - 4}Z" fill="#5A4470" opacity=".55"/><path d="M44 ${G - 4}V${G - 40}Q44 ${G - 56} 60 ${G - 56}" fill="none" stroke="rgba(40,24,60,.3)" stroke-width="1.400"/>
      <path d="M17 ${G - 4}V${G - 62}M24 ${G - 4}V${G - 62}M35 ${G - 4}V${G - 62}M85 ${G - 4}V${G - 62}M96 ${G - 4}V${G - 62}M103 ${G - 4}V${G - 62}" stroke="${MAT.st[2]}" stroke-width="4.200"/>
      <path d="M19.500 ${G - 4}V${G - 62}M26.500 ${G - 4}V${G - 62}M37.500 ${G - 4}V${G - 62}M87.500 ${G - 4}V${G - 62}M98.500 ${G - 4}V${G - 62}M105.500 ${G - 4}V${G - 62}" stroke="rgba(60,44,60,.22)" stroke-width="1"/>` +
      r(7, G - 76, 106, 7, 'st', 0.6) + r(14, G - 88, 92, 12, 'st') + r(11, G - 91, 98, 3.500, 'st', 0.6) + line(10, G - 63, 100) +
      horse(52, G - 91, 0.36, { rear: 22 }) + horse(60, G - 91, 0.38, { rear: 28 }) + horse(68, G - 91, 0.36, { rear: 22 }) + horse(44, G - 91, 0.34, { rear: 16 }) +
      `<path d="M38 ${G - 91}h22l2 -9h-20z" fill="${f('bz')}"/>` + wing(48, G - 112, 0.7, 'bz', 1) + wing(54, G - 112, 0.7, 'bz', -1) + fig(51, G - 99, 22, { kind: 'dress', flare: -6, back: -4, al: [-16, -84, -14, -100], ar: [18, -90, 24, -108], over: `<circle cx="24" cy="-112" r="5" fill="none" stroke="${l}" stroke-width="2"/>` })]; },
  trafficlight() { const [d, m, l] = MAT.bk; let s = ''; const C = ['#E8574E', '#F1B83A', '#55C07A'];
    const lamp = (x, y, a, on) => `<g transform="translate(${x} ${y}) rotate(${a})"><rect x="-2.600" y="-7.500" width="5.200" height="13" rx="1.300" fill="${f('bk')}"/>${[0, 1, 2].map(i => `<circle cx="0" cy="${-5 + i * 4}" r="1.500" fill="${i === on ? C[i] : '#2A2D33'}"/>${i === on ? `<circle cx="0" cy="${-5 + i * 4}" r="3" fill="${C[i]}" opacity=".3"/>` : ''}`).join('')}</g>`;
    const br = [[60, 30, 38, 52, -14], [60, 30, 84, 50, 12], [60, 44, 30, 74, -20], [60, 44, 92, 72, 18], [60, 58, 40, 88, -10], [60, 58, 82, 90, 14], [60, 30, 52, 20, -6], [60, 30, 70, 22, 8], [60, 70, 26, 96, -24], [60, 70, 96, 98, 22]];
    br.forEach(([a, b, c, e]) => { s += `<path d="M${a} ${b}Q${(a + c) / 2} ${b - 4} ${c} ${e}" fill="none" stroke="#5E8A68" stroke-width="2.200" stroke-linecap="round"/>`; });
    br.forEach(([a, b, c, e, an], i) => { s += lamp(c, e, an, i % 3) + lamp((a + c) / 2 + (i % 2 ? 2 : -2), (b + e) / 2 - 6, an / 2, (i + 1) % 3) + (i < 6 ? lamp(c + (c < 60 ? -7 : 7), e + 9, an * 1.2, (i + 2) % 3) : ''); });
    return [['bk', 'st'], sh(60, 56) + r(50, G - 4, 20, 4, 'st', 1) + `<path d="M57.500 ${G - 4}L58.500 22L61.500 22L62.500 ${G - 4}Z" fill="#6F9A78"/><path d="M60.500 ${G - 4}L60.500 22" stroke="#9CC5A0" stroke-width=".8"/>` + s + lamp(60, 16, 0, 2)]; },
  albert() { const gd = MAT.gd, s = MAT.st;
    return [['st', 'gd', 'mb', 'pk', 'gr'], sh(60, 108) + r(6, G - 4, 108, 4, 'gr', 1) + r(14, G - 9, 92, 5, 'gr', 1) + r(22, G - 14, 76, 5, 'st', 1) + r(30, G - 30, 60, 16, 'mb') + line(30, G - 22, 60) +
      fig(20, G - 9, 16, { k: 'mb', kind: 'dress' }) + fig(100, G - 9, 16, { k: 'mb', kind: 'dress' }) + lion(12, G - 9, 0.26, 'mb') +
      `<path d="M38 ${G - 30}V${G - 70}Q38 ${G - 84} 60 ${G - 86}Q82 ${G - 84} 82 ${G - 70}V${G - 30}Z" fill="#4A3566" opacity=".72"/>` +
      r(54, G - 38, 14, 8, 'pk') + sit(59, G - 44, 40, { k: 'gd', dir: 1, gown: 1, bend: 2, al: [-8, -12, -12, -4, 2], ar: [9, 14, -12, 20, -4], extra: `<rect x="18" y="-8" width="8" height="6" rx="1" fill="${gd[2]}"/>` }) +
      r(33, G - 78, 5, 48, 'pk') + r(82, G - 78, 5, 48, 'pk') + r(31, G - 81, 9, 3.500, 'gd') + r(80, G - 81, 9, 3.500, 'gd') +
      `<path d="M30 ${G - 81}L60 ${G - 112}L90 ${G - 81}Z" fill="${f('st')}"/><path d="M40 ${G - 82}L60 ${G - 103}L80 ${G - 82}Z" fill="#4D7B90"/><path d="M46 ${G - 84}L60 ${G - 99}L74 ${G - 84}Z" fill="${f('gd')}"/><path d="M30 ${G - 81}L60 ${G - 112}L90 ${G - 81}" fill="none" stroke="${gd[1]}" stroke-width="1.200"/>
      <path d="M32 ${G - 81}v-12l2.500 -6 2.500 6v12zM83 ${G - 81}v-12l2.500 -6 2.500 6v12z" fill="${f('st')}"/>
      <path d="M52 ${G - 104}L54 ${G - 122}L66 ${G - 122}L68 ${G - 104}Z" fill="${f('st')}"/><path d="M55 ${G - 110}h10M55.500 ${G - 116}h9" stroke="${gd[1]}" stroke-width="1.300"/>
      <path d="M55 ${G - 122}L60 ${G - 140}L65 ${G - 122}Z" fill="${f('gd')}"/><path d="M60 ${G - 148}v9M57 ${G - 144.500}h6" stroke="${gd[2]}" stroke-width="1.400" stroke-linecap="round"/>`]; },
  keats() { const s = MAT.st;
    return [['st', 'bz'], sh(60, 100) + r(12, G - 5, 96, 5, 'st', 1) + `<path d="M16 ${G - 5}V${G - 70}Q16 ${G - 114} 60 ${G - 116}Q104 ${G - 114} 104 ${G - 70}V${G - 5}Z" fill="${f('st')}"/>
      <path d="M26 ${G - 5}V${G - 68}Q26 ${G - 104} 60 ${G - 106}Q94 ${G - 104} 94 ${G - 68}V${G - 5}Z" fill="#6A5A78"/><path d="M26 ${G - 5}V${G - 68}Q26 ${G - 104} 60 ${G - 106}Q50 ${G - 96} 46 ${G - 68}V${G - 5}Z" fill="#4E4060"/>
      <path d="M60 ${G - 106}Q88 ${G - 100} 94 ${G - 68}" fill="none" stroke="rgba(255,236,220,.25)" stroke-width="1.200"/>
      <path d="M16 ${G - 70}h10M94 ${G - 70}h10M60 ${G - 116}v10M30 ${G - 100}l7 6M90 ${G - 100}l-7 6" stroke="rgba(60,44,60,.25)" stroke-width=".8"/><path d="M52 ${G - 116}l8 -7 8 7z" fill="${s[2]}"/>` +
      r(28, G - 30, 64, 5, 'st', 0.6) + r(30, G - 25, 60, 20, 'st') +
      sit(52, G - 31, 74, { dir: 1, bend: 2, hx: 3, hair: 7.8, al: [-9, -16, -12, -22, 0], ar: [10, 20, -14, 26, -4], extra: `<rect x="24" y="-8" width="9" height="6" rx=".8" fill="${MAT.bz[2]}" transform="rotate(-10 28 -5)"/>` })]; },
  sloane() { const [p, t] = plinth(60, 34, 50, 'st', { plate: 1 }); const [d, m, l] = MAT.mb;
    return [['st', 'mb'], p + fig(60, t, 78, { k: 'mb', kind: 'robe', flare: 2, back: 3, al: [-15, -62, -10, -48], ar: [16, -64, 22, -52],
      extra: `<path d="M-10 -92Q-13 -104 0 -104Q13 -104 10 -92L13 -78L7 -80L7 -90L-7 -90L-7 -80L-13 -78Z" fill="${d}"/><path d="M-13 -80L-20 -30L-17 0L-12 0L-10 -50Z" fill="${m}" opacity=".8"/>`,
      over: `<rect x="19" y="-57" width="11" height="4.500" rx="2.200" fill="${l}" transform="rotate(-24 24 -55)"/><path d="M-2 -80L2 -80L3 -58L0 -54L-3 -58Z" fill="${l}"/>` })]; },
};

const made = {};
// The whole drawing as one SVG document.
export function statueSvg(id) {
  if (made[id]) return made[id];
  const a = A[id]; if (!a) return '';
  const [used, body] = a();
  return made[id] = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 150">${defs([...new Set(used)])}${body}</svg>`;
}
export const statueUrl = id => 'data:image/svg+xml,' + encodeURIComponent(statueSvg(id));
// The same drawing as a picture the jog can paint; `onready` is called when it can be drawn.
const pics = {};
export function statuePic(id) {
  if (!pics[id]) { const im = new Image(); im.decoding = 'async'; im.src = statueUrl(id); pics[id] = im; }
  return pics[id];
}
export const STATUE_IDS = Object.keys(A);
