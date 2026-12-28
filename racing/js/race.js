/* 경주 한 판: 내 차, 상대 차 5대, 코인과 장애물, 카메라. 화면 글자는 main.js가 맡는다(on 이벤트). */
import * as THREE from '../three.module.min.js';
import {mkFrame,frameQuat,HW,ROAD,PIPE,TUBE,AIR} from './track.js';
import {Placer,matAt,rng,tex,canvasTex} from './world.js';
import {DOT,FLARE,PUFF,STAR,PAPER,RING,STREAK,DROP,makeFlame} from './fx.js';
const V3=THREE.Vector3,clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,ease=(k,dt)=>1-Math.exp(-k*dt),wrap=a=>{a=(a+Math.PI)%(Math.PI*2);if(a<0)a+=Math.PI*2;return a-Math.PI;};
const PAPERS=[[1,.25,.3],[1,.8,.15],[.2,.75,1],[.3,.9,.4],[1,.45,.85]]; // 색종이
const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),Q2=new THREE.Quaternion(),E=new THREE.Euler(),A=new V3(),B=new V3(),S1=new V3(),fr=mkFrame(),f2=mkFrame(),f3=mkFrame(),ZERO=new THREE.Matrix4().makeScale(0,0,0);
// 상대 5대는 '보통 아이 솜씨'로 달리는 보이지 않는 기준점(par)에서 몇 m 앞에 있을지 정해 두고 달린다.
// 진행(0~1)마다 앞서는 거리: 뒤로 갈수록 한 대씩 따라잡히고, 잘 달리면 1등, 가만히 있으면 3~4등이 된다
const PLAN=[[[0,8],[.15,9],[.26,-4],[.5,-20],[1,-46]],[[0,8],[.2,19],[.36,3],[.5,-9],[1,-31]],[[0,17],[.2,30],[.42,14],[.62,-3],[1,-18]],[[0,17],[.2,41],[.5,30],[.78,6],[1,-9]],[[0,25],[.2,52],[.6,46],[.86,18],[1,-3]]];
const RIVAL=[['muscle','#e8ecf2'],['wedge','#ffb300'],['police','#1b2450'],['suv','#f0452f'],['round','#0d9a6a'],['formula','#e01828'],['dino','#3fc254'],['sport','#7a35f0'],['muscle','#20242e'],['round','#ff5fa8']];

