// "Better quality" on a laptop: light on Ocha that answers to how she moves (docs/laptop.md, "The richer light").
//
// A browser has no way to the graphics chip's own ray tracing, so this asks the same question another way: from eight places round her (the
// lamp and seven parts of the room) she is drawn again as a map of distances, and every point of her cloth and skin looks up whether it is seen from there.
//   the lamp      soft shadows: sharp where an arm touches her, wider the further away what throws them is
//   the room      darker creases, cloth on cloth and cloth on skin, and the shadow she stands in
//   reflections   satin, pearl, leather and sequins mirror a softly lit room, and not where something of her stands in the way
//
// Her pictures carry ray-traced light already. So that no shadow is counted twice, the same eight questions are asked once of the pose the
// picture was made in, and kept for every point (`rest`). Only what has CHANGED since then is laid on: a shadow that is new darkens, one that went away gives a
// little light back. In the pose of the picture nothing is added at all. The lamp and the room turn with her, as the light in her pictures does.
//
// She is drawn into the maps with her own materials, so whatever moves a point (bones, nets, arms, waves, a wrap) moves its shadow too.
// This file is only fetched when the better quality is on: a phone never reads it, and its shaders stay as they were.
import * as T from '../../vendor/three/three.module.min.js';
import { RAYS } from './ocha-light.js';

const dir = (x, y, z) => new T.Vector3(x, y, z).normalize();
// Where the light comes from, in her own space (+x her left, +z before her). The first is the lamp, where the light in her pictures comes from.
const FROM = [dir(0.55, 0.70, 0.58), dir(0.05, 1, 0.1), dir(-0.75, 0.55, 0.45), dir(0.15, 0.25, 1), dir(0.95, 0.25, -0.1), dir(-0.95, 0.1, -0.25), dir(0.45, 0.45, -0.85), dir(-0.35, 0.5, -0.85)];
const LAMP = 2048, TILE = 512, WIDE = 1.45, MID = new T.Vector3(0, 1.02, 0), DEEP = 3.4;      // sizes of the maps; half the width they see, in metres; what they look at; how deep
const ROW = 1024;      // the kept answers: so many points in a row

const LOOK = `
uniform highp sampler2D rtLamp; uniform highp sampler2DShadow rtRoom; uniform mat4 rtTo[8]; uniform vec3 rtFrom[8];
vec2 rtDisc( int i, float n, float turn ) { float a = float( i ) * 2.39996 + turn; return sqrt( ( float( i ) + 0.5 ) / n ) * vec2( cos( a ), sin( a ) ); }
// the lamp: first how far away what stands between is, then as wide an edge as a lamp of that size throws from there
float rtLampSees( vec3 p, vec3 n, float turn ) {
  float slope = 1.0 - clamp( dot( n, rtFrom[0] ), 0.0, 1.0 ); vec3 q = ( rtTo[0] * vec4( p + n * ( 0.004 + 0.006 * slope ), 1.0 ) ).xyz; float z = q.z - 0.0009, far = 0.0, hit = 0.0;
  for ( int i = 0; i < 8; i ++ ) { float d = textureLod( rtLamp, q.xy + rtDisc( i, 8.0, turn ) * 0.011, 0.0 ).r;      // Lod: a plain look in a loop makes Windows write the loop out, and that takes seconds
    if ( d < z ) { far += z - d; hit += 1.0; } }
  if ( hit < 0.5 ) return 1.0; if ( hit > 7.5 ) return 0.0;
  float wide = clamp( far / hit * ${DEEP.toFixed(2)} * 0.055, 0.0022, 0.018 ), s = 0.0; z -= wide * 0.12;
  for ( int i = 0; i < 20; i ++ ) s += step( z, textureLod( rtLamp, q.xy + rtDisc( i, 20.0, turn ) * wide, 0.0 ).r );
  return s / 20.0;
}
float rtRoomSees( int k, vec3 p, vec3 n, float turn ) {
  vec3 q = ( rtTo[k] * vec4( p + n * 0.010, 1.0 ) ).xyz; float s = 0.0; vec2 at = vec2( mod( float( k ), 4.0 ), float( k / 4 ) );
  for ( int i = 0; i < 5; i ++ ) s += textureLod( rtRoom, vec3( ( clamp( q.xy + rtDisc( i, 5.0, turn ) * 0.010, 0.004, 0.996 ) + at ) * vec2( 0.25, 0.5 ), q.z - 0.0028 ), 0.0 );
  return s / 5.0;
}`;

