// 셰이크: 재료 세 개 퐁당 → 꾹 눌러 갈기 → 기울여 따르기 → 휘핑크림 → 가루 톡톡 → 우산과 사탕 꽂기 → 손님
import {THREE,SND,scene,mat,solid,rbox,mesh,ball,tex,lathe,clay,glassPair,blobAt,V3,PI,TAU,clamp,lerp,rnd,smooth,damp,PINK,CREAM,MINT,YEL,METAL,DARK,noiT,face,beadRow,puff,spawn,mist,burst,G,BOUT,DECO,CP,flyOut,go,Paint,creamMat,softServe,cam,scr,tv,wc,buzz,HK} from './kit.js';
import {FLV,offer,fruitRow} from './flavors.js';
import {duster} from './deco.js';
const root=new THREE.Group();scene.add(root);root.visible=false;
const FROG=clay('#8fdc6c',.36),FD=clay('#6cc24e',.4),BELLY=clay('#f3fbd8',.45);
// ---------- 개구리 믹서 ----------
const M=new THREE.Group();root.add(M);const BZ=-.2;
{blobAt(0,BZ,4.2,M);const b=new THREE.Group();b.position.z=BZ;M.add(b);M.b=b;
 mesh(rbox(2.5,1.3,1.9,.5,6),FROG,0,.7,0,b);ball(.82,BELLY,0,.5,.72,b,1.02,.62,.32);
 for(const s of[-1,1]){ball(.36,FROG,s*.7,1.34,.55,b);const f=ball(.34,FD,s*.86,.12,.86,b,1.25,.42,1);for(const t of[-1,0,1])ball(.1,FD,s*.86+t*.2,.09,1.18,b,1,.8,1.1);const a=mesh(new THREE.CapsuleGeometry(.14,.5,6,16),FD,s*1.28,.55,.25,b);a.rotation.z=s*.35;}
 mesh(lathe([[0,0],[.98,0],[1.02,.06],[.98,.2],[.9,.24],[0,.24]],56),MINT,0,1.3,-.05,b);}
const FC=new THREE.Group();FC.position.set(0,.98,.92);M.b.add(FC);
const eyes=face(FC,{x:.7,y:.4,z:-.03,r:.17,cheek:.93,cy:-.08,cz:-.1,mouth:false});
{const m=mesh(new THREE.TorusGeometry(.34,.032,10,32,PI*.72),mat('#3f7a2c',{roughness:.5}),0,.16,.03,FC);m.rotation.z=PI+PI*.14;}
const btn=mesh(new THREE.CylinderGeometry(.235,.255,.16,36),clay('#ff6fa3',.26),0,.46,1.02,M.b);btn.rotation.x=PI/2;mesh(new THREE.CylinderGeometry(.31,.32,.06,36),clay('#ffffff',.35),0,.46,.96,M.b).rotation.x=PI/2;
// ---------- 유리통 ----------
const J=new THREE.Group();root.add(J);const JH=2.0,RT=.98,RB=.7,JHOME=new V3(0,1.53,BZ-.05);
const ri=y=>lerp(RB-.05,RT-.06,Math.pow(clamp(y/JH,0,1),.8));
{const o=[[0,0],[RB-.05,0],[RB,.05]];for(let i=1;i<=12;i++)o.push([ri(i/12*JH)+.055,i/12*JH]);o.push([RT+.03,JH+.03]);glassPair(lathe(o,56),'#effcff',.07,.62,J,24);
 const h=mesh(new THREE.TorusGeometry(.5,.085,12,28,PI*1.05),clay('#ff9cc0',.3),-RT+.1,1.12,0,J);h.rotation.z=PI*.5-.06;
 const rm=mesh(new THREE.TorusGeometry(RT,.045,12,64),clay('#ff9cc0',.3),0,JH,0,J);rm.rotation.x=PI/2;const sp=ball(.17,clay('#ff9cc0',.3),RT+.04,JH-.01,0,J,1.1,.35,1);
 mesh(lathe([[0,0],[.12,.0],[.16,.06],[.05,.12],[0,.13]],20),METAL,0,.03,0,J);}
