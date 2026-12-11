const N=24,KEY='borgonovo3',$=id=>document.getElementById(id),cv=$('c'),V=THREE;
const T={move:['✋ Muovi',0],road:['🛣️ Strada',10],res:['🏠 Case',100],com:['🏢 Uffici/negozi',120],ind:['🏭 Industria',150],pow:['⚡ Centrale',2000],park:['🌳 Parco',80],del:['🧨 Demolisci',5]};
const fresh=()=>({money:20000,m:0,tax:9,map:Array.from({length:N*N},(_,i)=>({t:Math.abs(i%N-17-Math.sin((i/N|0)/3)*2)<1.2?'water':'grass',l:0}))});
let S=fresh(),tool='move',speed=1,on=new Set,dem={};
try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.map.length==N*N)S=s}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}},say=t=>$('msg').textContent=t;

/* scena */
const R=new V.WebGLRenderer({canvas:cv,antialias:true});R.setPixelRatio(Math.min(devicePixelRatio,2));R.shadowMap.enabled=true;R.shadowMap.type=V.PCFSoftShadowMap;
const sc=new V.Scene();sc.background=new V.Color('#a9cfe8');sc.fog=new V.Fog('#a9cfe8',35,80);
const cam=new V.PerspectiveCamera(40,1,.5,200);
sc.add(new V.HemisphereLight('#dbeeff','#6b6350',.7));
const sun=new V.DirectionalLight('#ffe9c4',.95);sun.position.set(14,22,8);sun.castShadow=true;sun.shadow.mapSize.set(4096,4096);sun.shadow.bias=-.0005;
Object.assign(sun.shadow.camera,{left:-18,right:18,top:18,bottom:-18});sc.add(sun);

/* materiali e texture */
const cache={},C=(k,f)=>cache[k]||(cache[k]=f());
const M=c=>C('m'+c,()=>new V.MeshStandardMaterial({color:c,roughness:.8,side:V.DoubleSide}));
function tex(draw){const c=document.createElement('canvas');c.width=c.height=128;draw(c.getContext('2d'));const t=new V.CanvasTexture(c);t.wrapS=t.wrapT=V.RepeatWrapping;t.anisotropy=8;return t}
function noise(g,base,n=900){g.fillStyle=base;g.fillRect(0,0,128,128);for(let i=0;i<n;i++){g.fillStyle=i%2?'#ffffff1c':'#0000001c';g.fillRect(Math.random()*128,Math.random()*128,3,3)}}
const std=(map,roughness=.85,metalness=0)=>new V.MeshStandardMaterial({map,roughness,metalness});
const facade=(wall,glass)=>std(tex(g=>{noise(g,wall);g.fillStyle='#eee';g.fillRect(30,24,68,82);const q=g.createLinearGradient(30,30,98,100);q.addColorStop(0,'#bfe0f5');q.addColorStop(1,glass);g.fillStyle=q;g.fillRect(36,30,56,70);g.fillStyle='#eee';g.fillRect(62,30,4,70);g.fillStyle='#0005';g.fillRect(28,106,72,6)}));
const curtain=c=>std(tex(g=>{const q=g.createLinearGradient(0,0,128,128);q.addColorStop(0,'#d5efff');q.addColorStop(.45,c);q.addColorStop(1,'#16324a');g.fillStyle=q;g.fillRect(0,0,128,128);g.fillStyle='#c9d4da';g.fillRect(0,0,128,7);g.fillRect(0,0,5,128);g.fillRect(64,0,3,128)}),.2,.4);
const F={house:[facade('#e8d3a8','#355873'),facade('#d98c6a','#2d4a63'),facade('#f1eee6','#42657e')],brick:facade('#a4553f','#2d4a63'),apt:facade('#d9d4cb','#355873'),ind:facade('#929da3','#26343d'),glass:[curtain('#3b7fa8'),curtain('#3f7d70'),curtain('#6a7790')]};
const grass=std(tex(g=>noise(g,'#6f9f4d',2000)));
const water=std(tex(g=>{noise(g,'#2e7ca8');g.strokeStyle='#ffffff40';for(let y=10;y<128;y+=24){g.beginPath();for(let x=0;x<=128;x+=8)g.lineTo(x,y+Math.sin(x/10+y)*3);g.stroke()}}),.15,.3);
const roads=[...Array(16)].map((_,m)=>std(tex(g=>{noise(g,'#b9b5ac',500);g.fillStyle='#43474d';g.fillRect(22,22,84,84);
[[0,22,22,84],[106,22,22,84],[22,0,84,22],[22,106,84,22]].forEach((a,k)=>m>>k&1&&g.fillRect(...a));
g.strokeStyle='#f4f1e0';g.lineWidth=3;g.setLineDash([10,8]);[[0,64],[128,64],[64,0],[64,128]].forEach((p,k)=>{if(m>>k&1){g.beginPath();g.moveTo(...p);g.lineTo(64,64);g.stroke()}})}),.95));

