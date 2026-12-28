// 손님: 작은 창에서 따라보기, 다 만들면 나와서 한 입씩 먹기, 깜짝 반응
import * as K from './kit.js';
import {doll} from './guests.js';
const {THREE,SND,scene,renderer,camera,mesh,V3,PI,TAU,clamp,lerp,rnd,smooth,damp,puff,mist,burst,G,EAT,HK,DECO,cam,scr,say,buzz,tv,wc,up3,$,spawn}=K;
let D=null,where='';const B=()=>K.__R().treat.B,R=()=>K.__R();
export const guest=()=>D;
export function setGuest(kind){if(D)D.g.removeFromParent();D=doll(kind);D.mood='idle';D.joy=D.chew=0;D.wo=0;D.wt=0;where='';}
const shadow=on=>{D.blob.visible=on;D.body.visible=on;};
export function toWorld(){if(where==='w')return;where='w';scene.add(D.g);D.g.scale.setScalar(1);D.g.rotation.set(0,0,0);shadow(true);}
export function toWindow(){if(where==='p')return;where='p';PS.add(D.g);D.g.position.set(0,-1.0,0);D.g.rotation.set(0,0,0);D.g.scale.setScalar(1);D.mood='idle';shadow(false);ring.color.set(D.k.a);face.color.set(D.k.a).lerp(new THREE.Color('#ffffff'),.72);}
export function hide(){if(D)D.g.removeFromParent();where='';}

// ---------- 작은 창: 손님 얼굴이 손가락을 따라본다 ----------
const PS=new THREE.Scene();PS.environment=scene.environment;PS.add(new THREE.HemisphereLight('#fff6f2','#ffd3e0',1.0));{const l=new THREE.DirectionalLight('#fff2e2',2.0);l.position.set(-3,5,6);PS.add(l);}
const face=new THREE.MeshBasicMaterial({color:'#ffe3ec',toneMapped:false}),ring=new THREE.MeshBasicMaterial({color:'#ff6fa3',toneMapped:false});
{const s=new THREE.Mesh(new THREE.CircleGeometry(1.24,56),new THREE.MeshBasicMaterial({color:'#ffffff',toneMapped:false}));s.position.set(0,.66,-1.32);PS.add(s);const r=new THREE.Mesh(new THREE.RingGeometry(1.1,1.2,56),ring);r.position.set(0,.66,-1.28);PS.add(r);const d=new THREE.Mesh(new THREE.CircleGeometry(1.11,56),face);d.position.set(0,.66,-1.3);PS.add(d);}
const pc=new THREE.PerspectiveCamera(20,1,.1,30);pc.position.set(0,.96,9);pc.lookAt(0,.96,0);pc.updateMatrixWorld();
export const WIN={x:6,y:70,s:122,on:false};
K.onRender(()=>{WIN.info={...renderer.info.render};if(!WIN.on||where!=='p')return;const {x,y,s}=WIN,H=innerHeight;renderer.autoClear=false;renderer.setScissorTest(true);renderer.setViewport(x,H-y-s,s,s);renderer.setScissor(x,H-y-s,s,s);renderer.clearDepth();
  const sh=renderer.shadowMap.autoUpdate;renderer.shadowMap.autoUpdate=false;renderer.render(PS,pc);renderer.shadowMap.autoUpdate=sh;renderer.setScissorTest(false);renderer.setViewport(0,0,innerWidth,H);renderer.setScissor(0,0,innerWidth,H);renderer.autoClear=true;});
let wander=0,wx=.4,wy=-.3;
export function windowStep(dt){if(!D||where!=='p')return;const cx=WIN.x+WIN.s/2,cy=WIN.y+WIN.s/2,on=G.ptr!==null||(G.auto&&G.auto.x!==undefined);
  if(on){const x=G.ptr!==null?G.px:G.auto.x,y=G.ptr!==null?G.py:G.auto.y;D.look((x-cx)/Math.max(innerWidth,360)*1.35,-(y-cy)/innerHeight*1.0);}else{if((wander-=dt)<0){wander=rnd(1.4,3);wx=rnd(.05,.55);wy=rnd(-.42,-.05);}D.look(wx,wy);}
  D.wo=on&&G.moved>30&&G.still<.4?.32:0;D.step(dt,G.t);}
