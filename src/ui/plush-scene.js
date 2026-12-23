// The window seat with her soft toys on it (screens/plushies.js), in three dimensions and light. The toys move flat (ui/plush-soft.js) and
// are round: a coarse body of about 2,400 triangles with a photograph of its cloth laid on it (tools/plush/ sculpts and photographs them).
//   They press into each other: a corner that would be inside a neighbour, or in the seat, is pushed out of it, so they dent and bulge.
//   When one is picked up the others turn to look at it.
//   Speed: one draw and one picture for each toy, all light worked out per corner. Nothing is drawn while nothing moves; close() lets go of it all.
import * as T from '../../vendor/three/three.module.min.js';
import { Pile } from './plush-soft.js';
import { BODIES } from './plush-bodies.js';

const BALLS = 8, STAND = 30, NEAR = 8, FOV = 20, LOOK = .115, FOOT = .62;   // LOOK: how much we look down on the seat
const LIGHT = 'const vec3 KEY = vec3(.545, .666, .509), SKY = vec3(-.46, .55, -.70);';
// how much light and how much open air reach a point, past the round parts of other toys: x light, y air
const past = n => `uniform vec4 stand[${n}]; vec2 past(vec3 p, vec3 n){ float li = 1., air = 1.; for (int i = 0; i < ${n}; i++) { vec4 s = stand[i]; if (s.w <= 0.) continue; vec3 v = s.xyz - p; float d2 = dot(v, v), r2 = s.w * s.w; if (d2 > 9. * r2 + 1.) continue; float d = sqrt(d2) + 1e-4;
    air *= 1. - .85 * clamp(dot(n, v / d) + .25, 0., 1.) * min(1., r2 / d2); float t = dot(v, KEY); if (t > 0.) { float q = sqrt(max(0., d2 - t * t)); li *= 1. - .78 * smoothstep(1.12, .55, q / s.w) * smoothstep(0., .25, t); } } return vec2(li, air); }`;
