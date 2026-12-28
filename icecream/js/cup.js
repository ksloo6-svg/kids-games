// 컵 아이스크림: 과일 세 가지 → 손잡이 돌려 뽑기 → 스프링클 솔솔 → 올리기 → 손님
import {THREE,SND,scene,mat,rbox,mesh,ball,tex,lathe,clay,glass,glassPair,blobAt,V3,PI,TAU,clamp,lerp,rnd,smooth,damp,PINK,CREAM,MINT,YEL,METAL,DARK,face,crank,puff,mist,burst,G,BOUT,DECO,CP,flyOut,go,Paint,creamMat,softServe,okBtn,cam,tv,wc,buzz,say,HK} from './kit.js';
import {FLV,offer,fruitRow} from './flavors.js';
import {sprinkler} from './deco.js';
const root=new THREE.Group();scene.add(root);root.visible=false;
// ---------- 젖소 기계 ----------
const M=new THREE.Group();root.add(M);const HEAD=new THREE.Group();HEAD.position.set(0,3.5,-.35);M.add(HEAD);
const SKY=clay('#86cdf4',.34),SPOT=clay('#b98563',.5),NOSE=clay('#ffb3c8',.45);
blobAt(0,-.3,5.2,M);
mesh(rbox(2.9,.32,3.1,.15,3),SKY,0,.16,-.35,M);mesh(new THREE.CylinderGeometry(1.02,1.08,.1,48),CREAM,0,.35,.15,M);
mesh(rbox(1.9,2.9,.85,.32,4),SKY,0,1.7,-1.35,M);for(let i=0;i<3;i++)ball(.11,[YEL,PINK,CREAM][i],-.42+i*.42,1.05,-.92,M,1,1,.5);
mesh(rbox(2.75,1.6,2.5,.68,6),CREAM,0,0,0,HEAD);
ball(.62,SPOT,-.78,.32,.72,HEAD,1,.95,.86);ball(.34,SPOT,1.1,-.38,.66,HEAD,.8,.8,.9);
for(const s of[-1,1]){const e=ball(.36,s<0?SPOT:CREAM,s*1.52,.34,.2,HEAD,1.15,.62,.5);e.rotation.z=s*-.35;const n=ball(.22,NOSE,s*1.56,.32,.36,HEAD,1.1,.55,.35);n.rotation.z=s*-.35;}
ball(.52,NOSE,0,-.3,1.06,HEAD,1.25,.66,.55);for(const s of[-1,1])ball(.055,mat('#d97796'),s*.22,-.24,1.34,HEAD,.8,1.2,.5);
const eyes=face(HEAD,{y:.24,x:.5,z:1.2,cheek:.98,cy:-.1,my:-.4,mz:1.34,mr:.09});
mesh(lathe([[0,.02],[.3,.02],[.34,0],[.38,.05],[.44,.4],[.6,.5],[0,.5]],40),METAL,0,-1.12,.5,HEAD);
// 과일이 보이는 유리 통, 칸 세 개
const TK3=new THREE.Group();TK3.position.set(0,.8,0);HEAD.add(TK3);
mesh(rbox(2.62,.2,1.3,.1,3),MINT,0,.06,0,TK3);
glassPair(rbox(2.5,1.24,1.14,.2,5),'#e9fbff',.05,.5,TK3.add(new THREE.Group())&&TK3.children[TK3.children.length-1],20);TK3.children[TK3.children.length-1].position.y=.76;
{const rim=mesh(rbox(2.62,.13,1.28,.065,3),MINT,0,1.4,0,TK3);rim.visible=false;for(const z of[-.6,.6]){const a=mesh(new THREE.CapsuleGeometry(.06,2.42,6,16),MINT,0,1.4,z,TK3);a.rotation.z=PI/2;}for(const x of[-1.27,1.27]){const a=mesh(new THREE.CapsuleGeometry(.06,1.16,6,16),MINT,x,1.4,0,TK3);a.rotation.x=PI/2;}}
for(const x of[-.4,.4]){const w=new THREE.Mesh(rbox(.05,1.16,1.0,.02),glass('#ffffff',.3,.6));w.position.set(x,.74,0);w.renderOrder=22;TK3.add(w);}
const SX=[-.79,0,.79],SLOT=SX.map(x=>{const g=new THREE.Group();g.position.set(x,.17,0);TK3.add(g);const m=mesh(rbox(.68,1,.94,.12,4),clay('#ffffff',.35),0,.5,0,g);m.material=m.material.clone();const top=new THREE.Group();g.add(top);g.visible=false;return {g,m,top,f:null,lv:0,to:0};});
mesh(rbox(.72,.9,1.1,.26,4),SKY,1.45,-.05,.2,HEAD);
const wh=crank(HEAD,1.72,-.05,1.0),lift=mesh(new THREE.CylinderGeometry(.62,.7,1,48),MINT,0,.2,.15,M);
// ---------- 컵과 아이스크림 ----------
const B=new THREE.Group();root.add(B);
{const st=tex(512,128,(g)=>{for(let i=0;i<16;i++){g.fillStyle=i%2?'#ff9cc0':'#fff8f4';g.fillRect(i*32,0,32,128);}g.fillStyle='rgba(255,255,255,.5)';g.fillRect(0,0,512,10);}),cm=new THREE.MeshStandardMaterial({map:st,roughness:.45});
 mesh(lathe([[.44,0],[.5,.02],[.76,.72]],64),cm,0,0,0,B);const inn=mesh(lathe([[.74,.72],[.5,.06],[0,.06]],48),clay('#ffe9f0',.6),0,0,0,B);inn.receiveShadow=true;
 const rim=mesh(new THREE.TorusGeometry(.755,.035,12,64),clay('#ffffff',.3),0,.73,0,B);rim.rotation.x=PI/2;blobAt(0,0,1.9,B,.012);}
