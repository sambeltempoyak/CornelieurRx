import{$ as F,I as A,P as _,S as f,Y as d}from"./chunk-OAA2X2UU.js";var L=(t,o,r)=>new f(t,o,r).normalize(),n={amount:{value:1},keyDir:{value:L(.62,.58,.52)},fillDir:{value:L(-.66,-.52,.54)},keyCol:{value:new d(1,.74,.76)},keyCol2:{value:new d(1,.8,.52)},fillCol:{value:new d(.62,.5,1)},fillCol2:{value:new d(.9,.6,.96)},mix:{value:new _(.55,.2,.8,.07)},shade:{value:.14}},D={on:null,trial:!1},T="crx-light";try{localStorage.getItem(T)==="0"&&(n.amount.value=0)}catch{}function P(t){if(t!==void 0){n.amount.value=+t;try{localStorage.setItem(T,t?"1":"0")}catch{}}return n.amount.value>0}var K=`
uniform float olAmount, olShade; uniform vec3 olKeyDir, olFillDir, olKeyCol, olKeyCol2, olFillCol, olFillCol2; uniform vec4 olMix;
varying vec3 vOlN; varying vec2 vOlP;
vec3 olSoft( vec3 a, vec3 b ) { return ( 1.0 - 2.0 * b ) * a * a + 2.0 * b * a; }   // the "soft light" layer blend
vec3 ochaLight( vec3 c ) {
  vec3 n = normalize( vOlN ); if ( ! gl_FrontFacing ) n = -n;
  float k = smoothstep( -0.25, 1.0, dot( n, olKeyDir ) );            // wrapped, so it never cuts a hard line
  float f = smoothstep( -0.10, 1.0, dot( n, olFillDir ) );
  #ifdef OCHA_RAYS
    k *= 1.0 - 0.7 * rtShade;      // where her arm keeps the lamp off, there is no warm light either
  #endif
  float edge = 1.0 - clamp( n.z, 0.0, 1.0 ); edge *= edge * edge;    // surfaces turning away from the player
  // where on the screen this pixel is: 1 at the top right, 0 at the lower left
  float up = clamp( 0.5 + 0.42 * vOlP.y + 0.20 * vOlP.x + 0.22 * n.y, 0.0, 1.0 );
  vec3 keyC = mix( olKeyCol2, olKeyCol, smoothstep( 0.15, 0.85, up ) );
  vec3 fillC = mix( olFillCol, olFillCol2, smoothstep( 0.10, 0.75, up ) );
  float away = ( 1.0 - k ) * f * ( 0.35 + 1.25 * ( 1.0 - up ) * ( 1.0 - up ) );   // the bounce is strongest low and left, and fades as it climbs
  // indirect light shows in the shadows, not on what is already bright: it follows the dark of her own picture
  float dark = 1.0 - smoothstep( 0.18, 0.90, dot( c, vec3( 0.30, 0.59, 0.11 ) ) );
  away = min( away * olMix.z * ( 0.22 + 0.78 * dark ), 1.0 );
  vec3 lit = c * ( 1.0 - olShade * ( 1.0 - k ) * ( 1.0 - 0.5 * f ) );  // a little less light away from the key
  // the bounce as two layers: a light multiply so white cloth takes the colour, then soft light, which bites the mid tones and leaves black and white alone
  lit *= mix( vec3( 1.0 ), fillC, away * 0.30 );
  lit = mix( lit, olSoft( lit, fillC ), away );
  // the key the same way: strongest high and right, fading down her; a light multiply for white cloth, soft light for the mid tones, then a screen layer for the glow
  float near = min( k * ( 0.40 + 1.10 * up * up ) * olMix.x * 1.2, 1.0 );
  lit *= mix( vec3( 1.0 ), keyC, near * 0.50 );
  lit = mix( lit, olSoft( lit, keyC ), near );
  lit = 1.0 - ( 1.0 - lit ) * ( 1.0 - keyC * lit * ( near * k * 0.16 ) );   // screen, by her own tone: lifts without burning out, and black stays black
  lit += keyC * ( edge * near * olMix.y ) * ( 0.06 + c );       // warm edge, top right
  lit += fillC * ( edge * away * olMix.w ) * ( 0.08 + c );            // cool edge, lower left
  return mix( c, lit, olAmount );
}`;function z(t){return t.userData.soft=!0,t.onBeforeCompile=o=>{Object.assign(o.uniforms,{olAmount:n.amount,olShade:n.shade,olKeyDir:n.keyDir,olFillDir:n.fillDir,olKeyCol:n.keyCol,olKeyCol2:n.keyCol2,olFillCol:n.fillCol,olFillCol2:n.fillCol2,olMix:n.mix}),o.vertexShader=o.vertexShader.replace("#include <common>",`#include <common>
varying vec3 vOlN; varying vec2 vOlP;`).replace("#include <project_vertex>",`#include <project_vertex>
  vOlP = gl_Position.xy / gl_Position.w;`).replace("#include <begin_vertex>",`#ifndef USE_SKINNING
  vec3 transformedNormal = normalMatrix * vec3( normal );
#endif
  vOlN = transformedNormal;
#include <begin_vertex>`),o.fragmentShader=o.fragmentShader.replace("#include <common>","#include <common>"+K).replace("#include <opaque_fragment>",`outgoingLight = ochaLight( outgoingLight );
#include <opaque_fragment>`);let r=(D.trial||t.defines&&t.defines.OCHA_RAYS)&&D.on;r&&(Object.assign(o.uniforms,r.uniforms,{rtRest:t.userData.rest}),o.vertexShader=o.vertexShader.replace("#include <common>","#include <common>"+r.vert).replace("#include <project_vertex>","#include <project_vertex>"+r.at),o.fragmentShader=o.fragmentShader.replace("varying vec3 vOlN; varying vec2 vOlP;","varying vec3 vOlN; varying vec2 vOlP;"+r.frag).replace("void main() {",`void main() {
  if ( rtOn < - 0.5 ) { gl_FragColor = vec4( 0.0 ); return; }`).replace("outgoingLight = ochaLight( outgoingLight );",`rtAsk( normalize( vOlN ) * ( gl_FrontFacing ? 1.0 : - 1.0 ) ); outgoingLight = rtLay( outgoingLight );
outgoingLight = ochaLight( outgoingLight );`))},t.customProgramCacheKey=()=>"ocha-light:"+t.name,t}function B(t){if(!t||t.attributes.normal||!t.attributes.position)return;let o=t.attributes.position,r=t.index,h=o.count,a=new Uint32Array(h),w=new Map,s=0;for(let e=0;e<h;e++){let l=o.getX(e)+","+o.getY(e)+","+o.getZ(e),i=w.get(l);i===void 0&&(i=s++,w.set(l,i)),a[e]=i}let c=new Float32Array(s*3),g=new f,u=new f,p=new f,x=r?r.count:h,C=new Set,b=(e,l,i)=>e<l&&e<i?(e*s+l)*s+i:l<i?(l*s+i)*s+e:(i*s+e)*s+l,k=e=>r?[r.getX(e),r.getX(e+1),r.getX(e+2)]:[e,e+1,e+2];for(let e=0;e<x;e+=3){let[l,i,v]=k(e);C.add(b(a[l],a[i],a[v]))}t.computeBoundingBox();let S=t.boundingBox.getCenter(new f);for(let e=0;e<x;e+=3){let l=k(e),[i,v,O]=l;if(g.fromBufferAttribute(o,i),u.fromBufferAttribute(o,v).sub(g),p.fromBufferAttribute(o,O).sub(g),u.cross(p),!(C.has(b(a[i],a[O],a[v]))&&u.x*(g.x-S.x)+u.z*(g.z-S.z)<0))for(let N of l){let y=a[N]*3;c[y]+=u.x,c[y+1]+=u.y,c[y+2]+=u.z}}let m=new Int8Array(h*4);for(let e=0;e<h;e++){let l=a[e]*3,i=Math.hypot(c[l],c[l+1],c[l+2])||1;m[e*4]=Math.round(c[l]/i*127),m[e*4+1]=Math.round(c[l+1]/i*127),m[e*4+2]=Math.round(c[l+2]/i*127)}t.setAttribute("normal",new F(m,4,!0).setUsage(A))}export{D as a,P as b,z as c,B as d};
