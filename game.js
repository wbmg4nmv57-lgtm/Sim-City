const N=108,KEY='borgonovo4',$=id=>document.getElementById(id),cv=$('c'),V=THREE;
const T={move:['✋ Muovi',0],road:['🛣️ Strada',10],res:['🏠 Case',100],com:['🏢 Uffici/negozi',120],ind:['🏭 Industria',150],pow:['⚡ Centrale',2000],park:['🌳 Parco',80],del:['🧨 Demolisci',5]};
const fresh=()=>({money:40000,m:0,tax:9,map:Array.from({length:N*N},(_,i)=>({t:Math.abs(i%N-60-Math.sin((i/N|0)/6)*4)<1.6?'water':'grass',l:0}))});
let S=fresh(),tool='move',speed=1,on=new Set,dem={};
try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.map.length==N*N)S=s}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}},say=t=>ticker(t);

/* scena */
const R=new V.WebGLRenderer({canvas:cv,antialias:true});R.setPixelRatio(Math.min(devicePixelRatio,2));R.shadowMap.enabled=true;R.shadowMap.type=V.PCFSoftShadowMap;
const sc=new V.Scene();sc.background=new V.Color('#a9cfe8');sc.fog=new V.Fog('#a9cfe8',60,170);
const cam=new V.PerspectiveCamera(40,1,.5,320);
sc.add(new V.HemisphereLight('#dbeeff','#6b6350',.7));
const sun=new V.DirectionalLight('#ffe9c4',.95);sun.position.set(14,22,8);sun.castShadow=true;sun.shadow.mapSize.set(4096,4096);sun.shadow.bias=-.0005;
Object.assign(sun.shadow.camera,{left:-25,right:25,top:25,bottom:-25});sc.add(sun);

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
function tree(g,x,z,s=1){cyl(g,'#6b4a30',.012,.02,.12*s,x,0,z,6);const f=C('leaf',()=>new V.IcosahedronGeometry(.08,0));[[0,.17,1,'#3f7a35'],[.035,.22,.7,'#559443']].forEach(([o,y,k,c])=>add(g,f,M(c),x+o,y*s,z).scale.setScalar(k*s))}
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
const CH=12,CN=Math.ceil(N/CH),chunks=[],live=[],dirty=new Set;
const under0=new V.Mesh(new V.PlaneGeometry(N,N).rotateX(-Math.PI/2),M('#6d5238'));under0.position.y=-.2;sc.add(under0);
function refresh(){label();S.map.forEach((c,i)=>{
const mask=nb(i).reduce((m,j,k)=>m|((S.map[j]?.t=='road')<<k),0),warn=why(i),key=[c.t,c.l,c.w,c.t=='road'?mask:0,warn,c.k>=0?c.k*5|0:-1,c.p,c.a,c.f,c.fire,c.u,MG(c.t)?cinfo[cid[i]].n+'.'+cinfo[cid[i]].cells.indexOf(i)+'.'+(cinfo[cid[i]].mid==i)+'.'+nb(i).map(j=>S.map[j]?.t==c.t?1:0).join(''):0,under(),c.p||under()?nb(i).map(j=>{const n=S.map[j];return n?[n.p,n.a,n.f].join(''):''}):0].join();
if(keys[i]==key)return;keys[i]=key;dirty.add(((i/N|0)/CH|0)*CN+((i%N)/CH|0));
const g=tiles[i]=new V.Group();g.position.copy(pos(i));
let q=(i+1)*2654435761%2147483647;const r=()=>(q=q*16807%2147483647)/2147483647;
const wet=c.t=='water'||c.w;add(g,C('gp',()=>new V.PlaneGeometry(1,1).rotateX(-Math.PI/2)),wet?water:grass,0,wet?-.08:0,0);extra(g,c,i);
if(c.t=='road'){add(g,C('deck',()=>new V.PlaneGeometry(1,1).rotateX(-Math.PI/2)),roadMat(mask,c.u||0),0,.008,0);if((c.u||0)>=4){tree(g,-.42,-.42,.6);tree(g,.42,.42,.6)}if(c.w)box(g,'#999999',.18,.1,.18,0,-.1,0)}
else if(c.t=='ruin'){for(let k=0;k<7;k++)box(g,k%2?'#77716a':'#8a5a48',.1+r()*.2,.03+r()*.1,.1+r()*.2,r()*.6-.3,0,r()*.6-.3)}
else if(c.t in USE){if(c.k>=0)site(g,c);else if(c.l)model[c.t](g,c.l,r);else{const col={res:'#7fd06a',com:'#5fb4ec',ind:'#eac04f'}[c.t];for(const o of[-.44,.44]){box(g,col,.92,.02,.04,0,0,o);box(g,col,.04,.02,.92,o,0,0)}}}
else if(MG(c.t))merged(g,c,i);else if(model[c.t])model[c.t](g);
else if(c.t=='grass'&&r()<.1)for(let k=r()*3|0;k>=0;k--)tree(g,r()*.7-.35,r()*.7-.35,.8+r()*.7);
decor(g,c,i);if(c.fire){cyl(g,'#ff6a00',0,.2,.55,0,.1,0,7);cyl(g,'#ffd21f',0,.11,.45,.18,.15,.12,7);smoke(g,0,.7,0)}
if(warn)sign(g,warn,.5+c.l*.7)});
dirty.forEach(bake);dirty.clear()}
function sign(g,t,y){const sp=new V.Sprite(C('w'+t,()=>new V.SpriteMaterial({depthTest:false,map:tex(x=>{x.font='90px system-ui';x.textAlign='center';x.fillText(t,64,96)})})));sp.scale.set(.4,.4,1);sp.position.y=y;g.add(sp)}
function bake(k){if(chunks[k]){sc.remove(chunks[k]);chunks[k].traverse(o=>{if(o.userData.own)o.geometry.dispose()})}
const out=chunks[k]=new V.Group(),B=new Map,x0=k%CN*CH,y0=(k/CN|0)*CH;live[k]=[];
const push=(m,a)=>{if(!B.has(m))B.set(m,[]);B.get(m).push(a)};
for(let y=y0;y<Math.min(N,y0+CH);y++)for(let x=x0;x<Math.min(N,x0+CH);x++){const g=tiles[y*N+x];g.updateMatrixWorld(true);
for(const o of g.children){if(o.isSprite||o.userData.k!=null||o.userData.x!=null){const q=o.clone();q.position.add(g.position);if(q.userData.x!=null)q.userData={x:q.position.x};out.add(q);live[k].push(q);continue}
o.traverse(m=>{if(!m.isMesh)return;const src=C('ni'+m.geometry.uuid,()=>m.geometry.index?m.geometry.toNonIndexed():m.geometry),geo=src.clone().applyMatrix4(m.matrixWorld);
if(Array.isArray(m.material))for(const r of src.groups)push(m.material[r.materialIndex],[geo,r.start,r.count]);else push(m.material,[geo,0,geo.attributes.position.count])})}}
B.forEach((list,mat)=>{let n=0;for(const a of list)n+=a[2];const G=new V.BufferGeometry;
for(const[name,z]of[['position',3],['normal',3],['uv',2]]){const arr=new Float32Array(n*z);let off=0;for(const[geo,st,ct]of list){arr.set(geo.attributes[name].array.subarray(st*z,(st+ct)*z),off);off+=ct*z}G.setAttribute(name,new V.BufferAttribute(arr,z))}
const m=new V.Mesh(G,mat);m.castShadow=!mat.transparent&&mat!==grass&&mat!==water;m.receiveShadow=true;m.userData.own=1;out.add(m)});sc.add(out)}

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
on=net('pow',c=>c.p||c.t in USE||c.t=='pump'||c.t=='dep'||SV[c.t]);wat=net('pump',c=>c.a);sew=net('dep',c=>c.f);
const n={},J={res:0,com:0,ind:0},P={res:0,com:0,ind:0};let PW=0,WA=0,up=0;pol=Array(N*N).fill(0);
S.map.forEach((c,i)=>{n[c.t]=(n[c.t]||0)+1;up+=({road:1,park:4,pow:100,pump:40,dep:60}[c.t]||0)+((c.p||0)+(c.a||0)+(c.f||0))*.2;
if(c.t in USE){J[c.t]+=c.l*(1+.3*(c.u||0));P[c.t]+=(c.l+(c.k>=0))*(1+.3*(c.u||0));PW+=c.l*USE[c.t][0];WA+=c.l*USE[c.t][1]}
if(c.t=='pump')PW+=20;if(c.t=='dep')PW+=30;
const p={ind:c.l*30,pow:70,dep:20,park:-25,road:1}[c.t];if(p)for(let y=-4;y<5;y++)for(let x=-4;x<5;x++){const X=i%N+x,Y=(i/N|0)+y,d=Math.hypot(x,y);if(d<5&&X>=0&&Y>=0&&X<N&&Y<N)pol[Y*N+X]+=p*(1-d/5)}});
pol=pol.map(clamp);const parks=new Set(S.map.flatMap((c,i)=>c.t=='park'?[i]:[]));hx.clearRect(0,0,N,N);pol.forEach((v,i)=>{hx.fillStyle=`rgba(40,25,10,${Math.max(0,Math.min(.75,(v-8)/80))})`;hx.fillRect(i%N,i/N|0,1,1)});ht.needsUpdate=true;
const PO=(n.pow||0)*600,WO=(n.pump||0)*500;rp=PW?PO/PW:1;rw=WA?WO/WA:1;
const homes=S.map.flatMap((c,i)=>c.t=='res'&&c.l?[i]:[]),avg=f=>homes.length?homes.reduce((a,i)=>a+f(i),0)/homes.length*100:100;
const pop=J.res*20,jobs=J.com*10+J.ind*15,work=pop?Math.min(1,jobs/(pop*.7)):1,inq=clamp(avg(i=>pol[i]/100)*(homes.length?1:0));
const cw=clamp(avg(i=>+hasW(i))),cs=clamp(avg(i=>+hasS(i))),cp=clamp(avg(i=>+lit(i))),green=clamp(avg(i=>+reach(parks,i))*(homes.length?1:0));
const traffic=clamp((pop+jobs)/Math.max(1,n.road||0)*3),health=clamp(95-inq*.8-(100-cw)*.25-(100-cs)*.2);
const happy=clamp(25+health*.4+green*.2+work*20-(S.tax-9)*4-inq*.3-traffic*.1-(100-cp)*.2);
const wealth=pop?Math.round(800+work*900+Math.min(1,J.com*10/pop)*900):0,income=Math.round((pop+jobs)*S.tax/10);
const qp=P.res*20,cj=P.com*10,ij=P.ind*15,f=v=>Math.max(-100,Math.min(100,Math.round(v-(S.tax-9)*8)));
dem={res:f((cj+ij)*1.3+60-qp),com:f(qp*.35+10-cj),ind:f(qp*.5+30-ij)};
return stats={pop,jobs,PW,PO,WA,WO,inq,health,happy,wealth,work:clamp(work*100),traffic,green,cw,cs,cp,income,up:Math.round(up),net:income-Math.round(up)}}
function fill(){const s=stats,r=(n,v,p)=>`<div>${n}: <b>${v}</b>${p==null?'':`<progress max="100" value="${p}"></progress>`}</div>`,pc=(n,v)=>r(n,v+'%',v);
$('sheet').innerHTML=pc('😊 Benessere',s.happy)+pc('❤️ Salute',s.health)+r('💎 Ricchezza media',s.wealth+' €/mese')+pc('☁️ Inquinamento',s.inq)+pc('💼 Occupazione',s.work)+pc('🚗 Traffico',s.traffic)+pc('🌳 Verde',s.green)+pc('⚡ Case con corrente',s.cp)+pc('💧 Case con acqua',s.cw)+pc('🕳️ Case con fogne',s.cs)+r('👥 Abitanti / posti di lavoro',s.pop+' / '+s.jobs)+r('📈 Domanda case, negozi, industria',[dem.res,dem.com,dem.ind].join(', '))+r('💰 Entrate / spese',s.income+' € / '+s.up+' €')}
function ui(){const s=calc(),t=[[`💰 ${S.inf?'∞':S.money} € (${s.net>=0?'+':''}${s.net})`],[`👥 ${s.pop}`],[`😊 ${s.happy}%`],[`⚡ richiesta ${s.PW} / offerta ${s.PO}`,s.PW>s.PO],[`💧 richiesta ${s.WA} / offerta ${s.WO}`,s.WA>s.WO],[`📊 Indici · mese ${S.m+1}`]];
const x=t.map(([a,bad])=>`<button class="${bad?'red':''}">${a}</button>`).join('');if(x!=html)$('info').innerHTML=html=x;
$('speed').textContent=['⏸ Pausa','▶️ Normale','⏩ Veloce'][speed];$('tax').textContent=`Tasse ${S.tax}%`;if(sheet=='idx')fill();refresh()}
function tick(){const s=calc();S.money+=s.net;S.m++;S.map.forEach((c,i)=>{if(!(c.t in USE)||c.k>=0)return;
const ok=lit(i)&&road(i)&&hasW(i),dirty=c.t=='res'&&pol[i]>30;
if(ok&&!dirty&&dem[c.t]>0&&c.l<3&&(!c.l||c.t!='res'||(hasS(i)&&s.happy>40))&&Math.random()<.2){c.k=0;dem[c.t]-=8}
else if(c.l&&(!ok||dirty||dem[c.t]<-30)&&Math.random()<(dirty?.35:.12)){c.l--;if(dirty)say('☁️ Gli abitanti scappano dall’inquinamento!')}});ui();save()}
setInterval(()=>{if(!speed||document.hidden)return;let done=0,step=0;for(const c of S.map)if(c.k>=0){const q=c.k*5|0;c.k+=(speed==1?.25:1)/(18*(c.l+1));if(c.k>=1){c.l++;delete c.k;done=1}else if((c.k*5|0)!=q)step=1}if(done)ui();else if(step)refresh()},250);
function place(i){const c=S.map[i],o=OV[tool],empty=c.t=='grass'||c.t=='water';let cost=T[tool][1];
if(o){if(c[o])return}else if(tool=='del'){if(empty&&!c.p&&!c.a&&!c.f)return}
else{if(c.t!='grass'&&!(c.t=='water'&&tool=='road'))return;if(c.t=='water')cost*=5;if(tool=='pump'&&!adj(i).some(j=>S.map[j].t=='water'))return say('La pompa va costruita accanto al fiume.')}
if(S.money<cost)return say('Fondi insufficienti.');S.money-=cost;
if(o)c[o]=1;else if(tool=='del'&&empty){delete c.p;delete c.a;delete c.f}else{delete c.k;c.l=0;if(tool=='del'){c.t=c.w?'water':'grass';delete c.w}else{if(c.t=='water')c.w=1;c.t=tool}}
later()}
let pending=0;function later(){if(pending)return;pending=1;requestAnimationFrame(()=>{pending=0;ui();save()})}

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

