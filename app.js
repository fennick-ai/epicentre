(function(){
'use strict';
const E=EPI,DT=EPIDATA,$=(s,r)=> (r||document).querySelector(s);
const PHCOL={P:'#e8a53a',S:'#6aa4e0',PP:'#7fcf7f',SS:'#e07ab0',PcP:'#58b8a8',ScS:'#c8a0ff',SKS:'#ff9a6a',PKP:'#a6e06a',PKIKP:'#e0e060'};
const store=(()=>{try{return JSON.parse(localStorage.getItem('epi_v1')||'{}')}catch(e){return {}}})();
function save(){try{localStorage.setItem('epi_v1',JSON.stringify(store))}catch(e){}}
let mode='local',G=null,TR=null,MAPS=null,sound=true,AC=null;
const LW=240,LH=160;
// ---------- audio
function ac(){if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch(e){}}return AC}
function tick(f,d,v){if(!sound||!ac())return;const o=AC.createOscillator(),g=AC.createGain();o.frequency.value=f;o.type='triangle';g.gain.value=v||0.06;g.gain.exponentialRampToValueAtTime(0.0001,AC.currentTime+d);o.connect(g);g.connect(AC.destination);o.start();o.stop(AC.currentTime+d)}
function listen(st,t0,t1){if(!ac())return;const rec=st.rec,i0=Math.max(0,Math.floor(t0*rec.rate)),i1=Math.min(rec.data.length,Math.ceil(t1*rec.rate));const n=i1-i0;if(n<50)return;
 const sr=Math.max(3000,Math.min(44100,Math.round(n/4)));const b=AC.createBuffer(1,n,sr),d=b.getChannelData(0);let m=1e-9;for(let i=0;i<n;i++)m=Math.max(m,Math.abs(rec.data[i0+i]));
 for(let i=0;i<n;i++){const k=Math.min(i,n-1-i,400)/400;d[i]=rec.data[i0+i]/m*0.8*k}
 const s=AC.createBufferSource();s.buffer=b;s.connect(AC.destination);s.start()}
// ---------- game construction
function pick(arr,r){return arr[Math.floor(r()*arr.length)]}
function seedOf(s){let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
function newLocal(L,seed){
 const r=E.rng(seed||seedOf(L.id)),vs=L.vs||L.vp/L.ratio,names=['ASH','BRK','COV','DUN','ELM','FOX','GLN'];
 let ev={x:60+r()*120,y:45+r()*70,z:L.z,ml:L.ml,t0:20+r()*8,target:true};
 const sts=[];let tries=0;
 while(sts.length<L.nst&&tries++<500){let p;
  if(L.lopsided){ev.y=95+r()*35;p={x:15+r()*210,y:6+r()*38}}else p={x:10+r()*220,y:8+r()*144};
  const dEv=Math.hypot(p.x-ev.x,p.y-ev.y);if(dEv<18||dEv>150)continue;
  if(sts.some(q=>Math.hypot(q.x-p.x,q.y-p.y)<40))continue;
  if(!L.lopsided&&sts.length>=2){ // avoid near-collinear
   const a=sts[0],b=sts[1],cr=Math.abs((b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x));if(cr<2500)continue}
  sts.push(p)}
 const evs=[ev];if(L.fore)evs.push({x:ev.x+5,y:ev.y-4,z:L.z,ml:L.ml-1.9,t0:ev.t0-17,target:false});
 const S=sts.map((p,i)=>({code:names[i],name:'Station '+names[i],pos:p,picks:{},amp:null,
  rec:E.synthLocal(evs,p,{seed:(seed||seedOf(L.id))+i*7,vp:L.vp,vs,noise:L.noise})}));
 for(const s of S){s.view=[0,s.rec.len]}
 return {mode:'local',L,sts:S,truth:{x:ev.x,y:ev.y,z:ev.z,t0:ev.t0,ml:L.ml},vp:L.vp,vs,sel:0,tool:'P',epi:null,gain:1,auto:true,submitted:false,res:null}}
function newGlobal(L,seed){
 const ev=Object.assign({},DT.EVENTS[L.ev]||L.event);const r=E.rng(seed||seedOf(L.id)),chosen=[];
 for(const rg of L.ranges){const c=DT.STATIONS.filter(s=>{const d=E.gcd(ev,s);return d>=rg[0]&&d<=rg[1]&&!chosen.includes(s)});if(c.length)chosen.push(pick(c,r))}
 const S=chosen.map((s,i)=>{const rec=E.synthGlobal(ev,s,{seed:(seed||seedOf(L.id))+i*13,pre:150,noise:L.noise,noiseAbs:Math.max(0.15,Math.min(3,ev.mag>8?1.5:0.3))});
  return {code:s.code,name:s.name,pos:{lat:s.lat,lon:s.lon},picks:{},amp:null,rec,view:[0,rec.len]}});
 return {mode:'global',L,sts:S,truth:{lat:ev.lat,lon:ev.lon,mag:ev.mag,ev},sel:0,tool:'P',epi:null,gain:1,auto:true,submitted:false,res:null}}
function randomLevel(kind){
 const sd=(Math.random()*1e9)|0,r=E.rng(sd);
 if(kind==='local'){const ml=2.2+r()*2.6;return {id:'rl'+sd,title:'Random quake',vp:5.8+r()*0.8,ratio:1.68+r()*0.15,vs:null,hideVs:true,ml,z:3+r()*25,noise:0.2+r()*0.9,nst:3+Math.floor(r()*3),wadati:true,brief:'A freshly generated quake. Velocities vary from region to region: use the Wadati diagram.',random:true,seed:sd}}
 const lat=Math.asin(2*r()-1)*180/Math.PI,lon=r()*360-180,mag=5.6+r()*3;
 const ranges=[];const k=3+Math.floor(r()*2);for(let i=0;i<k;i++){const a=15+r()*145;ranges.push([a-6,a+6])}
 return {id:'rg'+sd,title:'Random quake',event:{name:'Unnamed',year:2026,lat,lon,mag,depthNote:'random'},ranges,noise:0.3+r()*0.9,brief:'A freshly generated event somewhere on Earth. Stations are picked at random distances.',random:true,seed:sd}}
function coach(m){const k='coach_'+m;if(store[k])return;store[k]=1;save();const ov=document.createElement('div');ov.className='ov';
 ov.innerHTML=m==='local'?`<div class="card"><h2>How to locate a quake</h2><ol><li>Pick <b>P</b> in the tool row, then click the trace where the first wave arrives. Zoom in (wheel) for precision.</li><li>Pick <b>S</b>, the bigger, later wave. The gap S−P becomes a distance and a circle appears on the map.</li><li>Do it at every station (click them in the list). The circles should meet at one point: click it on the map.</li><li>Choose <b>Amplitude</b> and click the biggest swing at each station for a magnitude. Then submit.</li></ol><button class="btn pri" id="cx">Got it</button></div>`
 :`<div class="card"><h2>Global quakes</h2><ol><li>The biggest wiggles on a distant record are <b>surface waves</b>, not S. P and S come much earlier and are small: zoom in at the start.</li><li>Pick <b>P</b> then <b>S</b> (or other phases) at each station. The game solves for the distance whose travel times match your gap.</li><li>Past about 100° the S wave disappears (the core). Use P with PP, SS or SKS instead, and look at the <b>Earth</b> tab to see why.</li><li>Click the map where the circles agree, measure the surface wave amplitude for Ms, submit.</li></ol><button class="btn pri" id="cx">Got it</button></div>`;
 document.body.appendChild(ov);ov.querySelector('#cx').onclick=()=>ov.remove()}
function start(L,m,seed){mode=m;G=m==='local'?newLocal(L,L.seed):newGlobal(L,L.seed);if(m==='global'&&G.sts.length<3){const g2=newGlobal(Object.assign({},L,{ranges:[[20,60],[50,90],[90,130],[120,160]]}),L.seed);G=g2}
 recompute();render();coach(m)}
// ---------- analysis
function ratioFit(){const pts=G.sts.filter(s=>s.picks.P!=null&&s.picks.S!=null).map(s=>[s.picks.P,s.picks.S-s.picks.P]);
 if(pts.length<2)return null;const n=pts.length,mx=pts.reduce((a,p)=>a+p[0],0)/n,my=pts.reduce((a,p)=>a+p[1],0)/n;let sxy=0,sxx=0;for(const p of pts){sxy+=(p[0]-mx)*(p[1]-my);sxx+=(p[0]-mx)**2}
 if(sxx<1e-6)return null;const m=sxy/sxx,t0=mx-my/m;return {m,ratio:m+1,t0,pts}}
function recompute(){
 const fit=G.mode==='local'?ratioFit():null;G.fit=fit;
 let ratio=G.mode==='local'?(G.L.wadati?(fit?fit.ratio:null):G.vp/G.vs):null;G.ratio=ratio;
 const mags=[];
 for(const s of G.sts){s.cands=[];s.dist=null;s.mag=null;s.t0=null;
  if(G.mode==='local'){const {P,S}=s.picks;if(P!=null&&S!=null&&S>P&&ratio&&ratio>1.05){const r=(S-P)*G.vp/(ratio-1);s.cands=[r];s.dist=r;s.t0=P-r/G.vp;
    if(s.amp){s.mag=E.MAG.ml(s.amp.a,Math.max(r,3));mags.push(s.mag)}}}
  else{const ks=Object.keys(s.picks).filter(k=>s.picks[k]!=null).sort((a,b)=>s.picks[a]-s.picks[b]);let A=null,B=null;
   if(s.picks.P!=null&&s.picks.S!=null){A='P';B='S'}else if(ks.length>=2){A=ks[0];B=ks[1]}
   if(A&&B&&s.picks[B]>s.picks[A]){const dt=s.picks[B]-s.picks[A];s.cands=E.distFromDiff(A,B,dt,0.5,(A==='P'&&B==='S')?105:180);if(!s.cands.length)s.cands=E.distFromDiff(A,B,dt);s.pair=[A,B];if(s.cands.length){s.dist=s.cands[0];s.t0=s.picks[A]-s.rec.pre-E.tt(A,s.dist)*0;
     const tt=E.tt(A,s.dist);s.t0=s.picks[A]-tt;
     if(s.amp&&s.amp.T){s.mag=E.MAG.ms(s.amp.a,s.amp.T,s.dist);mags.push(s.mag)}}}}}
 G.magEst=mags.length?mags.reduce((a,b)=>a+b,0)/mags.length:null;
 updateSide();draw()}
// ---------- UI skeleton
const TABS=[['local','Local'],['global','Global'],['beach','Beachball'],['earth','Earth'],['learn','Learn']];
function tabs(){$('#tabs').innerHTML=TABS.map(t=>`<button data-t="${t[0]}" class="${t[0]===mode?'on':''}">${t[1]}</button>`).join('');
 $('#tabs').querySelectorAll('button').forEach(b=>b.onclick=()=>show(b.dataset.t))}
function show(t){mode=t;tabs();if(t==='local'||t==='global'){const lv=t==='local'?DT.LLEVELS:DT.GLEVELS;const first=lv.find(l=>!store[l.id])||lv[0];if(!G||G.mode!==t||G.L.random)start(first,t);else render()}
 else if(t==='earth')EARTH.render();else if(t==='beach')BEACH.render();else EARTH.learn()}
function stars(n){return '★'.repeat(n)+'<span style="opacity:.25">'+'★'.repeat(3-n)+'</span>'}
function render(){
 const main=$('#main'),lv=mode==='local'?DT.LLEVELS:DT.GLEVELS,L=G.L;
 const pal=mode==='local'?['P','S']:['P','S','PP','SS','PcP','SKS','PKP'];
 main.innerHTML=`<div class="row"><div class="left">
  <div class="box" style="padding:6px"><canvas id="map" class="cv" style="${mode==='local'?'max-width:640px;margin:0 auto':''}"></canvas></div>
  <div class="box" style="padding:6px"><div class="tools" id="tools"><span class="small" style="align-self:center">pick:</span>${pal.map(p=>`<button data-tool="${p}" style="border-left:4px solid ${PHCOL[p]}">${p}</button>`).join('')}<button data-tool="A">Amplitude</button><span style="flex:1"></span><button id="zin">+</button><button id="zout">&minus;</button><button id="zfit">Fit</button><button id="gup">Gain ▲</button><button id="gdn">▼</button><button id="gauto">Auto</button><button id="lst">♫ Listen</button></div>
  <canvas id="trace" class="cv" style="height:${mode==='local'?260:300}px"></canvas><canvas id="ovw" class="cv" style="height:34px;margin-top:4px"></canvas><div class="small" id="thint"></div></div></div>
  <div class="side"><div class="box"><div class="lvs" id="lvs"></div><h2 id="ltitle"></h2><p id="lbrief"></p><div class="small" id="linfo"></div></div>
  <div class="box"><h3>Stations</h3><div id="stl"></div><div style="margin-top:6px"><button class="btn" id="clr">Clear this station</button></div></div>
  ${mode==='local'?'<div class="box"><h3>Wadati diagram</h3><canvas id="wad" class="cv" style="height:150px"></canvas><div class="small" id="wtxt"></div></div>':''}
  <div class="box"><h3>Epicentre</h3><div id="epi" class="small"></div><div style="margin-top:6px"><button class="btn pri" id="sub" disabled>Submit epicentre</button> <button class="btn" id="newr">${L.random?'New random':'Random quake'}</button></div></div></div></div>`;
 $('#lvs').innerHTML=lv.map((l,i)=>`<button data-i="${i}" class="${l.id===L.id?'on':''}"><small>${store[l.id]?'★'.repeat(store[l.id]):''}</small>${i+1}</button>`).join('');
 $('#lvs').querySelectorAll('button').forEach(b=>b.onclick=()=>start(lv[+b.dataset.i],mode));
 $('#ltitle').textContent=(L.random?'∞ ':'')+L.title;$('#lbrief').textContent=L.brief;
 $('#linfo').innerHTML=mode==='local'?(`Vp = ${G.vp.toFixed(2)} km/s · Vs = ${L.wadati?'unknown':G.vs.toFixed(2)+' km/s'} · region 240 × 160 km`):`${G.truth.ev.name} ${G.truth.ev.year||''} <i>(real event: epicentre hidden)</i> · ${G.sts.length} stations`;
 main.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>{G.tool=b.dataset.tool;toolsOn();draw()});
 $('#zin').onclick=()=>zoom(0.6);$('#zout').onclick=()=>zoom(1/0.6);$('#zfit').onclick=()=>{const s=G.sts[G.sel];s.view=[0,s.rec.len];draw()};
 $('#gup').onclick=()=>{G.auto=false;G.gain*=1.6;draw()};$('#gdn').onclick=()=>{G.auto=false;G.gain/=1.6;draw()};$('#gauto').onclick=()=>{G.auto=true;G.gain=1;draw()};
 $('#lst').onclick=()=>{const s=G.sts[G.sel];listen(s,s.view[0],s.view[1])};
 $('#clr').onclick=()=>{const s=G.sts[G.sel];s.picks={};s.amp=null;recompute()};
 $('#sub').onclick=submit;$('#newr').onclick=()=>start(randomLevel(mode),mode);
 toolsOn();bindCanvases();updateSide();draw()}
function toolsOn(){document.querySelectorAll('[data-tool]').forEach(b=>b.classList.toggle('on',b.dataset.tool===G.tool));
 $('#thint').textContent=G.tool==='A'?'Amplitude: click the biggest swing of the wave train you want to measure (S for local, surface waves for global).':`Click the trace to place a ${G.tool} pick; drag a pick to move it; drag empty space to pan; wheel to zoom.`}
function updateSide(){
 if(!$('#stl'))return;
 $('#stl').innerHTML=G.sts.map((s,i)=>{const pk=Object.keys(s.picks).filter(k=>s.picks[k]!=null).map(k=>`<span style="color:${PHCOL[k]}">${k}</span> ${s.picks[k].toFixed(1)}`).join(' ');
  const dd=s.dist==null?'':(G.mode==='local'?`${s.dist.toFixed(1)} km`:s.cands.map(c=>c.toFixed(1)+'°').join(' / ')+` <span class="small">(${(s.cands[0]*E.KM|0)} km)</span>`);
  return `<div class="st ${i===G.sel?'on':''}" data-i="${i}"><span><b>${s.code}</b> <span class="small">${s.name}</span><br><span class="small">${pk||'no picks'}${s.amp?' · A='+fmtA(s.amp.a,s.rec.units)+(s.amp.T?' T='+s.amp.T.toFixed(0)+'s':''):''}</span></span><span class="r">${dd}${s.mag!=null?'<br><span class="am">M '+s.mag.toFixed(1)+'</span>':''}</span></div>`}).join('');
 $('#stl').querySelectorAll('.st').forEach(e=>e.onclick=()=>{G.sel=+e.dataset.i;updateSide();draw()});
 let t='';if(G.epi){t=G.mode==='local'?`Marker at (${G.epi.x.toFixed(1)}, ${G.epi.y.toFixed(1)}) km.`:`Marker at ${G.epi.lat.toFixed(1)}°, ${G.epi.lon.toFixed(1)}°.`}else t='Click the map where the circles agree.';
 if(G.magEst!=null)t+=`<br>Magnitude estimate: <b class="am">${G.magEst.toFixed(1)}</b> (${G.mode==='local'?'ML':'Ms'}, mean of ${G.sts.filter(s=>s.mag!=null).length})`;
 else t+='<br><span class="small">Measure amplitude at a station (after picking P and S) to estimate magnitude.</span>';
 const ts=G.sts.filter(s=>s.t0!=null);if(ts.length>=2&&ts.every(s=>s.cands.length===1)){const m=ts.reduce((a,s)=>a+s.t0,0)/ts.length;t+=`<br><span class="small">Origin time from picks ≈ ${m.toFixed(1)} s (scatter ±${Math.sqrt(ts.reduce((a,s)=>a+(s.t0-m)**2,0)/ts.length).toFixed(1)} s)</span>`}
 $('#epi').innerHTML=t;$('#sub').disabled=!G.epi||G.submitted;
 if(G.mode==='local')wadati()}
function fmtA(a,u){return u==='mm'?(a<0.01?(a*1000).toFixed(1)+' µm':a.toFixed(2)+' mm'):(a>=1000?(a/1000).toFixed(1)+' mm':a.toFixed(a<10?2:0)+' µm')}
// ---------- Wadati
function wadati(){const c=$('#wad');if(!c)return;const [ctx,w,h]=cvs(c);ctx.clearRect(0,0,w,h);
 const fit=G.fit,pts=G.sts.filter(s=>s.picks.P!=null&&s.picks.S!=null).map(s=>[s.picks.P,s.picks.S-s.picks.P]);
 const xs=pts.map(p=>p[0]);const x0=Math.min(0,...xs,5),x1=Math.max(60,...xs)+3;const ymax=Math.max(10,...pts.map(p=>p[1]))*1.25;
 const X=t=>30+(t-x0)/(x1-x0)*(w-40),Y=v=>h-18-(v/ymax)*(h-30);
 ctx.strokeStyle='#4a4236';ctx.fillStyle='#a39a86';ctx.font='11px sans-serif';ctx.beginPath();ctx.moveTo(30,Y(0));ctx.lineTo(w-8,Y(0));ctx.moveTo(30,6);ctx.lineTo(30,h-18);ctx.stroke();
 ctx.fillText('P arrival time (s) →',w-110,h-4);ctx.save();ctx.translate(10,h-20);ctx.rotate(-Math.PI/2);ctx.fillText('S−P (s)',0,0);ctx.restore();
 if(fit){ctx.strokeStyle='#e8a53a';ctx.beginPath();ctx.moveTo(X(fit.t0),Y(0));ctx.lineTo(X(x1),Y(fit.m*(x1-fit.t0)));ctx.stroke()}
 ctx.fillStyle='#6aa4e0';for(const p of pts){ctx.beginPath();ctx.arc(X(p[0]),Y(p[1]),4,0,7);ctx.fill()}
 $('#wtxt').innerHTML=fit?`slope ${fit.m.toFixed(3)} → Vp/Vs = <b class="am">${fit.ratio.toFixed(2)}</b>, origin time ${fit.t0.toFixed(1)} s${G.L.wadati?'':' <span class="small">(this level gives Vs, so the fit is just a check)</span>'}`:`<span class="small">Pick P and S at two or more stations to see the line.</span>`}
// ---------- canvases
function cvs(c){const dpr=window.devicePixelRatio||1,w=c.clientWidth,h=c.clientHeight;if(c.width!==Math.round(w*dpr)||c.height!==Math.round(h*dpr)){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr)}const x=c.getContext('2d');x.setTransform(dpr,0,0,dpr,0,0);return [x,w,h]}
function bindCanvases(){
 const m=$('#map');m.style.height=(mode==='local'?m.clientWidth*LH/LW:m.clientWidth/2)+'px';
 m.onpointerdown=e=>{const p=mapInv(e);if(!p||G.submitted)return;G.epi=p;tick(520,0.08);updateSide();draw()};
 m.onpointermove=e=>{const p=mapInv(e);G.hover=p;if(!G.submitted)draw()};m.onpointerleave=()=>{G.hover=null;draw()};
 const t=$('#trace');let drag=null;
 const tx=e=>{const r=t.getBoundingClientRect();return e.clientX-r.left},ty=e=>e.clientY-t.getBoundingClientRect().top;
 const v2t=x=>{const s=G.sts[G.sel];return s.view[0]+x/t.clientWidth*(s.view[1]-s.view[0])},t2x=tt=>{const s=G.sts[G.sel];return (tt-s.view[0])/(s.view[1]-s.view[0])*t.clientWidth};
 t.onpointerdown=e=>{t.setPointerCapture(e.pointerId);const s=G.sts[G.sel],x=tx(e);let hit=null;
  for(const k in s.picks)if(s.picks[k]!=null&&Math.abs(t2x(s.picks[k])-x)<7)hit=k;
  drag={x0:x,view:s.view.slice(),moved:false,hit}};
 t.onpointermove=e=>{const s=G.sts[G.sel],x=tx(e);G.cur={x,y:ty(e),t:v2t(x)};
  if(drag){if(Math.abs(x-drag.x0)>4)drag.moved=true;
   if(drag.moved){if(drag.hit){s.picks[drag.hit]=Math.max(0,Math.min(s.rec.len,v2t(x)));recompute();return}
    const dt=(x-drag.x0)/t.clientWidth*(drag.view[1]-drag.view[0]);let a=drag.view[0]-dt,b=drag.view[1]-dt;const L=s.rec.len;if(a<0){b-=a;a=0}if(b>L){a-=b-L;b=L}s.view=[Math.max(0,a),Math.min(L,b)]}}
  draw()};
 t.onpointerup=e=>{const s=G.sts[G.sel],x=tx(e);if(drag&&!drag.moved&&!G.submitted){
   if(G.tool==='A')measure(s,v2t(x));else if(!drag.hit){s.picks[G.tool]=v2t(x);tick(PHCOL[G.tool]?880:600,0.06)}
   recompute()}drag=null;draw()};
 t.onpointerleave=()=>{G.cur=null;draw()};
 t.onwheel=e=>{e.preventDefault();const s=G.sts[G.sel],tc=v2t(tx(e)),f=e.deltaY<0?0.78:1/0.78;zoomAt(s,tc,f);draw()};
 const o=$('#ovw');o.onpointerdown=e=>{const s=G.sts[G.sel],r=o.getBoundingClientRect(),tc=(e.clientX-r.left)/r.width*s.rec.len,w=s.view[1]-s.view[0];let a=tc-w/2;a=Math.max(0,Math.min(s.rec.len-w,a));s.view=[a,a+w];draw()};
 window.onresize=()=>{if(G&&(mode==='local'||mode==='global')){bindMapH();draw()}};
 window.onkeydown=e=>{if(!G||(mode!=='local'&&mode!=='global'))return;const k=e.key.toLowerCase();
  if(k==='p'||k==='s'){G.tool=k.toUpperCase();toolsOn();draw()}else if(k==='a'){G.tool='A';toolsOn()}else if(k==='+'||k==='=')zoom(0.6);else if(k==='-')zoom(1/0.6);
  else if(k==='arrowleft'||k==='arrowright'){const s=G.sts[G.sel],w=s.view[1]-s.view[0],d=(k==='arrowleft'?-1:1)*w*0.2;let a=Math.max(0,Math.min(s.rec.len-w,s.view[0]+d));s.view=[a,a+w];draw()}
  else if(k==='arrowup'||k==='arrowdown'){e.preventDefault();G.sel=(G.sel+(k==='arrowup'?-1:1)+G.sts.length)%G.sts.length;updateSide();draw()}}}