const VERT = `
uniform highp sampler2D rtRest; uniform mat4 rtHer; varying vec3 vRtP; varying vec4 vRtA, vRtB;`;
const VERT_AT = `
  vRtP = ( rtHer * modelMatrix * vec4( transformed, 1.0 ) ).xyz;
  { ivec2 at = ivec2( gl_VertexID % ${ROW}, gl_VertexID / ${ROW} * 2 ); vRtA = texelFetch( rtRest, at, 0 ); vRtB = texelFetch( rtRest, at + ivec2( 0, 1 ), 0 ); }`;

const FRAG = `
uniform float rtOn; uniform vec3 rtFace; uniform mat4 rtHer; uniform vec4 rtMix; varying vec3 vRtP; varying vec4 vRtA, vRtB;
${LOOK}
vec4 rtSeenA, rtSeenB; vec3 rtN; float rtShade, rtCrease, rtMore;      // what this point found out; the soft light and the shine below read it
vec4 rtAt( int i ) { return vec4( equal( ivec4( i ), ivec4( 0, 1, 2, 3 ) ) ); }      // which of four: a list written to by number makes Windows write every loop out, and that takes seconds
void rtAsk( vec3 n ) {
  rtShade = rtCrease = rtMore = 0.0; rtSeenA = rtSeenB = vec4( 1.0 );
  if ( rtOn < 0.01 ) return;
  rtN = normalize( mat3( rtHer ) * ( n * mat3( viewMatrix ) ) );
  float turn = 6.2832 * fract( 52.9829 * fract( dot( gl_FragCoord.xy, vec2( 0.06711, 0.00584 ) ) ) );
  float face = dot( rtN, rtFrom[0] ); rtSeenA.x = 0.0; if ( face > -0.15 ) rtSeenA.x = rtLampSees( vRtP, rtN, turn );
  float d = vRtA.x - rtSeenA.x, lit = smoothstep( -0.05, 0.40, face ); rtShade = lit * smoothstep( 0.10, 1.0, d ); rtMore = lit * smoothstep( 0.25, 1.0, - d );
  float sum = 0.0, all = 0.001;
  for ( int i = 1; i < 8; i ++ ) { float w = max( dot( rtN, rtFrom[i] ) + 0.15, 0.0 ); if ( w > 0.0 ) { float o = rtRoomSees( i, vRtP, rtN, turn ); vec4 a = rtAt( i ), b = rtAt( i - 4 ); rtSeenA -= a * ( 1.0 - o ); rtSeenB -= b * ( 1.0 - o ); sum += w * clamp( dot( vRtA, a ) + dot( vRtB, b ) - o, -0.4, 1.0 ); all += w; } }
  rtCrease = smoothstep( 0.05, 0.85, sum / all );
}
vec3 rtLay( vec3 c ) {
  // a shadow is not grey: what light is left has gone through and round her own colour, so it goes deeper and a little warmer. Black stays black.
  // Her face keeps the light it was painted in, nearly: a hand or a lock lays a breath of shade on it, no more.
  float calm = mix( 0.35, 1.0, smoothstep( 0.10, 0.25, distance( vRtP, rtFace ) ) ), s = rtShade * rtMix.x * calm, a = rtCrease * rtMix.y * calm; vec3 own = c / max( max( c.r, max( c.g, c.b ) ), 0.04 ), deep = mix( vec3( 0.50, 0.42, 0.50 ), own * own, 0.25 );
  vec3 r = c * mix( vec3( 1.0 ), deep, s ) * mix( vec3( 1.0 ), deep * 0.72, a );
  return mix( c, r * ( 1.0 + rtMix.z * rtMore * ( 1.0 - c ) ), rtOn );
}
// A softly lit room to be mirrored: the lamp behind a large soft screen, a tall window on her other side, a warm floor. r: where the look goes on to, as the camera sees it
vec3 rtRoomLook( vec3 r ) {
  float lamp = smoothstep( 0.66, 0.16, max( abs( dot( r, vec3( 0.80, -0.60, 0.0 ) ) ), abs( dot( r - vec3( 0.42, 0.56, 0.71 ), vec3( 0.45, 0.60, -0.66 ) ) ) ) ) * smoothstep( -0.4, 0.2, r.z );
  float pane = smoothstep( 0.34, 0.04, abs( r.x + 0.76 ) ) * smoothstep( 0.80, 0.35, abs( r.y - 0.12 ) );      // no bars and no hard edges: on cloth they would be drawn lines
  return vec3( 1.0, 0.90, 0.80 ) * lamp + vec3( 0.80, 0.86, 1.0 ) * 0.75 * pane + mix( vec3( 0.20, 0.13, 0.12 ), vec3( 0.16, 0.15, 0.19 ), smoothstep( -0.3, 0.4, r.y ) ) * 0.5;
}
// how much of the room that point sees that way: what stands in between is herself
float rtWay( vec3 r ) {
  vec3 h = normalize( mat3( rtHer ) * ( r * mat3( viewMatrix ) ) ); float s = 0.0, all = 0.001;
  for ( int i = 0; i < 8; i ++ ) { float w = max( dot( h, rtFrom[i] ), 0.0 ); w *= w; w *= w; s += w * ( dot( rtSeenA, rtAt( i ) ) + dot( rtSeenB, rtAt( i - 4 ) ) ); all += w; }
  return mix( 0.35, 1.0, clamp( s / all, 0.0, 1.0 ) );
}
// fold: how high the cloth lies there (the tailor's picture); its slope bends the mirror along every pleat
vec3 rtShine( vec3 c, float fold, float on ) {
  if ( rtOn < 0.01 || on < 0.02 ) return c;
  vec3 n = normalize( vOlN ); if ( ! gl_FrontFacing ) n = - n; vec3 px = dFdx( vRtP ), py = dFdy( vRtP ); float wide = max( length( px ) + length( py ), 1e-5 );
  vec2 lean = vec2( dFdx( fold ), dFdy( fold ) ) * 0.006 / wide; lean *= 1.0 - smoothstep( 0.35, 0.9, length( lean ) );      // where two pieces of the picture meet there is a step, and no fold
  n = normalize( n - vec3( lean, 0.0 ) );
  vec3 r = reflect( vec3( 0.0, 0.0, -1.0 ), n ); float f = pow( 1.0 - clamp( n.z, 0.0, 1.0 ), 4.0 );
  vec3 own = c / max( max( c.r, max( c.g, c.b ) ), 0.05 ), m = rtRoomLook( r ) * mix( own, vec3( 1.0 ), 0.22 + 0.5 * f ) * rtWay( r ) * smoothstep( 0.10, 0.55, fold ) * ( 0.55 + 0.9 * f ) * ( 0.35 + 0.65 * max( c.r, max( c.g, c.b ) ) );
  return c + m * ( 1.0 - c ) * ( on * rtMix.w * rtOn );
}`;

