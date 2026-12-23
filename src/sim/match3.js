// Match-3 rules. Pure logic on a grid of tiles, no drawing.
//
// tile = { id, k, s, fall }
//   k    : kind index (0..kinds-1), or CRATE for a tied parcel
//   s    : null, or a special:
//          'h' / 'v'  rocket    made by 4 in a line        clears its row / column
//          'fly'      butterfly made by a 2x2 square      clears its four neighbours, then
//                                                         flies to one tile somebody is waiting for
//          'bomb'     bomb      made by an L or a T       clears everything two steps around it
//          'jar'      star      made by 5 in a line       clears every tile of one kind
//   fall : rows the tile dropped in the last step (for the view to animate)
//
// Three in a line or four in a square clear. A special goes off when it is
// cleared, or when the player swaps it with a neighbour (no match needed).
// A parcel cannot be moved or matched; it opens when a tile next to it is
// cleared, or when a special sweeps it.
//
// The board is random, so three dials keep it fair (TUNE below):
//   luck   share of new tiles drawn from the kinds a client is waiting for
//   mercy  extra luck for each move in a row that filled nothing
//   cap    the most luck there can be
// tools/balance.mjs plays thousands of shifts with a simple bot and prints
// how often everyone is served, so a dial can be turned with numbers in hand.
export const TUNE = { luck: 0.22, mercy: 0.1, cap: 0.6 }; // kind on purpose: the shelf should never feel stuck
export const luckFor = dry => Math.min(TUNE.cap, TUNE.luck + TUNE.mercy * dry);
export const CRATE = -1;
// A gap in the shelf: nothing stands there, nothing clears it, tiles fall past it.
// A shelf's shape is a list of rows as text, '#' for a gap (see SHELVES in sim/balance.js).
export const HOLE = -2;
const gapAt = (mask, r, c) => !!mask && !!mask[r] && mask[r][c] === '#';
export const maskOf = g => g.map(row => row.map(t => (t.k === HOLE ? '#' : '.')).join(''));
let nextId = 1;
const tile = (k, s = null) => ({ id: nextId++, k, s, fall: 0 });

export function createBoard(rows, cols, kinds, rng, crates = 0, mask = null) {
  for (let attempt = 0; attempt < 50; attempt++) {
    const g = [];
    for (let r = 0; r < rows; r++) {
      g[r] = [];
      for (let c = 0; c < cols; c++) {
        if (gapAt(mask, r, c)) { g[r][c] = tile(HOLE); continue; }
        let k;
        do { k = Math.floor(rng() * kinds); }
        while ((c >= 2 && g[r][c - 1].k === k && g[r][c - 2].k === k) || (r >= 2 && g[r - 1][c].k === k && g[r - 2][c].k === k)
          || (r >= 1 && c >= 1 && g[r - 1][c].k === k && g[r][c - 1].k === k && g[r - 1][c - 1].k === k));
        g[r][c] = tile(k);
      }
    }
    let placed = 0, guard = 0;
    while (placed < crates && guard++ < 200) {
      const r = 1 + Math.floor(rng() * (rows - 1)), c = Math.floor(rng() * cols);
      if (g[r][c].k >= 0) { g[r][c] = tile(CRATE); placed++; }
    }
    if (!hasMatch(g) && findMove(g)) return g;
  }
  throw new Error('could not build a playable board');
}

export function findRuns(g) {
  const rows = g.length, cols = g[0].length, runs = [];
  const scan = (len, get, dir) => {
    let start = 0;
    for (let i = 1; i <= len; i++) {
      const same = i < len && get(i).t.k === get(start).t.k && get(start).t.k >= 0;
      if (!same) {
        if (i - start >= 3 && get(start).t.k >= 0) {
          const cells = [];
          for (let j = start; j < i; j++) cells.push([get(j).r, get(j).c]);
          runs.push({ k: get(start).t.k, dir, cells });
        }
        start = i;
      }
    }
  };
  for (let r = 0; r < rows; r++) scan(cols, i => ({ t: g[r][i], r, c: i }), 'h');
  for (let c = 0; c < cols; c++) scan(rows, i => ({ t: g[i][c], r: i, c }), 'v');
  return runs;
}