const cloth = own => new T.ShaderMaterial({ uniforms: own,
  vertexShader: `attribute vec4 nn, bi, bw; attribute vec2 skin; ${LIGHT} ${past(NEAR)}
    uniform vec4 at; uniform vec2 turn, off[${BALLS}]; uniform vec2 face; uniform float lift; varying vec2 vU; varying vec3 vL, vN, vW;
    void main(){ vec3 p = position / 16000., n = nn.xyz; vU = skin; float cy = cos(face.x), sy = sin(face.x), cp = cos(face.y), sp = sin(face.y);
      p = vec3(p.x * cy + p.z * sy, p.y, p.z * cy - p.x * sy); n = vec3(n.x * cy + n.z * sy, n.y, n.z * cy - n.x * sy); p.yz = vec2(p.y * cp - p.z * sp, p.y * sp + p.z * cp); n.yz = vec2(n.y * cp - n.z * sp, n.y * sp + n.z * cp);
      vec2 q = vec2(p.x * turn.x - p.y * turn.y, p.x * turn.y + p.y * turn.x); n = normalize(vec3(n.x * turn.x - n.y * turn.y, n.x * turn.y + n.y * turn.x, n.z));
      for (int i = 0; i < 4; i++) q += off[int(bi[i] + .5)] * bw[i] * 1.35;
      vec3 w = vec3(q, p.z) * at.w + vec3(at.xy, lift);
      for (int i = 0; i < ${NEAR}; i++) { vec4 s = stand[i]; if (s.w <= 0.) continue; vec3 v = w - s.xyz; v.z *= .75; float d = length(v) + 1e-4, in_ = s.w * 1.03 - d; if (in_ > 0.) { vec3 o = v / d; w += o * in_ * .62; n = normalize(mix(n, -o, min(.35, in_ * 3.))); } }   // pressed in by a neighbour
      float low = -.035 - w.y; if (low > 0. && lift < .2) { w.y += low * .92; w.xz += n.xz * low * .55; }                                         // sat flat, and wider for it
      vec2 g = past(w, n); g.y *= mix(mix(1., .40, max(0., -n.y) * .8 + .2), 1., clamp(w.y * 3.2 + .32, 0., 1.)); float key = mix(max(0., dot(n, KEY) * .62 + .38), max(0., dot(n, KEY)), .35), air = g.y * (.4 + .6 * nn.w);
      vL = vec3(1.08, .86, .64) * key * g.x * (.5 + .5 * air) + mix(vec3(.44, .35, .45), vec3(.68, .61, .78), .5 + .5 * n.y) * air + vec3(.24, .12, .08) * max(0., -n.y * .6 + .4) * air; vN = n; vW = w; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
  fragmentShader: `precision mediump float; uniform sampler2D map; varying vec2 vU; varying vec3 vL; varying highp vec3 vN, vW; ${LIGHT}
    void main(){ vec3 c = texture2D(map, vU).rgb, n = normalize(vN), eye = normalize(cameraPosition - vW); float r = 1. - max(0., dot(n, eye)), rim = r * r * r; vec3 o = c * vL;
      o += (c * .7 + .22) * (vec3(.50, .48, .90) * max(0., dot(n, SKY) * .6 + .4) + vec3(1., .62, .38) * max(0., n.x * .8 + .2) * .5) * rim * vL.g; gl_FragColor = vec4(o * (1. + o * .10) / (1. + o * .22) * 1.12, 1.); }` });   // rim: the short nap of the cloth catching light at the edge
const velvet = U => new T.ShaderMaterial({ uniforms: U, side: T.DoubleSide,
  vertexShader: `attribute float edge; ${LIGHT} ${past(STAND)} varying vec3 vC, vW; varying float vE; void main(){ vec3 p = position, n = normal; float dip = 0.; for (int i = 0; i < ${STAND}; i++) { vec4 s = stand[i]; if (s.w <= 0.) continue; float d = length(vec2(p.x - s.x, p.z - .1)) / s.w; dip = max(dip, smoothstep(1.35, .2, d) * smoothstep(s.w + .14, s.w - .06, s.y)); } p.y -= dip * .055 * (1. - edge); vW = p; vE = edge;
      vec2 g = past(p, n); vec3 eye = normalize(cameraPosition - p); float rim = pow(1. - max(0., dot(n, eye)), 1.7), key = max(0., dot(n, KEY) * .75 + .25); vC = (edge > .5 ? vec3(.90, .66, .42) : vec3(.39, .245, .37)) * (vec3(1.02, .80, .60) * key * g.x + vec3(.42, .34, .50) * g.y) + vec3(.58, .40, .56) * rim * .32 * g.y; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
  fragmentShader: 'precision highp float; varying vec3 vC, vW; varying float vE; void main(){ vec3 o = vC; if (vE < .5) { float b = abs(fract(vW.x / .92) - .5); o *= mix(.72, 1., smoothstep(.5, .485, b)); } else o *= .8 + .2 * sin(vW.x * 95. + vW.y * 60.); o *= .52 + .48 * smoothstep(-1.25, -.05, vW.y); gl_FragColor = vec4(o, 1.); }' });

// the seat: one long cushion, its round front edge towards us, with a piped seam
function seat() {
  const prof = [[-.62, -.02, -.8, .3, .95, 0], [-.55, 0, -.62, 0, 1, 0], [0, 0, -.3, 0, 1, 0], [.2, 0, 0, 0, 1, 0], [.44, 0, 0, 0, 1, 0], [.54, -.012, 0, .3, .95, 0], [.61, -.055, 0, .75, .66, 0], [.632, -.085, 0, .95, .3, 0], [.632, -.085, 0, .6, .8, 1], [.655, -.098, 0, .95, .3, 1], [.652, -.122, 0, .8, -.6, 1], [.632, -.128, 0, .3, -.9, 1], [.632, -.128, 0, 1, .1, 0], [.645, -.24, 0, 1, 0, 0], [.64, -.5, 0, 1, -.1, 0], [.62, -1.6, 0, 1, -.1, 0]], X = 96, W = 14, p = [], n = [], e = [], ix = [];
  prof.forEach(([z, y, , nz, ny, ed], j) => { for (let i = 0; i <= X; i++) { const l = Math.hypot(nz, ny); p.push((i / X - .5) * W, y, z); n.push(0, ny / l, nz / l); e.push(ed); if (j && i) { const a = (j - 1) * (X + 1) + i - 1, b = a + X + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); } } });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('edge', new T.Float32BufferAttribute(e, 1)); g.setIndex(ix); return g;
}