/* servizi, logica ed eventi */
const SV={fire:['🚒 Pompieri',1500,'#c0392b',12,60,0],police:['🚓 Polizia',1500,'#2c5aa0',12,60,0],hosp:['🏥 Ospedale',2500,'#eeeeee',16,100,100],school:['🏫 Scuola',1500,'#d9a441',14,70,60],uni:['🎓 Università',5000,'#8a4b7a',30,200,1000],waste:['🗑️ Rifiuti e riciclo',1200,'#5d7a3a',20,50,0],cem:['⚰️ Cimitero',800,'#7c8a7c',24,20,200],bus:['🚌 Autobus',1000,'#e0a100',14,50,200],metro:['🚇 Metro',4000,'#444a99',20,120,1500],airport:['✈️ Aeroporto',12000,'#9aa4a8',40,300,3000],monument:['🗽 Monumento',3000,'#c9b27c',16,20,500],jail:['⛓️ Carcere (incassi)',-8000,'#666666',8,40,300],shelter:['🛟 Rifugio e allerta',2000,'#6a6a8a',30,40,200]};
for(const k in SV){const v=SV[k];T[k]=[v[0],v[1]];model[k]=g=>{block(g,M(v[2]),.72,.36,.56);box(g,'#d8d2c8',.2,.14,.1,0,0,.32);sign(g,v[0].split(' ')[0],.75)}}
T.dig=['⛏️ Scava acqua',50];T.fill=['🟫 Riempi terreno',50];
let cov={},rs=[],lf=0,spot=0;
const roll=p=>Math.random()<p,any=a=>a[Math.random()*a.length|0],count=t=>S.map.reduce((n,c)=>n+(c.t==t),0);
function init(){const d={v:5,inf:0,edu:0,debt:0,fund:100,goal:0,dis:1,eco:0,trade:0,strike:0};for(const k in d)if(S[k]==null)S[k]=d[k]}
function cover(){for(const k in SV)cov[k]=new Uint8Array(N*N);S.map.forEach((c,i)=>{const v=SV[c.t];if(!v||S.strike||!lit(i)||!road(i))return;const r=Math.round(v[3]*S.fund/100*(1+.25*(c.u||0))),x=i%N,y=i/N|0;for(let Y=Math.max(0,y-r);Y<=Math.min(N-1,y+r);Y++)cov[c.t].fill(1,Y*N+Math.max(0,x-r),Y*N+Math.min(N-1,x+r)+1)})}
const calc0=calc;calc=function(){init();if(S.inf)S.money=1e9;const s=calc0(),m=S.m%12,summer=m>4&&m<8;
s.PO=S.map.reduce((a,c)=>a+(c.t=='pow'?600*(1+.5*(c.u||0)):0),0);s.WO=S.map.reduce((a,c)=>a+(c.t=='pump'?500*(1+.5*(c.u||0)):0),0);if(summer||m<2||m==11)s.PW=Math.round(s.PW*(summer?1.25:1.15));rp=s.PW?s.PO/s.PW:1;rw=s.WA?s.WO/s.WA:1;
let trade=0;if(S.trade){trade=Math.round((s.PO-s.PW)*(s.PO>s.PW?.1:.5)+(s.WO-s.WA)*(s.WO>s.WA?.1:.5));rp=rw=1}
cover();rs=S.map.flatMap((c,i)=>c.t=='road'?[i]:[]);pol=pol.map(v=>v*(S.eco?.7:1)*(1-S.edu/300));
const homes=S.map.flatMap((c,i)=>c.t=='res'&&c.l?[i]:[]);for(const k in SV)s[k]=homes.length?Math.round(homes.filter(i=>cov[k][i]).length/homes.length*100):0;
s.edu=Math.round(S.edu);s.crime=clamp(20+(100-s.work)*.4+Math.min(20,s.pop/200)-s.police*.35-s.edu*.2-s.jail*.1);
s.traffic=clamp(s.traffic-s.bus*.25-s.metro*.35-(rs.length?rs.reduce((a,i)=>a+(S.map[i].u||0),0)/rs.length:0)*8);
s.health=clamp(s.health-25+s.hosp*.25-(100-s.waste)*.1);
s.happy=clamp(s.happy+(s.police+s.school+s.cem)*.05-s.crime*.2-(100-s.waste)*.08);
s.land=clamp(50+s.green*.2+(s.police+s.school)*.15-s.inq*.6-s.crime*.3);
let serv=0;for(const c of S.map)if(SV[c.t])serv+=SV[c.t][4]*S.fund/100*(1+.2*(c.u||0));
const air=count('airport'),tour=count('monument')*s.happy*2+air*500;
s.up=Math.round(s.up+serv-Math.min(0,trade));s.income=Math.round(s.income*(1+s.edu/200)*(S.eco?.9:1)+tour+Math.max(0,trade));s.net=s.income-s.up;
if(air){dem.com+=30;dem.ind+=30}if(s.land<35)dem.res-=20;return stats=s};
const SZ={jail:[3,2],hosp:[2,2],uni:[3,2],airport:[4,2],pow:[2,2],school:[2,1],metro:[2,1],shelter:[2,1],dep:[2,1]},lastUp={};
const wipe=j=>{const c=S.map[j];c.t=c.w?'water':'grass';c.l=0;delete c.u;delete c.fire;delete c.age;delete c.k};
const place0=place;place=function(i){const c=S.map[i];
if(tool=='del'){delete c.fire;if(MG(c.t)&&c.t!='park'){for(const j of cinfo[cid[i]]?.cells||[i])wipe(j);ui();save();return}delete c.u}
if(tool=='up')return upg(i);
if(MG(tool)){const v=SV[tool],[w,h]=SZ[tool]||[1,1],cs=[];for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(i%N+x>=N||i+y*N>=N*N)return;cs.push(i+y*N+x)}
if(cs.some(j=>S.map[j].t!='grass')||(tool=='jail'&&S.jail))return;
if(v&&stats.pop<v[5])return say(`Si sblocca a ${v[5]} abitanti.`);
if(tool=='pump'&&!cs.some(j=>adj(j).some(k=>S.map[k].t=='water')))return say('La pompa va costruita accanto al fiume.');
if(tool!='park'){label();const ids=new Set();cs.forEach(j=>adj(j).forEach(k=>{if(S.map[k].t==tool)ids.add(cid[k])}));if(cs.length+[...ids].reduce((a,d)=>a+cinfo[d].n,0)>8)return say('Massimo 8 celle contigue per edificio.')}
const cost=T[tool][1];if(S.money<cost)return say('Fondi insufficienti.');S.money-=cost;if(tool=='jail')S.jail=1;cs.forEach(j=>S.map[j].t=tool);later();return}
if(tool=='dig'||tool=='fill'){if(c.t!=(tool=='dig'?'grass':'water')||S.money<50)return;S.money-=50;c.t=tool=='dig'?'water':'grass';ui();save();return}place0(i)};
const RN=['Strada','Strada urbana','Viale','Viale alberato','Arteria','Boulevard'];
function upg(i){const c=S.map[i];if(['grass','water','ruin'].includes(c.t)||Date.now()-(lastUp[i]||0)<700)return;lastUp[i]=Date.now();const u=c.u||0;if(u>=5)return say('Già al massimo livello!');
const cells=MG(c.t)?cinfo[cid[i]].cells:[i],cost=Math.round((c.t=='road'?20:Math.max(30,Math.abs(T[c.t]?.[1]||100)))*(u+1)*cells.length);
if(S.money<cost)return say(`Servono ${cost} €.`);S.money-=cost;cells.forEach(j=>S.map[j].u=u+1);say(`⬆️ ${c.t=='road'?RN[u+1]:T[c.t][0]}: livello ${u+2} di 6`);later()}
function alarm(t,i){say(t+' (tocca qui per vedere)');spot=i;$('msg').onclick=()=>{const p=pos(spot);view.x=p.x;view.z=p.z;look()}}
const built=()=>S.map.flatMap((c,i)=>(c.t in USE&&c.l)||SV[c.t]?[i]:[]);
function damage(i){const c=S.map[i];c.t='ruin';c.l=0;delete c.k;delete c.fire}
function disaster(){const B=built();if(!B.length)return say('Non c’è ancora nulla da colpire.');
const[name,r,p,line]=any([['🌍 Terremoto',8,.3],['🌪️ Tornado',1,.8,1],['☄️ Meteorite',3,.8],['🌊 Alluvione',12,.6],['🧊 Grandine',10,.08],['🔥 Incendio boschivo',6,.25],['🦎 Mostro gigante',1,.9,1],['🛸 UFO',1,1]]);
const e=any(B),ex=e%N,ey=e/N|0,a=Math.random()*6.28;
for(const i of B){const dx=i%N-ex,dy=(i/N|0)-ey,hit=line?Math.abs(dx*Math.sin(a)-dy*Math.cos(a))<1.5&&Math.hypot(dx,dy)<20:Math.hypot(dx,dy)<=r;
if(!hit||(name.includes('Alluvione')&&!near2(i))||!roll(p*(cov.shelter?.[i]?.5:1)))continue;if(name.includes('Incendio')||roll(.25))S.map[i].fire=1;else damage(i)}alarm(name+'!',e)}
const near2=i=>{for(let y=-3;y<4;y++)for(let x=-3;x<4;x++)if(S.map[i+y*N+x]?.t=='water')return true};
function events(){const s=stats;const burning=new Set(S.map.flatMap((c,i)=>c.fire?[i]:[]));S.map.forEach((c,i)=>{if(burning.has(i)&&c.fire){if(roll(cov.fire[i]?.8:.08))delete c.fire;else{for(const j of adj(i)){const n=S.map[j];if((n.t in USE&&n.l||SV[n.t])&&roll(cov.fire[i]?.04:.2))n.fire=1}if(roll(.3))damage(i)}}
if(c.t=='pow'||c.t=='pump'){c.age=(c.age||0)+1;if(c.age>360){damage(i);delete c.age;alarm('🏚️ Impianto troppo vecchio: è crollato.',i)}}});
const B=built();if(!B.length)return;const e=any(B);
if(roll(Math.min(.25,B.length*.001)*(S.m%12>4&&S.m%12<8?2:1))){S.map[e].fire=1;alarm('🔥 Incendio!',e)}
if(rs.length&&roll(s.traffic*(2-S.fund/100)/800)){const ok=cov.hosp[e];if(!ok&&S.map[e].l)S.map[e].l--;alarm(ok?'🚑 Incidente: soccorsi sul posto.':'🚗 Incidente senza soccorsi: ci sono feriti.',any(rs))}
if(s.health<45&&roll(.08)){for(let k=0;k<15;k++){const c=S.map[any(B)];if(c.t=='res'&&c.l)c.l--}say('🦠 Epidemia! Servono ospedali, acqua, fogne e rifiuti.')}
if(s.happy<35&&roll(.12)){for(let k=0;k<3;k++)S.map[any(B)].fire=1;alarm('✊ Rivolta in città!',e)}
if(s.crime>45&&roll(.1)){S.money-=600;say('🦹 Rapina: persi 600 €. Serve più polizia.')}
if(roll(.012)){const L=S.map.flatMap((c,i)=>c.p||c.a?[i]:[]);if(L.length){const i=any(L),c=S.map[i];if(c.p)delete c.p;else delete c.a;alarm('🔧 Guasto alla rete elettrica o idrica.',i)}}
if(S.fund<75&&!S.strike&&roll(.08)){S.strike=4;say('📢 Sciopero dei servizi: fondi troppo bassi.')}
if(roll(.004)){damage(e);alarm('🏚️ Crollo di un edificio!',e)}
if(S.dis&&B.length>20&&roll(.006))disaster()}
const tick0=tick;tick=function(){tick0();const s=stats;S.edu+=(s.school*.6+s.uni*.4-S.edu)*.03;
if(S.debt){const q=Math.min(S.debt,300);S.debt-=q;S.money-=q}if(S.strike)S.strike--;
for(const p of[100,500,1000,5000,10000,50000])if(s.pop>=p&&S.goal<p){S.goal=p;S.money+=p*2+1000;say(`🏆 Traguardo: ${p} abitanti!`)}
events();if(S.money<-10000){speed=0;say('💸 Bancarotta! Chiedi un prestito o inizia una nuova città.')}ui();save()};
const fill0=fill;fill=function(f){if(!f&&Date.now()-lf<2000)return;lf=Date.now();fill0();const s=stats,b=(k,t)=>`<button onclick="act('${k}')">${t}</button>`;
const tips=[s.crime>40&&'👮 «Troppi reati: polizia, scuole e lavoro.»',s.fire<60&&'🚒 «Molte case senza pompieri.»',s.hosp<60&&'🏥 «Vogliamo un ospedale!»',s.waste<60&&'🗑️ «I rifiuti si accumulano.»',s.traffic>60&&'🚌 «Troppo traffico: autobus o metro.»',s.inq>30&&'🏭 «Aria irrespirabile.»'].filter(Boolean).join('<br>')||'🙂 «Tutto bene, sindaco.»';
$('sheet').innerHTML+=`<div>${['❄️ Inverno','🌸 Primavera','☀️ Estate','🍂 Autunno'][((S.m%12+1)/3|0)%4]} · 🎓 Istruzione ${s.edu}% · 🚨 Crimine ${s.crime}% · 🏡 Valore terreni ${s.land}</div><div>Copertura: 🚒${s.fire}% 🚓${s.police}% 🏥${s.hosp}% 🏫${s.school}% 🗑️${s.waste}% ⚰️${s.cem}%</div><div>${tips}</div>`+b('fund',`Fondi servizi ${S.fund}%`)+b('loan',`Prestito 10000 € (debito ${S.debt})`)+b('trade',`Scambi coi vicini: ${S.trade?'sì':'no'}`)+b('eco',`Ordinanza verde: ${S.eco?'sì':'no'}`)+b('dis',`Disastri: ${S.dis?'sì':'no'}`)+b('boom','Scatena un disastro')+b('inf',`Soldi infiniti: ${S.inf?'sì':'no'}`)+b('exp','📋 Esporta salvataggio')+b('imp','📥 Importa salvataggio')};
function act(k){if(k=='fund')S.fund=S.fund>=125?50:S.fund+25;if(k=='loan'&&S.debt<20000){S.debt+=10000;S.money+=10000}if(k=='trade')S.trade^=1;if(k=='eco')S.eco^=1;if(k=='dis')S.dis^=1;if(k=='boom')disaster();if(k=='inf')S.inf^=1;if(k=='exp'){navigator.clipboard?.writeText(JSON.stringify(S));say('📋 Salvataggio copiato negli appunti')}if(k=='imp')navigator.clipboard?.readText().then(t=>{const d=JSON.parse(t);if(d.map?.length==N*N){S=d;keys.length=0;ui();save();say('✅ Salvataggio importato')}});ui();fill(1);save()}