// Every 2x2 block of one kind, as its top-left cell.
export function findSquares(g) {
  const out = [];
  for (let r = 0; r + 1 < g.length; r++) for (let c = 0; c + 1 < g[0].length; c++) {
    const k = g[r][c].k;
    if (k >= 0 && g[r][c + 1].k === k && g[r + 1][c].k === k && g[r + 1][c + 1].k === k) out.push({ k, cells: [[r, c], [r, c + 1], [r + 1, c], [r + 1, c + 1]] });
  }
  return out;
}
export const hasMatch = g => findRuns(g).length > 0 || findSquares(g).length > 0;

export function canSwap(g, a, b) {
  if (Math.abs(a.r - b.r) + Math.abs(a.c - b.c) !== 1) return false;
  const ta = g[a.r] && g[a.r][a.c], tb = g[b.r] && g[b.r][b.c];
  return !!ta && !!tb && ta.k >= 0 && tb.k >= 0;
}

export function swap(g, a, b) {
  const t = g[a.r][a.c]; g[a.r][a.c] = g[b.r][b.c]; g[b.r][b.c] = t;
}

// A swap that would do something (make a match, or set off a special), or null.
// Matches are preferred, so a hint never spends a special she may be saving.
export function findMove(g) {
  const rows = g.length, cols = g[0].length;
  let spare = null;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    for (const [dr, dc] of [[0, 1], [1, 0]]) {
      const a = { r, c }, b = { r: r + dr, c: c + dc };
      if (b.r >= rows || b.c >= cols || !canSwap(g, a, b)) continue;
      swap(g, a, b);
      const ok = hasMatch(g);
      swap(g, a, b);
      if (ok) return [a, b];
      if (!spare && (g[a.r][a.c].s || g[b.r][b.c].s)) spare = [a, b];
    }
  }
  return spare;
}

// What a swap sets off by itself: the specials among the two tiles just moved.
// A star takes the kind of the tile it was swapped with.
// Two specials swapped into each other go off as one bigger thing (`combo`),
// at the place the player dragged to:
//   rocket + rocket      a cross: the row and the column
//   rocket + bomb        three rows and three columns
//   bomb + bomb          a blast twice as wide
//   butterfly + butterfly  three flights instead of one
//   butterfly + rocket or bomb   it flies, and sets that off where it lands
//   star + rocket, bomb or butterfly   every pill of that special's class turns into one and goes off
//   star + star          the whole shelf
export function igniteFor(g, a, b) {
  const ta = g[a.r][a.c], tb = g[b.r][b.c], out = [];
  if (ta.s && tb.s) {
    const rocket = s => s === 'h' || s === 'v', pair = [ta.s, tb.s], has = s => pair.includes(s), other = s => (ta.s === s ? tb : ta);
    let combo;
    if (ta.s === 'jar' && tb.s === 'jar') combo = { type: 'all' };
    else if (has('jar')) combo = { type: 'spread', s: other('jar').s, k: other('jar').k };
    else if (ta.s === 'fly' && tb.s === 'fly') combo = { type: 'flock', n: 3 };
    else if (has('fly')) combo = { type: 'carry', s: other('fly').s };
    else if (ta.s === 'bomb' && tb.s === 'bomb') combo = { type: 'blast', size: 4 };
    else if (rocket(ta.s) && rocket(tb.s)) combo = { type: 'cross', width: 0 };
    else combo = { type: 'cross', width: 1 };
    return [{ r: b.r, c: b.c, combo }, { r: a.r, c: a.c, quiet: true }];
  }
  if (ta.s) out.push({ r: a.r, c: a.c, k: ta.s === 'jar' ? tb.k : undefined });
  if (tb.s) out.push({ r: b.r, c: b.c, k: tb.s === 'jar' ? ta.k : undefined });
  return out;
}