const roomFor = n => [2.1, 2.1, 2.3, 2.5, 2.65, 2.75][n] ?? Math.min(3.05, 2.75 + (n - 5) * .045), tallFor = n => Math.min(4.9, 2.6 + n * .22);   // a few sit close to us, twelve have room
const file = (id, end) => new URL(`../../assets/plush/body/${id}.${end}`, import.meta.url).href;
async function body(id) {
  const [buf, im] = await Promise.all([fetch(file(id, 'bin')).then(r => { if (!r.ok) throw new Error(id); return r.arrayBuffer(); }), new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(id)); i.src = file(id, 'webp'); })]);
  const [n, m] = new Uint16Array(buf, 0, 2), g = new T.BufferGeometry(); let o = 4; const part = (A, k) => { const a = new A(buf.slice(o, o + n * k * A.BYTES_PER_ELEMENT)); o += a.byteLength; return a; };
  g.setAttribute('position', new T.BufferAttribute(part(Int16Array, 3), 3)); g.setAttribute('skin', new T.BufferAttribute(part(Uint16Array, 2), 2, true)); g.setAttribute('nn', new T.BufferAttribute(part(Int8Array, 4), 4, true)); g.setAttribute('bi', new T.BufferAttribute(part(Uint8Array, 4), 4)); g.setAttribute('bw', new T.BufferAttribute(part(Uint8Array, 4), 4, true)); g.setIndex(new T.BufferAttribute(new Uint16Array(buf.slice(o, o + m * 2)), 1));
  const t = new T.Texture(im); t.colorSpace = T.NoColorSpace; t.flipY = false; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.needsUpdate = true; return { g, t };
}

