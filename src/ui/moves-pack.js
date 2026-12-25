// Her moves as small files (kit files that end in .bin, made by packmoves.py, "crx-moves/1").
// A track holds only the keys it needs, and one clip is unpacked at the moment she first makes it: about a sixth of the
// room on the phone, and nothing spent on moves she does not make. The older .glb and .json files are still read by ocha3d.js.
//   openMoves(bytes) -> [{ name, duration, tracks, clone() }]     like three's clips
//   openFit(bytes)   -> { fps, outfits: { outfit: { clip: { L, R } } } }   the arm corrections; numbers unpacked when read
import { AnimationClip, QuaternionKeyframeTrack, VectorKeyframeTrack } from '../../vendor/three/three.module.min.js';

// the numbers of one track, one after another; the sums are the same as in packmoves.py
function reader(b, at) {
  const num = () => { let z = b[at++]; if (z === 255) { z = b[at] << 8 | b[at + 1]; at += 2; } return z & 1 ? -(z + 1) / 2 : z / 2; };
  return {
    num,
    gaps(n) { const g = b.subarray(at, at + n); at += n; return g; },
    row(n, gap) {
      const a = new Int32Array(n); a[0] = num(); if (n > 1) a[1] = a[0] + num();
      for (let i = 2; i < n; i++) a[i] = a[i - 1] + Math.floor((a[i - 1] - a[i - 2]) * (gap ? gap[i - 1] : 1) * 7 / ((gap ? gap[i - 2] : 1) * 10) + 0.5) + num();
      return a;
    },
  };
}

class Move {
  constructor(head, clip, body) { this.name = clip.n; this.duration = clip.d; this.from = { head, clip, body }; }
  // made anew each time it is asked for: whoever asks may change them
  get tracks() {
    const { head, clip, body } = this.from, r = reader(body, clip.at), out = [], beat = clip.d / (clip.k - 1);
    for (let i = 0; i < clip.t.length; i += 3) {
      const bone = head.bones[clip.t[i]], kind = clip.t[i + 1], n = clip.t[i + 2], gap = r.gaps(n - 1), times = new Float32Array(n);
      for (let k = 1, f = 0; k < n; k++) { f += gap[k - 1]; times[k] = f * beat; }
      const size = kind === 5 ? 3 : 4, one = kind === 5 ? 10000 : head.unit[clip.t[i]], v = new Float32Array(n * size);
      for (let c = 0; c < size; c++) if (c !== kind) { const a = r.row(n, gap); for (let k = 0; k < n; k++) v[k * size + c] = a[k] / one; }
      if (size === 4) for (let k = 0; k < n * 4; k += 4) {
        if (kind < 4) v[k + kind] = Math.sqrt(Math.max(0, 1 - v[k] * v[k] - v[k + 1] * v[k + 1] - v[k + 2] * v[k + 2] - v[k + 3] * v[k + 3]));
        else { const l = Math.hypot(v[k], v[k + 1], v[k + 2], v[k + 3]) || 1; for (let c = 0; c < 4; c++) v[k + c] /= l; }
      }
      out.push(size === 4 ? new QuaternionKeyframeTrack(bone + '.quaternion', times, v) : new VectorKeyframeTrack(bone + '.position', times, v));
    }
    return out;
  }
  clone() { return new AnimationClip(this.name, this.duration, this.tracks); }
}

async function open(bytes) {
  const all = await inflate(new Uint8Array(bytes)), n = new DataView(all.buffer, all.byteOffset).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(all.subarray(4, 4 + n))); if (head.v !== 1) throw new Error('moves of a newer kind: ' + head.v);
  return [head, all.subarray(4 + n)];
}
export async function openMoves(bytes) { const [head, body] = await open(bytes); return head.clips.map(c => new Move(head, c, body)); }
export async function openFit(bytes) {
  const [head, body] = await open(bytes), outfits = {};
  for (const [o, clips] of Object.entries(head.outfits)) for (const [c, sides] of Object.entries(clips)) {
    const e = (outfits[o] ||= {})[c] = {};
    for (const [s, [n, at]] of Object.entries(sides)) Object.defineProperty(e, s, { enumerable: true, get() {
      const r = reader(body, at), v = new Int16Array(3 * n); for (let k = 0; k < 3; k++) { const a = r.row(n); for (let i = 0; i < n; i++) v[3 * i + k] = a[i] * head.unit; } return v;
    } });
  }
  return { fps: head.fps, outfits };
}