const blade=new THREE.Group();blade.position.y=.16;J.add(blade);for(let i=0;i<4;i++){const q=mesh(rbox(.42,.03,.1,.014),METAL,Math.cos(i*PI/2)*.2,.02,Math.sin(i*PI/2)*.2,blade);q.rotation.set(.35,-i*PI/2,0);}
const LID=new THREE.Group();J.add(LID);mesh(lathe([[0,.32],[.2,.3],[.26,.2],[.9,.16],[1.06,.1],[1.07,-.04],[.9,-.08],[0,-.08]].reverse(),56),clay('#ff9cc0',.3),0,0,0,LID);ball(.17,YEL,0,.4,0,LID);
const beads=beadRow(9,i=>{const a=(i-4)*.17;return [Math.sin(a)*1.03,1.42,Math.cos(a)*1.03-.05];},M.b,.07);
// ---------- 출렁이는 셰이크: 세상 높이로 잘라서 기울여도 수평이다 ----------
const tint3=new THREE.Color(),hsl={};
const mkU=()=>({lv:{value:0},pr:{value:0},an:{value:0},wv:{value:0},tt:{value:0},c0:{value:new THREE.Color()},c1:{value:new THREE.Color()},c2:{value:new THREE.Color()},mk:{value:new THREE.Color('#fffaf0')},fi:{value:new THREE.Color()},tN:{value:noiT}});
function liqMat(U,surf){const m=new THREE.MeshStandardMaterial({roughness:.28,side:surf?THREE.FrontSide:THREE.DoubleSide,envMapIntensity:.9});m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
  s.vertexShader='varying vec3 vP;varying vec3 vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;vW=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader='varying vec3 vP;varying vec3 vW;uniform float lv,pr,an,wv,tt;uniform vec3 c0,c1,c2,mk,fi;uniform sampler2D tN;\n'+s.fragmentShader
   .replace('#include <clipping_planes_fragment>',surf?'':'if(vW.y>lv+wv*sin(vW.x*6.+tt*9.)*.5+wv*.5*sin(vW.z*8.-tt*7.))discard;')
   .replace('#include <color_fragment>',`{float a=atan(vP.z,vP.x)/6.28318,r=length(vP.xz);float n=texture2D(tN,vec2(a*2.+an*.32,vP.y*.3+r*.4)).b,n2=texture2D(tN,vec2(a*5.+an*.8,vP.y*.8-r)).b;
     float k=fract(a+an*.159+vP.y*.3${surf?'+r*1.1':''}+(n-.5)*.55)*4.,e=.3;vec3 b=mix(mk,c0,smoothstep(1.-e,1.+e,k));b=mix(b,c1,smoothstep(2.-e,2.+e,k));b=mix(b,c2,smoothstep(3.-e,3.+e,k));b=mix(b,mk,smoothstep(4.-e,4.,k));
     float st=smoothstep(.0,.14,pr)*(1.-smoothstep(.5,.98,pr));diffuseColor.rgb=mix(mix(mk,fi,smoothstep(.1,.85,pr)),b,st*.88);diffuseColor.rgb*=.95+.12*n2;}`)
   .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+(surf?'':'if(!gl_FrontFacing){normal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.),.14);}'))
   .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*.16;');};m.customProgramCacheKey=()=>'shake'+(surf?1:0);return m;}
