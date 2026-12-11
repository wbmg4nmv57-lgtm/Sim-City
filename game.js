const N=24,KEY='borgonovo2',$=id=>document.getElementById(id),cv=$('c'),V=THREE;
const T={move:['✋ Muovi',0],road:['🛣️ Strada',10],res:['🏠 Case',100],com:['🏢 Uffici/negozi',120],ind:['🏭 Industria',150],pow:['⚡ Centrale',2000],park:['🌳 Parco',80],del:['🧨 Demolisci',5]};
const fresh=()=>({money:15000,m:0,tax:9,map:Array.from({length:N*N},(_,i)=>({t:Math.abs(i%N-17-Math.sin((i/N|0)/3)*2)<1.2?'water':'grass',l:0}))});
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
const mask=nb(i).reduce((m,j,k)=>m|((S.map[j]?.t=='road')<<k),0),warn=c.t in dem?(!on.has(i)?'⚡':!road(i)?'🛣️':''):'',key=[c.t,c.l,c.w,c.t=='road'?mask:0,warn].join();
if(keys[i]==key)return;keys[i]=key;if(tiles[i])sc.remove(tiles[i]);
const g=tiles[i]=new V.Group();g.position.copy(pos(i));sc.add(g);
let s=(i+1)*2654435761%2147483647;const r=()=>(s=s*16807%2147483647)/2147483647;
const wet=c.t=='water'||c.w;
add(g,C(wet?'wb':'gb',()=>new V.BoxGeometry(1,wet?.2:.3,1)),wet?water:grass,0,wet?-.2:-.15,0).castShadow=false;
if(c.t=='road'){add(g,C('deck',()=>new V.PlaneGeometry(1,1).rotateX(-Math.PI/2)),roads[mask],0,.008,0).castShadow=false;if(c.w)box(g,'#999',.18,.2,.18,0,-.22,0)}
else if(c.t=='park')model.park(g);else if(c.t=='pow')model.pow(g);
else if(c.t in dem){if(c.l)model[c.t](g,c.l,r);else{const col={res:'#7fd06a',com:'#5fb4ec',ind:'#eac04f'}[c.t];[-.44,.44].forEach(o=>{box(g,col,.92,.02,.04,0,0,o);box(g,col,.04,.02,.92,o,0,0)})}}
else if(c.t=='grass'&&r()<.16)for(let k=r()*4|0;k>=0;k--)tree(g,r()*.7-.35,r()*.7-.35,.8+r()*.7);
if(warn){const sp=new V.Sprite(C('w'+warn,()=>new V.SpriteMaterial({depthTest:false,map:tex(x=>{x.font='90px system-ui';x.textAlign='center';x.fillText(warn,64,96)})})));sp.scale.set(.4,.4,1);sp.position.y=.5+c.l*.7;g.add(sp)}
})}

/* simulazione */
function calc(){on=new Set;const q=[];S.map.forEach((c,i)=>{if(c.t=='pow'){on.add(i);q.push(i)}});
for(const i of q)for(const j of adj(i)){const t=S.map[j].t;if(!on.has(j)&&t!='grass'&&t!='water'){on.add(j);q.push(j)}}
let pop=0,cj=0,ij=0,up=0;for(const c of S.map){if(c.t=='res')pop+=c.l*20;if(c.t=='com')cj+=c.l*10;if(c.t=='ind')ij+=c.l*15;up+={road:1,park:4,pow:100}[c.t]||0}
const f=v=>Math.max(-100,Math.min(100,Math.round(v-(S.tax-9)*8)));dem={res:f((cj+ij)*1.3+60-pop),com:f(pop*.35+10-cj),ind:f(pop*.5+30-ij)};
return{pop,net:Math.round((pop+cj+ij)*S.tax/10)-up}}
function ui(){const s=calc();$('info').textContent=`💰 ${S.money} € (${s.net>=0?'+':''}${s.net})  👥 ${s.pop}  📅 mese ${S.m+1}  |  Domanda: 🏠${dem.res} 🏢${dem.com} 🏭${dem.ind}`;
$('speed').textContent=['⏸ Pausa','▶️ Normale','⏩ Veloce'][speed];$('tax').textContent=`Tasse ${S.tax}%`;refresh()}
function tick(){const s=calc();S.money+=s.net;S.m++;S.map.forEach((c,i)=>{if(!(c.t in dem))return;const ok=on.has(i)&&road(i);
if(ok&&dem[c.t]>0&&c.l<3&&Math.random()<.2){c.l++;dem[c.t]-=8}else if(c.l&&(!ok||dem[c.t]<-30)&&Math.random()<.12)c.l--});ui();save()}
function place(i){const c=S.map[i];let cost=T[tool][1];
if(tool=='del'){if(c.t=='grass'||c.t=='water')return}else{if(c.t!='grass'&&!(c.t=='water'&&tool=='road'))return;if(c.t=='water')cost*=5}
if(S.money<cost)return say('Fondi insufficienti.');S.money-=cost;c.l=0;
if(tool=='del'){c.t=c.w?'water':'grass';delete c.w}else{if(c.t=='water')c.w=1;c.t=tool}ui();save()}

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
for(const k in T){const b=document.createElement('button');b.textContent=T[k][0]+(T[k][1]?` ${T[k][1]} €`:'');b.className=k==tool?'on':'';b.onclick=()=>{tool=k;[...$('tools').children].forEach(x=>x.className=x==b?'on':'');say(k=='move'?'Un dito per spostarti, due per zoom e rotazione.':'Tocca o trascina per costruire. Due dita per muovere la vista.')};$('tools').append(b)}
$('speed').onclick=()=>{speed=(speed+1)%3;ui()};$('tax').onclick=()=>{S.tax=S.tax>=13?5:S.tax+2;ui();save()};
let armed=0;$('new').onclick=e=>{const b=e.target;if(!armed){b.textContent='Confermi? Cancella tutto';armed=setTimeout(()=>{armed=0;b.textContent='Nuova città'},3000);return}clearTimeout(armed);armed=0;b.textContent='Nuova città';S=fresh();ui();save()};
function resize(){R.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();look()}
addEventListener('resize',resize);resize();ui();
let last=0,acc=0;R.setAnimationLoop(ms=>{const t=ms/1000,dt=Math.min(.1,t-last);last=t;
if(speed){acc+=dt;if(acc>(speed==1?2.4:.6)){acc=0;tick()}traffic(dt*speed)}
water.map.offset.x=t*.03;
for(const g of tiles)g.userData.puffs?.forEach(p=>{const k=(t*.35+p.userData.k)%1;p.position.y=p.userData.y+k*.6;p.scale.setScalar(.5+k*1.4)});
R.render(sc,cam)});
