(function(root){
'use strict';
const R=6371, RCMB=3482, RICB=1218, KM=Math.PI*R/180; // km per degree
// ---- radial Earth model (IASP91/ak135-like, simplified): depth km, vp, vs
const NODES=[[0,5.8,3.36],[20,5.8,3.36],[20,6.5,3.75],[35,6.5,3.75],[35,8.04,4.47],[120,8.05,4.5],[210,8.3,4.52],[410,9.03,4.87],[410,9.36,5.07],[660,10.2,5.6],[660,10.79,5.96],[2889,13.7,7.26],[2889,8.0,0],[5153,10.3,0],[5153,11.0,3.5],[6371,11.26,3.67]];
function vel(wave,r){const d=R-r;let k=wave==='S'?2:1;
 for(let i=0;i<NODES.length-1;i++){const a=NODES[i],b=NODES[i+1];if(d>=a[0]&&d<=b[0]&&b[0]>a[0]){const f=(d-a[0])/(b[0]-a[0]);return a[k]+f*(b[k]-a[k])}}
 return NODES[NODES.length-1][k]}
// shell radii
const SH=[];{const ds=[];for(let d=0;d<6371;d+=5)ds.push(d);ds.push(2889,5153,6371);ds.sort((a,b)=>a-b);const u=ds.filter((d,i)=>i===0||d!==ds[i-1]);for(const d of u)SH.push(R-d)}
// trace a ray of parameter p (s/rad) downward from the surface.
// wave 'P' or 'S' in the mantle; below the CMB the ray is always P (S converts: SKS).
function ray(p,wave,wantPath){
 let Dm=0,Tm=0,Dc=0,Tc=0,entered=false,inner=false,turned=false,path=wantPath?[[0,R]]:null,ang=0;
 for(let i=0;i<SH.length-1;i++){
  const r1=SH[i],r2=SH[i+1],rm=(r1+r2)/2;
  let w=wave;if(rm<RCMB){w='P';entered=true;if(rm<RICB)inner=true}
  const v=vel(w,rm);const s1=p*v/r1,s2=p*v/r2;
  if(s1>=1){turned=true;break}
  if(s2>=1){ // turns inside this shell: integrate to the turning radius approx r=p*v
   const rt=Math.max(r2,p*v);const st=Math.min(1,p*v/rt);const da=Math.asin(st)-Math.asin(s1),dt=(r1*Math.sqrt(1-s1*s1)-rt*Math.sqrt(1-st*st))/v;
   if(entered){Dc+=da;Tc+=dt}else{Dm+=da;Tm+=dt}ang+=da;if(path)path.push([ang,rt]);turned=true;break}
  const da=Math.asin(s2)-Math.asin(s1),dt=(r1*Math.sqrt(1-s1*s1)-r2*Math.sqrt(1-s2*s2))/v;
  if(rm<RCMB){Dc+=da;Tc+=dt}else{Dm+=da;Tm+=dt}
  ang+=da;if(path)path.push([ang,r2]);
  if(i===SH.length-2){turned=true}
 }
 // Dm,Dc in rad; mantle leg is whole down-leg to CMB or turning
 return {Dm:Dm*180/Math.PI,Tm,Dc:Dc*180/Math.PI,Tc,entered,inner,path,p}}
// ---- build travel-time tables
let TAB=null;
function build(){
 if(TAB)return TAB;
 const T={P:[],S:[],PP:[],SS:[],PcP:[],ScS:[],PKP:[],SKS:[],PKIKP:[]};
 const pmaxP=R/vel('P',R-1e-6)*0.9995,pmaxS=R/vel('S',R-1e-6)*0.9995;
 function sweep(wave,pmax){const out=[];for(let p=pmax;p>1;p-=(p>600?1:p>200?0.25:0.1)){const q=ray(p,wave);out.push(q)}return out}
 const sp=sweep('P',pmaxP),ss=sweep('S',pmaxS);
 for(const q of sp){const d=2*(q.Dm+q.Dc),t=2*(q.Tm+q.Tc);
  if(!q.entered){T.P.push({d,t,p:q.p});T.PP.push({d:2*d,t:2*t,p:q.p})}
  else{T.PKP.push({d,t,p:q.p});if(q.inner)T.PKIKP.push({d,t,p:q.p});T.PcP.push({d:2*q.Dm,t:2*q.Tm,p:q.p})}}
 for(const q of ss){const d=2*(q.Dm+q.Dc),t=2*(q.Tm+q.Tc);
  if(!q.entered){T.S.push({d,t,p:q.p});T.SS.push({d:2*d,t:2*t,p:q.p})}
  else{T.SKS.push({d,t,p:q.p});T.ScS.push({d:2*q.Dm,t:2*q.Tm,p:q.p})}}
 // diffracted branches along the CMB
 const lastP=T.P[T.P.length-1],lastS=T.S[T.S.length-1];
 T.PdiffStart=lastP;T.SdiffStart=lastS;
 T.pdiffRate=KM*0+Math.PI*RCMB/180/vel('P',RCMB+1);T.sdiffRate=Math.PI*RCMB/180/vel('S',RCMB+1);
 TAB=T;return T}
function interp(arr,D){ // all travel times at distance D along a branch (list), min returned
 let best=null,bp=null;
 for(let i=0;i<arr.length-1;i++){const a=arr[i],b=arr[i+1];if((a.d-D)*(b.d-D)<=0&&a.d!==b.d){const f=(D-a.d)/(b.d-a.d);const t=a.t+f*(b.t-a.t);if(best===null||t<best){best=t;bp=a.p+f*(b.p-a.p)}}}
 return best===null?null:{t:best,p:bp}}
// travel time of a named phase at distance D (deg), or null. 'P' is the first P-type arrival, 'S' the direct/diffracted S.
function tt(ph,D){const T=build();D=Math.max(0.01,Math.min(180,D));
 const g=(a)=>{const r=interp(T[a],D);return r?r.t:null};
 switch(ph){
  case 'P':{const c=[g('P'),g('PKP')];if(D>T.PdiffStart.d&&D<=125)c.push(T.PdiffStart.t+(D-T.PdiffStart.d)*T.pdiffRate);const v=c.filter(x=>x!==null);return v.length?Math.min(...v):null}
  case 'S':{const x=g('S');if(x!==null)return x;if(D>T.SdiffStart.d&&D<=125)return T.SdiffStart.t+(D-T.SdiffStart.d)*T.sdiffRate;return null}
  case 'PP':return D>25?g('PP'):null;
  case 'SS':return D>25?g('SS'):null;
  case 'PcP':return D<75?g('PcP'):null; // beyond ~75 deg PcP merges with PKP
  case 'ScS':return D<80?g('ScS'):null;
  case 'PKP':{if(D<110)return null;return g('PKP')}
  case 'SKS':{if(D<65)return null;return g('SKS')}
  case 'PKIKP':{if(D<110)return null;return g('PKIKP')}
 }return null}
// is a phase strongly present or only a weak diffracted arrival?
function isDiff(ph,D){const T=build();return (ph==='P'&&D>T.PdiffStart.d&&D<=125&&g2(T.P,D)===null)||(ph==='S'&&D>T.SdiffStart.d&&g2(T.S,D)===null)}
function g2(a,D){return interp(a,D)}
const PHASES=['P','S','PP','SS','PcP','ScS','SKS','PKP','PKIKP'];
function present(D){const o=[];for(const ph of PHASES){const t=tt(ph,D);if(t===null)continue;if((ph==='PKP'||ph==='PKIKP')&&Math.abs(t-tt('P',D))<1.0&&o.some(a=>a.ph==='P'))continue;if(ph==='PKIKP'&&o.some(a=>a.ph==='PKP'&&Math.abs(a.t-t)<1))continue;o.push({ph,t})}return o.sort((a,b)=>a.t-b.t)}
// differential time -> distance candidates
function distFromDiff(phA,phB,dt,lo,hi){lo=lo||0.5;hi=hi||180;const out=[];let prev=null;
 for(let D=lo;D<=hi+1e-9;D+=0.1){const a=tt(phA,D),b=tt(phB,D);if(a===null||b===null){prev=null;continue}const f=(b-a)-dt;
  if(prev!==null&&Math.abs(f-prev.f)<30&&prev.f*f<=0&&prev.f!==f){const k=prev.f/(prev.f-f);out.push(prev.D+k*(D-prev.D))}prev={D,f}}
 return out}
// ---- sphere geometry
const rad=Math.PI/180;
function gcd(a,b){const f1=a.lat*rad,f2=b.lat*rad,dl=(b.lon-a.lon)*rad;
 const x=Math.sin((f2-f1)/2)**2+Math.cos(f1)*Math.cos(f2)*Math.sin(dl/2)**2;return 2*Math.asin(Math.min(1,Math.sqrt(x)))/rad}
function dest(a,az,D){const f1=a.lat*rad,l1=a.lon*rad,A=az*rad,d=D*rad;
 const f2=Math.asin(Math.sin(f1)*Math.cos(d)+Math.cos(f1)*Math.sin(d)*Math.cos(A));
 const l2=l1+Math.atan2(Math.sin(A)*Math.sin(d)*Math.cos(f1),Math.cos(d)-Math.sin(f1)*Math.sin(f2));
 let lo=l2/rad;lo=((lo+540)%360)-180;return {lat:f2/rad,lon:lo}}
function azimuth(a,b){const f1=a.lat*rad,f2=b.lat*rad,dl=(b.lon-a.lon)*rad;return (Math.atan2(Math.sin(dl)*Math.cos(f2),Math.cos(f1)*Math.sin(f2)-Math.sin(f1)*Math.cos(f2)*Math.cos(dl))/rad+360)%360}
// ---- random
function rng(seed){let a=seed>>>0;return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function gauss(r){let u=0,v=0;while(!u)u=r();v=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)}
function ricker(t,f){const a=Math.PI*f*t;return (1-2*a*a)*Math.exp(-a*a)}
// ---- magnitudes
const MAG={
 // local Wood-Anderson magnitude (Hutton & Boore 1987); A in mm zero-to-peak, r hypocentral km
 ml(Amm,r){return Math.log10(Amm)+1.11*Math.log10(r/100)+0.00189*(r-100)+3.0},
 mlAmp(ml,r){return Math.pow(10,ml-3-1.11*Math.log10(r/100)-0.00189*(r-100))},
 // surface-wave magnitude (IASPEI): A in micrometres, T in s, D degrees
 ms(Aum,T,D){return Math.log10(Aum/T)+1.66*Math.log10(D)+3.3},
 msAmp(ms,D,T){return (T||20)*Math.pow(10,ms-3.3-1.66*Math.log10(D))},
 energyJ(M){return Math.pow(10,1.5*M+4.8)}
};
// ---- synthetic seismograms
// ev: {lat,lon,mag,dur}; st:{lat,lon}; opts:{rate,pre,seed,noise}. Returns {rate,pre,data(Float32Array),arr:[{ph,t,diff}],D,units}
function synthGlobal(ev,st,o){
 const D=gcd(ev,st),r=rng(o.seed),rate=o.rate||2,pre=o.pre!=null?o.pre:90+r()*200;
 const arr=present(D),dkm=D*KM;
 const lrEnd=dkm/2.9,len=Math.min(7500,Math.ceil(pre+lrEnd+500));
 const n=len*rate,data=new Float32Array(n);
 const As=MAG.msAmp(ev.mag,Math.max(D,2));
 const rel={P:0.10,PP:0.16,PcP:0.05,PKP:0.09,PKIKP:0.07,S:0.30,SS:0.55,ScS:0.18,SKS:0.2};
 const dur=ev.dur!=null?ev.dur:Math.pow(10,0.5*ev.mag-2.4);
 const K=Math.max(1,Math.min(12,Math.round(dur/6)));
 const subs=[];for(let k=0;k<K;k++)subs.push({d:k===0?0:r()*dur,a:(0.6+0.8*r())*(k===0?1:0.9)});
 const sgn=()=>r()<0.5?-1:1;
 const T0=build();
 const spread=Math.pow(Math.max(0.25,Math.sin(Math.max(D,1)*rad)),-0.5)*0.6;
 for(const a of arr){
  let amp=As*(rel[a.ph]||0.1)/Math.sqrt(K)*Math.min(2.5,spread+0.2)*1.4;
  const diff=isDiff(a.ph,D);if(diff)amp*=0.25;
  if(a.ph==='PKP'||a.ph==='PKIKP'){if(D<143&&a.ph==='PKP')amp*=1.3}
  a.diff=diff;const f=(a.ph[0]==='S'||a.ph==='ScS')?0.09:0.17,pol=sgn();
  a.amp=amp;
  for(const s of subs){const c=(pre+a.t+s.d)*rate,w=Math.ceil(2.5/f*rate);
   for(let i=Math.max(0,Math.floor(c-w));i<Math.min(n,c+w);i++)data[i]+=pol*amp*s.a*ricker((i-c)/rate,f)*(a.diff?1:1)}
  // short coda behind big phases
  if(a.ph==='S'||a.ph==='SS'||a.ph==='P'||a.ph==='PP'){const c0=(pre+a.t)*rate,L=Math.min(n-c0,(a.ph[0]==='S'?180:90)*rate);for(let i=0;i<L;i++){const k=c0+i;if(k<n)data[k|0]+=amp*0.18*gauss(r)*Math.exp(-i/rate/(a.ph[0]==='S'?55:30))*0.5}}}
 // Rayleigh wave train, dispersive
 const comps=[];for(let T=14;T<=130;T*=1.07){const u=Math.max(2.8,Math.min(4.15,2.6+0.0125*T+(T>90?0.2:0)));const w=Math.exp(-Math.pow(Math.log(T/21)/0.45,2)/2);comps.push({T,t:dkm/u,w,ph:r()*6.283})}
 let As2=0;const lr=new Float32Array(n);const surfStart=dkm/4.2;
 for(const c of comps){const sig=Math.max(20,c.T*1.8+0.02*c.t),c0=(pre+c.t)*rate;const wd=Math.ceil(3.2*sig*rate);
  for(let i=Math.max(0,Math.floor(c0-wd));i<Math.min(n,c0+wd);i++){const t=(i-c0)/rate;lr[i]+=c.w*Math.exp(-t*t/(2*sig*sig))*Math.cos(2*Math.PI*t/c.T+c.ph)}}
 let mx=1e-9;for(let i=0;i<n;i++)mx=Math.max(mx,Math.abs(lr[i]));
 const lrA=As*Math.min(3,spread+0.4)/Math.max(0.6,Math.min(2.5,spread+0.4))*1.0/1;
 // calibrate: measure the biggest peak and its period the way a reader would, then scale so Ms comes out right
 let pk=0,pi=0;for(let i=0;i<n;i++)if(Math.abs(lr[i])>pk){pk=Math.abs(lr[i]);pi=i}
 let l=pi,rr=pi;const sg=Math.sign(lr[pi]);while(l>0&&Math.sign(lr[l])===sg)l--;while(rr<n-1&&Math.sign(lr[rr])===sg)rr++;let r2=rr;while(r2<n-1&&Math.sign(lr[r2])===-sg)r2++;
 const Tm=Math.max(8,((rr-l)+(r2-rr))/rate);const Acal=MAG.msAmp(ev.mag,Math.max(D,2),Tm);
 for(let i=0;i<n;i++)data[i]+=lr[i]/Math.max(pk,1e-9)*Acal;As2=Acal;
 // microseisms + noise
 const nz=o.noise!=null?o.noise:0.4,base=Math.max(0.02,As*0.0008)*0+nz*Math.max(0.05,Math.min(As*0.02,3))*0+nz*(o.noiseAbs||0.35);
 const ph1=r()*6.28,ph2=r()*6.28,ph3=r()*6.28;let lp=0;
 for(let i=0;i<n;i++){const t=i/rate;lp=lp*0.9+0.1*gauss(r);
  data[i]+=base*(1.0*Math.sin(2*Math.PI*t/6.8+ph1+0.3*Math.sin(t/37))+0.7*Math.sin(2*Math.PI*t/13+ph2)+0.4*Math.sin(2*Math.PI*t/4.1+ph3)+1.4*lp)}
 // also tail coda of surface waves
 return {rate,pre,data,arr,D,units:'µm',len,As:As2,kind:'global'}}
// local synth. ev:{x,y,z,ml,t0}; st:{x,y}; vp,vs. events array supported
function synthLocal(evs,st,o){
 const r=rng(o.seed),rate=o.rate||40,len=o.len||100,n=len*rate,data=new Float32Array(n);
 const info=[];
 for(const ev of evs){const dx=ev.x-st.x,dy=ev.y-st.y,rr=Math.sqrt(dx*dx+dy*dy+ev.z*ev.z),rh=Math.sqrt(dx*dx+dy*dy);
  const tp=ev.t0+rr/o.vp,ts=ev.t0+rr/o.vs,A=MAG.mlAmp(ev.ml,Math.max(rr,3));
  const pol=r()<0.5?-1:1,f=2.4;
  const wp=Math.ceil(2.5/f*rate);
  const put=(tc,amp,ff,sg)=>{const c=tc*rate,w=Math.ceil(2.6/ff*rate);for(let i=Math.max(0,Math.floor(c-w));i<Math.min(n,c+w);i++)data[i]+=sg*amp*ricker((i-c)/rate,ff)}
  put(tp,A*0.32,2.6,pol);put(tp+0.45,A*0.18,2.1,-pol);put(tp+0.9,A*0.1,2.4,pol);
  put(ts,A*0.9,1.5,r()<0.5?-1:1);put(ts+0.5,A*0.7,1.3,pol);put(ts+1.1,A*0.55,1.7,-pol);
  // coda from S onwards
  const c0=Math.floor(ts*rate),tau=6+ev.ml*2.5;let lp=0;
  for(let i=c0;i<n;i++){const t=(i-c0)/rate;lp=0.6*lp+0.4*gauss(r);data[i]+=A*0.28*lp*Math.exp(-t/tau)*(1-Math.exp(-t/0.6))}
  // P coda small
  const p0=Math.floor(tp*rate);for(let i=p0;i<Math.min(n,c0);i++){const t=(i-p0)/rate;data[i]+=A*0.06*gauss(r)*Math.exp(-t/2)}
  info.push({tp,ts,A,rr,rh,target:!!ev.target})}
 const nz=o.noise!=null?o.noise:0.2,base=nz*(o.noiseAbs||0.012);
 const p1=r()*6.28,p2=r()*6.28;let lp=0;
 for(let i=0;i<n;i++){const t=i/rate;lp=lp*0.85+0.15*gauss(r);data[i]+=base*(0.9*Math.sin(2*Math.PI*t*0.22+p1)+0.6*Math.sin(2*Math.PI*t*0.37+p2)+1.6*lp+0.7*gauss(r))}
 return {rate,pre:0,data,info,units:'mm',len,kind:'local'}}
// sonify a record: speed-up factor so trace plays at audible pitch
function pFor(ph,D){const T=build();let r=null;
 if(ph==='P'||ph==='PKP'||ph==='PKIKP'||ph==='PP'||ph==='PcP'){const key=ph==='PP'?'PP':ph==='PcP'?'PcP':ph==='P'?'P':ph;r=interp(T[key],D);if(!r&&ph==='P')r=interp(T.PKP,D)}
 else{const key=ph;r=interp(T[key],D);if(!r&&ph==='S')r=interp(T.S,D)}
 return r?r.p:null}
const E={pFor,vel,ray,build,tt,present,distFromDiff,gcd,dest,azimuth,rng,gauss,MAG,synthGlobal,synthLocal,KM,R,RCMB,RICB,PHASES,SH,isDiff,NODES};
if(typeof module!=='undefined')module.exports=E;else root.EPI=E;
})(typeof window!=='undefined'?window:this);
