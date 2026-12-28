// 콘: 통을 문질러 공 만들기 → 콘에 올리기(세 개까지) → 초코에 퐁당 → 올리기 → 손님
import {THREE,SND,look,scene,mat,solid,rbox,mesh,ball,tex,lathe,clay,blobAt,V3,PI,TAU,clamp,lerp,rnd,smooth,damp,PINK,CREAM,MINT,YEL,METAL,DARK,noiT,face,puff,mist,burst,G,W,Hh,BOUT,DECO,CP,flyOut,go,Paint,creamMat,gridG,tint,okBtn,cam,scr,floorAt,tv,wc,up3,buzz,say,col,near,HK} from './kit.js';
import {FLV,offer} from './flavors.js';
const root=new THREE.Group();scene.add(root);root.visible=false;
let FL=['vanilla','straw','choco'].map(k=>FLV[k]);
// ---------- 아이스크림 통 세 개 ----------
const M=new THREE.Group();root.add(M);const TZ=3.75,TY=.62,TW=.6,TD=.98,TX=[-1.4,0,1.4];
blobAt(0,TZ,6.2,M,.08);mesh(lathe([[0,0],[.78,0],[.8,.06],[.7,.14],[.66,.4],[.76,.5],[.76,.55],[0,.55]],48),MINT,0,.02,1.4,M);
{const w=clay('#8fd0f5',.32);
 for(const [x,z,a,d] of[[0,TZ-1.16,4.5,.2],[0,TZ+1.16,4.5,.2]])mesh(rbox(a,.92,d,.1,3),w,x,.5,z,M);for(const x of[-2.15,-.7,.7,2.15])mesh(rbox(.2,.92,2.5,.1,3),w,x,.5,TZ,M);
 mesh(rbox(4.4,.3,2.4,.1,2),w,0,.17,TZ,M);
 const F=new THREE.Group();F.position.set(0,.44,TZ+1.0);M.add(F);}
const NX=40,NZ=64,tubs=TX.map((x,k)=>{const g=new THREE.PlaneGeometry(TW*2,TD*2,NX,NZ);g.rotateX(-PI/2);const n=g.attributes.position.count,h=new Float32Array(n);
  g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('sy',new THREE.BufferAttribute(new Float32Array(n*4),4));
  const mm=[0,.85].map(speck=>creamMat({speck,scale:.7,bump:.03})),m=solid(new THREE.Mesh(g,mm[0]));m.mm=mm;m.position.set(x,TY,TZ);m.frustumCulled=false;M.add(m);
  const tag=mesh(rbox(.62,.36,.1,.05,3),clay('#fffaf4',.4),x,.62,TZ+1.28,M);tag.rotation.x=-.1;const dot=new THREE.Group();dot.position.set(x,.61,TZ+1.39);M.add(dot);
  return {g,h,m,x,dot,dirty:true};});
function fillTub(t,k){const p=t.g.attributes.position;for(let i=0;i<t.h.length;i++){const x=p.getX(i),z=p.getZ(i),e=Math.max(Math.abs(x)/TW,Math.abs(z)/TD);t.h[i]=.17+.13*Math.cos(x*2.1)*Math.cos(z*1.3)+.055*Math.sin((x*.8+z)*9+Math.sin(x*5+k*2)*1.3)+.02*Math.sin(x*17+z*6)-.22*smooth(.86,1,e);}t.dirty=true;}
function shapeTub(t,k){const p=t.g.attributes.position,c=t.g.attributes.color,f=FL[k];for(let i=0;i<t.h.length;i++){p.setY(i,t.h[i]);const q=clamp(.5-(t.h[i]-.1)*1.6,0,.6);col.copy(f.C).lerp(f.D,q*.42);c.setXYZ(i,col.r,col.g,col.b);}p.needsUpdate=c.needsUpdate=true;t.g.computeVertexNormals();t.dirty=false;}
function carve(t,x,z,dx,dz,a){const l=Math.hypot(dx,dz)||1,ux=dx/l,uz=dz/l,p=t.g.attributes.position;for(let i=0;i<t.h.length;i++){const px=p.getX(i)-x,pz=p.getZ(i)-z,d=Math.hypot(px,pz);if(d>.42)continue;const s=Math.abs(px*uz-pz*ux);
    const cut=a*(1-smooth(.13,.27,d)),ridge=a*.42*smooth(.2,.27,s)*(1-smooth(.29,.41,d));t.h[i]=Math.max(-.28,Math.min(.42,t.h[i]-cut+ridge+(d<.22?Math.sin(p.getZ(i)*46+p.getX(i)*23)*.0035*a*8:0)));}t.dirty=true;}
