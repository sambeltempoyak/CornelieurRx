// A newer version takes over by itself, but only when nothing is going on (src/ui/newer.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { watchNewer } from '../src/ui/newer.js';

function phone({ waiting = false, controlled = true, quiet = true, store = new Map() } = {}) {
  const on = {}, listen = (o, n) => (what, f) => { (on[n + what] = on[n + what] || []).push(f); }, fire = (k, e) => (on[k] || []).forEach(f => f(e));
  const it = { log: [], t: 1e6, quiet, offered: null, hidden: false, fire, store };
  const worker = () => ({ state: 'installing', addEventListener: listen(null, 'worker:'), postMessage: m => { it.log.push(m); } });
  const reg = { waiting: waiting ? worker() : null, installing: null, addEventListener: listen(null, 'reg:'), update: () => { it.log.push('asked'); return Promise.resolve(); } };
  const sw = { controller: controlled ? {} : null, addEventListener: listen(null, 'sw:') };
  it.stop = watchNewer(reg, { sw, quiet: () => it.quiet, save: () => it.log.push('saved'), leave: () => it.log.push('opened anew'), offer: open => { it.log.push('offered'); it.offered = open; }, now: () => it.t,
    doc: { get hidden() { return it.hidden; }, addEventListener: listen(null, 'doc:') }, store: { getItem: k => store.get(k) || null, setItem: (k, v) => store.set(k, v) } });
  it.arrive = () => { const w = reg.installing = worker(); fire('reg:updatefound'); w.state = 'installed'; reg.waiting = w; on['worker:statechange'].at(-1)(); };
  it.sleep = ms => { it.hidden = true; fire('doc:visibilitychange'); it.t += ms; it.hidden = false; fire('doc:visibilitychange'); };
  it.touch = () => fire('doc:pointerdown'); it.charge = () => fire('sw:controllerchange');
  return it;
}
test('before the game is touched, a newer version opens by itself, with the game saved first', () => {
  const p = phone(); p.arrive(); assert.deepEqual(p.log, ['saved', 'take over']); p.charge(); assert.deepEqual(p.log, ['saved', 'take over', 'opened anew']); p.stop();
});
test('one that was already waiting opens at the start', () => { const p = phone({ waiting: true }); p.charge(); assert.deepEqual(p.log, ['saved', 'take over', 'opened anew']); p.stop(); });
test('a game in use is not changed: it is offered once, and opens after a sleep', () => {
  const p = phone(); p.touch(); p.arrive(); assert.deepEqual(p.log, ['offered']);
  p.sleep(5000); assert.deepEqual(p.log, ['offered']);                       // a short look at a message is no sleep
  p.sleep(60000); assert.deepEqual(p.log.slice(0, 3), ['offered', 'saved', 'take over']); p.stop();
  const q = phone(); q.touch(); q.arrive(); q.offered(); q.charge(); assert.deepEqual(q.log, ['offered', 'saved', 'take over', 'opened anew']); q.stop();
});
test('in a shift, a run, a puzzle or under a card nothing happens, not even after a sleep', () => {
  const p = phone({ quiet: false }); p.arrive(); p.sleep(600000); assert.deepEqual(p.log, ['asked']);
  p.quiet = true; p.touch(); p.sleep(1000); assert.deepEqual(p.log, ['asked', 'offered']); p.stop();
});
test('the game asks the site for a newer version right after opening', async () => { const p = phone(); await new Promise(r => setTimeout(r, 1300)); assert.deepEqual(p.log, ['asked']); p.stop(); });
test('waking up, it asks again, at most once a minute', () => {
  const p = phone(); p.sleep(30000); assert.deepEqual(p.log, []); p.sleep(40000); p.sleep(5000); assert.deepEqual(p.log, ['asked']); p.stop();
});
test('the very first visit is not opened twice, and no version can open the game over and over', () => {
  const p = phone({ controlled: false }); p.charge(); assert.deepEqual(p.log, []); p.stop();
  const store = new Map(), a = phone({ store }); a.arrive(); a.charge(); a.stop();
  const b = phone({ store }); b.t += 9000; b.arrive(); assert.deepEqual(b.log, ['offered']); b.stop();
});
test('another window opened the newer version: this one follows when it is quiet', () => { const p = phone({ quiet: false }); p.charge(); assert.deepEqual(p.log, []); p.quiet = true; p.sleep(30000); assert.deepEqual(p.log, ['saved', 'opened anew']); p.stop(); });
test('the worker waits until it is told', () => {
  const sw = readFileSync(new URL('../tools/sw.src.js', import.meta.url), 'utf8');
  assert.equal([...sw.matchAll(/skipWaiting/g)].length, 1); assert.match(sw, /if \(e\.data === 'take over'\) self\.skipWaiting\(\)/);
});