function bindMapH(){const m=$('#map');if(m)m.style.height=(mode==='local'?m.clientWidth*LH/LW:m.clientWidth/2)+'px'}
function zoomAt(s,tc,f){const L=s.rec.len,minw=s.rec.kind==='local'?1:8;let a=tc-(tc-s.view[0])*f,b=tc+(s.view[1]-tc)*f;if(b-a<minw){const c=(a+b)/2;a=c-minw/2;b=c+minw/2}if(b-a>L){a=0;b=L}if(a<0){b-=a;a=0}if(b>L){a-=b-L;b=L}s.view=[Math.max(0,a),Math.min(L,b)]}
function zoom(f){const s=G.sts[G.sel];zoomAt(s,(s.view[0]+s.view[1])/2,f);draw()}
function measure(s,t){const rec=s.rec,d=rec.data,hw=rec.kind==='local'?1.2:45,i0=Math.max(1,Math.floor((t-hw)*rec.rate)),i1=Math.min(d.length-2,Math.ceil((t+hw)*rec.rate));
 let bi=i0,bm=0;for(let i=i0;i<i1;i++)if(Math.abs(d[i])>bm){bm=Math.abs(d[i]);bi=i}
 let l=bi,r=bi;const sg=Math.sign(d[bi]);while(l>0&&Math.sign(d[l])===sg)l--;while(r<d.length-1&&Math.sign(d[r])===sg)r++;
 // go to next zero crossing beyond to get a full half cycle pair
 let r2=r;const sg2=-sg;while(r2<d.length-1&&Math.sign(d[r2])===sg2)r2++;
 const T=rec.kind==='local'?null:2*((r-l)+(r2-r))/2/rec.rate;
 s.amp={t:bi/rec.rate,a:bm,T:T&&T>2?T:null};tick(740,0.07)}
