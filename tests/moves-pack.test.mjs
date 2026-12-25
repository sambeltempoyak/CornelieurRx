// Her packed moves (src/ui/moves-pack.js) read back what packmoves.py wrote. The two files here are made by code: a spinning stick, none of her clips.
import test from 'node:test'; import assert from 'node:assert/strict'; import zlib from 'node:zlib';
import { openMoves, openFit, inflate, turnArm } from '../src/ui/moves-pack.js';
import { QuaternionKeyframeTrack } from '../vendor/three/three.module.min.js';
const MOVES = Buffer.from('eNqTYmRgqFYqU7Iy1FFKKyhWsjI20FFKys9LBTKjlXIzKxJz84sy0z0ygXI6CL5PalqJT2o6slBQZnpGiUdiXopnXkpqhSFQysnAwDAnPzk73lApVkepNC+zBGimkYGBgQ6M0DEyNQBKJeeAjLeKrlbKU7JScrU0MFBIVChJLS5RKCktygOalKJkZaQHdFi2kpUZ0KGJQIOAPJBxBjqmOibmOgY6JkBoqGOsY2yiYwSkwEwdQ7PYWh24qYYKxSWZOTkQ8wz0DIyBAGymEcRIExAXYihQa2xtbC0zExMjOmBiYmHGFAWJM5AG/vsp/GcKiPKSk5MQ4mFjZOUUFpdVVNfVNy/v/s8ovjZYVVVeUpSbk5GFS0BMSklDS8/EoqqH4T/jhIAgNS0NVOQXNKcCU1RDLcRPQoIHYhvfnf8Cgv/ZjcEc/gX/uU7/53z5n1kJ6BsmrN5kYmLmAMkBrVzio6UiI8bBxcYB5DIzcrJy8vLyCwsamtvbZ/9nVPXUVpRloAoIYGVmZmZjARKcQMzCymDBzi2oycnCJ2TDzMkvKUk4UBknMAAAtBJ4Ww==', 'base64');
const FIT = Buffer.from('eNpzYGBgqFYqU7Iy1FFKKyhWsjLTUSrNyyxRsjLSUcovLUnLLAEKVis5WxoYgGhXKO2jZBVtomMQWwsEDFycukz/mcL+M//8z7iMmZGDEQDarxfS', 'base64');
const at = (t, s) => [...t.createInterpolant().evaluate(s)];
const near = (a, b, by, what) => a.forEach((x, i) => assert.ok(Math.abs(x - b[i]) < by, `${what}: ${a} is not ${b}`));

test('a packed move is the move it was made from', async () => {
  const all = await openMoves(MOVES); assert.deepEqual(all.map(c => c.name), ['E900 a test turn', 'E901 still']);
  const c = all[0].clone(), by = n => c.tracks.find(t => t.name === n); assert.equal(c.duration, 2); assert.equal(c.tracks.length, 5);
  for (let s = 0; s <= 2; s += 0.13) {
    near(at(by('mixamorigHips.position'), s), [0, 1 + 0.1 * Math.sin(3 * s), 0.2 * s], 0.001, 'place');
    const q = at(by('mixamorigHips.quaternion'), s), a = Math.PI * s / 2, sign = Math.sign(q[1] * Math.sin(a) + q[3] * Math.cos(a)); near(q.map(x => x * sign), [0, Math.sin(a), 0, Math.cos(a)], 0.004, 'whole turn');
    near(at(by('mixamorigLeftLeg.quaternion'), s), [Math.sin(0.4 * Math.sin(2 * s)), 0, 0, Math.cos(0.4 * Math.sin(2 * s))], 0.004, 'knee');
    near(at(by('B001lock_1.quaternion'), s), [Math.sin(0.15 * Math.sin(5 * s)), 0, 0, Math.cos(0.15 * Math.sin(5 * s))], 0.01, 'hair');
  }
  assert.equal(by('mixamorigRightHandIndex1.quaternion').times.length, 1);      // what never moves is one key
  assert.ok(by('mixamorigLeftLeg.quaternion').times.length < 40);                // and only the keys it needs otherwise
});
test('asking for the tracks twice gives two sets: changing one leaves the other', async () => {
  const [m] = await openMoves(MOVES), a = m.tracks, b = m.tracks; a[0].values[0] = 9; assert.notEqual(b[0].values[0], 9);
});
test('the arm corrections come back as they were', async () => {
  const f = await openFit(FIT); assert.equal(f.fps, 6); assert.deepEqual([...f.outfits.C900.E900.L], [0, 2, -4, 10, 600, -6, 8, 0, 0, -40, 2, 2]); assert.equal(f.outfits.C900.E900.R, undefined);
});
test('an arm is turned in a curve: through every correction, in between the clip\'s own far keys, and without a corner', () => {
  const still = new QuaternionKeyframeTrack('mixamorigLeftArm.quaternion', [0, 1], [0, 0, 0, 1, 0, 0, 0, 1]), d = [0, 0, 0, 0, 100, 0, 0, 200, 0, 0, 100, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  const t = turnArm(still, d, 6), y = s => at(t, s)[1]; near([0, 1, 2, 3, 4, 5, 6].map(k => y(k / 6)), [0, 0.1, 0.2, 0.1, 0, 0, 0], 0.004, 'through each');
  for (let s = 0.1; s < 0.9; s += 0.05) assert.ok(Math.abs(y(s + 0.05) - 2 * y(s) + y(s - 0.05)) < 0.03, 'corner at ' + s);
  const one = turnArm(new QuaternionKeyframeTrack('a.quaternion', [0], [0, 0, 0, 1]), d, 6); assert.ok(Math.abs(at(one, 2 / 6)[1] - 0.2) < 0.004); assert.equal(turnArm(new QuaternionKeyframeTrack('a.quaternion', [0], [0, 0, 0, 1]), [0, 50, 0], 6).times.length, 1);
  assert.deepEqual([...still.values], [0, 0, 0, 1, 0, 0, 0, 1]);      // the clip itself is left as it was
});
test('an old browser unpacks the same bytes by hand', async () => {
  const noise = Buffer.from(Array.from({ length: 70000 }, (_, i) => (i * i * 7 >> 5) & (i % 900 < 450 ? 255 : 3)));
  for (const b of [MOVES, FIT, zlib.deflateSync(noise, { level: 9 }), zlib.deflateSync(noise, { level: 0 }), zlib.deflateSync(Buffer.from('aab'))]) assert.deepEqual(Buffer.from(await inflate(new Uint8Array(b), true)), zlib.inflateSync(b));
});
