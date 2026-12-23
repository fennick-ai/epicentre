(function(root){
// very coarse hand-drawn coastlines [lon,lat] -- good enough to find your way
const COAST=[
// North America
[[-168,66],[-165,60],[-155,58],[-148,60],[-140,60],[-130,52],[-124,48],[-124,40],[-120,34],[-117,32],[-112,27],[-110,23],[-105,20],[-97,16],[-92,15],[-86,12],[-83,9],[-79,8],[-80,9],[-83,15],[-88,16],[-87,21],[-90,21],[-97,22],[-97,27],[-90,29.5],[-84,30],[-82,27],[-80,25.5],[-81,31],[-76,35],[-74,40],[-70,42],[-66,44],[-60,46],[-65,49],[-56,52],[-60,55],[-62,58],[-70,60],[-78,62],[-85,56],[-93,58],[-95,62],[-85,69],[-100,68],[-115,68],[-130,70],[-145,70],[-156,71],[-165,68]],
// Greenland
[[-55,60],[-45,60],[-30,68],[-20,72],[-20,80],[-40,83],[-60,82],[-72,78],[-58,70]],
// South America
[[-77,9],[-72,12],[-62,10],[-52,5],[-50,0],[-35,-5],[-39,-14],[-41,-22],[-48,-26],[-53,-34],[-58,-38],[-65,-41],[-66,-48],[-69,-52],[-68,-55],[-73,-52],[-75,-46],[-73,-37],[-71,-30],[-70,-18],[-76,-14],[-81,-5],[-80,0],[-78,5]],
// Eurasia
[[-9,43],[-9,37],[-5,36],[0,38],[3,43],[7,43.5],[10,44],[16,38],[18,40],[13,45],[19,42],[23,37],[26,40],[29,41],[36,36],[35,33],[34,28],[39,21],[43,13],[52,16],[59,22],[57,26],[50,30],[48,29],[56,26.5],[62,25],[67,25],[72,21],[77,8],[80,15],[87,21],[92,22],[94,17],[98,8],[100,13],[103,10],[105,9],[107,12],[108,16],[106,20],[110,21],[117,24],[122,30],[121,37],[125,39],[129,35],[129,41],[135,44],[141,52],[140,58],[155,59],[160,62],[163,58],[160,53],[156,51],[162,57],[170,60],[180,65],[180,69],[160,70],[140,72],[120,73],[105,78],[90,76],[70,73],[68,69],[55,68],[45,68],[40,66],[33,69],[25,71],[15,69],[5,62],[5,58],[10,59],[12,56],[9,55],[14,54],[21,55],[24,59],[30,60],[23,60],[22,65],[17,62],[18,59],[12,56],[6,53],[0,50],[-4,48],[-2,44]],
// Africa
[[-17,21],[-10,30],[-6,36],[10,37],[11,33],[20,31],[32,31],[34,27],[38,18],[43,12],[51,12],[48,5],[40,-3],[40,-15],[35,-24],[33,-28],[27,-34],[19,-35],[17,-29],[12,-17],[14,-9],[9,-1],[9,4],[0,5],[-8,4],[-13,8],[-17,14]],
// Australia
[[114,-22],[122,-18],[130,-12],[137,-12],[142,-11],[146,-19],[153,-26],[150,-37],[141,-38],[135,-34],[129,-32],[116,-35],[114,-26]],
// Antarctica
[[-180,-72],[-120,-74],[-60,-65],[-58,-63],[-55,-72],[-20,-72],[30,-69],[80,-67],[120,-66],[160,-70],[180,-72],[180,-90],[-180,-90]],
// UK, Ireland
[[-5,50],[1,51],[2,53],[-2,57],[-3,58.5],[-6,57],[-3,54],[-5,52]],
// Japan
[[130,31],[132,34],[135,34],[140,35],[141,40],[142,45],[145,44],[141,42],[139,38],[136,36],[132,35]],
// Indonesia / Sumatra / Borneo / New Guinea
[[95,5],[98,4],[104,-2],[106,-6],[102,-4],[98,0]],
[[109,1],[117,7],[119,1],[116,-4],[110,-3]],
[[131,-1],[141,-3],[150,-10],[142,-9],[135,-4]],
[[106,-6],[114,-8],[107,-7]],
// NZ, Madagascar, Iceland, Philippines
[[172,-34],[178,-38],[175,-41],[174,-41]],[[167,-46],[174,-41],[174,-44],[170,-46]],
[[44,-25],[50,-15],[48,-12],[44,-17]],[[-24,65],[-14,65],[-14,64],[-22,63.5]],[[120,18],[122,18],[124,12],[126,7],[122,8],[120,14]],
[[-85,22],[-75,20],[-78,22]],[[-74,18.5],[-68,19],[-70,18]]
];
// stations: real observatories (approximate coordinates)
const STATIONS=[
{code:'ANMO',name:'Albuquerque, NM',lat:34.9,lon:-106.5},{code:'COLA',name:'College, Alaska',lat:64.9,lon:-147.9},{code:'KIP',name:'Kipapa, Hawaii',lat:21.4,lon:-158.0},
{code:'HRV',name:'Harvard, MA',lat:42.5,lon:-71.6},{code:'SJG',name:'San Juan, PR',lat:18.1,lon:-66.2},{code:'KONO',name:'Kongsberg, Norway',lat:59.6,lon:9.6},
{code:'BFO',name:'Black Forest, Germany',lat:48.3,lon:8.3},{code:'TATO',name:'Taipei, Taiwan',lat:25.0,lon:121.5},{code:'CHTO',name:'Chiang Mai, Thailand',lat:18.8,lon:98.9},
{code:'CTAO',name:'Charters Towers, Australia',lat:-20.1,lon:146.3},{code:'SNZO',name:'South Karori, NZ',lat:-41.3,lon:174.7},{code:'SUR',name:'Sutherland, S. Africa',lat:-32.4,lon:20.8},
{code:'LSZ',name:'Lusaka, Zambia',lat:-15.3,lon:28.2},{code:'NNA',name:'Naña, Peru',lat:-12.0,lon:-76.8},{code:'LPAZ',name:'La Paz, Bolivia',lat:-16.3,lon:-68.1},
{code:'TRQA',name:'Tornquist, Argentina',lat:-38.1,lon:-62.0},{code:'PMSA',name:'Palmer Station, Antarctica',lat:-64.8,lon:-64.1},{code:'MAJO',name:'Matsushiro, Japan',lat:36.5,lon:138.2},
{code:'ULN',name:'Ulaanbaatar, Mongolia',lat:47.9,lon:107.0},{code:'HYB',name:'Hyderabad, India',lat:17.4,lon:78.6},{code:'KEV',name:'Kevo, Finland',lat:69.8,lon:27.0},
{code:'ESK',name:'Eskdalemuir, Scotland',lat:55.3,lon:-3.2},{code:'ATD',name:'Arta, Djibouti',lat:11.5,lon:42.8},{code:'KMBO',name:'Kilima Mbogo, Kenya',lat:-1.1,lon:37.2},
{code:'RAR',name:'Rarotonga, Cook Is.',lat:-21.2,lon:-159.8},{code:'SPA',name:'South Pole',lat:-89.9,lon:0},{code:'MSEY',name:'Mahé, Seychelles',lat:-4.7,lon:55.5},
{code:'GUMO',name:'Guam',lat:13.6,lon:144.9},{code:'PAB',name:'San Pablo, Spain',lat:39.5,lon:-4.3},{code:'TBT',name:'Tabarka? Tunis',lat:36.9,lon:9.1},{code:'YAK',name:'Yakutsk, Russia',lat:62.0,lon:129.7},
{code:'ADK',name:'Adak, Aleutians',lat:51.9,lon:-176.7},{code:'BORG',name:'Borgarnes, Iceland',lat:64.7,lon:-21.3}
];
// real events used as global levels
const EVENTS={
 tohoku:{name:'Tohoku',year:2011,lat:38.3,lon:142.4,mag:9.0,depthNote:'thrust, 30 km'},
 haiti:{name:'Haiti',year:2010,lat:18.45,lon:-72.53,mag:7.0,depthNote:'strike-slip, 13 km'},
 maule:{name:'Maule, Chile',year:2010,lat:-35.9,lon:-72.7,mag:8.8,depthNote:'thrust, 35 km'},
 sumatra:{name:'Sumatra–Andaman',year:2004,lat:3.3,lon:95.8,mag:9.1,depthNote:'thrust; ~8 min rupture'},
 alaska:{name:'Good Friday, Alaska',year:1964,lat:61.0,lon:-147.7,mag:9.2,depthNote:'megathrust'},
 kaik:{name:'Kaikōura',year:2016,lat:-42.7,lon:173.1,mag:7.8,depthNote:'complex, 15 km'},
 ridge:{name:'Mid-Atlantic Ridge',year:1990,lat:0.5,lon:-29.0,mag:6.3,depthNote:'oceanic transform'},
 sf:{name:'San Francisco',year:1906,lat:37.7,lon:-122.5,mag:7.9,depthNote:'San Andreas, 8 km'},
 kamchatka:{name:'Kamchatka',year:1952,lat:52.8,lon:159.5,mag:9.0,depthNote:'megathrust'},
 sichuan:{name:'Wenchuan',year:2008,lat:31.0,lon:103.4,mag:7.9,depthNote:'thrust, 19 km'}
};
// global levels: stations chosen by distance range from the epicentre
const GLEVELS=[
 {id:'g1',title:'Pacific Rim',ev:'tohoku',ranges:[[20,45],[50,80],[80,100]],noise:0.3,brief:'The biggest quake Japan has ever recorded. Three stations, all clear. Read P, read S, draw the circles.'},
 {id:'g2',title:'Caribbean',ev:'haiti',ranges:[[15,40],[40,70],[60,95],[80,100]],noise:0.4,brief:'A magnitude 7 close to home for some, far for others. Four stations.'},
 {id:'g3',title:'Subduction',ev:'maule',ranges:[[15,50],[50,80],[85,100],[100,115]],noise:0.5,brief:'One of these stations is past 100°. Watch what the S wave does.'},
 {id:'g4',title:'The long rupture',ev:'sumatra',ranges:[[25,60],[55,90],[80,100],[100,120]],noise:0.5,brief:'A rupture 1,200 km long takes minutes to unzip. The P onset is still the first thing that moved.'},
 {id:'g5',title:'The shadow',ev:'kaik',ranges:[[100,112],[105,118],[112,122],[98,108]],noise:0.5,brief:'Every station is in or near the shadow zone. P is faint or missing: the outer core bent it away. Find what arrives instead.'},
 {id:'g6',title:'Small and far',ev:'ridge',ranges:[[30,60],[55,85],[70,95],[90,110]],noise:1.1,brief:'Magnitude 6.3 in mid-ocean, with a noisy world. Picks need a careful eye.'},
 {id:'g7',title:'Through the centre',ev:'sf',ranges:[[140,155],[128,140],[75,100],[60,80]],noise:0.6,brief:'On the far side of the planet the first thing to arrive went through the inner core.'},
 {id:'g8',title:'Heavy network',ev:'kamchatka',ranges:[[20,50],[50,75],[75,100],[105,122],[130,160]],noise:0.5,brief:'Five stations across every regime. This one is the final exam.'}
];
// local levels: region 240 x 160 km
const LLEVELS=[
 {id:'l1',title:'First light',vp:6.0,vs:3.46,ml:4.3,z:8,noise:0.15,nst:3,brief:'Three stations. Click P and S on each. The gap between them is a distance: circles will cross at the epicentre.'},
 {id:'l2',title:'A little tremor',vp:6.0,vs:3.46,ml:2.7,z:8,noise:0.9,nst:3,brief:'A small quake and a noisy morning. The onsets are no longer sharp: read them carefully.'},
 {id:'l3',title:'Four eyes',vp:6.0,vs:3.46,ml:3.6,z:18,noise:0.5,nst:4,brief:'The source is deep, so the circles are a little too big. Four stations let you see the compromise.'},
 {id:'l4',title:'Unknown ratio',vp:6.2,vs:null,ratio:1.78,ml:3.9,z:12,noise:0.4,nst:5,wadati:true,brief:'Only Vp is known. Use the Wadati diagram: S−P against P arrival is a straight line whose slope tells you Vp/Vs, and where it crosses zero is origin time.'},
 {id:'l5',title:'Foreshock',vp:6.0,vs:3.46,ml:4.4,z:10,noise:0.5,nst:4,fore:true,brief:'A small foreshock, then the main event ~15 s later, buried in its coda. Locate the bigger one.'},
 {id:'l6',title:'One-sided network',vp:6.0,vs:3.46,ml:3.4,z:10,noise:0.5,nst:4,lopsided:true,brief:'All the stations sit to the south. The circles cross at a shallow angle, so reading error matters more. Take your time.'}
];
const api={COAST,STATIONS,EVENTS,GLEVELS,LLEVELS};
if(typeof module!=='undefined')module.exports=api;else root.EPIDATA=api;
})(typeof window!=='undefined'?window:this);