// ---------- 아이스크림 공 ----------
const wob=(a,b)=>Math.sin(a*3+b*5)*.5+Math.sin(a*7-b*9+1)*.3+Math.sin(a*13+b*4)*.2,BR=.48;
function ballG(seed){return gridG(88,60,(u,v)=>{const a=-u*TAU,b=Math.min(v,.999)*PI*.93+.0005,s=Math.sin(b),c=Math.cos(b),sk=Math.exp(-Math.pow((b-1.98)/.23,2))*(.1+.055*Math.sin(a*5+seed)+.045*Math.sin(a*11+seed*2)+.03*Math.sin(a*19)),r=BR*(1+.014*wob(a*1+seed,b*1.7)+.012*Math.sin(b*24+Math.sin(a*2+seed)*1.4)*smooth(.35,.9,b)+sk);
  return [Math.cos(a)*s*r,Math.max(c,-.52+.05*Math.sin(a*7+seed))*r,Math.sin(a)*s*r];});}
const balls=[0,1,2].map(i=>{const m=solid(new THREE.Mesh(ballG(i*1.7),creamMat({speck:0,bump:.03,scale:1.1})));m.visible=false;return m;}),mP=creamMat({bump:.03,scale:1.1}),mS=creamMat({speck:.85,bump:.03,scale:1.1}),matOf=k=>FL[k].sp?mS:mP;
// ---------- 콘과 돼지 받침 ----------
const B=new THREE.Group();root.add(B);const CY=1.44,CN=new THREE.Group();B.add(CN);let coneM;
{const wt=tex(256,256,(g)=>{g.fillStyle='#e8ab62';g.fillRect(0,0,256,256);g.lineWidth=13;for(const [c,o] of[['#b9742f',0],['#f7cc8c',-9]]){g.strokeStyle=c;for(let i=-4;i<9;i++){g.beginPath();g.moveTo(i*64+o,0);g.lineTo(i*64+256+o,256);g.stroke();g.beginPath();g.moveTo(i*64+256+o,0);g.lineTo(i*64+o,256);g.stroke();}}},true);wt.repeat.set(4,2.4);
 const cm=new THREE.MeshStandardMaterial({map:wt,bumpMap:wt,bumpScale:2.2,roughness:.62}),cone=mesh(lathe([...Array.from({length:14},(_,i)=>[.05+.37*i/13,1.18*i/13]),[.455,1.2],[.46,1.25],[.455,1.3],[.42,1.31],[.36,1.2]],56),cm,0,.18,0,CN);coneM=cone;
 const P=clay('#ffa9c4',.36);mesh(lathe([[0,0],[.56,0],[.66,.08],[.68,.36],[.6,.54],[.36,.6],[.28,.54],[.24,.3],[0,.25]],56),P,0,0,0,B);
 for(const s of[-1,1]){const e=mesh(new THREE.ConeGeometry(.15,.26,20),P,s*.44,.63,.12,B);e.rotation.z=s*-.5;e.scale.z=.6;ball(.075,P,s*.33,.03,.52,B,1,.6,1);}
 ball(.17,clay('#ff7fa8',.4),0,.33,.65,B,1.15,.8,.5);for(const s of[-1,1])ball(.028,DARK,s*.06,.33,.735,B,.8,1.2,.4);}
const eyes=face(B,{x:.27,y:.44,z:.585,r:.062,cheek:.42,cy:.3,cz:.5,cheekC:'#ff7fa8',my:.19,mz:.665,mr:.055});blobAt(0,0,1.9,B,.012);
for(const b of balls)CN.add(b);
const HOME=new V3(0,.57,1.4);
const treat=new Paint(B,{y0:1.4,y1:2.2,hw:.5});
// ---------- 스쿱 ----------
const SC=new THREE.Group();M.add(SC);const cup=new THREE.Group();SC.add(cup);
{mesh(lathe([[0,-.34],[.16,-.31],[.29,-.2],[.35,-.02],[.355,.05],[.33,.05],[.32,-.02],[.26,-.17],[.13,-.27],[0,-.3]],48),mat('#eef3f8',{metalness:.55,roughness:.2}),0,0,0,cup);
 const h=mesh(new THREE.CapsuleGeometry(.055,.5,6,16),METAL,.0,.06,.62,cup);h.rotation.x=PI/2-.16;const g=mesh(new THREE.CapsuleGeometry(.105,.62,8,20),clay('#ff5c8f',.25),0,.16,1.2,cup);g.rotation.x=PI/2-.16;ball(.115,YEL,0,.235,1.62,cup);}
