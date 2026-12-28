// 아이스바: 주스 붓기 → 얼리기 → 쏙 빼기 → 초코 펜으로 그리기 → 얼굴 붙이기 → 손님
import {THREE,SND,look,scene,mat,solid,rbox,mesh,ball,tex,lathe,clay,glass,glassPair,blobAt,V3,PI,TAU,clamp,lerp,rnd,smooth,damp,PINK,CREAM,MINT,YEL,METAL,DARK,noiT,face,beadRow,puff,spawn,mist,burst,G,W,Hh,BOUT,DECO,CP,go,Paint,creamMat,gridG,tint,cam,scr,planeAt,tv,wc,up3,buzz,say,heartG,col,HK} from './kit.js';
import {FLV,offer} from './flavors.js';
import {pens} from './deco.js';
const root=new THREE.Group();scene.add(root);root.visible=false;
const A=.47,H=.78,D=.22; // 아이스바 반너비, 반높이, 반두께
const sd=(x,y)=>{const r=y>0?A*.98:.15,qx=Math.abs(x)-A+r,qy=Math.abs(y)-H+r;return Math.min(Math.max(qx,qy),0)+Math.hypot(Math.max(qx,0),Math.max(qy,0))-r;};
const OUT=new Map(),rho=a=>{const k=Math.round(a*1e4);if(OUT.has(k))return OUT.get(k);let lo=0,hi=1.2;const c=Math.cos(a),s=Math.sin(a);for(let i=0;i<22;i++){const m=(lo+hi)/2;sd(c*m,s*m)<0?lo=m:hi=m;}OUT.set(k,lo);return lo;};
const barG=(nu,nv,grow=0,groove=true)=>gridG(nu,nv,(u,v)=>{const a=u*TAU,w=v<.5?v*2:2-v*2,t=1-Math.pow(1-w,1.8),r=rho(a)*t,x=Math.cos(a)*r*(1+grow),y=Math.sin(a)*r*(1+grow*.62);let z=D*(1+grow*1.5)*Math.pow(Math.max(0,1-Math.pow(t,5)),.42);
  if(groove)z-=.036*Math.exp(-Math.pow((Math.abs(x)-.17)/.05,2))*smooth(.62,.5,Math.abs(y+.02))*smooth(.95,.8,t);return [x,y,v<.5?z:-z];});
const halfW=y=>{let lo=0,hi=A;for(let i=0;i<14;i++){const m=(lo+hi)/2;sd(m,y)<0?lo=m:hi=m;}return lo;};
// ---------- 펭귄 냉동고 ----------
const M=new THREE.Group();root.add(M);const FZ=-1.5,fr=new THREE.Group();fr.position.set(0,0,FZ);M.add(fr);
const NAVY=clay('#6f9fe6',.34),ICEW=clay('#eef8ff',.4),BEAK=clay('#ffb43b',.3);
blobAt(0,.2,5.4,fr);
mesh(rbox(3.3,4.1,.3,.14,3),NAVY,0,2.2,-.95,fr);for(const s of[-1,1])mesh(rbox(.3,4.1,2.1,.14,3),NAVY,s*1.5,2.2,0,fr);mesh(rbox(3.3,.34,2.1,.16,3),NAVY,0,4.1,0,fr);mesh(rbox(3.3,.36,2.1,.16,3),NAVY,0,.34,0,fr);
{const inM=new THREE.MeshStandardMaterial({color:'#dff4ff',roughness:.5,emissive:'#9fdcff',emissiveIntensity:.35,side:THREE.BackSide}),b=new THREE.Mesh(new THREE.BoxGeometry(2.72,3.5,1.8),inM);b.position.set(0,2.2,.02);b.receiveShadow=true;fr.add(b);
 for(const s of[-1,1]){const f=ball(.36,BEAK,s*.8,.14,.95,fr,1.25,.42,1.1);const w=mesh(rbox(.3,1.5,.75,.15,3),NAVY,s*1.78,2.0,.1,fr);w.rotation.z=s*.16;}
 const tuft=ball(.2,NAVY,0,4.4,.2,fr,.6,1.2,.6);ball(.15,NAVY,.18,4.33,.2,fr,.6,1.1,.6);}
