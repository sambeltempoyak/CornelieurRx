// Every sound in the game, made in code: no audio files, nothing to download,
// nothing with rights attached. Small effects (taps, matches, coins) and a calm
// lo-fi piece that writes itself as it plays, so it never loops the same way.
//
//   initSound()            once, at boot. Audio starts on her first tap.
//   sfx('coin')            play an effect (names: the keys of FX below)
//   sfx('match', { n: 3 }) the third match of a cascade sounds a step higher
//   music('home')          'home' | 'mansion' | 'counter' | 'jog' | null
//   setTracks([urls])      the recorded pieces that take turns on the calm screens
//   soundButton()          a round on/off button for any screen
//   soundToggles()         two labelled switches (Sounds, Music) for settings
//   soundPrefs(), setSound({ sfx, music })
//
// The music stays in C major and the match notes are C pentatonic, so whatever
// the shelf plays sits inside the tune.

import { every, onRest } from './rest.js';

const KEY = 'crx-sound';
const prefs = { sfx: true, music: true };
try { Object.assign(prefs, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* no storage here */ }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch (e) { /* fine */ } };

let ac = null, master = null, sfxBus = null, musicBus = null, bandBus = null, tuneBus = null, band = null, mood = null, pump = null, atRest = false;
// Recorded pieces for the calm screens (authors and licences: docs/sound.md).
// Nothing is fetched before her first touch, and then only one piece at a time:
// each plays twice through, the next is fetched near the end and the two cross
// over. Until the first arrives, when none can be had, and on the jog, the band plays.
// The 'code:' pieces are not files: they are written as they play (see CODE below).
let TRACKS = [...['florist', 'cat-caffe', 'a-cup-of-tea', 'chill-lofi-inspired', 'cue', 'bartender', 'rainy-forest', 'oceanside'].map(n => `assets/music/${n}.mp3`), 'code:ballad', 'code:latenight'];
const CALM = { home: 1, mansion: 1, counter: 1, shops: 1, games: 1 }, PLAYS = 1;
// The pieces take turns in a shuffled order, each once through, and a visit never opens with the piece the last one heard.
const TUNE_KEY = 'crx-tune';
let order = [], at = -1;
function nextIndex() {
  const n = TRACKS.length; if (n < 2) return 0;
  let last = at >= 0 ? order[at] : -1;
  if (at < 0) { try { last = TRACKS.indexOf(localStorage.getItem(TUNE_KEY)); } catch (e) { /* fine */ } }
  if (++at >= order.length || at === 0) {
    order = TRACKS.map((_, i) => i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    if (order[0] === last) order.push(order.shift());
    at = 0;
  }
  return order[at];
}
let cur = null, nxt = null, skip = false; // a piece: { i, url, state: 'loading' | 'ready' | 'failed', buf, src, g, t0, played }
const listeners = new Set();
const lastAt = {};

/* ---------- small building blocks (work in a live or an offline context) ---------- */
const hz = m => 440 * 2 ** ((m - 69) / 12);
const noiseOf = new WeakMap();
function noiseBuf(c) {
  let b = noiseOf.get(c);
  if (!b) { b = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; noiseOf.set(c, b); }
  return b;
}
// One note: an oscillator with a quick rise and a soft fall; f2 glides the pitch.
function tone(c, out, { t, f, f2 = 0, type = 'sine', a = 0.005, d = 0.2, peak = 0.3, wow = null }) {
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + a + d);
  if (wow) wow.connect(o.detune);
  g.gain.value = 0.0001; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  o.connect(g).connect(out); o.start(t); o.stop(t + a + d + 0.03);
}
// A breath of filtered noise: whooshes, cloth, paper, drums.
function hiss(c, out, { t, d = 0.15, a = 0.005, peak = 0.2, type = 'bandpass', f = 1200, f2 = 0, q = 1 }) {
  const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
  s.buffer = noiseBuf(c); s.loop = true;
  fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f, t);
  if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + a + d);
  g.gain.value = 0.0001; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  s.connect(fl).connect(g).connect(out); s.start(t, Math.random() * 0.9); s.stop(t + a + d + 0.03);
}
// A small wooden bar (marimba): the note, and a quick bright partial on top.
function bar(c, out, t, m, peak = 0.3, d = 0.32) {
  tone(c, out, { t, f: hz(m), d, peak });
  tone(c, out, { t, f: hz(m) * 4, d: d * 0.22, peak: peak * 0.22 });
}
// A little bell: coins, the till.
function bell(c, out, t, m, peak = 0.2, d = 0.5) {
  tone(c, out, { t, f: hz(m), d, peak, type: 'triangle' });
  tone(c, out, { t, f: hz(m) * 2.76, d: d * 0.45, peak: peak * 0.3 });
  tone(c, out, { t, f: hz(m) * 5.4, d: d * 0.2, peak: peak * 0.14 });
}
const PENTA = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96]; // C5 upwards, no half steps