/* modelli */
function add(g,geo,mat,x,y,z){const m=new V.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;g.add(m);return m}
const box=(g,c,w,h,d,x=0,y=0,z=0)=>add(g,C(`p${w},${h},${d}`,()=>new V.BoxGeometry(w,h,d)),M(c),x,y+h/2,z);
const cyl=(g,c,a,b,h,x=0,y=0,z=0,n=12)=>add(g,C(`c${a},${b},${h},${n}`,()=>new V.CylinderGeometry(a,b,h,n)),M(c),x,y+h/2,z);
function block(g,mat,w,h,d,y=0,x=0,z=0){const geo=C(`b${w},${h},${d}`,()=>{const q=new V.BoxGeometry(w,h,d),u=q.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*Math.max(1,Math.round((i<8?d:w)/.16)),u.getY(i)*Math.max(1,Math.round(h/.16)));q.clearGroups();q.addGroup(0,12,0);q.addGroup(12,12,1);q.addGroup(24,12,0);return q}),r=M('#8d8a84');
add(g,geo,[mat,r],x,y+h/2,z);box(g,'#d8d2c8',w+.03,.025,d+.03,x,y+h,z);box(g,'#77756f',w*.3,.06,d*.25,x+w*.15,y+h+.02,z)}
function tree(g,x,z,s=1){cyl(g,'#6b4a30',.012,.02,.12*s,x,0,z,6);const f=C('leaf',()=>new V.IcosahedronGeometry(.08,1));[[0,.17,1,'#3f7a35'],[.035,.22,.7,'#559443']].forEach(([o,y,k,c])=>add(g,f,M(c),x+o,y*s,z).scale.setScalar(k*s))}
function smoke(g,x,y,z){const m=C('smoke',()=>new V.MeshLambertMaterial({color:'#eef0f2',transparent:true,opacity:.4,depthWrite:false}));for(let k=0;k<3;k++){const p=new V.Mesh(C('puff',()=>new V.SphereGeometry(.07,8,6)),m);p.position.set(x,y,z);p.userData={y,k:k/3};g.add(p);(g.userData.puffs||(g.userData.puffs=[])).push(p)}}
const model={
res(g,l,r){if(l==1){[[-.22,-.18],[.2,.2]].forEach(([x,z])=>{block(g,F.house[r()*3|0],.32,.18,.28,0,x,z);cyl(g,r()<.5?'#a8452f':'#5b4a45',0,.26,.16,x,.2,z,4).rotation.y=Math.PI/4;box(g,'#7a3f33',.04,.12,.04,x+.08,.24,z);box(g,'#5a3a22',.05,.1,.01,x,0,z+.145)});tree(g,.26,-.22);tree(g,-.25,.25,.8)}
else if(l==2){block(g,F.brick,.66,.64,.55);tree(g,-.38,.38);tree(g,.38,.38)}
else{block(g,F.apt,.56,1.44,.52);for(let f=1;f<9;f++)box(g,'#f2efe8',.62,.015,.58,0,f*.16,0);tree(g,.38,.38)}},
com(g,l,r){const m=F.glass[r()*3|0];if(l==1){block(g,m,.8,.22,.55,0,0,-.08);box(g,['#c0392b','#2c6e8f','#d98e1f'][r()*3|0],.82,.025,.14,0,.14,.25);tree(g,-.34,.36,.7);tree(g,.34,.36,.7)}
else if(l==2)block(g,m,.64,.8,.6);else{block(g,m,.64,1.44,.64);block(g,m,.46,.8,.46,1.46);cyl(g,'#bbb',.006,.012,.45,0,2.3,0)}},
ind(g,l){block(g,F.ind,.82,.24,.46,0,0,.18);for(let k=-1;k<2;k++)box(g,'#66727a',.25,.025,.47,k*.27,.29,.18).rotation.z=.3;
for(let k=0;k<l;k++){const x=-.3+k*.2;cyl(g,'#d9d4cc',.035,.055,.75,x,0,-.26);cyl(g,'#b8382c',.04,.041,.08,x,.62,-.26);smoke(g,x,.8,-.26)}cyl(g,'#c9ced1',.12,.12,.26,.3,0,-.25)},
pow(g){const geo=C('tower',()=>new V.LatheGeometry([[.22,0],[.16,.25],[.125,.48],[.15,.7]].map(p=>new V.Vector2(...p)),24));[[-.2,-.18],[.22,.2]].forEach(([x,z])=>{add(g,geo,M('#cfccc4'),x,0,z);smoke(g,x,.75,z)});block(g,F.ind,.34,.2,.26,0,-.22,.28)},
park(g){box(g,'#d8c9a3',1,.006,.14);box(g,'#d8c9a3',.14,.007,1);cyl(g,'#bdb8ad',.15,.16,.07,0,0,0,20);cyl(g,'#4aa3d0',.12,.12,.08,0,0,0,20);cyl(g,'#bdb8ad',.02,.03,.2);[[-.3,-.3],[.3,-.3],[-.3,.3],[.3,.3],[-.14,-.36],[.36,.14]].forEach(([x,z])=>tree(g,x,z,1.1))}};

