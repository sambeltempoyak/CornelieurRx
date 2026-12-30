// Oxford Street must not blink: no two pieces of different colour may lie in exactly the same place, on the street, a sign, a bus or a cab (docs/shops.md, "Nothing in the same place twice").
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.matchMedia ||= () => ({ matches: false });
const { makeStreet, UNITS, Build, Lights } = await import('../src/ui/street3d.js'), { SHOPS } = await import('../src/ui/shop-art.js'), { SIGNS } = await import('../src/ui/street-signs.js');

const NEAR = .0003, CELL = 1.2;      // metres: closer than this counts as the same place. Less than 3 square centimetres does not count: pearls of one string touch
const area = P => P.reduce((s, a, i) => { const b = P[(i + 1) % P.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
const cut = (P, a, b) => { const o = [], side = p => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]); P.forEach((p, i) => { const q = P[(i + 1) % P.length], x = side(p), y = side(q); if (x >= 0) o.push(p); if (x * y < 0) o.push([p[0] + (q[0] - p[0]) * x / (x - y), p[1] + (q[1] - p[1]) * x / (x - y)]); }); return o; };
function twice({ p, c, k, i: ix }) {
  const all = [], cells = new Map(), seen = new Set(), found = [];
  for (let t = 0; t < ix.length; t += 3) {
    const v = [0, 1, 2].map(j => p.slice(ix[t + j] * 3, ix[t + j] * 3 + 3)), e = v[1].map((x, j) => x - v[0][j]), f = v[2].map((x, j) => x - v[0][j]); let n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; const L = Math.hypot(...n); if (L < 1e-5) continue; n = n.map(x => x / L);
    const m = n.map(Math.abs), ax = m.indexOf(Math.max(...m)), P = v.map(x => x.filter((_, j) => j !== ax)); if (n[ax] < 0) n = n.map(x => -x); if (area(P) < 0) P.reverse(); const lo = j => Math.min(...P.map(x => x[j])), hi = j => Math.max(...P.map(x => x[j])), id = all.length; all.push({ v, n, P, q: ix[t], box: [lo(0), hi(0), lo(1), hi(1)] });
    const d = v.map(x => x[ax]), at = x => Math.floor(x / CELL); for (let x = at(lo(0)); x <= at(hi(0)); x++) for (let y = at(lo(1)); y <= at(hi(1)); y++) for (let z = Math.floor(Math.min(...d) * 2 - .02); z <= Math.floor(Math.max(...d) * 2 + .02); z++) { const K = `${ax},${x},${y},${z}`; if (!cells.has(K)) cells.set(K, []); cells.get(K).push(id); }
  }
  for (const l of cells.values()) for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
    const a = all[l[i]], b = all[l[j]], A = a.box, B = b.box; if (A[1] <= B[0] || B[1] <= A[0] || A[3] <= B[2] || B[3] <= A[2] || a.n[0] * b.n[0] + a.n[1] * b.n[1] + a.n[2] * b.n[2] < .99995) continue;
    if (b.v.some(x => Math.abs(a.n.reduce((s, n, o) => s + n * (x[o] - a.v[0][o]), 0)) > NEAR) || (k[a.q * 2] === k[b.q * 2] && [0, 1, 2].every(o => Math.abs(c[a.q * 3 + o] - c[b.q * 3 + o]) < .004))) continue;
    const K = l[i] * 1e6 + l[j]; if (seen.has(K)) continue; seen.add(K); let P = a.P; for (let e = 0; e < 3 && P.length; e++) P = cut(P, b.P[e], b.P[(e + 1) % 3]); if (P.length > 2 && Math.abs(area(P)) > 3e-4) found.push(a.v[0].map(x => x.toFixed(2)).join(' '));
  }
  return found;
}
test('no two pieces of the street lie in the same place', () => {
  const w = makeStreet(SHOPS, () => ['#C8324A', '#E9A98C', '#5B7FB8', '#F0D08A'], {}); let n = 0;
  w.group.traverse(o => { const g = o.geometry, a = g && g.attributes; if (!o.isMesh || !a.kind) return; n++; const f = twice({ p: [...a.position.array], c: a.color.array, k: a.kind.array, i: g.index.array }); assert.equal(f.length, 0, `${f.length} places would blink, for example at ${f.slice(0, 3).join(' | ')}`); });
  assert.ok(n > 8);
});
test('nor of any sign she can hang', () => UNITS.forEach((q, i) => { for (const g of SIGNS[q.id]) { const B = new Build(); g.make(B, new Lights(), q.s, i + 1, { ...g, ...g.drawn }); const f = twice(B); assert.equal(f.length, 0, `${q.id} ${g.id}: ${f.slice(0, 3).join(' | ')}`); } }));
