const f=n=>+n.toFixed(1),P=(cx,cy,r,a)=>f(cx+r*Math.cos(a*Math.PI/180))+' '+f(cy+r*Math.sin(a*Math.PI/180));
// o: cx cy r w top bot (angles of the two ends), x y h s (the R), gap
exports.icon=(o,rx=112,scale=1)=>{const {cx,cy,r,w,top,bot,x,y,h,s,gap}=o,k=w*.9,b=h*.54,W=h*.5,q=h*.74,seam=o.seam||180;
const R=`<path d="M${f(x)} ${f(y+h)}V${f(y)}h${f(W*.62)}a${f(b/2)} ${f(b/2)} 0 0 1 0 ${f(b)}H${f(x)}M${f(x+W*.5)} ${f(y+b)}l${f(q)} ${f(q)}M${f(x+W*.5+q)} ${f(y+b+h*.16)}L${f(x+W*.5+h*.16)} ${f(y+b+q)}"/>`;
const bg=`<rect width="512" height="512" rx="${rx}" fill="url(#bg)"/>`;
return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<defs>
<linearGradient id="bg" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFB072"/><stop offset=".45" stop-color="#F2709C"/><stop offset="1" stop-color="#A050BE"/></linearGradient>
<linearGradient id="cap" gradientUnits="userSpaceOnUse" x1="${cx+r}" y1="${cy-r}" x2="${cx-r}" y2="${cy}"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#FFDCD6"/></linearGradient>
<linearGradient id="body" gradientUnits="userSpaceOnUse" x1="${cx+r}" y1="${cy}" x2="${cx-r}" y2="${cy+r}"><stop offset="0" stop-color="#6D3A9C"/><stop offset="1" stop-color="#3E1C69"/></linearGradient>
<mask id="cut" maskUnits="userSpaceOnUse" width="512" height="512"><rect width="512" height="512" fill="#fff"/><g fill="none" stroke="#000" stroke-width="${s+gap*2}" stroke-linecap="round" stroke-linejoin="round">${R}</g></mask>
</defs>
${bg}
<g${scale!==1?` transform="translate(${f(256*(1-scale))} ${f(256*(1-scale))}) scale(${scale})"`:''} fill="none" stroke-linecap="round" stroke-linejoin="round">
<g mask="url(#cut)">
<path d="M${P(cx,cy,r,seam)}A${r} ${r} 0 0 0 ${P(cx,cy,r,bot)}" stroke="url(#body)" stroke-width="${f(k)}"/>
<path d="M${P(cx,cy,r+w*.2,seam-14)}A${f(r+w*.2)} ${f(r+w*.2)} 0 0 0 ${P(cx,cy,r+w*.2,bot+22)}" stroke="#fff" stroke-opacity=".28" stroke-width="${f(w*.11)}"/>
<path d="M${P(cx,cy,r,top)}A${r} ${r} 0 0 0 ${P(cx,cy,r,seam-1)}" stroke="url(#cap)" stroke-width="${w}" stroke-linecap="butt"/>
<path d="M${P(cx,cy,r,top)}h.01" stroke="url(#cap)" stroke-width="${w}"/>
<path d="M${P(cx,cy,r-w/2+2,seam+5)}L${P(cx,cy,r+w/2-2,seam+5)}" stroke="#F0A3B4" stroke-width="5" stroke-linecap="butt"/>
</g>
<g stroke="#fff" stroke-width="${s}">${R}</g>
</g>
</svg>
`}

// The app's icon: a bent capsule for the C, the prescription sign inside it. Run: NODE_PATH=$(npm root -g) node tools/icon/draw.cjs
const BIG={cx:260,cy:256,r:161,w:74,top:-49,bot:61,x:238,y:168,h:132,s:35,gap:5,seam:184};
const TAB={...BIG,cx:258,r:168,w:78,top:-46,bot:60,x:226,y:160,h:140,s:46,gap:5};   // bolder, for a browser tab
if(require.main===module)(async()=>{
  const fs=require('fs'),path=require('path'),{chromium}=require('playwright'),out=path.join(__dirname,'../../assets/');
  fs.writeFileSync(out+'icon.svg',exports.icon(TAB));
  const b=await chromium.launch(),p=await b.newPage();
  // name, size, corner, scale of the drawing. Apple and maskable icons are cut by the phone, so they reach the edges.
  for(const [n,z,rx,k] of [['crx-192',192,112,1],['crx-512',512,112,1],['crx-apple-180',180,0,.94],['crx-maskable-512',512,0,.8]]){
    await p.setViewportSize({width:z,height:z});
    await p.setContent(`<style>*{margin:0}svg{display:block;width:${z}px;height:${z}px}</style>`+exports.icon(BIG,rx,k));
    await p.screenshot({path:out+n+'.png',omitBackground:true});
  }
  await b.close();
})();