export async function openSeat(cv, { onHit, onTap, onHold, steady } = {}) {
  const R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'low-power' }); R.outputColorSpace = T.LinearSRGBColorSpace; R.setClearColor(0, 0);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(FOV, 1, .5, 60), pile = new Pile(3), toys = new Map(), ray = new T.Raycaster(), st = Array.from({ length: STAND }, () => new T.Vector4()), own = new Array(STAND);
  const cushion = new T.Mesh(seat(), velvet({ stand: { value: st } })); cushion.frustumCulled = false; scene.add(cushion);
  let W = 0, H = 0, count = 1, coarse = false, raf = 0, last = 0, slow = 0, dead = false, unit = 100; if (!steady) try { coarse = localStorage.getItem('crx-plush-coarse') === '1'; } catch (e) { /* private window */ }
  const seen = { x: 0, y: 0, c: 1, s: 0, d: new Float32Array(BALLS * 2) };

  function size() {
    W = cv.clientWidth; H = cv.clientHeight; if (!W || !H || dead) return;
    R.setPixelRatio(Math.min(coarse ? 1.25 : 2, window.devicePixelRatio || 1)); R.setSize(W, H, false);
    unit = Math.min(W / roomFor(count), H / tallFor(count)); const tall = H / unit, far = tall / 2 / Math.tan(FOV / 2 * Math.PI / 180), mid = tall / 2 - FOOT;
    cam.aspect = W / H; cam.position.set(0, mid + far * Math.sin(LOOK), far * Math.cos(LOOK)); cam.lookAt(0, mid, 0); cam.near = far - 3; cam.far = far + 4; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    pile.width(Math.min(W / unit - .14, 9)); pile.ceil = tall + 1.6; wake();
  }
  const point = e => { const b = cv.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), cam); const o = ray.ray.origin, d = ray.ray.direction, k = (.12 - o.z) / d.z; return [o.x + d.x * k, o.y + d.y * k]; };
  function paint(dt = 0) {
    let k = 0, moving = false, up = null; const e = Math.min(1, dt * 14), slowly = Math.min(1, dt * 5); for (const t of toys.values()) if (t.to) up = t;
    for (const t of toys.values()) {
      const u = t.u, b = t.body; pile.view(b, seen); t.up += (t.to - t.up) * e; if (Math.abs(t.to - t.up) > .004) moving = true; u.at.value.set(seen.x, seen.y, 0, 1 + t.up * .12); u.turn.value.set(seen.c, seen.s); u.lift.value = t.up * .9; for (let i = 0; i < BALLS; i++) u.off.value[i].set(seen.d[i * 2] || 0, seen.d[i * 2 + 1] || 0);
      // the others look at the one in her hand; that one swings a little with the pull
      let yaw = 0, nod = 0; if (up && t !== up) { const dx = up.body.cx - b.cx, dy = up.body.cy - b.cy, X = dx * seen.c + dy * seen.s, Y = dy * seen.c - dx * seen.s, l = Math.hypot(X, Y) || 1; yaw = .42 * X / l; nod = -.24 * Y / l; } else if (t === up) yaw = Math.max(-.5, Math.min(.5, (b.cx - (t.was ?? b.cx)) / (dt || .016) * .10)); t.was = b.cx;
      t.yaw += (yaw - t.yaw) * slowly; t.nod += (nod - t.nod) * slowly; if (Math.abs(yaw - t.yaw) + Math.abs(nod - t.nod) > .01) moving = true; u.face.value.set(t.yaw, t.nod);
      for (const p of b.p) if (p.r > .15 && k < STAND) { st[k].set(p.x, p.y, t.up * .9, p.r * .97); own[k++] = t; }
    }
    for (let i = k; i < STAND; i++) st[i].w = 0;
    for (const t of toys.values()) { const c = t.u.at.value, near = []; for (let i = 0; i < k; i++) if (own[i] !== t) near.push([Math.hypot(st[i].x - c.x, st[i].y - c.y) - st[i].w, st[i]]); near.sort((a, b) => a[0] - b[0]); for (let i = 0; i < NEAR; i++) { if (near[i]) t.u.stand.value[i].copy(near[i][1]); else t.u.stand.value[i].w = 0; } }
    R.render(scene, cam); return moving;
  }
  function frame(now) {
    raf = 0; if (dead) return; const dt = Math.min(.034, Math.max(0, now - last) / 1000 || .016); last = now;
    pile.step(dt); if (pile.hits.length && onHit) onHit(Math.max(...pile.hits)); const moving = paint(dt);
    slow = slow * .96 + (dt > .029 ? .04 : 0); if (slow > .6 && !coarse && !steady) { coarse = true; try { localStorage.setItem('crx-plush-coarse', '1'); } catch (e) { /* private window */ } size(); }
    if (!pile.asleep || moving) raf = requestAnimationFrame(frame);
  }
  function wake() { pile.wake(); if (!raf && !dead) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  // fingers: each may hold a toy of its own
  const held = new Map();
  const down = e => { const [x, y] = point(e), b = pile.at(x, y, .1); if (!b || [...held.values()].some(h => h.body === b)) return; e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x2) { /* fine */ } const t = toys.get(b.id); held.set(e.pointerId, { body: b, t, x: e.clientX, y: e.clientY, far: 0, at: performance.now() }); t.to = .35; pile.hold(b, x, y); cv.classList.add('holding'); if (onHold) onHold(b.id); wake(); };
  const move = e => { const h = held.get(e.pointerId); if (!h) { if (e.pointerType === 'mouse') cv.style.cursor = pile.at(...point(e), .02) ? 'grab' : ''; return; } h.far = Math.max(h.far, Math.hypot(e.clientX - h.x, e.clientY - h.y)); pile.move(h.body, ...point(e)); wake(); };
  const up = e => { const h = held.get(e.pointerId); if (!h) return; held.delete(e.pointerId); h.t.to = 0; pile.drop(h.body); if (!held.size) cv.classList.remove('holding'); if (h.far < 8 && performance.now() - h.at < 450 && e.type === 'pointerup') { pile.hop(h.body); if (onTap) onTap(h.body.id); } wake(); };
  cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  const eye = new ResizeObserver(() => size()); eye.observe(cv); cv.addEventListener('webglcontextrestored', wake);

  return {
    pile, toys, wake, paint, size,
    async bring(id, spot) {
      const { g, t: map } = await body(id); if (dead || toys.has(id)) { g.dispose(); map.dispose(); return toys.get(id); }
      const m = cloth({ map: { value: map }, stand: { value: Array.from({ length: NEAR }, () => new T.Vector4()) }, at: { value: new T.Vector4(0, 0, 0, 1) }, turn: { value: new T.Vector2(1, 0) }, face: { value: new T.Vector2() }, off: { value: Array.from({ length: BALLS }, () => new T.Vector2()) }, lift: { value: 0 } });
      const mesh = new T.Mesh(g, m); mesh.frustumCulled = false; scene.add(mesh); const t = { id, mesh, map, u: m.uniforms, body: pile.add(id, BODIES[id].balls, spot.x, spot.y, spot.a), up: 0, to: 0, yaw: 0, nod: 0 }; toys.set(id, t); wake(); return t;
    },
    room(n) { count = Math.max(1, n); size(); return { half: pile.half, top: H / unit - FOOT }; },
    settle(frames = 900) { for (let i = 0; i < frames && pile.step(); i++); paint(); },   // for those who asked for no motion
    poke(id) { const t = toys.get(id); if (t) { pile.hop(t.body); wake(); } },
    where() { return Object.fromEntries([...toys].map(([id, t]) => [id, [+(t.body.x / pile.half).toFixed(3), +t.body.y.toFixed(3), +t.body.a.toFixed(3)]])); },
    close() { dead = true; cancelAnimationFrame(raf); eye.disconnect(); for (const t of toys.values()) { t.mesh.geometry.dispose(); t.mesh.material.dispose(); t.map.dispose(); } cushion.geometry.dispose(); cushion.material.dispose(); R.dispose(); R.forceContextLoss(); },
  };
}
