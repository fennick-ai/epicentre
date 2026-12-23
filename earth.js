(function(){
'use strict';
const E=EPI,$=(s)=>document.querySelector(s);
const COL={P:'#e8a53a',S:'#6aa4e0',PP:'#7fcf7f',SS:'#e07ab0',PcP:'#58b8a8',ScS:'#c8a0ff',SKS:'#ff9a6a',PKP:'#a6e06a',PKIKP:'#e0e060'};
let D=60,on={P:1,S:1,PP:0,SS:0,PcP:0,SKS:0,PKP:1,ScS:0};
function cv(c){const dpr=window.devicePixelRatio||1,w=c.clientWidth,h=c.clientHeight;if(c.width!==Math.round(w*dpr)||c.height!==Math.round(h*dpr)){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr)}const x=c.getContext('2d');x.setTransform(dpr,0,0,dpr,0,0);return [x,w,h]}
function pathFor(ph,Dd){
 const wave=(ph[0]==='S'&&ph!=='SKS'&&ph!=='SKS')||ph==='ScS'||ph==='SKS'?'S':'P';
 let key=ph==='PKIKP'?'PKP':ph;const p=E.pFor(key==='P'&&Dd>115?'PKP':key,Dd);if(p==null)return null;
 const q=E.ray(p,wave,true);let pts=q.path;
 if(ph==='PcP'||ph==='ScS'){const i=pts.findIndex(a=>a[1]<=E.RCMB+0.5);pts=pts.slice(0,i<0?pts.length:i+1)}
 const top=pts[pts.length-1][0];const full=pts.concat(pts.slice(0,-1).reverse().map(a=>[2*top-a[0],a[1]]));
 if(ph==='PP'||ph==='SS'){const o=full.map(a=>[a[0]+2*top,a[1]]);return full.concat(o.slice(1))}
 return full}
function render(){
 $('#main').innerHTML=`<div class="row"><div class="left"><div class="box" style="padding:6px"><canvas id="ec" class="cv" style="height:520px"></canvas></div><div class="box" style="padding:6px"><canvas id="tc" class="cv" style="height:300px"></canvas></div></div>
 <div class="side"><div class="box"><h2>The Earth, traced</h2><p class="small">These ray paths and times come from stepping a wave through a layered Earth (5 km shells, Snell's law in spherical geometry). Nothing here is looked up from a table. Drag the slider to move the station round the planet.</p>
 <h3 style="margin-top:10px">Distance Δ</h3><input type="range" id="ds" min="1" max="180" step="0.5" value="${D}"><div style="font-size:22px;color:var(--amber)" id="dv"></div><div class="small" id="dk"></div>
 <h3 style="margin-top:10px">Phases</h3><div class="tools" id="phs">${Object.keys(on).map(k=>`<button data-k="${k}" style="border-left:4px solid ${COL[k]}">${k}</button>`).join('')}</div></div>
 <div class="box"><h3>Arrivals at this distance</h3><div id="arr"></div></div>
 <div class="box small" id="note"></div></div></div>`;
 $('#ds').oninput=e=>{D=+e.target.value;draw()};
 document.querySelectorAll('#phs button').forEach(b=>b.onclick=()=>{on[b.dataset.k]^=1;draw()});
 window.onresize=draw;window.onkeydown=null;draw()}
function draw(){
 const [x,w,h]=cv($('#ec'));x.clearRect(0,0,w,h);const cx=w/2,cy=h/2,Rp=Math.min(w,h)/2-22;
 const P=(th,r)=>[cx+r/E.R*Rp*Math.sin(th),cy-r/E.R*Rp*Math.cos(th)];
 const disc=(r,c)=>{x.fillStyle=c;x.beginPath();x.arc(cx,cy,r/E.R*Rp,0,7);x.fill()};
 disc(E.R,'#5b3f2b');disc(E.R-35,'#6a4a30');disc(E.RCMB,'#c0762a');disc(E.RICB,'#e0d090');
 x.strokeStyle='#ffffff22';for(const dd of [410,660]){x.beginPath();x.arc(cx,cy,(E.R-dd)/E.R*Rp,0,7);x.stroke()}
 x.fillStyle='#ffffff99';x.font='11px sans-serif';x.textAlign='center';x.fillText('mantle',cx,cy-E.RCMB/E.R*Rp-(E.R-E.RCMB)/E.R*Rp*0.45);x.fillText('liquid outer core (no S)',cx,cy-E.RICB/E.R*Rp-12);x.fillText('inner core',cx,cy+4);x.textAlign='left';
 // source and station
 const src=P(0,E.R),stn=P(D*Math.PI/180,E.R);x.fillStyle='#ff5a3a';x.beginPath();x.arc(src[0],src[1],6,0,7);x.fill();x.fillStyle='#fff';x.fillText('quake',src[0]+9,src[1]-4);
 x.fillStyle='#e8a53a';x.beginPath();x.moveTo(stn[0],stn[1]-8);x.lineTo(stn[0]-6,stn[1]+4);x.lineTo(stn[0]+6,stn[1]+4);x.fill();
 const unused=[];
 for(const k in on){if(!on[k])continue;const t=E.tt(k,D);const pts=t!=null?pathFor(k,D):null;if(!pts){unused.push(k);continue}
  x.strokeStyle=COL[k];x.lineWidth=2;x.beginPath();pts.forEach((a,i)=>{const q=P(a[0]*1,a[1]);i?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1])});x.stroke()}
 x.lineWidth=1;
 $('#dv').textContent=D.toFixed(1)+'°';$('#dk').textContent=`${Math.round(D*E.KM).toLocaleString()} km along the surface`;
 document.querySelectorAll('#phs button').forEach(b=>b.classList.toggle('on',!!on[b.dataset.k]));
 const pres=E.present(D);const t0=pres.length?pres[0].t:0;
 $('#arr').innerHTML='<table>'+'<tr><th>phase</th><th>time</th><th>after P</th></tr>'+pres.map(a=>`<tr><td style="color:${COL[a.ph]};text-align:left">${a.ph}</td><td>${Math.floor(a.t/60)}:${String(Math.round(a.t%60)).padStart(2,'0')}</td><td>+${Math.round(a.t-t0)} s</td></tr>`).join('')+'</table>';
 const T=E.build();let note='';
 if(D>T.PdiffStart.d&&D<143)note=`<b>P shadow zone.</b> The liquid outer core refracts rays so strongly that no direct P reaches ${T.PdiffStart.d.toFixed(0)}°–143°. Only a weak P diffracted along the core–mantle boundary (Pdiff) arrives.`;
 else if(D>=143)note='Beyond 143° the first arrival is PKP, a P wave that went through the core, and PKIKP, through the inner core.';
 else if(D>T.SdiffStart.d)note='No direct S beyond about '+T.SdiffStart.d.toFixed(0)+'°: S can\'t go through liquid. SKS (S → P in the core → S) still arrives.';
 else note='At this distance the P ray bottoms out in the mantle. Notice that ray paths curve upward: wave speed increases with depth.';
 if(unused.length)note+=`<br><span class="small">No ${unused.join(', ')} at this distance.</span>`;
 $('#note').innerHTML=note;
 // chart
 const [y,cw,ch]=cv($('#tc'));y.clearRect(0,0,cw,ch);const ml=44,mb=22,X=d=>ml+d/180*(cw-ml-10),Y=t=>ch-mb-t/3000*(ch-mb-10);
 y.strokeStyle='#33291f';y.fillStyle='#a39a86';y.font='11px sans-serif';
 for(let m=0;m<=50;m+=10){y.beginPath();y.moveTo(ml,Y(m*60));y.lineTo(cw-10,Y(m*60));y.stroke();y.fillText(m+' min',4,Y(m*60)+4)}
 for(let d=0;d<=180;d+=30){y.beginPath();y.moveTo(X(d),Y(0));y.lineTo(X(d),Y(3000));y.stroke();y.fillText(d+'°',X(d)-8,ch-6)}
 y.fillStyle='rgba(226,86,63,.12)';y.fillRect(X(T.PdiffStart.d),Y(3000),X(143)-X(T.PdiffStart.d),Y(0)-Y(3000));
 for(const k of ['P','S','PP','SS','PcP','ScS','SKS','PKP']){const arr=T[k];y.strokeStyle=COL[k];y.lineWidth=on[k]?2.4:1.2;y.globalAlpha=on[k]?1:0.55;y.beginPath();arr.forEach((a,i)=>{i?y.lineTo(X(a.d),Y(a.t)):y.moveTo(X(a.d),Y(a.t))});y.stroke();
  const m=arr[Math.floor(arr.length*0.45)];y.fillStyle=COL[k];y.globalAlpha=1;y.fillText(k,X(m.d)+4,Y(m.t)-4)}
 y.lineWidth=1;y.setLineDash([4,4]);y.strokeStyle=COL.P;y.beginPath();y.moveTo(X(T.PdiffStart.d),Y(T.PdiffStart.t));y.lineTo(X(120),Y(T.PdiffStart.t+(120-T.PdiffStart.d)*T.pdiffRate));y.stroke();y.setLineDash([]);
 y.strokeStyle='#fff';y.beginPath();y.moveTo(X(D),Y(0));y.lineTo(X(D),Y(3000));y.stroke();
 for(const a of pres){y.fillStyle=COL[a.ph];y.beginPath();y.arc(X(D),Y(a.t),4,0,7);y.fill()}
 y.fillStyle='#a39a86';y.fillText('travel time vs distance (shaded: P shadow zone)',ml+6,14)}