/* ---------- the effects ---------- */
export const FX = {
  // touch
  tap: (c, o, t) => { tone(c, o, { t, f: 920, f2: 700, d: 0.045, peak: 0.16 }); hiss(c, o, { t, d: 0.02, peak: 0.05, type: 'highpass', f: 4000 }); },
  open: (c, o, t) => { hiss(c, o, { t, d: 0.16, a: 0.04, peak: 0.16, f: 500, f2: 2400, q: 0.8 }); tone(c, o, { t: t + 0.02, f: 392, f2: 587, d: 0.12, peak: 0.14 }); },
  close: (c, o, t) => { hiss(c, o, { t, d: 0.12, a: 0.01, peak: 0.14, f: 2200, f2: 500, q: 0.8 }); tone(c, o, { t, f: 587, f2: 392, d: 0.1, peak: 0.12 }); },
  page: (c, o, t) => { hiss(c, o, { t, d: 0.09, a: 0.015, peak: 0.16, type: 'highpass', f: 2500, f2: 5000 }); },
  // the shelf
  swap: (c, o, t) => { tone(c, o, { t, f: 430, f2: 640, d: 0.07, peak: 0.22, type: 'triangle' }); },
  nope: (c, o, t) => { tone(c, o, { t, f: 262, d: 0.09, peak: 0.14, type: 'triangle' }); tone(c, o, { t: t + 0.09, f: 233, d: 0.14, peak: 0.12, type: 'triangle' }); },
  match: (c, o, t, { n = 1 } = {}) => { const i = Math.min(PENTA.length - 2, Math.max(0, n - 1)); bar(c, o, t, PENTA[i], 0.3); bar(c, o, t + 0.06, PENTA[i + 1], 0.22); },
  rocket: (c, o, t) => { hiss(c, o, { t, d: 0.3, a: 0.03, peak: 0.9, f: 400, f2: 5200, q: 2.5 }); tone(c, o, { t, f: 300, f2: 1500, d: 0.26, peak: 0.13, type: 'sawtooth' }); },
  bomb: (c, o, t) => { tone(c, o, { t, f: 170, f2: 48, d: 0.34, peak: 0.38 }); hiss(c, o, { t, d: 0.3, peak: 0.28, type: 'lowpass', f: 2400, f2: 300 }); tone(c, o, { t, f: 340, f2: 120, d: 0.12, peak: 0.16, type: 'triangle' }); },
  jar: (c, o, t) => { [72, 76, 79, 84, 88, 91].forEach((m, i) => bell(c, o, t + i * 0.055, m, 0.16, 0.5)); hiss(c, o, { t, d: 0.5, a: 0.1, peak: 0.05, type: 'highpass', f: 6000 }); },
  fly: (c, o, t) => { for (let i = 0; i < 6; i++) tone(c, o, { t: t + i * 0.045, f: 1250 + i * 90, f2: 1500 + i * 90, d: 0.035, peak: 0.2 }); },
  dose: (c, o, t) => { bar(c, o, t, 88, 0.16, 0.16); },
  served: (c, o, t) => { hiss(c, o, { t, d: 0.05, peak: 0.07, type: 'highpass', f: 3000 }); bell(c, o, t + 0.03, 88, 0.2, 0.35); bell(c, o, t + 0.13, 95, 0.22, 0.7); },
  right: (c, o, t) => { bar(c, o, t, 79, 0.24); bar(c, o, t + 0.1, 84, 0.26, 0.4); },
  wrong: (c, o, t) => { tone(c, o, { t, f: 247, f2: 220, d: 0.22, peak: 0.16, type: 'triangle' }); },
  shuffle: (c, o, t) => { for (let i = 0; i < 5; i++) hiss(c, o, { t: t + i * 0.06, d: 0.05, peak: 0.5, f: 1500 + Math.random() * 2500, q: 3 }); },
  shift: (c, o, t) => { [[72, 0], [76, 0.14], [79, 0.28], [84, 0.46]].forEach(([m, at]) => bell(c, o, t + at, m, 0.2, 0.9)); bar(c, o, t + 0.46, 60, 0.2, 0.9); },
  // money and building
  coin: (c, o, t) => { bell(c, o, t, 95, 0.16, 0.12); bell(c, o, t + 0.07, 100, 0.18, 0.4); },
  coins: (c, o, t) => { for (let i = 0; i < 5; i++) bell(c, o, t + i * 0.07 + Math.random() * 0.02, [95, 100, 98, 103, 100][i], 0.13, 0.3); },
  buy: (c, o, t) => { hiss(c, o, { t, d: 0.05, peak: 0.08, type: 'highpass', f: 3000 }); bell(c, o, t + 0.04, 91, 0.2, 0.3); bell(c, o, t + 0.14, 96, 0.22, 0.8); },
  build: (c, o, t) => {
    tone(c, o, { t, f: 150, f2: 60, d: 0.2, peak: 0.36 }); hiss(c, o, { t, d: 0.12, peak: 0.14, type: 'lowpass', f: 1400 });
    [60, 64, 67, 72].forEach((m, i) => bar(c, o, t + 0.16 + i * 0.075, m, 0.26, 0.5));
    hiss(c, o, { t: t + 0.4, d: 0.5, a: 0.1, peak: 0.04, type: 'highpass', f: 6500 });
  },
  title: (c, o, t) => {
    [[67, 0], [72, 0.13], [76, 0.26], [79, 0.39], [84, 0.6]].forEach(([m, at]) => bell(c, o, t + at, m, 0.2, 1.1));
    [48, 55, 64].forEach(m => tone(c, o, { t: t + 0.6, f: hz(m), a: 0.03, d: 1.3, peak: 0.1, type: 'triangle' }));
    hiss(c, o, { t: t + 0.6, d: 0.9, a: 0.15, peak: 0.05, type: 'highpass', f: 7000 });
  },
  // something comes down to her in the light: a slow climb of small bells, before 'title' greets it in her hands
  dawn: (c, o, t) => { [60, 64, 67, 71, 74, 79, 83].forEach((m, i) => bell(c, o, t + 0.25 + i * 0.24, m, 0.05 + i * 0.012, 1.3)); hiss(c, o, { t: t + 0.2, d: 1.9, a: 1.2, peak: 0.045, type: 'highpass', f: 5200 }); },
  // the town
  pick: (c, o, t) => { tone(c, o, { t, f: 330, f2: 520, d: 0.09, peak: 0.18 }); },
  drop: (c, o, t) => { tone(c, o, { t, f: 190, f2: 80, d: 0.14, peak: 0.34 }); hiss(c, o, { t, d: 0.07, peak: 0.08, type: 'lowpass', f: 900 }); bar(c, o, t + 0.06, 67, 0.14, 0.2); },
  // the wardrobe
  wear: (c, o, t) => { hiss(c, o, { t, d: 0.13, a: 0.05, peak: 0.32, f: 1800, f2: 3600, q: 0.7 }); hiss(c, o, { t: t + 0.16, d: 0.16, a: 0.05, peak: 0.28, f: 3200, f2: 1500, q: 0.7 }); bell(c, o, t + 0.3, 91, 0.08, 0.4); },
  // the window seat: soft toys land, are picked up, and one squeaks when it is patted
  plush: (c, o, t, { v = .5 } = {}) => { tone(c, o, { t, f: 118 + Math.random() * 26, f2: 62, d: 0.11, peak: 0.10 + 0.16 * v }); hiss(c, o, { t, d: 0.09, a: 0.012, peak: 0.05 + 0.09 * v, type: 'lowpass', f: 760 }); },
  hug: (c, o, t) => { hiss(c, o, { t, d: 0.12, a: 0.04, peak: 0.13, f: 1500, f2: 900, q: 0.7 }); tone(c, o, { t, f: 240, f2: 330, d: 0.08, peak: 0.08 }); },
  squeak: (c, o, t) => { const f = 760 + Math.random() * 220; tone(c, o, { t, f, f2: f * 1.55, d: 0.07, peak: 0.13, type: 'triangle' }); tone(c, o, { t: t + 0.09, f: f * 1.45, f2: f * 0.95, d: 0.1, peak: 0.10, type: 'triangle' }); },
  // the puzzle room: a pill set down (a higher note for a higher number) or lifted, a pencilled note, a hint, a mat or a box complete, a board finished
  pill: (c, o, t, { n = 1 } = {}) => { tone(c, o, { t, f: 190, f2: 85, d: 0.12, peak: 0.26 }); bell(c, o, t + 0.03, PENTA[Math.max(0, Math.min(PENTA.length - 1, n - 1))], 0.12, 0.4); },
  lift: (c, o, t) => { tone(c, o, { t, f: 560, f2: 380, d: 0.09, peak: 0.14 }); },
  note: (c, o, t) => { tone(c, o, { t, f: 1300, f2: 1100, d: 0.04, peak: 0.08 }); },
  hint: (c, o, t) => { bell(c, o, t, 79, 0.11, 0.5); bell(c, o, t + 0.09, 84, 0.11, 0.5); },
  laid: (c, o, t) => { [72, 76, 79, 84].forEach((m, i) => bell(c, o, t + 0.1 + i * 0.07, m, 0.12, 0.6)); },
  solved: (c, o, t) => { [60, 67, 72, 76, 79, 84, 88].forEach((m, i) => bell(c, o, t + 0.15 + i * 0.13, m, 0.15, 1.2)); },
  // the jog
  jump: (c, o, t) => { tone(c, o, { t, f: 290, f2: 620, d: 0.14, peak: 0.22, type: 'triangle' }); },
  land: (c, o, t) => { tone(c, o, { t, f: 140, f2: 70, d: 0.07, peak: 0.14 }); },
  trip: (c, o, t) => { tone(c, o, { t, f: 392, f2: 330, d: 0.16, peak: 0.24, type: 'triangle' }); tone(c, o, { t: t + 0.17, f: 294, f2: 247, d: 0.3, peak: 0.2, type: 'triangle' }); hiss(c, o, { t, d: 0.1, peak: 0.08, type: 'lowpass', f: 700 }); },
};