// ---------- drawing
function draw(){if(!G||(mode!=='local'&&mode!=='global'))return;drawMap();drawTrace();drawOv()}
function mapXY(p,w,h){return G.mode==='local'?[p.x/LW*w,p.y/LH*h]:[(p.lon+180)/360*w,(90-p.lat)/180*h]}
function mapInv(e){const c=$('#map'),r=c.getBoundingClientRect(),w=r.width,h=r.height,x=e.clientX-r.left,y=e.clientY-r.top;
 return G.mode==='local'?{x:x/w*LW,y:y/h*LH}:{lon:x/w*360-180,lat:90-y/h*180}}
let bgCache=null;
function localBg(w,h){const key='l'+G.L.id+w+h;if(bgCache&&bgCache.key===key)return bgCache.c;const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');
 const r=E.rng(seedOf(G.L.id+'map'));x.fillStyle='#1b1812';x.fillRect(0,0,w,h);
 x.strokeStyle='#2c271d';x.lineWidth=1;for(let i=0;i<=LW;i+=20){x.beginPath();x.moveTo(i/LW*w,0);x.lineTo(i/LW*w,h);x.stroke()}for(let j=0;j<=LH;j+=20){x.beginPath();x.moveTo(0,j/LH*h);x.lineTo(w,j/LH*h);x.stroke()}
 // contour-ish blobs
 x.strokeStyle='#3a3322';x.lineWidth=1.2;for(let k=0;k<4;k++){const cx=r()*w,cy=r()*h;for(let q=1;q<5;q++){x.beginPath();for(let a=0;a<=64;a++){const t=a/64*6.283,rr=q*(w*0.045)*(1+0.35*Math.sin(t*3+k)+0.2*Math.sin(t*5+k*2));x.lineTo(cx+rr*Math.cos(t),cy+rr*Math.sin(t)*0.8)}x.closePath();x.stroke()}}
 // a fault line
 x.strokeStyle='#8a4a30';x.lineWidth=2;x.setLineDash([8,4]);x.beginPath();let fx=r()*w*0.3,fy=r()*h;x.moveTo(fx,fy);for(let i=0;i<8;i++){fx+=w*0.12;fy+=(r()-0.5)*h*0.25;x.lineTo(fx,fy)}x.stroke();x.setLineDash([]);
 bgCache={key,c};return c}
