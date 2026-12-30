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
// figure: openKit()'s answer. kit: has(), kept(), url(), load() of core/kit.js. want(): ids in the order they are wished for, asked anew before each piece.
// light: a promise, the light kit is all here. calm(): awaited before each parcel.
export async function dress4k(figure, kit, { want, light = null, calm = null }) {
  const list = await fetch(await kit.url('hd.json')).then(r => r.json()), todo = whole(list, kit.has); let done = 0;
  const better = p => { if (figure.better(p.id, { files: p.files, set: p.set, url: kit.url })) done++; };
  const take = p => todo.splice(todo.indexOf(p), 1);
  // what this laptop already has from another day is worn at once
  for (const p of todo.slice()) if ((await Promise.all(p.files.map(kit.kept))).every(Boolean)) { take(p); better(p); }
  if (light) await light;
  while (todo.length) {
    const ids = want(), rank = p => { const i = ids.indexOf(p.id); return i < 0 ? ids.length : i; }, p = todo.reduce((a, b) => (rank(b) < rank(a) ? b : a));
    await kit.load(n => p.files.includes(n), () => {}, 1, calm); take(p); better(p);
  }
  return done;
}