const door=new THREE.Group();door.position.set(-1.62,2.2,1.1);fr.add(door);
mesh(rbox(3.24,4.0,.3,.14,4),NAVY,1.62,0,0,door);
{const w=ball(1,ICEW,1.62,-.25,.12,door,1.24,1.66,.12);for(const s of[-1,1])ball(.62,ICEW,1.62+s*.52,.95,.12,door,1,.9,.19);}
const DF=new THREE.Group();DF.position.set(1.62,.85,.1);door.add(DF);
const eyes=face(DF,{x:.5,y:.18,z:.16,r:.15,cheek:.86,cy:-.2,cz:.1,mouth:false});{const b=ball(.2,BEAK,0,-.08,.2,DF,1.25,.7,1);ball(.13,clay('#f28f1d',.4),0,-.2,.18,DF,1.1,.5,.8);const h=mesh(new THREE.CapsuleGeometry(.075,.8,6,16),YEL,1.36,-1.0,.22,DF);}
const beads=beadRow(9,i=>[1.62+(i-4)*.21,-1.42+Math.abs(i-4)*.03,.3],door,.082);
// ---------- 틀: 바다표범 받침 ----------
const MO=new THREE.Group();root.add(MO);const MY=1.38; // 틀 안 아이스바 가운데 높이
{const S=clay('#ffb1cb',.36);mesh(rbox(1.75,.62,1.2,.28,5),S,0,.36,0,MO);for(const s of[-1,1]){const f=ball(.24,S,s*.95,.2,.2,MO,1.1,.4,.8);f.rotation.z=s*-.3;}
 const F=new THREE.Group();F.position.set(0,.4,.52);MO.add(F);MO.eyes=face(F,{x:.3,y:.04,z:.08,r:.075,cheek:.5,cy:-.1,cz:.04,cheekC:'#ff7fa8',my:-.06,mz:.12,mr:.06});ball(.05,DARK,0,.01,.12,F,1.3,.8,.7);blobAt(0,0,2.8,MO,.08);}
const shell=new THREE.Group();shell.position.y=MY;MO.add(shell);
{const g=barG(96,48,.13,false);g.rotateZ(PI);const p=g.attributes.position,ix=g.index.array,keep=[];for(let i=0;i<ix.length;i+=3)if(Math.max(p.getY(ix[i]),p.getY(ix[i+1]),p.getY(ix[i+2]))<H+.02)keep.push(ix[i],ix[i+1],ix[i+2]);g.setIndex(keep);glassPair(g,'#fff0f6',.12,.72,shell,30);
 const rg=new THREE.TorusGeometry(1,.05,12,64);const rim=mesh(rg,PINK,0,H+.02,0,shell);{const q=rg.attributes.position;for(let i=0;i<q.count;i++){const x=q.getX(i),y=q.getY(i),z=q.getZ(i),l=Math.hypot(x,y),a=Math.atan2(y,x),k=l-1,c=Math.cos(a),s=Math.sin(a),ex=Math.sign(c)*Math.pow(Math.abs(c),.5)*(A+.09),ey=Math.sign(s)*Math.pow(Math.abs(s),.5)*(D+.1);q.setXYZ(i,ex+c*k,z,ey+s*k);}rg.computeVertexNormals();}}
// 담긴 주스: 부은 색이 층층이 남는다
const LN=96,lay=new THREE.DataTexture(new Uint8Array(LN*4),1,LN,THREE.RGBAFormat);lay.magFilter=lay.minFilter=THREE.LinearFilter;
const U={lv:{value:0},wv:{value:0},t:{value:0},tL:{value:lay},ic:{value:0}};
const liqM=new THREE.MeshStandardMaterial({roughness:.12,envMapIntensity:1.1});liqM.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader='varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;');
  s.fragmentShader='varying vec3 vP;uniform float lv,wv,t,ic;uniform sampler2D tL;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',`float yy=(vP.y+${H.toFixed(2)})/${(H*2).toFixed(2)};if(vP.y>lv+wv*sin(vP.x*7.+t*9.))discard;`)
   .replace('#include <color_fragment>','vec3 lc=texture2D(tL,vec2(.5,yy)).rgb;diffuseColor.rgb=mix(lc*lc,vec3(1.),ic*.18);').replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*.22;');};