export class Race{
  constructor(ctx,W,L,o){
    this.ctx=ctx;this.W=W;this.L=L;this.P=L.P;this.o=o;this.on=o.on;this.t=0;this.phase='menu';this.r=rng(L.lv*13+3);this.g=new THREE.Group();ctx.scene.add(this.g);this.own=[];
    this.hard=Math.min(1,(L.lv-1)/14);this.base=o.base||(28.5+7*this.hard);this.coins=0;this.gauge=.34;this.par=13;this.parV=0;this.shake=0;this.fov=0;this.cu=0;this.slow=1;
    // 내 차와 상대
    const mk=(name,col,o)=>{const c=ctx.cars.make(name,col,o);c.mat.userData.u.uSkyR.value.set(W.T.sky.low).multiplyScalar(W.key==='neon'?.8:.55);c.mat.envMapIntensity=W.key==='neon'?.8:1;this.g.add(c.root);return c;};
    const mine=o.car,list=RIVAL.filter(q=>q[0]!==mine.name);for(let i=list.length-1;i>0;i--){const j=this.r(0,i+1)|0;[list[i],list[j]]=[list[j],list[i]];}
    const grid=[[21.5,-3.3],[21.5,3.3],[30,-3.3],[30,3.3],[38.5,0]];
    const C=(car,s,u)=>({car,s,u,tu:u,v:0,h:0,vh:0,yaw:0,vu:0,crash:0,safe:0,boost:0,spin:0,hist:[],kind:ROAD,air:0,rank:0,fin:0,lat:0,bob:0});
    this.me=C(mk(mine.name,mine.color),13,0);this.me.isMe=true;this.ai=grid.map(([s,u],i)=>{const c=C(mk(...list[i],{lite:1}),s,u);c.f=[.925,.935,.95,.958,.97][i]+.012*this.hard;c.next=this.r(.5,2);c.i=i;c.seed=this.r(0,6);return c;});
    this.all=[this.me,...this.ai];
    this.flame=[makeFlame(),makeFlame()];const fl=this.flame[0];this.exh=mine.exh||[.55,.34,2.12];fl.children[0].position.set(-this.exh[0],this.exh[1],this.exh[2]);fl.children[1].position.set(this.exh[0],this.exh[1],this.exh[2]);this.me.car.root.add(fl);
    // 등수 판
    this.plates=this.ai.map((c,i)=>{const t=ctx.plate(i+1),m=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false,toneMapped:false,fog:false}));m.scale.set(1.75,.875,1);m.renderOrder=16;m.visible=false;this.g.add(m);this.own.push(m.material);return m;});
    // 차 밑 그림자
    this.blob=new THREE.InstancedMesh(new THREE.PlaneGeometry(2.9,5.4).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:ctx.blobTex,transparent:true,depthWrite:false,toneMapped:false,opacity:.62,polygonOffset:true,polygonOffsetFactor:-2}),6);this.blob.frustumCulled=false;this.blob.renderOrder=3;this.g.add(this.blob);this.own.push(this.blob.material,this.blob.geometry);
    this.build();this.place(0);
  }
  // ---------- 코인·장애물 ----------
  build(){
    const {ctx,L,P,W}=this,by=t=>L.items.filter(o=>o.t===t),inst=(name,n,o={})=>{if(!n)return null;const m=new THREE.InstancedMesh(o.geo||ctx.kit.get(name),o.mat||ctx.propMat,n);m.name=name;m.frustumCulled=false;m.castShadow=o.cast!==false;m.receiveShadow=false;this.g.add(m);for(let i=0;i<n;i++)m.setMatrixAt(i,ZERO);return m;};
    this.S={};const S=this.S;for(const k of['coin','cone','drum','log','hammer','fan','nitro']){const l=by(k);S[k]={l,m:inst(k,l.length,{cast:k!=='coin'})};l.forEach((o,i)=>{o.i=i;o.on=true;});}
    // 공 (축구공·농구공·비치볼)
    const balls=by('ball');S.ball={l:balls,m:null,ms:[]};if(balls.length){const bm=new THREE.MeshStandardMaterial({map:tex('balls'),roughness:.5,envMapIntensity:.6});this.own.push(bm);for(let v=0;v<3;v++){const g=new THREE.SphereGeometry(1.15,22,16),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i),1-(v+1-uv.getY(i))/3);this.own.push(g);const l=balls.filter(b=>b.v===v);l.forEach((b,i)=>{b.i=i;b.on=true;b.a=this.r(0,6);b.q=new THREE.Quaternion();b.ax=new V3(this.r(-1,1),this.r(-.4,.4),this.r(-1,1)).normalize();});S.ball.ms.push(l.length?inst('',l.length,{geo:g,mat:bm}):null);}}
    // 상자 벽
    this.cubes=[];const cw=1.42;for(const w of by('wall')){const n=Math.floor((HW*2-.3)/cw),x0=-(n-1)/2*cw;for(let y=0;y<w.rows;y++)for(let i=0;i<n;i++){const u=x0+i*cw;if(Math.abs(u-w.gap)<2.05)continue;if(y===w.rows-1&&this.r()<.4)continue;this.cubes.push({s:w.s,u,h:y*cw+cw/2,on:true,wall:w,col:W.key==='neon'?['#ff9a1f','#ffb21f','#ff7a1f'][y%3]:W.key==='desert'?['#c97a35','#b5652a','#d98d45'][(i+y)%3]:W.key==='jungle'?['#ff7a2a','#ffd21f'][(i+y)%2]:['#ff3d4f','#ffffff','#1c84f5'][(i+y)%3]});}}
    if(this.cubes.length){S.cube=inst('cube',this.cubes.length);this.cubes.forEach((c,i)=>{c.i=i;S.cube.setColorAt(i,new THREE.Color(c.col));});}
    // 망치 틀
    const pl=new Placer(ctx.kit,ctx.propMat);for(const h of S.hammer.l){h.hz=8.35;pl.put(W.key==='desert'||W.key==='jungle'?'gate_wood':W.key==='water'?'gate_water':'gantry',h.s,matAt(P,h.s,0,0,{scale:W.key==='desert'||W.key==='jungle'?[1,1.27,1]:W.key==='water'?[1,1.16,1]:[1,.92,1]}));}pl.build(this.g);
    // 빨리 가는 발판
    const pads=by('pad');this.pads=pads;if(pads.length){const pos=[],uv=[],I=[];let k=0;for(const p of pads){for(let i=0;i<=6;i++)for(let j=0;j<=4;j++){P.frame(p.s+(i/6-.5)*6.4,p.u+(j/4-.5)*3.5,.045,fr);pos.push(fr.p.x,fr.p.y,fr.p.z);uv.push(j/4,i/6);}for(let i=0;i<6;i++)for(let j=0;j<4;j++){const a=k+i*5+j,b=a+1,c=a+5,d=c+1;I.push(a,b,c,b,d,c);}k+=35;}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(I);this.padU={t:{value:0}};
      const m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:this.padU,transparent:true,depthWrite:false,toneMapped:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float t;varying vec2 v;void main(){float x=abs(v.x-.5)*2.,c=fract(v.y*3.+x*.75-t*2.2);float a=smoothstep(.0,.08,c)*(1.-smoothstep(.46,.54,c));float e=step(.93,x);vec3 col=mix(vec3(.02,.35,.95),vec3(.45,1.,1.),max(a,e));gl_FragColor=vec4(col,mix(.72,1.,max(a,e)));}'}));m.frustumCulled=false;m.renderOrder=2;this.g.add(m);this.own.push(g,m.material);}
    // 출발 신호등
    const G=W.gate==='gantry'?[[-7.6,-6.4,-5.2,5.2,6.4,7.6],[10.35,9.6,8.85],1.26,1.15]:W.gate==='gate_wood'?[[-2.4,0,2.4],[6.6],.60,1.75]:[[-2.6,0,2.6],[7.3],.75,1.9];
    const l=[];G[1].forEach((y,j)=>G[0].forEach((x,i)=>l.push([x,y,G[1].length>1?j:i])));this.lamps={l,m:inst('lamp',l.length,{cast:false}),c:[new THREE.Color('#ff2a2a'),new THREE.Color('#ffc21a'),new THREE.Color('#2aff6a')]};
    P.frame(L.gate,0,0,fr);frameQuat(fr,Q);l.forEach(([x,y],i)=>{A.copy(fr.p).addScaledVector(fr.r,x).addScaledVector(fr.u,y).addScaledVector(fr.f,-G[2]);M.compose(A,Q,S1.setScalar(G[3]));this.lamps.m.setMatrixAt(i,M);});this.light(-1);
    // 도착 현수막
    {const [w,h,y]=W.gate==='gantry'?[11.5,1.9,9.62]:W.gate==='gate_wood'?[7.6,1.35,6.62]:[8.4,1.5,7.3],m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:ctx.goal(),toneMapped:false,side:THREE.DoubleSide}));P.frame(L.finish,0,y,fr);frameQuat(fr,m.quaternion);m.position.copy(fr.p).addScaledVector(fr.f,-G[2]-.12);this.g.add(m);this.own.push(m.geometry,m.material);}
    this.haz=L.items.filter(o=>['cone','drum','log','hammer','fan','ball','wall'].includes(o.t)).sort((a,b)=>a.s-b.s);
  }
  light(n){const {l,m,c}=this.lamps,k=new THREE.Color();l.forEach(([,,j],i)=>{const on=n===3?j===2:j<=n&&j<2;k.copy(c[j]).multiplyScalar(on?.5:.07);m.setColorAt(i,k);});m.instanceColor.needsUpdate=true;this.lit=n;}
  begin(){this.phase='count';this.ct=0;this.cn=-1;this.camK=0;}
  // ---------- 조작 ----------
  drag(dx){const c=this.me,L=this.P.at(this.P.lim,c.s+6);c.tu=clamp(c.tu+dx*L*2*1.55,-L,L);c.held=1;}
  turbo(){const c=this.me;if(this.phase!=='run'||this.gauge<1||c.crash>0)return false;this.gauge=0;c.boost=2.7+.3*(this.o.up.turbo||0);c.big=true;this.shake=Math.max(this.shake,.35);this.on('turbo');return true;}
  // ---------- 한 걸음 ----------
  step(dt,cam,keys){
    this.t+=dt;const {P,me}=this,fx=this.ctx.fx;
    if(this.phase==='count'){this.ct+=dt;const n=Math.floor(this.ct/.85);if(n!==this.cn){this.cn=n;if(n<3){this.light(n>1?1:n);this.on('count',3-n);}else{this.light(3);this.phase='run';this.go=0;this.on('go');}}}
    fx.sp.begin();
    if(this.phase==='run'||this.phase==='done'){
      this.go+=dt;if(keys){const L=P.at(P.lim,me.s+6);me.tu=clamp(me.tu+keys*dt*L*2.3,-L,L);}
      this.move(me,dt,this.speed(me,dt));this.parV=this.base*(PAR+.085*this.hard+clamp((me.s-this.par)/125,-.17,.20))*Math.min(1,.25+this.go*.42);this.par+=this.parV*dt;for(const c of this.ai)this.think(c,dt);this.touch(dt);this.items(dt);this.ranks();
      if(this.phase==='run'&&me.s>=this.L.finish)this.finish();
    }else{for(const c of this.all)c.bob+=dt;this.items(dt);}
    this.draw(dt);this.camera(cam,dt);this.padU&&(this.padU.t.value=this.t);
  }
  speed(c,dt){
    const up=this.o.up;let v=this.base*(1+.022*(up.speed||0));if(this.phase==='done')v=c.s>this.L.finish+95?0:v*.86;
    if(c.boost>0){v*=c.big?1.46:1.34;c.boost-=dt;if(c.boost<=0){c.big=false;c.safe=Math.max(c.safe,.7);}}
    if(c.crash>0)v*=.26;else v*=1-clamp(this.P.fy[clamp(c.s|0,0,this.P.n-1)],-.35,.35)*.42;
    c.v+=(v-c.v)*ease(c.crash>0?5.5:c.v<v?(c.boost>0?3.6:1.35+(this.go<3?.25:0)):1.8,dt);return c.v;
  }
  move(c,dt,v){
    if(c.isMe&&this.phase==='done')c.tu*=Math.exp(-dt*1.6);
    const P=this.P,L=P.at(P.lim,c.s+2);c.ps=c.s;c.s=Math.min(P.n-3,c.s+v*dt);const k=P.kindAt(c.s);
    if(c.isMe&&(k===TUBE||k===PIPE)&&!c.held)c.tu*=Math.exp(-dt*.5);c.held=0;c.tu=clamp(c.tu,-L,L);
    const turn=c.isMe?9.5+1.2*(this.o.up.handle||0):3.6,pu=c.u;c.u+=(c.tu-c.u)*ease(turn,dt);c.u=clamp(c.u,-L,L);const vu=(c.u-pu)/Math.max(dt,.001);c.lat+=((vu-c.vu)-c.lat)*ease(8,dt);c.vu+=(vu-c.vu)*ease(12,dt);
    c.yaw+=(Math.atan2(c.vu,Math.max(9,v))*.95-c.yaw)*ease(11,dt);c.spin+=v*dt;c.bob+=dt;
    if(c.crash>0){c.crash-=dt;if(c.crash<=0){c.crash=0;c.safe=c.blink=1.7;}}if(c.safe>0)c.safe-=dt;if(c.blink>0)c.blink-=dt;
    // 점프대와 착지
    if(k===AIR&&c.kind!==AIR){c.air=.01;if(c.isMe)this.on('jump');}if(k!==AIR&&c.kind===AIR){c.air=0;c.land=.35;if(c.isMe){this.on('land');this.shake=Math.max(this.shake,.5);}this.dust(c,10);}if(c.air)c.air+=dt;c.kind=k;if(c.land>0)c.land-=dt;
    if(c.h>0||c.vh){c.vh-=24*dt;c.h+=c.vh*dt;if(c.h<=0){c.h=0;if(c.vh<-5&&c.isMe)this.dust(c,5);c.vh=c.vh<-6?-c.vh*.28:0;if(c.vh<1)c.vh=0;}}
    c.hist.unshift([c.s,c.u,c.h]);if(c.hist.length>40)c.hist.length=40;
  }
  // ---------- 상대 차 ----------
  think(c,dt){
    const me=this.me,P=this.P,p=clamp(this.par/this.L.finish,0,1.1),G=PLAN[c.i];let k=1;while(k<G.length-1&&G[k][0]<p)k++;const a=G[k-1],b=G[k],want=this.par+mix(a[1],b[1],clamp((p-a[0])/(b[0]-a[0]),0,1.4))-Math.max(0,8-this.L.lv)*p;
    let v=clamp(this.parV+(want-c.s)*.42,this.base*.62,this.base*1.38)*(1+.02*Math.sin(this.t*.7+c.seed));if(this.phase==='done'){v=c.s>this.L.finish+118+c.i*7?0:this.base*.95;const gap=me.s-c.s;if(gap>0)v=Math.min(v,Math.max(0,gap-15)*1.2);c.tu=(c.i%2?1:-1)*4.7;c.next=9;}if(c.crash>0)v=this.base*.25;
    c.v+=(v-c.v)*ease(c.crash>0?5:this.go<2.2?1.25:2.2,dt);const L=P.at(P.lim,c.s+8);c.next-=dt;
    if(c.next<=0){c.next=this.r(1.4,3.2);c.tu=this.r(-L,L)*.72;}
    for(const h of this.haz){const d=h.s-c.s;if(d<-2||!h.on&&h.t!=='wall')continue;if(d>46)break;if(h.t==='wall')c.tu=h.gap;else if(h.t==='hammer')c.tu=(c.i%2?1:-1)*5;else if(h.t==='fan'){const a=this.fanSafe(h,c.u,d/Math.max(8,c.v));c.tu=a;}else{const u=h.cu===undefined?h.u:h.cu;if(Math.abs(c.tu-u)<3)c.tu=u+(u>0?-3.8:3.8);}break;}
    for(const o of this.all)if(o!==c){const d=o.s-c.s;if(d>0&&d<9&&Math.abs(o.u-c.tu)<2.2&&o.v<c.v+1){c.tu=o.u+(c.u>=o.u?2.7:-2.7);if(Math.abs(c.tu)>L)c.tu=o.u-(c.tu>0?2.7:-2.7);}}
    if(c.kick){c.u+=c.kick*dt;c.kick*=Math.exp(-6*dt);if(Math.abs(c.kick)<1)c.kick=0;}
    const bk=me.s-c.s;if(bk>.6&&bk<13&&Math.abs(c.u-me.u)<3){const sd=me.u>L-3.4?-1:me.u<3.4-L?1:c.u>=me.u?1:-1;c.tu=me.u+sd*3.6;c.u+=sd*dt*8;} // 내 차 바로 뒤(카메라 앞)는 비켜 준다
    c.tu=clamp(c.tu,-L,L);this.move(c,dt,c.v);
  }
  fanSafe(h,u,t){const R=8,rot=h.a+h.w*(this.t+t);let best=u,bd=9;for(let k=0;k<4;k++){const a=wrap(rot+k*Math.PI/2-Math.PI);const d=Math.abs(wrap(a-u/R));if(d<bd&&Math.abs(a)<1.7){bd=d;best=a*R;}}return best;} // 날개 사이 가운데
  // ---------- 차끼리 부딪힘 ----------
  touch(dt){
    const L=this.all;for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const a=L[i],b=L[j],ds=b.s-a.s,du=b.u-a.u;if(Math.abs(ds)>4.1||Math.abs(du)>1.95||Math.abs(a.h-b.h)>1.4)continue;
      const mine=a.isMe;if(mine&&a.boost>0){if(!b.crash){const L=P0(this,b),sd=a.u+4>L?-1:a.u-4<-L?1:du>=0?1:-1;this.hit(b,1.5);b.vh=9;b.dir=sd;b.kick=sd*36;b.v=a.v*1.04;b.tu=clamp(a.u+sd*6,-L,L);this.sparks(a,14);this.shake=.35;this.on('ram');}continue;} // 옆으로 튕겨 나가 앞을 가리지 않게
      if(Math.abs(du)>1.1||Math.abs(ds)<2.6){const p=(1.95-Math.abs(du))*(du>=0?1:-1);if(mine)b.tu=b.u+p*2.2;else{a.tu=a.u-p*1.2;b.tu=b.u+p*1.2;}b.u+=p*dt*5;if(!mine)a.u-=p*dt*5;if(mine&&!(this.bumpT>this.t)){this.bumpT=this.t+.5;this.sparks(a,6,du>=0?1:-1);this.on('bump');}}
      else{const front=ds>0?b:a,back=ds>0?a:b;if(back.v>front.v){front.v+=3;back.v*=back.isMe?.97:.9;if(front!==this.me)front.tu=front.u+(front.u>back.u?3:-3);if(back.isMe&&!(this.bumpT>this.t)){this.bumpT=this.t+.6;this.sparks(back,8);this.on('bump');}}}}
  }
  hit(c,t=1.05){if(c.crash>0||c.safe>0)return false;c.crash=t;c.crash0=t;c.vh=Math.max(c.vh,7.2);c.dir=c.vu>=0?1:-1;c.boost=0;return true;}
  crash(o){const c=this.me;if(!this.hit(c))return;this.shake=1;this.gauge=Math.max(0,this.gauge);this.sparks(c,22);for(let i=0;i<6;i++){this.pos(c,A,0,1.2,0);const a=i/6*6.28;this.ctx.fx.sp.add({p:A.clone(),v:new V3(Math.cos(a)*4,3+Math.random()*2,Math.sin(a)*4),life:.9,s0:.42,s1:.2,c:[1,.86,.2],tex:STAR,add:0,g:7,vr:6});}this.on('crash');}
  // ---------- 코인·장애물 움직임과 판정 ----------
  items(dt){
    const {S,P,me,t}=this,run=this.phase==='run',s=me.s,lo=s-26,hi=s+190,zoom=me.boost>0&&run;
    // 코인
    const cm=S.coin.m;if(cm){let k=0;for(const o of S.coin.l){ // 보이는 코인만 앞에서부터 채운다
        if(!o.on){if(o.got){o.got+=dt*3.2;if(o.got>1.9)o.got=0;else{P.frame(me.s+1.2,me.u,1+o.got*1.5,fr);cm.setMatrixAt(k++,M.compose(fr.p,Q.setFromEuler(E.set(0,o.got*9,0)),S1.setScalar(.8*(2-o.got))));}}continue;}
        if(o.s<lo||o.s>s+150)continue;
        if(run&&o.s<s+(zoom?9:2.6)&&o.s>me.ps-2.2&&Math.abs(o.u-me.u)<(zoom?6:2.05)&&me.crash<=0){o.on=false;o.got=1;this.coins++;if(!(me.boost>0&&me.big))this.gauge=Math.min(1,this.gauge+1/9);this.on('coin',this.coins);P.frame(o.s,o.u,1,fr);for(let i=0;i<3;i++)this.ctx.fx.sp.add({p:fr.p.clone(),v:new V3((Math.random()-.5)*5,Math.random()*4,(Math.random()-.5)*5).addScaledVector(fr.f,me.v*.8),life:.4,s0:.5,s1:.05,c:[1,.85,.3],tex:FLARE});continue;}
        P.frame(o.s,o.u,.95+o.h+Math.sin(t*3+o.s)*.08,fr);frameQuat(fr,Q);Q.multiply(Q2.setFromAxisAngle(UP,t*2.8+o.s*.18));cm.setMatrixAt(k++,M.compose(fr.p,Q,S1.setScalar(1.35)));}
      cm.count=k;cm.instanceMatrix.needsUpdate=true;}
    // 번개 병
    if(S.nitro.m){for(const o of S.nitro.l){if(!o.on)continue;if(run&&Math.abs(o.s-s)<3&&Math.abs(o.u-me.u)<2.3){o.on=false;S.nitro.m.setMatrixAt(o.i,ZERO);this.gauge=1;this.on('nitro');this.burst(o.s,o.u,1.2,[.4,.9,1],14);continue;}P.frame(o.s,o.u,1.45+Math.sin(t*2.4)*.18,fr);frameQuat(fr,Q);Q.multiply(Q2.setFromEuler(E.set(0,t*2,.32))).multiply(Q2.setFromEuler(E.set(-Math.PI/2,0,0)));S.nitro.m.setMatrixAt(o.i,M.compose(fr.p,Q,S1.setScalar(1.75)));if(o.s<hi&&o.s>lo)this.ctx.fx.sp.now(fr.p.x,fr.p.y,fr.p.z,2.1,.1,.5,1,.5);}S.nitro.m.instanceMatrix.needsUpdate=true;}
    if(run)for(const p of this.pads)if(!p.used&&p.s<s+2.6&&p.s>me.ps-3&&Math.abs(p.u-me.u)<2.5){p.used=1;me.boost=Math.max(me.boost,1.25);this.on('pad');this.shake=Math.max(this.shake,.25);}
    const near=(o,r,w)=>run&&o.s-r<s&&o.s+r>me.ps&&Math.abs((o.cu===undefined?o.u:o.cu)-me.u)<w&&me.h<1.7;
    // 고깔
    if(S.cone.m){for(const o of S.cone.l){if(o.fly){this.flyOne(o,dt,S.cone.m,1.45);continue;}if(!o.on)continue;if(o.s<lo||o.s>hi)continue;P.frame(o.s,o.u,0,fr);frameQuat(fr,Q);S.cone.m.setMatrixAt(o.i,M.compose(fr.p,Q,S1.setScalar(1.45)));if(near(o,2.4,1.45)){this.launch(o,fr,1);if(!zoom)me.v*=.93;this.on('knock');}else this.byAI(o,2,1.4,c=>this.launch(o,fr,.7,c));}S.cone.m.instanceMatrix.needsUpdate=true;}
    // 드럼통·통나무: 내 쪽으로 굴러온다
    for(const [k,R,w] of[['drum',.76,1.95],['log',.68,2.35]]){const m=S[k].m;if(!m)continue;for(const o of S[k].l){if(o.fly){this.flyOne(o,dt,m,1.5);continue;}if(!o.on||o.s<lo-20||o.s>hi)continue;if(run&&o.s-s<118)o.s-=(4.6+2*this.hard)*dt;o.ro=(o.ro||0)+dt*(run&&o.s-s<118?6:0);P.frame(o.s,o.u,R*1.5,fr);frameQuat(fr,Q);Q.multiply(Q2.setFromAxisAngle(XA,o.ro));m.setMatrixAt(o.i,M.compose(fr.p,Q,S1.setScalar(1.5)));
        if(near(o,2.5,w)){if(zoom||me.safe>0){this.launch(o,fr,1.2);this.on('knock');}else if(me.crash<=0){this.launch(o,fr,.8);this.crash(o);}}else this.byAI(o,2.4,w,c=>{this.launch(o,fr,.6,c);this.hit(c);});}m.instanceMatrix.needsUpdate=true;}
    // 공
    if(S.ball.l.length){for(const o of S.ball.l){const m=S.ball.ms[o.v];if(o.fly){this.flyOne(o,dt,m,1);continue;}if(o.s<lo||o.s>hi)continue;const cu=o.cu=o.u+3.2*Math.sin(t*.65+o.a),h=1.15+Math.abs(Math.sin(t*2.1+o.a))*2.5;P.frame(o.s+2*Math.sin(t*.5+o.a*2),cu,h,fr);o.q.premultiply(Q2.setFromAxisAngle(o.ax,dt*2.4));m.setMatrixAt(o.i,M.compose(fr.p,o.q,S1.setScalar(1)));
        if(h<2.9&&near(o,2.6,1.9)){this.launch(o,fr,1.25);if(!zoom){me.v*=.80;this.shake=Math.max(this.shake,.35);}this.on('ball');}else if(h<2.9)this.byAI(o,2.4,1.8,c=>{this.launch(o,fr,.8,c);c.v*=.8;});}S.ball.ms.forEach(m=>m&&(m.instanceMatrix.needsUpdate=true));}
    // 바람개비
    if(S.fan.m){for(const o of S.fan.l){if(o.s<lo||o.s>hi+60)continue;o.rot=o.a+o.w*t;P.frame(o.s,0,8,fr);frameQuat(fr,Q);Q.multiply(Q2.setFromAxisAngle(ZA,o.rot));S.fan.m.setMatrixAt(o.i,M.compose(fr.p,Q,S1.setScalar(1.045)));
        if(run&&!o.done&&o.s-2.1<s){if(o.s+2.3<s)o.done=1;else{let d=9;for(let k=0;k<4;k++)d=Math.min(d,Math.abs(wrap(o.rot+Math.PI/4+k*Math.PI/2-Math.PI-me.u/8)));if(d*7.6<1.28){o.done=1;if(zoom||me.safe>0){this.sparks(me,10);this.on('bump');}else this.crash(o);}}}}S.fan.m.instanceMatrix.needsUpdate=true;}
    // 망치
    if(S.hammer.m){for(const o of S.hammer.l){if(o.s<lo||o.s>hi+40)continue;const an=Math.sin(t*o.w+o.a)*.95;P.frame(o.s,0,o.hz,fr);frameQuat(fr,Q);Q.multiply(Q2.setFromAxisAngle(ZA,an));S.hammer.m.setMatrixAt(o.i,M.compose(fr.p,Q,S1.setScalar(1)));o.cu=Math.sin(an)*6.2;const hh=o.hz-Math.cos(an)*6.2-1.05;
        if(hh<1.45&&!o.done&&near(o,2.2,2.25)){o.done=1;if(zoom||me.safe>0){this.sparks(me,10);this.on('bump');}else{me.vu=an>0?2:-2;this.crash(o);}}if(o.s+3<s)o.done=1;}S.hammer.m.instanceMatrix.needsUpdate=true;}
    // 상자 벽
    if(S.cube){let ch=false;for(const c of this.cubes){if(c.fly){this.flyOne(c,dt,S.cube,1.42);ch=true;continue;}if(!c.on)continue;if(c.s<lo||c.s>hi+60)continue;if(!c.set){c.set=1;P.frame(c.s,c.u,c.h,fr);frameQuat(fr,Q);S.cube.setMatrixAt(c.i,M.compose(fr.p,Q,S1.setScalar(1.40)));ch=true;}
        if(run&&c.s-2.6<s&&c.s+2>me.ps&&Math.abs(c.u-me.u)<1.62+(zoom?1.6:0)&&c.h<4.4){P.frame(c.s,c.u,c.h,fr);this.launch(c,fr,.9+Math.random()*.6);if(!c.wall.hit){c.wall.hit=1;if(!zoom){me.v*=.62;this.shake=.7;}else this.shake=.4;this.on('smash');}}}if(ch)S.cube.instanceMatrix.needsUpdate=true;}
  }
  byAI(o,r,w,f){for(const c of this.ai)if(c.crash<=0&&Math.abs(o.s-c.s)<r&&Math.abs((o.cu===undefined?o.u:o.cu)-c.u)<w){f(c);return;}}
  launch(o,fr,k,c=this.me){o.on=false;o.fly={p:fr.p.clone(),v:fr.f.clone().multiplyScalar(c.v*(.75+.35*Math.random())*Math.min(1.25,k)+4).addScaledVector(fr.u,6+Math.random()*7*k).addScaledVector(fr.r,((o.cu===undefined?o.u:o.cu)-c.u+(Math.random()-.5)*1.5)*4),q:new THREE.Quaternion().random(),ax:new V3(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize(),w:6+Math.random()*9,t:0};}
  flyOne(o,dt,m,k){const f=o.fly;f.t+=dt;f.v.y-=20*dt;f.p.addScaledVector(f.v,dt);f.q.premultiply(Q2.setFromAxisAngle(f.ax,f.w*dt));if(f.t>2.2){o.fly=null;m.setMatrixAt(o.i,ZERO);}else m.setMatrixAt(o.i,M.compose(f.p,f.q,S1.setScalar(k*Math.min(1,(2.2-f.t)*2.5))));m.instanceMatrix.needsUpdate=true;}
  // ---------- 순위 ----------
  ranks(){if(this.phase==='done')return;const me=this.me;let r=1;for(const c of this.ai)if(c.s>me.s)r++;if(r!==this.rank){const up=this.rank&&r<this.rank;if(r<(this.best||9)){this.best=r;this.first=r===1;}else this.first=false;this.rank=r;this.on('rank',r,up);}}
  finish(){const me=this.me;this.phase='done';this.doneT=0;me.boost=0;me.big=false;this.fcam=null;const order=[...this.all].sort((a,b)=>b.s-a.s);order.forEach((c,i)=>c.rank=i+1);this.rank=me.rank;this.on('finish',me.rank);
    for(let k=0;k<2;k++)for(let i=0;i<46;i++){this.P.frame(this.L.finish+2+Math.random()*4,(k?1:-1)*(7.6+Math.random()),1+Math.random(),fr);this.ctx.fx.sp.add({p:fr.p.clone(),v:new V3().addScaledVector(fr.r,(k?-1:1)*(2+Math.random()*7)).addScaledVector(fr.u,8+Math.random()*10).addScaledVector(fr.f,Math.random()*12-2),life:2+Math.random()*1.2,s0:.26,s1:.26,c:PAPERS[i%5],tex:PAPER,add:0,g:9,drag:1.1,vr:4,flip:6+Math.random()*7,ph:i,fade:4});}}
  // ---------- 효과 ----------
  pos(c,out,x,y,z){return out.set(x,y,z).applyMatrix4(c.car.root.matrixWorld);}
  sparks(c,n,side=0){for(let i=0;i<n;i++){this.pos(c,A,side*1+(Math.random()-.5)*1.4,.35+Math.random()*.5,(Math.random()-.5)*3);c.car.root.getWorldDirection(B);this.ctx.fx.sp.add({p:A.clone(),v:new V3((Math.random()-.5)*9,2+Math.random()*7,(Math.random()-.5)*9).addScaledVector(B,-c.v*.7),life:.35+Math.random()*.35,s0:.16+Math.random()*.16,s1:.02,c:[1,.72,.25],tex:DOT,g:16});}}
  dust(c,n){for(let i=0;i<n;i++){this.pos(c,A,(Math.random()-.5)*2.4,.2,1.4+Math.random());this.ctx.fx.sp.add({p:A.clone(),v:new V3((Math.random()-.5)*5,1+Math.random()*2,(Math.random()-.5)*5),life:.6+Math.random()*.4,s0:.5,s1:1.7,c:[.95,.93,.9],a:.42,tex:PUFF,add:0,rot:Math.random()*6});}}
  burst(s,u,h,c,n){this.P.frame(s,u,h,fr);for(let i=0;i<n;i++)this.ctx.fx.sp.add({p:fr.p.clone(),v:new V3((Math.random()-.5)*12,Math.random()*9,(Math.random()-.5)*12).addScaledVector(fr.f,this.me.v*.7),life:.6,s0:.7,s1:.05,c,tex:FLARE,vr:3});}
  // ---------- 그리기 ----------
  place(dt){this.draw(dt||0);}
  draw(dt){
    const {P,ctx,W}=this,fx=ctx.fx,T=fx.trails;
    this.all.forEach((c,i)=>{
      const root=c.car.root;P.frame(c.s,c.u,c.h,fr);frameQuat(fr,Q);let sy=c.yaw*-1,sr=0,sp=0;
      if(c.crash>0){const q=1-c.crash/c.crash0,e=1-(1-q)*(1-q);sy+=c.dir*e*Math.PI*4;sr=c.dir*Math.sin(q*Math.PI)*.35;sp=Math.sin(q*Math.PI*2)*.12;}
      if(c.air)sp-=Math.sin(Math.min(1,c.air/1.1)*Math.PI*2)*.13-.03;
      Q.multiply(Q2.setFromEuler(E.set(sp,sy,sr,'YXZ')));root.position.copy(fr.p);root.quaternion.copy(Q);
      const b=c.car.body,idle=this.phase==='menu'||this.phase==='count'?Math.sin(c.bob*46+i)*.0035:Math.sin(c.bob*21+i)*.008*Math.min(1,c.v/20);b.position.y=idle+(c.land>0?-Math.sin(c.land/.35*Math.PI)*.13:0);b.rotation.z=clamp(c.vu*.011,-.09,.09);b.rotation.x=clamp((c.boost>0?.035:0)+(this.phase==='run'&&this.go<1.4?.03:0)-(c.crash>0?.05:0),-.06,.06);
      c.car.wheels(c.spin,clamp(-c.yaw*2.2,-.45,.45));const u=c.car.mat.userData.u;u.uBrake.value=c.crash>0?1:0;u.uFlash.value=c.blink>0&&c.isMe&&this.phase==='run'&&!(c.boost>0)?(Math.sin(this.t*26)>0?.16:0):0;
      root.updateMatrixWorld(true);
      // 그림자
      P.frame(c.s,c.u,.05,f2);frameQuat(f2,Q2);const hh=c.h+(c.kind===AIR?30:0);this.blob.setMatrixAt(i,M.compose(f2.p,Q2,S1.setScalar(clamp(1-hh*.14,0,1))));
      // 후미등
      const dCam=ctx.cam.position.distanceTo(root.position);if(!c.isMe)c.car.far(dCam>30);const [lx,ly,lz]=c.car.h.lights||[.6,.6,2.1],run=c.v/this.base,gl=(c.isMe?.62:.5)*(dCam<90?1:0);if(gl)for(const x of[-lx,lx]){this.pos(c,A,x,ly,lz+.06);fx.sp.now(A.x,A.y,A.z,.52,1,.16,.22,gl*(c.crash>0?1.4:1));}
      const hist=k=>c.hist[Math.min(c.hist.length-1,Math.round(k*(2.2)))]||[c.s,c.u,c.h],al=dCam>130||c.crash>0||c.hist.length<3?0:clamp(run-.15,0,1)*(c.isMe?.95:.6);T.set(i,P,k=>{const q=hist(k);return[q[0]-lz*.92,q[1],q[2]];},lx,c.isMe?.105:.09,c.boost>0&&c.isMe?[.25,.75,1]:[1,.12,.14],al);
    });
    T.flush();this.blob.instanceMatrix.needsUpdate=true;
    // 켜진 신호등 둘레의 빛
    if(this.lit>=0&&(this.phase==='count'||this.go<2.5)){const {l,m,c}=this.lamps;l.forEach(([,,j],i)=>{if(this.lit===3?j!==2:j>this.lit||j===2)return;m.getMatrixAt(i,M);fx.sp.now(M.elements[12],M.elements[13],M.elements[14],1.5,c[j].r,c[j].g,c[j].b,.75);});}
    // 부스터 불꽃
    const me=this.me,fu=this.flame[0].userData.u;fu.uT.value=this.t;fu.uA.value+=((me.boost>0?(me.big?1:.7):0)-fu.uA.value)*ease(14,dt);this.flame[0].visible=fu.uA.value>.03;
    if(me.boost>0&&this.phase==='run'){for(const x of[-this.exh[0],this.exh[0]]){this.pos(me,A,x,this.exh[1],this.exh[2]+.25);fx.sp.now(A.x,A.y,A.z,.9+Math.random()*.3,.15,.6,1,.75);if(Math.random()<.5){me.car.root.getWorldDirection(B);fx.sp.add({p:A.clone(),v:B.clone().multiplyScalar(-me.v*.55).add(new V3((Math.random()-.5)*2,Math.random()*1.5,(Math.random()-.5)*2)),life:.35,s0:.3,s1:.02,c:[.3,.8,1],tex:DOT});}}}
    if(me.crash>0&&Math.random()<.6)this.dust(me,1);
    // 등수 판
    const order=[...this.all].sort((a,b)=>b.s-a.s);this.ai.forEach((c,i)=>{const m=this.plates[i],d=c.s-me.s,show=this.phase!=='menu'&&this.phase!=='done'&&d>-3&&d<150;m.visible=show;if(!show)return;const k=order.indexOf(c)+1;if(m.userData.k!==k){m.userData.k=k;m.material.map=ctx.plate(k);}P.frame(c.s,c.u,c.h+2.25,fr);m.position.copy(fr.p);const z=clamp(ctx.cam.position.distanceTo(fr.p)/17,.8,2.6);m.scale.set(1.5*z,.75*z,1);});
    if(this.phase==='done'){this.doneT+=dt;if(this.doneT<3.4)for(let k=0;k<4;k++){P.frame(this.L.finish+(k>1?16:1),(k%2?1:-1)*8.3,.3,fr);if(Math.random()<.8)fx.sp.add({p:fr.p.clone(),v:new V3((Math.random()-.5)*1.6,9+Math.random()*7,(Math.random()-.5)*1.6),life:.75,s0:1.1,s1:.15,c:k%2?[1,.55,.12]:[1,.42,.1],a:.8,tex:DOT});}
      if(this.doneT>RESULT&&this.doneT<RESULT+6&&Math.random()<.55){P.frame(me.s+(Math.random()-.3)*7,me.u+(Math.random()-.5)*9,5.5+Math.random()*2,fr);fx.sp.add({p:fr.p.clone(),v:new V3((Math.random()-.5)*2,-1,(Math.random()-.5)*2).addScaledVector(fr.f,me.v),life:3.2,s0:.15,s1:.15,c:PAPERS[Math.random()*5|0],tex:PAPER,add:0,g:1.6,drag:.7,vr:3,flip:5+Math.random()*6,ph:Math.random()*6,fade:4});}}
  }
  // ---------- 카메라 ----------
  camera(cam,dt){
    const {P,me}=this,por=cam.aspect<1,k0=clamp((1.25-cam.aspect)/.75,0,1),v=me.v/this.base,ctx=this.ctx;this.shake=Math.max(0,this.shake-dt*2.6);
    let back=mix(7.9,9.4,k0),up=mix(2.75,4.1,k0),fv=mix(56,70,k0),lh=mix(1.95,1.25,k0),la=mix(15,13,k0);
    const kd=P.kindAt(me.s),mul=kd===TUBE?.62:kd===PIPE?.80:.86;this.cm=(this.cm===undefined?mul:this.cm+(mul-this.cm)*ease(1.8,dt));this.cu+=(me.u*this.cm-this.cu)*ease(8,dt);
    if(this.phase==='menu'||this.phase==='count'){ // 첫 화면: 차 뒤 가까이에서 천천히 둘러본다 → 출발하면 뒤로 물러남
      const q=this.phase==='menu'?0:Math.min(1,this.ct/1.7),e=q*q*(3-2*q);this.camK=e;P.frame(me.s,me.u,0,fr);const a=Math.sin(this.t*.32)*.62+.12,d=mix(5.6,6.9,k0);A.copy(fr.p).addScaledVector(fr.f,-Math.cos(a)*d).addScaledVector(fr.r,Math.sin(a)*d).addScaledVector(fr.u,mix(1.75,2.5,k0));B.copy(fr.p).addScaledVector(fr.u,mix(.72,.35,k0)).addScaledVector(fr.f,.4);
      P.frame(me.s-back,this.cu,up,f2);P.frame(me.s+la,this.cu,lh,f3);cam.position.lerpVectors(A,f2.p,e);C0.lerpVectors(B,f3.p,e);cam.up.copy(fr.u);cam.lookAt(C0);cam.fov=mix(mix(42,56,k0),fv,e);cam.updateProjectionMatrix();this.cp=null;return;}
    if(this.phase==='done'&&this.doneT>RESULT){ // 결과 화면: 내 차를 앞에서 본다. 세로면 차가 위쪽, 가로면 왼쪽에 온다
      P.frame(me.s,me.u,0,fr);const a=.72+Math.sin(this.doneT*.33-1.6)*.42,d=mix(6.9,11.6,k0);cam.position.copy(fr.p).addScaledVector(fr.f,Math.cos(a)*d).addScaledVector(fr.r,Math.sin(a)*d).addScaledVector(fr.u,mix(1.9,3.0,k0));
      cam.up.copy(UP);C0.copy(fr.p).addScaledVector(UP,.55);A.copy(C0).sub(cam.position).cross(UP).normalize();C0.addScaledVector(A,mix(2.5,0,k0)).addScaledVector(UP,-mix(.1,2.35,k0));cam.lookAt(C0);cam.fov=mix(42,50,k0);cam.updateProjectionMatrix();return;}
    if(this.phase==='done'){ // 결승: 카메라는 문 앞에 멈춰 떠오른다
      if(!this.fcam){this.fcam={p:cam.position.clone(),t:0,fov:cam.fov};P.frame(this.L.finish-21,0,mix(8.4,12,k0),fr);this.fcam.to=fr.p.clone();P.frame(this.L.finish+26,0,1,fr);this.fcam.l=fr.p.clone();P.frame(me.s+14,this.cu,lh,fr);this.fcam.l0=fr.p.clone();this.fcam.up=cam.up.clone();}
      const f=this.fcam;f.t+=dt;const q=1-Math.pow(1-Math.min(1,f.t/1.9),3);cam.position.lerpVectors(f.p,f.to,q);C0.lerpVectors(f.l0,f.l,q);cam.up.copy(f.up).lerp(UP,q).normalize();cam.lookAt(C0);cam.fov=mix(f.fov,mix(54,66,k0),q);cam.updateProjectionMatrix();return;}
    const bz=me.boost>0?(me.big?1:.6):0;this.bz=(this.bz||0)+(bz-(this.bz||0))*ease(bz>(this.bz||0)?6:2.2,dt);back+=this.bz*1.5;fv+=clamp(v-.6,0,.6)*9+this.bz*11;const cs=me.s-back;
    P.frame(cs,this.cu,up,f2);P.frame(me.s+la,this.cu*.96+me.u*.04,lh,f3);P.frame(me.s,this.cu,0,fr);
    // 고리처럼 급히 휘는 길에서는 바로 앞을 본다
    const bend=this.bend=(this.bend||0)+(clamp((1-fr.f.dot(f3.f))*5,0,1)-(this.bend||0))*ease(5,dt);A.copy(fr.p).addScaledVector(fr.f,la*(1-.55*bend)).addScaledVector(fr.u,lh*(1-bend));B.copy(f3.p).lerp(A,Math.max(.25,bend));fv+=bend*mix(5,15,k0);
    cam.position.copy(f2.p);cam.up.copy(f2.u).lerp(fr.u,.4).addScaledVector(fr.r,-me.vu*.0045).normalize();
    if(this.shake>0){const s=this.shake*this.shake*.28;cam.position.addScaledVector(fr.r,Math.sin(this.t*61)*s).addScaledVector(fr.u,Math.sin(this.t*47+1)*s);}
    cam.lookAt(B);cam.fov+=(fv-cam.fov)*ease(5,dt);cam.updateProjectionMatrix();
  }
  get blur(){if(this.phase!=='run')return 0;return clamp((this.me.v/this.base-.62)*.16,0,.075)+(this.bz||0)*.10;}
  get prog(){return clamp((this.me.s-13)/(this.L.finish-13),0,1);}
  dispose(){this.ctx.scene.remove(this.g);this.g.traverse(o=>{if(o.isInstancedMesh)o.dispose();});for(const c of this.all){c.car.mat.dispose();c.car.w.dispose();}this.own.forEach(o=>o.dispose&&o.dispose());this.ctx.fx.sp.clear();}
}
const PAR=1.04; // 기준점 빠르기(기본 속도의 배수). 올리면 어려워진다. 레벨이 오르면 15레벨까지 조금씩 더 빨라진다
export const RESULT=2.5; // 결승선을 지나고 결과 화면으로 넘어가는 시간(초)
const UP=new V3(0,1,0),XA=new V3(1,0,0),ZA=new V3(0,0,1),C0=new V3(),P0=(R,c)=>R.P.at(R.P.lim,c.s);
