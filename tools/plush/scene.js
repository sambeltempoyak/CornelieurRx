// The furry window seat of v0.15.0: every thread drawn, ten skins to a toy. Too heavy for the game; it now only photographs the toys
// (pictures.html) and stands in the comparison (compare.html).
// seen round: real shapes with a pile of short threads on them, lit by the lamp on the right and by the blue of the window behind.
//   Speed: one mesh for each toy, its threads the same skin drawn SHELLS times; shade between toys is worked out per corner from
//   a few round stand-ins. Nothing is drawn while nothing moves. A phone that falls behind gets fewer pixels, then fewer threads.
import * as T from '../../vendor/three/three.module.min.js';
import { Pile } from '../../src/ui/plush-soft.js';
import { toy } from './shape.js';
import { PLUSH } from '../../src/content/plushies.js';
let cut = {}, plain = 0; const sewn = async id => toy(PLUSH[id] ? PLUSH[id].art : id, cut);   // by its id in a save, or by its own name
export const dress = (o, flat = 0) => { cut = o; plain = flat; };   // how the toys are cut, and whether they are seen in plain light (for the skins)

const SHELLS = 10, BALLS = 8, STAND = 30, FOV = 20, LOOK = .115;   // LOOK: how much we look down on the seat
const LIGHT = `const vec3 KEY = ${globalThis.PHOTO ? 'vec3(.24, .46, .855)' : 'vec3(.545, .666, .509)'}, SKY = vec3(-.46, .55, -.70); uniform vec4 stand[${STAND}]; uniform float own[${STAND}];
  float h1(vec3 p){ return fract(sin(dot(p, vec3(41.3, 289.1, 113.5))) * 43758.5453); }
  float ns(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(h1(i), h1(i + vec3(1,0,0)), f.x), mix(h1(i + vec3(0,1,0)), h1(i + vec3(1,1,0)), f.x), f.y), mix(mix(h1(i + vec3(0,0,1)), h1(i + vec3(1,0,1)), f.x), mix(h1(i + vec3(0,1,1)), h1(i + vec3(1,1,1)), f.x), f.y), f.z); }`;
// how much light and how much open air reach a point, past the other toys: x light, y air
const SHADE = `vec2 past(vec3 p, vec3 n, float me){ float li = 1., air = 1.; for (int i = 0; i < ${STAND}; i++) { vec4 s = stand[i]; if (s.w <= 0. || abs(own[i] - me) < .5) continue; vec3 v = s.xyz - p; float d2 = dot(v, v), r2 = s.w * s.w; if (d2 > 9. * r2 + .6) continue; float d = sqrt(d2) + 1e-4;
    air *= 1. - .85 * clamp(dot(n, v / d) + .25, 0., 1.) * min(1., r2 / d2); float t = dot(v, KEY); if (t > 0.) { float q = sqrt(max(0., d2 - t * t)); li *= 1. - .78 * smoothstep(1.12, .55, q / s.w) * smoothstep(0., .25, t); } } return vec2(li, air); }`;