/* ---------- the music: a small lo-fi band that never plays a bar twice ---------- */
// Rootless voicings around middle C; bass an octave above the usual so a phone's speaker can carry it.
const CH = {
  F: { bass: 41, v: [57, 60, 64, 67] },   // Fmaj9
  Em: { bass: 40, v: [55, 59, 62, 64] },  // Em7
  Dm: { bass: 38, v: [53, 57, 60, 64] },  // Dm9
  C: { bass: 36, v: [52, 55, 59, 62] },   // Cmaj9
  Am: { bass: 45, v: [55, 59, 60, 64] },  // Am9
  G: { bass: 43, v: [53, 57, 59, 64] },   // G13
};
const SONGS = [['F', 'Em', 'Dm', 'C'], ['Dm', 'G', 'C', 'Am'], ['Am', 'F', 'C', 'G'], ['C', 'Am', 'Dm', 'G'], ['F', 'G', 'Em', 'Am']];
const MOODS = {
  home: { bpm: 72, lead: 0.3, drums: 1, hats: 0.5, level: 1 },
  mansion: { bpm: 72, lead: 0.3, drums: 1, hats: 0.5, level: 1 },
  shops: { bpm: 72, lead: 0.3, drums: 1, hats: 0.5, level: 1 },
  counter: { bpm: 72, lead: 0, drums: 0.8, hats: 0.35, level: 0.6 },   // the shelf plays the tune here
  games: { bpm: 72, lead: 0.2, drums: 0.7, hats: 0.3, level: 0.7 },    // the same piece, turned down for thinking
  jog: { bpm: 88, lead: 0.36, drums: 1, hats: 1, level: 0.85 },
};
const rnd = (a, b) => a + Math.random() * (b - a);
const chance = p => Math.random() < p;

export class Lofi {
  constructor(c, out, t0 = c.currentTime + 0.1) {
    this.c = c; this.m = MOODS.home; this.next = t0; this.bar = 0; this.song = SONGS[0]; this.last = 4; this.quiet = false;
    // everything goes through a soft, slightly dull tape
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 6500;
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 70;
    this.out = c.createGain(); this.out.gain.value = 1; this.out.connect(lp).connect(hp).connect(out);
    // tape wobble shared by the tuned voices
    const lfo = c.createOscillator(); lfo.frequency.value = 0.37; this.wow = c.createGain(); this.wow.gain.value = 9; lfo.connect(this.wow); lfo.start(t0);
    // electric piano: dull, with a slow tremble
    this.keys = c.createBiquadFilter(); this.keys.type = 'lowpass'; this.keys.frequency.value = 2600; this.keys.Q.value = 0.6;
    const trem = c.createGain(); trem.gain.value = 0.88; const tl = c.createOscillator(); tl.frequency.value = 4.3; const td = c.createGain(); td.gain.value = 0.1; tl.connect(td).connect(trem.gain); tl.start(t0);
    this.keys.connect(trem).connect(this.out);
    // an echo for the lead
    this.echoIn = c.createGain(); const dl = c.createDelay(1); dl.delayTime.value = 0.42; const fb = c.createGain(); fb.gain.value = 0.34; const dlp = c.createBiquadFilter(); dlp.type = 'lowpass'; dlp.frequency.value = 2200;
    this.echoIn.connect(this.out); this.echoIn.connect(dl); dl.connect(dlp).connect(fb).connect(dl); dlp.connect(this.out);
    this.drums = c.createBiquadFilter(); this.drums.type = 'lowpass'; this.drums.frequency.value = 9000; this.drums.connect(this.out);
    // the record: hiss and the odd crackle, on a four second loop
    const n = c.sampleRate * 4, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * 0.012;
    for (let k = 0; k < 34; k++) { const at = Math.floor(Math.random() * (n - 80)), amp = rnd(0.1, 0.4) * (chance(0.5) ? 1 : -1); for (let j = 0; j < 60; j++) d[at + j] += amp * Math.exp(-j / 7) * (j % 2 ? -0.6 : 1); }
    const rec = c.createBufferSource(); rec.buffer = b; rec.loop = true; const rg = c.createGain(); rg.gain.value = 0.55; rec.connect(rg).connect(this.out); rec.start(t0);
    this.live = [lfo, tl, rec];
  }
  setMood(name) { this.m = MOODS[name] || MOODS.home; }
  stop() { this.live.forEach(n => { try { n.stop(); } catch (e) { /* already */ } }); try { this.out.disconnect(); } catch (e) { /* fine */ } }
  // Write bars until the given time; the live player calls this a few times a second.
  fill(until) { while (this.next < until) this.writeBar(); }

