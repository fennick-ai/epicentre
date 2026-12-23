(function(){
'use strict';
const rad=Math.PI/180,$=(s)=>document.querySelector(s);
const E=EPI;
// Aki & Richards: x north, y east, z down
function vecs(st,di,ra){const f=st*rad,d=di*rad,l=ra*rad;
 return {n:[-Math.sin(d)*Math.sin(f),Math.sin(d)*Math.cos(f),-Math.cos(d)],
  v:[Math.cos(l)*Math.cos(f)+Math.cos(d)*Math.sin(l)*Math.sin(f),Math.cos(l)*Math.sin(f)-Math.cos(d)*Math.sin(l)*Math.cos(f),-Math.sin(d)*Math.sin(l)]}}
function dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]}
function pSign(m,g){return dot(g,m.n)*dot(g,m.v)}
function dirOf(az,inc){const a=az*rad,i=inc*rad;return [Math.sin(i)*Math.cos(a),Math.sin(i)*Math.sin(a),Math.cos(i)]}
function planeFrom(n,v){ // returns strike,dip,rake (deg) of plane with normal n, slip v
 if(n[2]>0){n=n.map(x=>-x);v=v.map(x=>-x)}
 let dip=Math.acos(Math.max(-1,Math.min(1,-n[2])))/rad,strike=(Math.atan2(-n[0],n[1])/rad+360)%360;
 const f=strike*rad,d=dip*rad,s=[Math.cos(f),Math.sin(f),0],w=[Math.cos(d)*Math.sin(f),-Math.cos(d)*Math.cos(f),-Math.sin(d)];
 const rake=Math.atan2(dot(v,w),dot(v,s))/rad;return {strike,dip,rake}}
function planes(st,di,ra){const m=vecs(st,di,ra);return [planeFrom(m.n,m.v),planeFrom(m.v,m.n)]}
function classify(st,di,ra){const r=((ra+540)%360)-180,ad=Math.abs(r);
 const dip=di;let t;
 if(ad<20||ad>160)t=(dip>75?'strike-slip':'mostly strike-slip');
 if(ad>=20&&ad<=160)t=r>0?(ad>70&&ad<110?'thrust (reverse)':'oblique thrust'):(ad>70&&ad<110?'normal':'oblique normal');
 if(ad<20||ad>160)return t+(r>0?(ad<20?' (left-lateral)':' (right-lateral)'):(ad<20?'':' (right-lateral)'));
 return t}
// fix lateral sign: rake 0 = left-lateral, +-180 = right-lateral
function lateral(r){r=((r+540)%360)-180;return Math.abs(r)<45?'left-lateral':Math.abs(r)>135?'right-lateral':''}
function kind(st,di,ra){const r=((ra+540)%360)-180,ad=Math.abs(r);
 if(ad<=25||ad>=155)return (di>=70?'vertical ':'')+'strike-slip, '+lateral(r);
 const base=r>0?'thrust (reverse)':'normal';const ob=(ad<70||ad>110)?'oblique ':'';
 return ob+base+(((ad<65)||(ad>115))?', with a '+lateral(r)+' component':'')}
const LEVELS=[
 {id:'b1',title:'Transform',mech:[320,90,180],nst:12,noise:0,brief:'The San Andreas: two blocks sliding past each other. A vertical fault gives a beachball split by two straight lines.'},
 {id:'b2',title:'Subduction',mech:[200,18,90],nst:12,noise:0,brief:'A low-angle thrust, like Tohoku. Compressions in the middle, dilatations around the edge.'},
 {id:'b3',title:'Pulling apart',mech:[10,55,-90],nst:12,noise:0,brief:'Normal faulting, Basin and Range. The centre goes the other way.'},
 {id:'b4',title:'Oblique',mech:[250,70,20],nst:14,noise:0,brief:'Haiti, 2010: mostly strike-slip with a bit of thrust. The plane picture is not symmetric any more.'},
 {id:'b5',title:'Sparse coverage',mech:[135,35,115],nst:8,noise:0,brief:'Only eight stations. Several mechanisms fit: find one, and see how many others fit too.'},
 {id:'b6',title:'Bad polarity',mech:[60,45,-60],nst:16,noise:2,brief:'Two stations had their polarity read wrong. The best answer leaves two mismatches. Which ones?'}];
let L=LEVELS[0],S=null,st=0,di=45,ra=0,pts=[],pass=false;
function build(l,seed){L=l;const r=E.rng(seed||(l.id.charCodeAt(1)*977));pts=[];const m=vecs(...l.mech);
 let guard=0;while(pts.length<l.nst&&guard++<2000){const az=r()*360,inc=8+Math.sqrt(r())*80;const g=dirOf(az,inc);const sg=pSign(m,g);if(Math.abs(sg)<0.12)continue; // avoid points sitting on a nodal line
  if(pts.some(p=>{const d=dirOf(p.az,p.inc);return dot(d,g)>Math.cos(14*rad)}))continue;pts.push({az,inc,pol:sg>0?1:-1})}
 const idx=pts.map((_,i)=>i).sort(()=>r()-.5).slice(0,l.noise||0);for(const i of idx)pts[i].pol*=-1,pts[i].bad=true;
 st=180;di=45;ra=0;pass=false;S={solved:false}}
