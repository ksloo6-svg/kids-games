// 손님: 3D 동물 인형 여덟 마리. 눈으로 따라보고, 손을 흔들고, 냠냠 먹는다
import {THREE,mesh,ball,lathe,clay,mat,DARK,PI,TAU,clamp,lerp,damp,smooth,rnd,blobAt} from './kit.js';
const PNK=clay('#ff9db8',.6),HOLE=mat('#7a2338',{roughness:.6}),TON=clay('#ff8099',.45),WHT=clay('#ffffff',.4),SHN=new THREE.MeshBasicMaterial({color:'#fff'}),BEAK=clay('#ffb43b',.3),LINE=mat('#4a2a30',{roughness:.4});
// c 몸, b 배와 주둥이, e 귀 안쪽, a 나비넥타이
export const KIND={
  bear:{n:'곰돌이',c:'#cf9463',b:'#fbe4c6',e:'#f7b7a8',a:'#ff6fa3',ear:'round'},
  rabbit:{n:'토끼',c:'#fff3ee',b:'#ffffff',e:'#ffb3cb',a:'#5fc9b4',ear:'long'},
  cat:{n:'고양이',c:'#ffbf74',b:'#fff4e2',e:'#ff9fb4',a:'#6db8ef',ear:'point'},
  puppy:{n:'강아지',c:'#fbe3bf',b:'#fffaf0',e:'#b0723f',a:'#ff8a5c',ear:'flop'},
  panda:{n:'판다',c:'#fffdfa',b:'#ffffff',e:'#4a4450',a:'#8bd66b',ear:'round',dark:'#4a4450'},
  penguin:{n:'펭귄',c:'#6d90d8',b:'#ffffff',e:'#ffffff',a:'#ffcf4a',ear:'tuft'},
  pig:{n:'돼지',c:'#ffb9cb',b:'#ffd3de',e:'#ff8fb0',a:'#8c7cf0',ear:'fold'},
  frog:{n:'개구리',c:'#93de70',b:'#f2fbd4',e:'#6cc24e',a:'#ff7fae',ear:'bump'}};