const roll=solid(new THREE.Mesh(ballG(4),mP));SC.add(roll);
let block=false,n=0,tub=1,q=0,fullT=0,go2=null,sx=0,sz=0,lift=1,rollA=0,vis=0;const from=new V3();
const top=i=>CY+.19+i*.54,stacked=()=>n;
function rub(len,dx,dy){if(block||q>=1||go2||n>=3)return;q=Math.min(1,q+len/(Math.min(W,520)*1.15));}
const S={scoop:{text:()=>n?'더 떠도 돼요!':'아이스크림을 문질러 떠요',demoText:'이렇게 쓱쓱 문질러요!',wait:1.5,demos:3,demoT:3.2,ready:()=>!go2&&q<1&&n<1&&!G.did,
  down(x,y){block=false;if(go2||n>=3)return;floorAt(x,y,TY+.15,wc);if(q<.03){tub=TX.reduce((b,t,i)=>Math.abs(t-wc.x)<Math.abs(TX[b]-wc.x)?i:b,0);roll.material=matOf(tub);tint(roll.geometry,()=>FL[tub].C);sx=TX[tub];}SND.pick();},
  move(x,y,dx,dy,len){rub(len);G.rx=(G.rx||0)+dx;G.ry=(G.ry||0)+dy;},up(){block=false;if(q>=1)place();},
  demo(a,k,dt){if(!a.got){a.got=true;if(q<.03){tub=Math.max(0,FL.findIndex(f=>G.want&&f.key===G.want.fl));roll.material=matOf(tub);tint(roll.geometry,()=>FL[tub].C);}a.p=null;}const w=smooth(.08,.16,k)*(1-smooth(.86,.95,k)),z=TZ+Math.sin(k*TAU*2.6)*.62,xx=TX[tub]+Math.sin(k*TAU*1.1)*.2;[a.x,a.y]=scr(tv.set(xx,TY+.3,z));a.on=k>.08&&k<.92;if(a.on){if(a.p){const l=Math.hypot(a.x-a.p[0],a.y-a.p[1]);rub(l*.42);}a.p=[a.x,a.y];G.px=a.x;G.py=a.y;}},
  step(dt,t){const act=G.ptr!==null||(G.auto&&G.auto.on);if(G.ptr!==null&&G.still>.25&&!block)q<1&&!go2&&n<3&&(q=Math.min(1,q+dt*.3));
    if(act&&!block&&!go2&&n<3){floorAt(G.px,G.py,TY+.15,wc);let gx=clamp(wc.x,TX[tub]-.3,TX[tub]+.3),gz=clamp(wc.z,TZ-.66,TZ+.66);
      const ox=sx,oz=sz;sx=damp(sx,gx,16,dt);sz=damp(sz,gz,16,dt);let dx=sx-ox,dz=sz-oz,l=Math.hypot(dx,dz);if(l>.004&&q<1){carve(tubs[tub],sx-TX[tub],sz-TZ-.1,dx,dz,Math.min(.05,l*.5));rollA+=l*3;if(Math.random()<l*3)puff(sx,TY+.35,sz-.2,.9,FL[tub].C,1.4);}
      G.scr=damp(G.scr||0,q<1?clamp(l/dt/3,0,1):0,14,dt);if(q>.03)G.did=true;}else G.scr=damp(G.scr||0,0,14,dt);
    SND.loop('scrape',G.scr*.16,1500+G.scr*1300+Math.sin(t*31)*300);SND.loop('cream',G.scr*.18,500);
    if(q>=1&&!go2){fullT+=dt;if(fullT<=dt){SND.tone(880,.12,.3);SND.tone(1320,.1,.35,{at:.08});buzz(15);burst(wc.set(sx,TY+.8,sz),6,['#fff','#ffd84d'],1.4);}if(G.ptr===null&&fullT>.25||fullT>.75)place();}
    // 콘 위로 날아가 톡
    if(go2){go2.t+=dt*1.55;const k=Math.min(1,go2.t);if(k>=1){const b=balls[n];b.material=matOf(tub);tint(b.geometry,()=>FL[tub].C);b.visible=true;b.position.set(rnd(-.03,.03),top(n),rnd(-.03,.03));b.rotation.y=rnd(0,6);b.sq=0;b.sv=-7.5;n++;SND.squish(1.2);SND.plop();buzz(25);G.jv+=1;cam.kick=.7;const w=B.localToWorld(wc.set(0,top(n-1),0));for(let i=0;i<14;i++)puff(w.x+rnd(-.3,.3),w.y-.2,w.z+rnd(0,.3),1.6,FL[tub].C,1.8);HK.wish('fl',FL[tub].key);go2=null;q=0;fullT=0;block=G.ptr!==null;okBtn(true);say(n<3?'더 떠도 돼요!':'우와, 세 개!');G.settle=0;}}
    if(n>=3&&!go2){G.settle+=dt;if(G.settle>.8)go('dip');}
    const showS=n<3||go2;vis=damp(vis,showS?1:0,9,dt);}},...DECO};