/* traffico */
const cars=[],isRoad=i=>S.map[i]?.t=='road',next=(b,a)=>{const o=adj(b).filter(isRoad),f=o.filter(j=>j!=a),l=f.length?f:o;return l[Math.random()*l.length|0]};
function traffic(dt){
if(cars.length<Math.min(40,rs.length/3)){const a=rs[Math.random()*rs.length|0],b=next(a);if(b!=null){const g=new V.Group(),c=['#d63b30','#2563a8','#f2f2f2','#222','#e6a817'][Math.random()*5|0];box(g,c,.2,.045,.1,0,.025);box(g,'#9cc4dc',.1,.04,.09,-.01,.07);[-.06,.06].forEach(x=>box(g,'#111',.04,.04,.11,x,.005));sc.add(g);cars.push({g,a,b,p:0})}}
for(let k=cars.length-1;k>=0;k--){const c=cars[k];c.p+=dt*1.1;if(c.p>=1){const n=next(c.b,c.a);c.a=c.b;c.b=n;c.p=0}
if(c.b==null||!isRoad(c.a)||!isRoad(c.b)){sc.remove(c.g);cars.splice(k,1);continue}
const A=pos(c.a),B=pos(c.b),dx=B.x-A.x,dz=B.z-A.z;c.g.position.lerpVectors(A,B,c.p);c.g.position.x-=dz*.15;c.g.position.z+=dx*.15;c.g.position.y=.008;c.g.rotation.y=Math.atan2(-dz,dx)}}