  key(t, m, vel, d = 2.4) {
    const c = this.c, f = hz(m);
    tone(c, this.keys, { t, f, a: 0.008, d, peak: 0.2 * vel, wow: this.wow });
    tone(c, this.keys, { t, f: f * 2, a: 0.004, d: d * 0.35, peak: 0.09 * vel, wow: this.wow });
    tone(c, this.keys, { t, f: f * 3, a: 0.003, d: 0.16, peak: 0.05 * vel });
  }
  writeBar() {
    const c = this.c, m = this.m, s = 60 / m.bpm / 4, t0 = this.next, at = i => t0 + i * s + (i % 4 === 2 ? 0.3 * s : i % 2 ? 0.16 * s : 0);
    if (this.bar % 8 === 0) { this.song = SONGS[Math.floor(Math.random() * SONGS.length)]; this.quiet = chance(0.3); }
    const ch = CH[this.song[this.bar % 4]], inBar = this.bar % 8, thin = this.quiet && inBar < 2;
    // keys: the chord, rolled from the bottom, and sometimes answered late in the bar
    ch.v.forEach((n, i) => this.key(at(0) + i * 0.022 + rnd(0, 0.008), n, rnd(0.8, 1)));
    if (chance(0.55)) ch.v.slice(1).forEach((n, i) => this.key(at(10) + i * 0.018, n, rnd(0.45, 0.65), 1.2));
    // bass: warm, with enough edge to be heard on a small speaker
    const bass = (i, n, d) => { tone(c, this.out, { t: at(i), f: hz(n + 12), a: 0.012, d, peak: 0.17, type: 'triangle', wow: this.wow }); tone(c, this.out, { t: at(i), f: hz(n), a: 0.012, d, peak: 0.12 }); };
    bass(0, ch.bass, s * 5.5);
    if (!thin && chance(0.7)) bass(chance(0.5) ? 6 : 10, ch.bass, s * 3);
    if (!thin && chance(0.3)) bass(14, ch.bass + (chance(0.5) ? 7 : -2), s * 1.6);
    // drums: soft kick, a brushed snare on two and four, swung hats
    if (m.drums && !thin) {
      const kick = i => { tone(c, this.drums, { t: at(i), f: 125, f2: 46, d: 0.22, peak: 0.3 * m.drums }); tone(c, this.drums, { t: at(i), f: 250, f2: 90, d: 0.05, peak: 0.16 * m.drums, type: 'triangle' }); };
      const snare = i => { hiss(c, this.drums, { t: at(i), d: 0.16, peak: 0.5 * m.drums, f: 1900, q: 0.9 }); tone(c, this.drums, { t: at(i), f: 210, f2: 150, d: 0.08, peak: 0.1 * m.drums, type: 'triangle' }); };
      kick(0); kick(10); if (chance(0.25)) kick(7);
      snare(4); snare(12);
      for (let i = 0; i < 16; i += 2) hiss(c, this.drums, { t: at(i), d: 0.035, peak: rnd(0.05, 0.11) * m.hats * 2, type: 'highpass', f: 7000 });
      if (m.hats > 0.8) for (let i = 1; i < 16; i += 2) if (chance(0.4)) hiss(c, this.drums, { t: at(i), d: 0.025, peak: 0.06, type: 'highpass', f: 7500 });
    }
    // the lead: a few notes that wander the pentatonic scale, leaving room
    if (m.lead && inBar !== 7) {
      for (let i = 0; i < 16; i += 2) {
        if (!chance(m.lead * (i % 4 === 0 ? 1 : 0.7))) continue;
        this.last = Math.max(0, Math.min(7, this.last + Math.round(rnd(-2.4, 2.4))));
        const n = PENTA[this.last], d = rnd(0.35, 0.9);
        tone(c, this.echoIn, { t: at(i), f: hz(n), a: 0.01, d, peak: 0.15, type: 'triangle', wow: this.wow });
        tone(c, this.echoIn, { t: at(i), f: hz(n) * 2, a: 0.005, d: d * 0.3, peak: 0.04 });
      }
    }
    this.bar++; this.next = t0 + 16 * s;
  }
}