const cream=creamMat(),SS=softServe({mat:cream,y0:.56,R0:.41});B.add(SS.mesh,SS.cap);M.add(SS.rope);
const fill=mesh(lathe([[.6,.42],[.4,.5],[0,.52]],40),clay('#ffffff',.6),0,0,0,B);fill.material=fill.material.clone();
const treat=new Paint(B,{y0:.55,y1:1.85,hw:.62});treat.ms=[SS.mesh];
const NOZ=new V3(0,2.38,.15),TOTAL=20,tp=new V3();
let used=0;const cs=()=>SLOT.map(s=>s.f?s.f.C:FLV.straw.C);
const row=fruitRow(root,3.0,(k,peek)=>{const s=SLOT[Math.min(2,used)];if(!peek)used++;return TK3.localToWorld(new V3(s.g.position.x,1.75,.1));},(f,o)=>{
  const s=SLOT.find(s=>!s.f);o.removeFromParent();if(!s)return;s.f=f;s.g.visible=true;s.m.material.color.copy(f.C);s.to=1;SND.plop();SND.squish();buzz(15);G.jv+=.6;HEAD.sq=1;if(!G.auto)HK.wish('fl',f.key);
  for(const c of[...s.top.children])s.top.remove(c);for(let i=0;i<5;i++){const q=f.make();q.position.set([-.17,.17,0,-.15,.16][i],1.02+(i===2?.1:0),[.22,.2,.02,-.2,-.22][i]);q.rotation.set(rnd(-.4,.4),rnd(0,6),rnd(-.4,.4));q.scale.setScalar(.001);q.d=i*.09;s.top.add(q);}
  const w=TK3.localToWorld(new V3(s.g.position.x,1.2,.4));for(let i=0;i<12;i++)puff(w.x,w.y,w.z,1.7,f.C,1.7);});