const lg=barG(72,40,-.015,false);lg.rotateZ(PI);const liq=new THREE.Mesh(lg,liqM);shell.add(liq);
const surf=new THREE.Mesh(new THREE.CircleGeometry(1,48),new THREE.MeshStandardMaterial({roughness:.1,emissiveIntensity:.25}));surf.rotation.x=-PI/2;shell.add(surf);
// ---------- 주스 병 ----------
const JU=[['#ff3f74'],['#ffa01c'],['#3cbcff'],['#fff7ea']],jugs=JU.map(([c],i)=>{const g=new THREE.Group(),h=new V3(-1.44+i*.96,.05,4.35);g.position.copy(h);root.add(g);
  const li=mesh(lathe([[0,.05],[.27,.05],[.33,.12],[.33,.56],[.2,.72],[0,.72]],36),mat(c,{roughness:.2,emissive:c,emissiveIntensity:.12}),0,0,0,g);glassPair(lathe([[0,0],[.3,0],[.37,.07],[.37,.58],[.22,.78],[.19,.92],[.23,.98]],40),'#f2fbff',.08,.6,g,20);
  const cap=mesh(new THREE.TorusGeometry(.215,.035,10,32),clay(['#ff8fb8','#ffc04d','#8fd9ff','#ffd9e6'][i],.3),0,.97,0,g);cap.rotation.x=PI/2;const hd=mesh(new THREE.TorusGeometry(.17,.042,10,24,PI*1.15),clay(['#ff8fb8','#ffc04d','#8fd9ff','#ffd9e6'][i],.3),.36,.42,0,g);hd.rotation.z=-PI*.57;
  if(i===0){const t=mesh(heartG,clay('#ffffff',.3),0,.34,.36,g);t.scale.setScalar(.8);}else if(i===1){const t=ball(.12,clay('#fff',.3),0,.34,.33,g,1,1,.35);}else if(i===2){for(const [x,y,r] of[[-.07,.3,.06],[.07,.36,.075],[0,.22,.04]])ball(r,clay('#fff',.3),x,y,.345,g,1,1,.4);}else{for(const [x,y,r] of[[-.08,.36,.08],[.09,.28,.06]])ball(r,clay('#b98563',.4),x,y,.345,g,1.2,1,.3);}
  const bl=blobAt(h.x,h.z,1.1,root,.08);return {g,home:h,li,bl,c:new THREE.Color(c),s:new THREE.Color(c).convertLinearToSRGB(),t:0,show:0,i};});