/* R: the renderer; figure: she, on her two feet; blob: the simple shadow under her that every device has */
export function rays(R, figure, blob, scene) {
  if (!R.capabilities.isWebGL2 || R.capabilities.maxTextures < 16) return null;
  const map = (w, h) => {
    const depth = new T.DepthTexture(w, h, T.UnsignedInt248Type); depth.format = T.DepthStencilFormat; depth.minFilter = depth.magFilter = T.NearestFilter;
    const t = new T.WebGLRenderTarget(w, h, { depthTexture: depth, stencilBuffer: true, generateMipmaps: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter });
    t.texture.colorSpace = R.outputColorSpace; t.isXRRenderTarget = true;      // so that three.js uses the very programs she is drawn with on the page, and does not make each twice
    t.scissorTest = true; return t;
  };
  const lamp = map(LAMP, LAMP), room = map(TILE * 4, TILE * 2), soft = t => { t.compareFunction = T.LessEqualCompare; t.minFilter = t.magFilter = T.LinearFilter; return t; }, dim = soft(new T.DepthTexture(1, 1, T.UnsignedIntType)); soft(room.depthTexture); dim.needsUpdate = true;      // the chip itself compares and blends four neighbours
  const none = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1), unknown = new T.DataTexture(new Uint8Array(8), 1, 2); none.needsUpdate = unknown.needsUpdate = true;
  const u = { rtLamp: { value: none }, rtRoom: { value: dim }, rtOn: { value: 0 }, rtFace: { value: new T.Vector3(0, 1.56, 0.1) }, rtHer: { value: new T.Matrix4() }, rtFrom: { value: FROM }, rtTo: { value: FROM.map(() => new T.Matrix4()) }, rtMix: { value: new T.Vector4(0.80, 0.78, 0.16, 0.55) } };
  // the eight places, in her own space
  const cams = FROM.map(d => { const c = new T.OrthographicCamera(-WIDE, WIDE, WIDE, -WIDE, 0.05, 0.05 + DEEP); c.position.copy(MID).addScaledVector(d, DEEP / 2 + 0.05); c.up.set(0, Math.abs(d.y) > 0.95 ? 0 : 1, Math.abs(d.y) > 0.95 ? 1 : 0); c.lookAt(MID); c.updateMatrix(); c.own = c.matrix.clone(); c.matrixAutoUpdate = c.matrixWorldAutoUpdate = false; return c; });
  const shift = new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1); cams.forEach((c, i) => u.rtTo.value[i].copy(shift).multiply(c.projectionMatrix).multiply(new T.Matrix4().copy(c.own).invert()));

  const her = new T.Matrix4(), pos = new T.Vector3(), q = new T.Quaternion(), s = new T.Vector3(), ONE = new T.Vector3(1, 1, 1), light = o => o.isMesh && [].concat(o.material).some(m => m.transparent || !m.depthWrite);
  const taught = new Set(); let dressed = [], thin = [], turnOf = 0, skip = false, fresh = false, rests = [];
  function look(which) {
    const hidden = thin.filter(o => o.visible), was = R.getRenderTarget(), on = u.rtOn.value; for (const o of hidden) o.visible = false;
    u.rtLamp.value = none; u.rtRoom.value = dim; u.rtOn.value = -1;      // -1: only how far away she is counts, no colour is worked out
    for (const i of which) {
      const t = i ? room : lamp, c = cams[i], w = i ? TILE : LAMP, x = i ? i % 4 * TILE : 0, y = i ? Math.floor(i / 4) * TILE : 0;
      c.matrixWorld.multiplyMatrices(her, c.own); c.matrixWorldInverse.copy(c.matrixWorld).invert(); t.viewport.set(x, y, w, w); t.scissor.set(x, y, w, w); R.setRenderTarget(t); R.render(figure, c);
    }
    R.setRenderTarget(was); for (const o of hidden) o.visible = true; u.rtLamp.value = lamp.depthTexture; u.rtRoom.value = room.depthTexture; u.rtOn.value = on;
  }
  const place = () => { figure.updateWorldMatrix(true, false); figure.matrixWorld.decompose(pos, q, s); her.compose(pos, q, ONE); u.rtHer.value.copy(her).invert(); };

  /* the pose of the picture: every point of a mesh is one point of a small picture, and writes down there what the eight places see of it */
  const ask = new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { ...u, atRest: { value: new T.Matrix4() }, rows: { value: 1 }, second: { value: 0 } },
    vertexShader: `uniform mat4 atRest; uniform float rows, second; varying vec3 vP, vN;
void main() { float i = float( gl_VertexID ), y = floor( i / ${ROW}.0 ), x = i - y * ${ROW}.0; vP = ( atRest * vec4( position, 1.0 ) ).xyz; vN = mat3( atRest ) * normal; gl_PointSize = 1.0; gl_Position = vec4( ( x + 0.5 ) / ${ROW}.0 * 2.0 - 1.0, ( y * 2.0 + second + 0.5 ) / rows * 2.0 - 1.0, 0.0, 1.0 ); }`,
    fragmentShader: `uniform float second; varying vec3 vP, vN; ${LOOK}
void main() { vec3 n = normalize( vN ); vec4 o = vec4( 0.0 ); int from = second < 0.5 ? 0 : 4;
  for ( int i = 0; i < 4; i ++ ) if ( from + i > 0 ) o += vec4( equal( ivec4( i ), ivec4( 0, 1, 2, 3 ) ) ) * rtRoomSees( from + i, vP, n, 0.0 );
  if ( from == 0 ) o.x = rtLampSees( vP, n, 0.0 ); gl_FragColor = o; }` });
  const flat = new T.OrthographicCamera(), m4 = new T.Matrix4();
  function remember() {
    for (const t of rests) t.dispose(); rests = []; const was = R.getRenderTarget(), auto = R.autoClear;
    for (const o of dressed) {
      const g = o.geometry, n = g.attributes.position.count, h = 2 * Math.ceil(n / ROW), t = new T.WebGLRenderTarget(ROW, h, { depthBuffer: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false }); rests.push(t);
      // in the pose the mesh was sewn in all its bones carry it the same way: any one of them tells
      const at = ask.uniforms.atRest.value; if (o.isSkinnedMesh) at.copy(o.skeleton.bones[0].matrixWorld).multiply(o.skeleton.boneInverses[0]).multiply(o.bindMatrix); else at.copy(o.matrixWorld); at.premultiply(m4.copy(her).invert());
      const bare = new T.BufferGeometry(); bare.setAttribute('position', g.attributes.position); bare.setAttribute('normal', g.attributes.normal); bare.setDrawRange(0, n);
      const p = new T.Points(bare, ask); p.frustumCulled = false; ask.uniforms.rows.value = h; R.setRenderTarget(t); R.autoClear = false;
      for (const k of [0, 1]) { ask.uniforms.second.value = k; ask.uniformsNeedUpdate = true; R.render(p, flat); }
      for (const m of [].concat(o.material)) m.userData.rest.value = t.texture;
    }
    R.autoClear = auto; R.setRenderTarget(was);
  }

  /* the floor: what the lamp and the room do not reach because she stands there */
  const floor = new T.Mesh(new T.CircleGeometry(1.0, 48), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...u, dark: { value: 0.72 } },
    vertexShader: 'uniform mat4 rtHer; varying vec3 vP; varying vec2 vF; void main() { vF = position.xy; vec4 w = modelMatrix * vec4( position, 1.0 ); vP = ( rtHer * w ).xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float dark; varying vec3 vP; varying vec2 vF; ${LOOK}