/* mappa */
const nb=i=>[i%N?i-1:-1,i%N<N-1?i+1:-1,i-N,i+N],adj=i=>nb(i).filter(j=>j>=0&&j<N*N);
const pos=i=>new V.Vector3(i%N-N/2+.5,0,(i/N|0)-N/2+.5),tiles=[],keys=[];
const road=i=>{for(let y=-2;y<3;y++)for(let x=-2;x<3;x++){const X=i%N+x,Y=(i/N|0)+y;if(X>=0&&X<N&&Y>=0&&Y<N&&S.map[Y*N+X].t=='road')return true}return false};
function refresh(){S.map.forEach((c,i)=>{
const mask=nb(i).reduce((m,j,k)=>m|((S.map[j]?.t=='road')<<k),0),warn=why(i),key=[c.t,c.l,c.w,c.t=='road'?mask:0,warn,c.k>=0?c.k*8|0:-1,c.p,c.a,c.f,under(),nb(i).map(j=>{const n=S.map[j];return n?[n.p,n.a,n.f].join(''):''})].join();
if(keys[i]==key)return;keys[i]=key;if(tiles[i])sc.remove(tiles[i]);
const g=tiles[i]=new V.Group();g.position.copy(pos(i));sc.add(g);
let s=(i+1)*2654435761%2147483647;const r=()=>(s=s*16807%2147483647)/2147483647;
const wet=c.t=='water'||c.w;extra(g,c,i);
add(g,C(wet?'wb':'gb',()=>new V.BoxGeometry(1,wet?.2:.3,1)),wet?water:grass,0,wet?-.2:-.15,0).castShadow=false;
if(c.t=='road'){add(g,C('deck',()=>new V.PlaneGeometry(1,1).rotateX(-Math.PI/2)),roads[mask],0,.008,0).castShadow=false;if(c.w)box(g,'#999',.18,.2,.18,0,-.22,0)}
else if(c.t=='park')model.park(g);else if(c.t=='pow')model.pow(g);else if(c.t=='pump'||c.t=='dep')model[c.t](g);
else if(c.t in dem){if(c.k>=0)site(g,c);else if(c.l)model[c.t](g,c.l,r);else{const col={res:'#7fd06a',com:'#5fb4ec',ind:'#eac04f'}[c.t];[-.44,.44].forEach(o=>{box(g,col,.92,.02,.04,0,0,o);box(g,col,.04,.02,.92,o,0,0)})}}
else if(c.t=='grass'&&r()<.16)for(let k=r()*4|0;k>=0;k--)tree(g,r()*.7-.35,r()*.7-.35,.8+r()*.7);
if(warn){const sp=new V.Sprite(C('w'+warn,()=>new V.SpriteMaterial({depthTest:false,map:tex(x=>{x.font='90px system-ui';x.textAlign='center';x.fillText(warn,64,96)})})));sp.scale.set(.4,.4,1);sp.position.y=.5+c.l*.7;g.add(sp)}
})}