/* ---------- a slow ballad written as it plays: piano in rolling triplets, a soft saxophone over it ---------- */
// Slow 12/8 in C major (the match notes stay in tune with it). Eight bar sections: the saxophone sings
// two or three bars and breathes, every third section the piano takes the tune. Nothing is recorded.
const FORMS = [['C', 'Am', 'Dm', 'G', 'Em', 'Am', 'Dm', 'G'], ['F', 'G', 'Em', 'Am', 'Dm', 'G', 'C', 'C'], ['Am', 'F', 'C', 'G', 'Dm', 'Em', 'F', 'G']];
const SCALE = [0, 2, 4, 5, 7, 9, 11];
const SAX_BARS = [[[0, 7], [9, 3]], [[0, 3], [3, 3], [6, 6]], [[1, 5], [6, 3], [9, 3]], [[0, 10]], [[3, 3], [6, 6]], [[0, 2], [2, 1], [3, 6], [9, 3]], [[0, 6], [6, 6]], [[0, 9], [10, 1], [11, 1]]];
export const BALLAD_BARS = 40, BALLAD_BPM = 58;
export class Ballad {
  constructor(c, out, t0 = c.currentTime + 0.1) {
    this.c = c; this.next = t0; this.bar = 0; this.form = FORMS[0]; this.sax0 = 67; this.lead = 76; this.rest = false;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7000;
    this.out = c.createGain(); this.out.gain.value = 0.46; this.out.connect(lp).connect(out);
    // a room: two and a half seconds of fading noise
    const n = Math.floor(c.sampleRate * 2.5), ir = c.createBuffer(1, n, c.sampleRate), d = ir.getChannelData(0);
    let low = 0; for (let i = 0; i < n; i++) { low += ((Math.random() * 2 - 1) - low) * 0.35; d[i] = low * (1 - i / n) ** 2.4; }
    const room = c.createConvolver(); room.buffer = ir; const wet = c.createGain(); wet.gain.value = 0.9; room.connect(wet).connect(this.out);
    this.send = c.createGain(); this.send.gain.value = 1; this.send.connect(room);
    this.pno = c.createBiquadFilter(); this.pno.type = 'lowpass'; this.pno.frequency.value = 3200; this.pno.Q.value = 0.5; this.pno.connect(this.out);
    const ps = c.createGain(); ps.gain.value = 0.3; this.pno.connect(ps).connect(this.send);
    this.saxBus = c.createGain(); this.saxBus.gain.value = 1; this.saxBus.connect(this.out);
    const ss = c.createGain(); ss.gain.value = 0.42; this.saxBus.connect(ss).connect(this.send);
    // her vibrato, shared by every sax note; each note lets it in late
    this.vib = c.createOscillator(); this.vib.frequency.value = 5.1; this.vib.start(t0);
    this.live = [this.vib];
  }
  setMood() { /* one manner everywhere */ }
  stop() { this.live.forEach(n => { try { n.stop(); } catch (e) { /* already */ } }); try { this.out.disconnect(); } catch (e) { /* fine */ } }
  fill(until) { while (this.next < until) this.writeBar(); }

  key(t, m, vel = 1, d = 2.6) {
    const c = this.c, f = hz(m);
    tone(c, this.pno, { t, f, a: 0.005, d, peak: 0.15 * vel });
    tone(c, this.pno, { t, f: f * 1.003, a: 0.005, d: d * 0.8, peak: 0.05 * vel, type: 'triangle' });
    tone(c, this.pno, { t, f: f * 2, a: 0.004, d: d * 0.45, peak: 0.055 * vel });
    tone(c, this.pno, { t, f: f * 3, a: 0.003, d: d * 0.2, peak: 0.022 * vel });
  }
  // One saxophone note: reed buzz through a mouth that opens with the breath, a scoop up to the note, vibrato arriving late.
  sax(t, m, d, vel = 1) {
    const c = this.c, f = hz(m), end = t + d;
    const o = c.createOscillator(), o2 = c.createOscillator(), mix = c.createGain(), lp = c.createBiquadFilter(), pk = c.createBiquadFilter(), g = c.createGain(), vg = c.createGain();
    o.type = 'sawtooth'; o2.type = 'square'; mix.gain.value = 0.3;
    for (const x of [o, o2]) { x.frequency.setValueAtTime(f * 0.972, t); x.frequency.exponentialRampToValueAtTime(f, t + 0.09); }
    vg.gain.value = 0; vg.gain.setValueAtTime(0, t + Math.min(0.28, d * 0.4)); vg.gain.linearRampToValueAtTime(d > 0.6 ? 17 : 5, t + Math.min(0.75, d * 0.8));
    this.vib.connect(vg); vg.connect(o.detune); vg.connect(o2.detune);
    lp.type = 'lowpass'; lp.Q.value = 1.1; lp.frequency.setValueAtTime(600, t); lp.frequency.linearRampToValueAtTime(1900 + 1100 * vel, t + 0.11); lp.frequency.linearRampToValueAtTime(1750, t + Math.min(d, 0.5)); lp.frequency.setTargetAtTime(700, end - 0.12, 0.08);
    pk.type = 'peaking'; pk.frequency.value = 1150; pk.Q.value = 1.3; pk.gain.value = 7;
    const peak = 0.13 * vel;
    g.gain.value = 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + 0.07); g.gain.linearRampToValueAtTime(peak * 0.8, t + Math.min(d * 0.6, 0.35));
    if (d > 0.9) g.gain.linearRampToValueAtTime(peak * 0.95, t + d * 0.7); // a long note swells
    g.gain.setTargetAtTime(0, end - 0.1, 0.06);
    o.connect(lp); o2.connect(mix).connect(lp); lp.connect(pk).connect(g).connect(this.saxBus);
    o.start(t); o2.start(t); o.stop(end + 0.4); o2.stop(end + 0.4);
    o.onended = () => { try { this.vib.disconnect(vg); } catch (e) { /* gone */ } };
    hiss(c, this.saxBus, { t, a: 0.05, d: Math.max(0.12, d - 0.05), peak: 0.011 * vel, f: 2600, q: 0.6 });   // the air in the note
    hiss(c, this.saxBus, { t, a: 0.012, d: 0.06, peak: 0.03 * vel, f: 1800, q: 0.8 });                          // the tongue
  }
  // the nearest note of the chord (or of the scale) to `near`, inside the horn's comfortable range
  pitch(ch, near, chordOnly, lo = 58, hi = 77) {
    const pcs = chordOnly ? [...new Set([ch.bass, ...ch.v].map(x => x % 12))] : SCALE;
    const ok = []; for (let m = lo; m <= hi; m++) if (pcs.includes(m % 12) && Math.abs(m - near) <= (chordOnly ? 5 : 2) && m !== near) ok.push(m);
    return ok.length ? ok[Math.floor(Math.random() * ok.length)] : Math.max(lo, Math.min(hi, near));
  }
  writeBar() {
    const c = this.c, beat = 60 / BALLAD_BPM, tr = beat / 3, t0 = this.next, inSec = this.bar % 8, sec = Math.floor(this.bar / 8);
    if (inSec === 0) this.form = FORMS[sec % FORMS.length];
    const ch = CH[this.form[inSec]], at = i => t0 + i * tr + rnd(0, 0.012);
    const piano = sec % 3 === 2, intro = this.bar < 2, breath = inSec === 3 || inSec === 7;
    const sings = !intro && !piano && (breath ? chance(0.3) : !this.rest || chance(0.6));
    // left hand and bass
    this.key(at(0), ch.bass + 12, 0.95, 3.4); this.key(at(6), ch.bass + 19, 0.6, 2.4);
    tone(c, this.out, { t: at(0), f: hz(ch.bass), a: 0.02, d: beat * 2.6, peak: 0.15 });
    if (chance(0.5)) tone(c, this.out, { t: at(9), f: hz(ch.bass + (chance(0.5) ? 7 : 12)), a: 0.02, d: beat * 0.9, peak: 0.09 });
    // right hand: the chord in rolling triplets, thinner while the saxophone sings
    const roll = [0, 1, 2, 3, 2, 1, 0, 1, 2, 3, 2, 1];
    for (let i = 1; i < 12; i++) {
      if (sings && i % 3 && chance(0.4)) continue;
      this.key(at(i), ch.v[roll[i]] + (i > 5 && chance(0.3) ? 12 : 0), (i % 3 === 0 ? 0.5 : 0.34) * rnd(0.85, 1), 1.7);
    }
    // brushes, barely there
    for (const i of [3, 9]) hiss(c, this.out, { t: at(i), a: 0.04, d: 0.24, peak: 0.022, f: 3400, q: 0.5 });
    // the tune
    const cells = SAX_BARS[Math.floor(Math.random() * SAX_BARS.length)];
    if (sings) {
      cells.forEach(([i, n], k) => {
        const long = n >= 5 || k === cells.length - 1;
        this.sax0 = this.pitch(ch, this.sax0, long);
        this.sax(at(i), this.sax0, n * tr * (long ? 0.96 : 0.9), long ? rnd(0.85, 1) : rnd(0.6, 0.8));
      });
    } else if (piano && !breath) {
      cells.forEach(([i, n]) => { this.lead = this.pitch(ch, this.lead, n >= 5, 72, 91); this.key(at(i), this.lead, 0.8, Math.max(1.2, n * tr * 1.6)); this.key(at(i), this.lead - 12, 0.3, 1.2); });
    }
    this.rest = !sings;
    this.bar++; this.next = t0 + 12 * tr;
  }
}

