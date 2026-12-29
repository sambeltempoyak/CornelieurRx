// What rests when the game is left, and when nobody touches it (docs/battery.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const root = new URL('../src/', import.meta.url), read = f => readFileSync(new URL(f, root), 'utf8');
const files = ['ui/', 'screens/', 'core/', ''].flatMap(d => readdirSync(new URL(d, root)).filter(f => f.endsWith('.js')).map(f => d + f));

// a page that can be left and come back to, a clock that can be put forward, and pictures that are asked for by hand
const on = {}, wins = {}, moving = []; let hidden = false, ahead = 0, pictures = [];
const real = performance.now.bind(performance); performance.now = () => real() + ahead;
globalThis.document = { get hidden() { return hidden; }, addEventListener: (n, f) => { (on[n] ||= new Set()).add(f); }, removeEventListener: (n, f) => { on[n].delete(f); }, getElementById: () => null, getAnimations: () => moving };
globalThis.window = { addEventListener: (n, f) => { (wins[n] ||= new Set()).add(f); } };
globalThis.requestAnimationFrame = f => { pictures.push(f); return pictures.length; }; globalThis.cancelAnimationFrame = n => { pictures[n - 1] = () => {}; };
const show = is => { hidden = !is; for (const f of [...on.visibilitychange]) f(); }, touch = () => { for (const f of wins.pointerdown) f({}); }, nap = ms => new Promise(r => setTimeout(r, ms));
const picture = () => { const p = pictures; pictures = []; for (const f of p) f(performance.now()); };

const rest = await import('../src/ui/rest.js');