/* simulazione */
Object.assign(T,{line:['🗼 Pali elettrici',15],pipe:['🚰 Tubi acqua',15],sew:['🕳️ Fogne',15],pump:['💧 Pompa idrica',800],dep:['♻️ Depuratore',1200]});
const OV={line:'p',pipe:'a',sew:'f'},USE={res:[10,10],com:[15,8],ind:[25,15]};
let pol=[],wat=new Set,sew=new Set,rp=1,rw=1,sheet='',stats={},html='';
const hc=document.createElement('canvas');hc.width=hc.height=N;const hx=hc.getContext('2d'),ht=new V.CanvasTexture(hc);
const halo=new V.Mesh(new V.PlaneGeometry(N,N).rotateX(-Math.PI/2),new V.MeshBasicMaterial({map:ht,transparent:true,depthWrite:false}));halo.position.y=.02;sc.add(halo);
function net(src,pass){const set=new Set,q=[];S.map.forEach((c,i)=>{if(c.t==src){set.add(i);q.push(i)}});for(const i of q)for(const j of adj(i))if(!set.has(j)&&pass(S.map[j])){set.add(j);q.push(j)}return set}
function reach(set,i){for(let y=-2;y<3;y++)for(let x=-2;x<3;x++){const X=i%N+x,Y=(i/N|0)+y;if(X>=0&&Y>=0&&X<N&&Y<N&&set.has(Y*N+X))return true}return false}
const h=i=>i*37%100/100,lit=i=>on.has(i)&&h(i)<rp,hasW=i=>reach(wat,i)&&h(i)<rw,hasS=i=>reach(sew,i),clamp=v=>Math.max(0,Math.min(100,Math.round(v)));
function why(i){const c=S.map[i];if(!(c.t in USE)||c.k>=0)return'';return !lit(i)?'⚡':!road(i)?'🛣️':!hasW(i)?'💧':c.t=='res'&&pol[i]>30?'☁️':''}
function calc(){
on=net('pow',c=>c.p||c.t in USE||c.t=='pump'||c.t=='dep');wat=net('pump',c=>c.a);sew=net('dep',c=>c.f);
const n={},J={res:0,com:0,ind:0},P={res:0,com:0,ind:0};let PW=0,WA=0,up=0;pol=Array(N*N).fill(0);
S.map.forEach((c,i)=>{n[c.t]=(n[c.t]||0)+1;up+=({road:1,park:4,pow:100,pump:40,dep:60}[c.t]||0)+((c.p||0)+(c.a||0)+(c.f||0))*.2;
if(c.t in USE){J[c.t]+=c.l;P[c.t]+=c.l+(c.k>=0);PW+=c.l*USE[c.t][0];WA+=c.l*USE[c.t][1]}
if(c.t=='pump')PW+=20;if(c.t=='dep')PW+=30;
const p={ind:c.l*30,pow:70,dep:20,park:-25,road:1}[c.t];if(p)for(let y=-4;y<5;y++)for(let x=-4;x<5;x++){const X=i%N+x,Y=(i/N|0)+y,d=Math.hypot(x,y);if(d<5&&X>=0&&Y>=0&&X<N&&Y<N)pol[Y*N+X]+=p*(1-d/5)}});
pol=pol.map(clamp);hx.clearRect(0,0,N,N);pol.forEach((v,i)=>{hx.fillStyle=`rgba(40,25,10,${Math.max(0,Math.min(.75,(v-8)/80))})`;hx.fillRect(i%N,i/N|0,1,1)});ht.needsUpdate=true;
const PO=(n.pow||0)*600,WO=(n.pump||0)*500;rp=PW?PO/PW:1;rw=WA?WO/WA:1;
const homes=S.map.flatMap((c,i)=>c.t=='res'&&c.l?[i]:[]),avg=f=>homes.length?homes.reduce((a,i)=>a+f(i),0)/homes.length*100:100;
const pop=J.res*20,jobs=J.com*10+J.ind*15,work=pop?Math.min(1,jobs/(pop*.7)):1,inq=clamp(avg(i=>pol[i]/100)*(homes.length?1:0));
const cw=clamp(avg(i=>+hasW(i))),cs=clamp(avg(i=>+hasS(i))),cp=clamp(avg(i=>+lit(i))),green=clamp(avg(i=>+reach(new Set(S.map.flatMap((c,j)=>c.t=='park'?[j]:[])),i))*(homes.length?1:0));
const traffic=clamp((pop+jobs)/Math.max(1,n.road||0)*3),health=clamp(95-inq*.8-(100-cw)*.25-(100-cs)*.2);
const happy=clamp(25+health*.4+green*.2+work*20-(S.tax-9)*4-inq*.3-traffic*.1-(100-cp)*.2);
const wealth=pop?Math.round(800+work*900+Math.min(1,J.com*10/pop)*900):0,income=Math.round((pop+jobs)*S.tax/10);
const qp=P.res*20,cj=P.com*10,ij=P.ind*15,f=v=>Math.max(-100,Math.min(100,Math.round(v-(S.tax-9)*8)));
dem={res:f((cj+ij)*1.3+60-qp),com:f(qp*.35+10-cj),ind:f(qp*.5+30-ij)};
return stats={pop,jobs,PW,PO,WA,WO,inq,health,happy,wealth,work:clamp(work*100),traffic,green,cw,cs,cp,income,up:Math.round(up),net:income-Math.round(up)}}
function fill(){const s=stats,r=(n,v,p)=>`<div>${n}: <b>${v}</b>${p==null?'':`<progress max="100" value="${p}"></progress>`}</div>`,pc=(n,v)=>r(n,v+'%',v);
$('sheet').innerHTML=pc('😊 Benessere',s.happy)+pc('❤️ Salute',s.health)+r('💎 Ricchezza media',s.wealth+' €/mese')+pc('☁️ Inquinamento',s.inq)+pc('💼 Occupazione',s.work)+pc('🚗 Traffico',s.traffic)+pc('🌳 Verde',s.green)+pc('⚡ Case con corrente',s.cp)+pc('💧 Case con acqua',s.cw)+pc('🕳️ Case con fogne',s.cs)+r('👥 Abitanti / posti di lavoro',s.pop+' / '+s.jobs)+r('📈 Domanda case, negozi, industria',[dem.res,dem.com,dem.ind].join(', '))+r('💰 Entrate / spese',s.income+' € / '+s.up+' €')}
function ui(){const s=calc(),t=[[`💰 ${S.money} € (${s.net>=0?'+':''}${s.net})`],[`👥 ${s.pop}`],[`😊 ${s.happy}%`],[`⚡ richiesta ${s.PW} / offerta ${s.PO}`,s.PW>s.PO],[`💧 richiesta ${s.WA} / offerta ${s.WO}`,s.WA>s.WO],[`📊 Indici · mese ${S.m+1}`]];
const x=t.map(([a,bad])=>`<button class="${bad?'red':''}">${a}</button>`).join('');if(x!=html)$('info').innerHTML=html=x;
$('speed').textContent=['⏸ Pausa','▶️ Normale','⏩ Veloce'][speed];$('tax').textContent=`Tasse ${S.tax}%`;if(sheet=='idx')fill();refresh()}
function tick(){const s=calc();S.money+=s.net;S.m++;S.map.forEach((c,i)=>{if(!(c.t in USE)||c.k>=0)return;
const ok=lit(i)&&road(i)&&hasW(i),dirty=c.t=='res'&&pol[i]>30;
if(ok&&!dirty&&dem[c.t]>0&&c.l<3&&(!c.l||c.t!='res'||(hasS(i)&&s.happy>40))&&Math.random()<.2){c.k=0;dem[c.t]-=8}
else if(c.l&&(!ok||dirty||dem[c.t]<-30)&&Math.random()<(dirty?.35:.12)){c.l--;if(dirty)say('☁️ Gli abitanti scappano dall’inquinamento!')}});ui();save()}
setInterval(()=>{if(!speed||document.hidden)return;let busy=0;for(const c of S.map)if(c.k>=0){busy=1;c.k+=(speed==1?.25:1)/(18*(c.l+1));if(c.k>=1){c.l++;delete c.k}}if(busy)ui()},250);
function place(i){const c=S.map[i],o=OV[tool],empty=c.t=='grass'||c.t=='water';let cost=T[tool][1];
if(o){if(c[o])return}else if(tool=='del'){if(empty&&!c.p&&!c.a&&!c.f)return}
else{if(c.t!='grass'&&!(c.t=='water'&&tool=='road'))return;if(c.t=='water')cost*=5;if(tool=='pump'&&!adj(i).some(j=>S.map[j].t=='water'))return say('La pompa va costruita accanto al fiume.')}
if(S.money<cost)return say('Fondi insufficienti.');S.money-=cost;
if(o)c[o]=1;else if(tool=='del'&&empty){delete c.p;delete c.a;delete c.f}else{delete c.k;c.l=0;if(tool=='del'){c.t=c.w?'water':'grass';delete c.w}else{if(c.t=='water')c.w=1;c.t=tool}}
ui();save()}

