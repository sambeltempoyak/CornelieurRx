// Ocha as her real figure: the light head (16 keys), one outfit on its own
// skeleton, a hairstyle on the head joint, and the hand-keyed game clips.
// Everything comes from a kit folder outside this repository (a wardrobe
// build sheet, schema crx-build/8). One canvas and one figure are shared by
// every screen: mount() moves her to where she is wanted.
import * as T from '../../vendor/three/three.module.min.js';
import { GLTFLoader } from '../../vendor/three/GLTFLoader.js';
import { MeshoptDecoder } from '../../vendor/three/meshopt_decoder.module.js';
import { softLight, addNormals, lightOn } from './ocha-light.js';
import { dyeable } from './ocha-dye.js';
import { silky } from './ocha-silk.js';
import { sparkly } from './ocha-spark.js';
import { legGuard } from './ocha-legs.js';
import { standOf, fitLegsBy } from './ocha-knee.js';
import { SHOES, placeFeet, soled, bendShoes } from './ocha-shoes.js';
import { hairBody, liveHair } from './ocha-hair.js';
import { liveCloth } from './ocha-cloth.js';
import { liveNet, netCloth } from './ocha-net.js';
import { tuckLegs } from './ocha-tuck.js';
import { roundArms } from './ocha-arm.js';
import { sheer } from './ocha-sheer.js';
import { glowing } from './ocha-glow.js';
import { sea } from './ocha-sea.js';
import { night } from './ocha-night.js';
import { snow } from './ocha-snow.js';
import { wrapped } from './ocha-wrap.js';
import { ignite } from './ocha-fire.js';
import { Body, placeElbows, ELBOWS } from './ocha-bones.js';
import { whole, quietly, paused } from './quiet.js';
import { openMoves, openFit, turnArm } from './moves-pack.js';
import { award, GROUP } from './ocha-award.js';
import { repaint } from './award-things.js';
import { jewels } from './ocha-jewels.js';
import { onWake } from './wake.js';
import { richLight, onLaptop } from './device.js';
import { gap, nextPicture, noPicture } from './rest.js';

// camera [x, y, z, look-at height], field of view 28; +x is her left, the side the light falls on.
// loop = the stance she holds; rest = small things she does now and then, each with the face that goes with it;
// faces = what crosses her face while she simply stands. Everything here is slow and small on purpose:
// a light model looks best when it barely moves.
// Her moves. Each row: clip, the face that goes with it, the pose it starts in and the pose it lands in ('' idle, 'u' hand up,
// 'o' legs open; '*' = from any pose, and she comes back to the one she was in), then the face she changes to partway and when. Seven for the city, seven for the match-3,
// and in the wardrobe the seven older full-body ones (turns, a curtsy, smoothing her skirt).
const CITY = [['E101', 'curious', '', 'u', ['soft', 3.3]], ['E102', 'smile', 'u', '', ['beam', 1.5]], ['E103', 'cool', '', 'o', ['soft', 2.9]], ['E104', 'smile', 'o', '', ['beam', 1.3]],
  ['E105', 'shy', '', '', ['smile', 1.1]], ['E106', 'curious', 'u', 'o', ['soft', 3.6]], ['E107', 'cool', 'o', 'u', ['pout', 2.3]]];
const BOARD = [['E111', 'hmm', '', '', ['pout', 2.6]], ['E112', 'hmm', '', '', ['curious', 1.5]], ['E113', 'curious', '', 'u', ['beam', 0.9]], ['E114', 'soft', 'u', '', ['pout', 2.6]],
  ['E115', 'curious', '', 'o', ['hmm', 2.4]], ['E116', 'beam', 'o', '', ['smile', 2.8]], ['E117', 'hmm', 'u', 'o', ['soft', 3.4]]];
const ROOM = [['E052', 'cool', '*'], ['E053', 'cool', '*'], ['E054', 'smile', '*'], ['E059', 'soft', '*'], ['E058', 'shy', '*'], ['E051', 'cool', '*'], ['E038', 'smile', '*']];
// The kit sheet can bring its own list (game.moves: city, board, room, dance), made from recorded people (docs in the kit's source, moves.py).
// Then the rows above are not used. A room row's fifth item says which clothes or moment it suits: dress skirt coat set shorts hair any buy.
const SUITS = { wide: 'coat', set: 'any', shorts: 'any', dress: 'any', skirt: 'any', coat: 'any', hair: 'any', buy: 'any' };   // what to look for when a kind has none
const OLD_SHOW = { dress: ['E059', 'E054', 'E052'], skirt: ['E059', 'E052', 'E053'], coat: ['E053', 'E052', 'E038'], hair: ['E058', 'E052'], any: ['E053', 'E052', 'E038'], buy: ['E055', 'E071', 'E014'] };
// her dances at the match-3 (the kit's clips-dance.glb): one for every medicine delivered, and none in between (Ejak, 23 Dec: "just
// make her dance everytime the player deliver the drug"). Each starts and ends in his idle pose; faces stay closed-mouthed.
const DANCE = ['soft', 'smile', 'soft', 'beam', 'smile', 'beam', 'smile', 'beam', 'soft', 'smile', 'soft', 'smile'].map((f, i) => ['E' + (141 + i), f]);
const SCENES = {
  home: { air: { x: 0.008, gust: 0.016 }, room: [0.45, 0.2], cam: [0, 1.4, 2.45, 1.38], loop: 'E080', rest: CITY, faces: ['rest', 'soft', 'rest', 'curious', 'rest', 'smile'] },
  wardrobe: { room: [0.3, 0.05], cam: [0.3, 1.42, 4.5, 0.955], loop: 'E080', rest: ROOM, faces: ['cool', 'soft', 'pout', 'cool'], turn: true, gap: [2, 2.5] },
  boutique: { room: [0.3, 0.05], cam: [0.15, 1.42, 4.5, 0.955], loop: 'E080', rest: ROOM, faces: ['cool', 'soft', 'curious'], turn: true, gap: [2, 2.5] },
  // the street is drawn from her own eye level: a level camera at her eyes, so the horizon runs through the middle of this picture
  street: { air: { x: 0.006, gust: 0.011 }, world: true, cam: [0, 1.6, 2.65, 1.6], loop: 'E080', rest: CITY, faces: ['soft', 'curious', 'rest', 'smile', 'curious'] },
  cards: { cam: [0.5, 1.38, 3.3, 1.24], loop: 'E080', rest: BOARD, faces: ['hmm', 'cool', 'curious', 'pout'] },
  // at the match-3 she is a big half body, like a passport photo; `wide` is where the camera steps back to while she dances
  counter: { room: [0.6, 0.12], cam: [0.25, 1.44, 2.05, 1.265], wide: [0.5, 1.42, 4.2, 0.93], aside: 42, loop: 'E080', rest: BOARD, faces: ['cool', 'hmm', 'soft', 'curious'], gap: [3, 3.5] },
  // in the puzzle room she is the same half body under the board, thinking along: a little smaller and lower than at the match-3, so that not even
  // her hair in her highest heels covers a square; the camera steps back when a board is finished and she dances
  // `gift`: where it goes when she is given a tool (screens/games.js): far enough for what floats over her hair
  games: { room: [0.6, 0.12], cam: [0.236, 1.588, 2.2, 1.4], wide: [0.5, 1.42, 4.2, 0.93], gift: [0.3, 1.62, 3.05, 1.64], aside: 30, loop: 'E080', rest: BOARD, faces: ['hmm', 'soft', 'curious', 'cool'], gap: [3, 3.5] },
  // she is given an award: all of her, with room over her head for what she lifts and under her feet for the name of the title; `wide` (here: nearer) is for when the card has come up
  award: { cam: [0.14, 1.30, 5.7, 0.865], wide: [0.12, 1.34, 5.2, 0.745], loop: 'E080', rest: [], faces: ['soft', 'smile', 'soft', 'shy', 'beam'] },
  jog: { air: { gust: 0.012 }, cam: [-5.4, 1.0, 0, 1.0], loop: 'E040', rest: [], faces: [], mirror: true },
};
// She stands in poses Ejak set himself in Pawon's pose editor: '' her idle (left leg crossed), 'u' left hand up, 'o' legs open,
// and the two she talks in: 't' (left hand mid, legs crossed) and 'x' (legs open, explaining). They are where a move starts and
// lands. She meets the player in a different one each time she comes to a page.
// Which poses there are comes from the kit sheet (game.poses, written by poseset.py): idle = the ones she stands in (loop clip E080 + id),
// talk = the ones she goes to when a bubble opens, steps = the clip from one to another ('u>o'). A new pose is one more entry
// there and needs no change here. This is what an older kit without that list has.
// Close by, for a jewel (regard()): the place on her the camera comes to, how much of the world it wants to see there (wide, high, in metres), from which side (radians to her left) and
// how far above that place, and how her head is held for it. OFFER: she holds her right hand out in a still of one of her own moves, [clip, second], the first the kit has.
const CLOSE = { eyes: { of: 'head', at: [0, 1.585, .05], see: [.52, .62], from: .10, up: .01, nod: 0 }, ears: { of: 'head', at: [.07, 1.545, .02], see: [.46, .54], from: .62, up: .0, nod: 0, turn: .1 },
  neck: { of: 'Neck', at: [0, -.045, .07], see: [.47, .535], from: .08, up: .04, nod: -.05 }, wrist: { of: 'hand', at: [-.03, .015, 0], see: [.34, .4], from: -.5, up: .08 }, finger: { of: 'hand', at: [.02, .015, 0], see: [.26, .31], from: .05, up: .06 },
  feet: { of: 'feet', at: [0, .06, .05], see: [.62, .52], from: .42, up: .2 } };      // the tailor shows her shoes
const OFFER = [['E351', 3], ['E324', 4.4]];
const POSES = { idle: ['', 'u', 'o'], talk: ['t', 'x'], steps: { '>u': 'E099', '>o': 'E077', 'u>': 'E079', 'o>': 'E076', '>t': 'E097', 'u>t': 'E078', 'o>x': 'E075', 't>': 'E098', 'x>o': 'E074' } };
// she keeps one pose for six to nine seconds, then steps into another (Ejak, 23 Dec: "change idle animation and pose more often"), with a
// small move of her own every three to six in between; a bubble holds her in a talking pose for TALK seconds at most.
// Not every pose has a step to every other: she goes where one leads. game.poses.loops: more than one way of standing in a pose, taken in turn.
const STAY = [6, 3], GAP = [3, 3], TALK = 7;
// Small moves for one moment each, by name of the moment (game.moves of the kit sheet; none in an older kit):
//   fresh   something new is put on: [clip, face, kinds of clothes]        talk    while a bubble is open: [clip, face, pose, moods]
//   react   the match-3: { yes, clap, drop, point: [clip, face] }          arrive  coming onto a page: { scene: clip }
// what she does when a screen asks for a mood: always the face, and now and then a small gesture with it
const MOODS = { smile: { face: 'smile' }, wink: { face: 'wink' }, think: { face: 'hmm' }, proud: { face: 'beam' }, soft: { face: 'shy' }, cheer: { face: 'beam' }, back: { face: 'beam' } };
// Faces with her lips together. Her resting face already carries a small smile, so these only move her lips and lids a
// little: nothing wide. Keys are the light head's sixteen; `lids` lowers both eyelids a touch; `wink`: once, for a moment (WINK), never held.
const LOOKS = {
  rest: {}, cool: { lids: 0.1, squint: 0.08 }, soft: { smile: 0.15 }, smile: { smile: 0.22, squint: 0.1 }, beam: { smile: 0.27, squint: 0.2, browUp: 0.12 },
  sulk: { sad: 0.3, pout: 0.3, browUp: 0.3 }, kiss: { pout: 0.55, lids: 0.1 }, pout: { pout: 0.32, browUp: 0.12 }, hmm: { viseme_PP: 0.25, browDown: 0.12 },
  shy: { smile: 0.15, lids: 0.13 }, wink: { smile: 0.24, squint: 0.1, wink: true }, curious: { browUp: 0.32 },
  bow: { smile: 0.2, lids: 0.85 },      // her eyes closed, for a bow, or with something held to her heart
};
// Her lids (Ejak, 23 Dec: "her left eyes closing animation too often and too long"). A blink: both eyes, a fifth of a second, every four to
// eight seconds. A wink: one eye, a third of a second, and not again within WINK.rest seconds, whatever asks for it.
const BLINK = { every: [4, 4], twice: 0.08, shut: 0.06, held: 0.03, open: 0.13 }, WINK = { after: 0.45, shut: 0.09, held: 0.07, open: 0.17, rest: 45 };
const painted = v => { const x = Math.max(0, Math.min(1, (v - 0.4) / 0.5)); return x * x * (3 - 2 * x); };      // the closed-lid paint only comes in where the lid already covers the eye; earlier it greyed the open eye
const lid = (t, m) => (t < 0 ? 0 : t < m.shut ? t / m.shut : t < m.shut + m.held ? 1 : Math.max(0, 1 - (t - m.shut - m.held) / m.open));
// Her teeth are not ready to be seen. These keys part her lips; they stay shut except in the few clips named here.
const PARTS = ['jawOpen', 'viseme_aa', 'viseme_E', 'viseme_I', 'viseme_O'], OPEN = { E015: 0.5, E046: 0.5, E055: 0.5, E045: 0.6, E047: 0.6 };
// Screens still ask for the first, livelier gestures by name. Each is answered with a calm one and the face that carries the feeling.
// faces for the older clips a screen may ask for by name (they play as they are; her mouth stays shut all the same)
const CALM = { E059: 'soft', E054: 'smile', E052: 'cool', E053: 'cool', E038: 'smile', E058: 'shy', E056: 'sulk', E055: 'beam', E071: 'kiss', E014: 'beam', E015: 'beam', E013: 'beam', E037: 'smile', E012: 'smile', E020: 'smile', E004: 'beam', E051: 'cool', E057: 'cool' };
// The older gestures were keyed brisk; played a little slower they read as smooth instead of busy.
// her moves for leaving the town page, by where she goes (the kit's clips-go.glb): hop to the river, walk off to the left, pull the next page in, turn on her toes
const GO = { jog: ['E121'], counter: ['E122'], wardrobe: ['E123', 'E125'], shops: ['E125', 'E123'], boutique: ['E125', 'E123'],
  plushies: ['E128'], study: ['E126'], games: ['E127'] };   // both hands pull a toy up from below, she hugs it and throws it up; leap to the upper edge and pull the page down; one hand brings the puzzle board up from the floor. Their times and heights come with the kit (game.go)