void main() { vec3 n = vec3( 0.0, 1.0, 0.0 ); float turn = 6.2832 * fract( 52.9829 * fract( dot( gl_FragCoord.xy, vec2( 0.06711, 0.00584 ) ) ) ), s = 0.0, all = 0.0;
  for ( int i = 1; i < 8; i ++ ) { float w = rtFrom[i].y; w = w > 0.3 ? w * w * w : 0.0; if ( w == 0.0 ) continue; s += w * ( 1.0 - rtRoomSees( i, vP, n, turn ) ); all += w; }
  float a = 0.62 * s / all + 0.38 * ( 1.0 - rtLampSees( vP, n, turn ) ); gl_FragColor = vec4( vec3( 0.16, 0.12, 0.15 ), a * dark * smoothstep( 0.95, 0.10, length( vF ) ) );
  #include <colorspace_fragment>
}` }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.012; floor.renderOrder = -2; floor.visible = false; floor.frustumCulled = false;

  const learns = o => o.isMesh && !light(o) && o.geometry.attributes.normal && [].concat(o.material).every(m => m.userData.soft && !/Teeth|Gums|[Ee]ye/.test(m.name));
  let twins = [];
  const api = {
    uniforms: u,
    /* Writing her programs takes a graphics chip under Windows a few seconds the first time. So they are written while she still stands there in the old light: a twin of each material is
       handed over, and waited for without holding anything up. What she wears afterwards finds them ready. */
    async ready(roots, cam) {
      const todo = [], met = new Set(), made = []; for (const r of roots) r.traverse(o => { if (learns(o) && !o.material.userData.rest && !met.has(o.material)) { met.add(o.material); todo.push(o); } });
      const write = o => { for (const m of R.compile(o, cam, scene)) made.push(m); };
      if (!floor.parent) { write(floor); write(new T.Points(new T.BufferGeometry(), ask)); }
      for (const o of todo) {
        const m = o.material, t = new m.constructor().copy(m); t.onBeforeCompile = m.onBeforeCompile; t.customProgramCacheKey = m.customProgramCacheKey; t.defines = { ...m.defines, OCHA_RAYS: 1 }; twins.push(t);
        o.material = t; RAYS.trial = true; try { write(o); } finally { o.material = m; RAYS.trial = false; }
      }
      const till = performance.now() + 15000; while (performance.now() < till && made.some(m => { const p = R.properties.get(m).currentProgram; return p && !p.isReady(); })) await new Promise(ok => setTimeout(ok, 40));
    },
    /* She has something on: `still` puts her bones into the pose of the picture for a moment. Every material that takes the soft light learns the new questions. */
    wear(still) {
      dressed = []; thin = [];
      figure.traverse(o => { if (light(o)) thin.push(o); else if (learns(o)) dressed.push(o); });
      for (const o of dressed) for (const m of [].concat(o.material)) if (!m.userData.rest) { m.userData.rest = { value: unknown }; m.defines = { ...m.defines, OCHA_RAYS: 1 }; m.needsUpdate = true; taught.add(m); m.addEventListener('dispose', () => taught.delete(m)); }
      still(); figure.updateMatrixWorld(true); place(); look([0, 1, 2, 3, 4, 5, 6, 7]); remember(); fresh = true; if (!floor.parent) scene.add(floor);
      const done = twins; twins = []; setTimeout(() => done.forEach(t => t.dispose()), 3000);      // her own materials hold the programs from now on
    },
    // before every picture of her; face: the middle of it, in the world. The lamp each time; of the room's seven parts every other one in turn: they are soft, and nobody sees them a thirtieth of a second late
    before(on, ground, face, road = false, quick = false) {
      u.rtOn.value = on && dressed.length ? 1 : 0; floor.visible = !!u.rtOn.value && ground; blob.visible = ground && !floor.visible; if (!u.rtOn.value) return;
      floor.position.set(blob.position.x, road ? 0.002 : -0.012, 0);      // a hem lies on it; in the street the road would hide it
      floor.position.z = blob.position.z; if (quick && !fresh && (skip = !skip)) return;      // a page glides by, sixty pictures a second: every other one does with the last maps
      figure.updateMatrixWorld(true); place(); u.rtFace.value.copy(face).applyMatrix4(u.rtHer.value); look(fresh ? [0, 1, 2, 3, 4, 5, 6, 7] : (turnOf ^= 1) ? [0, 1, 3, 5, 7] : [0, 2, 4, 6]); fresh = false;
    },
    // switched off: her materials are again what they are on a phone
    end() {
      for (const m of taught) { delete m.userData.rest; const { OCHA_RAYS: _, ...d } = m.defines; m.defines = d; m.needsUpdate = true; } taught.clear(); for (const t of rests) t.dispose(); rests = []; dressed = []; thin = []; floor.removeFromParent(); floor.geometry.dispose(); floor.material.dispose(); ask.dispose(); for (const t of [lamp, room]) { t.depthTexture.dispose(); t.dispose(); } dim.dispose(); twins.forEach(t => t.dispose()); if (RAYS.on === mine) RAYS.on = null;
    },
    // a picture of the place without her
    hush() { floor.visible = false; },
  };
  const mine = RAYS.on = { uniforms: u, vert: VERT, at: VERT_AT, frag: FRAG };
  return api;
}