/* reti e cantieri */
const under=()=>OV[tool]!='p'?OV[tool]:null;
function strip(g,col,w,d,x,z){const m=add(g,C(`s${w},${d}`,()=>new V.BoxGeometry(w,.02,d)),C('x'+col,()=>new V.MeshBasicMaterial({color:col,depthTest:false,transparent:true,opacity:.85})),x,.03,z);m.renderOrder=3;m.castShadow=false}
function extra(g,c,i){if(c.p){cyl(g,'#5b4632',.012,.018,.5,.42,0,.42,6);box(g,'#3d2f20',.14,.016,.016,.42,.46,.42);if(i%N<N-1&&S.map[i+1].p)box(g,'#111111',1,.007,.007,.92,.475,.42);if(S.map[i+N]?.p)box(g,'#111111',.007,.007,1,.42,.475,.92)}
const u=under();if(u&&c[u]){const col=u=='a'?'#2aa8ff':'#d08a2e';strip(g,col,.2,.2,0,0);nb(i).forEach((j,k)=>{if(S.map[j]?.[u]){const[x,z]=[[-.25,0],[.25,0],[0,-.25],[0,.25]][k];strip(g,col,k<2?.5:.12,k<2?.12:.5,x,z)}})}}
function worker(g,x,z){const m=new V.Group();box(m,'#2b4c7e',.035,.045,.025);box(m,'#ff7a1a',.048,.055,.032,0,.045);box(m,'#e0b08a',.03,.03,.03,0,.1);cyl(m,'#ffd21f',.012,.026,.02,0,.13,0,8);m.position.set(x,0,z);m.userData.x=x;g.add(m);(g.userData.men||(g.userData.men=[])).push(m)}
function site(g,c){const H=[.24,.64,1.44][c.l],w=c.l?.6:.5,a=w/2,y=H*Math.max(0,Math.min(1,(c.k-.2)/.7));
box(g,'#8f7355',.9,.012,.9);box(g,'#b9b7b0',w+.06,.04,w+.06);
for(const x of[-a,a])for(const z of[-a,a])cyl(g,'#c9a227',.007,.007,y+.12,x*1.18,0,z*1.18,5);
if(y>0){for(const z of[-a,a])box(g,'#b5603f',w,y,.03,0,.04,z);for(const x of[-a,a])box(g,'#a9573a',.03,y,w,x,.04,0);box(g,'#a07a45',w+.14,.012,.05,0,y*.7,a+.06)}
if(c.k>.8)for(let x=-a;x<=a;x+=w/4)box(g,'#8a6038',.025,.025,w+.06,x,y+.04,0);
if(c.l){box(g,'#e6a817',.035,H+.45,.035,-.4,0,-.4);box(g,'#e6a817',.7,.025,.025,-.12,H+.43,-.4);box(g,'#222222',.005,.25,.005,.15,H+.18,-.4)}
box(g,'#b5603f',.12,.06,.08,.34,0,.3);worker(g,-.2,.4);worker(g,.12,.42);worker(g,.4,-.1)}
model.pump=g=>{for(const x of[-.14,.14])for(const z of[-.14,.14])cyl(g,'#7d8a91',.015,.015,.55,x,0,z,6);cyl(g,'#4f9fd6',.24,.2,.28,0,.55,0,20);cyl(g,'#2f6f9a',0,.25,.12,0,.83,0,20)};
model.dep=g=>{for(const[x,z]of[[-.2,-.15],[.2,.2]]){cyl(g,'#c9c5ba',.23,.23,.09,x,0,z,20);cyl(g,'#6f7f4a',.2,.2,.1,x,0,z,20);box(g,'#555555',.44,.015,.03,x,.11,z)}block(g,F.brick,.28,.18,.24,0,.28,-.28)};

