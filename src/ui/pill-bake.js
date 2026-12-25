// Pills, parcels and jars rendered as real objects. A small ray marcher (WebGL2)
// builds each one in three dimensions, lights it the way the rest of the game is
// lit (a warm key from the top right, a lilac bounce from the lower left), and
// hands back a flat picture. Each picture is made once and kept, so the shelf
// itself stays an ordinary canvas and costs a phone nothing while she plays.
// Without WebGL2 every function here says no, and the drawn pills of sugar.js are used.
import { SHELL, DEEP, formArt, specialArt } from './sugar.js';

const TILT = 0.56, COS = Math.cos(TILT), N = 256, SPAN = 1.3; // the outline textures cover -SPAN..SPAN
let gl = null, glc = null, dead = false, lost = false, progs = {};
const rgb = hex => { const n = parseInt(hex.slice(1), 16); return [16, 8, 0].map(s => Math.pow(((n >> s) & 255) / 255, 2.2)); };

const VERT = '#version 300 es\nin vec2 a;out vec2 uv;void main(){uv=a;gl_Position=vec4(a,0.,1.);}';
const COMMON = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
const vec3 KEY=normalize(vec3(.52,.86,-.34)), FILL=normalize(vec3(-.62,.42,.5));
const vec3 WARM=vec3(1.16,1.03,.92), LILAC=vec3(.62,.52,.86);
float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float ext(float d,float y,float h,float r){vec2 q=vec2(d+r,abs(y)-h+r);return min(max(q.x,q.y),0.)+length(max(q,0.))-r;}
vec3 tone(vec3 c){c=c*(1.+c*.12)/(1.+c*.18);return pow(clamp(c,0.,1.),vec3(1./2.2));}
`;
// look: 0 macaron, 1 glazed ceramic, 2 clear gel; kind: 0 pill, 1 parcel
const PILL = COMMON + `
uniform sampler2D uShape,uArt; uniform vec3 uShell,uFill,uDark,uTie; uniform float uLook,uKind,uGold,uIcing;
const float CP=${COS.toFixed(5)}, SP=${Math.sin(TILT).toFixed(5)};
vec4 tx(vec2 p){return texture(uShape,p/${(2 * SPAN).toFixed(2)}+.5);}
float mat;
float ell(vec3 p,vec3 r){float k=length(p/r);return k*(k-1.)/length(p/(r*r));}
float parcel(vec3 p){
 float w=.6,dz=.5;
 vec3 q=abs(p-vec3(0,.23,0))-vec3(w,.23,dz)+.05; float box=length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-.05;
 q=abs(p-vec3(0,.47,0))-vec3(w+.06,.085,dz+.06)+.04; float lid=length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-.04;
 float all=min(box,lid);
 float tie=max(all-.014,min(abs(p.x)-.1,abs(p.z)-.085));
 vec3 b=p-vec3(0,.62,0); b.x=abs(b.x);
 vec3 c=b-vec3(.21,.06,0); float an=.38; c.xy=mat2(cos(an),-sin(an),sin(an),cos(an))*c.xy;
 float loop=max(ell(c,vec3(.23,.12,.15)),-ell(c-vec3(.03,0,.03),vec3(.15,.065,.3)));
 vec3 t=b-vec3(.15,-.03,.2); t.xz=mat2(.8,-.6,.6,.8)*t.xz; float tail=length(max(abs(t)-vec3(.05,.008,.2),0.))-.014;
 float knot=ell(p-vec3(0,.64,.02),vec3(.085,.075,.09));
 tie=min(tie,min(min(loop,tail),knot));
 mat=1.; float d=box; if(lid<d){d=lid;mat=2.;} if(tie<d){d=tie;mat=3.;}
 return d*.8;
}
float map(vec3 p){
 if(uKind>.5) return parcel(p);
 vec4 t=tx(p.xz); float d=t.r, y=p.y, r;
 float bulge=clamp(-t.a/.3,0.,1.); bulge*=2.-bulge;
 float icing=uIcing*.085*sqrt(clamp(1.-pow(1.-clamp(-t.b/.07,0.,1.),2.),0.,1.));
 float press=(1.-uIcing)*smoothstep(.012,-.028,t.g);
 if(uLook>1.5){ // a clear pressed lozenge
  float h=.2+.05*bulge-.018*press+icing*.5; mat=1.; return ext(d,y-h,h,.17)*.72; }
 if(uLook>.5){ // a glazed lid
  float h=.23+.04*bulge-.022*press+icing*.5; float body=ext(d,y-h,h,.13);
  float foot=ext(d+.05,y-.04,.05,.03); mat=1.; return min(body,foot)*.72; }
 float ruf=noise(vec3(p.x*17.,y*9.,p.z*17.))*.05+noise(p*41.)*.022;
 float h=.095+.035*bulge-.02*press+icing*.5;
 float top=ext(d,y-.325-h,h,.085);
 float bot=ext(d,y-.085,.085,.07);
 float feet=min(ext(d-.03+ruf,y-.345,.036,.028),ext(d-.022+ruf,y-.15,.03,.024));
 float cream=ext(d+.018+noise(p*7.)*.022,y-.245,.075,.055);
 mat=1.; r=min(top,bot); if(feet<r){r=feet;mat=2.;} if(cream<r){r=cream;mat=3.;}
 return r*.7;
}
vec3 nrm(vec3 p){vec2 e=vec2(.006,0);return normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx)));}
float shadow(vec3 p,vec3 l){float s=1.,t=.03;for(int i=0;i<22;i++){float h=map(p+l*t);s=min(s,9.*h/t);t+=clamp(h,.02,.1);if(s<.01||t>1.6)break;}return clamp(s,0.,1.);}
float occ(vec3 p,vec3 n){float a=0.,k=1.;for(int i=1;i<5;i++){float h=.055*float(i);a+=(h-map(p+n*h))*k;k*=.7;}return clamp(1.-1.9*a,0.,1.);}
void main(){
 float X=uv.x, Y=uv.y-.14, topY=uKind>.5?.42:.49;   // the top face is centred where the drawn pills had it
 vec3 rd=vec3(0,-CP,-SP), up=vec3(0,SP,-CP), p0=vec3(X,0,0)+up*Y+vec3(0,topY,0)-rd*2.2;
 float t=0.; bool hit=false; vec3 p;
 for(int i=0;i<84;i++){p=p0+rd*t;float h=map(p);if(h<.0022){hit=true;break;}t+=h;if(p.y<0.)break;}
 if(!hit){
  float tg=(p0.y)/CP; vec3 g=p0+rd*tg; g.y=.002;
  float s=shadow(g,normalize(vec3(.3,.92,-.36))), a=occ(g,vec3(0,1,0));
  float k=clamp((1.-s)*.36+(1.-a)*.5,0.,.6); vec2 ed=smoothstep(vec2(1.),vec2(.8),abs(uv)); k*=ed.x*ed.y; o=vec4(vec3(.13,.11,.29)*k,k); return; }
 float m=mat; vec3 n=nrm(p), v=-rd, h=normalize(KEY+v);
 vec4 tt=tx(p.xz); vec3 al=uShell; float gloss=.16, pw=20., sss=.32, metal=0.;
 float grain=noise(p*95.);
 if(uKind>.5){ if(m<1.5)al=uFill; else if(m<2.5)al=uShell; else {al=uTie;gloss=.55;pw=26.;} al*=.97+.06*grain; if(m<2.5){float st=smoothstep(.42,.5,abs(fract(p.x*9.)-.5));al*=1.-.05*st;} }
 else if(uLook<.5){ if(m>2.5){al=uFill;gloss=.28;} else if(m>1.5){al=mix(uShell,vec3(1),.2);al*=.82+.3*noise(p*30.);gloss=.05;} else {al*=.955+.09*grain;
   al=mix(al,al*al*1.05+.0*uDark,.75*(1.-uIcing)*smoothstep(.01,-.02,tt.g)); } }
 else {gloss=uLook>1.5?.9:.75;pw=uLook>1.5?90.:60.; al=mix(al,al*al,.5*(1.-uIcing)*smoothstep(.01,-.02,tt.g));}
 bool topface=n.y>.25&&(uLook>.5||m<1.5)&&uKind<.5;
 if(topface&&uIcing>.5){ vec4 ic=texture(uArt,p.xz/${(2 * SPAN).toFixed(2)}+.5); float k=smoothstep(.02,-.015,tt.b);
   if(ic.a>.01){al=mix(al,pow(ic.rgb/max(ic.a,.01),vec3(2.2)),k);} gloss=mix(gloss,.6,k);pw=mix(pw,48.,k); }
 if(uGold>.5&&uKind<.5){ float g=smoothstep(.05,.0,abs(tt.r+.055))*step(.2,n.y)*((uLook<.5&&m>1.5)?0.:1.); al=mix(al,vec3(.95,.62,.2),g*.85);gloss=mix(gloss,1.1,g);pw=mix(pw,34.,g); }
 float nl=dot(n,KEY), s=shadow(p+n*.012,KEY), a=occ(p,n);
 float dif=clamp((nl+sss)/(1.+sss),0.,1.)*mix(.42,1.,s);
 float bounce=clamp(dot(n,FILL)*.5+.5,0.,1.), sky=n.y*.5+.5;
 vec3 c=al*(WARM*dif*1.0+LILAC*bounce*.3*a+vec3(.95,.93,1.)*sky*.27*a);
 c+=al*al*vec3(1.,.72,.62)*.22*(1.-s)*(1.-a*.5);               // light bleeding through the biscuit
 float sp=pow(clamp(dot(n,h),0.,1.),pw)*gloss*s;
 vec3 rf=reflect(rd,n); float win=smoothstep(.30,.36,rf.x)*smoothstep(.72,.66,rf.x)*smoothstep(-.62,-.5,rf.z)*smoothstep(.02,-.1,rf.z);
 if(uLook>.5&&uKind<.5) { sp+=win*.35; if(uLook>1.5){ float glow=clamp(dot(n,normalize(vec3(-.5,.25,.6))),0.,1.); c=mix(c,al*1.5,.35*glow);} }
 float fr=pow(1.-clamp(dot(n,v),0.,1.),3.);
 c+=WARM*sp+vec3(.86,.78,1.)*fr*(uLook>.5?.3:.16)*a;
 o=vec4(tone(c*.93),1.);
}`;
// part: 0 far wall of the jar, 1 near wall, 2 its lid
const JAR = COMMON + `
uniform vec2 uSize; uniform float uPart; const float CP=.985,SP=.174;
float R;
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float glass(vec3 p){float r=length(p.xz);
 float b=ext(r-R,p.y-.76,.76,.2), k=ext(r-R*.8,p.y-1.55,.16,.04), l=length(vec2(r-R*.82,p.y-1.70))-.05; return min(smin(b,k,.12),l);}