/* telecamera e tocco */
const view={x:0,z:0,d:13,a:Math.PI/4},ray=new V.Raycaster(),plane=new V.Plane(new V.Vector3(0,1,0),0),P=new Map;let moved,multi,start;
function look(){cam.position.set(view.x+Math.sin(view.a)*view.d*.72,view.d*.7,view.z+Math.cos(view.a)*view.d*.72);cam.lookAt(view.x,0,view.z);sun.position.set(view.x+14,22,view.z+8);sun.target.position.set(view.x,0,view.z);sun.target.updateMatrixWorld();cam.updateMatrixWorld()}
function ground(p){ray.setFromCamera({x:p.x/cv.clientWidth*2-1,y:1-p.y/cv.clientHeight*2},cam);return ray.ray.intersectPlane(plane,new V.Vector3())}
function pan(a,b){const u=ground(a),v=ground(b);if(u&&v){view.x=Math.max(-N/2,Math.min(N/2,view.x+u.x-v.x));view.z=Math.max(-N/2,Math.min(N/2,view.z+u.z-v.z));look()}}
function at(p){const h=ground(p);if(!h)return;const x=Math.floor(h.x+N/2),y=Math.floor(h.z+N/2);if(x>=0&&y>=0&&x<N&&y<N)place(y*N+x)}
const pt=e=>({x:e.clientX,y:e.clientY});
cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);P.set(e.pointerId,pt(e));if(P.size==1){start=pt(e);moved=multi=false}else multi=true};
cv.onpointermove=e=>{const o=P.get(e.pointerId);if(!o)return;const p=pt(e);
if(P.size>1){const q=[...P].find(v=>v[0]!=e.pointerId)[1],h=v=>Math.hypot(v.x-q.x,v.y-q.y),an=v=>Math.atan2(v.y-q.y,v.x-q.x);
view.d=Math.max(4,Math.min(70,view.d*(h(o)+1)/(h(p)+1)));view.a+=Math.atan2(Math.sin(an(p)-an(o)),Math.cos(an(p)-an(o)));look();pan({x:(o.x+q.x)/2,y:(o.y+q.y)/2},{x:(p.x+q.x)/2,y:(p.y+q.y)/2})}
else{if(!moved&&Math.hypot(p.x-start.x,p.y-start.y)<8)return;if(tool=='move')pan(o,p);else if(!multi){if(!moved)at(start);const n=Math.ceil(Math.hypot(p.x-o.x,p.y-o.y)/6);for(let k=1;k<=n;k++)at({x:o.x+(p.x-o.x)*k/n,y:o.y+(p.y-o.y)*k/n})}moved=true}
P.set(e.pointerId,p)};
cv.onpointerup=e=>{if(P.size==1&&!moved&&!multi&&tool!='move')at(start);P.delete(e.pointerId)};
cv.onpointercancel=e=>P.delete(e.pointerId);
cv.onwheel=e=>{view.d=Math.max(4,Math.min(70,view.d*(e.deltaY>0?1.1:.9)));look()};

