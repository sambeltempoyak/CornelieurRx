// Each toy is sewn once, when it is first asked for, in a worker where the browser has one.
const made = {}, waiting = {}; let worker = null, tried = false;
function hire() {
  if (tried) return worker; tried = true;
  try { worker = new Worker(new URL('./plush-work.js', import.meta.url), { type: 'module' }); worker.onmessage = e => { const go = waiting[e.data.id]; delete waiting[e.data.id]; if (go) go(e.data); }; worker.onerror = () => { worker = null; for (const id of Object.keys(waiting)) { const go = waiting[id]; delete waiting[id]; here(id).then(go); } }; } catch (e) { worker = null; }
  return worker;
}
const here = id => import('./plush-shape.js').then(m => m.toy(id));
export const sewn = id => made[id] ||= hire() ? new Promise(ok => { waiting[id] = ok; worker.postMessage(id); }) : here(id);