const RX=.96,RY=.83,RZ=.82,HY=.7;
const onHead=(x,y,o=0)=>RZ*Math.sqrt(Math.max(.02,1-(x/RX)**2-((y-HY)/RY)**2))+o;
export function makeDoll(kind){
  const k=KIND[kind],C=clay(k.c,.5),L=clay(k.b,.55),E=clay(k.e,.55),A=clay(k.a,.35),X=k.dark?clay(k.dark,.5):C;
  const g=new THREE.Group(),body=new THREE.Group(),head=new THREE.Group(),bl=blobAt(0,.1,2.6,g,.03);g.add(body);head.position.y=1.0;g.add(head);
  // 몸
  mesh(lathe([[0,.06],[.34,.07],[.52,.2],[.57,.42],[.52,.68],[.4,.92],[.24,1.1],[0,1.16]],40),C,0,0,0,body);ball(.36,L,0,.47,.31,body,.9,1.02,.92);
  for(const s of[-1,1])ball(.2,kind==='penguin'?BEAK:X,s*.27,.11,.26,body,1.05,.58,1.3);
  const arms=[-1,1].map(s=>{const p=new THREE.Group();p.position.set(s*.44,.9,.1);body.add(p);const m=mesh(new THREE.CapsuleGeometry(.125,.34,8,18),X,0,-.24,0,p);if(kind==='penguin')m.scale.set(1.1,1.1,.5);else ball(.15,X,0,-.45,0,p);p.s=s;p.rotation.z=s*.55;return p;});
  // 나비넥타이
  const bow=new THREE.Group();bow.position.set(0,.98,.44);body.add(bow);for(const s of[-1,1]){const c=mesh(new THREE.ConeGeometry(.14,.25,24),A,s*.14,0,0,bow);c.rotation.z=s*PI/2;c.scale.z=.55;}ball(.075,A,0,0,.02,bow);
  // 머리
  ball(1,C,0,HY,0,head,RX,RY,RZ);const ears=[];
  const ear=(s,x,y,z)=>{const e=new THREE.Group();e.position.set(s*x,y,z);head.add(e);e.s=s;ears.push(e);return e;};
  for(const s of[-1,1]){
    if(k.ear==='round'){const e=ear(s,.66,1.34,-.02);ball(.29,k.dark?X:C,0,0,0,e,1,1,.7);if(!k.dark)ball(.175,E,0,-.01,.14,e,1,1,.5);}
    if(k.ear==='long'){const e=ear(s,.33,1.4,-.05);e.rotation.z=-s*.16;ball(.21,C,0,.46,0,e,.92,2.5,.62);ball(.12,E,0,.46,.1,e,.9,3.1,.5);}
    if(k.ear==='point'){const e=ear(s,.6,1.3,0);e.rotation.z=-s*.42;const c=mesh(lathe([[0,.42],[.05,.4],[.12,.27],[.27,-.02],[.3,-.12],[0,-.14]].reverse(),28),C,0,.04,0,e);c.scale.z=.6;const i=mesh(lathe([[0,.29],[.04,.27],[.17,-.03],[.18,-.08],[0,-.1]].reverse(),24),E,0,.04,.1,e);i.scale.z=.45;}
    if(k.ear==='flop'){const e=ear(s,.8,1.15,.02);e.rotation.z=s*.32;ball(.3,E,s*.06,-.32,.05,e,.72,1.45,.5);}
    if(k.ear==='tuft'){if(s>0)for(const [x,q,h] of[[-.09,.35,.2],[.02,0,.27],[.12,-.4,.19]]){const t=ball(.09,C,x,1.52,0,head,.75,h/.09*.8,.75);t.rotation.z=q;}}
    if(k.ear==='fold'){const e=ear(s,.56,1.36,.08);e.rotation.z=-s*.5;const c=mesh(lathe([[0,.3],[.05,.28],[.22,0],[.24,-.1],[0,-.12]].reverse(),24),C,0,.02,0,e);c.scale.z=.55;c.rotation.x=.55;const i=mesh(lathe([[0,.2],[.03,.18],[.14,0],[.15,-.05],[0,-.06]].reverse(),20),E,0,.03,.09,e);i.scale.z=.4;i.rotation.x=.55;}
    if(k.ear==='bump')ball(.31,C,s*.45,1.36,.24,head,1,1,.95);}
  // 얼굴 무늬
  if(kind==='penguin'){for(const s of[-1,1])ball(.5,WHT,s*.3,.76,.42,head,.95,1.1,.86);ball(.5,WHT,0,.44,.44,head,1.25,.75,.86);}
  if(kind==='panda')for(const s of[-1,1]){const p=ball(.22,X,s*.36,.74,onHead(.36,.74,-.11),head,1,1.25,.62);p.rotation.z=s*.45;}
  if(kind==='puppy')ball(.27,E,.36,.86,onHead(.36,.86,-.14),head,1.05,1.12,.6);
  if(kind==='cat')for(const x of[-.16,0,.16]){const s=ball(.045,clay('#e8923f',.5),x,1.28-Math.abs(x)*.25,onHead(x,1.28-Math.abs(x)*.25,-.005),head,1,2.6-Math.abs(x)*4,.5);s.rotation.x=-.75;}
  // 눈
  const fg=kind==='frog',ex=fg?.45:kind==='panda'?.34:.36,ey=fg?1.4:.78,ez=fg?.5:onHead(ex,ey,kind==='penguin'?.075:-.01),eyes=[],hap=[],er=fg?.135:.125;
  for(const s of[-1,1]){const e=new THREE.Group();e.position.set(s*ex,ey,ez);head.add(e);if(kind==='panda')e.position.z+=.04;if(fg)ball(.2,WHT,0,0,-.05,e,1,1,.5);ball(er,DARK,0,0,.012,e,1,1.2,.62);const h=ball(er*.36,SHN,er*.3,er*.5,er*.62,e),h2=ball(er*.17,SHN,-er*.36,-er*.42,er*.6,e);h.castShadow=h2.castShadow=false;e.x=s*ex;eyes.push(e);
    const a=mesh(new THREE.TorusGeometry(.115,.03,10,22,PI),kind==='panda'?WHT:LINE,s*ex,ey-.03,ez+(kind==='panda'?.09:.045),head);a.visible=false;hap.push(a);
    ball(.155,PNK,s*.62,.5,onHead(.62,.5,-.045),head,1,.68,.35);}
  // 주둥이와 입
  const mz=new THREE.Group();head.add(mz);let my=.4,mZ=.93;
  if(kind==='pig'){const q=ball(.26,E,0,.6,.8,mz,1.22,.86,.6);for(const s of[-1,1])ball(.045,LINE,s*.1,.6,.955,mz,.8,1.3,.4);my=.29;mZ=.76;}
  else if(kind==='penguin'){ball(.17,BEAK,0,.6,.9,mz,1.25,.62,1);my=.42;mZ=.83;}
  else if(fg){for(const s of[-1,1])ball(.025,LINE,s*.07,.72,onHead(.07,.72,-.005),mz);my=.48;mZ=.8;}
  else{ball(.3,L,0,.5,.68,mz,1.3,.84,.64);ball(.088,kind==='rabbit'?clay('#ff86a8',.3):DARK,0,.63,.875,mz,1.35,.88,.7);ball(.025,SHN,.03,.665,.93,mz).castShadow=false;my=.46;mZ=.862;}
  if(kind==='cat')for(const s of[-1,1])for(const q of[-1,1]){const w=mesh(new THREE.CapsuleGeometry(.011,.3,4,8),LINE,s*.68,.6+q*.045,.62,head);w.rotation.set(0,s*.75,PI/2+s*q*.13);}
  const mo=new THREE.Group();mo.position.set(0,my,mZ);mz.add(mo);const sm=new THREE.Group();mo.add(sm);
  if(fg||kind==='penguin'||kind==='pig'){const r=fg?.2:.1,m=mesh(new THREE.TorusGeometry(r,.022,10,28,PI*.8),LINE,0,r*.5,fg?-.01:0,sm);m.rotation.z=PI+PI*.1;}
  else for(const s of[-1,1]){const m=mesh(new THREE.TorusGeometry(.068,.02,10,18,PI*.92),LINE,s*.066,.035,0,sm);m.rotation.z=PI+.12;}
  const ho=new THREE.Group();mo.add(ho);ball(.2,HOLE,0,-.03,-.05,ho,fg?1.25:1,1,.42);ball(.125,TON,0,-.13,-.008,ho,1.05,.62,.36);if(kind==='rabbit')for(const s of[-1,1])ball(.05,WHT,s*.05,.12,.03,ho,.95,1.25,.4);ho.visible=false;
  // ---------- 움직임 ----------
  const D={g,body,head,kind,k,bow,name:k.n,yaw:0,pit:0,open:0,mood:'idle',chew:0,joy:0,hop:0,bt:rnd(.6,3),ph:rnd(0,6),wy:0,wp:0,wo:0,tilt:0,wt:0,sq:0,sv:0,blob:bl,
    look(y,p){D.wy=clamp(y,-.75,.75);D.wp=clamp(p,-.45,.45);},
    boing(v=4){D.sv+=v;},
    step(dt,t){t+=D.ph;D.bt-=dt;if(D.bt<0)D.bt=rnd(2.2,4.8);D.joy=Math.max(0,D.joy-dt);D.chew=Math.max(0,D.chew-dt);
      D.yaw=damp(D.yaw,D.wy,7,dt);D.pit=damp(D.pit,D.wp,7,dt);D.open=damp(D.open,D.wo,20,dt);D.tilt=damp(D.tilt,D.wt,6,dt);D.sv+=(-D.sq*240-D.sv*11)*dt;D.sq+=D.sv*dt;const q=clamp(D.sq,-.16,.16);
      const ch=D.chew>0?Math.sin(t*22):0,sad=D.mood;
      head.rotation.set(-D.pit+(D.chew>0?ch*.025:0),D.yaw,D.tilt+Math.sin(t*1.3)*.025);head.scale.set(1-q*.6+ch*.012,1+q-ch*.02,1-q*.6);head.position.y=1.0+q*.5;
      body.scale.set(1-q*.4,1+q*.6+Math.sin(t*2.1)*.008,1-q*.4);
      const j=D.joy>0,bk=D.bt<.12?.08:1;eyes.forEach((e,i)=>{e.visible=!j;e.scale.y=damp(e.scale.y,bk,34,dt);e.position.x=e.x+D.yaw*.09;e.position.y=ey+D.pit*.09;hap[i].visible=j;});
      const o=D.open;sm.visible=o<.12;ho.visible=o>=.12;ho.scale.set(.62+o*.5,Math.max(.1,o)*1.05,1);mz.position.y=-o*.02;mz.scale.set(1+(D.chew>0?.05+ch*.05:0),1-(D.chew>0?ch*.05:0),1);
      const up=sad==='cheer'?1:0,wv=sad==='wave'?1:0;arms.forEach(a=>{const s=a.s;let z=s*(.5+Math.sin(t*2.1+s)*.05),x=0;if(up)z=s*(2.45+Math.sin(t*11+s)*.24);else if(wv&&s>0)z=2.5+Math.sin(t*9)*.38;else if(sad==='eat'){z=s*.35;x=-1.15+ch*.06;}else if(sad==='shiver'){z=s*.12+Math.sin(t*50)*.05;x=-1.0;}a.rotation.z=damp(a.rotation.z,z,12,dt);a.rotation.x=damp(a.rotation.x,x,10,dt);});
      ears.forEach(e=>{if(k.ear==='long'){e.rotation.z=-e.s*.16+Math.sin(t*1.9+e.s)*.05-q*e.s*1.4;e.rotation.x=-q*1.2;}else if(k.ear==='flop')e.rotation.z=e.s*(.32+Math.max(0,-q)*4+Math.sin(t*1.7)*.03);});}};
  return D;
}
const made={};export const doll=k=>made[k]||(made[k]=makeDoll(k));