/* traffico */
const cars=[],isRoad=i=>S.map[i]?.t=='road',next=(b,a)=>{const o=adj(b).filter(isRoad),f=o.filter(j=>j!=a),l=f.length?f:o;return l[Math.random()*l.length|0]};
function traffic(dt){const rs=S.map.flatMap((c,i)=>c.t=='road'?[i]:[]);
if(cars.length<Math.min(40,rs.length/3)){const a=rs[Math.random()*rs.length|0],b=next(a);if(b!=null){const g=new V.Group(),c=['#d63b30','#2563a8','#f2f2f2','#222','#e6a817'][Math.random()*5|0];box(g,c,.2,.045,.1,0,.025);box(g,'#9cc4dc',.1,.04,.09,-.01,.07);[-.06,.06].forEach(x=>box(g,'#111',.04,.04,.11,x,.005));sc.add(g);cars.push({g,a,b,p:0})}}
for(let k=cars.length-1;k>=0;k--){const c=cars[k];c.p+=dt*1.1;if(c.p>=1){const n=next(c.b,c.a);c.a=c.b;c.b=n;c.p=0}
if(c.b==null||!isRoad(c.a)||!isRoad(c.b)){sc.remove(c.g);cars.splice(k,1);continue}
const A=pos(c.a),B=pos(c.b),dx=B.x-A.x,dz=B.z-A.z;c.g.position.lerpVectors(A,B,c.p);c.g.position.x-=dz*.15;c.g.position.z+=dx*.15;c.g.position.y=.008;c.g.rotation.y=Math.atan2(-dz,dx)}}