function mism(){const m=vecs(st,di,ra);let k=0;for(const p of pts)if((pSign(m,dirOf(p.az,p.inc))>0?1:-1)!==p.pol)k++;return k}
function render(first){
 if(!S)build(LEVELS[0]);
 const store=__epiApp.store;
 $('#main').innerHTML=`<div class="row"><div class="left"><div class="box" style="display:flex;gap:16px;flex-wrap:wrap;justify-content:center"><canvas id="bb" class="cv" style="width:min(100%,470px);height:470px;max-width:470px;flex:none"></canvas>
  <div style="flex:1;min-width:230px"><h3>Fault plane</h3>
  <div class="small">Strike (compass direction of the fault trace, dip to its right)</div><input type="range" id="sst" min="0" max="359" value="${st}"><div id="vst" class="am"></div>
  <div class="small">Dip (0 flat … 90 vertical)</div><input type="range" id="sdi" min="1" max="90" value="${di}"><div id="vdi" class="am"></div>
  <div class="small">Rake (slip direction in the plane: 0 left-lateral, 90 thrust, ±180 right-lateral, −90 normal)</div><input type="range" id="sra" min="-180" max="180" value="${ra}"><div id="vra" class="am"></div>
  <p id="bres" style="font-size:18px"></p><div class="small" id="bdesc"></div>
  <div style="margin-top:8px"><button class="btn pri" id="bsub">Submit</button> <button class="btn" id="bflip">Swap to auxiliary plane</button> <button class="btn" id="brnd">Random mechanism</button></div></div></div></div>
 <div class="side"><div class="box"><div class="lvs" id="blv">${LEVELS.map((l,i)=>`<button data-i="${i}" class="${l.id===L.id?'on':''}"><small>${store[l.id]?'★'.repeat(store[l.id]):''}</small>${i+1}</button>`).join('')}</div><h2>${L.title}</h2><p>${L.brief}</p>
 <p class="small">A <b>beachball</b> is a lower-hemisphere view of the P-wave first motions radiating from the source. At each station the first motion is either <b>up</b> (compression, filled dot) or <b>down</b> (dilatation, open dot). The shaded quadrants are where the pattern says compression. Slide the fault plane until every filled dot lands in the shaded area and every open dot in the white.</p></div>
 <div class="box small"><h3>Why two planes?</h3>The pattern from a fault slipping is identical to that from a perpendicular <i>auxiliary</i> plane slipping the other way. First motions alone can't tell which is the real fault; you need geology, aftershocks or the finite shape of the rupture.</div></div></div>`;
 ['sst','sdi','sra'].forEach(id=>$('#'+id).oninput=()=>{st=+$('#sst').value;di=+$('#sdi').value;ra=+$('#sra').value;draw()});
 $('#blv').querySelectorAll('button').forEach(b=>b.onclick=()=>{build(LEVELS[+b.dataset.i]);render()});
 $('#bsub').onclick=submit;
 $('#bflip').onclick=()=>{const p=planes(st,di,ra)[1];st=Math.round(p.strike)%360;di=Math.max(1,Math.round(p.dip));ra=Math.round(p.rake);if(ra>180)ra-=360;$('#sst').value=st;$('#sdi').value=di;$('#sra').value=ra;draw()};
 $('#brnd').onclick=()=>{const sd=(Math.random()*1e9)|0,r=E.rng(sd);build({id:'b'+sd,title:'Random mechanism',mech:[r()*360,15+r()*75,-180+r()*360],nst:9+Math.floor(r()*7),noise:r()<.4?1:0,brief:'A freshly generated source.',random:true},sd);render()};
 draw()}
