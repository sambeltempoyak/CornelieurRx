// Ocha as her real figure: the light head (16 keys), one outfit on its own
// skeleton, a hairstyle on the head joint, and the hand-keyed game clips.
// Everything comes from a kit folder outside this repository (a wardrobe
// build sheet, schema crx-build/8). One canvas and one figure are shared by
// every screen: mount() moves her to where she is wanted.
import * as T from '../../vendor/three/three.module.min.js';
import { GLTFLoader } from '../../vendor/three/GLTFLoader.js';
import { MeshoptDecoder } from '../../vendor/three/meshopt_decoder.module.js';

// camera [x, y, z, look-at height], field of view 28; +x is her left, the side the light falls on
const SCENES = {
  home: { cam: [0.45, 1.3, 3.0, 1.22], loop: 'E001', rest: ['E002', 'E003', 'E032', 'E030'] },
  wardrobe: { cam: [0.3, 1.04, 4.5, 0.93], loop: 'E050', rest: ['E052', 'E053', 'E059', 'E058'], turn: true },
  boutique: { cam: [0.15, 1.04, 4.5, 0.93], loop: 'E050', rest: ['E058', 'E002'], turn: true },
  cards: { cam: [0.5, 1.3, 3.1, 1.24], loop: 'E001', rest: ['E034', 'E056'] },
  counter: { cam: [0.4, 1.38, 2.9, 1.3], loop: 'E010', rest: ['E011'] },
  jog: { cam: [-5.4, 1.0, 0, 1.0], loop: 'E040', rest: [], mirror: true },
};
// a passing gesture for each mood she can be asked for
const MOODS = { smile: ['E012', 'E020'], wink: ['E071', 'E012'], think: ['E034', 'E003', 'E056'], proud: ['E038', 'E037'], soft: ['E032', 'E023'], cheer: ['E014', 'E055'], back: ['E004'] };

// The clips' faces are written for the full head (ARKit names); the light head
// has sixteen keys. Each of its keys is a mix of the old ones.
const avg = (c, a, b) => ((c[a] || 0) + (c[b] || 0)) / 2;
const FACE16 = {
  eyeBlinkLeft: c => c.eyeBlinkLeft || 0, eyeBlinkRight: c => c.eyeBlinkRight || 0,
  jawOpen: c => Math.min(0.6, c.jawOpen || 0),
  smile: c => avg(c, 'mouthSmileLeft', 'mouthSmileRight'),
  browUp: c => Math.max(c.browInnerUp || 0, avg(c, 'browOuterUpLeft', 'browOuterUpRight')),
  browDown: c => avg(c, 'browDownLeft', 'browDownRight'),
  squint: c => Math.max(avg(c, 'eyeSquintLeft', 'eyeSquintRight'), avg(c, 'cheekSquintLeft', 'cheekSquintRight') * 0.8),
  sad: c => avg(c, 'mouthFrownLeft', 'mouthFrownRight'),
  pout: c => Math.max(c.mouthPucker || 0, (c.mouthShrugLower || 0) * 0.5),
  surprised: c => avg(c, 'eyeWideLeft', 'eyeWideRight') * 0.8,
  viseme_O: c => Math.min(0.75, c.mouthFunnel || 0),
};