/* unione celle, modelli, menu, notiziario */
const MG=t=>t=='park'||t=='pow'||t=='pump'||t=='dep'||!!SV[t];let cid=[],cinfo=[];
function label(){cid=new Int32Array(N*N).fill(-1);cinfo=[];S.map.forEach((c,i)=>{if(cid[i]>=0||!MG(c.t))return;const q=[i],id=cinfo.length;cid[i]=id;for(let k=0;k<q.length;k++)for(const j of adj(q[k]))if(cid[j]<0&&S.map[j].t==c.t){cid[j]=id;q.push(j)}
const cx=q.reduce((a,j)=>a+j%N,0)/q.length,cy=q.reduce((a,j)=>a+(j/N|0),0)/q.length,d=j=>Math.hypot(j%N-cx,(j/N|0)-cy);q.sort((a,b)=>a-b);cinfo.push({n:q.length,cells:q,mid:q.reduce((b,j)=>d(j)<d(b)?j:b)})})}
const ARM=[[-.25,0],[.25,0],[0,-.25],[0,.25]];
function parkM(g,m,n,rk,ctr){const p='#d8c9a3';box(g,p,.16,.006,.16);ARM.forEach(([x,z],k)=>m>>k&1&&box(g,p,k<2?.5:.14,.006,k<2?.14:.5,x,0,z));
if(ctr&&n>1){if(n<3)cyl(g,'#4aa3d0',.16,.16,.02,0,0,0,16);else if(n<5){cyl(g,'#bdb8ad',.16,.17,.07,0,0,0,20);cyl(g,'#4aa3d0',.13,.13,.08,0,0,0,20);cyl(g,'#bdb8ad',.02,.03,.2)}
else{cyl(g,'#4aa3d0',n<8?.32:.4,n<8?.32:.4,.02,0,0,0,24);cyl(g,'#6aa84f',.09,.09,.05);if(n>=8){cyl(g,'#c9b27c',.07,.07,.16,0,.05,0,6);cyl(g,'#a8452f',0,.12,.1,0,.21,0,6)}}}
else{if(rk%4==0&&n>=5){box(g,'#e0602f',.12,.12,.12,.2,0,.2);box(g,'#2f7de0',.22,.03,.05,-.2,.1,.2)}if(rk%4==1&&n>=3)box(g,'#7a5a3a',.2,.05,.06,-.2,.04,.3);[[-.3,-.3],[.3,-.3],[-.3,.3],[.3,.3]].slice(0,n==1?3:1+rk%3).forEach(([x,z])=>tree(g,x,z,1.1))}}
function feature(g,t,n,h){
if(t=='pow'){for(let k=0;k<Math.min(4,n);k++){const x=[-.2,.2,-.2,.2][k],z=[-.2,-.2,.2,.2][k];add(g,C('tower',()=>new V.LatheGeometry([[.22,0],[.16,.25],[.125,.48],[.15,.7]].map(p=>new V.Vector2(...p)),24)),M('#cfccc4'),x,h,z);smoke(g,x,h+.75,z)}return}
if(t=='pump'){cyl(g,'#4f9fd6',.22,.2,.3,0,h+.3,0,20);for(const x of[-.12,.12])for(const z of[-.12,.12])cyl(g,'#7d8a91',.015,.015,.3,x,h,z,6);return}
if(t=='dep'){[[-.2,-.2],[.2,.2],[.2,-.2],[-.2,.2]].slice(0,Math.min(4,n+1)).forEach(([x,z])=>{cyl(g,'#c9c5ba',.17,.17,.1,x,h,z,20);cyl(g,'#6f7f4a',.15,.15,.11,x,h,z,20)});return}
const y=h+.15+n*.07;box(g,'#e8e4da',.4,.15+n*.07,.4,0,h,0);if(t=='hosp'){box(g,'#d33333',.22,.02,.06,0,y,0);box(g,'#d33333',.06,.02,.22,0,y,0)}
if(n>=4)cyl(g,'#999999',.12,.12,.012,.28,h,.28,12);sign(g,SV[t]?SV[t][0].split(' ')[0]:'',y+.3)}
function merged(g,c,i){const o=cinfo[cid[i]],n=o.n,rk=o.cells.indexOf(i),ctr=o.mid==i,t=c.t,m=nb(i).reduce((a,j,k)=>a|((S.map[j]?.t==t)<<k),0);
if(t=='park')return parkM(g,m,n,rk,ctr);if(n==1&&model[t])return model[t](g);
const col=SV[t]?SV[t][2]:{pow:'#cfccc4',pump:'#7aa7c7',dep:'#8a9a6a'}[t],h=.28+Math.min(n,8)*.03,x0=m&1?-.5:-.45,x1=m&2?.5:.45,z0=m&4?-.5:-.45,z1=m&8?.5:.45;
box(g,col,x1-x0,h,z1-z0,(x0+x1)/2,0,(z0+z1)/2);box(g,'#d8d2c8',x1-x0+.02,.02,z1-z0+.02,(x0+x1)/2,h,(z0+z1)/2);
if(ctr)feature(g,t,n,h);else if(rk%2)box(g,'#bbbbbb',.12,.06,.12,.15,h+.02,.1)}
const TOP={res:[.2,.64,1.44],com:[.3,.8,2.1],ind:[.3,.3,.3],pow:.75,pump:.9,dep:.2};
function decor(g,c,i){const u=c.u||0;if(!u||['road','park','ruin'].includes(c.t)||c.k>=0)return;let y;
if(c.t in USE){if(!c.l)return;y=TOP[c.t][c.l-1]}else if(MG(c.t))y=.28+Math.min(8,cinfo[cid[i]].n)*.03;else return;
const col=['#8fb4c9','#9fd0a0','#e6c860','#e08a50','#d9d9ff'];for(let k=0;k<u;k++){const w=.4-k*.05;box(g,col[k],w,.1,w,0,y,0);y+=.1}
box(g,'#2a3f8f',.28,.012,.18,.1,y,0);if(u>=3)cyl(g,'#444444',.12,.12,.012,-.1,y,0,12);if(u>=5)cyl(g,'#f0c040',.008,.018,.5,0,y,0,6)}
function roadMat(m,u){return C(`r${m}_${u}`,()=>std(tex(g=>{noise(g,'#b9b5ac',500);const w=22-u*2,L=128-2*w;g.fillStyle=u>1?'#3b3f45':'#43474d';g.fillRect(w,w,L,L);
[[0,w,w,L],[128-w,w,w,L],[w,0,L,w],[w,128-w,L,w]].forEach((a,k)=>m>>k&1&&g.fillRect(...a));
[[0,64],[128,64],[64,0],[64,128]].forEach((p,k)=>{if(!(m>>k&1))return;g.beginPath();g.moveTo(...p);g.lineTo(64,64);if(u>=3){g.strokeStyle='#4f9a45';g.lineWidth=(u-2)*4;g.setLineDash([])}else{g.strokeStyle='#f4f1e0';g.lineWidth=3;g.setLineDash(u?[]:[10,8])}g.stroke()})}),.95))}
V.Color.prototype.constructor;F.glass.push(curtain('#7b5fa0'),curtain('#4a8f9f'));
model.com=(g,l,r)=>{const v=r()*3|0,m=F.glass[r()*F.glass.length|0];
if(l==1){block(g,m,.8,.22,.55,0,0,-.08);box(g,['#c0392b','#2c6e8f','#d98e1f','#6a4c93'][r()*4|0],.82,.025,.14,0,.14,.25)}
else if(l==2){if(v==0)block(g,m,.64,.8,.6);else if(v==1){block(g,m,.34,.8,.6,0,-.15);block(g,m,.3,.5,.6,0,.18)}else{block(g,m,.5,.6,.5,0,-.2,-.2);block(g,m,.5,.9,.5,0,.2,.2)}}
else{if(v==0){block(g,m,.64,1.44,.64);block(g,m,.46,.8,.46,1.46)}else if(v==1){block(g,m,.3,1.8,.5,0,-.2);block(g,m,.3,1.4,.5,0,.2)}else{block(g,m,.7,.9,.7);block(g,m,.5,.7,.5,.92);block(g,m,.3,.6,.3,1.64)}cyl(g,'#bbbbbb',.006,.012,.45,0,2.1,0)}};
T.up=['⬆️ Migliora',0];
const CAT={'🛣️ Strade':['road'],'🏘️ Zone':['res','com','ind'],'🔌 Reti':['line','pipe','sew'],'⚡ Energia e acqua':['pow','pump','dep'],'🚨 Servizi pubblici':['fire','police','hosp','school','uni','waste','cem','shelter','jail'],'🚌 Trasporti':['bus','metro','airport'],'🌳 Verde e svago':['park','monument'],'⛰️ Terreno':['dig','fill']};
function btn(t,f){const b=document.createElement('button');b.textContent=t;b.onclick=f;$('sheet').append(b)}
function macro(){$('sheet').innerHTML='';for(const k in CAT)btn(k,()=>{$('sheet').innerHTML='';btn('← Indietro',macro);for(const t of CAT[k])btn(`${T[t][0]}${SZ[t]?` ${SZ[t][0]}×${SZ[t][1]}`:''} ${T[t][1]<0?'+'+-T[t][1]:T[t][1]} €`,()=>pick(t))});btn('⬆️ Migliora edifici',()=>pick('up'));btn('🧨 Demolisci',()=>pick('del'))}
const sty=document.createElement('style');sty.textContent='#msg{overflow:hidden;white-space:nowrap;background:#0007;border-radius:8px;padding:5px 0}#msg span{display:inline-block;padding-left:100%;animation:tk 25s linear infinite}@keyframes tk{to{transform:translateX(-100%)}}';document.head.append(sty);
const news=['Benvenuto, sindaco! Costruisci una centrale e collegala con i pali.'];
function ticker(t){if(news[news.length-1]!=t)news.push(t);if(news.length>6)news.shift();const m=$('msg');m.innerHTML='<span></span>';const e=m.firstChild;e.textContent=news.join('     ⬥     ');e.style.animationDuration=Math.max(20,e.textContent.length*.25)+'s'}
ticker(news[0]);