const UJ=mkU(),UG=mkU();
const jl=new THREE.Mesh(lathe([[0,.05],...Array.from({length:14},(_,i)=>[ri(i/13*JH)-.01,.05+i/13*(JH-.05)]),[0,JH]],56),liqMat(UJ,false));J.add(jl);
const VG=new THREE.CircleGeometry(1,64,0,TAU);const vg=(()=>{const P=[],I=[],R=18,N=56;for(let j=0;j<=R;j++)for(let i=0;i<N;i++){const a=i/N*TAU;P.push(Math.cos(a)*j/R,0,Math.sin(a)*j/R);}for(let j=0;j<R;j++)for(let i=0;i<N;i++){const a=j*N+i,b=j*N+(i+1)%N;I.push(a,b,a+N,b,b+N,a+N);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g;})();VG.dispose();
const js=new THREE.Mesh(vg,liqMat(UJ,true));J.add(js);js.frustumCulled=false;
function vortex(d,t,w){const p=vg.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),r=Math.hypot(x,z),a=Math.atan2(z,x);p.setY(i,-d*Math.exp(-r*r*7)+d*.16*r*r+Math.sin(a*3-t*13)*.03*d*r+w*Math.sin(x*6+t*9)*.5);}p.needsUpdate=true;vg.computeVertexNormals();}
// 통 안을 점으로 채워 두고, 기울기마다 물 높이를 센다
const PT=[];while(PT.length<700){const y=rnd(.05,JH),x=rnd(-RT,RT),z=rnd(-RT,RT);if(Math.hypot(x,z)<ri(y))PT.push([x,y]);}const HB=new Float32Array(700);
function level(f,th){const s=Math.sin(th),c=Math.cos(th);for(let i=0;i<700;i++)HB[i]=PT[i][1]*c-PT[i][0]*s;HB.sort();const k=clamp(f,0,1)*699,i=k|0;return i>698?HB[699]:lerp(HB[i],HB[i+1],k-i);}
function below(h,th){const s=Math.sin(th),c=Math.cos(th);let n=0;for(let i=0;i<700;i++)if(PT[i][1]*c-PT[i][0]*s<h)n++;return n/700;}
const fl=[];// 떠 있는 재료
// ---------- 유리컵 ----------
const B=new THREE.Group();root.add(B);const gi=y=>y<.42?lerp(.05,.24,(y-.34)/.08):y<.9?lerp(.24,.37,(y-.42)/.48):lerp(.37,.47,(y-.9)/.55),GL0=.36,GL1=1.42;
glassPair(lathe([[0,0],[.42,0],[.45,.04],[.4,.08],[.16,.15],[.13,.24],[.2,.33],[.29,.42],[.42,.9],[.52,1.46],[.55,1.5]],56),'#f2fbff',.08,.62,B,24);blobAt(0,0,1.5,B,.012);
{const r=mesh(new THREE.TorusGeometry(.535,.022,10,56),clay('#ffffff',.3),0,1.5,0,B);r.rotation.x=PI/2;const h=mesh(new THREE.TorusGeometry(.135,.05,10,32),PINK,0,.24,0,B);h.rotation.x=PI/2;}
const gl=new THREE.Mesh(lathe([[0,.34],[.24,.42],[.37,.9],[.47,1.44],[0,1.44]],48),liqMat(UG,false));B.add(gl);
const wm=creamMat({m:{roughness:.5},glow:.14}),SS=softServe({mat:wm,turns:3.05,R0:.3,r0:.2,y0:1.5,high:.56,M:330});B.add(SS.mesh,SS.cap);
const straw=(()=>{const t=tex(64,256,g=>{g.fillStyle='#fff';g.fillRect(0,0,64,256);g.fillStyle='#ff6fa3';for(let i=-1;i<9;i++){g.beginPath();g.moveTo(0,i*36);g.lineTo(64,i*36+36);g.lineTo(64,i*36+54);g.lineTo(0,i*36+18);g.fill();}});const g=new THREE.Group();mesh(new THREE.CylinderGeometry(.052,.052,1.35,18,1,true),new THREE.MeshStandardMaterial({map:t,roughness:.35,side:THREE.DoubleSide}),0,.67,0,g);g.rotation.z=-.3;g.rotation.x=-.16;B.add(g);return g;})();
const treat=new Paint(B,{y0:1.5,y1:2.15,hw:.45});treat.ms=[SS.mesh];
// 휘핑크림 통
const CAN=new THREE.Group();root.add(CAN);{const st=tex(256,128,g=>{g.fillStyle='#ff9cc0';g.fillRect(0,0,256,128);g.fillStyle='#fff6f9';for(let i=0;i<4;i++){g.beginPath();g.arc(32+i*64,64,17,0,7);g.fill();}});
 mesh(lathe([[.0,.42],[.2,.42],[.34,.52],[.36,.6],[.36,1.5],[.3,1.6],[0,1.62]],44),new THREE.MeshStandardMaterial({map:st,roughness:.3}),0,0,0,CAN);mesh(lathe([[.05,0],[.085,.0],[.13,.24],[.16,.3],[.16,.44],[0,.44]],28),CREAM,0,0,0,CAN);}