// a toy only asks the NEAR parts of other toys that lie closest to it
const NEAR = 9, few = s => s.replaceAll(`${STAND}`, `${NEAR}`);
const cloth = own => new T.ShaderMaterial({ uniforms: own,
  vertexShader: `attribute vec3 wa, wb, col; attribute vec2 soft; attribute float fur, shell; attribute vec4 bi, bw; ${few(LIGHT)} ${few(SHADE)}
    uniform vec4 at; uniform vec2 turn, off[${BALLS}]; uniform float me, lift, droop; varying vec3 vN, vP, vA, vB, vC, vW; varying vec2 vS, vL; varying float vH, vF;
    void main(){ vec3 n = normalize(normal), p = position; float len = max(0., fur) * .0005; vP = p; vN = n; vA = wa; vB = wb; vC = col; vS = soft; vH = shell; vF = fur < 0. ? -1. : len;
      p += n * len * shell; vec2 q = vec2(p.x * turn.x - p.y * turn.y, p.x * turn.y + p.y * turn.x); n = vec3(n.x * turn.x - n.y * turn.y, n.x * turn.y + n.y * turn.x, n.z);
      for (int i = 0; i < 4; i++) q += off[int(bi[i] + .5)] * bw[i]; q.y -= len * shell * shell * .55;
      vec3 w = vec3(q, p.z) * at.w + vec3(at.xy, at.z + lift); vW = w; vL = past(w, n, me); float ground = clamp(w.y * 3.2 + .32, 0., 1.); vL.y *= mix(mix(1., .38, max(0., -n.y) * .8 + .2), 1., ground); vN = n;
      gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
  fragmentShader: `precision highp float; varying vec3 vN, vP, vA, vB, vC, vW; varying vec2 vS, vL; varying float vH, vF; uniform vec3 dye[6]; uniform float wool, fine, glow, plain; ${few(LIGHT)}
    void main(){ vec3 n = normalize(vN); vec3 eye = normalize(cameraPosition - vW); float li = vL.x, air = vL.y * vS.x; vec3 c; float shine = 0., rim = pow(1. - max(0., dot(n, eye)), 2.6);
      if (vF < 0.) { if (vH > 0.) discard; c = vC; }
      else {
        vec3 g = vP * fine; float fz = 1.;
        if (wool > .5 && vF > .014) { vec3 q = vP * 23.; q += 1.3 * vec3(ns(q * .7), ns(q * .7 + 9.), ns(q * .7 + 21.)); vec3 i = floor(q), f = fract(q) - .5; float d = length(f), h = h1(i); if (vH > 0. && d > .74 - vH * .42 + .12 * h) discard; fz = mix(.80, 1.05, vH) * (1. - .16 * smoothstep(.25, .7, d)) * (.96 + .06 * sin(d * 34.)); n = normalize(n + f * .7); }
        else if (vH > 0.) { vec3 i = floor(g); float h = h1(i), d = length(fract(g) - .5); if (vF < .006 || h < vH * .93 || d > .82 - vH * .44) discard; }
        // the cloth that belongs here most, with a sewn crease where two meet
        float a[6]; a[0] = vA.x; a[1] = vA.y; a[2] = vA.z; a[3] = vB.x; a[4] = vB.y; a[5] = vB.z; float jit = vF > .006 ? (h1(floor(g * vec3(.8, .35, .8))) - .5) * .09 : 0.; float b1 = -9., b2 = -9.; vec3 c1 = dye[0], c2 = dye[0];
        for (int k = 0; k < 6; k++) { float v = a[k]; if (v > b1) { b2 = b1; c2 = c1; b1 = v; c1 = dye[k]; } else if (v > b2) { b2 = v; c2 = dye[k]; } }
        float e = b1 - b2 + jit, w = max(fwidth(b1 - b2), .02); c = mix(mix(c1, c2, .5), c1, smoothstep(0., w * 1.2 + .05, e)); c *= 1. - .20 * smoothstep(.20, .02, e) * step(-.9, b2) * (1. - vH);
        c = mix(c, vec3(.97, .52, .50), vS.y * .42);
        float pile = vF > .006 ? 1. : 0.; c *= mix(1., (.90 + .15 * vH) * (.965 + .07 * h1(floor(g * .45))), pile) * fz; air *= mix(1., .72 + .28 * vH, pile);
        if (pile < .5) c *= .96 + .06 * ns(vP * 90.);
      }
      float key = max(0., dot(n, KEY)), wrap = max(0., dot(n, KEY) * .62 + .38); key = mix(wrap, key, .45);
      vec3 lit = vec3(1.02, .80, .58) * key * li * (.45 + .55 * air) + mix(vec3(.44, .35, .45), vec3(.68, .61, .78), .5 + .5 * n.y) * air + vec3(.24, .12, .08) * max(0., -n.y * .6 + .4) * air;
      if (plain > .5) lit = vec3(1.) * mix(.50, 1.02, air); vec3 o = c * lit; if (plain > .5) { if (vF < 0.) o += vec3(1., .95, .88) * (pow(max(0., dot(n, normalize(vec3(.3, .5, .8)))), 90.) * 1.2); gl_FragColor = vec4(o, 1.); return; } o += (vF < 0. ? c * .8 + .04 : c * .6 + .25) * vec3(.52, .50, .92) * pow(max(0., dot(n, SKY) * .5 + .5), 5.) * rim * 1.9 * air; o += (c * .7 + .2) * vec3(1., .62, .38) * rim * max(0., n.x * .8 + .3) * .34 * li;
      if (vF < 0.) { vec3 hv = normalize(KEY + eye); float s = max(0., dot(n, hv)); o += vec3(1., .95, .88) * (pow(s, 90.) * 1.3 + pow(s, 14.) * .10); o += vec3(.62, .70, 1.) * pow(max(0., dot(n, normalize(vec3(-.45, .55, .7)))), 60.) * .45; }
      o = o * (1. + o * .10) / (1. + o * .22) * 1.09; gl_FragColor = vec4(o, 1.); }` });
const velvet = U => new T.ShaderMaterial({ uniforms: U,
  vertexShader: `attribute float edge; varying vec3 vN, vW; varying float vE; ${LIGHT} varying vec2 vL; ${SHADE} void main(){ vec3 p = position, n = normal; float dip = 0.; for (int i = 0; i < ${STAND}; i++) { vec4 s = stand[i]; if (s.w <= 0.) continue; float gap = s.y - s.w; dip += smoothstep(.10, -.05, gap) * exp(-pow((p.x - s.x) / (s.w * 1.0), 2.)); } p.y -= .045 * min(1., dip) * smoothstep(-.2, .9, n.y) ; vN = n; vW = p; vE = edge; vL = past(p, n, -5.); vL.y *= 1. - .35 * min(1., dip) * max(0., n.y); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
  fragmentShader: `precision highp float; varying vec3 vN, vW; varying float vE; varying vec2 vL; ${LIGHT}
    void main(){ vec3 n = normalize(vN), eye = normalize(cameraPosition - vW); float k = ns(vec3(vW.x * 3., vW.z * 5., vW.y * 5.)); vec3 c = mix(vec3(.36,.225,.35), vec3(.43,.27,.39), k); c *= .95 + .10 * h1(floor(vW * 210.)); if (vE > .5) c = vec3(.90, .66, .42) * (.82 + .28 * sin((vW.x + vW.y) * 150.));
      float rim = pow(1. - max(0., dot(n, eye)), 1.7), key = max(0., dot(n, KEY) * .75 + .25); vec3 o = c * (vec3(1.02,.80,.60) * key * vL.x + vec3(.42,.34,.50) * vL.y) + vec3(.58,.40,.56) * rim * .32 * vL.y;
      if (vE < .5) { float b = abs(fract(vW.x / .92) - .5); float s = smoothstep(.5, .485, b); o *= mix(.72, 1., s); } o *= .52 + .48 * smoothstep(-1.25, -.05, vW.y); gl_FragColor = vec4(o, 1.); }` });

// the seat: one long cushion, its round front edge towards us, with a piped seam
function seat() {
  const prof = [[-.62, -.02, -.8, .3, .95, 0], [-.55, 0, -.62, 0, 1, 0], [0, 0, -.3, 0, 1, 0], [.2, 0, 0, 0, 1, 0], [.44, 0, 0, 0, 1, 0], [.54, -.012, 0, .3, .95, 0], [.61, -.055, 0, .75, .66, 0], [.632, -.085, 0, .95, .3, 0], [.632, -.085, 0, .6, .8, 1], [.655, -.098, 0, .95, .3, 1], [.652, -.122, 0, .8, -.6, 1], [.632, -.128, 0, .3, -.9, 1], [.632, -.128, 0, 1, .1, 0], [.645, -.24, 0, 1, 0, 0], [.64, -.5, 0, 1, -.1, 0], [.62, -1.6, 0, 1, -.1, 0]], X = 96, W = 14, p = [], n = [], e = [], ix = [];
  prof.forEach(([z, y, , nz, ny, ed], j) => { for (let i = 0; i <= X; i++) { const l = Math.hypot(nz, ny); p.push((i / X - .5) * W, y, z); n.push(0, ny / l, nz / l); e.push(ed); if (j && i) { const a = (j - 1) * (X + 1) + i - 1, b = a + X + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); } } });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('edge', new T.Float32BufferAttribute(e, 1)); g.setIndex(ix); return g;
}