function place(){if(go2||q<1)return;go2={t:0,x:SC.position.x,y:SC.position.y,z:SC.position.z};SND.grain(700,1,.2,.12);}
// ---------- 초코 냄비 세 개: 콘을 거꾸로 들어 퐁당 담근다 ----------
const POTS=new THREE.Group();root.add(POTS);const PZ=4.55,LQ=.56,DP=new V3(0,.02,2.2);
const pots=[['#4a1e0c','#ff9cc0','#5f2a14'],['#ff6f9f','#8fd0f5','#ff6f9f'],['#fff3dc','#ffd257','#fff3dc']].map(([c,p,l],i)=>{const g=new THREE.Group(),h=new V3(-1.5+i*1.5,.02,PZ);g.position.copy(h);POTS.add(g);const P=clay(p,.32);
  mesh(lathe([[0,0],[.5,0],[.64,.07],[.69,.3],[.68,.58],[.725,.62],[.735,.67],[.7,.7],[.645,.66],[.63,.4],[0,.36]],56),P,0,0,0,g);for(const s of[-1,1]){const t=mesh(new THREE.TorusGeometry(.12,.045,10,22),P,s*.74,.5,0,g);t.scale.x=.75;}
  const F=new THREE.Group();F.position.set(0,.3,.64);g.add(F);face(F,{x:.19,y:.05,z:.02,r:.055,cheek:.34,cy:-.05,cz:-.05,cheekC:'#ff7fa8',my:-.03,mz:.055,mr:.05});
  const lg=gridG(48,12,(u,v)=>{const a=-u*TAU,r=.665*Math.max(v,.001);return [Math.cos(a)*r,0,Math.sin(a)*r];}),lm=mesh(lg,new THREE.MeshStandardMaterial({color:l,roughness:.22,envMapIntensity:.45}),0,LQ,0,g);lm.castShadow=false;blobAt(0,0,1.9,g,.06);
  return {g,home:h,lg,lm,C:new THREE.Color(c),L:new THREE.Color(l),i,w:0,show:0,kind:'dish',bl:null};});