export async function openKit(base) {
  const sheet = await fetch(base + 'kit.json').then(r => { if (!r.ok) throw new Error('no kit at ' + base); return r.json(); });
  const L = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), TL = new T.TextureLoader();
  const get = f => L.loadAsync(base + encodeURIComponent(f));
  const tex = async (f, srgb) => { const t = await TL.loadAsync(base + encodeURIComponent(f)); t.flipY = false; if (srgb) t.colorSpace = T.SRGBColorSpace; return t; };
  const unlit = m => new T.MeshBasicMaterial({ name: m.name, map: m.emissiveMap || m.map, side: T.DoubleSide }); // the light is already in every picture

  const cv = document.createElement('canvas'); cv.className = 'ocha3d';
  const R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'low-power' });
  R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); R.outputColorSpace = T.SRGBColorSpace;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, 0.05, 50);
  const figure = new T.Group(); scene.add(figure);
  const shadow = new T.Mesh(new T.CircleGeometry(0.34, 32), new T.MeshBasicMaterial({ color: 0x34474a, transparent: true, opacity: 0.1 }));
  shadow.rotation.x = -Math.PI / 2; shadow.scale.y = 0.6; scene.add(shadow);

  const [headG, clipsG, faceJ, shutFace, shutHead] = await Promise.all([
    get(sheet.head.glb), get(sheet.game.clips), fetch(base + (sheet.game.faceXi || sheet.game.face)).then(r => r.json()),
    tex(sheet.head.closedFace, true), tex(sheet.head.closedHead, true)]);
  const xi = !!sheet.game.faceXi, KEYS16 = morphs => Object.keys(morphs[0]?.morphTargetDictionary || {});
  const game = { clips: clipsG.animations, face: faceJ.clips || {}, use: faceJ.use || {}, rest: sheet.game.rest, head: sheet.game.head };
  const clipBy = code => game.clips.find(a => a.name.startsWith(code));

  /* the head: closed-lid paint by blink, the worn hair's shadow, dark scalp and hidden parts */
  const white = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1), black = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); white.needsUpdate = black.needsUpdate = true;
  const U = { bl: { value: 0 }, br: { value: 0 }, headInv: { value: new T.Matrix4() }, F4_M_Face: { sh: { value: white }, mk: { value: black } }, F4_M_BackHead: { sh: { value: white }, mk: { value: black } } };
  const headRig = new T.Group(); headRig.add(headG.scene); const morphs = [];
  headG.scene.traverse(o => {
    if (!o.isMesh) return; o.frustumCulled = false; if (o.morphTargetDictionary) morphs.push(o);
    const m = o.material = unlit(o.material), u = U[m.name]; if (!u) return;
    const shut = { value: m.name === 'F4_M_Face' ? shutFace : shutHead };
    m.onBeforeCompile = p => {
      Object.assign(p.uniforms, { shutMap: shut, bl: U.bl, br: U.br, hairSh: u.sh, hairMk: u.mk, headInv: U.headInv });
      // her left and right are told apart in the head's own space: packed positions are not in metres
      p.vertexShader = p.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 headInv; varying float vSideX;').replace('#include <project_vertex>', 'vSideX = (headInv * modelMatrix * vec4(transformed, 1.0)).x;\n#include <project_vertex>');
      p.fragmentShader = p.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D shutMap, hairSh, hairMk;\nuniform float bl, br;\nvarying float vSideX;')
        .replace('#include <map_fragment>', `vec4 mk = texture2D( hairMk, vMapUv ); if ( mk.g > 0.5 ) discard;
  vec3 skin = mix( texture2D( map, vMapUv ).rgb, texture2D( shutMap, vMapUv ).rgb, clamp( vSideX > 0.0 ? bl : br, 0.0, 1.0 ) ) * texture2D( hairSh, vMapUv ).rgb;
  diffuseColor.rgb *= mix( skin, vec3( 0.012, 0.008, 0.007 ), mk.r );`);
    };
  });
  const eyes = ['L', 'R'].map(k => headG.scene.getObjectByName('A000_eye_' + k)), eye0 = eyes.map(e => e && e.quaternion.clone()), eu = new T.Euler(), eq = new T.Quaternion();
  const setKey = (n, v) => { for (const m of morphs) { const i = m.morphTargetDictionary[n]; if (i !== undefined) m.morphTargetInfluences[i] = v; } };
  const getKey = n => { const m = morphs[0], i = m && m.morphTargetDictionary[n]; return i === undefined ? 0 : m.morphTargetInfluences[i]; };

  /* hair: hangs on the head, brings its own shadow and mask for the head's skin */
  const hairs = {}; let hairOn = null;
  const loadHair = h => hairs[h.id] ||= Promise.all([get(h.rig || h.glb), tex(h.shadowFace, true), tex(h.shadowHead, true), tex(h.maskFace), tex(h.maskHead), h.sway ? get(h.sway) : null]).then(([g, sf, sh, mf, mh, sw]) => {
    const bones = []; g.scene.traverse(o => { if (o.isMesh) { o.material = unlit(o.material); o.frustumCulled = false; } if (o.isBone) bones.push([o, o.quaternion.clone()]); });
    const sway = {}; if (sw) sw.animations.forEach(a => { sway[a.name] = a.tracks; });
    return { id: h.id, o: g.scene, sf, sh, mf, mh, bones, sway };
  });
  /* outfits: each brings its own skeleton; the head hangs on whichever one is worn */
  const worn = {}; let body = null;
  const loadBody = f => worn[f.id] ||= get(f.glb).then(g => {
    const r = g.scene; r.traverse(o => { if (o.isMesh) { o.material = unlit(o.material); o.frustumCulled = false; } }); r.updateMatrixWorld(true);
    let hb, hips; r.traverse(o => { if (o.isBone && /Head$/.test(o.name)) hb = o; if (o.isBone && /Hips$/.test(o.name)) hips = o; });
    hb.userData.rest = hb.position.clone();
    const rest = []; r.traverse(o => { if (o.isBone) rest.push([o, o.position.clone(), o.quaternion.clone()]); });
    return { f, r, hb, inv: hb.matrixWorld.clone().invert(), hips: hips.position.clone(), rest, mix: new T.AnimationMixer(r), clips: {} };
  });
  // a game clip fitted to this outfit's skeleton: hips height, the shorter neck, soles on the floor, hair sway
  const clipFor = (b, a) => b.clips[a.name + '|' + (hairOn && hairOn.sway[a.name] ? hairOn.id : '')] ||= (() => {
    const c = a.clone(), sw = hairOn && hairOn.sway[a.name]; if (sw) c.tracks.push(...sw);
    const lift = -((b.f.floor_mm || {})[a.name]?.[0] || 0) / 1000, k = b.hips.y / game.rest[1], old = game.rest;
    for (const t of c.tracks) {
      if (/Hips\.position$/.test(t.name)) { const v = t.values = t.values.slice(); for (let i = 0; i < v.length; i += 3) { v[i] = b.hips.x + (v[i] - old[0]) * k; v[i + 1] = b.hips.y + (v[i + 1] - old[1]) * k + lift; v[i + 2] = b.hips.z + (v[i + 2] - old[2]) * k; } }
      else if (game.head && /Head\.position$/.test(t.name)) { const v = t.values = t.values.slice(), h = b.hb.userData.rest; for (let i = 0; i < v.length; i += 3) { v[i] += h.x - game.head[0]; v[i + 1] += h.y - game.head[1]; v[i + 2] += h.z - game.head[2]; } }
    }
    return c;
  })();

  /* playing: one looping clip for the scene, and now and then a gesture that returns to it */
  let on = null, act = null, loopCode = 'E001', once = null, face = null, nextRest = 6, want = { outfit: null, hair: null }, raf = 0, last = 0, yaw = 0, host = null, ro = null;
  function start(code, { loop = true, fade = 0.3 } = {}) {
    const a = clipBy(code); if (!a || !body) return null;
    const next = body.mix.clipAction(clipFor(body, a));
    next.reset(); next.setLoop(loop ? T.LoopRepeat : T.LoopOnce, loop ? Infinity : 1); next.clampWhenFinished = !loop;
    if (act && act !== next) { next.crossFadeFrom(act, fade, false); } next.play();
    act = next; face = game.face[a.name] || null; once = loop ? null : a.name;
    return next;
  }
  function restPose() { body.mix.stopAllAction(); act = null; body.rest.forEach(([o, p, q]) => { o.position.copy(p); o.quaternion.copy(q); }); if (hairOn) hairOn.bones.forEach(([o, q]) => o.quaternion.copy(q)); }
  function faceTick() {
    if (face && act) {
      const f = face, x = (act.time % f.dur) * f.fps, i = Math.max(0, Math.min(Math.floor(x), f.n - 2)), u = x - i, c = {};
      for (const key in f.curves) c[key] = f.curves[key][i] * (1 - u) + f.curves[key][i + 1] * u;
      if (xi) {   // tracks already written for the light head, with the eyes as angles
        for (const k of KEYS16(morphs)) setKey(k, c[k] || 0);
        const yw = f.look ? f.look.yaw[i] * (1 - u) + f.look.yaw[i + 1] * u : 0, pt = f.look ? f.look.pitch[i] * (1 - u) + f.look.pitch[i + 1] * u : 0;
        eu.set(-pt * Math.PI / 180, yw * Math.PI / 180, 0, 'YXZ'); eq.setFromEuler(eu);
        eyes.forEach((e, j) => { if (e) e.quaternion.copy(eye0[j]).multiply(eq); });
      } else {
        for (const k in FACE16) setKey(k, FACE16[k](c));
        [['Left', 1], ['Right', -1]].forEach(([s, d], j) => { if (!eyes[j]) return; eu.set(((c['eyeLookDown' + s] || 0) * 30 - (c['eyeLookUp' + s] || 0) * 25) * Math.PI / 180, d * ((c['eyeLookOut' + s] || 0) - (c['eyeLookIn' + s] || 0)) * 30 * Math.PI / 180, 0, 'YXZ'); eyes[j].quaternion.copy(eye0[j]).multiply(eq.setFromEuler(eu)); });
      }
    }
    U.bl.value = getKey('eyeBlinkLeft'); U.br.value = getKey('eyeBlinkRight');
    headG.scene.updateWorldMatrix(true, false); U.headInv.value.copy(headG.scene.matrixWorld).invert();
  }
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (!host || document.hidden || now - last < 30) return;   // about thirty pictures a second is plenty for her
    const dt = Math.min(0.06, (now - last) / 1000); last = now;
    if (body) {
      body.mix.update(dt);
      if (once && act && !act.isRunning()) { start(loopCode, { fade: 0.35 }); }
      else if (!once && on && on.rest.length && (nextRest -= dt) < 0) { nextRest = 7 + Math.random() * 8; start(on.rest[Math.floor(Math.random() * on.rest.length)], { loop: false }); }
      faceTick();
    }
    R.render(scene, cam);
  }
  function fit() {
    if (!host) return; const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  }
  async function dress(outfit, hair) {
    want = { outfit, hair };
    const f = sheet.outfits.find(x => x.id === outfit) || sheet.outfits[0], h = sheet.hair.find(x => x.id === hair) || sheet.hair.find(x => x.id === 'B001') || sheet.hair[0];
    const [b, hr] = await Promise.all([loadBody(f), loadHair(h)]);
    if (want.outfit !== outfit || want.hair !== hair) return;
    if (hairOn !== hr) { if (hairOn) headRig.remove(hairOn.o); hairOn = hr; headRig.add(hr.o); U.F4_M_Face.sh.value = hr.sf; U.F4_M_BackHead.sh.value = hr.sh; U.F4_M_Face.mk.value = hr.mf; U.F4_M_BackHead.mk.value = hr.mh; }
    const t = act ? act.time : 0;
    if (body !== b) { if (body) { body.mix.stopAllAction(); figure.remove(body.r); } body = b; figure.add(b.r); b.inv.decompose(headRig.position, headRig.quaternion, headRig.scale); b.hb.add(headRig); }
    restPose(); const a = start(loopCode, { fade: 0 }); if (a) a.time = t;
  }
  function setScene(name) {
    on = SCENES[name] || SCENES.home; loopCode = on.loop; nextRest = 5 + Math.random() * 4;
    const [x, y, z, ty] = on.cam; cam.position.set(x, y, z); cam.lookAt(0, ty, 0);
    yaw = 0; figure.rotation.y = 0; figure.scale.x = on.mirror ? -1 : 1;
    shadow.visible = !on.mirror;
    if (body) start(loopCode, { fade: 0.2 });
  }
  // drag to turn her, in the wardrobe
  let dragX = null;
  cv.addEventListener('pointerdown', e => { if (on && on.turn) { dragX = e.clientX; cv.setPointerCapture(e.pointerId); } });
  cv.addEventListener('pointermove', e => { if (dragX !== null) { yaw += (e.clientX - dragX) * 0.012; dragX = e.clientX; figure.rotation.y = yaw; } });
  cv.addEventListener('pointerup', () => { dragX = null; }); cv.addEventListener('pointercancel', () => { dragX = null; });

  await dress(null, null);
  return {
    sheet,
    mount(el, { scene: name = 'home', outfit, hair } = {}) {
      host = el; el.appendChild(cv); if (ro) ro.disconnect(); ro = new ResizeObserver(fit); ro.observe(el); fit();
      cv.style.touchAction = (SCENES[name] || {}).turn ? 'pan-y' : ''; cv.style.pointerEvents = (SCENES[name] || {}).turn ? 'auto' : 'none';
      setScene(name);
      if (outfit !== want.outfit || hair !== want.hair) dress(outfit, hair);
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    },
    unmount() { host = null; cancelAnimationFrame(raf); raf = 0; if (ro) ro.disconnect(); cv.remove(); },
    dress,
    mood(m) { const list = MOODS[m]; if (list && body && !(on && on.mirror)) start(list[Math.floor(Math.random() * list.length)], { loop: false }); },
    play(code, { loop = false } = {}) { if (!body) return; if (loop) loopCode = code; start(code, { loop }); },
    has: id => sheet.outfits.some(o => o.id === id) || sheet.hair.some(h => h.id === id),
    // for checks: put a clip at a time and draw one picture
    shot(code, t = 0) { const a = start(code, { fade: 0 }); if (a) { body.mix.setTime(t); faceTick(); } fit(); R.render(scene, cam); },
  };
}