/* telecamera e tocco */
const view={x:0,z:0,d:13,a:Math.PI/4},ray=new V.Raycaster(),plane=new V.Plane(new V.Vector3(0,1,0),0),P=new Map;let moved,multi,start;
function look(){cam.position.set(view.x+Math.sin(view.a)*view.d*.72,view.d*.7,view.z+Math.cos(view.a)*view.d*.72);cam.lookAt(view.x,0,view.z);cam.updateMatrixWorld()}
function ground(p){ray.setFromCamera({x:p.x/cv.clientWidth*2-1,y:1-p.y/cv.clientHeight*2},cam);return ray.ray.intersectPlane(plane,new V.Vector3())}
function pan(a,b){const u=ground(a),v=ground(b);if(u&&v){view.x=Math.max(-12,Math.min(12,view.x+u.x-v.x));view.z=Math.max(-12,Math.min(12,view.z+u.z-v.z));look()}}
function at(p){const h=ground(p);if(!h)return;const x=Math.floor(h.x+N/2),y=Math.floor(h.z+N/2);if(x>=0&&y>=0&&x<N&&y<N)place(y*N+x)}
const pt=e=>({x:e.clientX,y:e.clientY});
cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);P.set(e.pointerId,pt(e));if(P.size==1){start=pt(e);moved=multi=false}else multi=true};
cv.onpointermove=e=>{const o=P.get(e.pointerId);if(!o)return;const p=pt(e);
if(P.size>1){const q=[...P].find(v=>v[0]!=e.pointerId)[1],h=v=>Math.hypot(v.x-q.x,v.y-q.y),an=v=>Math.atan2(v.y-q.y,v.x-q.x);
view.d=Math.max(4,Math.min(35,view.d*(h(o)+1)/(h(p)+1)));view.a+=Math.atan2(Math.sin(an(p)-an(o)),Math.cos(an(p)-an(o)));look();pan({x:(o.x+q.x)/2,y:(o.y+q.y)/2},{x:(p.x+q.x)/2,y:(p.y+q.y)/2})}
else{if(!moved&&Math.hypot(p.x-start.x,p.y-start.y)<8)return;if(tool=='move')pan(o,p);else if(!multi){if(!moved)at(start);const n=Math.ceil(Math.hypot(p.x-o.x,p.y-o.y)/6);for(let k=1;k<=n;k++)at({x:o.x+(p.x-o.x)*k/n,y:o.y+(p.y-o.y)*k/n})}moved=true}
P.set(e.pointerId,p)};
cv.onpointerup=e=>{if(P.size==1&&!moved&&!multi&&tool!='move')at(start);P.delete(e.pointerId)};
cv.onpointercancel=e=>P.delete(e.pointerId);
cv.onwheel=e=>{view.d=Math.max(4,Math.min(35,view.d*(e.deltaY>0?1.1:.9)));look()};

