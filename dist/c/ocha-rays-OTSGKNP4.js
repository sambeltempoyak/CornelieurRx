import{a as T}from"./chunk-I7PJDRQ2.js";import{Fa as ue,H as ce,P as me,Q as N,R as fe,S as w,V as v,ba as _,ca as de,ea as B,ha as H,ia as E,j as g,m as ne,p as ie,qa as V,r as se,s as le,za as q}from"./chunk-OAA2X2UU.js";import"./chunk-WOT6VMZA.js";var p=(s,u,F)=>new w(s,u,F).normalize(),U=[p(.55,.7,.58),p(.05,1,.1),p(-.75,.55,.45),p(.15,.25,1),p(.95,.25,-.1),p(-.95,.1,-.25),p(.45,.45,-.85),p(-.35,.5,-.85)],I=2048,b=512,C=1.45,ve=new w(0,1.02,0),$=3.4,x=1024,G=`
uniform highp sampler2D rtLamp; uniform highp sampler2DShadow rtRoom; uniform mat4 rtTo[8]; uniform vec3 rtFrom[8];
vec2 rtDisc( int i, float n, float turn ) { float a = float( i ) * 2.39996 + turn; return sqrt( ( float( i ) + 0.5 ) / n ) * vec2( cos( a ), sin( a ) ); }
// the lamp: first how far away what stands between is, then as wide an edge as a lamp of that size throws from there
float rtLampSees( vec3 p, vec3 n, float turn ) {
  float slope = 1.0 - clamp( dot( n, rtFrom[0] ), 0.0, 1.0 ); vec3 q = ( rtTo[0] * vec4( p + n * ( 0.004 + 0.006 * slope ), 1.0 ) ).xyz; float z = q.z - 0.0009, far = 0.0, hit = 0.0;
  for ( int i = 0; i < 8; i ++ ) { float d = textureLod( rtLamp, q.xy + rtDisc( i, 8.0, turn ) * 0.011, 0.0 ).r;      // Lod: a plain look in a loop makes Windows write the loop out, and that takes seconds
    if ( d < z ) { far += z - d; hit += 1.0; } }
  if ( hit < 0.5 ) return 1.0; if ( hit > 7.5 ) return 0.0;
  float wide = clamp( far / hit * ${$.toFixed(2)} * 0.055, 0.0022, 0.018 ), s = 0.0; z -= wide * 0.12;
  for ( int i = 0; i < 20; i ++ ) s += step( z, textureLod( rtLamp, q.xy + rtDisc( i, 20.0, turn ) * wide, 0.0 ).r );
  return s / 20.0;
}
float rtRoomSees( int k, vec3 p, vec3 n, float turn ) {
  vec3 q = ( rtTo[k] * vec4( p + n * 0.010, 1.0 ) ).xyz; float s = 0.0; vec2 at = vec2( mod( float( k ), 4.0 ), float( k / 4 ) );
  for ( int i = 0; i < 5; i ++ ) s += textureLod( rtRoom, vec3( ( clamp( q.xy + rtDisc( i, 5.0, turn ) * 0.010, 0.004, 0.996 ) + at ) * vec2( 0.25, 0.5 ), q.z - 0.0028 ), 0.0 );
  return s / 5.0;
}`,be=`
uniform highp sampler2D rtRest; uniform mat4 rtHer; varying vec3 vRtP; varying vec4 vRtA, vRtB;`,Se=`
  vRtP = ( rtHer * modelMatrix * vec4( transformed, 1.0 ) ).xyz;
  { ivec2 at = ivec2( gl_VertexID % ${x}, gl_VertexID / ${x} * 2 ); vRtA = texelFetch( rtRest, at, 0 ); vRtB = texelFetch( rtRest, at + ivec2( 0, 1 ), 0 ); }`,Re=`
uniform float rtOn; uniform vec3 rtFace; uniform mat4 rtHer; uniform vec4 rtMix; varying vec3 vRtP; varying vec4 vRtA, vRtB;
${G}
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
}`;function ke(s,u,F,Y){if(!s.capabilities.isWebGL2||s.capabilities.maxTextures<16)return null;let K=(e,t)=>{let r=new E(e,t,se);r.format=le,r.minFilter=r.magFilter=g;let a=new N(e,t,{depthTexture:r,stencilBuffer:!0,generateMipmaps:!1,minFilter:g,magFilter:g});return a.texture.colorSpace=s.outputColorSpace,a.isXRRenderTarget=!0,a.scissorTest=!0,a},D=K(I,I),S=K(b*4,b*2),j=e=>(e.compareFunction=ce,e.minFilter=e.magFilter=ne,e),R=j(new E(1,1,ie));j(S.depthTexture),R.needsUpdate=!0;let O=new V(new Uint8Array([255,255,255,255]),1,1),Q=new V(new Uint8Array(8),1,2);O.needsUpdate=Q.needsUpdate=!0;let l={rtLamp:{value:O},rtRoom:{value:R},rtOn:{value:0},rtFace:{value:new w(0,1.56,.1)},rtHer:{value:new v},rtFrom:{value:U},rtTo:{value:U.map(()=>new v)},rtMix:{value:new me(.8,.78,.16,.55)}},X=U.map(e=>{let t=new H(-C,C,C,-C,.05,.05+$);return t.position.copy(ve).addScaledVector(e,$/2+.05),t.up.set(0,Math.abs(e.y)>.95?0:1,Math.abs(e.y)>.95?1:0),t.lookAt(ve),t.updateMatrix(),t.own=t.matrix.clone(),t.matrixAutoUpdate=t.matrixWorldAutoUpdate=!1,t}),pe=new v().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);X.forEach((e,t)=>l.rtTo.value[t].copy(pe).multiply(e.projectionMatrix).multiply(new v().copy(e.own).invert()));let A=new v,J=new w,Z=new fe,he=new w,we=new w(1,1,1),ee=e=>e.isMesh&&[].concat(e.material).some(t=>t.transparent||!t.depthWrite),P=new Set,y=[],k=[],xe=0,te=!1,L=!1,M=[];function re(e){let t=k.filter(n=>n.visible),r=s.getRenderTarget(),a=l.rtOn.value;for(let n of t)n.visible=!1;l.rtLamp.value=O,l.rtRoom.value=R,l.rtOn.value=-1;for(let n of e){let d=n?S:D,m=X[n],i=n?b:I,o=n?n%4*b:0,f=n?Math.floor(n/4)*b:0;m.matrixWorld.multiplyMatrices(A,m.own),m.matrixWorldInverse.copy(m.matrixWorld).invert(),d.viewport.set(o,f,i,i),d.scissor.set(o,f,i,i),s.setRenderTarget(d),s.render(u,m)}s.setRenderTarget(r);for(let n of t)n.visible=!0;l.rtLamp.value=D.depthTexture,l.rtRoom.value=S.depthTexture,l.rtOn.value=a}let oe=()=>{u.updateWorldMatrix(!0,!1),u.matrixWorld.decompose(J,Z,he),A.compose(J,Z,we),l.rtHer.value.copy(A).invert()},h=new B({depthTest:!1,depthWrite:!1,uniforms:{...l,atRest:{value:new v},rows:{value:1},second:{value:0}},vertexShader:`uniform mat4 atRest; uniform float rows, second; varying vec3 vP, vN;
void main() { float i = float( gl_VertexID ), y = floor( i / ${x}.0 ), x = i - y * ${x}.0; vP = ( atRest * vec4( position, 1.0 ) ).xyz; vN = mat3( atRest ) * normal; gl_PointSize = 1.0; gl_Position = vec4( ( x + 0.5 ) / ${x}.0 * 2.0 - 1.0, ( y * 2.0 + second + 0.5 ) / rows * 2.0 - 1.0, 0.0, 1.0 ); }`,fragmentShader:`uniform float second; varying vec3 vP, vN; ${G}
void main() { vec3 n = normalize( vN ); vec4 o = vec4( 0.0 ); int from = second < 0.5 ? 0 : 4;
  for ( int i = 0; i < 4; i ++ ) if ( from + i > 0 ) o += vec4( equal( ivec4( i ), ivec4( 0, 1, 2, 3 ) ) ) * rtRoomSees( from + i, vP, n, 0.0 );
  if ( from == 0 ) o.x = rtLampSees( vP, n, 0.0 ); gl_FragColor = o; }`}),ye=new H,ge=new v;function Te(){for(let r of M)r.dispose();M=[];let e=s.getRenderTarget(),t=s.autoClear;for(let r of y){let a=r.geometry,n=a.attributes.position.count,d=2*Math.ceil(n/x),m=new N(x,d,{depthBuffer:!1,minFilter:g,magFilter:g,generateMipmaps:!1});M.push(m);let i=h.uniforms.atRest.value;r.isSkinnedMesh?i.copy(r.skeleton.bones[0].matrixWorld).multiply(r.skeleton.boneInverses[0]).multiply(r.bindMatrix):i.copy(r.matrixWorld),i.premultiply(ge.copy(A).invert());let o=new _;o.setAttribute("position",a.attributes.position),o.setAttribute("normal",a.attributes.normal),o.setDrawRange(0,n);let f=new q(o,h);f.frustumCulled=!1,h.uniforms.rows.value=d,s.setRenderTarget(m),s.autoClear=!1;for(let W of[0,1])h.uniforms.second.value=W,h.uniformsNeedUpdate=!0,s.render(f,ye);for(let W of[].concat(r.material))W.userData.rest.value=m.texture}s.autoClear=t,s.setRenderTarget(e)}let c=new de(new ue(1,48),new B({transparent:!0,depthWrite:!1,uniforms:{...l,dark:{value:.72}},vertexShader:"uniform mat4 rtHer; varying vec3 vP; varying vec2 vF; void main() { vF = position.xy; vec4 w = modelMatrix * vec4( position, 1.0 ); vP = ( rtHer * w ).xyz; gl_Position = projectionMatrix * viewMatrix * w; }",fragmentShader:`uniform float dark; varying vec3 vP; varying vec2 vF; ${G}
void main() { vec3 n = vec3( 0.0, 1.0, 0.0 ); float turn = 6.2832 * fract( 52.9829 * fract( dot( gl_FragCoord.xy, vec2( 0.06711, 0.00584 ) ) ) ), s = 0.0, all = 0.0;
  for ( int i = 1; i < 8; i ++ ) { float w = rtFrom[i].y; w = w > 0.3 ? w * w * w : 0.0; if ( w == 0.0 ) continue; s += w * ( 1.0 - rtRoomSees( i, vP, n, turn ) ); all += w; }
  float a = 0.62 * s / all + 0.38 * ( 1.0 - rtLampSees( vP, n, turn ) ); gl_FragColor = vec4( vec3( 0.16, 0.12, 0.15 ), a * dark * smoothstep( 0.95, 0.10, length( vF ) ) );
  #include <colorspace_fragment>
}`}));c.rotation.x=-Math.PI/2,c.position.y=-.012,c.renderOrder=-2,c.visible=!1,c.frustumCulled=!1;let ae=e=>e.isMesh&&!ee(e)&&e.geometry.attributes.normal&&[].concat(e.material).every(t=>t.userData.soft&&!/Teeth|Gums|[Ee]ye/.test(t.name)),z=[],Fe={uniforms:l,async ready(e,t){let r=[],a=new Set,n=[];for(let i of e)i.traverse(o=>{ae(o)&&!o.material.userData.rest&&!a.has(o.material)&&(a.add(o.material),r.push(o))});let d=i=>{for(let o of s.compile(i,t,Y))n.push(o)};c.parent||(d(c),d(new q(new _,h)));for(let i of r){let o=i.material,f=new o.constructor().copy(o);f.onBeforeCompile=o.onBeforeCompile,f.customProgramCacheKey=o.customProgramCacheKey,f.defines={...o.defines,OCHA_RAYS:1},z.push(f),i.material=f,T.trial=!0;try{d(i)}finally{i.material=o,T.trial=!1}}let m=performance.now()+15e3;for(;performance.now()<m&&n.some(i=>{let o=s.properties.get(i).currentProgram;return o&&!o.isReady()});)await new Promise(i=>setTimeout(i,40))},wear(e){y=[],k=[],u.traverse(r=>{ee(r)?k.push(r):ae(r)&&y.push(r)});for(let r of y)for(let a of[].concat(r.material))a.userData.rest||(a.userData.rest={value:Q},a.defines={...a.defines,OCHA_RAYS:1},a.needsUpdate=!0,P.add(a),a.addEventListener("dispose",()=>P.delete(a)));e(),u.updateMatrixWorld(!0),oe(),re([0,1,2,3,4,5,6,7]),Te(),L=!0,c.parent||Y.add(c);let t=z;z=[],setTimeout(()=>t.forEach(r=>r.dispose()),3e3)},before(e,t,r,a=!1,n=!1){l.rtOn.value=e&&y.length?1:0,c.visible=!!l.rtOn.value&&t,F.visible=t&&!c.visible,l.rtOn.value&&(c.position.set(F.position.x,a?.002:-.012,0),c.position.z=F.position.z,!(n&&!L&&(te=!te))&&(u.updateMatrixWorld(!0),oe(),l.rtFace.value.copy(r).applyMatrix4(l.rtHer.value),re(L?[0,1,2,3,4,5,6,7]:(xe^=1)?[0,1,3,5,7]:[0,2,4,6]),L=!1))},end(){for(let e of P){delete e.userData.rest;let{OCHA_RAYS:t,...r}=e.defines;e.defines=r,e.needsUpdate=!0}P.clear();for(let e of M)e.dispose();M=[],y=[],k=[],c.removeFromParent(),c.geometry.dispose(),c.material.dispose(),h.dispose();for(let e of[D,S])e.depthTexture.dispose(),e.dispose();R.dispose(),z.forEach(e=>e.dispose()),T.on===Me&&(T.on=null)},hush(){c.visible=!1}},Me=T.on={uniforms:l,vert:be,at:Se,frag:Re};return Fe}export{ke as rays};
