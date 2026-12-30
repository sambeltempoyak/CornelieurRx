// Her clothes for a laptop: more polygons and 4K pictures (docs/laptop.md). The light kit comes first and the game opens with it, as on a phone.
// After it, one piece at a time, the dense files come and take the place of the light ones: what she wears first, then what is hers, then the shops'.
// A piece counts only when all of its files are there; until then, or if one cannot be read, she goes on in the light one.
//
// hd.json in the dense kit: { v: 1, pieces: { C001: { files: ['C001.glb'], set: {} } } }. files: named like the light files they stand in for.
// set: only where the dense mesh needs other values than the outfit has in kit.json.
export function whole(list, has) {
  const all = (list && list.v === 1 && list.pieces) || {};
  return Object.entries(all).filter(([, p]) => p && Array.isArray(p.files) && p.files.length && p.files.every(has)).map(([id, p]) => ({ id, files: p.files, set: p.set || {} }));
}
// figure: openKit()'s answer. kits: one or more, the finest first; each has(), kept(), url(), load() of core/kit.js. A piece comes from the first that has it.
// want(): ids in the order they are wished for, asked anew before each piece. light: a promise, the light kit is all here. calm(): awaited before each parcel.
// now: a Map, piece -> the kit it is worn from, kept between calls so that nothing is put on twice. go(): false ends it. tell(here, of): how many have arrived.
export async function dress4k(figure, kits, { want, light = null, calm = null, now = new Map(), go = () => true, tell = () => {} }) {
  kits = [].concat(kits); const todo = [], at = new Map(); let done = 0, all = 0;
  const lists = await Promise.all(kits.map(async k => whole(await fetch(await k.url('hd.json')).then(r => r.json()), k.has)));
  const key = k => k.which || k, better = (p, k) => { if (now.get(p.id) === key(k)) return; if (figure.better(p.id, { files: p.files, set: p.set, url: k.url })) { now.set(p.id, key(k)); done++; } };
  const here = async (p, k) => (await Promise.all(p.files.map(k.kept))).every(Boolean);
  // what this laptop already has from another day is worn at once: the finest, or the next best until that has come
  for (const [i, k] of kits.entries()) for (const p of lists[i]) if (!at.has(p.id)) {
    at.set(p.id, 1); all++; if (await here(p, k)) { if (!go()) return done; better(p, k); continue; }
    todo.push({ ...p, kit: k }); if (now.has(p.id)) continue;
    for (const [j, l] of kits.entries()) { const q = j > i && lists[j].find(x => x.id === p.id); if (q && await here(q, l)) { if (!go()) return done; better(q, l); break; } }
  }
  tell(all - todo.length, all);
  if (light) await light;
  while (todo.length && go()) {
    const ids = want(), rank = p => { const i = ids.indexOf(p.id); return i < 0 ? ids.length : i; }, p = todo.reduce((a, b) => (rank(b) < rank(a) ? b : a));
    await p.kit.load(n => p.files.includes(n), () => {}, 1, calm); if (!go()) break; todo.splice(todo.indexOf(p), 1); better(p, p.kit); tell(all - todo.length, all);
  }
  return done;
}