/* interfaccia e ciclo */
$('tools').innerHTML='<button id="build">🏗️ Costruisci</button><button id="done" hidden>✋ Fine</button>';
function show(k){sheet=sheet==k?'':k;const el=$('sheet');el.hidden=!sheet;el.innerHTML='';if(sheet=='idx')fill();if(sheet=='build')for(const k in T)if(k!='move'){const b=document.createElement('button');b.textContent=`${T[k][0]} ${T[k][1]} €`;b.onclick=()=>pick(k);el.append(b)}}
function pick(k){tool=k;sheet='';$('sheet').hidden=true;$('done').hidden=k=='move';$('build').textContent=k=='move'?'🏗️ Costruisci':T[k][0];say(k=='move'?'Un dito per spostarti, due per zoom e rotazione.':'Tocca o trascina per costruire. Due dita per muovere la vista.');ui()}
$('build').onclick=()=>show('build');$('done').onclick=()=>pick('move');$('info').onclick=()=>show('idx');
$('speed').onclick=()=>{speed=(speed+1)%3;ui()};$('tax').onclick=()=>{S.tax=S.tax>=13?5:S.tax+2;ui();save()};
let armed=0;$('new').onclick=e=>{const b=e.target;if(!armed){b.textContent='Confermi? Cancella tutto';armed=setTimeout(()=>{armed=0;b.textContent='Nuova città'},3000);return}clearTimeout(armed);armed=0;b.textContent='Nuova città';S=fresh();ui();save()};
function resize(){R.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();look()}
addEventListener('resize',resize);resize();ui();
let last=0,acc=0;R.setAnimationLoop(ms=>{const t=ms/1000,dt=Math.min(.1,t-last);last=t;
if(speed){acc+=dt;if(acc>(speed==1?2.4:.6)){acc=0;tick()}traffic(dt*speed)}
water.map.offset.x=t*.03;if(speed)tiles.forEach(g=>g.userData.men?.forEach((m,k)=>{m.position.y=Math.abs(Math.sin(t*7+k*2))*.025;m.position.x=m.userData.x+Math.sin(t+k*2)*.07}));
for(const g of tiles)g.userData.puffs?.forEach(p=>{const k=(t*.35+p.userData.k)%1;p.position.y=p.userData.y+k*.6;p.scale.setScalar(.5+k*1.4)});
R.render(sc,cam)});
