import{a as V}from"./chunk-76AQQIQW.js";import{$ as Z,Da as oe,N as X,O as C,P as J,Q as p,T as v,aa as ee,ca as N,fa as _,ga as te,j as g,oa as H,q as K,r as Q,xa as re}from"./chunk-GBXXCBZ7.js";import"./chunk-WOT6VMZA.js";var f=(a,c,T)=>new p(a,c,T).normalize(),q=[f(.55,.7,.58),f(.05,1,.1),f(-.75,.55,.45),f(.15,.25,1),f(.95,.25,-.1),f(-.95,.1,-.25),f(.45,.45,-.85),f(-.35,.5,-.85)],O=2048,u=512,P=1.45,ae=new p(0,1.02,0),$=3.4,h=1024,B=`
uniform highp sampler2D rtLamp, rtRoom; uniform mat4 rtTo[8]; uniform vec3 rtFrom[8];
float rtOpen( highp sampler2D map, vec2 uv, float z, vec2 size ) {      // is it lit there: four neighbours, blended
  vec2 q = uv * size - 0.5, k = floor( q ), f = q - k; ivec2 i = ivec2( k );
  vec4 d = vec4( texelFetch( map, i, 0 ).r, texelFetch( map, i + ivec2( 1, 0 ), 0 ).r, texelFetch( map, i + ivec2( 0, 1 ), 0 ).r, texelFetch( map, i + ivec2( 1, 1 ), 0 ).r );
  d = step( vec4( z ), d ); return mix( mix( d.x, d.y, f.x ), mix( d.z, d.w, f.x ), f.y );
}
vec2 rtDisc( int i, float n, float turn ) { float a = float( i ) * 2.39996 + turn; return sqrt( ( float( i ) + 0.5 ) / n ) * vec2( cos( a ), sin( a ) ); }
// the lamp: first how far away what stands between is, then as wide an edge as a lamp of that size throws from there
float rtLampSees( vec3 p, vec3 n, float turn ) {
  float slope = 1.0 - clamp( dot( n, rtFrom[0] ), 0.0, 1.0 ); vec3 q = ( rtTo[0] * vec4( p + n * ( 0.004 + 0.006 * slope ), 1.0 ) ).xyz; float z = q.z - 0.0009, far = 0.0, hit = 0.0;
  for ( int i = 0; i < 8; i ++ ) { float d = texture2D( rtLamp, q.xy + rtDisc( i, 8.0, turn ) * 0.011 ).r; if ( d < z ) { far += z - d; hit += 1.0; } }
  if ( hit < 0.5 ) return 1.0;
  float wide = clamp( far / hit * ${$.toFixed(2)} * 0.055, 0.0022, 0.018 ), s = 0.0; z -= wide * 0.12;
  for ( int i = 0; i < 32; i ++ ) s += rtOpen( rtLamp, q.xy + rtDisc( i, 32.0, turn ) * wide, z, vec2( ${O}.0 ) );
  return s / 32.0;
}
float rtRoomSees( int k, vec3 p, vec3 n, float turn ) {
  vec3 q = ( rtTo[k] * vec4( p + n * 0.010, 1.0 ) ).xyz; float s = 0.0; vec2 at = vec2( mod( float( k ), 4.0 ), float( k / 4 ) );
  for ( int i = 0; i < 9; i ++ ) s += rtOpen( rtRoom, ( clamp( q.xy + rtDisc( i, 9.0, turn ) * 0.010, 0.004, 0.996 ) + at ) * vec2( 0.25, 0.5 ), q.z - 0.0028, vec2( ${u*4}.0, ${u*2}.0 ) );
  return s / 9.0;
}`,ue=`
uniform highp sampler2D rtRest; uniform mat4 rtHer; varying vec3 vRtP; varying vec4 vRtA, vRtB;`,he=`
  vRtP = ( rtHer * modelMatrix * vec4( transformed, 1.0 ) ).xyz;
  { ivec2 at = ivec2( gl_VertexID % ${h}, gl_VertexID / ${h} * 2 ); vRtA = texelFetch( rtRest, at, 0 ); vRtB = texelFetch( rtRest, at + ivec2( 0, 1 ), 0 ); }`,we=`
uniform float rtOn; uniform vec3 rtFace; uniform mat4 rtHer; uniform vec4 rtMix; varying vec3 vRtP; varying vec4 vRtA, vRtB;
${B}
float rtSeen[8]; vec3 rtN; float rtShade, rtCrease, rtMore;      // what this point found out; the soft light and the shine below read it
void rtAsk( vec3 n ) {
  rtShade = rtCrease = rtMore = 0.0; for ( int i = 0; i < 8; i ++ ) rtSeen[i] = 1.0;
  if ( rtOn < 0.01 ) return;
  rtN = normalize( mat3( rtHer ) * ( n * mat3( viewMatrix ) ) );
  float turn = 6.2832 * fract( 52.9829 * fract( dot( gl_FragCoord.xy, vec2( 0.06711, 0.00584 ) ) ) );
  float was[8] = float[8]( vRtA.x, vRtA.y, vRtA.z, vRtA.w, vRtB.x, vRtB.y, vRtB.z, vRtB.w );
  float face = dot( rtN, rtFrom[0] ); rtSeen[0] = face > -0.15 ? rtLampSees( vRtP, rtN, turn ) : 0.0;
  float d = was[0] - rtSeen[0], lit = smoothstep( -0.05, 0.40, face ); rtShade = lit * smoothstep( 0.10, 1.0, d ); rtMore = lit * smoothstep( 0.25, 1.0, - d );
  float sum = 0.0, all = 0.001;
  for ( int i = 1; i < 8; i ++ ) { float w = max( dot( rtN, rtFrom[i] ) + 0.15, 0.0 ); if ( w > 0.0 ) { rtSeen[i] = rtRoomSees( i, vRtP, rtN, turn ); sum += w * clamp( was[i] - rtSeen[i], -0.4, 1.0 ); all += w; } }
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
  for ( int i = 0; i < 8; i ++ ) { float w = max( dot( h, rtFrom[i] ), 0.0 ); w *= w; w *= w; s += w * rtSeen[i]; all += w; }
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
}`;function ge(a,c,T,ne){if(!a.capabilities.isWebGL2||a.capabilities.maxTextures<16)return null;let I=(r,e)=>{let t=new te(r,e,K);t.format=Q,t.minFilter=t.magFilter=g;let s=new C(r,e,{depthTexture:t,stencilBuffer:!0,generateMipmaps:!1,minFilter:g,magFilter:g});return s.texture.colorSpace=a.outputColorSpace,s.isXRRenderTarget=!0,s.scissorTest=!0,s},k=I(O,O),A=I(u*4,u*2),M=new H(new Uint8Array([255,255,255,255]),1,1),D=new H(new Uint8Array(8),1,2);M.needsUpdate=D.needsUpdate=!0;let o={rtLamp:{value:M},rtRoom:{value:M},rtOn:{value:0},rtFace:{value:new p(0,1.56,.1)},rtHer:{value:new v},rtFrom:{value:q},rtTo:{value:q.map(()=>new v)},rtMix:{value:new X(.8,.78,.16,.55)}},U=q.map(r=>{let e=new _(-P,P,P,-P,.05,.05+$);return e.position.copy(ae).addScaledVector(r,$/2+.05),e.up.set(0,Math.abs(r.y)>.95?0:1,Math.abs(r.y)>.95?1:0),e.lookAt(ae),e.updateMatrix(),e.own=e.matrix.clone(),e.matrixAutoUpdate=e.matrixWorldAutoUpdate=!1,e}),ie=new v().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);U.forEach((r,e)=>o.rtTo.value[e].copy(ie).multiply(r.projectionMatrix).multiply(new v().copy(r.own).invert()));let b=new v,E=new p,G=new J,se=new p,le=new p(1,1,1),ce=r=>r.isMesh&&[].concat(r.material).some(e=>e.transparent||!e.depthWrite),S=new Set,w=[],z=[],me=0,L=!1,R=[];function Y(r){let e=z.filter(n=>n.visible),t=a.getRenderTarget(),s=o.rtOn.value;for(let n of e)n.visible=!1;o.rtLamp.value=o.rtRoom.value=M,o.rtOn.value=0;for(let n of r){let y=n?A:k,l=U[n],m=n?u:O,d=n?n%4*u:0,F=n?Math.floor(n/4)*u:0;l.matrixWorld.multiplyMatrices(b,l.own),l.matrixWorldInverse.copy(l.matrixWorld).invert(),y.viewport.set(d,F,m,m),y.scissor.set(d,F,m,m),a.setRenderTarget(y),a.render(c,l)}a.setRenderTarget(t);for(let n of e)n.visible=!0;o.rtLamp.value=k.depthTexture,o.rtRoom.value=A.depthTexture,o.rtOn.value=s}let j=()=>{c.updateWorldMatrix(!0,!1),c.matrixWorld.decompose(E,G,se),b.compose(E,G,le),o.rtHer.value.copy(b).invert()},x=new N({depthTest:!1,depthWrite:!1,uniforms:{...o,atRest:{value:new v},rows:{value:1},second:{value:0}},vertexShader:`uniform mat4 atRest; uniform float rows, second; varying vec3 vP, vN;
void main() { float i = float( gl_VertexID ), y = floor( i / ${h}.0 ), x = i - y * ${h}.0; vP = ( atRest * vec4( position, 1.0 ) ).xyz; vN = mat3( atRest ) * normal; gl_PointSize = 1.0; gl_Position = vec4( ( x + 0.5 ) / ${h}.0 * 2.0 - 1.0, ( y * 2.0 + second + 0.5 ) / rows * 2.0 - 1.0, 0.0, 1.0 ); }`,fragmentShader:`uniform float second; varying vec3 vP, vN; ${B}
void main() { vec3 n = normalize( vN ); gl_FragColor = second < 0.5 ? vec4( rtLampSees( vP, n, 0.0 ), rtRoomSees( 1, vP, n, 0.0 ), rtRoomSees( 2, vP, n, 0.0 ), rtRoomSees( 3, vP, n, 0.0 ) ) : vec4( rtRoomSees( 4, vP, n, 0.0 ), rtRoomSees( 5, vP, n, 0.0 ), rtRoomSees( 6, vP, n, 0.0 ), rtRoomSees( 7, vP, n, 0.0 ) ); }`}),ve=new _,fe=new v;function de(){for(let t of R)t.dispose();R=[];let r=a.getRenderTarget(),e=a.autoClear;for(let t of w){let s=t.geometry,n=s.attributes.position.count,y=2*Math.ceil(n/h),l=new C(h,y,{depthBuffer:!1,minFilter:g,magFilter:g,generateMipmaps:!1});R.push(l);let m=x.uniforms.atRest.value;t.isSkinnedMesh?m.copy(t.skeleton.bones[0].matrixWorld).multiply(t.skeleton.boneInverses[0]).multiply(t.bindMatrix):m.copy(t.matrixWorld),m.premultiply(fe.copy(b).invert());let d=new Z;d.setAttribute("position",s.attributes.position),d.setAttribute("normal",s.attributes.normal),d.setDrawRange(0,n);let F=new re(d,x);F.frustumCulled=!1,x.uniforms.rows.value=y,a.setRenderTarget(l),a.autoClear=!1;for(let W of[0,1])x.uniforms.second.value=W,x.uniformsNeedUpdate=!0,a.render(F,ve);for(let W of[].concat(t.material))W.userData.rest.value=l.texture}a.autoClear=e,a.setRenderTarget(r)}let i=new ee(new oe(1,48),new N({transparent:!0,depthWrite:!1,uniforms:{...o,dark:{value:.72}},vertexShader:"uniform mat4 rtHer; varying vec3 vP; varying vec2 vF; void main() { vF = position.xy; vec4 w = modelMatrix * vec4( position, 1.0 ); vP = ( rtHer * w ).xyz; gl_Position = projectionMatrix * viewMatrix * w; }",fragmentShader:`uniform float dark; varying vec3 vP; varying vec2 vF; ${B}
void main() { vec3 n = vec3( 0.0, 1.0, 0.0 ); float turn = 6.2832 * fract( 52.9829 * fract( dot( gl_FragCoord.xy, vec2( 0.06711, 0.00584 ) ) ) ), s = 0.0, all = 0.0;
  for ( int i = 1; i < 8; i ++ ) { float w = rtFrom[i].y; w = w > 0.3 ? w * w * w : 0.0; if ( w == 0.0 ) continue; s += w * ( 1.0 - rtRoomSees( i, vP, n, turn ) ); all += w; }
  float a = 0.62 * s / all + 0.38 * ( 1.0 - rtLampSees( vP, n, turn ) ); gl_FragColor = vec4( vec3( 0.16, 0.12, 0.15 ), a * dark * smoothstep( 0.95, 0.10, length( vF ) ) );
  #include <colorspace_fragment>
}`}));i.rotation.x=-Math.PI/2,i.position.y=-.012,i.renderOrder=-2,i.visible=!1,i.frustumCulled=!1;let pe={uniforms:o,wear(r){w=[],z=[],c.traverse(e=>{ce(e)?z.push(e):e.isMesh&&e.geometry.attributes.normal&&[].concat(e.material).every(t=>t.userData.soft)&&w.push(e)});for(let e of w)for(let t of[].concat(e.material))t.userData.rest||(t.userData.rest={value:D},t.defines={...t.defines,OCHA_RAYS:1},t.needsUpdate=!0,S.add(t),t.addEventListener("dispose",()=>S.delete(t)));r(),c.updateMatrixWorld(!0),j(),Y([0,1,2,3,4,5,6,7]),de(),L=!0,i.parent||ne.add(i)},before(r,e,t,s=!1){o.rtOn.value=r&&w.length?1:0,i.visible=!!o.rtOn.value&&e,T.visible=e&&!i.visible,o.rtOn.value&&(i.position.set(T.position.x,s?.002:-.012,0),i.position.z=T.position.z,c.updateMatrixWorld(!0),j(),o.rtFace.value.copy(t).applyMatrix4(o.rtHer.value),Y(L?[0,1,2,3,4,5,6,7]:(me^=1)?[0,1,3,5,7]:[0,2,4,6]),L=!1)},end(){for(let r of S){delete r.userData.rest;let{OCHA_RAYS:e,...t}=r.defines;r.defines=t,r.needsUpdate=!0}S.clear();for(let r of R)r.dispose();R=[],w=[],z=[],i.removeFromParent(),i.geometry.dispose(),i.material.dispose(),x.dispose();for(let r of[k,A])r.depthTexture.dispose(),r.dispose();V.on=null},hush(){i.visible=!1}};return V.on={uniforms:o,unknown:D,vert:ue,at:he,frag:we},pe}export{ge as rays};