function drawMap(){const c=$('#map');if(!c)return;const [x,w,h]=cvs(c);x.clearRect(0,0,w,h);const L=G.mode==='local';
 if(L){x.drawImage(localBg(w,h),0,0,w,h);x.fillStyle='#a39a86';x.font='11px sans-serif';for(let i=0;i<=LW;i+=40)x.fillText(i+' km',i/LW*w+3,h-3);for(let j=40;j<LH;j+=40)x.fillText(j,3,j/LH*h-3)}
 else{x.fillStyle='#10161a';x.fillRect(0,0,w,h);x.strokeStyle='#243038';x.lineWidth=1;for(let lo=-180;lo<=180;lo+=30){x.beginPath();x.moveTo((lo+180)/360*w,0);x.lineTo((lo+180)/360*w,h);x.stroke()}for(let la=-60;la<=60;la+=30){x.beginPath();x.moveTo(0,(90-la)/180*h);x.lineTo(w,(90-la)/180*h);x.stroke()}
  x.fillStyle='#2e3a35';x.strokeStyle='#4f6a5c';for(const poly of DT.COAST){x.beginPath();poly.forEach((p,i)=>{const X=(p[0]+180)/360*w,Y=(90-p[1])/180*h;i?x.lineTo(X,Y):x.moveTo(X,Y)});x.closePath();x.fill();x.stroke()}}
 // circles
 G.sts.forEach((s,i)=>{const col=i===G.sel?'#e8a53a':'#8a7a58';x.lineWidth=i===G.sel?2:1.3;
  s.cands.forEach((d,ci)=>{x.strokeStyle=col;x.globalAlpha=ci===0?0.95:0.45;x.setLineDash(ci===0?[]:[5,4]);
   if(L){const [sx,sy]=mapXY(s.pos,w,h);x.beginPath();x.arc(sx,sy,d/LW*w,0,7);x.stroke()}
   else{let prev=null;x.beginPath();for(let az=0;az<=360;az+=2){const q=E.dest(s.pos,az,d),[X,Y]=mapXY(q,w,h);if(prev&&Math.abs(X-prev)>w/2)x.moveTo(X,Y);else if(az===0||!prev)x.moveTo(X,Y);else x.lineTo(X,Y);prev=X}x.stroke()}
   x.setLineDash([]);x.globalAlpha=1})});
 // stations
 G.sts.forEach((s,i)=>{const [X,Y]=mapXY(s.pos,w,h);x.fillStyle=i===G.sel?'#e8a53a':'#c9bda0';x.beginPath();x.moveTo(X,Y-7);x.lineTo(X-6,Y+5);x.lineTo(X+6,Y+5);x.closePath();x.fill();x.font='bold 11px sans-serif';x.fillText(s.code,X+8,Y+3)});
 // marker
 const mk=(p,col,lab)=>{const [X,Y]=mapXY(p,w,h);x.strokeStyle=col;x.lineWidth=2;x.beginPath();x.moveTo(X-9,Y);x.lineTo(X+9,Y);x.moveTo(X,Y-9);x.lineTo(X,Y+9);x.stroke();x.beginPath();x.arc(X,Y,5,0,7);x.stroke();if(lab){x.fillStyle=col;x.font='bold 12px sans-serif';x.fillText(lab,X+10,Y-8)}};
 if(G.epi)mk(G.epi,'#e2563f',G.submitted?'you':null);
 if(G.submitted){mk(G.truth,'#7fcf7f','actual')}
 if(G.hover&&!G.submitted){x.fillStyle='#a39a86';x.font='12px sans-serif';x.fillText(L?`${G.hover.x.toFixed(0)}, ${G.hover.y.toFixed(0)} km`:`${G.hover.lat.toFixed(1)}°, ${G.hover.lon.toFixed(1)}°`,w-130,h-8)}}
