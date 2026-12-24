// The app's icon (Ejak's idea): a round pill, a small white prescription sign pressed into it, drawn only by its soft shadow, and the pill's own shadow makes the C.
// The light comes from the lower right, so the shadow falls to the upper left.
// Run: NODE_PATH=$(npm root -g) node tools/icon/draw.cjs
const f=n=>+n.toFixed(1);
// The sign U+211E as it is typed: the outline from Tinos Bold (Steve Matteson, SIL Open Font License), y upwards, and its box.
const SIGN='M513 568V100L645 73V0H48V73L207 100V1242L35 1268V1341H616Q912 1341 1058 1250Q1204 1159 1204 966Q1204 836 1134 733Q1064 630 960 603L1112 437L1277 619L1183 644V709H1503V644L1420 623L1182 361L1422 100L1527 73V0H1196L1023 187L931 86L1025 65V0H705V65L789 81L953 262L669 568ZM892 964Q892 1114 830 1172.5Q768 1231 603 1231H513V678H608Q762 678 827 742Q892 806 892 964Z';
const BOX=[35, 0, 1527, 1341];
const PILL={cx:312,cy:286,r:158};
// [dx, dy, radius added, blur, opacity]: far and faint first, close and dark last
const SHADOW=[...Array(9)].map((_,i)=>{const t=1-i/8;return [f(-10-76*t),f(-5-37*t),f(5+33*t),f(4+13*t),+(.2+.1*(1-t)).toFixed(2)]});
exports.icon=(o={})=>{const {cx,cy,r}=PILL,k=o.scale||1,q=o.sign||{x:352,y:322,h:84,blur:4,offset:5.2,alpha:.62},[bx,by,bX,bY]=BOX,u=q.h/(bY-by),
  sign=(c,dx=0)=>`<path fill="${c}" transform="translate(${f(q.x-(bx+bX)/2*u-dx)} ${f(q.y+(by+bY)/2*u-dx)}) scale(${u.toFixed(4)} ${(-u).toFixed(4)})" d="${SIGN}"/>`,z='x="0" y="0" width="512" height="512" filterUnits="userSpaceOnUse"',col=o.shade||'#3B1A66';
return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs>
<radialGradient id="f" cx=".66" cy=".64" r=".8"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#FFEDE9"/><stop offset="1" stop-color="#F5C9D3"/></radialGradient>
<linearGradient id="r" x1=".05" y1=".15" x2=".95" y2=".85"><stop offset="0" stop-color="#C9749F"/><stop offset=".5" stop-color="#F6CBD3"/><stop offset="1" stop-color="#FFF8F5"/></linearGradient>
<linearGradient id="p" gradientUnits="userSpaceOnUse" x1="${f(q.x+q.h*.52)}" y1="${f(q.y-q.h*.43)}" x2="${f(q.x-q.h*.48)}" y2="${f(q.y+q.h*.5)}"><stop offset="0" stop-color="#F9772F"/><stop offset=".45" stop-color="#D42F78"/><stop offset="1" stop-color="#3F1A7A"/></linearGradient>
<linearGradient id="b" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFB27A"/><stop offset=".5" stop-color="#F2709C"/><stop offset="1" stop-color="#A050BE"/></linearGradient>
<mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="512" height="512">${sign('#fff')}</mask>
<filter id="i" ${z}><feGaussianBlur stdDeviation="${f(q.blur)}"/></filter><filter id="e" ${z}><feGaussianBlur stdDeviation="${f(q.edge??.8)}"/></filter>
${SHADOW.map((s,n)=>`<filter id="s${n}" ${z}><feGaussianBlur stdDeviation="${f(s[3]*(o.crisp||1))}"/></filter>`).join('')}
</defs>
<rect width="512" height="512" rx="${o.corner??112}" fill="url(#b)"/>
<g${k!==1?` transform="translate(${f(256*(1-k))} ${f(256*(1-k))}) scale(${k})"`:''}>
${SHADOW.map((s,n)=>`<circle cx="${cx+s[0]}" cy="${cy+s[1]}" r="${r+s[2]}" fill="${col}" opacity="${s[4]}" filter="url(#s${n})"/>`).join('\n')}
<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#r)" stroke="#E3A2B9" stroke-width="2"/><circle cx="${cx}" cy="${cy}" r="${f(r*.88)}" fill="url(#f)"/>
<g mask="url(#m)" opacity="${q.alpha}" filter="url(#e)"><rect width="512" height="512" fill="url(#p)"/><g filter="url(#i)">${sign('#FFFAF8',q.offset)}</g></g>
</g></svg>
`};

if(require.main===module)(async()=>{
  const fs=require('fs'),path=require('path'),{chromium}=require('playwright'),out=path.join(__dirname,'../../assets/');
  // Seen small (a phone's home screen, a browser tab) the sign's shadow is a little firmer, or it would vanish.
  const small={x:350,y:320,h:92,blur:2.7,offset:5.4,alpha:.88,edge:.5};
  fs.writeFileSync(out+'icon.svg',exports.icon({scale:1.04,crisp:.55,sign:{...small,x:340,y:312,h:112,blur:2.4,offset:6,alpha:1}}));
  const b=await chromium.launch(),p=await b.newPage();
  // name, size, options. iPhones and Android cut their own shape, so those two reach the edges
  for(const [n,z,o] of [['pill3-192',192,{sign:small}],['pill3-512',512,{}],['pill3-apple-180',180,{sign:small,corner:0,scale:.96}],['pill3-maskable-512',512,{sign:small,corner:0,scale:.82}]]){
    await p.setViewportSize({width:z,height:z});
    await p.setContent(`<style>*{margin:0}svg{display:block;width:${z}px;height:${z}px}</style>`+exports.icon(o));
    await p.screenshot({path:out+n+'.png',omitBackground:true});
  }
  await b.close();
})();