// 기쁜 일: 눈웃음, 폴짝, 하트
export function cheer(big){if(!D)return;D.joy=big?1.7:1;D.boing(big?4.5:3);if(where==='p')floatUp(WIN.x+WIN.s*.75,WIN.y+WIN.s*.35,big?4:2);}
export function floatUp(x,y,n,ch='♥'){for(let i=0;i<n;i++){const e=document.createElement('i');e.className='fl';e.textContent=ch;e.style.left=x+rnd(-26,26)+'px';e.style.top=y+rnd(-12,12)+'px';e.style.animationDelay=i*.12+'s';e.style.fontSize=rnd(20,34)+'px';document.body.appendChild(e);setTimeout(()=>e.remove(),1700+i*120);}}

// ---------- 다 만들었을 때: 찰칵 → 손님 등장 → 한 입씩 → 깜짝 반응 ----------
let ph='',T=0,n=0,N=5,bT=-1,bx=0,gx=0,React='',auto=0,fed=false;const HOMEX=1.2,GZ=2.55,BX=-.72;
const RE={cone:'spin',cup:'jump',bar:'shiver',shake:'burp',bingsu:'shiver'};
const E=EAT.b.value,foodAt=(y=.65)=>{const b=R().treat.box;return tv.set(B().position.x,B().position.y+lerp(b.y0,b.y1,y),B().position.z+.35);};
function crumbs(w,c,k=14){for(let i=0;i<k;i++)puff(w.x+rnd(-.2,.2),w.y+rnd(-.15,.15),w.z+rnd(0,.25),1.9,i%3?c:null,1.9);}
function bite(){const r=R(),o=r.bite(n);n++;SND.chomp();buzz(18);cam.kick=.5;D.chew=.5;D.joy=.42;G.jv+=.8;const c=new THREE.Color(o.c||'#ffffff');if(o.puff)c.set(o.puff);
  const q=new THREE.Quaternion().copy(B().quaternion).invert();
  for(const s of o.b||[]){const p=new V3(s[0],0,s[2]).applyQuaternion(q);p.y=s[1];const i=EAT.n.value;if(i<8){E[i].set(p.x,p.y,p.z,s[3]);EAT.n.value=i+1;}eatTops(p,s[3]*1.08);if(r.eatBits)r.eatBits(p,s[3]*1.02);crumbs(B().localToWorld(wc.copy(p).setZ(p.z+.3)).clone(),c);}
  if(o.tops)eatTops(o.tops[0],o.tops[1]);if(!o.b&&!o.gulp)crumbs(foodAt(.6).clone(),c,18);
  floatUp(...scr(foodAt(.95)),1,'냠');
  if(n>=N){G.eaten=true;eatTops(new V3(),99);for(const m of r.treat.ms||[])m.visible=false;}}