function niceStep(span,n){const raw=span/n,steps=[0.1,0.2,0.5,1,2,5,10,15,30,60,120,300,600,900,1800];for(const s of steps)if(s>=raw)return s;return 1800}
function fmtT(t,local){if(local)return t.toFixed(t%1?1:0)+' s';const m=Math.floor(t/60),s=Math.round(t%60);return m+':'+String(s).padStart(2,'0')}
function drawTrace(){const c=$('#trace');if(!c)return;const [x,w,h]=cvs(c),s=G.sts[G.sel],rec=s.rec,[v0,v1]=s.view,loc=rec.kind==='local';
 x.clearRect(0,0,w,h);const top=18,bot=h-18,mid=(top+bot)/2,hh=(bot-top)/2;
 const i0=Math.max(0,Math.floor(v0*rec.rate)),i1=Math.min(rec.data.length-1,Math.ceil(v1*rec.rate));
 let mx=1e-9;const stp=Math.max(1,Math.floor((i1-i0)/6000));for(let i=i0;i<=i1;i+=stp)mx=Math.max(mx,Math.abs(rec.data[i]));
 const sc=G.auto?(hh*0.88/mx):(hh*0.88/(s._mx||mx))*G.gain;if(G.auto)s._mx=mx;else if(!s._mx)s._mx=mx;
 // grid
 const st=niceStep(v1-v0,9);x.strokeStyle='#2b261e';x.fillStyle='#a39a86';x.font='11px sans-serif';x.lineWidth=1;
 for(let t=Math.ceil(v0/st)*st;t<=v1;t+=st){const X=(t-v0)/(v1-v0)*w;x.beginPath();x.moveTo(X,top);x.lineTo(X,bot);x.stroke();x.fillText(fmtT(t,loc),X+3,h-4)}
 x.strokeStyle='#3a3427';x.beginPath();x.moveTo(0,mid);x.lineTo(w,mid);x.stroke();
 // theoretical arrivals after submit
 if(G.submitted){x.setLineDash([3,4]);x.font='10px sans-serif';
  const arr=loc?[{ph:'P',t:rec.info.find(q=>q.target).tp},{ph:'S',t:rec.info.find(q=>q.target).ts}]:rec.arr.map(a=>({ph:a.ph,t:rec.pre+a.t}));
  for(const a of arr){const X=(a.t-v0)/(v1-v0)*w;if(X<0||X>w)continue;x.strokeStyle=PHCOL[a.ph]||'#ccc';x.beginPath();x.moveTo(X,top);x.lineTo(X,bot);x.stroke();x.fillStyle=PHCOL[a.ph]||'#ccc';x.fillText('true '+a.ph,X+3,top+22+(a.ph.length%3)*10)}x.setLineDash([])}
 // waveform
 x.strokeStyle='#efe6d4';x.lineWidth=1;x.beginPath();
 for(let px=0;px<w;px++){const a=Math.max(0,Math.floor((v0+px/w*(v1-v0))*rec.rate)),b=Math.min(rec.data.length-1,Math.floor((v0+(px+1)/w*(v1-v0))*rec.rate));let lo=1e30,hi=-1e30;for(let i=a;i<=Math.max(a,b);i+=Math.max(1,((b-a)/8)|0)){const v=rec.data[i];if(v<lo)lo=v;if(v>hi)hi=v}
  if(lo>hi)continue;const Y1=Math.max(top,Math.min(bot,mid-hi*sc)),Y2=Math.max(top,Math.min(bot,mid-lo*sc));x.moveTo(px+.5,Y1);x.lineTo(px+.5,Math.max(Y2,Y1+1))}x.stroke();
 // picks
 for(const k in s.picks){const t=s.picks[k];if(t==null)continue;const X=(t-v0)/(v1-v0)*w;if(X<-5||X>w+5)continue;x.strokeStyle=PHCOL[k]||'#fff';x.fillStyle=PHCOL[k]||'#fff';x.lineWidth=2;x.beginPath();x.moveTo(X,top-2);x.lineTo(X,bot);x.stroke();x.font='bold 12px sans-serif';x.fillText(k+' '+fmtT(t,loc),X+4,top+10)}
 if(s.amp){const X=(s.amp.t-v0)/(v1-v0)*w,Y=mid-rec.data[Math.round(s.amp.t*rec.rate)]*sc;x.strokeStyle='#ff6a5a';x.fillStyle='#ff6a5a';x.lineWidth=2;x.beginPath();x.arc(X,Y,5,0,7);x.stroke();x.font='11px sans-serif';x.fillText('A='+fmtA(s.amp.a,rec.units)+(s.amp.T?', T='+s.amp.T.toFixed(0)+' s':''),X+8,Y-8)}
 x.fillStyle='#efe6d4';x.font='bold 13px sans-serif';x.fillText(`${s.code} — ${s.name}`,8,13);x.fillStyle='#a39a86';x.font='11px sans-serif';
 x.textAlign='right';x.fillText(`full scale ±${fmtA(hh*0.88/sc,rec.units)}`,w-6,13);x.textAlign='left';
 if(G.cur&&G.cur.x>=0){const t=G.cur.t;x.strokeStyle='#ffffff55';x.lineWidth=1;x.beginPath();x.moveTo(G.cur.x,top);x.lineTo(G.cur.x,bot);x.stroke();x.fillStyle='#fff';x.fillText(fmtT(t,loc)+(loc?'':' ('+t.toFixed(0)+' s)'),Math.min(w-90,G.cur.x+6),bot-6)}}