const st=new THREE.Mesh(new THREE.CylinderGeometry(.05,.075,1,16,8,true),new THREE.MeshStandardMaterial({roughness:.1}));st.visible=false;st.castShadow=true;root.add(st);
// ---------- 아이스바와 받침 ----------
const B=new THREE.Group();root.add(B);const stand=new THREE.Group();B.add(stand);
mesh(rbox(1.25,.32,.78,.14,4),clay('#ffb1cb',.36),0,.17,0,stand);mesh(rbox(.42,.08,.2,.04),clay('#e98fb0',.5),0,.32,0,stand);{const h=mesh(heartG,clay('#fff',.3),0,.17,.4,stand);h.scale.setScalar(.62);}blobAt(0,0,2.2,stand,.012);
const BAR=new THREE.Group();root.add(BAR);
const bm=creamMat({bump:.012,scale:1.3,glow:.16,m:{roughness:.3}}),bar=solid(new THREE.Mesh(barG(168,100),bm));BAR.add(bar);
const stick=mesh(rbox(.19,.95,.075,.037,3),clay('#eec48d',.6),0,-1.02,0,BAR);
const treat=new Paint(B,{y0:.8,y1:2.12,hw:.42,sit:.55});treat.ms=[bar];const BY=1.46;
// ---------- 화면에 끼는 서리 ----------
const FU={p:{value:0},a:{value:1},n:{value:noiT},t:{value:0}},frost=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:FU,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`varying vec2 u;uniform float p,a,t;uniform sampler2D n;void main(){vec2 q=vec2(u.x*a,u.y);float m=min(a,1.);vec2 e=min(q,vec2(a,1.)-q)/m;float d=min(e.x,e.y)+.25*smoothstep(.0,.5,max(e.x,e.y))*.3;
    float s=texture2D(n,q*.9).b,k=texture2D(n,q*2.6+.2).b,f=texture2D(n,vec2(q.x*7.+k*.7,q.y*1.6+s)).b,g=texture2D(n,vec2(q.x*1.6+s,q.y*7.+k*.7)).b;
    float edge=p*.46+(s-.5)*.34*p+(max(f,g)-.5)*.26*p;float al=smoothstep(0.,.16,edge-d);float cr=smoothstep(.52,.75,max(f,g));
    gl_FragColor=vec4(mix(vec3(.80,.92,1.),vec3(1.),cr),al*(.5+.45*cr));}`}));frost.frustumCulled=false;frost.renderOrder=200;frost.visible=false;root.add(frost);
