/* Tiny event bus: games publish, the shell and other games listen. */
const subs = new Map();
export function on(evt, fn) { if (!subs.has(evt)) subs.set(evt, new Set()); subs.get(evt).add(fn); return () => subs.get(evt).delete(fn); }
export function emit(evt, payload) { (subs.get(evt) || []).forEach(fn => fn(payload)); }