function eatTops(p,r){const L=R().treat.tops;for(let i=L.length-1;i>=0;i--){const t=L[i];if(t.o.position.distanceTo(p)<r||r>50){const w=t.o.getWorldPosition(new V3());burst(w,3,['#ffffff','#ffd84d'],1.2);t.o.removeFromParent();L.splice(i,1);}}}
function feed(){if(ph!=='feed'||bT>=0)return;bT=0;fed=true;G.idle=0;}
Object.assign(DECO.done,{text:'찰칵!',
  enter(){DECO.done.text='찰칵!';ph='photo';T=0;n=0;N=R().nb();bT=-1;G.eaten=false;G.by=R().flip?PI*Math.round(B().rotation.y/PI):B().rotation.y;G.bv=0;React=RE[HK.menu]||'jump';WIN.on=false;fed=false;auto=0;},
  press(){return ph==='feed'&&bT<0&&G.idle>(fed?1.6:.15)?[...scr(foodAt(.6)),fed?'냠냠':'톡!']:null;},
  down(){if(ph==='feed'){feed();}else if(ph==='react'){SND.pick();D.boing(4);burst(D.g.position.clone().add(tv.set(rnd(-.5,.5),2.3,.8)),5,['#ff7fae','#ff5c8f'],1.8,true);}},
  step(dt,t){T+=dt;const b=B();b.updateMatrixWorld();EAT.m.value.copy(b.matrixWorld).invert();
    if(ph==='photo'){if(T>.75&&!DECO.done.shot){DECO.done.shot=true;HK.photo();}if(T>1.5){DECO.done.shot=false;ph='come';T=0;toWorld();D.g.position.set(4.2,0,GZ);D.mood='cheer';D.look(-.4,-.15);DECO.done.text='';say(D.name+iga(D.name)+' 왔어요!');}}
    else if(ph==='come'){const k=smooth(0,1,Math.min(1,T/.95));gx=lerp(4.2,HOMEX,k);D.g.position.y=Math.abs(Math.sin(T*9))*.22*(1-k*.8);if(T>=.95){ph='feed';T=0;D.g.position.y=0;D.boing(3);D.joy=.9;D.mood='idle';say('콕콕 눌러 먹여 줘요');G.idle=0;}}
    else if(ph==='feed'){D.look(-.4,-.3);
      if(bT<0){D.wo=.35+.25*Math.sin(t*5);if(G.ptr!==null&&G.still>.32)feed();else if(G.idle>3.4){feed();}}
      else{const o=bT;bT+=dt*1.75;const k=Math.sin(clamp(bT/.62,0,1)*PI);bx=damp(bx,k*.62,22,dt);D.wo=bT<.3?1:0;D.wt=k*.2;D.mood='eat';if(o<.31&&bT>=.31)bite();if(bT>=1){bT=-1;D.wt=0;if(n>=N){ph='react';T=0;D.wo=0;D.mood='cheer';D.look(-.12,0);SND.yay();say('정말 맛있어요!');buzz([20,40,20,40,60]);}}}
      if(bT<0)bx=damp(bx,0,10,dt);}
    else if(ph==='react'){bx=damp(bx,0,8,dt);D.joy=React==='burp'&&T<1?0:.3;const q=Math.min(1,T/1.5);
      if(React==='spin'){D.g.rotation.y=TAU*2*smooth(0,1,q);D.g.position.y=Math.sin(q*PI)*.5;}
      else if(React==='jump'){D.g.position.y=Math.abs(Math.sin(T*6))*.55*(T<2?1:.2);if(Math.abs(Math.sin(T*6))<.12&&D.sv>-1)D.boing(-2);}
      else if(React==='shiver'){if(T<1.25){D.mood='shiver';D.g.position.x=gx-bx+Math.sin(T*60)*.03;if(Math.random()<dt*26)spawn({x:D.g.position.x+rnd(-.7,.7),y:rnd(1.2,3),z:GZ+.9,vx:rnd(-.6,.2),vy:rnd(.6,1.6),vz:rnd(.1,.6),s:rnd(.025,.06),t:rnd(.7,1.2)});if(Math.random()<dt*7)mist(D.g.position.x-.2,1.45,GZ+1.1,rnd(-.7,-.2),.8);if(!DECO.done.brr){DECO.done.brr=1;say('으, 시원해!');SND.brr();}}else{D.mood='cheer';D.g.position.y=Math.abs(Math.sin(T*7))*.35;}}
      else if(React==='burp'){const s=T<.9?smooth(0,.9,T):1-smooth(.9,1.05,T);D.head.scale.x*=1+s*.12;D.body.scale.x*=1+s*.22;D.body.scale.z*=1+s*.2;if(T>.92&&!DECO.done.brr){DECO.done.brr=1;SND.burp();D.boing(-5);D.wo=1;say('꺼억! 잘 먹었어요');for(let i=0;i<5;i++)mist(D.g.position.x-.1,1.5,GZ+1.1,rnd(-1,.4),rnd(.6,1.1),new THREE.Color('#ffe3f0'));}if(T>1.2){D.wo=0;D.g.position.y=Math.abs(Math.sin(T*7))*.3;}}
      if((auto-=dt)<0){auto=.32;burst(D.g.position.clone().add(tv.set(rnd(-.8,.8),2.2,.6)),3,['#ff7fae','#ff4f86','#ffd84d'],1.6,true);}
      if(T>2.9){ph='end';T=0;D.g.rotation.y=0;DECO.done.brr=0;HK.finish();}}
    else if(ph==='end'){D.mood='wave';D.wo=0;D.look(0,0);D.g.position.y=Math.abs(Math.sin(t*3))*.05;}
    if(ph!=='photo'){if(ph!=='come'||T>0){if(React!=='shiver'||ph!=='react'||T>=1.25)D.g.position.x=gx-bx;D.g.position.z=GZ+bx*.55;}if(ph!=='react'||React!=='spin')D.g.rotation.y=damp(D.g.rotation.y,ph==='end'?-.1:-.28,6,dt);D.step(dt,t);b.position.x=damp(b.position.x,BX,5,dt);}}});
export const iga=w=>{const c=w.charCodeAt(w.length-1)-0xAC00;return c%28?'이':'가';};
export function resetServe(){ph='';T=0;bx=0;gx=4.2;DECO.done.shot=false;DECO.done.brr=0;G.eaten=false;if(D){D.g.position.y=0;D.g.rotation.y=0;}}
export const servePhase=()=>ph;