// ---------- 진행 ----------
let lv=0,cur=null,last=null,minT=0,wave=0,stk=-1,dop=1,ph=0,pull=0,popT=-1,rowN=0,held=0;const MP=new V3(0,.02,1.55),IN=new V3(0,.53,FZ-.05),FRONT=new V3(0,.02,3.3);
const pickJug=(x,y)=>{let b=null,bd=1e9;for(const j of jugs){const q=scr(wc.copy(j.home).setY(.45)),d=Math.abs(q[0]-x);if(d<bd){bd=d;b=j;}}const top=scr(wc.copy(jugs[0].home).setY(1.15))[1];return y>top-14?b:(last||jugs[0]);};
function start(j){cur=j;last=j;minT=.55;SND.pick();if(!G.auto)HK.wish('fl',j.key);}
const full=()=>lv>=1;
const S={
  pour:{text:'주스를 꾹 눌러 부어요',press(){return full()?null:scr(wc.copy((G.want&&!G.want.flOk&&jugs.find(j=>j.key===G.want.fl)||last||jugs[0]).home).setY(.5));},prog:()=>lv,demoText:'이렇게 꾹 눌러요!',demoT:2.6,down(x,y){if(!full()){start(pickJug(x,y));G.did=true;}},
    demo(a,k){const j=jugs.find(j=>G.want&&j.key===G.want.fl)||jugs[0];[a.x,a.y]=scr(wc.copy(j.home).setY(.45));a.on=k>.12&&k<.86;if(a.on&&!a.got&&!full()){a.got=true;start(j);a.hold=true;}if(!a.on)a.hold=false;},
    step(dt,t){minT-=dt;const on=cur&&!full()&&(G.ptr!==null||(G.auto&&G.auto.hold)||minT>0);if(cur&&!on)cur=null;
      let flow=false;for(const j of jugs){const h=j===cur;j.t=damp(j.t,h?1:0,h?9:7,dt);if(h&&j.t>.9)flow=true;}
      if(flow){lv=Math.min(1,lv+dt*.27);wave=damp(wave,.035,6,dt);const n=Math.floor(lv*(LN-1));for(;rowN<=n;rowN++){const d=lay.image.data,c=cur.s;d.set([c.r*255,c.g*255,c.b*255,255],rowN*4);}lay.needsUpdate=true;
        const y=MO.position.y+MY-H+lv*2*H;wc.set(0,2.62+MO.position.y+.02,MO.position.z);st.visible=true;st.material.color.copy(cur.c);const L=Math.max(.05,2.72-y);st.position.set(Math.sin(t*20)*.01,y+L/2,MO.position.z);st.scale.set(1+Math.sin(t*30)*.12,L,1+Math.cos(t*27)*.12);surf.material.color.copy(cur.c);surf.material.emissive.copy(cur.c);
        if(Math.random()<dt*16)puff(rnd(-.15,.15),y+.04,MO.position.z+rnd(-.05,.1),.8,cur.c,1.2);}else{st.visible=false;wave=damp(wave,0,1.6,dt);}
      SND.loop('pour',flow?.2:0,flow?480+lv*620+Math.sin(t*15)*90:null);
      if(full()){if(stk<0){stk=0;SND.chime(3);}const o=stk;stk+=dt*1.5;if(o<1&&stk>=1){SND.plop();buzz(20);wave=.05;for(let i=0;i<12;i++)puff(rnd(-.2,.2),MO.position.y+MY+H,MO.position.z,1.7,cur?cur.c:last.c,1.6);}if(stk>1.7)go('freeze');}}},
  freeze:{text:'꾹 누르면 꽁꽁 얼어요',press(){return ph===1?scr(wc.set(0,1.5,FZ+1.4)):null;},prog:()=>ph===1?G.p:null,demoText:'이렇게 꾹 눌러요!',wait:1.6,demoT:2.4,ready:()=>ph===1&&!G.did,enter(){ph=0;G.p=0;beads.set(0,true);SND.loop('pour',0);st.visible=false;},down(){G.did=true;},
    demo(a,k){[a.x,a.y]=scr(wc.set(0,1.5,FZ+1.4));a.on=k>.14&&k<.86;},
    step(dt,t){G.settle+=dt;
      if(ph===0){const k=smooth(.1,.9,G.settle);MO.position.lerpVectors(MP,IN,k);MO.position.y+=Math.sin(k*PI)*1.0;MO.scale.setScalar(lerp(1,.94,k));dop=damp(dop,G.settle>1.15?0:1,8,dt);if(G.settle>1.65&&dop<.03){ph=1;dop=0;SND.thud();buzz(20);G.idle=0;cam.kick=.4;}}
      if(ph===1){const on=G.ptr!==null||(G.auto&&G.auto.on);G.cold=damp(G.cold||0,on?1:0,6,dt);G.p=Math.min(1,G.p+dt*G.cold*.42);beads.set(G.p);
        fr.position.x=Math.sin(t*46)*.018*G.cold;eyes.shut=G.cold>.4;if(Math.random()<dt*34*G.cold)spawn({x:rnd(-2.2,2.2),y:rnd(3.4,5.2),z:rnd(.2,2.4),vx:rnd(1,2.2),vy:rnd(-.6,.4),vz:rnd(-.3,.3),s:rnd(.02,.05),t:rnd(.8,1.5)});
        if(Math.random()<dt*3*G.cold)mist(rnd(-1.5,1.5),rnd(.4,3.6),FZ+1.5,rnd(-.3,.3));if(Math.random()<dt*5*G.cold)SND.tone(rnd(1800,3200),.018,.12);
        if(G.p>=1){ph=2;G.settle=0;SND.ding();buzz([20,30,40]);eyes.shut=false;fr.position.x=0;burst(new V3(0,2.4,FZ+1.8),22,['#ffffff','#9be7ff','#ffd84d'],2.8);}}
      SND.loop('wind',ph===1?G.cold*.2:0,500+G.cold*600+Math.sin(t*3)*220);
      if(ph===2){dop=damp(dop,1,6,dt);if(G.settle<.6&&Math.random()<dt*22)mist(rnd(-1,1),rnd(.8,3),FZ+1.2,rnd(-.5,.5),rnd(1.2,2));const k=smooth(.45,1.35,G.settle);MO.position.lerpVectors(IN,FRONT,k);MO.position.y+=Math.sin(k*PI)*.7;MO.scale.setScalar(lerp(.94,1,k));if(k>=1){SND.grain(500,1.5,.3,.09);go('pull');}}}},
  pull:{text:'막대를 위로 쭉 당겨요',demoText:'이렇게 위로 쭉!',demoT:2.3,demos:4,ready:()=>popT<0&&pull<.99&&!G.did,enter(){pull=0;popT=-1;G.settle=0;},
    down(){if(popT<0){tug(.16);G.did=true;}},move(x,y,dx,dy,l){if(popT<0)tug((Math.max(0,-dy)+l*.12)/(Math.min(Hh,800)*.3));},
    demo(a,k,dt){const m=smooth(.2,.75,k),c=scr(wc.set(0,MY+H+.45,3.3));a.x=c[0];a.y=c[1]-m*Hh*.13;a.on=k>.12&&k<.8;if(a.on)pull=Math.max(pull,m*.5);},
    step(dt,t){
      if(popT<0){if(G.ptr!==null&&G.still>.2)tug(dt*.35);else if(G.ptr===null&&!G.auto)pull=damp(pull,Math.min(pull,.3),1.2,dt);
        if(pull>=1){popT=0;SND.pop();buzz([15,20,60]);cam.kick=1;burst(new V3(0,MY+.9,3.7),24,['#ffffff','#ffd84d','#ff9fc0'],3.2);for(let i=0;i<26;i++)puff(rnd(-.4,.4),MY+H,3.3+rnd(-.1,.2),2.2,null,1.6);}}
      else{popT+=dt*.95;const k=Math.min(1,popT),e=smooth(0,1,k);BAR.position.set(0,lerp(MY+.02,BOUT.y+BY,e)+Math.sin(k*PI)*1.35,lerp(3.3,BOUT.z,e));BAR.rotation.z=PI*(1-smooth(.12,.82,k));BAR.rotation.y=TAU*smooth(.1,.9,k);
        MO.position.x=damp(MO.position.x,-6,2.6,dt);MO.rotation.z=damp(MO.rotation.z,.5,3,dt);stand.scale.setScalar(smooth(.05,.4,k)||.001);
        if(k>=1){B.add(BAR);BAR.position.set(0,BY,0);BAR.rotation.set(0,0,0);SND.plop();G.jv+=2;go('syrup');}}}},
  ...DECO,syrup:{...DECO.syrup,text:'초코 펜으로 그림을 그려요',demoText:'이렇게 쓱쓱 그려요!',demoT:3.6},top:{...DECO.top,text:'눈이랑 입을 붙여요',demoText:'이렇게 콕 붙여요!'}};