// A kit from before a move was made does not have it: then the older one plays.
const GO_ELSE = { E128: 'E127' };
// These two end standing in his first pose, so they are played to the end while she glides; the page need not wait longer than this for them.
const WHOLE = ['E123', 'E125', 'E126', 'E127', 'E128'], GO_MS = 1000;
// how a jog ends, by what she ran into (clips-go.glb): pets the cat, rears back from the pigeon, holds her shin, trips forward onto her hands
const FAIL = { cat: 'E131', pigeon: 'E132', bench: 'E133', cone: 'E134', board: 'E134', bike: 'E134' };
const PACE = { E040: 1, E041: 1, E042: 1, E043: 1, E045: 0.8, E046: 1.25, E047: 1, E380: 1, E381: 1, E010: 0.8, E001: 0.8, E050: 0.8 }, paceOf = code => PACE[code] || (code >= 'E074' ? 1 : 0.8);
// The jog is the one quick scene: the leap must last exactly as long as she is in the air (0.66 s in jog.js), and cut in and out at once.
const FIT = { E042: 0.66 }, QUICK = 0.1;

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

// base: a folder address. from: instead of a folder, { url(name) } that resolves each file's address (the private kit, core/kit.js).
// first: { outfit, hair } she arrives in, so nothing else has to be read for it.
export async function openKit(base, from = null, first = {}) {
  const finer = new Map(), lights = {};      // the dense files of a laptop: by name, who gives their address; and the light row of each such piece (better(), ui/dense.js)
  const at = f => (finer.has(f) ? finer.get(f)(f) : from ? from.url(f) : Promise.resolve(base + encodeURIComponent(f)));
  const sheet = await at('kit.json').then(u => fetch(u)).then(r => { if (!r.ok) throw new Error('no kit at ' + base); return r.json(); });
  const L = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), TL = new T.TextureLoader();
  const plain = globalThis.CRX_LIGHT === 'none';   // for checks: build her without the soft light at all
  const get = f => at(f).then(u => L.loadAsync(u)).then(g => { if (!plain) g.scene.traverse(o => { if (o.isMesh) addNormals(o.geometry); }); return g; });
  const tex = async (f, srgb) => { const t = await TL.loadAsync(await at(f)); t.flipY = false; if (srgb) t.colorSpace = T.SRGBColorSpace; return t; };
  // the light is already in every picture; ocha-light.js lays a soft coloured key and bounce over it
  const unlit = (m, side = T.DoubleSide) => { const b = new T.MeshBasicMaterial({ name: m.name, map: m.emissiveMap || m.map, side }); return plain ? b : softLight(b); };

  const cv = document.createElement('canvas'); cv.className = 'ocha3d';
  const R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, stencil: true /* ocha-tuck.js */, powerPreference: 'low-power' });
  R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); R.outputColorSpace = T.SRGBColorSpace;
  const scene = new T.Scene(), DEG = 180 / Math.PI, LENS = 28, NEAR = 0.05, FAR = 50, cam = new T.PerspectiveCamera(LENS, 1, NEAR, FAR);
  const figure = new T.Group(); scene.add(figure);
  const shadow = new T.Mesh(new T.CircleGeometry(0.34, 32), new T.MeshBasicMaterial({ color: 0x34474a, transparent: true, opacity: 0.1 }));
  shadow.rotation.x = -Math.PI / 2; shadow.scale.y = 0.6; scene.add(shadow);

  // clips and sway: small packed files (.bin, moves-pack.js), or the older .glb ones
  const file = f => at(f).then(u => fetch(u)).then(r => { if (!r.ok) throw new Error('not in the kit: ' + f); return r; });
  const movesIn = f => (/\.bin$/.test(f) ? file(f).then(r => r.arrayBuffer()).then(openMoves) : get(f).then(g => g.animations));
  const [headG, clips0, faceJ, shutFace, shutHead] = await Promise.all([
    get(sheet.head.glb), movesIn(sheet.game.clips), at(sheet.game.faceXi || sheet.game.face).then(u => fetch(u)).then(r => r.json()),
    tex(sheet.head.closedFace, true), tex(sheet.head.closedHead, true)]);
  const xi = !!sheet.game.faceXi, KEYS16 = morphs => Object.keys(morphs[0]?.morphTargetDictionary || {});
  const game = { clips: clips0, face: faceJ.clips || {}, use: faceJ.use || {}, rest: sheet.game.rest, head: sheet.game.head };
  // later sets of clips (the calm stances) come as extra files beside the first
  // The clips are keyed once, on her first dress. Every other outfit is fuller here and thinner there, so each has a few small
  // turns of the upper arms per clip (fit.json, made by fitoutfit.py from that outfit's own mesh) that keep hands and sleeves out of the cloth.
  const fitting = sheet.game.fit ? file(sheet.game.fit).then(r => (/\.bin$/.test(sheet.game.fit) ? r.arrayBuffer().then(openFit) : r.json())).catch(() => null) : null;
  for (const l of await Promise.all((sheet.game.more || []).map(x => movesIn(x.clips).catch(() => { console.warn('clips missing:', x.clips); return []; })))) game.clips.push(...l);
  game.fit = await fitting;
  if (sheet.game.moves) { const m = sheet.game.moves; for (const [scene, l] of [['home', m.city], ['street', m.city], ['cards', m.board], ['counter', m.board], ['games', m.board], ['wardrobe', m.room], ['boutique', m.room]]) if (l && SCENES[scene]) SCENES[scene].rest = l; if (m.dance) DANCE.splice(0, DANCE.length, ...m.dance); }
  let codes = new Map(); const index = () => { codes = new Map(game.clips.map(a => [a.name.split(' ')[0], a]).reverse()); }; index();
  const clipBy = code => codes.get(code) || game.clips.find(a => a.name.startsWith(code));
  /* what can wait (game.later): more poses, shows and dances. They come a few seconds after she does, and she only does what is there. */
  const later = sheet.game.later || [];
  async function theRest() {
    for (const x of later) try {
      const l = await movesIn(x.clips); x.here = true;      // a hairstyle asked for from now on brings its sway for these too
      await Promise.all(Object.entries(hairs).map(async ([id, p]) => { const f = (x.sway || {})[id], h = await p.catch(() => null); if (h && f) (await movesIn(f).catch(() => [])).forEach(a => { h.sway[a.name] = a; }); }));
      game.clips.push(...l); index(); ahead();
    } catch (e) { console.warn('later:', x.clips, e.message); }
  }
  if (later.length) setTimeout(theRest, 9000);      // after the parcels of ocha.js follow() have set out

  /* the head: closed-lid paint by blink, the worn hair's shadow, dark scalp and hidden parts */
  const white = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1), black = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); white.needsUpdate = black.needsUpdate = true;
  const U = { bl: { value: 0 }, br: { value: 0 }, headInv: { value: new T.Matrix4() }, F4_M_Face: { sh: { value: white }, mk: { value: black } }, F4_M_BackHead: { sh: { value: white }, mk: { value: black } } };
  const headRig = new T.Group(); headRig.add(headG.scene); const morphs = [], gems = jewels({ headRig, picture: f => tex(f, true), again: b => paint(b) });      // her glasses, earrings and the rest (ocha-jewels.js)
  if (sheet.game.jewels) file(sheet.game.jewels).then(r => r.json()).then(t => gems.table(t)).catch(e => console.warn('jewels:', e.message));
  headG.scene.traverse(o => {
    if (!o.isMesh) return; o.frustumCulled = false; if (o.morphTargetDictionary) morphs.push(o);
    const m = o.material = unlit(o.material), u = U[m.name]; if (!u) return;
    const shut = { value: m.name === 'F4_M_Face' ? shutFace : shutHead };
    const soft = m.onBeforeCompile; m.customProgramCacheKey = () => 'ocha-head:' + m.name + (plain ? '' : ':light');
    m.onBeforeCompile = p => {
      if (!plain) soft(p);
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
  const swayFiles = h => h.live ? [] : [h.sway, ...(sheet.game.more || []).concat(later.filter(x => x.here)).map(x => (x.sway || {})[h.id])].filter(Boolean);   // the first clips' sway, and each later set's
  const loadHair = h => hairs[h.id] ||= Promise.all([get(h.rig || h.glb), tex(h.shadowFace, true), tex(h.shadowHead, true), tex(h.maskFace), tex(h.maskHead), Promise.all(swayFiles(h).map(f => movesIn(f).catch(() => [])))]).then(([g, sf, sh, mf, mh, sws]) => {
    const bones = []; g.scene.traverse(o => { if (o.isMesh) { o.material = unlit(o.material); o.frustumCulled = false; } if (o.isBone) bones.push([o, o.quaternion.clone()]); });
    const sway = {}; for (const l of sws) l.forEach(a => { sway[a.name] = a; });
    return { id: h.id, o: g.scene, sf, sh, mf, mh, bones, sway, live: h.live && liveHair(g.scene, h.live, figure) };
  }).catch(e => { delete hairs[h.id]; const l = lights[h.id]; if (!l || h === l) throw e;   // a lost file is asked for again next time; finer locks that can't be read: back to the light ones
    console.warn('back to the light one:', h.id, e.message); for (const [n, p] of finer) if (p.of === h.id) finer.delete(n); sheet.hair[sheet.hair.findIndex(x => x.id === h.id)] = l; return loadHair(l); });
  /* outfits: each brings its own skeleton; the head hangs on whichever one is worn */
  const worn = {}; let body = null;
  // the legs her clips were made on, and those of an outfit: joints as they stand, and the points of its shoes (kit sheet, legsheet.py). A kit without them: the clips as they are
  const walk = sheet.game.legs, madeOn = walk && standOf(walk.rest, walk.soles[walk.of]);
  const standOn = (id, rest, feet) => { if (!walk || !walk.soles[id]) return null; const at = n => { const x = rest.find(([o]) => o.name.replace(/^mixamorig:?/, '') === n); return [x[1].toArray(), x[2].toArray()]; }; return standOf([at('Hips'), ...['Left', 'Right'].flatMap(s => ['UpLeg', 'Leg', 'Foot', 'ToeBase'].map(b => at(s + b)))], soled(walk.soles[id], feet), feet); };
  const shineOf = id => plain ? null : (sheet.game.shine || {})[id] || ((sheet.game.silk || {})[id] ? { kind: 'satin', much: sheet.game.silk[id] } : null);   // satin, pearl or leather (ocha-silk.js)
  // an outfit whose cloth moves by itself has a second file with bones in it: a game from before this reads the first one, which stays as it was
  const loadBody = f => worn[f.id] ||= Promise.all([get((f.net || f.cloth || f).glb), f.glow && !plain ? tex(f.glow.map).catch(() => null) : null]).then(([g, light]) => {
    const r = g.scene, was = placeElbows(r, ELBOWS[f.id]), feet = placeFeet(r, SHOES[f.id]), human = new Body(r, was), dyes = [], silks = [], shine = shineOf(f.id), silk = shine ? shine.much ?? 1 : 0, sparks = [], spark = plain ? null : (sheet.game.spark || {})[f.id], arms = [], skins = [], seas = [], blaze = f.fire && f.net && f.net.parts && !plain ? ignite(f) : null, side = f.net ? T.DoubleSide : T.FrontSide; /* closed skins, seen from outside only: else the lining shows where it pokes through; a gown's skirt is one sheet with an inside of its own */ r.traverse(o => { if (o.isMesh) { const thin = o.material.name === 'sheer'; o.material = unlit(o.material, side); if (f.net) netCloth(o.material, f.net); dyes.push(dyeable(o.material, !!(clothOf(f.id) || {}).more)); const tick = thin ? sheer(o.material, f.sheer, plain) : light ? glowing(o.material, light, f.glow) : null; if (!thin && (f.wrap || f.sea)) o.material.vertexColors = false; /* there the tint is a measure, never a colour */ const sky = f.night && !plain && (thin || light) ? night(o, thin ? null : light, f.night) : null, lay = !thin && f.wrap && !plain && o.isSkinnedMesh && o.geometry.attributes.color ? wrapped(o, r, f.wrap, n => r.getObjectByName('mixamorig' + n) || r.getObjectByName('mixamorig:' + n)) : null; if (sky) seas.push(sky); if (tick || sky || lay) o.onBeforeRender = () => { const t = performance.now() / 1000 % 3600; if (tick) tick(t); if (sky) sky.tick(t); if (lay) lay(); }; if (thin) { if (skins[0]) o.bind(skins[0].skeleton, o.bindMatrix); if (blaze) blaze.lay(o, true); if (f.sheer && f.sheer.sleeves) arms.push(roundArms(o)); /* sleeves bend with the arm inside them */ o.frustumCulled = false; return; } if (silk) silks.push(silky(o.material, shine.kind, shine.on)); if (spark) sparks.push(sparkly(o.material)); if (f.sea && !plain && o.geometry.attributes.color) { const w = sea(o, f.sea); seas.push(w); o.onBeforeRender = () => w.tick(performance.now() / 1000 % 36000); } if (f.snow && silk && !plain) { const w = snow(o, f.snow); seas.push(w); o.onBeforeRender = () => w.tick(performance.now() / 1000 % 3600); } if (blaze) { blaze.lay(o); o.onBeforeRender = () => blaze.tick(performance.now() / 1000 % 3600); } if (o.isSkinnedMesh) { bendShoes(o, feet); arms.push(roundArms(o)); skins.push(o); } o.frustumCulled = false; } }); seas.forEach(w => w.spray()); if (blaze) { blaze.plasma(); blaze.embers(r); } /* the drops, once the round through her meshes is over */ if (f.net && !f.sheer) skins.forEach(o => tuckLegs(o, f.net)); /* a skirt one sees through hides nothing */ r.updateMatrixWorld(true);
    let hb, hips; r.traverse(o => { if (o.isBone && /Head$/.test(o.name)) hb = o; if (o.isBone && /Hips$/.test(o.name)) hips = o; });
    hb.userData.rest = hb.position.clone();
    const rest = []; r.traverse(o => { if (o.isBone) rest.push([o, o.position.clone(), o.quaternion.clone()]); });
    const sk = skins[0] && skins[0].skeleton, own = sk && sk.bones[0].matrixWorld.clone().multiply(sk.boneInverses[0]).invert();      // from metres into the outfit's own numbers
    return { f, r, dyes, silks, silk, sparks, spark, seas, blaze, arms, skins, own, human, hb, stand: standOn(f.id, rest, feet), hipBone: hips, inv: hb.matrixWorld.clone().invert(), hips: hips.position.clone(), rest, mix: new T.AnimationMixer(r), clips: {}, legs: legGuard({ r }), round: sheet.hair.some(h => h.live) ? hairBody(r) : null, cloth: f.net ? liveNet(r, f.net, figure) : f.cloth ? liveCloth(r, f.cloth.pieces, figure) : null };
  }).catch(e => { delete worn[f.id]; if (!lights[f.id] || f === lights[f.id]) throw e; console.warn('back to the light one:', f.id, e.message); return loadBody(worse(f.id)); });
  /* A dense piece takes the place of the light one. Worn right now: it is read first, and she changes into it when she stands still. plainer(): the light one again. */
  function plainer(id) {
    if (!lights[id]) return false; const i = sheet.hair.findIndex(x => x.id === id); if (i < 0) worse(id); else { sheet.hair[i] = lights[id]; for (const [n, p] of finer) if (p.of === id) finer.delete(n); }
    delete lights[id]; if (!Object.keys(lights).length) { KEEP.worn = 3; KEEP.hairs = 2; } return i < 0 ? swap(id) : swapHair(id);
  }
  function worse(id) { const f = lights[id]; for (const [n, p] of finer) if (p.of === id) finer.delete(n); sheet.outfits[sheet.outfits.findIndex(x => x.id === id)] = f; return f; }
  function better(id, { files, set, url }) {
    const i = sheet.outfits.findIndex(x => x.id === id); if (i < 0) return betterHair(id, files, url, set);
    const give = n => url(n); give.of = id; lights[id] ||= sheet.outfits[i]; for (const n of files) finer.set(n, give);
    sheet.outfits[i] = { ...lights[id], ...set }; KEEP.worn = onLaptop() ? 2 : 1;      // a 4K picture holds sixteen times the memory of a 1K one
    return swap(id);
  }
  function swap(id) {
    const row = () => sheet.outfits.find(x => x.id === id);
    const old = worn[id]; if (!old) return true;
    delete worn[id]; for (const k of [id, id + '.more']) if (cloths[k] && !(body && body.f.id === id)) { cloths[k].then(t => { if (t) t.dispose(); }, () => {}); delete cloths[k]; }
    old.then(async b => {
      const nap = ms => new Promise(ok => setTimeout(ok, ms));
      if (body === b) { await loadBody(row()).catch(() => {}); while (body === b && host && (taken() || once || air)) await nap(500); if (body === b) await dress(want.outfit, want.hair); }
      while (body === b) await nap(500);
      b.mix.stopAllAction(); b.mix.uncacheRoot(b.r); letGo(b.r);
    }).catch(e => console.warn('dense:', id, e.message));
    return true;
  }
  // the same for a haircut: finer locks and a 4K picture; its shadow and its mask on her head stay the light ones.
  // set: the laptop's own rig (more and thinner locks, calmer springs), so the phone's hair keeps its own
  function betterHair(id, files, url, set) {
    const i = sheet.hair.findIndex(x => x.id === id); if (i < 0) return false;
    const give = n => url(n); give.of = id; lights[id] ||= sheet.hair[i]; for (const n of files) finer.set(n, give);
    sheet.hair[i] = { ...lights[id], ...set }; KEEP.hairs = onLaptop() ? 2 : 1; return swapHair(id);
  }
  function swapHair(id) {
    const row = sheet.hair.find(x => x.id === id), old = hairs[id]; if (!old) return true;
    delete hairs[id];
    old.then(async h => {
      const nap = ms => new Promise(ok => setTimeout(ok, ms));
      if (hairOn === h) { await loadHair(row).catch(() => {}); while (hairOn === h && host && (taken() || once || air)) await nap(500); if (hairOn === h) await dress(want.outfit, want.hair); }
      while (hairOn === h) await nap(500);
      dropHair(h);
    }).catch(e => console.warn('dense:', id, e.message));
    return true;
  }
  /* the tailor: another colour for the main cloth of an outfit (ocha-dye.js). colours = { outfit id: '#rrggbb' };
     the couture dresses take two more, under 'id.second' and 'id.shoes' */
  let colours = {}; const cloths = {};
  /* Only the last few outfits and haircuts stay in the phone's graphics memory: each outfit holds a picture of about
     5 MB there, a haircut five. One that is let go is read again from the phone's own copy when she next wears it. */
  const lately = { worn: [], hairs: [] }, KEEP = { worn: 3, hairs: 2 }; let asked = {};
  const wornNow = (kind, id) => { const l = lately[kind], i = l.indexOf(id); if (i >= 0) l.splice(i, 1); l.unshift(id); };
  const letGo = o => o.traverse(x => { if (x.isMesh) { x.geometry.dispose(); if (x.skeleton) x.skeleton.dispose();   /* its bones are a small picture too */ for (const m of [].concat(x.material)) { if (m.map) m.map.dispose(); m.dispose(); } } });
  const dropHair = h => { letGo(h.o); for (const t of [h.sf, h.sh, h.mf, h.mh]) if (t) t.dispose(); };
  function keepFew() {
    for (const id of lately.worn.splice(KEEP.worn)) {
      if ((body && body.f.id === id) || asked.outfit === id) { lately.worn.push(id); continue; }
      const p = worn[id], c = cloths[id]; delete worn[id]; delete cloths[id]; const m = cloths[id + '.more']; delete cloths[id + '.more']; if (m) m.then(t => { if (t) t.dispose(); }, () => {});
      if (p) p.then(b => { b.mix.stopAllAction(); b.mix.uncacheRoot(b.r); letGo(b.r); }, () => {});
      if (c) c.then(t => { if (t) t.dispose(); }, () => {});
    }
    for (const id of lately.hairs.splice(KEEP.hairs)) {
      if ((hairOn && hairOn.id === id) || asked.hair === id) { lately.hairs.push(id); continue; }
      const p = hairs[id]; delete hairs[id];
      if (p) p.then(dropHair, () => {});
    }
  }
  const clothOf = id => (sheet.game.dye || {})[id];
  const mask = (key, file) => (cloths[key] ||= tex(file).catch(() => { delete cloths[key]; return null; }));
  const paint = async b => {
    const id = b.f.id, d = clothOf(id); if (!d) return; const want = () => [id, id + '.second', id + '.shoes'].map(k => colours[k] || null), [hex, two, shoe] = d.more ? want() : [colours[id] || null, null, null], inside = !!(d.second && d.second.lining), now = [hex, two, shoe].join();
    const [map, more] = await Promise.all([hex || (two && inside) || b.silk ? mask(id, d.map) : null, shoe || (two && !inside) || (d.more && b.spark) ? mask(id + '.more', d.more) : null]);
    if ((d.more ? want() : [colours[id] || null, null, null]).join() !== now) return;
    const m = gems.dyeMap(b, map); b.silks.forEach(x => x.set(m, b.silk)); b.sparks.forEach(x => x.set(more, b.spark)); b.seas.forEach(x => x.foam(two, hex));
    b.dyes.forEach(x => { x.set(hex, m, d.soft || 1); if (d.more) x.more({ second: two, shoes: shoe, inside, soft: [(d.second || {}).soft || 1, (d.shoes || {}).soft || 1], glint: (d.second || {}).glint }, more); });
  };
  // a game clip fitted to this outfit's skeleton: hips height, her legs and shoes (ocha-knee.js), the shorter neck, soles on the floor, hair sway, human joints (ocha-bones.js)
  const clipKey = a => a.name + '|' + (hairOn && hairOn.sway[a.name] ? hairOn.id : '');
  const clipFor = (b, a) => { const k = clipKey(a), half = b.half && b.half.k === k ? b.half.work : null; if (half) b.half = null; return b.clips[k] ||= whole(half || clipBySteps(b, a, hairOn)); };
  function* clipBySteps(b, a, hair) {
    const c = a.clone(), sw = hair && hair.sway[a.name]; if (sw) c.tracks.push(...sw.tracks); yield;
    if (b.stand) yield* fitLegsBy(c, madeOn, b.stand);
    const lift = -((b.f.floor_mm || {})[a.name]?.[0] || 0) / 1000, k = b.hips.y / game.rest[1], old = game.rest, fit = ((game.fit && game.fit.outfits[b.f.id]) || {})[a.name.split(' ')[0]];
    for (const t of c.tracks) {
      if (/Hips\.position$/.test(t.name)) { const v = t.values; for (let i = 0; i < v.length; i += 3) { v[i] = b.hips.x + (v[i] - old[0]) * k; v[i + 1] = b.hips.y + (v[i + 1] - old[1]) * k + lift; v[i + 2] = b.hips.z + (v[i + 2] - old[2]) * k; } }
      else if (fit && /(Left|Right)Arm\.quaternion$/.test(t.name) && fit[/LeftArm/.test(t.name) ? 'L' : 'R']) c.tracks[c.tracks.indexOf(t)] = turnArm(t, fit[/LeftArm/.test(t.name) ? 'L' : 'R'], game.fit.fps);
      else if (game.head && /Head\.position$/.test(t.name)) { const v = t.values, h = b.hb.userData.rest; for (let i = 0; i < v.length; i += 3) { v[i] += h.x - game.head[0]; v[i + 1] += h.y - game.head[1]; v[i + 2] += h.z - game.head[2]; } }
    }
    return yield* b.human.keepBy(c);      // and all of it within what a body can do
  }
  /* Working out a move takes a phone up to a tenth of a second, and that used to fall on the very moment a page changed or she began to speak. So what she may be asked for
     next is worked out before, in the pauses (ui/quiet.js, docs/speed.md). */
  const soon = () => [...new Set([...Object.values(GO).flat(), ...Object.values(GO_ELSE), 'E080', ...poses.idle.map(p => 'E080' + p), ...Object.values(poses.loops || {}).flat(), ...poses.talk.flatMap(p => ['E081' + p, 'E080' + p]), ...Object.values(poses.steps), ...Object.values(moves.arrive || {}),
    ...(moves.talk || []).map(r => r[0]), ...Object.values(moves.react || {}).map(r => r[0]), ...[SCENES.home, SCENES.counter, SCENES.wardrobe, SCENES.games, SCENES.street].flatMap(s => s.rest.map(r => r[0])), SCENES.jog.loop, ...DANCE.map(d => d[0])].map(exact).filter(Boolean))];
  function* rehearse() {
    for (;;) {
      const b = body; if (!b) return; if (!b.half) { const a = soon().find(a => !b.clips[clipKey(a)]); if (!a) return; b.half = { k: clipKey(a), work: clipBySteps(b, a, hairOn) }; }
      const h = b.half, q = h.work.next(); if (q.done) { b.clips[h.k] = q.value; b.half = null; } yield;
    }
  }
  const taken = () => !!(host && (air || !on || on.mirror) || given);      // a page in motion, a jog and an award want every picture
  let busy = false; const over = () => { busy = false; }, ahead = () => { if (!busy) { busy = true; quietly(rehearse(), { done: over, wait: () => taken() || !!(host && on.turn), fail: () => { over(); if (body) body.half = null; } }); } };      // nor where she tries things on: only what she goes out in


  /* playing: one stance for the scene, and now and then a small gesture that melts back into it */
  let hold = false, st = '', gesture = 0, tone = '', arriving = '', reacted = 0, moving = false, after = null, nod = 0, turnTo = 0, nextStep = 60, chain = 0, lastRest = '', talkLeft = 0, saying = false, shown = [], on = null, act = null, loopCode = 'E080', once = null, face = null, nextRest = 9, sinceGesture = 99, want = { outfit: null, hair: null }, raf = 0, last = 0, yaw = 0, host = null, ro = null;
  const rnd = (a, b) => a + Math.random() * b, pick = l => l[Math.floor(Math.random() * l.length)];
  // settle: seconds the move waits while she comes into its first pose, or its first shift of weight would be lost in the blend; true: as long
  // as that takes; haste: a page is waiting, so her feet may take no longer than that. A move that begins with her feet elsewhere is joined at its first quiet moment with her feet side by side (ocha-legs.js ready()).
  let settling = null;
  function start(code, { loop = true, fade = 0.6, settle = false, haste = false } = {}) {
    hold = false; offer = null;
    const a = (code === 'E080' && !saying && standing()) || (code === 'E080' && st && !saying && exact('E081' + st)) || (code === 'E080' && exact(code + st)) || clipBy(code) || (loop && clipBy('E001')); if (!a || !body) return null;
    const next = body.mix.clipAction(clipFor(body, a));
    next.reset(); next.setLoop(loop ? T.LoopRepeat : T.LoopOnce, loop ? Infinity : 1); next.clampWhenFinished = !loop; const code4 = a.name.slice(0, 4); next.timeScale = FIT[code4] ? a.duration / FIT[code4] : paceOf(code4); if (on && on.mirror) fade = Math.min(fade, loop ? 0.12 : QUICK);
    else if (act && act !== next && body.legs && (settle || fade > 0.25)) {
      const { hips, feet } = body.legs.far(next); fade = Math.max(fade, Math.min(1, 0.45 + hips * 3));      // the further her weight has to come, the longer it takes
      if (!loop && feet > 0.05) { next.time = body.legs.ready(next.getClip()); settle = Math.max(+settle, 0.75 * fade); } else if (settle === true) settle = 0.75 * fade;
    }
    settling = null; if (settle > 0) { settling = { a: next, wait: settle, pace: next.timeScale, soft: next.time > 0 ? 0.15 : 0.001 }; next.timeScale = 0.001; }
    if (act && act !== next) { next.crossFadeFrom(act, fade, false); if (body.legs && fade > 0 && on && !on.mirror) { const s = body.legs.begin(next, fade, act, haste ? settle + 0.12 : 9); if (settling) settling.wait = Math.max(settle, s - 0.1); } } next.play();
    act = next; face = game.face[a.name] || null; once = loop ? null : a.name; open = OPEN[a.name.slice(0, 4)] || 0;
    if (!loop) sinceGesture = 0;
    return next;
  }
  /* which pose she stands in */
  const poses = sheet.game.poses || POSES, moves = sheet.game.moves || {}, exact = code => codes.get(code), stepTo = to => exact(poses.steps[st + '>' + to] || '-');
  const idles = () => poses.idle.filter(id => exact('E080' + id));
  let lastWay = ''; const standing = () => { const l = ((poses.loops || {})[st] || []).filter(exact), m = l.filter(c => c !== lastWay), c = l.length ? pick(m.length ? m : l) : null; if (c) lastWay = c; return c && exact(c); };      // one of the ways she stands in this pose
  try { const was = localStorage.getItem('crx-ocha-pose'), id = was === '-' ? '' : was; if (was && idles().includes(id)) { st = id; shown.push(id); } } catch (e) { /* private window */ }   // the pose of her last visit, so this one opens with another
  // a pose she has not been seen in lately: the last ones shown are left out, as many as the list can spare
  function fresh(l) { const skip = shown.slice(-Math.max(1, Math.min(2, l.length - 2))), m = l.filter(id => !skip.includes(id) && id !== st); return pick(m.length ? m : l.filter(id => id !== st)); }
  const stay = () => rnd(...STAY);
  function stand(id) { st = id; nextStep = stay(); if (shown[shown.length - 1] !== id) { shown.push(id); if (shown.length > 6) shown.shift(); } try { localStorage.setItem('crx-ocha-pose', id || '-'); } catch (e) { /* private window */ } }
  // walk into another pose; without a stepping clip she stays where she is
  function change(to, fade = 0.3) {
    const c = to !== undefined && to !== st && stepTo(to); if (!c) { nextStep = stay(); return false; }
    const cut = once && act && act.isRunning(); if (cut) st = to;      // in the middle of a move she is not in that pose yet: her feet find their own way to the next one (ocha-legs.js)
    if (!start(cut ? loopCode : c.name.split(' ')[0], cut ? { fade: 0.8 } : { loop: false, fade, settle: true })) { nextStep = stay(); return false; }
    moving = false; stand(to); return true;
  }
  const dusk = () => { const h = new Date().getHours(); return h >= 17 || h < 7; };      // some moves belong to a cold evening
  // into one of the poses she talks in, unless she already stands in one
  function talk(sec) {
    if (!body || !on || on.mirror || !on.rest.length || given || regarded) return; talkLeft = Math.min(sec, TALK); if (saying) return; saying = true; gesture = 0.5;
    if (poses.talk.includes(st)) { if (!once) start(loopCode, { fade: 0.8 }); nextStep = Math.max(nextStep, talkLeft); } else change(pick(poses.talk.filter(stepTo)));
  }
  // Her head is keyed level. A page's camera sits below her face (most on the city page, where she is close), which reads as chin up;
  // so she nods by the angle the camera looks up at her. Measured against the concept image with face landmarks (tools: meas/measure.py).
  // The mixer only writes a bone when its value changed since the last frame, so the nod must be taken off again before each
  // update: left on, it added up frame after frame whenever her head held still (her head sank and twitched on the phone).
  function aim() { if (!body || !(nod || turnTo)) return; const h = body.hb, u = h.userData; (u.pre ||= new T.Quaternion()).copy(h.quaternion); h.rotateY(turnTo); h.rotateX(nod); (u.post ||= new T.Quaternion()).copy(h.quaternion); }
  function unaim() { if (!body) return; const h = body.hb, u = h.userData; if (u.post && h.quaternion.equals(u.post)) h.quaternion.copy(u.pre); }
  // The air her hair moves in (ocha-hair.js), in metres at the tips: hardly any indoors, a breeze outside, and the wind of her own run.
  const STILL = { gust: 0.004 }, RUNNING = { y: 0.03, z: -0.13, gust: 0.026 }, wind = { x: 0, y: 0, z: 0, gust: 0.004 };
  const breeze = () => (on && on.mirror && act && /^E04[0267]|^E380/.test(act.getClip().name) ? RUNNING : on && on.air) || STILL;
  function blow(dt) { const to = breeze(), k = 1 - Math.exp(-dt / 0.6); for (const i in wind) wind[i] += ((to[i] || 0) - wind[i]) * k; if (hairOn && hairOn.live) hairOn.live.step(dt, wind); if (body.cloth) body.cloth.step(dt, wind); }
  function restPose() { if (body.legs) body.legs.stop(); body.mix.stopAllAction(); act = null; body.rest.forEach(([o, p, q]) => { o.position.copy(p); o.quaternion.copy(q); }); if (hairOn) { hairOn.bones.forEach(([o, q]) => o.quaternion.copy(q)); if (hairOn.live) hairOn.live.reset(); } if (body.cloth) body.cloth.reset(); }

  /* her face: what the clip asks, with her lips kept together, a passing look laid over it, and eyes that find the player */
  let open = 0, look = LOOKS.rest, lookFor = 0, nextLook = 4, blinkAt = 2, blinkT = 9, winkT = 9, winkRest = 8, glance = [0, 0], glanceGoal = [0, 0], glanceFor = 0, nextGlance = 6;
  const fv = {}, v3 = new T.Vector3(), m4 = new T.Matrix4();
  function setLook(name, secs = 3.2) { look = LOOKS[name] || LOOKS.rest; if (look.wink && winkRest < 0) { winkT = -WINK.after; winkRest = WINK.rest; blinkAt = Math.max(blinkAt, 2.5); } lookFor = secs; nextLook = secs + rnd(4, 5); }
  function faceTick(dt = 0) {
    const c = {}; let cy = 0, cp = 0;
    if (face && act) {
      const f = face, x = (act.time % f.dur) * f.fps, i = Math.max(0, Math.min(Math.floor(x), f.n - 2)), u = x - i;
      for (const key in f.curves) c[key] = f.curves[key][i] * (1 - u) + f.curves[key][i + 1] * u;
      if (!xi) { const old = { ...c }; for (const k in c) delete c[k]; for (const k in FACE16) c[k] = FACE16[k](old); cy = ((old.eyeLookOutLeft || 0) - (old.eyeLookInLeft || 0)) * 30; cp = ((old.eyeLookUpLeft || 0) - (old.eyeLookDownLeft || 0)) * 28; }
      else if (f.look) { cy = f.look.yaw[i] * (1 - u) + f.look.yaw[i + 1] * u; cp = f.look.pitch[i] * (1 - u) + f.look.pitch[i + 1] * u; }
    }
    for (const k of PARTS) if (c[k]) c[k] *= open;
    // the passing look, and the small smile she never quite loses
    if ((lookFor -= dt) < 0 && look !== LOOKS.rest) look = LOOKS.rest;
    if (!(on && on.mirror)) for (const k in look) if (k !== 'lids' && k !== 'wink') c[k] = Math.max(c[k] || 0, look[k]);
    if (!open) {   // lips together: an "oh" becomes raised brows, and smiles stay small
      c.viseme_U = Math.min(c.viseme_U || 0, 0.3); if (c.surprised) { c.browUp = Math.max(c.browUp || 0, c.surprised); c.surprised = 0; }
      c.smile = Math.min(c.smile || 0, 0.28); c.squint = Math.min(c.squint || 0, 0.3);   // never the wide smile
    }
    // lids: always hers. The older clips bring closing eyes of their own, some held for two seconds; those are left out
    if ((blinkAt -= dt) < 0) { blinkT = 0; blinkAt = Math.random() < BLINK.twice ? 0.34 : rnd(...BLINK.every); }
    const b = lid(blinkT += dt, BLINK), w = lid(winkT += dt, WINK); winkRest -= dt;
    const k = dt ? 1 - Math.exp(-dt / 0.22) : 1;   // looks arrive and leave softly
    fv.lids = (fv.lids || 0) + ((look.lids || 0) - (fv.lids || 0)) * k;
    c.eyeBlinkLeft = Math.max(b, w, fv.lids); c.eyeBlinkRight = Math.max(b, fv.lids);
    for (const key of KEYS16(morphs)) {
      const goal = c[key] || 0;
      fv[key] = /^eyeBlink/.test(key) || !dt ? goal : (fv[key] || 0) + (goal - (fv[key] || 0)) * k;
      setKey(key, fv[key]);
    }
    // eyes: on the player, wherever her head has gone; the clip's own glances and a rare one of hers are added
    let gy = 0, gp = 0;
    if (body && !(on && on.mirror)) {
      // the player's place, seen from each eye as it sits at rest in her head
      let ax = 0, ay = 0, n = 0;
      eyes.forEach((e, j) => { if (!e) return; e.parent.updateWorldMatrix(true, false); m4.compose(e.position, eye0[j], e.scale).premultiply(e.parent.matrixWorld).invert(); v3.copy(cam.position).applyMatrix4(m4).normalize(); ax += Math.atan2(v3.x, v3.z); ay += Math.asin(v3.y); n++; });
      gy = n ? ax / n * 180 / Math.PI : 0; gp = n ? ay / n * 180 / Math.PI : 0;
      gy = Math.max(-18, Math.min(18, gy)); gp = Math.max(-12, Math.min(12, gp));
      if ((nextGlance -= dt) < 0) { nextGlance = rnd(7, 9); glanceFor = rnd(1.2, 1.2); glanceGoal = [rnd(-12, 24), rnd(-8, 6)]; }
      if ((glanceFor -= dt) < 0) glanceGoal = [0, 0];
      const g = dt ? 1 - Math.exp(-dt / 0.07) : 1; glance[0] += (glanceGoal[0] - glance[0]) * g; glance[1] += (glanceGoal[1] - glance[1]) * g;
      const own = Math.min(1, Math.hypot(cy, cp) / 8); gy = gy * (1 - own) + glance[0] * (1 - own); gp = gp * (1 - own) + glance[1] * (1 - own);
    }
    fv.ey = dt ? (fv.ey || 0) + (gy + cy - (fv.ey || 0)) * (1 - Math.exp(-dt / 0.06)) : gy + cy; fv.ep = dt ? (fv.ep || 0) + (gp + cp - (fv.ep || 0)) * (1 - Math.exp(-dt / 0.06)) : gp + cp;
    eu.set(-fv.ep * Math.PI / 180, fv.ey * Math.PI / 180, 0, 'YXZ'); eq.setFromEuler(eu);
    eyes.forEach((e, j) => { if (e) e.quaternion.copy(eye0[j]).multiply(eq); });
    U.bl.value = painted(getKey('eyeBlinkLeft')); U.br.value = painted(getKey('eyeBlinkRight'));
    headG.scene.updateWorldMatrix(true, false); U.headInv.value.copy(headG.scene.matrixWorld).invert();
  }
  // She shows what she has on: a move that suits that kind of clothes, one she has not just made, and from the pose she stands in when there is one.
  function play(code, { loop = false, face: f } = {}) { if (!body) return; f = f || (!loop && CALM[code]); if (loop) loopCode = code; else { saying = false; talkLeft = 0; } if (start(code, { loop, fade: 0.7 })) moving = false; if (f) setLook(f, 4.5); }
  /* the jog's own moments (jog.js). The jog's clips meet on its first picture, so a move that ends the running waits for that step. */
  const RUN = { warm: ['E044', 'E044'], go: ['E380', 'E040'], tired: ['E047', 'E040'], cheer: ['E046', 'E040'], stop: ['E381', 'E045'] }; let cue = null;
  function run(what) {
    const [code, next] = RUN[what] || [], a = code && exact(code); if (!a || !exact('E380') || !body || !on || !on.mirror) return 0; const long = a.duration / paceOf(code) * 1000; cue = null; loopCode = next;
    if (what === 'warm') { start(code); return long; }
    if (what === 'go' || (once && act.isRunning()) || act.getClip().name !== exact('E040').name) { if (what === 'tired') return 0; start(code, { loop: false }); return long; }
    const jog = act.getClip().duration;
    if (what === 'tired') { const u = act.time / jog, n = start(code, { loop: false }); n.time = u * a.duration; return (1 - u) * long; }
    cue = code; return long + (jog - act.time) * 1000;
  }
  const showed = [];
  function display(kind) {
    if (!body || !on || on.mirror) return; let l = [];
    const own = (moves.fresh || []).filter(r => r[2].includes(kind) && exact(r[0]) && r[0] !== showed[showed.length - 1]);      // every other time she first looks at what is new
    if (own.length && Math.random() < 0.5) { const r = pick(own); showed.push(r[0]); if (showed.length > 6) showed.shift(); saying = false; talkLeft = 0; after = null; if (start(r[0], { loop: false, fade: st ? 0.6 : 0.3, settle: !st })) { moving = false; setLook(r[1], 3.5); stand(''); nextRest = rnd(1.2, 1.5); return; } }
    for (let k = kind; k && !l.length; k = SUITS[k]) l = on.rest.filter(r => Array.isArray(r[4]) && r[4].includes(k) && exact(r[0]));
    if (!l.length) { const old = (OLD_SHOW[kind] || OLD_SHOW.any).filter(c => clipBy(c)); if (old.length) play(pick(old)); return; }
    const m = l.filter(r => !showed.includes(r[0])), n = m.length ? m : l, here_ = n.filter(r => r[2] === st), r = pick(here_.length ? here_ : n);
    showed.push(r[0]); if (showed.length > 6) showed.shift(); saying = false; talkLeft = 0; after = null;
    if (start(r[0], { loop: false, fade: r[2] === st ? 0.3 : 0.7, settle: r[2] === st })) { moving = false; lastRest = r[0]; setLook(r[1], 4.5); stand(r[3]); nextRest = rnd(...(on.gap || GAP)); }
  }
  // A dance, straight from whatever pose she is in, not one of the last few. Asked for again while she is still at it, she adds one more when it ends.
  let dancing = false, encore = false; const danced = [];
  function dance() {
    if (!body || !on || on.mirror || given) return 0;
    if (dancing && once) { encore = true; return 0; }
    const l = DANCE.filter(d => exact(d[0])), m = l.filter(d => !danced.includes(d[0])), d = pick(m.length ? m : l); if (!d) return 0;
    danced.push(d[0]); if (danced.length > Math.min(5, l.length - 1)) danced.shift();
    const a = start(d[0], { loop: false, fade: st || once ? 0.45 : 0.3, settle: !st && !once }); if (!a) return 0;
    dancing = true; encore = false; saying = false; talkLeft = 0; moving = false; after = null; if (st) stand(''); setLook(d[1], 5);
    const secs = a.getClip().duration - a.time + (settling ? settling.wait : 0); nextStep = Math.max(nextStep, secs + 3); return Math.round(secs * 1000);
  }
  // A small answer to the match-3: what = 'yes', 'clap', 'drop' or 'point'. Never over a dance or another move, and not twice in five seconds.
  function react(what) {
    const r = (moves.react || {})[what], t = performance.now(); if (!r || !exact(r[0]) || !body || !on || on.mirror || dancing || given || air || (once && !moving) || t - reacted < 5000) return 0;
    reacted = t; saying = false; talkLeft = 0; after = null; const a = start(r[0], { loop: false, fade: st || once ? 0.4 : 0.25 }); if (!a) return 0;
    moving = false; if (st) stand(''); setLook(r[1], 3); nextRest = Math.max(nextRest, 3); return Math.round((a.getClip().duration - a.time) * 1000);
  }
  // Onto a page: she walks in, takes a step back to see the room, or comes home with a small wave. Not every time, and never over a bubble.
  function arrive(fade = 0.35) {
    const c = arriving && exact(arriving); arriving = ''; if (!c || !body || !on || on.mirror || saying) return false; st = ''; nextStep = stay(); nextRest = rnd(3, 2);
    if (!start(c.name.split(' ')[0], { loop: false, fade })) return false; moving = false; setLook('soft', 2.5); return true;
  }
  const hip = new T.Vector3();
  /* close by: the camera eases from the scene's own place to the jewel's and stays with it (shops.js, wardrobe.js); for her hand she holds it out, kept alive by a slow breath of time */
  let regarded = null, closing = 0, offer = null; const spotNow = new T.Vector3(), spotAt = new T.Vector3(), camTo = new T.Vector3();
  function regard(slot, long = false) {
    const c = CLOSE[slot]; if (!body || !on || on.mirror || here()) return; const was = regarded; cv.dataset.close = c ? slot : ''; regarded = c ? { ...c, long, see: long ? [.6, .74] : c.see, at: long ? [0, -.17, .1] : c.at } : null; if (c && !closing) closing = -1;      // -1: the place is not known yet
    if (c && c.of === 'hand') { if (!offer) holdOut(); } else if (offer || (was && was.of === 'hand')) start(loopCode, { fade: .8 }); else if (c && once) { moving = false; start(loopCode, { fade: .8 }); }
  }
  function holdOut() { const o = OFFER.find(x => exact(x[0])); if (!o) return; if (st) stand(''); saying = false; talkLeft = 0; after = null; moving = false; const a = start(o[0], { loop: false, fade: .7 }); if (a) { settling = null; hold = true; offer = { a, t: o[1], c: 0 }; a.timeScale = 0; a.time = o[1]; setLook('soft', 3); } }
  function closeTick(dt) {
    if (offer) { offer.c += dt; offer.a.time = offer.t + .09 * Math.sin(offer.c * .8); }
    if (regarded) { nextRest = Math.max(nextRest, 2); nextStep = Math.max(nextStep, 2); if (regarded.of === 'hand' && !offer && !settling && !(once && act && act.isRunning())) holdOut(); }      // she keeps still meanwhile
    if (air || !on || !closing || (!regarded && closing <= 0)) return;
    const c = regarded || closeTick.last; closeTick.last = c;
    if (c.of === 'head') spotNow.set(...c.at).applyMatrix4(headG.scene.matrixWorld);
    else if (c.of === 'feet') { const [l, r] = body.soles ||= ['Left', 'Right'].map(k => { let o; body.r.traverse(x => { if (x.isBone && new RegExp(k + 'Foot$').test(x.name)) o = x; }); return o; }); spotNow.setFromMatrixPosition(l.matrixWorld).add(palmV.setFromMatrixPosition(r.matrixWorld)).multiplyScalar(.5).add(palmV.set(...c.at)); }
    else if (c.of === 'hand') palm('Right', spotNow).add(palmV.set(...c.at)); else spotNow.setFromMatrixPosition((body.neck ||= body.r.getObjectByProperty('name', body.hb.parent.name)).matrixWorld).add(palmV.set(...c.at).applyAxisAngle(UP, figure.rotation.y));
    if (closing < 0) { closing = 0; spotAt.copy(spotNow); } else spotAt.lerp(spotNow, 1 - Math.exp(-dt * 7));
    closing = regarded ? Math.min(1, closing + dt / .85) : Math.max(0, closing - dt / .7); const k = closing * closing * (3 - 2 * closing);
    if (!closing) { aimCam(on.cam); return; }
    const d = Math.max(c.see[1], c.see[0] / (boxed || .7)) / (2 * Math.tan(LENS / DEG / 2)); aimCam(on.cam); const n0 = nod, t0 = turnTo;
    camTo.set(spotAt.x + Math.sin(c.from) * d, spotAt.y + c.up, spotAt.z + Math.cos(c.from) * d); cam.position.lerp(camTo, k); lookX = spotAt.x * k; lookZ = spotAt.z * k; lookY += (spotAt.y - lookY) * k; cam.lookAt(lookX, lookY, lookZ);
    nod = c.nod === undefined ? n0 * (1 - k) : n0 + (c.nod - n0) * k; turnTo = t0 + ((c.turn || 0) - t0) * k;
  }
  /* leaving with something in her hands (E126 the page's edge, E127 a toy or the board in one hand, E128 a toy in both): `trip` is the change under way. The clip has what her body
     does; how high she has to leap, and how the toy flies, depends on where the top of this screen is. */
  let trip = null; const FLY = 0.5, SINK = 0.01;   // seconds from her hand to above the picture; how deep a toy sits in her palm, in metres
  const palmQ = new T.Quaternion(), palmV = new T.Vector3(), palmB = new T.Vector3(), UP = new T.Vector3(0, 1, 0);
  // where a palm is, in the world. Good after her bones have moved, before the picture is drawn
  function palm(side, out) {
    const b = body.palms ||= {}, h = b[side] ||= (() => { let o; body.r.traverse(x => { if (x.isBone && new RegExp(side + 'Hand$').test(x.name)) o = x; }); return o; })();
    h.updateWorldMatrix(true, false); h.matrixWorld.decompose(out, palmQ, palmV); const l = sheet.game.go && sheet.game.go.palms[side]; return l ? out.add(palmV.fromArray(l).applyQuaternion(palmQ)) : out;
  }
  // the height in the world, at depth z, of a line `px` below the upper edge of the picture
  function topAt(z, px = 0) {
    cam.updateMatrixWorld(); const h = air ? air.H : cv.clientHeight || 1; palmV.set(0, 1 - 2 * px / h, 0.5).unproject(cam).sub(cam.position);
    return cam.position.y + palmV.y * (z - cam.position.z) / palmV.z;
  }
  const seen = v => { v.project(cam); return { x: (v.x + 1) / 2 * (air ? air.W : cv.clientWidth), y: (1 - v.y) / 2 * (air ? air.H : cv.clientHeight) }; };
  const hands = () => ['Left', 'Right'].map(s => seen(palm(s, new T.Vector3())));
  function endTrip() { if (!trip) return; if (trip.toy) trip.toy.mesh.removeFromParent(); trip = null; figure.position.y = 0; }
  function tripTick() {
    if (!trip) return; if (!act || act !== trip.act || !act.isRunning()) return endTrip(); const t = act.time, c = trip.c;
    if (c.rise) { const x = Math.min(c.rise.length - 1.001, t * 30), i = Math.floor(x); figure.position.y = trip.up * (c.rise[i] + (c.rise[i + 1] - c.rise[i]) * (x - i)); }
    const both = c.hand === 'Both', held = both && t > c.marks.hug - 0.2 && t < c.marks.let + 0.1;
    if (held) { glanceGoal = [0, -16]; glanceFor = 0.1; }   // her eyes are on the toy she holds; then, as on every such move, where it happens
    else if (c.rise ? t < c.marks.catch + 0.1 : t > c.marks.off - 0.15 && t < c.marks.off + 0.7) { glanceGoal = c.rise ? [0, 12] : both ? [5, 14] : [16, 10]; glanceFor = 0.1; }
    if (both && trip.face < 2 && t > (trip.face ? c.marks.let : c.marks.hug - 0.1)) setLook(trip.face++ ? 'beam' : 'shy', trip.face > 1 ? 1.6 : 1);   // lips closed all the way: a soft smile into the toy, a wide one after it
    if (trip.toy) {
      const { mesh, h } = trip.toy, { low, off } = c.marks;
      if (t < off && both) {
        // between her two palms, its belly where they press; it leans with her hands and gives a little when she squeezes
        const at = trip.toy.at || [0, 0], k = body.hips.y / game.rest[1], q = Math.max(0, Math.min(1, (t - c.marks.hug) / 0.25, (c.marks.let - t) / 0.2)), sq = q * q * (3 - 2 * q), grow = Math.max(0.01, Math.min(1, (t - low + 0.05) / 0.08));
        palm('Left', mesh.position); palm('Right', palmB); const lean = Math.atan2(mesh.position.y - palmB.y, Math.max(0.02, mesh.position.x - palmB.x));
        mesh.position.add(palmB).multiplyScalar(0.5); mesh.rotation.set(-0.1 * sq, 0, Math.max(-0.5, Math.min(0.5, lean)) * 0.8);
        mesh.position.x += (c.hold[0] - at[0]) * k; mesh.position.y += (c.hold[1] - at[1]) * k - Math.max(0, h / 2 - at[1] - (c.tall || 0.17) * k);   // a tall toy is held higher up its body, so its ears stay under her chin mesh.position.z += c.hold[2] * k;
        mesh.visible = t > low - 0.05; mesh.scale.set(grow * (1 - 0.07 * sq), grow * (1 + 0.04 * sq), grow * (1 - 0.1 * sq)); trip.from.copy(mesh.position);
      } else if (t < off) { palm(c.hand, mesh.position); mesh.position.y += h / 2 - SINK; mesh.visible = t > low - 0.05; mesh.scale.setScalar(Math.max(0.01, Math.min(1, (t - low + 0.05) / 0.08))); trip.from.copy(mesh.position); }
      else { const f = t - off, g = 6, v = (trip.top - trip.from.y) / FLY + g * FLY / 2; mesh.scale.setScalar(1); mesh.position.set(trip.from.x + trip.dx * f / FLY, trip.from.y + v * f - g * f * f / 2, trip.from.z); mesh.rotation.set(-1.6 * f, 1.2 * f, -2.2 * f); mesh.visible = f < FLY + 0.1; }
    }
  }
  /* an award: its move, then she stands with it until the page lets her go. What she is given is ui/ocha-award.js's work */
  const gift = award({ scene, body: () => body, palm, tall: () => body.hips.y / game.rest[1] }); let given = null; onWake(() => { if (given) repaint(); });
  function giftTick(dt) {
    if (!given) return; if (!gift.on || !body || !on) { given = null; return gift.end(); }
    const t = act && act === given.act ? act.time : given.held ? 99 : -1; if (act && act === given.act && !act.isRunning()) given.held = true; gift.tick(t < 0 ? 0 : t, dt); if (given.gone) return;
    for (const [n, at] of given.next) if (t >= at) { given.next.delete(n); given.tell(n); }
    const m = given.row.marks, see = (a, b) => t > a && t < b;      // where her eyes go, and what crosses her face
    if (see(0.3, m.give - 0.15)) { glanceGoal = [2, 12]; glanceFor = 0.1; } else if (see(m.give - 0.1, m.heart ? (m.show || m.leave) - 0.35 : m.bow)) { glanceGoal = [0, -15]; glanceFor = 0.1; } else if (m.high && see(m.leave + 0.3, m.down - 0.2)) { glanceGoal = [0, 12]; glanceFor = 0.1; }
    for (const w of given.looks) if (t >= w[0] && !w.done) { w.done = true; setLook(w[1], w[2]); }
  }
  function tick(dt) {
    if (!body) return;
    if (settling && (settling.wait -= dt) < 0) { const x = Math.min(1, -settling.wait / settling.soft); settling.a.timeScale = settling.pace * Math.max(0.001, x); if (x === 1) settling = null; }
    stepBack(dt); closeTick(dt); unaim(); if (body.legs) body.legs.before(); body.mix.update(dt); if (body.legs) body.legs.after(dt); tripTick(); giftTick(dt); aim(); blow(dt); sinceGesture += dt; talkLeft -= dt; nextStep -= dt;
    if (cue && on && on.mirror && !once && act.time + dt * 1.5 >= act.getClip().duration) { const c = cue; cue = null; start(c, { loop: false }); }
    if (after && (after[1] -= dt) < 0) { setLook(after[0], 3.6); after = null; }   // the face that belongs to the second half of a move
    const rest = () => { const l = on.rest.filter(r => (r[2] === '*' || r[2] === st) && String(r[4]) !== 'buy' && clipBy(r[0]) && (r[5] !== 'evening' || dusk())), m = l.filter(r => r[0] !== lastRest), r = pick(m.length ? m : l); if (!r) return false; lastRest = r[0]; if (start(r[0], { loop: false, fade: r[2] === '*' ? 0.7 : 0.3, settle: r[2] === st })) { setLook(r[1], 4); after = r[4] && typeof r[4][1] === 'number' ? [...r[4]] : null; moving = true; if (r[3] !== undefined && r[3] !== st) stand(r[3]); } return true; };
    if (once && act && !act.isRunning() && !hold) {
      const again = dancing && encore; dancing = false;
      if (given) start(loopCode, { fade: 0.8 });      // she stands there with it
      else if (again) dance();
      else if (arriving && !air && arrive()) chain = 0;
      else if (on && on.rest.length && nextStep < 0 && !saying && change(fresh(idles().filter(stepTo)))) chain = 0;   // she has stood in this one long enough: straight on into another
      else if (on && on.rest.length && moving && chain < 2 && !saying && Math.random() < 0.4 && on.rest.some(r => r[2] === '*' || r[2] === st)) { chain++; rest(); }   // now and then one move flows into another
      else { chain = 0; moving = false; const was = act.getClip().duration, act_ = act.getClip().name.slice(0, 4), nx = start(loopCode, { fade: 0.8 }); if (nx && on && on.mirror) nx.time = loopCode === 'E040' && act_ === 'E042' ? was % nx.getClip().duration : 0; }   // the jog picks up on the step the leap landed on
    }
    else if (!once && on && saying && gesture > 0 && talkLeft > 2.6 && (gesture -= dt) <= 0) {      // one gesture that goes with what she says, a moment after she took the pose
      const l = (moves.talk || []).filter(r => r[2] === st && exact(r[0])), m = l.filter(r => (r[3] || []).includes(tone)), g = pick(m.length ? m : l); gesture = 0;
      if (g && start(g[0], { loop: false, fade: 0.35 })) moving = false;
    }
    else if (!once && on && !given) {
      if (saying && talkLeft <= 0) { saying = false; start(loopCode, { fade: 0.8 }); nextStep = Math.min(nextStep, rnd(2, 2)); }   // she has said it: soon into another pose
      else if (!saying && on.rest.length && nextStep < 0) { change(fresh(idles().filter(stepTo))); nextRest = Math.max(nextRest, 2.5); }
      else if (on.rest.length && (nextRest -= dt) < 0 && !saying) { nextRest = rnd(...(on.gap || GAP)); if (!rest()) nextStep = Math.min(nextStep, 0.5); }   // no move starts here: change the pose instead
      else if (on.faces.length && (nextLook -= dt) < 0) setLook(pick(on.faces), rnd(2.4, 2));
    }
    if (body) { hip.setFromMatrixPosition(body.hipBone.matrixWorld); shadow.position.set(hip.x, 0, hip.z); }   // her steps carry her a little: her shadow goes with her
    faceTick(dt);
  }
  const paces = [];      // milliseconds between her last pictures
  function frame(now) {
    // about thirty pictures a second is plenty for her, and twelve when nobody has touched the game for a minute (ui/rest.js); while the page moves with her she keeps its pace
    const wait = air ? 12 : gap(30, 80), left = wait - (now - last), no = !host || document.hidden || left > 0;
    raf = nextPicture(frame, no ? left : wait); if (no) return;
    if (wait > 31) paces.length = 0; else if (wait > 20) { paces.push(now - last); if (paces.length > 60) paces.shift(); }      // only at full pace: at rest she is slow on purpose
    const dt = Math.min(0.1, (now - last) / 1000); last = now;   // a late picture moves her on by the time that really passed
    tick(dt);
    if (yawTo !== null) { yaw += (yawTo - yaw) * Math.min(1, dt * 2.4); if (Math.abs(yawTo - yaw) < 0.004) { yaw = yawTo; yawTo = null; } figure.rotation.y = yaw; }   // a slow turn asked for by a button
    if (air) glide(now); draw(dt);
    if (trip && trip.follow) trip.follow(hands(), trip.wait + act.time * 1000);   // the page she pulls moves in the same picture as her hands
    if (globalThis.CRX_LIGHT_METER) globalThis.CRX_LIGHT_METER(now);   // the test switch times her pictures
  }
  // A place she stands in, drawn with her in one picture (ui/street3d.js). It has its own camera; between two pages she leaves it, and
  // a still of it stays behind on the page.
  let world = null, ratio = R.getPixelRatio();
  const here = () => (world && on && on.world ? world : null);
  function draw(dt = 0) { if (body) { for (const a of body.arms) a(); gems.place(); gems.swing(dt); } const w = air ? null : here(); if (world) world.group.visible = !!w; if (rich) rich.before(!!on && !on.mirror, !!on && !on.mirror, faceAt.set(0, 1.56, 0.08).applyMatrix4(headG.scene.matrixWorld), !!w, !!air); if (w) { w.frame(R, scene, cam, figure, dt); if (w.ratio < ratio) fit(); } R.render(scene, cam); }
  function still(el, W, H) {
    const ready = world.picture, c = ready && ready.W === W && ready.H === H && ready.of === R.getPixelRatio() && !el.querySelector('.ocha-still') ? ready.c : pictureOf(world, W, H, el.querySelector('.ocha-still')); world.picture = null;
    c.className = 'ocha-still'; Object.assign(c.style, { position: 'absolute', inset: 0, width: '100%', height: '100%' }); world.group.visible = false; el.prepend(c);
  }
  function pictureOf(w, W, H, c) {
    const dpr = R.getPixelRatio(); c ||= document.createElement('canvas'); c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
    R.setSize(W, H, false); figure.visible = shadow.visible = false; if (rich) rich.hush(); w.group.visible = true; w.fit(cam, W, H); w.frame(R, scene, cam, null, 0); R.render(scene, cam); c.getContext('2d').drawImage(cv, 0, 0, c.width, c.height);
    figure.visible = shadow.visible = true; w.group.visible = false; return c;
  }
  /* The place she may go to next (Oxford Street) is made ready while she is somewhere else, so that the phone has nothing to wait for at the moment the page changes: first
     its programs, those for the picture and those for the mirror in the wet road, one at a time, each waited for without holding anything up; then the still that stands on
     the page until she has arrived. page(): how large that page is. */
  let readied = null; onWake(() => { if (readied && readied[0].picture) { readied[0].picture = null; warm(...readied); } });      // a phone may have emptied the still in the background (docs/wake.md)
  async function warm(w, page) {
    if (w.flat || w.warming) return; w.warming = true; readied = [w, page]; const nap = ms => new Promise(ok => setTimeout(ok, ms)), calm = async () => { for (;;) { await paused(); if (world) return false; if (!taken()) return true; await nap(700); } };
    try {
      const todo = [], add = (root, ...to) => root.traverse(o => { if (o.material) for (const t of to) todo.push([o, t]); }), met = new Set(); add(w.group, null, w.mirror); add(figure, w.mirror); add(shadow, null, w.mirror);
      for (const [o, to] of todo) {
        const key = [o.material.uuid, o.type, !!to].join(); if (met.has(key)) continue; met.add(key); if (!await calm()) return;
        const was = R.getRenderTarget(); R.setRenderTarget(to); let made; try { made = R.compile(o, cam, scene); } finally { R.setRenderTarget(was); }
        for (const m of made) { const p = R.properties.get(m).currentProgram; if (!p) continue; for (let n = 0; n < 250 && !p.isReady(); n++) await nap(40); if (!await calm()) return; const told = R.debug.onShaderError; R.debug.onShaderError = () => { w.bad = true; }; p.getUniforms(); p.getAttributes(); R.debug.onShaderError = told; }
      }
      await nap(1500); if (w.bad || !await calm()) return; const [W, H] = page(); if (!W || !H) return;
      const at = cam.clone(); w.open(); scene.add(w.group); w.picture = { W, H, of: R.getPixelRatio(), c: pictureOf(w, W, H) }; scene.remove(w.group); w.rest(); cam.copy(at); if (host) { fit(); draw(); }
    } finally { w.warming = false; }
  }
  // Her box on a page says how big she is and where; the picture itself reaches past it (`room`: how much of the box's width on each
  // side and of its height above), so an arm held out or a head of hair is never cut off at the edge of the box.
  // A new size gives the canvas new memory, which costs a picture or two: only when it is really another size.
  function size(w, h) { const r = R.getPixelRatio(); if (cv.width !== Math.floor(w * r) || cv.height !== Math.floor(h * r)) R.setSize(w, h, false); }
  function fit() {
    if (!host || air) return; const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; boxed = Math.min(w, document.documentElement.clientWidth) / h;
    const [side, top] = (on && on.room) || [0, 0], mx = Math.round(w * side), my = Math.round(h * top), s = cv.style;
    s.position = mx || my ? 'absolute' : ''; s.left = mx || my ? `${-mx}px` : ''; s.top = mx || my ? `${-my}px` : ''; s.width = mx || my ? `${w + 2 * mx}px` : ''; s.height = mx || my ? `${h + my}px` : '';
    const pr = Math.min(window.devicePixelRatio || 1, here() ? world.ratio : 2); if (pr !== ratio) R.setPixelRatio(ratio = pr);
    size(w + 2 * mx, h + my); if (here()) { world.fit(cam, w, h); return; } cam.fov = LENS; cam.near = NEAR; cam.far = FAR; cam.setViewOffset(w, h, -mx, -my, w + 2 * mx, h + my);
  }
  /* Between two pages (ui/flow.js) she is on neither: lift() takes her picture onto a layer over both, at exactly the size and place she
     had, and land() glides camera, size and place into the box and scene the new page gave her. A view is all of that in numbers: her box
     on the layer, and the camera by its angle round her, distance, height, the height it looks at, and the nod and turn of her head. */
  let air = null, lookX = 0, lookY = 1, lookZ = 0, boxed = 0;      // boxed: the shape of her box, width by height
  const viewNow = b => ({ ...b, fov: LENS, ...(here() ? world.view(b) : null), a: Math.atan2(cam.position.x, cam.position.z), d: Math.hypot(cam.position.x, cam.position.z), cy: cam.position.y, tx: lookX, ty: lookY, tz: lookZ, nod, turnTo, yaw: Math.atan2(Math.sin(figure.rotation.y), Math.cos(figure.rotation.y)) });
  const boxOn = (el, layer) => { const r = el && el.isConnected ? el.getBoundingClientRect() : null, l = layer.getBoundingClientRect(); return r && r.width && r.height ? { x: r.left - l.left, y: r.top - l.top, w: r.width, h: r.height } : null; };
  function show(v) {
    cam.position.set(Math.sin(v.a) * v.d, v.cy, Math.cos(v.a) * v.d); cam.lookAt(v.tx, v.ty, v.tz); nod = v.nod; turnTo = v.turnTo; figure.rotation.y = v.yaw;
    cam.fov = v.fov; cam.near = NEAR; cam.far = FAR; cam.setViewOffset(v.w, v.h, -v.x, -v.y, air.W, air.H);
  }
  function glide(now) {
    const { from, to, ms } = air; if (!to) { if (from) show(from); return; }
    if (!air.t0) air.t0 = now; const x = Math.min(1, (now - air.t0) / ms), k = x * x * x * (x * (6 * x - 15) + 10), v = {};
    if (x >= 1) return void down();
    if (x > 0.45 && once && !on.mirror && !air.stay && !WHOLE.includes(once.slice(0, 4))) { moving = false; if (!arrive(ms * 0.45 / 1000)) start(loopCode, { fade: ms * 0.55 / 1000 }); }   // her move melts into standing, so she arrives where her box is
    for (const n in to) v[n] = from[n] + (to[n] - from[n]) * k;
    v.fov = from.fov === to.fov ? to.fov : 2 * DEG * Math.atan(Math.pow(Math.tan(from.fov / 2 / DEG), 1 - k) * Math.pow(Math.tan(to.fov / 2 / DEG), k)); v.h = from.h * Math.pow(to.h / from.h, k); v.w = v.h * (from.w / from.h + (to.w / to.h - from.w / from.h) * k);   // she grows evenly, not in a rush at one end
    if (k > 0.5) figure.scale.x = on.mirror ? -1 : 1;   // the run is seen from her side, mirrored: changed half way through her turn
    air.now = v; show(v);
  }
  // into the new page's box: the same picture, now part of the page
  function down() {
    if (!air) return; const { to, done } = air; air = null; endTrip();
    if (to) { cam.position.set(Math.sin(to.a) * to.d, to.cy, Math.cos(to.a) * to.d); cam.lookAt(0, to.ty, 0); nod = to.nod; turnTo = to.turnTo; figure.scale.x = on.mirror ? -1 : 1; }
    if (host) { host.appendChild(cv); fit(); draw(); const c = host.querySelector('.ocha-still'); if (c) c.remove(); }
    if (done) done();
  }
  /* the richer light of a laptop (ocha-rays.js): on with the better quality, off without it, at once. A phone never fetches it. */
  let rich = null, richer = 0; const faceAt = new T.Vector3(); const sewn = () => { body.rest.forEach(([o, p, q]) => { o.position.copy(p); o.quaternion.copy(q); }); if (hairOn) hairOn.bones.forEach(([o, q]) => o.quaternion.copy(q)); figure.updateMatrixWorld(true); for (const a of body.arms) a(); };      // the pose her pictures were made in
  async function light() {
    const n = ++richer, want = !plain && (richLight() || !!globalThis.CRX_RAYS); if (want === !!rich) return;
    if (!want) { rich.end(); rich = null; shadow.visible = !(on && on.mirror); return; }
    const { rays } = await import('./ocha-rays.js'); if (n !== richer || rich) return; const r = rays(R, figure, shadow, scene); if (!r) return; await r.ready([figure], cam); if (n !== richer || !body) { r.end(); return; } rich = r;
    const now = body.rest.map(([o]) => [o, o.position.clone(), o.quaternion.clone()]), locks = hairOn ? hairOn.bones.map(([o]) => [o, o.quaternion.clone()]) : [];
    rich.wear(sewn); now.forEach(([o, p, q]) => { o.position.copy(p); o.quaternion.copy(q); }); locks.forEach(([o, q]) => o.quaternion.copy(q)); figure.updateMatrixWorld(true);
  }
  window.addEventListener('crx-quality', () => { light().catch(e => console.warn('light:', e.message)); });
  async function dress(outfit, hair) {
    want = { outfit, hair };
    const f = sheet.outfits.find(x => x.id === outfit) || sheet.outfits[0], h = sheet.hair.find(x => x.id === hair) || sheet.hair.find(x => x.id === 'B001') || sheet.hair[0];
    asked = { outfit: f.id, hair: h.id }; wornNow('worn', f.id); wornNow('hairs', h.id);
    const [b, hr] = await Promise.all([loadBody(f), loadHair(h)]);
    await paint(b); if (rich) await rich.ready([b.r, hr.o], cam);
    if (want.outfit !== outfit || want.hair !== hair) return;
    if (hairOn !== hr) { if (hairOn) headRig.remove(hairOn.o); hairOn = hr; headRig.add(hr.o); U.F4_M_Face.sh.value = hr.sf; U.F4_M_BackHead.sh.value = hr.sh; U.F4_M_Face.mk.value = hr.mf; U.F4_M_BackHead.mk.value = hr.mh; }
    const t = act ? act.time : 0;
    if (body !== b) { if (body) { body.mix.stopAllAction(); figure.remove(body.r); } body = b; figure.add(b.r); b.inv.decompose(headRig.position, headRig.quaternion, headRig.scale); b.hb.add(headRig); }
    if (hr.live) hr.live.wear(b.round);
    gems.fit(b); if (rich) rich.wear(sewn);
    restPose(); const a = start(loopCode, { fade: 0 }); if (a) a.time = t;
    keepFew(); ahead();
  }
  function aimCam([x, y, z, ty]) {
    cam.position.set(x, y, z); cam.lookAt(0, ty, 0); lookX = lookZ = 0; lookY = ty; nod = on.mirror ? 0 : Math.atan2(1.6 - y, Math.hypot(x, z)); turnTo = on.mirror ? 0 : 0.6 * Math.atan2(x, z);
  }
  // A scene with a `wide` view: the camera steps back for a dance, so all of her shows, and comes close again when it ends. 0 close, 1 back.
  // `aside`: how many pixels she moves in from the edge of the screen meanwhile, so an arm held out stays on it.
  let back = 0, near = false, far = null;
  function stepBack(dt) {
    if (!on || !on.wide || air) return; const to = dancing || near || (given && on.gift) ? 1 : 0; if (back === to) return;
    if (!back) far = given && on.gift && !dancing ? on.gift : on.wide;
    back = to ? Math.min(1, back + dt / (near ? 1.1 : 0.55)) : Math.max(0, back - dt / 0.9);
    const k = back * back * (3 - 2 * back); aimCam(on.cam.map((v, i) => v + (far[i] - v) * k)); cv.style.translate = k && on.aside && far === on.wide ? `${(on.aside * k).toFixed(1)}px` : '';
  }
  function setScene(name) {
    on = SCENES[name] || SCENES.home; loopCode = on.mirror && exact('E380') ? RUN.warm[0] : on.loop; cue = null; chain = 0; talkLeft = 0; saying = false; if (!on.mirror && !(air && air.stay)) stand(air && once && WHOLE.includes(once.slice(0, 4)) ? '' : fresh(idles())); nextRest = rnd(2.5, 2.5); nextLook = rnd(2, 3); look = LOOKS.rest;
    back = 0; near = false; regarded = null; closing = 0; cv.dataset.close = ''; cv.style.translate = ''; aimCam(on.cam); if (given) { given = null; gift.end(); }
    yaw = 0; yawTo = null; figure.visible = true; figure.rotation.y = 0; if (!air) figure.scale.x = on.mirror ? -1 : 1;
    shadow.visible = !on.mirror;
    const unseen = !air && !raf && act; if (unseen) { body.mix.stopAllAction(); if (body.legs) body.legs.stop(); act = null; }      // coming from a page without her: nobody sees a blend, and working it out takes a moment just as the page comes
    if (body && !(air && once && !on.mirror)) start(loopCode, { fade: unseen ? 0 : 0.4 });   // a move begun on the old page is finished on the new one
  }
  // drag to turn her, in the wardrobe
  let dragX = null, yawTo = null;
  cv.addEventListener('pointerdown', e => { if (on && on.turn) { dragX = e.clientX; cv.setPointerCapture(e.pointerId); } });
  cv.addEventListener('pointermove', e => { if (dragX !== null) { yaw += (e.clientX - dragX) * 0.012; dragX = e.clientX; figure.rotation.y = yaw; } });
  cv.addEventListener('pointerup', () => { dragX = null; }); cv.addEventListener('pointercancel', () => { dragX = null; });

  await dress(first.outfit || null, first.hair || null); light().catch(e => console.warn('light:', e.message));
  return {
    sheet,
    mount(el, { scene: name = 'home', outfit, hair } = {}) {
      host = el; if (air) { air.next = name; if (world && (SCENES[name] || {}).world && el.clientWidth) { still(el, el.clientWidth, el.clientHeight); size(air.W, air.H); if (air.from) show(air.from); else cam.setViewOffset(10, 10, 1e4, 0, air.W, air.H); R.render(scene, cam); } } else el.appendChild(cv); if (ro) ro.disconnect(); ro = new ResizeObserver(fit); ro.observe(el); fit();
      cv.style.touchAction = (SCENES[name] || {}).turn ? 'pan-y' : ''; cv.style.pointerEvents = (SCENES[name] || {}).turn ? 'auto' : 'none';
      if (!air) setScene(name); fit();
      if (outfit !== want.outfit || hair !== want.hair) dress(outfit, hair);
      if (!raf) { last = performance.now(); raf = nextPicture(frame); }
      ahead();
    },
    unmount() { endTrip(); air = null; host = null; noPicture(raf); raf = 0; if (ro) ro.disconnect(); cv.remove(); },
    dress, better, plainer,
    // how she runs on this device just now: pictures a second, where thirty are wanted, and the triangles in one; null until enough have been counted
    pace() { const l = [...paces].sort((a, b) => a - b); return l.length < 20 ? null : { fps: Math.min(30, Math.round(1000 / l[l.length >> 1])), slow: Math.round(l[Math.floor(l.length * 0.9)]), tris: R.info.render.triangles }; },
    // the main cloth of each outfit in a colour of the player's own ({ id: '#rrggbb' }; none = as it was made); couture also under 'id.second' and 'id.shoes'
    dye(all) { colours = { ...all }; return body ? paint(body) : Promise.resolve(); },
    // what she wears besides her clothes: { eyes, ears, neck, wrist, finger } with ids of content/jewels.js. under(slot, outfit): what covers that place in those clothes, '' when it shows
    adorn(list, low) { gems.wear(list || {}, low); }, under: (slot, id) => gems.under(slot, id),
    cloth: id => { const d = clothOf(id); return d ? { name: d.name, col: d.col, ...(d.more ? { parts: [['', d], ['.second', d.second], ['.shoes', d.shoes]].filter(x => x[1]).map(([key, p]) => ({ key, name: p.name, col: p.col })) } : null) } : null; },
    // a mood always shows on her face; a gesture joins it only when she has been still for a while
    mood(m) { const d = MOODS[m]; if (!d || !body || (on && on.mirror)) return; tone = m; setLook(d.face, 4); talk(TALK); },
    // she is saying something (a line in her bubble): true holds the talking pose until false, a number holds it that many seconds
    talk(v = true) { if (v === false) talkLeft = Math.min(talkLeft, 0); else talk(v === true ? TALK : +v || TALK); },
    play, show: display, react, run,
    // leaving this page: a short move toward where she is going, one of several at random. Returns its length in milliseconds
    // (0 when there is none), so the page can let it show before its own wipe covers her.
    // toy: what she throws (ui/plush-toy.js toyInHand; whoever made it frees it). follow(hands, ms): told after each picture where her palms are.
    // Answers { ms, code, wait, marks, x, hand }: wait = the moment she takes to stand ready first (part of ms); marks in milliseconds (catch, end: her hands on the edge; low, off, gone: the toy; hug, let: she holds it to her), x where the toy left, 0 to 1; hand: which palm does it, 0 left, 1 right (0 when both do).
    go(dest, { toy = null, follow = null } = {}) {
      const l = GO[dest], own = sheet.game.go || {}; if (!l || !body || !on || on.mirror) return null;
      const has = c => clipBy(c) && (c < 'E126' || own[c]), code = pick(l.filter(has)) || pick(l.map(c => GO_ELSE[c]).filter(c => c && has(c))); if (!code) return null;
      const lead = st || once;      // from another pose, or out of a move: a moment to bring her feet under her, or she would leap off one leg
      endTrip(); st = ''; saying = false; talkLeft = 0; chain = 9; nextRest = 30; const a = start(code, { loop: false, fade: lead ? 0.4 : 0.15, settle: lead ? 0.3 : 0, haste: true }); if (!a) return null;
      moving = false; setLook(dest === 'jog' ? 'beam' : 'smile', 2); const pace = settling ? settling.pace : a.timeScale, len = a.getClip().duration / pace * 1000, c = own[code];
      if (c && c.marks.low && a.time > c.marks.low - 0.08) a.time = c.marks.low - 0.08;   // joined late from another pose, but never past the moment the toy comes up: the hug is the stillest part of it and would be taken for the way in
      const wait = Math.max(0, Math.round((settling ? settling.wait + 0.08 : 0) * 1000 - a.time / pace * 1000));      // 0.08: she sets off softly
      if (!c) return { code, wait, ms: Math.round(wait + (WHOLE.includes(code) ? Math.min(GO_MS, len) : len)) };
      const out = { code, wait, ms: wait + c.ms, marks: {}, hand: c.hand === 'Right' ? 1 : 0 }, k = body.hips.y / game.rest[1]; for (const m in c.marks) out.marks[m] = Math.round(wait + c.marks[m] * 1000);
      setLook('curious', 1.6); blinkAt = c.hand === 'Both' ? 3.4 : 1.9; nextGlance = Math.max(nextGlance, 3);
      trip = { act: a, c, follow, wait, toy: null, from: new T.Vector3(), up: 0, top: 0, dx: 0.08, face: 0 };
      if (c.rise) trip.up = Math.max(0.12, Math.min(4, topAt(c.reach[2] * k, 8) - c.reach[1] * k));
      else {
        const z = c.palm[2] * k; trip.top = topAt(z) + (toy ? toy.h : 0.3) * 0.75; out.marks.gone = Math.round(wait + (c.marks.off + FLY) * 1000);
        const wide = air ? air.W : cv.clientWidth, x0 = seen(new T.Vector3(c.palm[0] * k, trip.top, z)).x, m = (seen(new T.Vector3(c.palm[0] * k + 1, trip.top, z)).x - x0) || 1; trip.dx = Math.max(-0.12, Math.min(0.08, (wide * 0.84 - x0) / m));   // on a narrow phone it flies up straighter, so it stays in the picture
        out.x = seen(new T.Vector3(c.palm[0] * k + trip.dx, trip.top, z)).x / wide;
        if (toy) { trip.toy = toy; toy.mesh.rotation.set(0, 0, 0); toy.mesh.visible = false; scene.add(toy.mesh); }
      }
      return out;
    },
    // She is given an award, on its page (screens/award.js): honour of content/honours.js, and the title it stands for. Answers how many milliseconds it takes at least, or null
    // when the kit has no such move (the page then shows the card at once). She first comes to rest from what she was doing, so the page does not count the time itself:
    // tell(mark) names each moment as it comes: give, heart, high ... and last 'stand'. after: she only stands there with it.
    give(honour, name, { after: done = false, tell = () => {} } = {}) {
      const row = (sheet.game.award || {})[GROUP[honour.kind] || 'lift']; if (!row || !body || !on || !exact(row.clip) || !exact(row.then)) return null;
      const m = row.marks; st = ''; saying = false; talkLeft = 0; loopCode = row.then; const a = start(done ? row.then : row.clip, { loop: done, fade: done ? 0 : 0.35 }); if (!a) return null;
      moving = false; given = { act: done ? null : a, row, held: done, tell, next: new Map(done ? [] : [...Object.entries(m), ['stand', 90]]), looks: done ? [] : [[0.35, 'curious', 1.6], [m.give + 0.05, 'soft', 1.2], ...(m.bow ? [[m.give - 0.75, 'bow', 1.0], [m.bow - 0.45, 'bow', 1.1]] : []), ...(m.heart ? [[m.heart + 0.2, 'bow', (m.show || m.leave) - m.heart - 0.6], [(m.show || m.leave) - 0.35, 'beam', 1.6]] : [[m.touch, 'shy', 1.6]]), ...(m.read ? [[m.read + 1.2, 'beam', 0.9]] : []), ...(m.high ? [[m.leave + 0.6, 'beam', 3]] : []), [m.end - 0.7, 'smile', 4]] };
      gift.begin(honour, name, row); blinkAt = Math.max(blinkAt, 1.2); return done ? 0 : Math.round(a.getClip().duration * 1000 / a.timeScale);
    },
    closer(v = true) { near = v; },
    // close by, where a jewel sits: 'eyes', 'ears', 'neck', 'wrist' or 'finger' (long: a chain down to her waist); nothing: back to where the page has her
    regard,
    // the same page goes on after it: what she holds goes up to her shelf, and she stands as she did before
    letGo() { if (!given || given.gone) return; given.gone = true; gift.away(); st = ''; loopCode = on.loop; start(loopCode, { fade: 0.8 }); nextStep = stay(); nextRest = rnd(2.5, 2.5); },
    // has her kit the move for this kind of award? 'yes'; 'soon': it is on its way (it comes a few seconds after she does); 'no': an older kit
    canGive: kind => { const r = (sheet.game.award || {})[GROUP[kind] || 'lift']; return !r ? 'no' : exact(r.clip) && exact(r.then) ? 'yes' : 'soon'; },
    // where her palms are in the picture just drawn: [left, right], in CSS pixels of the canvas's own box
    hands() { return body ? hands() : null; },
    // Off her page and onto `layer`, looking exactly as she did. stay: the same page only gives her another box.
    lift(layer, stay = false) {
      if (!body || !on) return false; const was = air; const b = was ? null : boxOn(host, layer), r = layer.getBoundingClientRect();
      air = { layer, stay, W: r.width, H: r.height, from: was ? was.now || was.from : b && figure.visible ? viewNow(b) : null, next: stay ? 'same' : null };
      if (was && was.done) was.done(); regarded = null; closing = 0; cv.dataset.close = '';
      if (!was && b && here()) still(host, host.clientWidth, host.clientHeight);
      if (world) world.group.visible = false;
      layer.appendChild(cv); Object.assign(cv.style, { position: 'absolute', left: '0', top: '0', width: '100%', height: '100%' });
      size(air.W, air.H); if (air.from) show(air.from); else cam.setViewOffset(10, 10, 1e4, 0, air.W, air.H);
      R.render(scene, cam); return true;
    },
    // Into the box the new page has for her, in `ms`. Resolves when she is there. enter: where she comes from when the old page did not show
    // her, in widths of her box; 0 is a step further back in the same place. Without a box on the new page she goes back to the old one and leaves with it.
    land(ms, enter = -1.2) {
      if (!air) return Promise.resolve(); const b = air.next && boxOn(host, air.layer);
      if (!b) { if (air.from) air.to = air.from; down(); return Promise.resolve(); }
      if (!air.stay) { arriving = ((sheet.game.moves || {}).arrive || {})[air.next] || ''; if (arriving && !(once && !on.mirror) && Math.random() > 0.65) arriving = ''; setScene(air.next); if (arriving && !once) arrive(0.4); }
      air.to = viewNow(b); air.from ||= enter ? { ...air.to, x: b.x + enter * b.w } : { ...air.to, x: b.x + b.w * .05, y: b.y + b.h * .085, w: b.w * .9, h: b.h * .9 }; air.ms = Math.max(1, ms); air.t0 = 0;
      show(air.from); return new Promise(done => { air.done = done; });
    },
    drop: down,
    // the jog ended on something: what she does about it, by the thing she hit. She holds the last pose until the next play().
    // Returns the move's length in milliseconds, 0 when the kit has none (the page then falls back to its own ending).
    fail(kind) { const code = FAIL[kind]; if (!code || !body || !clipBy(code)) return 0; const a = start(code, { loop: false, fade: 0.12 }); if (!a) return 0; hold = true; setLook(kind === 'cat' ? 'smile' : kind === 'pigeon' ? 'curious' : 'pout', 4); return Math.round(a.getClip().duration / a.timeScale * 1000); },
    // she was tapped: a small pleased start in the pose she stands in (only her face when she is mid-sentence)
    tap() { if (!body || !on || on.mirror) return 0; setLook(pick(['smile', 'wink', 'curious']), 2.5); if (saying || once) return 0; const a = start('E124' + st, { loop: false, fade: 0.2 }); if (a) { moving = false; nextRest = Math.max(nextRest, 6); } return a ? Math.round(a.getClip().duration * 1000) : 0; },
    // a small dance of six seconds, one of twelve; returns its length in milliseconds (0 when the kit has none)
    dance,
    // a quarter turn (or any part of one), eased; turn(0) brings her to face front again
    turn(quarters = 1) { yawTo = quarters ? (yawTo === null ? yaw : yawTo) + quarters * Math.PI / 2 : Math.round(yaw / (2 * Math.PI)) * 2 * Math.PI; },
    // turned by a finger: by so many radians at once, and what is left of the swing when it lets go. Nearly in front becomes in front.
    spin(by) { yawTo = null; yaw += by; figure.rotation.y = yaw; },
    coast(by = 0) { const to = yaw + by, front = Math.round(to / (2 * Math.PI)) * 2 * Math.PI; yawTo = Math.abs(to - front) < 0.3 ? front : to; },
    has: id => sheet.outfits.some(o => o.id === id) || sheet.hair.some(h => h.id === id),
    // the place around her, for scenes that have one (null takes it away)
    world(w) { if (world === w) return; if (world) { scene.remove(world.group); world.rest(); } world = w; R.debug.onShaderError = w && !w.flat ? () => w.fail('shader') : null; if (w && w.bad) w.fail('shader'); if (w) { scene.add(w.group); w.group.visible = !!(on && on.world); } fit(); },
    warm,
    // for checks: put a clip at a time and draw one picture
    shot(code, t = 0, lookName) { st = ''; saying = false; if (body) restPose(); const a = start(code, { fade: 0 }); if (a) { a.timeScale = 1; unaim(); body.mix.setTime(t); aim(); if (hairOn.live) hairOn.live.settle(breeze()); if (body.cloth) body.cloth.settle(breeze()); if (lookName) { look = LOOKS[lookName] || JSON.parse(lookName); lookFor = 9; } faceTick(); } fit(); draw(0); },
    // for checks: move her own clock on by dt seconds and draw (the page's clock is not used)
    step(dt) { tick(dt); fit(); draw(dt); },
    // for checks: the pose she is in, whether she is talking, and what plays
    pose: () => [st, saying, act && act.getClip().name],
    cam, canvas: cv, clips: () => game.clips.map(a => a.name),
    // for checks: how far her head tips forward, in degrees (headtest)
    tilt() { if (!body) return 0; body.r.updateWorldMatrix(true, true); const v = new T.Vector3(0, 0, 1).applyQuaternion(body.hb.getWorldQuaternion(new T.Quaternion())); return -Math.asin(v.y) * 180 / Math.PI; },
    // the soft light: light() tells, light(true|false) switches and remembers
    light: lightOn, gl: R,
    // for checks: the richer light, on or not
    rich: () => rich,
  };
}