/* ---------- late night: the lo-fi band, slower, with the saxophone taking the tune ---------- */
// The band keeps its own chords and kit; the horn (the ballad's, with its room) sings over them in
// eight bar sections, breathes on the fourth and eighth bar, and every third section hands the
// tune back to the band's own lead.
const NIGHT_CELLS = [[[0, 6], [8, 5]], [[2, 2], [4, 9]], [[0, 12]], [[4, 4], [8, 7]], [[0, 3], [3, 3], [6, 8]], [[0, 5], [6, 2], [8, 6]], [[2, 10]]];
export const NIGHT_BARS = 40, NIGHT_BPM = 66;
export class LateNight extends Lofi {
  constructor(c, out, t0 = c.currentTime + 0.1) {
    const mix = c.createGain(); mix.gain.value = 0.65; mix.connect(out);
    super(c, mix, t0);
    this.mix = mix; this.m = { bpm: NIGHT_BPM, lead: 0, drums: 0.75, hats: 0.4, level: 1 };
    this.horn = new Ballad(c, out, t0); this.horn.out.gain.value = 0.62; this.sax0 = 67; this.rest = false;
  }
  setMood() { /* one manner everywhere */ }
  stop() { super.stop(); this.horn.stop(); try { this.mix.disconnect(); } catch (e) { /* fine */ } }
  writeBar() {
    const t0 = this.next, bar = this.bar, inSec = bar % 8, sec = Math.floor(bar / 8), s = 60 / NIGHT_BPM / 4;
    const band = sec % 3 === 2; this.m.lead = band ? 0.3 : 0;
    super.writeBar();
    const breath = inSec === 3 || inSec === 7, sings = bar > 1 && !band && (breath ? chance(0.25) : !this.rest || chance(0.6));
    if (sings) {
      const ch = CH[this.song[bar % 4]], cells = NIGHT_CELLS[Math.floor(Math.random() * NIGHT_CELLS.length)];
      cells.forEach(([i, n], k) => {
        const long = n >= 5 || k === cells.length - 1;
        this.sax0 = this.horn.pitch(ch, this.sax0, long);
        this.horn.sax(t0 + i * s + (i % 4 === 2 ? 0.3 * s : 0) + rnd(0, 0.015), this.sax0, n * s * (long ? 0.95 : 0.88), long ? rnd(0.85, 1) : rnd(0.6, 0.8));
      });
    }
    this.rest = !sings;
  }
}
// The pieces written in code: how to make one, and how long it plays before the next takes over.
const CODE = {
  'code:ballad': { make: (c, out, t) => new Ballad(c, out, t), dur: BALLAD_BARS * 4 * 60 / BALLAD_BPM },
  'code:latenight': { make: (c, out, t) => new LateNight(c, out, t), dur: NIGHT_BARS * 4 * 60 / NIGHT_BPM },
};

