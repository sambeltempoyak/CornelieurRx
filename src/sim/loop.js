// What ties one shift to the next. Pure rules, no DOM, so they can be tested.
//
// Every rule here only ever gives. Nothing runs out, nothing counts down,
// nothing is lost by staying away: a missed day costs nothing.
//
//   TOOLS     a finished mixture leaves a tool in her drawer, to use when she likes
//   REGULARS  clients come back, and those served often say thank you
//   POST      the first visit of a day finds a letter with a true story in it
//   CHOICES   at closing time she picks what kind of day comes next
//   STARTERS  a jog leaves special pieces on the next shelf
//
// Saved in S (core/store.js): tools {id: n}, clients {client id: orders}, post {day, n}.
// Older saves have none of them, so every reader here copes with nothing.
import { DAYS, DAYS_FROM, dayFor } from './balance.js';

/* ---------- tools ---------- */
export const TOOLS = {
  tweezers: { name: 'Tweezers', does: 'Tap a pill: it goes to its jar, with every pill of its colour that touches it.' },
  shaker: { name: 'Shaker', does: 'Shakes the whole shelf into a better order. Special pieces stay.' },
};
export const TOOL_CAP = 3;   // of each; a full drawer turns the next one into money
export const toolAfter = batch => (batch % 2 ? 'shaker' : 'tweezers');  // the first mixture of a shift gives tweezers
export const toolsOf = s => Object.fromEntries(Object.keys(TOOLS).map(id => [id, Math.max(0, Math.min(TOOL_CAP, Math.floor(+((s && s.tools) || {})[id] || 0)))]));
export function addTool(s, id) { const t = toolsOf(s); if (t[id] >= TOOL_CAP) return null; return { ...t, [id]: t[id] + 1 }; }

// The pills touching (r, c) that share its class: what the tweezers lift.
export function cluster(g, r, c) {
  const t = g[r] && g[r][c]; if (!t || t.k < 0) return [];
  const out = [], seen = new Set(), todo = [[r, c]];
  while (todo.length) {
    const [y, x] = todo.pop(), key = y + ',' + x;
    if (seen.has(key) || !g[y] || !g[y][x] || g[y][x].k !== t.k) continue;
    seen.add(key); out.push({ r: y, c: x });
    todo.push([y + 1, x], [y - 1, x], [y, x + 1], [y, x - 1]);
  }
  return out;
}

/* ---------- regulars ---------- */
// Orders served to one client, and what the thank-you is worth (a share of the order it comes with).
// It is a gift to the Foundation: a pharmacist in the NHS may not take one herself (docs/economy.md).
export const REGULARS = [
  { at: 2, pay: 0.25, person: 'Knows her by name', place: 'Has ordered again' },
  { at: 5, pay: 0.5, person: 'A regular', place: 'A regular client' },
  { at: 10, pay: 1, person: 'A friend of the counter', place: 'Orders from her first' },
  { at: 20, pay: 2, person: 'Practically family', place: 'Orders from nobody else' },
];
export const KNOWN_SHARE = 0.45;   // how often a client she already knows is the one who comes
export const servedOf = (s, id) => Math.max(0, Math.floor(+((s && s.clients) || {})[id] || 0));
export const regularLevel = n => REGULARS.filter(r => n >= r.at).length;     // 0 to 4
export const regularNext = n => REGULARS.find(r => n < r.at) || null;
// One more order for client `id`: the new count, and the step reached with it, if any.
export function serveClient(s, id) {
  const n = servedOf(s, id) + 1, step = REGULARS.findIndex(r => r.at === n);
  return { clients: { ...((s && s.clients) || {}), [id]: n }, n, step };
}
// Which of the clients that fit comes in: often somebody she knows.
export function drawClient(pool, s, r1 = Math.random(), r2 = Math.random()) {
  const known = pool.filter(c => servedOf(s, c.id) > 0), from = known.length && r1 < KNOWN_SHARE ? known : pool;
  return from[Math.floor(r2 * from.length) % from.length];
}

/* ---------- the morning post ---------- */
export const POST = { pay: 0.5, step: 37 };   // money in it: half an ordinary day, taken while she was away; stories are taken 37 apart, so topics vary
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const postDue = (s, today = dayKey()) => !!s && s.shifts > 0 && ((s.post || {}).day !== today);
export const postStory = (n, total) => (total ? (n * POST.step) % total : 0);

/* ---------- what kind of day comes next ---------- */
// Two to choose from: the one whose turn it is, and one other. Never the day just worked.
export function dayChoices(n, last = null, r = Math.random()) {
  if (n < DAYS_FROM) return [dayFor(n)];
  const ids = Object.keys(DAYS), turn = dayFor(n), first = turn === last ? ids.find(d => d !== last && d !== 'plain') : turn;
  const rest = ids.filter(d => d !== first && d !== last);
  return [first, rest[Math.floor(r * rest.length) % rest.length]];
}

/* ---------- special pieces she did not have to make ---------- */
// Special pieces already on the shelf when a shift opens, by how fresh she is (sim/focus.js).
const KINDS = ['h', 'fly', 'v', 'bomb'];
export function placeStarters(g, n, rng = Math.random) {
  const free = g.flatMap((row, r) => row.map((t, c) => ({ t, r, c }))).filter(x => x.t.k >= 0 && !x.t.s), out = [];
  for (let i = 0; i < n && free.length; i++) { const x = free.splice(Math.floor(rng() * free.length), 1)[0]; x.t.s = KINDS[Math.floor(rng() * KINDS.length)]; out.push({ r: x.r, c: x.c, s: x.t.s }); }
  return out;
}
// The shelf is never left without a special piece: when the last one has gone off she finds another in the
// drawer. So there is always something that helps, and always a move. Answers the piece it put down, if any.
export const hasSpecial = g => g.some(row => row.some(t => t.k >= 0 && t.s));
export const keepSpecial = (g, rng = Math.random) => (hasSpecial(g) ? null : placeStarters(g, 1, rng)[0] || null);