// One upper arm of a clip with its small turns laid on: d = x, y, z of a quaternion in thousandths, fps times a second. The clip's own keys stand far
// apart where the arm is calm, so keys are added in between, and the turns run in a curve through what is given: straight pieces made a hand jerk.
const curve = (a, b, c, d, u) => b + u / 2 * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)));
export function turnArm(track, d, fps, beat = 1 / 15) {
  const n = d.length / 3, own = track.times.length > 1 || n < 2 ? track.times : [0, (n - 1) / fps], times = [], at = track.createInterpolant(),
    key = (i, m) => d[3 * Math.max(0, Math.min(n - 1, i)) + m];
  for (let i = 0; i < own.length; i++) { const from = i ? own[i - 1] : own[0], cut = Math.max(1, Math.round((own[i] - from) / beat)); for (let k = i ? 1 : cut; k <= cut; k++) times.push(k === cut ? own[i] : from + (own[i] - from) * k / cut); }
  const v = new Float32Array(times.length * 4);
  times.forEach((t, i) => {
    const [bx, by, bz, bw] = at.evaluate(t), x = Math.min(n - 1, t * fps), j = Math.floor(x), g = m => curve(key(j - 1, m), key(j, m), key(j + 1, m), key(j + 2, m), x - j) / 1000;
    const ax = g(0), ay = g(1), az = g(2), aw = Math.sqrt(Math.max(0, 1 - ax * ax - ay * ay - az * az));
    v[4 * i] = aw * bx + ax * bw + ay * bz - az * by; v[4 * i + 1] = aw * by - ax * bz + ay * bw + az * bx; v[4 * i + 2] = aw * bz + ax * by - ay * bx + az * bw; v[4 * i + 3] = aw * bw - ax * bx - ay * by - az * bz;
  });
  return new QuaternionKeyframeTrack(track.name, times, v);
}

// The phone unpacks by itself; the few old browsers that cannot use the small one below.
export async function inflate(b, own = typeof DecompressionStream === 'undefined') {
  if (own) return inflateHere(b.subarray(2));
  return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
}
const LEN = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LENX = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
const FAR = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
function book(lens) {      // how many codes of each length, and what they stand for, in order
  const count = new Uint16Array(16), from = new Uint16Array(16), sym = new Uint16Array(lens.length); for (const l of lens) count[l]++; count[0] = 0;
  for (let i = 1; i < 16; i++) from[i] = from[i - 1] + count[i - 1]; lens.forEach((l, s) => { if (l) sym[from[l]++] = s; }); return { count, sym };
}
function inflateHere(b) {
  let at = 0, hold = 0, have = 0, out = new Uint8Array(b.length * 4), n = 0;
  const bits = k => { while (have < k) { hold |= b[at++] << have; have += 8; } const v = hold & ((1 << k) - 1); hold >>>= k; have -= k; return v; };
  const code = t => { let c = 0, first = 0, i = 0; for (let l = 1; l < 16; l++) { c |= bits(1); const k = t.count[l]; if (c - k < first) return t.sym[i + c - first]; i += k; first = (first + k) << 1; c <<= 1; } throw new Error('broken file'); };
  const room = k => { if (n + k > out.length) { const o = new Uint8Array(Math.max(out.length * 2, n + k)); o.set(out); out = o; } };
  for (let end = 0; !end;) {
    end = bits(1); const kind = bits(2);
    if (kind === 0) { hold = have = 0; const l = b[at] | b[at + 1] << 8; at += 4; room(l); out.set(b.subarray(at, at + l), n); at += l; n += l; continue; }
    let lit, far;
    if (kind === 1) { lit = book(Array.from({ length: 288 }, (_, i) => (i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8))); far = book(Array(30).fill(5)); }
    else {
      const a = bits(5) + 257, d = bits(5) + 1, c = bits(4) + 4, l = Array(19).fill(0); for (let i = 0; i < c; i++) l[ORDER[i]] = bits(3);
      const t = book(l), all = []; while (all.length < a + d) { const s = code(t); if (s < 16) all.push(s); else { const v = s === 16 ? all[all.length - 1] : 0; for (let k = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7); k--;) all.push(v); } }
      lit = book(all.slice(0, a)); far = book(all.slice(a, a + d));
    }
    for (;;) {
      const s = code(lit); if (s === 256) break;
      if (s < 256) { room(1); out[n++] = s; continue; }
      const l = LEN[s - 257] + bits(LENX[s - 257]), f = code(far), back = FAR[f] + bits(f < 4 ? 0 : (f >> 1) - 1); room(l); for (let i = 0; i < l; i++, n++) out[n] = out[n - back];
    }
  }
  return out.slice(0, n);
}