const st=new THREE.Mesh(new THREE.CylinderGeometry(.075,.1,1,18,1,true),new THREE.MeshStandardMaterial({roughness:.25,emissiveIntensity:.16}));st.visible=false;st.castShadow=true;root.add(st);
// ---------- 진행 ----------
const GP=new V3(.95,.02,1.5),SPT=new V3(GP.x-.1,2.95,GP.z),from=new V3();
let used=0,fr=[],f=.4,ft=.4,pw=0,hold=0,lid=0,ph=0,th=0,gv=0,wh=0,wv=0,sw=0,cs=0,out=0,jk=0;
const DU=duster(root,treat);
const row=fruitRow(root,3.0,(k,peek)=>{if(!peek)used++;return new V3(0,JHOME.y+JH+.45,BZ);},(k,o)=>{
  o.removeFromParent();if(fr.length>2)return;fr.push(k);if(!G.auto)HK.wish('fl',k.key);ft+=.075;const n=fr.length;UJ['c'+(n-1)].value.copy(k.D);
  for(let i=0;i<3;i++){const q=k.make();J.add(q);const a=n*2.1+i*2.09;fl.push({o:q,a,r:.3+.13*((n+i)%3),y:JH+.3+i*.28,v:-1.5,w:rnd(0,6),k,in:false,s:1.15});}
  {const F=UJ.fi.value.setRGB(0,0,0),w=[.5,.3,.2];let W=0;fr.forEach((q,i)=>{F.add(tint3.copy(q.C).multiplyScalar(w[i]));W+=w[i];});F.multiplyScalar(1/W);F.getHSL(hsl);if(hsl.s>.08)F.setHSL(hsl.h,Math.max(hsl.s,.72),clamp(hsl.l,.62,.76));} // 섞어도 탁해지지 않게 색을 살린다
  UG.fi.value.copy(UJ.fi.value);SND.pick();});