// Resolve one round: clear matches, set off specials, drop, refill.
// `moved` lists the cells the player just touched, so a new special lands there.
// opts.ignite : cells from igniteFor() to set off even with no match
// opts.want   : kinds somebody is waiting for (butterflies fly there; luck favours them)
// opts.luck   : share of new tiles drawn from `want` (see TUNE)
// Returns null when nothing happens, else
//   { cleared:[{r,c,k,s,id}], counts:{k:n}, made:[{r,c,s}], crates:n, flights:[{from:[r,c],to:[r,c]}],
//     burst:[{r,c,s,size?}] }   burst: each special that went off, for the view
export function step(g, kinds, rng, moved = [], opts = {}) {
  const runs = findRuns(g), squares = findSquares(g), ignite = opts.ignite || [];
  if (!runs.length && !squares.length && !ignite.length) return null;
  const want = (opts.want || []).filter(k => k >= 0 && k < kinds), luck = opts.luck || 0;
  const rows = g.length, cols = g[0].length;
  const key = (r, c) => r * cols + c;
  const clear = new Set(), made = [], flights = [];
  const isMoved = ([r, c]) => moved.some(m => m.r === r && m.c === c);
  const make = (cells, s, at) => {
    const spot = at || cells.find(isMoved) || cells[Math.floor(cells.length / 2)];
    if (g[spot[0]][spot[1]].s || made.some(m => m.r === spot[0] && m.c === spot[1])) return;
    made.push({ r: spot[0], c: spot[1], s });
  };

  for (const run of runs) run.cells.forEach(([r, c]) => clear.add(key(r, c)));
  for (const sq of squares) sq.cells.forEach(([r, c]) => clear.add(key(r, c)));
  // Biggest shape first: 5 in a line, then an L or T, then 4 in a line, then a square.
  const used = new Set();
  for (const run of runs) if (run.cells.length >= 5) { make(run.cells, 'jar'); used.add(run); }
  for (const h of runs) if (h.dir === 'h' && !used.has(h)) for (const v of runs) {
    if (v.dir !== 'v' || used.has(v) || v.k !== h.k) continue;
    const cross = h.cells.find(([r, c]) => v.cells.some(([r2, c2]) => r2 === r && c2 === c));
    if (cross) { make([], 'bomb', cross); used.add(h); used.add(v); break; }
  }
  for (const run of runs) if (!used.has(run) && run.cells.length === 4) { make(run.cells, run.dir); used.add(run); }
  const inShape = new Set();
  for (const run of runs) if (used.has(run)) run.cells.forEach(([r, c]) => inShape.add(key(r, c)));
  for (const sq of squares) {
    if (sq.cells.some(([r, c]) => inShape.has(key(r, c)))) continue;
    make(sq.cells, 'fly');
    sq.cells.forEach(([r, c]) => inShape.add(key(r, c)));
  }

  // Specials go off, and may set off others.
  const jarKind = new Map(), comboAt = new Map(), quiet = new Set(), burst = [];
  const queue = [...clear];
  const add = (r, c) => { if (r < 0 || r >= rows || c < 0 || c >= cols || g[r][c].k === HOLE) return; const k = key(r, c); if (!clear.has(k)) { clear.add(k); queue.push(k); } };
  const isMade = (r, c) => made.some(m => m.r === r && m.c === c);
  const fly = (r, c, carry) => {
    // To a tile somebody waits for, else a parcel, else anywhere.
    const free = [];
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) if (!clear.has(key(i, j)) && !isMade(i, j) && g[i][j].k !== HOLE) free.push([i, j]);
    const pool = [free.filter(([i, j]) => want.includes(g[i][j].k)), free.filter(([i, j]) => g[i][j].k === CRATE), free].find(p => p.length);
    if (!pool) return;
    const to = pool[Math.floor(rng() * pool.length)];
    flights.push({ from: [r, c], to }); add(to[0], to[1]);
    if (carry) fire(to[0], to[1], carry, g[to[0]][to[1]].k);
  };
  // What one special does at (r, c). `kind` is the class a star takes.
  const fire = (r, c, s, kind) => {
    if (s === 'h') for (let j = 0; j < cols; j++) add(r, j);
    if (s === 'v') for (let j = 0; j < rows; j++) add(j, c);
    if (s === 'bomb') for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) if (Math.abs(dr) + Math.abs(dc) <= 2) add(r + dr, c + dc);
    if (s === 'jar') for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) if (kind === 'all' || g[i][j].k === kind) add(i, j);
    if (s === 'fly') { for (const [dr, dc] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) add(r + dr, c + dc); fly(r, c); }
    if (s) burst.push({ r, c, s });
  };
  const fireCombo = (r, c, m) => {
    if (m.type === 'all') fire(r, c, 'jar', 'all');
    if (m.type === 'cross') for (let d = -m.width; d <= m.width; d++) { if (r + d >= 0 && r + d < rows) fire(r + d, c, 'h'); if (c + d >= 0 && c + d < cols) fire(r, c + d, 'v'); }
    if (m.type === 'blast') { for (let dr = -m.size; dr <= m.size; dr++) for (let dc = -m.size; dc <= m.size; dc++) if (Math.abs(dr) + Math.abs(dc) <= m.size) add(r + dr, c + dc); burst.push({ r, c, s: 'bomb', size: m.size }); }
    if (m.type === 'flock') { for (const [dr, dc] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) add(r + dr, c + dc); for (let n = 0; n < m.n; n++) fly(r, c); }
    if (m.type === 'carry') { for (const [dr, dc] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) add(r + dr, c + dc); fly(r, c, m.s); }
    if (m.type === 'spread') {
      burst.push({ r, c, s: 'jar' });
      const cells = [];
      for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) if (g[i][j].k === m.k && !(i === r && j === c)) cells.push([i, j]);
      cells.forEach(([i, j], n) => { add(i, j); fire(i, j, m.s === 'h' || m.s === 'v' ? (n % 2 ? 'h' : 'v') : m.s, m.k); });
    }
  };
  for (const i of ignite) {
    if (i.k !== undefined) jarKind.set(key(i.r, i.c), i.k);
    if (i.combo) comboAt.set(key(i.r, i.c), i.combo);
    if (i.quiet) quiet.add(key(i.r, i.c));
    add(i.r, i.c);
  }
  while (queue.length) {
    const k = queue.pop(), r = Math.floor(k / cols), c = k % cols, t = g[r][c];
    if (quiet.has(k) || isMade(r, c)) continue;
    if (comboAt.has(k)) { fireCombo(r, c, comboAt.get(k)); continue; }
    if (t.s) fire(r, c, t.s, jarKind.has(k) ? jarKind.get(k) : t.k);
  }
  // Parcels next to a cleared tile open too.
  for (const k of [...clear]) {
    const r = Math.floor(k / cols), c = k % cols;
    if (g[r][c].k === CRATE) continue;
    for (const [dr, dc] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
      const r2 = r + dr, c2 = c + dc;
      if (r2 >= 0 && r2 < rows && c2 >= 0 && c2 < cols && g[r2][c2].k === CRATE) clear.add(key(r2, c2));
    }
  }
  // New specials stay on the board (their tile still counts as dispensed).
  const counts = {}, cleared = [];
  let crates = 0;
  for (const k of clear) {
    const r = Math.floor(k / cols), c = k % cols, t = g[r][c];
    if (t.k === CRATE) crates++; else counts[t.k] = (counts[t.k] || 0) + 1;
    const keep = made.find(m => m.r === r && m.c === c);
    if (keep) { t.s = keep.s; continue; }
    cleared.push({ r, c, k: t.k, s: t.s, id: t.id });
    g[r][c] = null;
  }
  // Gravity and refill. Luck leans the new tiles toward what is being waited for.
  const fresh = () => (want.length && rng() < luck ? want[Math.floor(rng() * want.length)] : Math.floor(rng() * kinds));
  for (let c = 0; c < cols; c++) {
    // The places of this column, bottom first; gaps are not places, so tiles fall past them.
    const slots = [];
    for (let r = rows - 1; r >= 0; r--) if (!g[r][c] || g[r][c].k !== HOLE) slots.push(r);
    let w = 0;
    for (const r of slots) {
      const t = g[r][c];
      if (!t) continue;
      const to = slots[w++];
      t.fall = to - r;
      if (to !== r) { g[to][c] = t; g[r][c] = null; }
    }
    const gap = w < slots.length ? slots[w] + 1 : 0;
    for (; w < slots.length; w++) { const r = slots[w]; g[r][c] = tile(fresh()); g[r][c].fall = gap; }
  }
  return { cleared, counts, made, crates, flights, burst };
}