function drawOv(){const c=$('#ovw');if(!c)return;const [x,w,h]=cvs(c),s=G.sts[G.sel],rec=s.rec;x.clearRect(0,0,w,h);const n=rec.data.length;let mx=1e-9;for(let i=0;i<n;i+=Math.max(1,n/4000|0))mx=Math.max(mx,Math.abs(rec.data[i]));
 x.strokeStyle='#8a7a58';x.beginPath();for(let px=0;px<w;px++){const a=Math.floor(px/w*n),b=Math.floor((px+1)/w*n);let m=0;for(let i=a;i<=b;i+=Math.max(1,(b-a)/6|0))m=Math.max(m,Math.abs(rec.data[i]));const hh=Math.pow(m/mx,0.5)*h*0.45;x.moveTo(px+.5,h/2-hh);x.lineTo(px+.5,h/2+hh)}x.stroke();
 const X0=s.view[0]/rec.len*w,X1=s.view[1]/rec.len*w;x.fillStyle='rgba(232,165,58,.18)';x.strokeStyle='#e8a53a';x.fillRect(X0,0,X1-X0,h);x.strokeRect(X0+.5,.5,Math.max(2,X1-X0),h-1);
 for(const k in s.picks){if(s.picks[k]==null)continue;x.strokeStyle=PHCOL[k];const X=s.picks[k]/rec.len*w;x.beginPath();x.moveTo(X,0);x.lineTo(X,h);x.stroke()}}