function learn(){$('#main').innerHTML=`<div class="prose box"><h2>Reading a seismogram</h2>
<p>A fault slips and the rock around it rings. Two kinds of wave outrun everything else through the body of the Earth. <b>P</b> waves push and pull in the direction they travel (like sound), at about 6 km/s in the crust and 8 to 14 km/s deeper down. <b>S</b> waves shear the rock sideways, about 1.7 times slower, and they can't travel through liquid. After them come the <b>surface waves</b>, slower still, which carry most of the energy and make the biggest wiggles on a distant record.</p>
<h3>Distance from S−P</h3><p>If you are <i>d</i> km away, P arrives after <i>d/Vp</i> and S after <i>d/Vs</i>. The gap is <i>d(1/Vs − 1/Vp)</i>, so <i>d = (S−P)·Vp/(Vp/Vs − 1)</i>. With Vp/Vs ≈ 1.73 that is roughly 8 km for every second of gap. One station gives you a circle. The origin time is gone, but you don't need it.</p>
<h3>The Wadati diagram</h3><p>If you don't know Vp/Vs, plot S−P against P arrival time for several stations. The points fall on a straight line with slope Vp/Vs − 1, and the line hits zero at the origin time. Nobody needs a map for that.</p>
<h3>Teleseisms and the core</h3><p>For a quake thousands of km away the waves dive deep and the Earth is no longer uniform. Speed generally increases with depth, so rays curve back up (that's why a P wave can come out at 10,000 km). At 2,889 km depth the mantle ends and the liquid outer core begins: P slows sharply, rays bend towards the centre, and between about 98° and 143° no direct P arrives at all: that is the <b>shadow zone</b>, how Oldham and Gutenberg found the core. Inge Lehmann's inner core came from faint P arrivals inside that shadow.</p>
<p>The <b>Earth</b> tab shows the same rays that generate the seismograms in this game. The phase names: P/S from the source up; <b>PP, SS</b> bounce once at the surface; <b>PcP, ScS</b> reflect off the core; <b>PKP</b> goes through the core as P; <b>SKS</b> is S in the mantle, P through the core, then S again; <b>PKIKP</b> passes through the solid inner core.</p>
<h3>Magnitude</h3><p>Richter's idea: compare the biggest swing with that of a reference quake at the same distance, on a log scale. Locally (ML) you correct amplitude for distance (the table in this game uses Hutton–Boore). For distant quakes, the surface-wave magnitude Ms = log(A/T) + 1.66 log Δ + 3.3 uses amplitude A in micrometres and the period T (about 20 s). Each whole number of magnitude is ten times the ground motion and about thirty-two times the energy: a magnitude 9 releases the energy of a thousand magnitude 6s.</p>
<h3>Beachballs</h3><p>Besides where and how big, the first motion of P tells you <i>how the fault moved</i>. Stations in some directions feel a push (the ground moves up first), others a pull. Plot them on the lower half of the focal sphere and the sign pattern splits into four quadrants separated by two perpendicular nodal planes: one is the fault, one is a decoy. The <b>Beachball</b> tab lets you slide strike, dip and rake until the quadrants fit the polarities.</p><h3>Tips</h3><ul><li>Zoom right in on the onset. P is a small kink out of the noise, and the start matters more than the peak.</li><li>The biggest wiggle is not S: it is the surface waves (on global records).</li><li>In global mode, picking both P and S works up to about 100°. Beyond that S is gone: pick P, PP, SKS or PKP and the game uses those pairs.</li><li>The circles can be wrong in a consistent way if you mislabel a phase. If they don't meet, check what you picked.</li><li>The <b>♫ Listen</b> button plays the visible stretch of trace as sound, sped up thousands of times: seismologists really do this.</li></ul></div>`}
window.EARTH={render,learn};
})();
