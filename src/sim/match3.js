// Match-3 rules. Pure logic on a grid of tiles, no drawing.
//
// tile = { id, k, s, fall }
//   k    : kind index (0..kinds-1), or CRATE for an empty crate
//   s    : null, 'h' (strip: clears its row), 'v' (strip: clears its column),
//          'jar' (clears every tile of its kind)
//   fall : rows the tile dropped in the last step (for the view to animate)
//
// A run of 4 leaves a strip. A run of 5 or more leaves a jar. A special goes
// off when it is cleared. A crate cannot be moved or matched; it breaks when
// a tile next to it is cleared, or when a strip sweeps it.
export const CRATE = -1;
let nextId = 1;
const tile = (k, s = null) => ({ id: nextId++, k, s, fall: 0 });

export function createBoard(rows, cols, kinds, rng, crates = 0) {
  for (let attempt = 0; attempt < 50; attempt++) {
    const g = [];
    for (let r = 0; r < rows; r++) {
      g[r] = [];
      for (let c = 0; c < cols; c++) {
        let k;
        do { k = Math.floor(rng() * kinds); }
        while ((c >= 2 && g[r][c - 1].k === k && g[r][c - 2].k === k) || (r >= 2 && g[r - 1][c].k === k && g[r - 2][c].k === k));
        g[r][c] = tile(k);
      }
    }
    let placed = 0, guard = 0;
    while (placed < crates && guard++ < 200) {
      const r = 1 + Math.floor(rng() * (rows - 1)), c = Math.floor(rng() * cols);
      if (g[r][c].k !== CRATE) { g[r][c] = tile(CRATE); placed++; }
    }
    if (findMove(g)) return g;
  }
  throw new Error('could not build a playable board');
}

export function findRuns(g) {
  const rows = g.length, cols = g[0].length, runs = [];
  const scan = (len, get, dir) => {
    let start = 0;
    for (let i = 1; i <= len; i++) {
      const same = i < len && get(i).t.k === get(start).t.k && get(start).t.k !== CRATE;
      if (!same) {
        if (i - start >= 3 && get(start).t.k !== CRATE) {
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

export function canSwap(g, a, b) {
  if (Math.abs(a.r - b.r) + Math.abs(a.c - b.c) !== 1) return false;
  const ta = g[a.r] && g[a.r][a.c], tb = g[b.r] && g[b.r][b.c];
  return !!ta && !!tb && ta.k !== CRATE && tb.k !== CRATE;
}

export function swap(g, a, b) {
  const t = g[a.r][a.c]; g[a.r][a.c] = g[b.r][b.c]; g[b.r][b.c] = t;
}

// A swap that would make a match, or null.
export function findMove(g) {
  const rows = g.length, cols = g[0].length;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    for (const [dr, dc] of [[0, 1], [1, 0]]) {
      const a = { r, c }, b = { r: r + dr, c: c + dc };
      if (b.r >= rows || b.c >= cols || !canSwap(g, a, b)) continue;
      swap(g, a, b);
      const ok = findRuns(g).length > 0;
      swap(g, a, b);
      if (ok) return [a, b];
    }
  }
  return null;
}

// Resolve one round of matches: clear, set off specials, drop, refill.
// `moved` lists the cells the player just touched, so a new special lands there.
// Returns null when nothing matches, else what happened:
//   { cleared:[{r,c,k,s}], counts:{k:n}, made:[{r,c,s}], crates:n }
export function step(g, kinds, rng, moved = []) {
  const runs = findRuns(g);
  if (!runs.length) return null;
  const rows = g.length, cols = g[0].length;
  const key = (r, c) => r * cols + c;
  const clear = new Set(), made = [];

  for (const run of runs) {
    run.cells.forEach(([r, c]) => clear.add(key(r, c)));
    if (run.cells.length >= 4) {
      const spot = run.cells.find(([r, c]) => moved.some(m => m.r === r && m.c === c)) || run.cells[Math.floor(run.cells.length / 2)];
      const t = g[spot[0]][spot[1]];
      if (!t.s && !made.some(m => m.r === spot[0] && m.c === spot[1])) {
        made.push({ r: spot[0], c: spot[1], s: run.cells.length >= 5 ? 'jar' : run.dir });
      }
    }
  }
  // Specials already on the board go off, and may set off others.
  const queue = [...clear];
  const add = (r, c) => { const k = key(r, c); if (!clear.has(k)) { clear.add(k); queue.push(k); } };
  while (queue.length) {
    const k = queue.pop(), r = Math.floor(k / cols), c = k % cols, t = g[r][c];
    if (made.some(m => m.r === r && m.c === c)) continue;
    if (t.s === 'h') for (let j = 0; j < cols; j++) add(r, j);
    if (t.s === 'v') for (let j = 0; j < rows; j++) add(j, c);
    if (t.s === 'jar') for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) if (g[i][j].k === t.k) add(i, j);
  }
  // Crates next to a cleared tile break too.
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
  // Gravity and refill.
  for (let c = 0; c < cols; c++) {
    let write = rows - 1;
    for (let r = rows - 1; r >= 0; r--) {
      const t = g[r][c];
      if (!t) continue;
      t.fall = write - r;
      if (write !== r) { g[write][c] = t; g[r][c] = null; }
      write--;
    }
    const gap = write + 1;
    for (let r = write; r >= 0; r--) { g[r][c] = tile(Math.floor(rng() * kinds)); g[r][c].fall = gap; }
  }
  return { cleared, counts, made, crates };
}

// Fresh tiles when the shelf has no move left. Crates are cleared away.
export function reshuffle(g, kinds, rng) {
  const fresh = createBoard(g.length, g[0].length, kinds, rng, 0);
  for (let r = 0; r < g.length; r++) g[r] = fresh[r];
  return g;
}