function draw(){
 const c=$('#bb');if(!c)return;const dpr=window.devicePixelRatio||1,W=c.clientWidth,H=c.clientHeight;c.width=W*dpr;c.height=H*dpr;const x=c.getContext('2d');x.setTransform(dpr,0,0,dpr,0,0);
 const cx=W/2,cy=H/2,R=Math.min(W,H)/2-14,m=vecs(st,di,ra);
 // shaded disk via ImageData at device resolution
 const n=Math.round(2*R*dpr),img=x.createImageData(n,n),d=img.data;
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const u=(i+.5)/n*2-1,v=1-(j+.5)/n*2,rr=Math.hypot(u,v);if(rr>1)continue;
  const inc=2*Math.asin(rr/Math.SQRT2),az=Math.atan2(u,v);const g=[Math.sin(inc)*Math.cos(az),Math.sin(inc)*Math.sin(az),Math.cos(inc)];const s=dot(g,m.n)*dot(g,m.v)>0;const k=(j*n+i)*4;
  if(s){d[k]=232;d[k+1]=165;d[k+2]=58}else{d[k]=239;d[k+1]=230;d[k+2]=212}d[k+3]=255}
 x.fillStyle='#17140f';x.fillRect(0,0,W,H);x.putImageData(img,cx*dpr-n/2,cy*dpr-n/2);
 x.strokeStyle='#efe6d4';x.lineWidth=2;x.beginPath();x.arc(cx,cy,R,0,7);x.stroke();
 x.fillStyle='#a39a86';x.font='bold 13px sans-serif';x.textAlign='center';x.fillText('N',cx,cy-R-3);x.fillText('S',cx,cy+R+12);x.fillText('E',cx+R+8,cy+4);x.fillText('W',cx-R-9,cy+4);
 // stations
 let bad=0;for(const p of pts){const r=Math.SQRT2*Math.sin(p.inc*rad/2),az=p.az*rad,X=cx+R*r*Math.sin(az),Y=cy-R*r*Math.cos(az);const ok=(pSign(m,dirOf(p.az,p.inc))>0?1:-1)===p.pol;if(!ok)bad++;
  x.beginPath();x.arc(X,Y,7.5,0,7);x.fillStyle=p.pol>0?'#14120f':'#fff';x.fill();x.lineWidth=2.5;x.strokeStyle=ok?'#2a2a2a':'#e2563f';x.stroke();if(!ok){x.strokeStyle='#e2563f';x.lineWidth=2;x.beginPath();x.arc(X,Y,11,0,7);x.stroke()}}
 $('#vst').textContent=st+'°';$('#vdi').textContent=di+'°';$('#vra').textContent=ra+'°';
 const pl=planes(st,di,ra);
 $('#bres').innerHTML=bad===0?'<span class="ok">All '+pts.length+' polarities fit.</span>':`<span class="${bad<=(L.noise||0)?'am':'bad'}">${bad} of ${pts.length} polarities don't fit.</span>${L.noise?' <span class="small">('+L.noise+' were misread)</span>':''}`;
 $('#bdesc').innerHTML=`<b>${kind(st,di,ra)}</b><br>Plane A: strike ${Math.round(pl[0].strike)}°, dip ${Math.round(pl[0].dip)}°, rake ${Math.round(pl[0].rake)}°<br>Plane B: strike ${Math.round(pl[1].strike)}°, dip ${Math.round(pl[1].dip)}°, rake ${Math.round(pl[1].rake)}°`;
 pass=bad<=(L.noise||0);S.bad=bad}
function ang(a,b){let d=Math.abs(a-b)%360;return d>180?360-d:d}
function submit(){if(!S||S.solved&&false)return;
 const bad=S.bad,t=planes(...L.mech),u=planes(st,di,ra);
 let best=1e9;for(const a of t)for(const b of u){const d=Math.max(ang(a.strike,b.strike),Math.abs(a.dip-b.dip),ang(a.rake,b.rake));best=Math.min(best,d)}
 let n=bad<=(L.noise||0)?(best<=20?3:2):(bad<=(L.noise||0)+2?1:0);
 if(!L.random){const store=__epiApp.store;store[L.id]=Math.max(store[L.id]||0,n);try{localStorage.setItem('epi_v1',JSON.stringify(store))}catch(e){}}
 const ov=document.createElement('div');ov.className='ov';
 ov.innerHTML=`<div class="card"><h2>${['Doesn\'t fit','Some fit','Fits the data','Matches the real fault'][n]}</h2><div class="stars" style="font-size:28px">${'★'.repeat(n)}<span style="opacity:.25">${'★'.repeat(3-n)}</span></div>
 <p>${bad===0?'Every polarity agrees.':bad+' polarities disagree'+(L.noise?' (the level has '+L.noise+' misreads built in).':'.')}</p>
 <p>The real mechanism: <b>${kind(...L.mech)}</b>. Strike ${L.mech[0]}°, dip ${L.mech[1]}°, rake ${L.mech[2]}°; its auxiliary plane is strike ${Math.round(t[1].strike)}°, dip ${Math.round(t[1].dip)}°, rake ${Math.round(t[1].rake)}°.</p>
 <p>${n===2?'Yours fits the polarities, but it is not close to either true plane: sparse data allows several answers.':n===3?'You are within 20° of one of the true planes.':''}</p>
 <button class="btn" id="bx">Close</button> ${LEVELS.indexOf(L)>=0&&LEVELS.indexOf(L)<LEVELS.length-1?'<button class="btn pri" id="bn">Next</button>':''}</div>`;
 document.body.appendChild(ov);$('#bx').onclick=()=>{ov.remove();render()};if($('#bn'))$('#bn').onclick=()=>{ov.remove();build(LEVELS[LEVELS.indexOf(L)+1]);render()}}
window.BEACH={render,build,LEVELS,get S(){return S},set(a,b,c){st=a;di=b;ra=c;if($('#sst')){$('#sst').value=a;$('#sdi').value=b;$('#sra').value=c;draw()}},mism,planes,submit,test(a,b,c){st=a;di=b;ra=c;return mism()}};
})();