const S={
  fruit:{text:'재료를 세 개 넣어요',demoText:'이렇게 퐁당 넣어요!',demoT:2.4,demos:3,ready:()=>used<3,down(x,y){if(used<3)row.down(x,y);},up(x,y){if(row.up(x,y,()=>used<3))G.did=true;},demo:(a,k)=>{a.i=[0,2,1,3,4][used%5];row.demo(a,k);},
    step(dt){if(fr.length>2&&fl.every(q=>q.in)){G.settle+=dt;if(G.settle>.7)go('blend');}}},
  blend:{text:'꾹 눌러서 윙윙 갈아요',press(){return lid>.98&&G.p<1?scr(M.b.localToWorld(wc.set(0,.46,1.1))):null;},prog:()=>lid>.98?G.p:null,demoText:'이렇게 꾹 눌러요!',wait:1.5,demoT:2.3,ready:()=>lid>.98&&!G.did&&G.p<1,enter(){G.p=0;G.settle=0;beads.set(0,true);},down(){hold=.45;G.did=true;},
    demo(a,k){[a.x,a.y]=scr(M.b.localToWorld(wc.set(0,.46,1.1)));a.on=k>.14&&k<.84;},
    step(dt,t){if(lid<1){const o=lid;lid=Math.min(1,lid+dt*2.4);if(o<1&&lid>=1){SND.thud();buzz(15);jk=1;}}hold-=dt;
      const on=lid>=1&&G.p<1&&(G.ptr!==null||hold>0||(G.auto&&G.auto.on));if(on&&pw<.2&&!sw){sw=1;SND.tone(420,.12,.06);buzz(12);}if(!on)sw=0;pw=damp(pw,on?1:0,on?6:3.2,dt);
      G.p=Math.min(1,G.p+dt*pw*.4);beads.set(G.p);G.shake=pw*.006;btn.position.z=1.02-(on?.07:0);
      if(Math.random()<dt*22*pw){const a=rnd(0,TAU);puff(J.position.x+Math.cos(a)*.7,J.position.y+level(f,0)+.05,J.position.z+Math.sin(a)*.7,.7,fr[rnd(0,3)|0].C,.9);}if(Math.random()<dt*16*pw)SND.grain(rnd(700,2600),3,.16*pw*(1.2-G.p),.04);
      if(G.p>=1){G.settle+=dt;if(G.settle>.55){SND.ding();buzz([20,30,40]);burst(new V3(0,3.4,.8),22,['#ffd84d','#ffffff','#ff9fc0'],2.8);go('pour');}}}},
  pour:{text:'꾹 누르면 쪼르륵 따라요',press(){return ph===1?scr(wc.set(GP.x-1.2,2.2,GP.z+.6)):null;},prog:()=>ph===1?gv:null,demoText:'이렇게 꾹 눌러요!',wait:1.7,demoT:2.3,ready:()=>ph===1&&!G.did,enter(){ph=0;out=0;G.settle=0;th=0;gv=0;SND.pop();},down(){hold=.4;G.did=true;},
    demo(a,k){[a.x,a.y]=scr(wc.set(GP.x-1.2,2.2,GP.z+.6));a.on=k>.14&&k<.84;},
    step(dt,t){G.settle+=dt;hold-=dt;B.position.set(lerp(4.6,GP.x,smooth(.1,.75,G.settle)),GP.y,GP.z);
      if(ph===0){if(G.settle>1){ph=1;G.idle=0;}}
      if(ph===1){const on=G.ptr!==null||hold>0||(G.auto&&G.auto.on);const lim=f<.05?2.2:2.05;th=on?Math.min(lim,th+dt*(th<.55?1.6:.62)):damp(th,Math.min(th,.42),2.4,dt);
        const s=-RT*Math.sin(th)+JH*Math.cos(th)-.03,h=level(f,th);let flow=0;if(h>s){const nf=Math.min(f,below(s,th));flow=clamp((f-nf)/dt*2.6,0,1);f=Math.max(nf,f-dt*.6);wv=damp(wv,.03,6,dt);}
        if(on&&th>1.95&&f<.09){flow=.4;f=Math.max(0,f-dt*.12);}
        out=damp(out,flow>.02?1:0,flow>.02?14:9,dt);gv=clamp((ft-f)/ft,0,1);
        if(f<=.004||gv>.995){f=0;gv=1;ph=2;G.settle=2;SND.chime(3);}}
      if(ph===2){out=damp(out,0,12,dt);th=damp(th,0,4,dt);if((G.w2=(G.w2||0)+dt)>.75){G.w2=0;go('whip');}}
      const y=B.position.y+lerp(GL0,GL1,Math.pow(gv,.8));st.visible=out>.05;if(st.visible){const x=SPT.x+.1,yt=SPT.y-.02,L=Math.max(.05,yt-y);st.position.set(x+Math.sin(t*20)*.008,y+L/2,SPT.z);const w=out*(1+Math.sin(t*30)*.1);st.scale.set(w,L,w);st.material.color.copy(UJ.fi.value);st.material.emissive.copy(UJ.fi.value);if(Math.random()<dt*14)puff(x+rnd(-.12,.12),y+.04,SPT.z+rnd(-.05,.1),.7,UJ.fi.value,1.1);}
      SND.loop('pour',out*.2,420+gv*620+Math.sin(t*15)*80);}},
  whip:{text:'꾹 눌러 크림을 짜요',press(){return G.settle>.6&&wh<1&&!G.fly?scr(wc.set(GP.x,B.position.y+.9,GP.z+.5)):null;},prog:()=>wh<1&&G.settle>.6?wh:null,demoText:'이렇게 꾹 눌러요!',wait:1.3,demoT:2.0,ready:()=>!G.did&&wh<1&&!G.fly,enter(){wh=0;G.settle=0;straw.t=-1;st.visible=false;SND.loop('pour',0);SS.colors([W1,W2,W1]);},down(){hold=.35;G.did=true;},
    demo(a,k){[a.x,a.y]=scr(wc.set(GP.x,B.position.y+.9,GP.z+.5));a.on=k>.14&&k<.8;},
    step(dt,t){G.settle+=dt;hold-=dt;const rd=G.settle>.6&&wh<1,on=rd&&(G.ptr!==null||hold>0||(G.auto&&G.auto.on));cs=damp(cs,on?1:0,9,dt);if(rd)wh=Math.min(1,wh+dt*cs*.56);SS.grow(wh);SS.tip(wh,wc);
      const a=smooth(0,.6,G.settle)*(1-smooth(0,.4,straw.t>=0?straw.t*2:0));CAN.visible=a>.01;CAN.position.set(GP.x+wc.x,GP.y+wc.y+.05+(1-a)*4,GP.z+wc.z);CAN.rotation.z=Math.sin(t*24)*.03*cs;CAN.scale.set(1-cs*.04,1+cs*.03,1-cs*.04);SND.loop('cream',cs*(wh<1?.5:0),700+wh*300);if(Math.random()<dt*5*cs)SND.squish(.4);
      if(wh>=1&&!G.fly){const o=straw.t;straw.t=Math.min(1,(o<0?0:o)+dt*2);if(o<.75&&straw.t>=.75){SND.plop();buzz(20);G.jv+=1.6;}if(straw.t>=1&&(G.w2=(G.w2||0)+dt)>.45){G.w2=0;from.copy(B.position);flyOut(dt,from,'dust');}}
      else if(G.fly)flyOut(dt,from,'dust');}},
  dust:DU.S,...DECO,top:{...DECO.top,text:'쏙쏙 꽂아 꾸며요',demoText:'이렇게 쏙 꽂아요!'}};