/* interfaccia e ciclo */
$('tools').innerHTML='<button id="build">🏗️ Costruisci</button><button id="done" hidden>✋ Fine</button>';
function show(k){sheet=sheet==k?'':k;const el=$('sheet');el.hidden=!sheet;el.innerHTML='';if(sheet=='idx')fill(1);if(sheet=='build')macro()}
function pick(k){tool=k;sheet='';$('sheet').hidden=true;$('done').hidden=k=='move';$('build').textContent=k=='move'?'🏗️ Costruisci':T[k][0];say(k=='move'?'Un dito per spostarti, due per zoom e rotazione.':'Tocca o trascina per costruire. Due dita per muovere la vista.');ui()}
$('build').onclick=()=>show('build');$('done').onclick=()=>pick('move');$('info').onclick=()=>show('idx');
$('speed').onclick=()=>{speed=(speed+1)%3;ui()};$('tax').onclick=()=>{S.tax=S.tax>=13?5:S.tax+2;ui();save()};
let armed=0;$('new').onclick=e=>{const b=e.target;if(!armed){b.textContent='Confermi? Cancella tutto';armed=setTimeout(()=>{armed=0;b.textContent='Nuova città'},3000);return}clearTimeout(armed);armed=0;b.textContent='Nuova città';S=fresh();ui();save()};
function resize(){R.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();look()}
addEventListener('resize',resize);resize();ui();
let last=0,acc=0;R.setAnimationLoop(ms=>{const t=ms/1000,dt=Math.min(.1,t-last);last=t;
if(speed){acc+=dt;if(acc>(speed==1?2.4:.6)){acc=0;tick()}traffic(dt*speed)}
water.map.offset.x=t*.03;const day=Math.max(0,Math.min(1,.8+Math.sin(t/25)));sun.intensity=.15+.8*day;sc.background.setHSL(.57,.5,.15+.6*day);sc.fog.color.copy(sc.background);
for(const a of live)if(a)a.forEach((o,k)=>{const u=o.userData;if(u.k!=null){const p=(t*.35+u.k)%1;o.position.y=u.y+p*.6;o.scale.setScalar(.5+p*1.4)}else if(u.x!=null&&speed){o.position.y=Math.abs(Math.sin(t*7+k*2))*.025;o.position.x=u.x+Math.sin(t+k*2)*.07}});
R.render(sc,cam)});
