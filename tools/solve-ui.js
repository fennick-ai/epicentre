const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:1000}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8831/index.html?skip=1');await p.waitForTimeout(400);
const ids=['l1','l2','l3','l4','l5','l6','g1','g2','g3','g4','g5','g6','g7','g8'];
for(const id of ids){
 const r=await p.evaluate((id)=>{__epi.startL(id);__epi.autoPick(0.12);const G=__epi.G;
  const loc=G.mode==='local';let best=null;
  const cost=(pt)=>{let c=0;for(const s of G.sts){if(!s.cands.length){c+=1e6;continue}
    const d=loc?Math.hypot(pt.x-s.pos.x,pt.y-s.pos.y):EPI.gcd(pt,s.pos);let m=1e9;for(const q of s.cands)m=Math.min(m,Math.abs(d-q));c+=m*m}return c};
  if(loc){for(let x=0;x<=240;x+=1)for(let y=0;y<=160;y+=1){const c=cost({x,y});if(!best||c<best.c)best={c,x,y}}}
  else{for(let la=-90;la<=90;la+=1)for(let lo=-180;lo<180;lo+=1){const c=cost({lat:la,lon:lo});if(!best||c<best.c)best={c,lat:la,lon:lo}}}
  __epi.setEpi(loc?{x:best.x,y:best.y}:{lat:best.lat,lon:best.lon});__epi.submit();
  return {id,n:G.sts.length,res:G.res,magEst:G.magEst,dists:G.sts.map(s=>s.cands.map(c=>+c.toFixed(1)).join('/'))}},id);
 console.log(JSON.stringify(r));await p.evaluate(()=>{const o=document.getElementById('res');if(o)o.remove()});}
console.log(errs);await b.close()})();