// ---------- submit
function submit(){if(!G.epi||G.submitted)return;const loc=G.mode==='local';
 const err=loc?Math.hypot(G.epi.x-G.truth.x,G.epi.y-G.truth.y):E.gcd(G.epi,G.truth)*E.KM;
 const th=loc?[5,10,20]:[300,700,1500];let n=err<th[0]?3:err<th[1]?2:err<th[2]?1:0;
 const tm=loc?G.truth.ml:G.truth.mag;const magOk=G.magEst!=null&&Math.abs(G.magEst-tm)<=(loc?0.4:0.4);
 if(n===3&&!magOk)n=2;
 G.submitted=true;G.res={err,n,magOk,tm};
 if(!G.L.random){store[G.L.id]=Math.max(store[G.L.id]||0,n);save()}
 tick(n?660:220,0.3,0.1);if(n)setTimeout(()=>tick(880,0.3,0.08),160);
 draw();updateSide();result()}
function result(){const r=G.res,loc=G.mode==='local';const lv=loc?DT.LLEVELS:DT.GLEVELS,i=lv.findIndex(l=>l.id===G.L.id);const nxt=lv[i+1];
 let ov=document.createElement('div');ov.className='ov';ov.id='res';
 const e=loc?r.err.toFixed(1)+' km':Math.round(r.err).toLocaleString()+' km ('+(r.err/E.KM).toFixed(1)+'°)';
 ov.innerHTML=`<div class="card"><h2>${r.n?['','Located','Well located','Bullseye'][r.n]:'Missed'}</h2><div class="stars" style="font-size:30px">${stars(r.n)}</div>
 <p>Your epicentre is <b>${e}</b> from the real one.${loc?'':` The real one was the <b>${G.truth.ev.name}</b> earthquake of ${G.truth.ev.year} (${G.truth.ev.depthNote}), at ${G.truth.lat.toFixed(1)}°, ${G.truth.lon.toFixed(1)}°.`}</p>
 <p>Magnitude: true ${loc?'ML':'Mw'} ${r.tm.toFixed(1)}; ${G.magEst!=null?'you measured <b>'+G.magEst.toFixed(1)+'</b>'+(r.magOk?' — <span class="ok">within 0.4</span>':' — <span class="bad">more than 0.4 off</span>'):'<span class="bad">you did not measure amplitudes</span>'}${r.n<3&&r.err<th3()&&!r.magOk?' (needed for the third star)':''}.</p>
 <p class="small">The traces now show the true arrival times as dashed lines. ${loc?'':'Check which phase you picked where.'}</p>
 <button class="btn" id="rclose">Look at the traces</button> ${r.n<3?'<button class="btn" id="rretry">Try again</button>':''} ${nxt?'<button class="btn pri" id="rnext">Next level</button>':''} <button class="btn" id="rrand">Random quake</button></div>`;
 document.body.appendChild(ov);const cl=()=>ov.remove();
 $('#rclose').onclick=cl;if($('#rretry'))$('#rretry').onclick=()=>{cl();start(G.L,G.mode)};if($('#rnext'))$('#rnext').onclick=()=>{cl();start(nxt,G.mode)};$('#rrand').onclick=()=>{cl();start(randomLevel(G.mode),G.mode)}}
