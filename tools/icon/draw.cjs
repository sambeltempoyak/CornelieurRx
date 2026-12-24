// The app's icon (Ejak's idea): a round pill, a small Rx pressed into it, and the pill's own shadow makes the C.
// The light comes from the lower right, so the shadow falls to the upper left.
// Run: NODE_PATH=$(npm root -g) node tools/icon/draw.cjs
const f=n=>+n.toFixed(1);
const R=(x,y,h)=>{const b=h*.54,W=h*.5,q=h*.74;return `M${x} ${f(y+h)}V${y}h${f(W*.62)}a${f(b/2)} ${f(b/2)} 0 0 1 0 ${f(b)}H${x}M${f(x+W*.5)} ${f(y+b)}l${f(q)} ${f(q)}M${f(x+W*.5+q)} ${f(y+b+h*.16)}L${f(x+W*.5+h*.16)} ${f(y+b+q)}`};
const PILL={cx:312,cy:286,r:158};
// [dx, dy, radius added, blur, opacity]: far and faint first, close and dark last
const SHADOW=[...Array(9)].map((_,i)=>{const t=1-i/8;return [f(-10-76*t),f(-5-37*t),f(5+33*t),f(4+13*t),+(.2+.1*(1-t)).toFixed(2)]});
exports.icon=(o={})=>{const {cx,cy,r}=PILL,k=o.scale||1,e=o.rx||{x:308,y:260,h:92,s:26},d=R(e.x,e.y,e.h),G=`fill="none" stroke-width="${e.s}" stroke-linecap="round" stroke-linejoin="round"`,z='x="0" y="0" width="512" height="512" filterUnits="userSpaceOnUse"',col=o.shade||'#3B1A66';
return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs>
<radialGradient id="f" cx=".66" cy=".64" r=".8"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#FFEDE9"/><stop offset="1" stop-color="#F5C9D3"/></radialGradient>
<linearGradient id="r" x1=".05" y1=".15" x2=".95" y2=".85"><stop offset="0" stop-color="#C9749F"/><stop offset=".5" stop-color="#F6CBD3"/><stop offset="1" stop-color="#FFF8F5"/></linearGradient>
<linearGradient id="p" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F3A9BF"/><stop offset="1" stop-color="#E07BA4"/></linearGradient>
<linearGradient id="b" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFB27A"/><stop offset=".5" stop-color="#F2709C"/><stop offset="1" stop-color="#A050BE"/></linearGradient>
<mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="512" height="512"><path ${G} stroke="#fff" d="${d}"/></mask>
<filter id="i" ${z}><feGaussianBlur stdDeviation="${f(e.s*.15)}"/></filter>
${SHADOW.map((s,n)=>`<filter id="s${n}" ${z}><feGaussianBlur stdDeviation="${f(s[3]*(o.crisp||1))}"/></filter>`).join('')}
</defs>
<rect width="512" height="512" rx="${o.corner??112}" fill="url(#b)"/>
<g${k!==1?` transform="translate(${f(256*(1-k))} ${f(256*(1-k))}) scale(${k})"`:''}>
${SHADOW.map((s,n)=>`<circle cx="${cx+s[0]}" cy="${cy+s[1]}" r="${r+s[2]}" fill="${col}" opacity="${s[4]}" filter="url(#s${n})"/>`).join('\n')}
<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#r)" stroke="#E3A2B9" stroke-width="2"/><circle cx="${cx}" cy="${cy}" r="${f(r*.88)}" fill="url(#f)"/>
<path fill="none" stroke-linecap="round" stroke-linejoin="round" stroke="#fff" stroke-width="${f(e.s+1)}" d="${d}" transform="translate(-2.5 -2.5)"/>
<g mask="url(#m)"><path fill="none" stroke-linecap="round" stroke-linejoin="round" stroke="#6E1F63" stroke-width="${f(e.s+4)}" d="${d}"/>
<path ${G} stroke="url(#p)" d="${d}" opacity=".6" transform="translate(${f(-e.s*.28)} ${f(-e.s*.26)})" filter="url(#i)"/>
<path ${G} stroke="url(#p)" d="${d}" transform="translate(${f(-e.s*.5)} ${f(-e.s*.48)})" filter="url(#i)"/></g>
</g></svg>
`};

if(require.main===module)(async()=>{
  const fs=require('fs'),path=require('path'),{chromium}=require('playwright'),out=path.join(__dirname,'../../assets/');
  // the browser tab: a firmer shadow and a larger sign
  fs.writeFileSync(out+'icon.svg',exports.icon({scale:1.04,crisp:.55,rx:{x:290,y:238,h:112,s:33}}));
  const b=await chromium.launch(),p=await b.newPage();
  // name, size, options. iPhones and Android cut their own shape, so those two reach the edges
  for(const [n,z,o] of [['pill-192',192,{}],['pill-512',512,{}],['pill-apple-180',180,{corner:0,scale:.96}],['pill-maskable-512',512,{corner:0,scale:.82}]]){
    await p.setViewportSize({width:z,height:z});
    await p.setContent(`<style>*{margin:0}svg{display:block;width:${z}px;height:${z}px}</style>`+exports.icon(o));
    await p.screenshot({path:out+n+'.png',omitBackground:true});
  }
  await b.close();
})();