test('a clock stops when the game is left and goes on when it is back', async () => {
  let n = 0; const stop = rest.every(10, () => { n++; });
  await nap(60); assert.ok(n > 1); show(false); const m = n; await nap(60); assert.equal(n, m, 'nothing in the background');
  show(true); await nap(60); assert.ok(n > m); stop(); const k = n; show(false); show(true); await nap(40); assert.equal(n, k, 'stopped is stopped');
});
test('an errand that falls due in the background waits for the way back, and is done once', async () => {
  let n = 0; rest.whenShown(() => { n++; }); assert.equal(n, 1); rest.later(() => { n++; }, 5); show(false); await nap(30); assert.equal(n, 1); show(true); assert.equal(n, 2); show(false); show(true); assert.equal(n, 2);
});
test('without wireRest() the pace never changes: another app draws her with these files', () => {
  ahead += 9e5; assert.equal(rest.calm(), 0); assert.equal(rest.gap(30, 80), 30);
});
test('the pace falls little by little from twenty seconds to a minute, and a touch brings it back at once', async () => {
  rest.wireRest(); assert.equal(rest.gap(30, 80), 30); ahead += 19000; assert.equal(rest.calm(), 0); ahead += 21000; assert.ok(Math.abs(rest.calm() - .5) < .01); ahead += 60000; assert.equal(rest.gap(30, 80), 80);
  let n = 0; rest.nextPicture(() => { n++; }, 5000); assert.equal(pictures.length, 0, 'the screen is not woken for it'); touch(); assert.equal(pictures.length, 1, 'the touch does not wait'); picture(); assert.equal(n, 1); assert.equal(rest.calm(), 0);
  const q = rest.nextPicture(() => { n++; }, 5000), r = rest.nextPicture(() => { n++; }); rest.noPicture(q); rest.noPicture(r); touch(); picture(); assert.equal(n, 1, 'called off');
});
test('the watch counts what is in front of her: not the time away, not under a sheet, not a phone forgotten on the table', async () => {
  const { watch, LEFT } = await import('../src/ui/watch.js'); let sum = 0, up = true; const w = watch(() => up, ms => { sum += ms; }), is = (want, why) => { assert.ok(Math.abs(sum - want) < 60, `${why}: ${sum}, not ${want}`); sum = 0; };
  touch(); w.start(); ahead += 900; w.look(); is(900, 'in front of her'); ahead += 500; up = false; w.look(); up = true; is(0, 'under a sheet'); ahead += 700; w.look(); is(700, 'and on');
  ahead += 400; show(false); is(400, 'up to the moment she leaves'); ahead += 600000; w.look(); show(true); touch(); w.look(); is(0, 'ten minutes away'); ahead += 50000; w.look(); is(2000, 'a look that comes late counts two seconds at most');
  ahead += LEFT; w.look(); is(0, 'nobody has touched it for minutes'); touch(); w.look(); sum = 0; ahead += 1000; w.look(); is(1000, 'somebody is there again');
  ahead += 300; w.stop(); is(300, 'the last moment counts too'); const waits = on.visibilitychange.size; const v = watch(() => true, () => {}); v.stop(); assert.equal(on.visibilitychange.size, waits, 'stopped is gone');
});
test('sound: the engine sleeps when the game is left, however quickly', async () => {
  // an engine that takes a moment for each change, and loses the order to stop while it is still starting, as Chromium does
  let engine; class Param { setValueAtTime() {} setTargetAtTime() {} cancelScheduledValues() {} linearRampToValueAtTime() {} exponentialRampToValueAtTime() {} }
  const node = () => new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === 'connect' ? x => x : /^(start|stop|disconnect|addEventListener)$/.test(k) ? () => {} : (o[k] = new Param())), set: (o, k, v) => { o[k] = v; return true; } });
  globalThis.AudioContext = class { constructor() { engine = this; this.state = 'suspended'; this.sampleRate = 100; this.destination = {}; this.told = []; this.starting = false; return new Proxy(this, { get: (o, k) => (k in o ? o[k] : /^create(?!Buffer$)/.test(String(k)) ? node : undefined), set: (o, k, v) => { o[k] = v; return true; } }); }
    get currentTime() { return real() / 1000; } addEventListener(w, f) { this.told.push(f); } createBuffer(a, n) { return { getChannelData: () => new Float32Array(n), duration: 1 }; }
    become(s, ms) { return new Promise(ok => setTimeout(() => { if (this.state !== s) { this.state = s; for (const f of this.told) f(); } ok(); }, ms)); }
    resume() { this.starting = true; return this.become('running', 20).then(() => { this.starting = false; }); }
    suspend() { return this.starting && this.state !== 'running' ? Promise.resolve() : this.become('suspended', 5); } };
  globalThis.fetch = () => Promise.reject(new Error('no signal'));
  const s = await import('../src/ui/sound.js'); s.setTracks([]); s.initSound(); const tap = () => { for (const f of on.pointerdown) f({ target: {} }); };
  tap(); await nap(60); assert.equal(engine.state, 'running');
  show(false); await nap(40); assert.equal(engine.state, 'suspended'); show(true); await nap(60); assert.equal(engine.state, 'running', 'and is back with the game');
  show(false); await nap(40); show(true); show(false); await nap(90); assert.equal(engine.state, 'suspended', 'there and back again in no time');
  show(true); show(false); show(true); await nap(90); assert.equal(engine.state, 'running');
  s.setSound({ sfx: false, music: false }); await nap(1000); assert.equal(engine.state, 'suspended', 'switched off is off'); show(false); show(true); await nap(60); assert.equal(engine.state, 'suspended');
  s.setSound({ sfx: true, music: false }); await nap(60); assert.equal(engine.state, 'running'); s.setSound({ sfx: false, music: false }); await nap(960);
});
test('nobody makes a clock that goes on in the background', () => {
  const may = new Set(['ui/rest.js', 'ui/newer.js']);      // newer.js is tried with a page of its own and stops its clock itself
  assert.deepEqual(files.filter(f => /setInterval\(/.test(read(f)) && !may.has(f)), [], 'use every() of ui/rest.js, see docs/battery.md');
});
test('the street does not take the calm pace for a slow phone', () => { assert.match(read('ui/street3d.js'), /dt > \.048 && !calm\(\)/); });
test.after(() => show(false));      // left: every clock has stopped, so the test can end