/* ---------- the live player ---------- */
function ensure() {
  if (ac) return ac;
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) return null;
  ac = new AC({ latencyHint: 'interactive' });
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.knee.value = 12; comp.ratio.value = 6; comp.attack.value = 0.004; comp.release.value = 0.2;
  master = ac.createGain(); master.gain.value = 0.9; master.connect(comp).connect(ac.destination);
  sfxBus = ac.createGain(); sfxBus.gain.value = 0.7; sfxBus.connect(master);
  musicBus = ac.createGain(); musicBus.gain.value = 0; musicBus.connect(master);
  bandBus = ac.createGain(); bandBus.gain.value = 0; bandBus.connect(musicBus);
  tuneBus = ac.createGain(); tuneBus.gain.value = 1.5; tuneBus.connect(musicBus);
  every(1000, turn);
  ac.addEventListener('statechange', mind);
  return ac;
}
function musicLevel() { return prefs.music && mood && MOODS[mood] ? 0.75 * MOODS[mood].level : 0; }
function loadTrack(i) {
  const t = { i, url: TRACKS[i], state: 'loading', played: 0 };
  if (CODE[t.url]) { t.code = CODE[t.url]; t.state = 'ready'; t.dur = t.code.dur; return t; }
  fetch(t.url).then(r => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
    // decoded at the file's own rate and in mono, so a piece stays near 15 to 20 MB of memory
    .then(a => new (globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext)(1, 2, 32000).decodeAudioData(a))
    .then(buf => { t.buf = buf; t.dur = buf.duration * PLAYS; t.state = 'ready'; })
    .catch(() => { t.state = 'failed'; })
    .then(() => { if (cur === t) syncMusic(); });
  return t;
}
function startTrack(t, when, fade) {
  t.g = ac.createGain(); t.g.gain.value = 0; t.g.gain.setValueAtTime(0, when); t.g.gain.setTargetAtTime(1, when, fade / 3); t.g.connect(tuneBus);
  try { localStorage.setItem(TUNE_KEY, t.url); } catch (e) { /* fine */ }
  if (t.code) { // written as it goes; a pause starts it afresh
    const b = t.src = t.code.make(ac, t.g, when + 0.1); t.t0 = when; b.fill(when + 1);
    t.pump = every(200, () => { if (t.src === b && ac.state === 'running') b.fill(ac.currentTime + 1); });
    return;
  }
  t.src = ac.createBufferSource(); t.src.buffer = t.buf; t.src.loop = true; t.src.connect(t.g);
  t.src.start(when, t.played % t.buf.duration); t.t0 = when - t.played;
}
function stopTrack(t, fade) {
  if (!t.src) return;
  const now = ac.currentTime, s = t.src, g = t.g;
  if (t.code) t.pump();
  t.played = t.code ? 0 : now - t.t0; t.src = null; // a recording picks up where it left off
  g.gain.cancelScheduledValues(now); g.gain.setTargetAtTime(0, now, fade / 3);
  setTimeout(() => { try { s.stop(); g.disconnect(); } catch (e) { /* gone */ } }, fade * 1000 + 400);
}
// Once a second while a piece plays: fetch the next near the end, then cross over.
function turn() {
  if (!ac || ac.state !== 'running' || !cur || !cur.src || TRACKS.length < 2) return;
  const played = ac.currentTime - cur.t0, total = cur.dur;
  if (!nxt && (skip || played > total - 45)) { let i = nextIndex(); for (let k = 0; k < 3 && atRest && CODE[TRACKS[i]]; k++) i = nextIndex(); nxt = loadTrack(i); }      // written as it plays costs a phone seven times a recording: not for an empty room
  if (nxt && nxt.state === 'failed') { nxt = null; skip = false; cur.t0 += cur.buf ? cur.buf.duration : 60; return; } // no signal: once more round, then ask again
  if (nxt && nxt.state === 'ready' && (skip || played >= total - 3.5)) {
    // the old piece is in its own closing fade; the new one rises under it
    const old = cur; stopTrack(old, 4); old.buf = null;
    cur = nxt; nxt = null; skip = false; startTrack(cur, ac.currentTime + 0.05, 3);
  }
}
function syncMusic() {
  if (!ac || ac.state !== 'running') return;
  const on = prefs.music && mood && MOODS[mood], t = ac.currentTime, calm = on && CALM[mood] && TRACKS.length;
  if (calm && !cur) cur = loadTrack(nextIndex());
  const useTune = calm && cur.state === 'ready';
  const wait = calm && cur.state === 'loading' && !band; // a moment of quiet beats two pieces in a row
  const useBand = on && !useTune && !wait;
  musicBus.gain.cancelScheduledValues(t); musicBus.gain.setTargetAtTime(musicLevel(), t, on ? 0.25 : 0.12);
  bandBus.gain.cancelScheduledValues(t); bandBus.gain.setTargetAtTime(useBand ? 0.6 : 0, t, useBand ? 0.5 : 0.15);
  if (useBand && !band) { band = new Lofi(ac, bandBus, t + 0.15); pump = every(150, () => { if (band && ac.state === 'running') band.fill(ac.currentTime + 0.6); }); }
  if (useBand) { band.setMood(mood); band.fill(t + 0.6); }
  if (!useBand && band) { const old = band; band = null; pump(); setTimeout(() => old.stop(), 800); }
  if (useTune && !cur.src) startTrack(cur, t + 0.05, 1.5);
  if (!useTune && cur && cur.src) stopTrack(cur, 0.5);
}
// Other recorded pieces, in the order they take turns (or none: the band plays everywhere).
export function setTracks(urls) {
  if (cur && cur.src) stopTrack(cur, 0.4);
  TRACKS = (urls || []).filter(Boolean); cur = nxt = null; skip = false; order = []; at = -1; syncMusic();
}
// Move on to the next piece now, with the usual cross-over (the listening page uses it).
export function nextTrack() { skip = true; }
// The engine runs only while the game is seen and there is something to hear. It costs a phone something even when it is silent.
// Once told to stop is not enough: when the game is left while the engine is still starting, the start comes through last and it would run on in the
// background. So it is looked at again each time its state changes, and brought to what is wanted now.
const heard = () => !document.hidden && (prefs.sfx || prefs.music) && !(atRest && !musicLevel());
function mind() {
  if (!ac || ac.state === 'closed') return;
  if (!heard()) { if (ac.state === 'running') ac.suspend().catch(() => {}); } else if (ac.state !== 'running') ac.resume().then(syncMusic).catch(() => { /* the next tap will try again */ });
}
function wake() {
  if (!prefs.sfx && !prefs.music) return;
  if (!ensure()) return;
  if (ac.state !== 'running') ac.resume().then(syncMusic).catch(() => { /* the next tap will try again */ });
  else syncMusic();
}

export function sfx(name, opt) {
  if (!prefs.sfx || !ac || ac.state !== 'running' || !FX[name]) return;
  const t = ac.currentTime;
  if (lastAt[name] && t - lastAt[name] < 0.03) return; // one of each at a time
  lastAt[name] = t;
  try { FX[name](ac, sfxBus, t + 0.004, opt || {}); } catch (e) { /* a sound is never worth an error */ }
}
// The old English carol on small bells, once through (about eleven seconds). Answers how to stop it early.
const CAROL = [[67,1],[72,1],[72,.5],[74,.5],[72,.5],[71,.5],[69,1],[69,1],[69,1],[74,1],[74,.5],[76,.5],[74,.5],[72,.5],[71,1],[67,1],[67,1],[76,1],[76,.5],[77,.5],[76,.5],[74,.5],[72,1],[69,1],[67,.5],[67,.5],[69,1],[74,1],[71,1],[72,3]];
const CAROL_UNDER = [[48,55,64],[53,60,69],[50,57,66],[55,62,71],[52,59,68],[57,64,72],[53,62,69],[48,55,64]];
export function carol() {
  if (!prefs.sfx || !ac || ac.state !== 'running') return () => {};
  const g = ac.createGain(), beat = .4; let t = ac.currentTime + .25; g.connect(sfxBus);
  CAROL_UNDER.forEach((ch, i) => ch.forEach((m, k) => tone(ac, g, { t: t + beat * (1 + i * 3) + k * .04, f: hz(m), a: .02, d: 1.15, peak: .06, type: 'triangle' })));
  for (const [m, d] of CAROL) { bell(ac, g, t, m + 12, .15, d > 2 ? 2.4 : .75); t += d * beat; }
  return () => { g.gain.setTargetAtTime(0, ac.currentTime, .15); setTimeout(() => g.disconnect(), 1200); };
}
export function music(name) { mood = name && MOODS[name] ? name : null; syncMusic(); }
export const soundPrefs = () => ({ ...prefs });
export function setSound(p) {
  Object.assign(prefs, p); keep();
  if (prefs.sfx || prefs.music) wake(); else { syncMusic(); setTimeout(mind, 900); }      // the music fades, then the engine stops
  listeners.forEach(fn => fn());
}

const SPEAKER = on => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.500h3.500L12 5.500v13l-4.500-4H4z" fill="currentColor"/>${on ? '<path d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11"/>' : '<path d="M16 9.500l5 5M21 9.500l-5 5"/>'}</svg>`;
const CSS = `.sndbtn{border:0;width:34px;height:34px;border-radius:50%;display:inline-grid;place-items:center;background:rgba(255,255,255,.88);color:var(--forest,#34474A);flex:none;padding:0;cursor:pointer}
.sndbtn[aria-pressed="false"]{color:var(--soft,#8a9596)}
.sndrow{display:flex;gap:8px;flex-wrap:wrap}.sndrow button{flex:1;min-width:120px;display:flex;align-items:center;justify-content:space-between;gap:10px;border:1px solid rgba(52,71,74,.16);background:#fff;border-radius:14px;padding:10px 14px;font:inherit;font-weight:600;color:inherit;cursor:pointer}
.sndrow i{width:34px;height:20px;border-radius:999px;background:#cfd6d4;position:relative;flex:none;transition:background .15s}.sndrow i::after{content:"";position:absolute;left:2px;top:2px;width:16px;height:16px;border-radius:50%;background:#fff;transition:transform .15s}
.sndrow [aria-pressed="true"] i{background:var(--forest,#34474A)}.sndrow [aria-pressed="true"] i::after{transform:translateX(14px)}`;
let styled = false;
function style() { if (styled || typeof document === 'undefined') return; styled = true; const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); }

