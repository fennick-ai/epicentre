const E=require('../core.js');
const t0=Date.now();E.build();console.log('build ms',Date.now()-t0);
for(const D of [10,20,30,40,60,80,95,103,110,120,130,140,150,170]){
 console.log(D,E.PHASES.map(p=>{const t=E.tt(p,D);return p+':'+(t===null?'-':(t/60).toFixed(2)+'m')}).join(' '))}
const T=E.build();console.log('P ends',T.PdiffStart.d.toFixed(1),'S ends',T.SdiffStart.d.toFixed(1));
const mnmx=T.PKP.map(x=>x.d);console.log('PKP d range',Math.min(...mnmx).toFixed(1),Math.max(...mnmx).toFixed(1));
console.log('S-P@30',E.tt('S',30)-E.tt('P',30),'cands',E.distFromDiff('P','S',E.tt('S',30)-E.tt('P',30)));
