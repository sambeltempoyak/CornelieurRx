// The app's icon (Ejak's idea): a round pill, a small Rx pressed into it, and the pill's own shadow makes the C.
// The light comes from the lower right, so the shadow falls to the upper left.
// Run: NODE_PATH=$(npm root -g) node tools/icon/draw.cjs
const f=n=>+n.toFixed(1);
const R=(x,y,h)=>{const b=h*.54,W=h*.5,q=h*.74;return `M${x} ${f(y+h)}V${y}h${f(W*.62)}a${f(b/2)} ${f(b/2)} 0 0 1 0 ${f(b)}H${x}M${f(x+W*.5)} ${f(y+b)}l${f(q)} ${f(q)}M${f(x+W*.5+q)} ${f(y+b+h*.16)}L${f(x+W*.5+h*.16)} ${f(y+b+q)}`};
const PILL={cx:312,cy:286,r:158};
// [dx, dy, radius added, blur, opacity]: far and faint first, close and dark last
const SHADOW=[...Array(9)].map((_,i)=>{const t=1-i/8;return [f(-10-76*t),f(-5-37*t),f(5+33*t),f(4+13*t),+(.2+.1*(1-t)).toFixed(2)]});
exports.icon=(o={})=>{const {cx,cy,r}=PILL,k=o.scale||1,e=o.rx||{x:292,y:242,h:110,s:33},d=R(e.x,e.y,e.h),G=`fill="none" stroke-width="${e.s}" stroke-linecap="round" stroke-linejoin="round"`,z='x="0" y="0" width="512" height="512" filterUnits="userSpaceOnUse"',col=o.shade||'#3B1A66';
return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs>
<radialGradient id="f" cx=".66" cy=".64" r=".8"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#FFEDE9"/><stop offset="1" stop-color="#F5C9D3"/></radialGradient>
<linearGradient id="r" x1=".05" y1=".15" x2=".95" y2=".85"><stop offset="0" stop-color="#C9749F"/><stop offset=".5" stop-color="#F6CBD3"/><stop offset="1" stop-color="#FFF8F5"/></linearGradient>
<linearGradient id="p" gradientUnits="userSpaceOnUse" x1="${f(e.x+e.h*.95)}" y1="${e.y}" x2="${e.x}" y2="${f(e.y+e.h*1.2)}"><stop offset="0" stop-color="#F9772F"/><stop offset=".45" stop-color="#D42F78"/><stop offset="1" stop-color="#3F1A7A"/></linearGradient>
<linearGradient id="b" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFB27A"/><stop offset=".5" stop-color="#F2709C"/><stop offset="1" stop-color="#A050BE"/></linearGradient>
<mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="512" height="512"><path ${G} stroke="#fff" d="${d}"/></mask>
<filter id="i" ${z}><feGaussianBlur stdDeviation="${f(e.s*.11)}"/></filter>
${SHADOW.map((s,n)=>`<filter id="s${n}" ${z}><feGaussianBlur stdDeviation="${f(s[3]*(o.crisp||1))}"/></filter>`).join('')}
</defs>
<rect width="512" height="512" rx="${o.corner??112}" fill="url(#b)"/>
<g${k!==1?` transform="translate(${f(256*(1-k))} ${f(256*(1-k))}) scale(${k})"`:''}>
${SHADOW.map((s,n)=>`<circle cx="${cx+s[0]}" cy="${cy+s[1]}" r="${r+s[2]}" fill="${col}" opacity="${s[4]}" filter="url(#s${n})"/>`).join('\n')}
<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#r)" stroke="#E3A2B9" stroke-width="2"/><circle cx="${cx}" cy="${cy}" r="${f(r*.88)}" fill="url(#f)"/>
<g mask="url(#m)"><path ${G} stroke="url(#p)" d="${d}"/>
<path fill="none" stroke-linecap="round" stroke-linejoin="round" stroke="#FFFAF8" stroke-width="${f(e.s*.86)}" d="${d}" transform="translate(${f(-e.s*.27)} ${f(-e.s*.25)})" filter="url(#i)"/></g>
</g></svg>
`};

if(require.main===module)(async()=>{
  const fs=require('fs'),path=require('path'),{chromium}=require('playwright'),out=path.join(__dirname,'../../assets/');
  // the browser tab: a firmer shadow and a larger sign
  fs.writeFileSync(out+'icon.svg',exports.icon({scale:1.04,crisp:.55,rx:{x:284,y:230,h:120,s:38}}));
  const b=await chromium.launch(),p=await b.newPage();
  // name, size, options. iPhones and Android cut their own shape, so those two reach the edges
  for(const [n,z,o] of [['pill2-192',192,{}],['pill2-512',512,{}],['pill2-apple-180',180,{corner:0,scale:.96}],['pill2-maskable-512',512,{corner:0,scale:.82}]]){
    await p.setViewportSize({width:z,height:z});
    await p.setContent(`<style>*{margin:0}svg{display:block;width:${z}px;height:${z}px}</style>`+exports.icon(o));
    await p.screenshot({path:out+n+'.png',omitBackground:true});
  }
  await b.close();
})();
