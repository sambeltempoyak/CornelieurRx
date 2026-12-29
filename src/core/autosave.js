// When the game goes up to the cloud, and which of two games is the further one.
// No storage and no network in here, so every rule can be tested by itself.
//
// The phone keeps every change at once. The cloud gets the whole game in one
// parcel: soon after something is added, within a minute for small things,
// never two parcels closer together than GAP, and nothing at all while
// nothing changes.
export const BIG_WAIT = 5000;      // a building, a find, a purchase, a finished shift, jog or puzzle: a burst of them travels together
export const SMALL_WAIT = 60000;   // a plot moved, a dress changed, a setting
export const GAP = 20000;          // the least time between two uploads
export const RETRY = [30000, 60000, 120000, 300000, 600000]; // after a failure: slower each time, for as long as it takes
export const AWAY = 120000;        // back after this long: ask whether another phone went on

const BIG = new Set(['gain', 'upgrade', 'rank', 'title', 'wardrobe', 'case', 'post', 'game', 'reset']);
export const waitFor = what => (BIG.has(what) ? BIG_WAIT : SMALL_WAIT);
// Up to a fifth later at random, so that phones which lost the server together do not all come back together.
export const retryWait = (tries, r = Math.random()) => Math.round(RETRY[Math.min(tries, RETRY.length) - 1] * (1 + r / 5));

// One timer. A later change never pushes an earlier appointment back.
export function planner(run) {
  let timer = 0, due = 0, last = -Infinity;
  const stop = () => { clearTimeout(timer); timer = 0; };
  return {
    stop,
    sent() { last = Date.now(); },
    plan(ms) {
      const now = Date.now(), at = Math.max(now + ms, last + GAP);
      if (timer && due <= at) return;
      stop(); due = at;
      timer = setTimeout(() => { timer = 0; run(); }, at - now);
    },
  };
}

const n = v => +v || 0;
const has = (a, b) => (Array.isArray(b) ? b : []).every(x => (Array.isArray(a) ? a : []).includes(x));
// What a game holds, with the things it only keeps for a later version (store.js, s.kept).
function withKept(g) {
  g = g || {}; const k = g.kept; if (!k) return g;
  const levels = { ...(g.levels || {}) };
  for (const [id, lv] of Object.entries(k.levels || {})) levels[id] = Math.max(n(levels[id]), n(lv));
  return { ...g, levels, owned: [...(g.owned || []), ...(k.owned || [])], hairs: [...(g.hairs || []), ...(k.hairs || [])], jewels: [...(g.jewels || []), ...(k.jewels || [])] };
}
// The tailor's colours: all b has are in a, unless a gave them away since; and what b gave away, a gave away too.
function coloursIn(a, b) {
  const l = (g, k, id) => (g[k] || {})[id] || [];
  return Object.keys(b.dropped || {}).every(id => has(l(a, 'dropped', id), l(b, 'dropped', id)))
    && Object.keys(b.colours || {}).every(id => l(b, 'colours', id).every(c => l(a, 'colours', id).includes(c) || (l(a, 'dropped', id).includes(c) && !l(b, 'dropped', id).includes(c))));
}
// Game a holds everything game b has reached: then b can go without asking anyone. Money is not compared: it is spent.
export function covers(a, b) {
  a = withKept(a); b = withKept(b);
  return ['shifts', 'jogs', 'jogTotal', 'health', 'known'].every(k => n(a[k]) >= n(b[k]) - 1e-6)
    && Object.entries(b.levels || {}).every(([id, lv]) => n((a.levels || {})[id]) >= n(lv))
    && ['owned', 'hairs', 'statues', 'plushies', 'herbs', 'jewels'].every(k => has(a[k], b[k]))
    && coloursIn(a, b)
    && Object.entries(b.cleared || {}).every(([k, v]) => n((a.cleared || {})[k]) >= n(v))
    && Object.entries(b.times || {}).every(([k, t]) => n(((a.times || {})[k] || {}).n) >= n(t && t.n))
    && Object.keys(b.decided || {}).every(id => id in (a.decided || {}));
}