let dp=null,dn=0,dq=null,out=0,cT=0;const topY=()=>top(Math.max(0,n-1))+BR,rg=()=>n<2?.62:Math.min(1.2,(n-1)*.54+.5),AIR=.32;
function dipTo(i){if(out)return;if(dp){if(dp.ph==='out')dq=i;return;}dp={i,f:0,d:0,ph:'go',in:false};SND.pick();okBtn(false);G.did=true;}
S.dip={text:'꾸욱 눌러 퐁당 담가요',off:true,paint:true,enter(){dp=null;dn=0;dq=null;out=0;hop=.0001;B.rotation.y=0;},leave(){if(!dp&&!out){out=1;okBtn(false);from.copy(B.position);}},
  press(){if(dp||out||hop||(dn&&G.idle<4))return null;return scr(tv.copy(pots[dn%3].home).setY(LQ+.1));},prog(){return dp?(dp.ph==='go'?0:dp.d):null;},
  down(x,y){let b=0,bd=1e9;for(const p of pots){const d=Math.abs(scr(tv.copy(p.home).setY(.5))[0]-x);if(d<bd){bd=d;b=p.i;}}dipTo(b);},
  step(dt,t){
    if(hop){hop=Math.min(1,hop+dt*1.7);const k=smooth(0,1,hop);B.position.lerpVectors(HOME,DP,k);B.position.y+=Math.sin(k*PI)*.5;if(hop>=1){hop=0;G.jv+=1.5;SND.grain(500,1.5,.3,.09);}return;}
    if(out){flyOut(dt,from,'top',.5);return;}
    if(!dp){if(dq!==null){const i=dq;dq=null;dipTo(i);}return;}
    const p=pots[dp.i],mid=(topY()+.18)/2,len=topY()-mid,R0=rg(),full=R0+AIR;
    if(dp.ph==='go'){dp.f+=dt*1.75;if(dp.f>=1){dp.f=1;dp.ph='in';dp.t=0;}}
    else if(dp.ph==='in'){dp.t+=dt;const hold=G.ptr!==null||dp.d*full<AIR+.3;if(hold&&dp.d<1)dp.d=Math.min(1,dp.d+dt*(dp.in?.62:1.3));else if(!hold||(dp.e=(dp.e||0)+dt)>.3)dp.ph='out';}
    else if(dp.d>0){dp.d=Math.max(0,dp.d-dt*1.35);}else{dp.f-=dt*1.6;}
    const sub=dp.d*full-AIR;if(sub>0&&!dp.in){dp.in=true;p.w=1;SND.plop();SND.squish(1.2);buzz(22);cam.kick=.5;for(let i=0;i<18;i++){const a=rnd(0,TAU);puff(p.home.x+Math.cos(a)*.5,LQ+.1,PZ+Math.sin(a)*.5,2,p.C,1.9);}}
    if(sub>0&&dp.ph==='in'){p.w=Math.max(p.w,.45);if((cT-=dt)<0){cT=.05;treat.coat(topY()-sub,p.C);}}
    if(dp.ph==='out'&&dp.in&&sub<=0){dp.in=false;p.w=.8;SND.squish(.9);treat.ft=1.7;}
    if(dp.ph==='out'&&dp.d<.3&&dp.f>.5&&Math.random()<dt*14)puff(p.home.x+rnd(-.15,.15),LQ+.4,PZ+rnd(-.1,.1),.3,p.C,1.7);
    SND.loop('pour',dp.in?.1:0,300+dp.d*200);
    const k=smooth(0,1,dp.f),rot=PI*smooth(.12,.92,dp.f),wb=dp.in?Math.sin(t*7)*.05:0,X=lerp(0,p.home.x,k),Y=lerp(B.position.y+mid,LQ+AIR+len,k)+Math.sin(k*PI)*.45-dp.d*full,Z=lerp(B.position.z,PZ,k);
    CN.rotation.set(rot,0,wb);tv.set(0,mid,0).applyEuler(CN.rotation);CN.position.set(X-B.position.x-tv.x,Y-B.position.y-tv.y,Z-B.position.z-tv.z);
    if(dp.f<=0&&dp.ph==='out'){dp=null;dn++;CN.position.set(0,0,0);CN.rotation.set(0,0,0);SND.loop('pour',0);SND.chime(2);G.jv+=2;buzz(15);const w=B.localToWorld(wc.set(0,topY()-.2,.3));burst(w,10,['#ffffff','#ffd84d','#ff9fc0'],2);okBtn(true);G.idle=0;if(dn===1)say('또 담가도 돼요!');}}};
let hop=0;
function potStep(dt,t){const on=G.st==='dip'&&!out;for(const p of pots){p.show=clamp(p.show+(on?dt*2.2:-dt*3),0,1);p.g.visible=p.show>.01;if(!p.g.visible)continue;p.g.position.z=PZ+(1-smooth(0,1,p.show))*3.2;p.w=damp(p.w,0,1.6,dt);
    const a=p.lg.attributes.position;for(let j=0;j<a.count;j++){const x=a.getX(j),z=a.getZ(j),r=Math.hypot(x,z);a.setY(j,(Math.sin(r*22-t*13)*.028*p.w+Math.sin(x*5+t*2)*.004)*(1-smooth(.5,.67,r)));}a.needsUpdate=true;p.lg.computeVertexNormals();}}