// Fresh tiles when the shelf has no move left. Crates are cleared away.
export function reshuffle(g, kinds, rng) {
  const fresh = createBoard(g.length, g[0].length, kinds, rng, 0, maskOf(g));
  for (let r = 0; r < g.length; r++) g[r] = fresh[r];
  return g;
}

// The shaker: the same pills in a new order. Special pieces are kept, parcels stay
// where they are, and of the orders tried the one with the most swaps for the
// classes in `want` is taken. Falls back to fresh pills when none can be played.
export function shake(g, kinds, rng, want = []) {
  const places = [], loose = [];
  g.forEach((row, r) => row.forEach((t, c) => { if (t.k >= 0) { places.push([r, c]); loose.push(t); } }));
  let best = null, top = -1;
  // sixty tries look for a generous shelf; rarely none of them helps an order, and then it looks on until one does
  for (let n = 0; (n < 60 && top < 6) || (n < 300 && top < 1); n++) {
    for (let i = loose.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [loose[i], loose[j]] = [loose[j], loose[i]]; }
    places.forEach(([r, c], i) => { g[r][c] = loose[i]; });
    // A plain shuffle nearly always lines something up: move a pill out of each match until none is left.
    for (let i = 0; i < 200; i++) {
      const m = findRuns(g)[0] || findSquares(g)[0]; if (!m) break;
      const [r, c] = m.cells[Math.floor(rng() * m.cells.length)], [y, x] = places[Math.floor(rng() * places.length)];
      [g[r][c], g[y][x]] = [g[y][x], g[r][c]];
    }
    if (hasMatch(g)) continue;
    places.forEach(([r, c], i) => { loose[i] = g[r][c]; });
    const s = wantedMoves(g, want); if (s <= top || !findMove(g)) continue;
    top = s; best = loose.slice();
  }
  if (!best) return reshuffle(g, kinds, rng);
  places.forEach(([r, c], i) => { g[r][c] = best[i]; best[i].fall = 0; });
  return g;
}
// How many swaps would line up (or square) one of the classes in `want`.
export function wantedMoves(g, want) {
  let n = 0;
  for (let r = 0; r < g.length; r++) for (let c = 0; c < g[0].length; c++) for (const [dr, dc] of [[0, 1], [1, 0]]) {
    const a = { r, c }, b = { r: r + dr, c: c + dc };
    if (b.r >= g.length || b.c >= g[0].length || !canSwap(g, a, b)) continue;
    swap(g, a, b); if (findRuns(g).some(x => want.includes(x.k)) || findSquares(g).some(x => want.includes(x.k))) n++; swap(g, a, b);
  }
  return n;
}