function th3(){return G.mode==='local'?5:300}
// ---------- title & chrome
function titleArt(){const c=$('#tcv'),x=c.getContext('2d'),w=c.width,h=c.height;x.fillStyle='#17140f';x.fillRect(0,0,w,h);
 const r=E.rng(5);x.strokeStyle='#e8a53a';x.lineWidth=1.4;x.beginPath();let amp=0;for(let i=0;i<w;i++){const t=i/w;let a=0.02;if(t>0.22)a=0.22*Math.exp(-(t-0.22)*9)*(0.6+0.4*Math.sin(t*90));if(t>0.38)a+=0.7*Math.exp(-(t-0.38)*5)*Math.sin(t*140);const y=h/2+(r()-.5)*4+a*Math.sin(i*0.9+t*40)*h*0.45;i?x.lineTo(i,y):x.moveTo(i,y)}x.stroke();
 x.strokeStyle='#4a4236';for(let i=0;i<w;i+=40){x.beginPath();x.moveTo(i,0);x.lineTo(i,h);x.stroke()}}
function init(){titleArt();tabs();
 $('#go').onclick=()=>{$('#title').hidden=true;ac();tick(440,0.15);show(new URLSearchParams(location.search).get('m')||'local')};
 $('#aboutb').onclick=()=>$('#about').hidden=false;$('#aboutx').onclick=()=>$('#about').hidden=true;
 $('#mute').onclick=()=>{sound=!sound;$('#mute').style.opacity=sound?1:.4};
 if(new URLSearchParams(location.search).get('skip')){$('#title').hidden=true;show(new URLSearchParams(location.search).get('m')||'local')}}
// debug / test hook
window.__epi={get G(){return G},start,show,recompute,submit,startL:(id)=>{const l=DT.LLEVELS.find(x=>x.id===id)||DT.GLEVELS.find(x=>x.id===id);start(l,id[0]==='l'?'local':'global')},
 autoPick(sig){sig=sig||0.15;const r=E.rng(99);for(const s of G.sts){if(G.mode==='local'){const q=s.rec.info.find(x=>x.target);s.picks={P:q.tp+E.gauss(r)*sig,S:q.ts+E.gauss(r)*sig*1.5};const rec=s.rec;const t=q.ts;measure(s,t+0.6)}
  else{const a=s.rec.arr;const P=a.find(x=>x.ph==='P');s.picks={};if(P)s.picks.P=s.rec.pre+P.t+E.gauss(r)*sig*5;
   const S=(s.rec.D<100&&a.find(x=>x.ph==='S'))||a.find(x=>x.ph==='PP')||a.find(x=>x.ph==='S');if(S)s.picks[S.ph]=s.rec.pre+S.t+E.gauss(r)*sig*8;
   let bi=0,bm=0;for(let i=0;i<s.rec.data.length;i++)if(Math.abs(s.rec.data[i])>bm){bm=Math.abs(s.rec.data[i]);bi=i}measure(s,bi/s.rec.rate)}}recompute()},
 setEpi(p){G.epi=p;updateSide();draw()}};
window.__epiApp={tabs,show,cvs,E,DT,PHCOL,store,get mode(){return mode}};
init();
})();