export default {root,M:[M],treat,S,order:['scoop','dip','top','done'],tops:[6,7,0,3],look:[0,1,3],
  setup(o){const k=o.flavors||offer(3,o.fl||'straw',o.lv||9,Math.random);FL=k.map(q=>FLV[q]);tubs.forEach((t,i)=>{t.m.material=t.m.mm[FL[i].sp?1:0];t.dot.clear();const f=FL[i].make();f.scale.setScalar(.78);f.position.y=-.02;t.dot.add(f);});},
  nb:()=>n*2+1,bite(i){if(i>=n*2){coneM.visible=false;SND.crack();return {puff:'#e8ab62',y:.9};}const b=n-1-(i>>1),s=i%2?-1:1;return {b:[i%2?[-.06,top(b)-.02,.02,.7]:[.22,top(b)+.2,.2,.5]],c:FL[0].C};},
  cam:{scoop:{at:[0,1.5,2.6],w:4.75,h:6.1,el:.56,az:0,sh:.1},dip:{at:[0,2.02,3.6],w:4.75,h:7,el:.3,az:0,sh:.1},top:{...CP.top,at:[0,1.62,4.1],w:3.45,h:6},done:{at:[.3,1.72,3.2],w:3.75,h:4.7,el:.2,az:.06}},
  reset(){n=0;q=0;go2=null;fullT=0;hop=0;tub=1;dp=null;dq=null;out=0;dn=0;CN.position.set(0,0,0);CN.rotation.set(0,0,0);coneM.visible=true;for(const p of pots){p.show=0;p.g.visible=false;p.w=0;}sx=0;sz=TZ;G.settle=0;G.scr=0;B.position.copy(HOME);for(const b of balls){b.visible=false;b.scale.setScalar(1);b.sq=b.sv=0;}treat.ms=[];tubs.forEach((t,k)=>fillTub(t,k));roll.material=matOf(1);tint(roll.geometry,()=>FL[1].C);vis=1;SC.position.set(0,1.6,TZ);},
  build(){},
  step(dt,t){
    if(G.st!=='scoop')SND.loop('scrape',0);potStep(dt,t);
    for(const b of balls)if(b.visible&&G.st==='scoop'){b.sv+=(-b.sq*330-b.sv*13)*dt;b.sq+=b.sv*dt;const s=clamp(b.sq,-.3,.3);b.scale.set(1-s*.55,1+s,1-s*.55);}
    tubs.forEach((k,i)=>{if(k.dirty)shapeTub(k,i);});
    const act=(G.ptr!==null||(G.auto&&G.auto.on))&&!block&&!go2&&n<3&&G.st==='scoop',full=q>=1;lift=damp(lift,act?(full?.75:0):.55,10,dt);
    let x=sx,y=TY+.3+lift+(act?0:Math.sin(t*2.2)*.04),z=sz;cup.rotation.set(act&&!full?.42+Math.sin(rollA*2)*.05:.1,0,0);
    if(go2){const k=smooth(0,1,Math.min(1,go2.t)),h=B.position.y+top(n)+.08;x=lerp(go2.x,0,k);z=lerp(go2.z,B.position.z,k);y=lerp(go2.y,h,k)+Math.sin(k*PI)*.75;cup.rotation.x=.1;cup.position.set(0,-smooth(.72,1,go2.t)*.0,smooth(.8,1,go2.t)*.55);}else cup.position.set(0,0,0);
    SC.position.set(go2?x:damp(SC.position.x,x,22,dt),go2?y:damp(SC.position.y,y,16,dt),go2?z:damp(SC.position.z,z,22,dt));SC.visible=vis>.03;SC.scale.setScalar(Math.max(.03,vis));
    const s=go2?1:.32+.62*Math.pow(q,.6);roll.visible=q>.02;roll.scale.setScalar(s);roll.position.y=.02+s*.12;roll.rotation.set(act&&!full?-rollA*1.6:roll.rotation.x+(0-roll.rotation.x%TAU)*Math.min(1,dt*12),0,0);
    if(Math.random()<dt*1.6&&G.st==='scoop')mist(rnd(-1.6,1.6),TY+.45,TZ+rnd(-.7,.7),rnd(-.1,.1),rnd(.7,1.1));}};
const _b=treat.build.bind(treat);treat.build=()=>{for(const b of balls){b.scale.setScalar(1);b.sq=0;}treat.ms=balls.filter(b=>b.visible);treat.box={y0:1.5,y1:top(Math.max(0,n-1))+.42,hw:.5};_b();};
const _j=treat.jiggle;treat.jiggle=q=>{if(G.st==='scoop'||dp)return;for(const m of treat.ms)m.scale.set(1+q*.35,1-q*.5,1+q*.35);};