// how wide the seat is for this many toys: a few sit close to us, twelve have room. Nothing in the picture says how many could come.
const roomFor = n => [2.1, 2.1, 2.3, 2.5, 2.65, 2.75][n] ?? Math.min(3.05, 2.75 + (n - 5) * .045);
const tallFor = n => Math.min(4.9, 2.6 + n * .22);

export async function openSeat(cv, { onHit, onTap, onHold, steady } = {}) {
  const R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'low-power' }); R.outputColorSpace = T.LinearSRGBColorSpace; R.setClearColor(0, 0);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(FOV, 1, .5, 60), pile = new Pile(3), toys = new Map(), ray = new T.Raycaster();
  const U = { stand: { value: Array.from({ length: STAND }, () => new T.Vector4()) }, own: { value: new Float32Array(STAND).fill(-9) } };
  const cushion = new T.Mesh(seat(), velvet(U)); cushion.frustumCulled = false; cushion.material.side = T.DoubleSide; scene.add(cushion);
  let W = 0, H = 0, count = 1, level = 0, raf = 0, last = 0, slow = 0, dead = false, unit = 100; if (!steady) try { level = Math.min(2, +localStorage.getItem('crx-plush-ease') || 0); } catch (e) { /* private window */ }
  const seen = { x: 0, y: 0, c: 1, s: 0, d: new Float32Array(BALLS * 2) };

  function size() {
    W = cv.clientWidth; H = cv.clientHeight; if (!W || !H) return;
    R.setPixelRatio(Math.min(level ? 1.25 : 2, window.devicePixelRatio || 1)); R.setSize(W, H, false);
    unit = Math.min(W / roomFor(count), H / tallFor(count)); const tall = H / unit, wide = W / unit, foot = .62, far = tall / 2 / Math.tan(FOV / 2 * Math.PI / 180);
    cam.aspect = W / H; const mid = tall / 2 - foot; cam.position.set(0, mid + far * Math.sin(LOOK), far * Math.cos(LOOK)); cam.lookAt(0, mid, 0); cam.near = far - 3; cam.far = far + 4; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    for (const t of toys.values()) t.u.fine.value = hair(); pile.width(Math.min(wide - .14, 9)); pile.ceil = tall + 1.6; wake();
  }
  const point = e => { const b = cv.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), cam); const o = ray.ray.origin, d = ray.ray.direction, k = (.12 - o.z) / d.z; return [o.x + d.x * k, o.y + d.y * k]; };
  const hair = () => Math.min(170, Math.max(70, unit * R.getPixelRatio() / 2.3));   // threads stay about as thin on every screen
  async function bring(id, spot) {
    const s = await sewn(id); if (dead || toys.has(id)) return toys.get(id);
    const g = new T.InstancedBufferGeometry(), at = (k, n, norm) => new T.BufferAttribute(s[k], n, norm); g.setAttribute('position', at('position', 3)); g.setAttribute('normal', at('normal', 3, true)); g.setAttribute('wa', at('wa', 3, true)); g.setAttribute('wb', at('wb', 3, true)); g.setAttribute('col', at('col', 3, true)); g.setAttribute('soft', at('soft', 2, true)); g.setAttribute('fur', at('fur', 1)); g.setAttribute('bi', at('bi', 4)); g.setAttribute('bw', at('bw', 4, true)); g.setIndex(at('index', 1));
    const n = level > 1 ? 5 : SHELLS; /* the tips first, so what they hide is never shaded */ g.setAttribute('shell', new T.InstancedBufferAttribute(Float32Array.from({ length: SHELLS }, (_, i) => Math.max(0, 1 - i / (n - 1))), 1)); g.instanceCount = n;
    const dye = Array.from({ length: 6 }, (_, i) => new T.Vector3(...(i * 3 < s.cloths.length ? s.cloths.slice(i * 3, i * 3 + 3) : [0, 0, 0])));
    const m = cloth({ stand: { value: Array.from({ length: NEAR }, () => new T.Vector4()) }, own: { value: new Float32Array(NEAR).fill(-9) }, plain: { value: plain }, at: { value: new T.Vector4(0, 0, 0, 1) }, turn: { value: new T.Vector2(1, 0) }, off: { value: Array.from({ length: BALLS }, () => new T.Vector2()) }, me: { value: toys.size }, lift: { value: 0 }, dye: { value: dye }, wool: { value: s.wool }, fine: { value: hair() } });
    const mesh = new T.Mesh(g, m); mesh.frustumCulled = false; scene.add(mesh); const t = { id, mesh, u: m.uniforms, body: pile.add(id, s.balls, spot.x, spot.y, spot.a), up: 0, to: 0, foot: s.foot }; toys.set(id, t); wake(); return t;
  }
  function paint(dt = 0) {
    let k = 0; const st = U.stand.value, ow = U.own.value; let moving = false;
    for (const t of toys.values()) {
      pile.view(t.body, seen); const u = t.u; t.up += (t.to - t.up) * Math.min(1, dt * 14); if (Math.abs(t.to - t.up) > .004) moving = true; u.at.value.set(seen.x, seen.y, 0, 1 + t.up * .16); u.turn.value.set(seen.c, seen.s); u.lift.value = t.up; for (let i = 0; i < BALLS; i++) u.off.value[i].set(seen.d[i * 2], seen.d[i * 2 + 1]);
      for (const b of t.body.p) if (b.r > .15 && k < STAND) { st[k].set(b.x, b.y, t.up, b.r * .95); ow[k++] = u.me.value; }
    }
    for (; k < STAND; k++) { st[k].w = 0; ow[k] = -9; }
    for (const t of toys.values()) {
      const u = t.u, c = u.at.value, near = []; for (let i = 0; i < STAND && st[i].w; i++) if (ow[i] !== u.me.value) near.push([Math.hypot(st[i].x - c.x, st[i].y - c.y) - st[i].w, st[i]]); near.sort((a, b) => a[0] - b[0]);
      for (let i = 0; i < NEAR; i++) { if (near[i]) u.stand.value[i].copy(near[i][1]); else u.stand.value[i].w = 0; }
    }
    R.render(scene, cam); return moving;
  }
  function frame(now) {
    raf = 0; if (dead) return; const dt = Math.min(.034, (now - last) / 1000 || .016); last = now;
    pile.step(dt); if (pile.hits.length && onHit) onHit(Math.max(...pile.hits)); const moving = paint(dt);
    slow = slow * .96 + (dt > .029 ? .04 : 0); if (slow > .6 && level < 2 && !steady) { level++; slow = 0; try { localStorage.setItem('crx-plush-ease', level); } catch (e) { /* private window */ } if (level > 1) for (const t of toys.values()) { const g = t.mesh.geometry, a = g.getAttribute('shell'); for (let i = 0; i < SHELLS; i++) a.array[i] = Math.max(0, 1 - i / 4); a.needsUpdate = true; g.instanceCount = 5; } size(); }
    if (!pile.asleep || moving) raf = requestAnimationFrame(frame);
  }
  function wake() { pile.wake(); if (!raf && !dead) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  // fingers: each may hold a toy of its own
  const held = new Map(), down = e => { const [x, y] = point(e), b = pile.at(x, y, .1); if (!b || [...held.values()].some(h => h.body === b)) return; e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x2) { /* fine */ } const t = toys.get(b.id); pile.hold(b, x, y); t.to = .34; held.set(e.pointerId, { body: b, t, x: e.clientX, y: e.clientY, at: performance.now(), far: 0 }); cv.classList.add('holding'); if (onHold) onHold(b.id); wake(); },
    move = e => { const h = held.get(e.pointerId); if (!h) { if (e.pointerType === 'mouse') cv.style.cursor = pile.at(...point(e), .02) ? 'grab' : ''; return; } h.far = Math.max(h.far, Math.hypot(e.clientX - h.x, e.clientY - h.y)); const [x, y] = point(e); pile.move(h.body, Math.max(-pile.half, Math.min(pile.half, x)), Math.max(.02, y)); wake(); },
    up = e => { const h = held.get(e.pointerId); if (!h) return; held.delete(e.pointerId); h.t.to = 0; pile.drop(h.body); if (!held.size) cv.classList.remove('holding'); if (h.far < 8 && performance.now() - h.at < 450 && e.type === 'pointerup') { pile.hop(h.body); if (onTap) onTap(h.body.id); } wake(); };
  cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  const eye = new ResizeObserver(() => size()); eye.observe(cv); cv.addEventListener('webglcontextrestored', wake);

  return {
    pile, toys, bring, wake, cushion,
    room(n) { count = Math.max(1, n); size(); return { half: pile.half, top: H / unit - .62 }; },
    settle(frames = 900) { for (let i = 0; i < frames && pile.step(); i++); paint(); },   // for those who asked for no motion
    poke(id) { const t = toys.get(id); if (t) { pile.hop(t.body); wake(); } },
    where() { return Object.fromEntries([...toys].map(([id, t]) => [id, [+(t.body.x / pile.half).toFixed(3), +t.body.y.toFixed(3), +t.body.a.toFixed(3)]])); },
    paint, size,
    spot(x, y, z = 0) { const v = new T.Vector3(x, y, z).project(cam); return [(v.x + 1) / 2 * cv.width, (1 - v.y) / 2 * cv.height, unit * R.getPixelRatio()]; },   // where a point is in the picture, and how large a unit
    close() { dead = true; cancelAnimationFrame(raf); eye.disconnect(); for (const t of toys.values()) { t.mesh.geometry.dispose(); t.mesh.material.dispose(); } cushion.geometry.dispose(); cushion.material.dispose(); R.dispose(); R.forceContextLoss(); },
  };
}