const W1=new THREE.Color('#fffdf8'),W2=new THREE.Color('#fff4ea');straw.t=-1;
export default {root,M:[M],treat,S,order:['fruit','blend','pour','whip','dust','top','done'],tops:[12,13,4,14],
  setup(o){row.use(o.flavors||offer(5,o.fl||'straw',o.lv||9,Math.random));},nb:()=>6,bite(i){if(i>2){gv=Math.max(0,1-(i-2)/3);if(i===5)gv=0;SND.gulp();return {gulp:true,y:1};}return {b:[[[.2,2.12,.15,.36]],[[-.22,1.85,.2,.42]],[[0,1.62,.1,.75]]][i],c:W1};},look:[0,1.8,.8],
  cam:{fruit:{at:[0,2.1,1.2],w:4.6,h:6.5,el:.2,sh:0},blend:{at:[0,2.05,0],w:4.1,h:5.9,el:.2,sh:.1},pour:{at:[-.05,2.0,1.5],w:4.3,h:5.9,el:.17,sh:.05},whip:{at:[GP.x-.1,1.75,1.5],w:3.7,h:5.2,el:.2,sh:.05},dust:{...CP.syrup,at:[0,1.72,4.1],w:3.45,h:6.3},top:{...CP.top,at:[0,1.62,4.1],w:3.45,h:6}},
  reset(){DU.reset();used=0;fr=[];f=ft=.4;pw=hold=lid=ph=th=gv=wh=wv=cs=out=jk=0;G.p=0;G.settle=0;G.w2=0;for(const q of fl)J.remove(q.o);fl.length=0;UJ.pr.value=0;UJ.fi.value.set('#fffaf0');UG.pr.value=1;beads.set(0,true);SS.grow(0);straw.t=-1;row.hideAll();B.position.set(5,.02,1.5);J.position.copy(JHOME);J.rotation.z=0;st.visible=false;CAN.visible=false;eyes.shut=false;btn.position.z=1.02;},
  step(dt,t){const S0=G.st;DU.step(dt);row.step(dt,S0==='fruit');
    if(S0!=='pour'||ph===0)f=damp(f,S0==='blend'?ft+(ft>=.6?0:0)+pw*.02:S0==='fruit'?ft:f,6,dt);if(S0==='blend'&&G.p>.3&&ft<.7)ft=Math.min(.7,ft+dt*.05);if(S0!=='blend'){pw=damp(pw,0,5,dt);}
    // 통의 자리
    const pk=S0==='pour'?(ph===2?1-smooth(.25,.7,G.w2):smooth(.05,.95,G.settle)):0;const s=Math.sin(th),c=Math.cos(th);J.rotation.z=-th;
    const px=SPT.x-(RT*c+JH*s),py=SPT.y-(-RT*s+JH*c);jk=damp(jk,0,6,dt);J.position.set(lerp(JHOME.x+M.position.x,px,pk)+Math.sin(t*61)*.012*pw,lerp(JHOME.y,py,pk)+Math.sin(pk*PI)*.35-jk*.03+Math.abs(Math.sin(t*47))*.01*pw,lerp(JHOME.z,SPT.z,pk));J.visible=M.visible||S0==='pour';
    M.b.scale.set(1+pw*.02*Math.sin(t*40),1-jk*.04,1);eyes.dx=Math.sin(t*38)*.02*pw;eyes.shut=S0==='pour'&&gv>.98;
    // 뚜껑
    if(S0==='pour'||S0==='whip')lid=Math.max(-1,lid-dt*2.2);const L=S0==='blend'?lid:S0==='pour'?lid:0;LID.visible=(S0==='blend'&&lid>0)||(S0==='pour'&&lid>-.4)||!['fruit','blend','pour','whip'].includes(S0);{const k=S0==='blend'||S0==='pour'?1-clamp(L,0,1):0;LID.position.set(S0==='pour'?-k*1.6:0,JH+.05+(S0==='blend'?k*k*2.4:k*2.2)+Math.abs(Math.sin(t*53))*.03*pw,0);LID.rotation.z=S0==='pour'?k*1.2:0;LID.scale.setScalar(S0==='pour'?1-smooth(.5,1,k)*.98:1);}
    // 셰이크
    wv=damp(wv,0,1.5,dt);const h=level(f,th);UJ.an.value+=dt*pw*11;UJ.pr.value=S0==='fruit'?damp(UJ.pr.value,fr.length*.02,3,dt):S0==='blend'?G.p:1;UJ.tt.value=UG.tt.value=t;UJ.wv.value=wv;UJ.lv.value=J.position.y+h-(th<.02?.03:0);jl.visible=f>.004;
    js.visible=th<.02&&f>.004;if(js.visible){js.position.y=h;const r=ri(h)-.012;js.scale.set(r,1,r);vortex(pw*.62,t,wv);}
    blade.rotation.y+=dt*pw*40;SND.loop('whirr',pw*.07,64+pw*92+G.p*22);SND.loop('motor',pw*.2,190);
    for(const q of fl){const y=h-.02;if(!q.in){q.v-=dt*13;q.y+=q.v*dt;if(q.y<y){q.in=true;q.v*=.35;SND.plop();buzz(12);wv=.05;const w=J.localToWorld(wc.set(Math.cos(q.a)*q.r,y,Math.sin(q.a)*q.r));for(let i=0;i<8;i++)puff(w.x,w.y+.05,w.z,1.7,i%2?UJ.mk.value:q.k.C,1.5);}}
      else{q.v+=((y-pw*.45*Math.exp(-q.r*q.r*6)-q.y)*60-q.v*6)*dt;q.y+=q.v*dt;q.a+=dt*(.15+pw*9);q.r=damp(q.r,pw>.3?.22+.16*Math.sin(q.w+t*3):.42,1.6,dt);if(S0==='blend')q.s=1.15*(1-smooth(.12,.62,G.p+(q.w%1)*.12));}
      q.o.visible=q.s>.04&&S0!=='pour';q.o.scale.setScalar(Math.max(.01,q.s));q.o.position.set(Math.cos(q.a)*q.r,q.y,Math.sin(q.a)*q.r);q.o.rotation.set(Math.sin(t*1.7+q.w)*.3+q.w,q.a+q.w,Math.cos(t*1.4+q.w)*.3);}
    // 컵
    B.visible=S0!=='fruit'&&S0!=='blend';
    gl.visible=gv>.004;UG.lv.value=B.position.y+lerp(GL0,GL1,Math.pow(gv,.8));UG.wv.value=S0==='pour'?.02*out:0;if(S0==='dust'||S0==='top')UG.lv.value=B.position.y+GL1+.05;else if(S0==='done')UG.lv.value=damp(UG.lv.value,B.position.y+(gv>=1?GL1+.05:lerp(GL0,GL1,Math.pow(gv,.8))),9,dt);
    straw.visible=straw.t>=0;if(straw.visible){const e=smooth(0,.75,straw.t);straw.position.set(.1,1.42+(1-e*e)*2.4,-.14);}
    if(S0!=='whip'){CAN.visible=false;SND.loop('cream',0);}}};