const full=()=>SLOT.every(s=>s.f);
const S={
  fruit:{text:'과일을 세 개 넣어요',demoText:'이렇게 쏙 넣어요!',demoT:2.4,demos:3,ready:()=>used<3,down(x,y){if(used<3)row.down(x,y);},up(x,y){if(row.up(x,y,()=>used<3))G.did=true;},demo:(a,k)=>{a.i=used%5;row.demo(a,k);},
    step(dt){if(full()&&SLOT[2].lv>.97){G.settle+=dt;if(G.settle>.35){SND.chime(5);burst(TK3.localToWorld(new V3(0,1.6,.4)),16,['#ffd84d','#ffffff','#ff9fc0'],2.2);go('crank');}}}},
  crank:{text:'손잡이를 빙글빙글 돌려요',demoText:'이렇게 빙글빙글!',wait:1.4,demos:99,demoT:2.7,ready:()=>!G.fly&&G.p<1,down(){wh.down();},move(x,y,dx,dy,l){if(!G.fly)wh.move(x,y,dx,dy,l);},demo:(a,k,dt)=>wh.demo(a,k,dt),
    enter(){G.settle=0;SS.colors(cs());fill.material.color.copy(cs()[0]).lerp(cs()[1],.4);wh.beads();},
    step(dt,t){const d=wh.step(dt,G.p<1,G.p);if(d&&G.p<1)G.p=Math.min(1,G.p+d/TOTAL);const flow=wh.spin*(G.p<1?1:0);
      G.shake=flow*.004;HEAD.rotation.z=Math.sin(t*23)*.005*flow;eyes.dx=flow*.03*Math.cos(wh.ang);eyes.shut=G.fly>0;
      SND.loop('cream',flow*.5,300+flow*260);SND.loop('motor',flow*.16,150);if(Math.random()<dt*5*flow)SND.squish(.5);
      SLOT.forEach(s=>s.to=1-G.p*.86);
      SS.grow(G.p);SS.tip(G.p,tp);G.show=damp(G.show,G.p,30,dt);
      const y=lerp(1.0,.36,smooth(0,1,G.p));if(!G.fly){B.position.set(damp(B.position.x,-tp.x*(G.p<1?1:0),14,dt),y,damp(B.position.z,.15-tp.z*(G.p<1?1:0),14,dt));lift.position.x=B.position.x;lift.position.z=B.position.z;}
      lift.scale.y=Math.max(.02,(G.fly?.36:y)-.21);lift.position.y=.21+lift.scale.y/2;
      const L=NOZ.y-(B.position.y+tp.y)+.06;SS.rope.visible=G.p>.002&&G.p<.985&&L>.02;SS.rope.position.copy(NOZ);const w=.85+.15*(1-smooth(.75,1,G.p));SS.rope.scale.set(w*(1-.4*G.p),Math.max(.05,L),w*(1-.4*G.p));SS.rope.rotation.y=-wh.ang*.9;
      if(G.p>=1){G.settle+=dt;if(G.settle>.6){if(!G.fly)from.copy(B.position);flyOut(dt,from);}}}},
  ...DECO,syrup:{...DECO.syrup,text:'통을 끌어다 솔솔 뿌려요',demoText:'이렇게 솔솔 뿌려요!'}};
const BT=sprinkler(root,treat),from=new V3();wh.beads=()=>wh.reset();
export default {root,M:[M],treat,S,order:['fruit','crank','syrup','top','done'],tools:BT.tools,tops:[4,5,15,2],
  setup(o){row.use(o.flavors||offer(5,o.fl||'straw',o.lv||9,Math.random));},nb:()=>5,bite:i=>({b:[[[.1,1.78,.05,.42]],[[-.12,1.42,.1,.5]],[[.16,1.16,.1,.58]],[[-.16,.92,.1,.66]],[[0,.8,.1,1.1]]][i],c:cs()[i%3]}),eatBits:BT.eat,look:[0,2.4,1],
  cam:{fruit:{at:[.05,3.2,1.2],w:4.75,h:8.3,el:.2,az:-.02,sh:0},crank:{at:[.68,3.05,0],w:5.2,h:6.9,el:.17,az:-.05,sh:.2},syrup:{...CP.syrup,at:[0,1.18,4.1]},top:{...CP.top,at:[0,1.18,4.1]}},
  reset(){BT.reset();used=0;G.p=0;G.settle=0;G.show=0;B.position.set(0,1.0,.15);SS.grow(0);SS.rope.visible=false;wh.reset();row.hideAll();for(const s of SLOT){s.f=null;s.lv=0;s.to=0;s.g.visible=false;}eyes.shut=false;fill.material.color.set('#fff3f6');},
  step(dt){BT.step(dt);row.step(dt,G.st==='fruit');if(G.st!=='crank'){eyes.shut=false;if(G.st==='fruit')wh.step(dt,false,0);if(G.st!=='fruit')SND.loop('cream',0);}
    HEAD.sq=damp(HEAD.sq||0,0,7,dt);HEAD.scale.set(1+HEAD.sq*.03,1-HEAD.sq*.04,1+HEAD.sq*.03);
    fill.visible=(G.p>0||(G.st!=='fruit'&&G.st!=='crank'))&&!G.eaten;
    for(const s of SLOT){s.lv=damp(s.lv,s.to,5,dt);const h=Math.max(.02,s.lv*.86);s.m.scale.y=h;s.m.position.y=h/2;s.top.position.y=h-1.0;for(const q of s.top.children){q.d-=dt;if(q.d<0)q.scale.setScalar(damp(q.scale.x,.95,10,dt));}}}};
