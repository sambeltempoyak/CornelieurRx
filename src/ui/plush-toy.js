// One soft toy for her to hold and throw (ui/ocha3d.js puts it in her hands): the same light body as on the window seat, in metres.
// Its middle is the origin, it stands on +Y and looks along +Z. One draw, one picture.
import * as T from '../../vendor/three/three.module.min.js';
import { toyFiles } from './plush-files.js';
import { BODIES } from './plush-bodies.js';

const TALL = .30;   // metres, for a toy of 1.3 units: small enough for her two hands, big enough to hug
export function unpack([buf, im]) {
  const [n, m] = new Uint16Array(buf, 0, 2), g = new T.BufferGeometry(); let o = 4; const part = (A, k) => { const a = new A(buf.slice(o, o + n * k * A.BYTES_PER_ELEMENT)); o += a.byteLength; return a; };
  g.setAttribute('position', new T.BufferAttribute(part(Int16Array, 3), 3)); g.setAttribute('skin', new T.BufferAttribute(part(Uint16Array, 2), 2, true)); g.setAttribute('nn', new T.BufferAttribute(part(Int8Array, 4), 4, true)); g.setAttribute('bi', new T.BufferAttribute(part(Uint8Array, 4), 4)); g.setAttribute('bw', new T.BufferAttribute(part(Uint8Array, 4), 4, true)); g.setIndex(new T.BufferAttribute(new Uint16Array(buf.slice(o, o + m * 2)), 1));
  const t = new T.Texture(im); t.colorSpace = T.NoColorSpace; t.flipY = false; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.needsUpdate = true; return { g, t };
}
export async function toyInHand(id) {
  const { g, t } = unpack(await toyFiles(id)), k = TALL / 1.3, b = BODIES[id];
  const m = new T.ShaderMaterial({ uniforms: { map: { value: t }, k: { value: k / 16000 } },
    vertexShader: `attribute vec4 nn; attribute vec2 skin; uniform float k; varying vec2 vU; varying vec3 vL; void main(){ vec3 n = normalize(mat3(modelMatrix) * nn.xyz); vec4 w = modelMatrix * vec4(position * k, 1.); vU = skin; float air = .4 + .6 * nn.w, r = 1. - max(0., dot(n, normalize(cameraPosition - w.xyz)));
      vL = vec3(1.08, .86, .64) * mix(max(0., dot(n, vec3(.545, .666, .509)) * .62 + .38), max(0., dot(n, vec3(.545, .666, .509))), .35) * (.5 + .5 * air) + mix(vec3(.44, .35, .45), vec3(.68, .61, .78), .5 + .5 * n.y) * air + vec3(.34, .24, .30) * r * r * r; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: 'precision mediump float; uniform sampler2D map; varying vec2 vU; varying vec3 vL; void main(){ vec3 o = texture2D(map, vU).rgb * vL; gl_FragColor = vec4(o * (1. + o * .10) / (1. + o * .22) * 1.12, 1.); }' });
  const mesh = new T.Mesh(g, m); mesh.frustumCulled = false; mesh.name = 'softtoy';
  // at: where its belly is, from its middle (she holds it there with both hands)
  return { mesh, h: b.size[1] * k, r: b.balls[1][2] * k, at: [b.balls[1][0] * k, b.balls[1][1] * k], free() { mesh.removeFromParent(); g.dispose(); m.dispose(); t.dispose(); } };
}