float lid(vec3 p){float r=length(p.xz);
 float a=ext(r-R*.88,p.y-1.76,.07,.05), c=ext(r-R*.7+.12*(p.y-1.8),p.y-1.85,.07,.05), k=length((p-vec3(0,2.0,0))*vec3(1.,1.08,1.))-.105; return min(smin(a,c,.05),smin(k,length(vec2(r,p.y-1.92))-.07,.05));}
float map(vec3 p){return uPart>1.5?lid(p):glass(p);}
vec3 nrm(vec3 p){vec2 e=vec2(.004,0);return normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx)));}
void main(){
 float asp=uSize.x/uSize.y; R=asp*1.06; 
 vec3 rd=vec3(0,-SP,-CP), up=vec3(0,CP,-SP);
 vec3 p0=vec3(uv.x*asp*1.12,1.06,0)+up*(uv.y*1.12)-rd*3.; float sg=1.; vec3 dir=rd;
 if(uPart<.5){p0+=rd*6.;dir=-rd;}
 float t=0.;bool hit=false;vec3 p;
 for(int i=0;i<90;i++){p=p0+dir*t;float h=map(p);if(h<.0015){hit=true;break;}t+=h*.9;if(t>6.)break;}
 if(!hit){o=vec4(0);return;}
 vec3 n=nrm(p); float f=1.-abs(dot(n,rd));
 if(uPart>1.5){
  vec3 K=normalize(vec3(.55,.7,.6)); float d=clamp(dot(n,K)*.6+.4,0.,1.); vec3 al=vec3(.93,.62,.66);
  float gilt=smoothstep(.03,.015,abs(p.y-1.715))+smoothstep(.02,.01,abs(p.y-1.92)); al=mix(al,vec3(.9,.6,.24),clamp(gilt,0.,1.));
  vec3 c=al*(WARM*d+LILAC*.32*clamp(dot(n,vec3(-.7,.1,.6))*.5+.5,0.,1.)); c+=pow(clamp(dot(n,normalize(K-rd)),0.,1.),50.)*.9+pow(f,3.)*.2; o=vec4(tone(c),1.);return; }
 vec3 rf=reflect(rd,n);
 if(uPart<.5){ float a=.10+.42*pow(f,2.2); o=vec4(vec3(.62,.62,.84)*a,a); return; }
 float strip=smoothstep(.50,.56,rf.x)*smoothstep(.90,.82,rf.x)*smoothstep(-.45,-.2,rf.y+.3)*smoothstep(.55,.3,abs(p.y-.8));
 float pane=1.-smoothstep(.035,.02,abs(p.y-.86));                 // the bar of the hall window, seen in the glass
 float left=smoothstep(-.93,-.88,rf.x)*smoothstep(-.70,-.78,rf.x)*smoothstep(.72,.5,abs(p.y-.72));
 float rim=pow(f,2.6);
 float spec=pow(clamp(dot(n,normalize(vec3(.5,.72,.7))),0.,1.),60.);
 float a=clamp(.05+strip*pane*.62+left*.34+rim*.5+spec*.8,0.,.94);
 vec3 c=mix(vec3(.80,.78,.95),vec3(1.,.985,.97),clamp(strip+left+spec+smoothstep(.96,1.,f)*.6,0.,1.));
 o=vec4(c*a,a);
}`;

function program(name, frag) {
  if (progs[name]) return progs[name];
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(name + ': ' + gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  return (progs[name] = { p, u: n => gl.getUniformLocation(p, n) });
}
function start() {
  if (gl || dead) return !dead;
  try {
    glc = document.createElement('canvas'); glc.width = glc.height = 64;
    gl = glc.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
    if (!gl) throw new Error('no webgl2');
    glc.addEventListener('webglcontextlost', () => { if (gl) { gl = null; lost = dead = true; } });
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    program('pill', PILL); program('jar', JAR); lost = false;
  } catch (e) { dead = true; gl = null; console.warn('pills are drawn, not rendered:', e.message); }
  return !dead;
}
export const canBake = () => start();

/* ---------- outlines as distance fields ---------- */
const scratch = (() => { let c; return () => { if (!c) { c = document.createElement('canvas'); c.width = c.height = N; } const g = c.getContext('2d', { willReadFrequently: true }); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, N, N); return g; }; })();
// Exact distance to the nearest set cell, along one line (Felzenszwalb and Huttenlocher).
function line(f, out, off, step, v, z) {
  let k = 0; v[0] = 0; z[0] = -1e9; z[1] = 1e9;
  for (let q = 1; q < N; q++) {
    let s;
    do { const r = v[k]; s = (f[off + q * step] + q * q - f[off + r * step] - r * r) / (2 * q - 2 * r); } while (s <= z[k] && --k > -1);
    k++; v[k] = q; z[k] = s; z[k + 1] = 1e9;
  }
  k = 0;
  for (let q = 0; q < N; q++) { while (z[k + 1] < q) k++; const r = v[k]; out[q] = (q - r) * (q - r) + f[off + r * step]; }
}
function spread(f) {
  const v = new Int16Array(N), z = new Float32Array(N + 1), o = new Float32Array(N);
  for (let x = 0; x < N; x++) { line(f, o, x, N, v, z); for (let y = 0; y < N; y++) f[y * N + x] = o[y]; }
  for (let y = 0; y < N; y++) { line(f, o, y * N, 1, v, z); f.set(o, y * N); }
}
// Signed distance in world units, below zero inside, softened a little so nothing looks stepped.
function field(g, soft) {
  const px = g.getImageData(0, 0, N, N).data, a = new Float32Array(N * N), b = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) { const on = px[i * 4 + 3] > 127; a[i] = on ? 0 : 1e6; b[i] = on ? 1e6 : 0; }
  spread(a); spread(b);
  let d = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) d[i] = (Math.sqrt(Math.min(a[i], 1e5)) - Math.sqrt(Math.min(b[i], 1e5))) * 2 * SPAN / N;
  for (let n = 0; n < soft; n++) {
    const e = d.slice();
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const i = y * N + x; e[i] = (d[i] * 4 + (d[i - 1] + d[i + 1] + d[i - N] + d[i + N]) * 2 + d[i - N - 1] + d[i - N + 1] + d[i + N - 1] + d[i + N + 1]) / 16; }
    d = e;
  }
  return d;
}
// The same field smoothed far more: what the dome of a pill follows, so no crease runs down its middle.
function rounded(d) {
  let a = d.slice(); const R = 13, w = 2 * R + 1;
  for (let n = 0; n < 2; n++) for (const [s, t] of [[1, N], [N, 1]]) {
    const b = new Float32Array(N * N);
    for (let l = 0; l < N; l++) { let sum = 0; const at = i => a[l * t + Math.max(0, Math.min(N - 1, i)) * s]; for (let i = -R; i <= R; i++) sum += at(i); for (let i = 0; i < N; i++) { b[l * t + i * s] = sum / w; sum += at(i + R + 1) - at(i - R); } }
    a = b;
  }
  d.wide = a; return d;
}
const unit = N / (2 * SPAN) / 50; // one unit of the 100-box, in texture pixels
const seat = g => g.setTransform(unit, 0, 0, unit / COS, N / 2 - 50 * unit, N / 2 - 43 * unit / COS); // seen from above, so stretched away from us
const picture = svg => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'data:image/svg+xml,' + encodeURIComponent(svg); });
const wrap = body => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-20 -20 140 140" width="560" height="560">${body}</svg>`;
const fields = new Map();
const keep = (key, make) => { if (!fields.has(key)) fields.set(key, make()); return fields.get(key); };
const shapeField = shape => keep('s' + shape, async () => { const im = await picture(wrap(formArt(shape, 'fill="#000" stroke="#000" stroke-width="15" stroke-linejoin="round"'))), g = scratch(); seat(g); g.drawImage(im, -20, -20, 140, 140); return rounded(field(g, 2)); });
const letterField = (cls, dy) => keep('l' + cls, async () => { const g = scratch(); seat(g); g.font = '700 40px Fraunces, Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(cls, 50, 57 + dy); return field(g, 1); });
const icing = s => keep('i' + s, async () => {
  const im = await picture(wrap(specialArt(s, false))), g = scratch(); seat(g); g.drawImage(im, -20, -20, 140, 140);
  const art = document.createElement('canvas'); art.width = art.height = N; art.getContext('2d').drawImage(g.canvas, 0, 0);
  return { d: field(g, 1), art };
});
function texture(slot, set) {
  const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + slot); gl.bindTexture(gl.TEXTURE_2D, t); set();
  for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
  for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
  return t;
}
// Draws the current program at twice the size and copies it down, which is the smoothing.
function shoot(w, h) {
  glc.width = w * 2; glc.height = h * 2; gl.viewport(0, 0, w * 2, h * 2); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(glc, 0, 0, w, h);
  return c;
}
const LOOK = { macaron: 0, glaze: 1, gel: 2 };
const PARCEL = { macaron: ['#EBD8CC', '#D9BDB4', '#D8708A'], glaze: ['#E7CBA9', '#D6B48E', '#8E6F92'], gel: ['#D9DEEC', '#BEC6DB', '#4FA58C'] };
// A pill (or a tied parcel, cls null) as a canvas px wide. special: as in sugar.js.
async function render(cls, shape, special, look, px) {
  const parcel = cls === null, ic = !parcel && special ? await icing(special) : null;
  const d = parcel ? null : await shapeField(shape), l = parcel || special ? null : await letterField(cls, formArt(shape));
  if (dead) return null;
  const data = new Float32Array(N * N * 4);
  for (let i = 0; i < N * N; i++) { data[i * 4] = d ? d[i] : 1; data[i * 4 + 1] = l ? l[i] : 1; data[i * 4 + 2] = ic ? ic.d[i] : 1; data[i * 4 + 3] = d ? d.wide[i] : 1; }
  const { p, u } = program('pill', PILL); gl.useProgram(p);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  const a = texture(0, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, N, N, 0, gl.RGBA, gl.FLOAT, data));
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const b = texture(1, () => (ic ? gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ic.art) : gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))));
  gl.uniform1i(u('uShape'), 0); gl.uniform1i(u('uArt'), 1);
  const c = SHELL[cls], q = PARCEL[look] || PARCEL.macaron, deep = look === 'gel';
  gl.uniform3fv(u('uShell'), rgb(parcel ? q[0] : deep ? DEEP[cls] : c.shell)); gl.uniform3fv(u('uFill'), rgb(parcel ? q[1] : c.fill));
  gl.uniform3fv(u('uDark'), rgb(parcel ? '#000000' : c.dark)); gl.uniform3fv(u('uTie'), rgb(q[2]));
  gl.uniform1f(u('uLook'), LOOK[look] || 0); gl.uniform1f(u('uKind'), parcel ? 1 : 0); gl.uniform1f(u('uGold'), special ? 1 : 0); gl.uniform1f(u('uIcing'), ic ? 1 : 0);
  const out = shoot(px, px); gl.deleteTexture(a); gl.deleteTexture(b);
  return out;
}
// One at a time, a breath between them, so opening the shelf never holds the page.
let line1 = Promise.resolve();
const done = new Map();
export function bakePill(cls, shape, special, look, px) {
  const key = [cls, special || '', look, px].join('|');
  if (!done.has(key)) { const job = line1.then(() => new Promise(r => setTimeout(r, 0))).then(() => render(cls, shape, special, look, px)); line1 = job.catch(() => {}); done.set(key, job.catch(() => null)); }
  return done.get(key);
}
// Letters are pressed in the game's own face: once it has arrived, start again.
export function forgetPills() { done.clear(); for (const k of [...fields.keys()]) if (k[0] === 'l') fields.delete(k); }
// The phone took the painted pictures back (ui/wake.js): everything kept on a canvas is made again, on a new one if need be.
export function wakePills() { if (lost) { dead = false; gl = null; progs = {}; } done.clear(); jars.clear(); for (const k of [...fields.keys()]) if (k[0] === 'i') fields.delete(k); }
// The jar an order is filled into: its far wall, near wall and lid, all the same size.
const jars = new Map();
export function bakeJar(w, h) {
  if (!start()) return null;
  const key = w + 'x' + h;
  if (!jars.has(key)) {
    const { p, u } = program('jar', JAR), parts = [0, 1, 2].map(n => { gl.useProgram(p); gl.uniform2f(u('uSize'), w, h); gl.uniform1f(u('uPart'), n); return shoot(w, h); });
    jars.set(key, { back: parts[0], front: parts[1], lid: parts[2] });
  }
  return jars.get(key);
}
