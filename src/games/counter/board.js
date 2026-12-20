/* Match-3 board logic. Pure: no DOM, rng and spawn weights are injected,
   so the shelf can follow the supply simulation (a short medicine is rare). */
export const COLS = 7, ROWS = 8;

export function makeBoard(rng, weights, cols = COLS, rows = ROWS) {
  const pick = () => rng.weighted(weights);
  for (let attempt = 0; attempt < 50; attempt++) {
    const g = [];
    for (let r = 0; r < rows; r++) {
      g[r] = [];
      for (let c = 0; c < cols; c++) {
        let k, guard = 0;
        do { k = pick(); guard++; }
        while (guard < 30 && ((c >= 2 && g[r][c - 1].k === k && g[r][c - 2].k === k) || (r >= 2 && g[r - 1][c].k === k && g[r - 2][c].k === k)));
        g[r][c] = { k, oy: 0, a: 1 };
      }
    }
    if (findMatches(g).size === 0 && hasMove(g)) return g;
  }
  throw new Error('could not build a playable board');
}

/* Returns a Set of cell indexes (r*cols+c) in runs of 3+. */
export function findMatches(g) {
  const rows = g.length, cols = g[0].length, m = new Set();
  for (let r = 0; r < rows; r++) {
    let run = 1;
    for (let c = 1; c <= cols; c++) {
      if (c < cols && g[r][c] && g[r][c - 1] && g[r][c].k === g[r][c - 1].k) run++;
      else { if (run >= 3) for (let j = c - run; j < c; j++) m.add(r * cols + j); run = 1; }
    }
  }
  for (let c = 0; c < cols; c++) {
    let run = 1;
    for (let r = 1; r <= rows; r++) {
      if (r < rows && g[r][c] && g[r - 1][c] && g[r][c].k === g[r - 1][c].k) run++;
      else { if (run >= 3) for (let j = r - run; j < r; j++) m.add(j * cols + c); run = 1; }
    }
  }
  return m;
}

/* Longest run in the last match, for the 4+ bonus. */
export function longestRun(g, matches) {
  const cols = g[0].length; let best = 0;
  const has = (r, c) => matches.has(r * cols + c);
  matches.forEach(i => {
    const r = Math.floor(i / cols), c = i % cols;
    let h = 1; while (has(r, c + h) && g[r][c + h].k === g[r][c].k) h++;
    let v = 1; while (has(r + v, c) && g[r + v] && g[r + v][c].k === g[r][c].k) v++;
    best = Math.max(best, h, v);
  });
  return best;
}

export function swap(g, a, b) { const t = g[a.r][a.c]; g[a.r][a.c] = g[b.r][b.c]; g[b.r][b.c] = t; }
export const adjacent = (a, b) => Math.abs(a.r - b.r) + Math.abs(a.c - b.c) === 1;

export function hasMove(g) {
  const rows = g.length, cols = g[0].length;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    for (const [dr, dc] of [[0, 1], [1, 0]]) {
      const r2 = r + dr, c2 = c + dc; if (r2 >= rows || c2 >= cols) continue;
      swap(g, { r, c }, { r: r2, c: c2 });
      const ok = findMatches(g).size > 0;
      swap(g, { r, c }, { r: r2, c: c2 });
      if (ok) return true;
    }
  }
  return false;
}

/* Count matched tiles per kind. */
export function countKinds(g, matches) {
  const cols = g[0].length, counts = {};
  matches.forEach(i => { const k = g[Math.floor(i / cols)][i % cols].k; counts[k] = (counts[k] || 0) + 1; });
  return counts;
}

/* Remove matches, drop tiles, refill from the top. Sets tile.oy to the
   distance each tile fell (negative = rows above), for the view to tween. */
export function collapse(g, matches, rng, weights) {
  const rows = g.length, cols = g[0].length;
  matches.forEach(i => { g[Math.floor(i / cols)][i % cols] = null; });
  for (let c = 0; c < cols; c++) {
    let w = rows - 1;
    for (let r = rows - 1; r >= 0; r--) {
      const t = g[r][c];
      if (t) { if (w !== r) { g[w][c] = t; g[r][c] = null; t.oy = r - w; } w--; }
    }
    for (let r = w; r >= 0; r--) g[r][c] = { k: rng.weighted(weights), oy: -(w + 1), a: 1 };
  }
}
