// node tools/jog/pieces.cjs [address of the served repo] [names]: paints the jog's big foreground pieces (books, bench, table, foxgloves, the planter for her healing plants) from
// tools/jog/fore3d.js, each once, side-on (front face flat to us, its top laid back, no edge that runs into the depth) and with its shadow, into assets/jog/*.webp, and prints the measures for PIECES in
// src/ui/promenade.js. Needs playwright. The animals are made by walk.cjs. The game itself draws only the pictures.
const fs=require('fs'),path=require('path');const {chromium}=require('playwright');const at=process.argv[2]||'http://localhost:8080',root=path.join(__dirname,'../..');
const PAGE=`<!doctype html><script type="module">window.ready=1</script>`,STAGE=fs.readFileSync(__dirname+'/fore3d.js','utf8')+'\nexport const BAKE = { THINGS, thing, thingShade, T, EYE, DEPTH, PPM, RISE };\n';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>m.type()==='error'&&console.log(m.text().slice(0,500)));
await p.route('**/tools/jog/bake*',r=>r.fulfill(r.request().url().endsWith('.js')?{contentType:'text/javascript',body:STAGE}:{contentType:'text/html',body:PAGE}));
await p.goto(at+'/tools/jog/bake.html');await p.waitForFunction('window.ready');
const out=await p.evaluate(async only=>{const {BAKE:B}=await import('./bake.js');const T=B.T,V=(x,y,z)=>new T.Vector3(x,y,z);
 const SS=3,PX=200,res={};   // PX: pixels to a metre at the thing's own depth
 const LIST={books:[[0,128]],bench:[[0,122]],pub:[[0,132]],foxglove:[[0,150]],planter:[[0,150]]},BACK=.5;   // BACK: how much of a thing's depth shows as height
 const H={books:.9,bench:.9,pub:.9,foxglove:1.35,planter:1.35};
 const cv=document.createElement('canvas'),R=new T.WebGLRenderer({canvas:cv,alpha:true,antialias:true,stencil:true,preserveDrawingBuffer:true});R.outputColorSpace=T.LinearSRGBColorSpace;R.setClearColor(0,0);
 const U={time:{value:0},scroll:{value:0},wide:{value:3},tint:{value:V(1,1,1)},na:{value:0},sun:{value:1}};
 for(const k in LIST){if(only.length&&!only.includes(k))continue;const g=B.THINGS[k]();LIST[k].forEach(([yaw,dy],i)=>{
  const z=B.DEPTH*Math.min(B.RISE/(B.RISE+dy),1-H[k]*B.PPM/B.RISE),W=5.2,HH=3.4,w=Math.round(W*PX*SS/2)*2,h=Math.round(HH*PX*SS/2)*2; // metres at depth z
  const cam=new T.OrthographicCamera();cam.updateMatrixWorld();const lo=-1.2,hi=2.2;   // straight on: x stays x, y is height plus a share of the depth
  cam.projectionMatrix.set(2/W,0,0,0, 0,2/(hi-lo),-BACK*2/(hi-lo),-(hi+lo)/(hi-lo), 0,0,-.05,0, 0,0,0,1);cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  R.setPixelRatio(1);R.setSize(w,h,false);const sc=new T.Scene();const m=new T.Mesh(g,B.thing(U)),s=new T.Mesh(g,B.thingShade(U));for(const o of [m,s]){o.frustumCulled=false;o.rotation.y=yaw;o.position.set(0,0,0);}s.renderOrder=0;m.renderOrder=1;s.material.uniforms.mid.value=0;sc.add(s,m);R.render(sc,cam);
  const c=document.createElement('canvas');c.width=w/SS;c.height=h/SS;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.filter='brightness(1.2)';x.drawImage(cv,0,0,c.width,c.height);
  const d=x.getImageData(0,0,c.width,c.height).data;let a=1e9,b=1e9,e=0,f=0;for(let Y=0;Y<c.height;Y++)for(let X=0;X<c.width;X++)if(d[(Y*c.width+X)*4+3]>3){a=Math.min(a,X);e=Math.max(e,X);b=Math.min(b,Y);f=Math.max(f,Y);}
  const o=document.createElement('canvas');o.width=e-a+1;o.height=f-b+1;o.getContext('2d').drawImage(c,-a,-b);
  res[k+(i||'')]={url:o.toDataURL('image/webp',.86),w:o.width,h:o.height,ax:c.width/2-a,ay:2.2*PX-b,z:+z.toFixed(3)};});}
 return res;},process.argv.slice(3));
const t={};for(const k in out){const {url,...m}=out[k];const buf=Buffer.from(url.split(',')[1],'base64');fs.writeFileSync(root+'/assets/jog/'+k+'.webp',buf);t[k]=m;console.log(k,buf.length,JSON.stringify(m));}
await b.close();})();