function tug(d){const o=pull;pull=Math.min(1,pull+d);if(Math.floor(o*7)!==Math.floor(pull*7)){SND.squish(.4+pull*.5);buzz(8);}}

export default {root,M:[M],treat,S,flip:true, // 납작해서 앞면이나 뒷면이 보이게 멈춘다
  order:['pour','freeze','pull','syrup','top','done'],tools:pens(treat),tops:[8,11,9,10],
  setup(o){const k=o.flavors||offer(4,o.fl||'straw',o.lv||9,Math.random);jugs.forEach((j,i)=>{const f=FLV[k[i]];j.key=k[i];j.c.set(f.j);j.s.set(f.j).convertLinearToSRGB();j.li.material.color.set(f.j);j.li.material.emissive.set(f.j);});},
  nb:()=>5,bite:i=>({b:[[[.22,2.02,0,.42]],[[-.2,1.88,0,.46]],[[.26,1.5,0,.44]],[[-.2,1.3,0,.52]],[[0,.9,0,.75]]][i],c:last?last.c:null}),look:[0,1.6,1.4],
  cam:{pour:{at:[0,1.95,1.6],w:4.5,h:6.6,el:.27,sh:.1},freeze:{at:[0,2.35,-.4],w:5,h:6.6,el:.13},pull:{at:[0,1.95,3.3],w:3.5,h:5.4,el:.16},syrup:{...CP.syrup,at:[0,1.28,4.1]},top:{...CP.top,at:[0,1.28,4.1]}},
  reset(){lv=0;cur=last=null;minT=0;wave=0;stk=-1;dop=1;ph=0;pull=0;popT=-1;rowN=0;G.p=0;G.settle=0;G.cold=0;lay.image.data.fill(255);lay.needsUpdate=true;MO.position.copy(MP);MO.rotation.set(0,0,0);MO.scale.setScalar(1);root.add(BAR);B.position.copy(BOUT);stand.scale.setScalar(.001);beads.set(0,true);eyes.shut=false;fr.position.x=0;for(const j of jugs)j.t=j.show=0;FU.p.value=0;},
  step(dt,t){
    const pre=G.st==='pour';for(const j of jugs){const wb=pre&&j.t<.05&&G.want&&!G.want.flOk&&j.key===G.want.fl?Math.abs(Math.sin(t*3.2))*.12:0;j.show=damp(j.show,pre?1:0,pre?6:8,dt);j.g.visible=j.show>.02;j.bl.visible=j.g.visible&&j.t<.3;const k=smooth(0,1,j.t),th=k*1.95;j.g.rotation.z=-th;const px=lerp(j.home.x,0,k),py=lerp(j.home.y,2.78,k),pz=lerp(j.home.z,MO.position.z,k);j.g.position.set(px-Math.sin(th)*.98*k,py+wb-Math.cos(th)*.98*k+Math.sin(k*PI)*.25,pz+(1-j.show)*3);}
    if(!pre)st.visible=false;
    door.rotation.y=-dop*1.95;
    // 주스 높이와 물결
    U.t.value=t;U.wv.value=wave;U.ic.value=damp(U.ic.value,G.st==='pour'?0:G.st==='freeze'?G.p:1,5,dt);const y=-H+lv*2*H;U.lv.value=y;const inM=G.st==='pour'||G.st==='freeze'||(G.st==='pull'&&popT<0);
    liq.visible=inM&&lv>.004&&G.st!=='pull';surf.visible=liq.visible&&lv<1.01;if(surf.visible){const w=Math.max(.02,halfW(-clamp(y,-H+.005,H-.02)));surf.scale.set(w*.97,D*.92*smooth(0,.12,lv),1);surf.position.y=Math.min(y,H-.02);surf.rotation.y=Math.sin(t*9)*wave*1.4;}
    MO.visible=MO.position.x>-5.6;MO.eyes.shut=G.st==='pull'&&pull>.35;
    // 막대와 얼음과자
    const show=G.st!=='pour'||stk>=0;BAR.visible=show;bar.visible=G.st!=='pour'&&!(G.st==='freeze'&&ph<2);
    if(inM){const w=MO.position,s=MO.scale.x,dr=G.st==='pour'?(stk<0?3:Math.pow(1-Math.min(1,stk),2)*2.4):0,up=G.st==='pull'?.24*Math.pow(pull,.8)+Math.sin(t*60)*.008*pull:0;BAR.position.set(w.x+(G.st==='pull'?Math.sin(t*47)*.012*pull:0),w.y+(MY+up+dr)*s,w.z);BAR.rotation.set(0,0,PI);BAR.scale.setScalar(s);
      if(G.st==='pull'){shell.scale.set(1-pull*.06,1+pull*.09,1-pull*.06);shell.position.y=MY+pull*.07;}else{shell.scale.setScalar(1);shell.position.y=MY;}}
    else{BAR.scale.setScalar(1);shell.scale.setScalar(1);}
    stand.visible=stand.scale.x>.01;if(G.st!=='pour'&&G.st!=='freeze'&&G.st!=='pull')stand.scale.setScalar(1);
    if(G.st==='freeze'&&ph===2&&!bar.tinted){bar.tinted=true;const d=lay.image.data;tint(bar.geometry,(i,x,yy)=>{const f=clamp((H-yy)/(2*H),0,1)*(LN-1),k=Math.min(LN-1,Math.round(f))*4;return col.setRGB(d[k]/255,d[k+1]/255,d[k+2]/255,THREE.SRGBColorSpace).lerp(ICY,.12);});}if(G.st==='pour')bar.tinted=false;
    FU.a.value=W/Hh;FU.p.value=damp(FU.p.value,G.st==='freeze'&&ph===1?G.p:0,G.st==='freeze'&&ph===1?12:2.2,dt);frost.visible=FU.p.value>.01;}};
const ICY=new THREE.Color('#ffffff');