// A round button: everything on, or everything off. It remembers.
export function soundButton() {
  style();
  const b = document.createElement('button'); b.className = 'sndbtn'; b.type = 'button';
  const paint = () => { const on = prefs.sfx || prefs.music; b.innerHTML = SPEAKER(on); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? 'Sound is on. Tap to turn it off.' : 'Sound is off. Tap to turn it on.'); };
  b.addEventListener('click', () => { const on = !(prefs.sfx || prefs.music); setSound({ sfx: on, music: on }); if (on) sfx('tap'); });
  listeners.add(paint); paint();
  return b;
}
// Two switches for the settings page.
export function soundToggles() {
  style();
  const d = document.createElement('div'); d.className = 'sndrow';
  const paint = () => { d.innerHTML = [['sfx', 'Sounds'], ['music', 'Music']].map(([k, n]) => `<button type="button" data-snd="${k}" aria-pressed="${!!prefs[k]}"><span>${n}</span><i></i></button>`).join(''); };
  d.addEventListener('click', e => { const b = e.target.closest('[data-snd]'); if (b) setSound({ [b.dataset.snd]: !prefs[b.dataset.snd] }); });
  listeners.add(paint); paint();
  return d;
}

// Boot: audio may only start from a touch, so the first one wakes it. After
// that every button ticks, sheets breathe in and out, and the sound sleeps
// whenever the game is not on screen.
export function initSound() {
  if (typeof document === 'undefined') return;
  const first = () => wake();
  document.addEventListener('pointerdown', e => {
    first();
    if (e.target.closest && e.target.closest('button, a, summary, [role="button"]') && !e.target.closest('[data-quiet]')) sfx('tap');
  }, true);
  document.addEventListener('keydown', first, true);
  document.addEventListener('visibilitychange', () => {
    if (!ac) return;
    if (document.hidden) ac.suspend().catch(() => {}); else mind();
  });
  onRest(is => { atRest = is; mind(); });      // nobody there and no music: it need not wait for the next tap
  const scrim = document.getElementById('scrim');
  if (scrim && globalThis.MutationObserver) {
    let was = scrim.classList.contains('on');
    new MutationObserver(() => { const is = scrim.classList.contains('on'); if (is !== was) { was = is; sfx(is ? 'open' : 'close'); } }).observe(scrim, { attributes: true, attributeFilter: ['class'] });
  }
}
