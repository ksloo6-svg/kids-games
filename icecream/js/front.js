// 가게 앞: 첫 화면(손님들이 손 흔들기)과 주문 장면
import * as K from './kit.js';
import {doll} from './guests.js';
import * as SV from './serve.js';
const {THREE,SND,scene,mesh,ball,mat,rbox,lathe,clay,tex,blobAt,V3,PI,TAU,clamp,lerp,rnd,smooth,damp,G,HK,cam,scr,$,TK,burst,tv}=K;
const root=new THREE.Group();scene.add(root);root.visible=false;const B=new THREE.Group();root.add(B);
// ---------- 진열대: 콘 두 개와 아이스바 ----------
const show=new THREE.Group();root.add(show);
{const wt=tex(128,128,g=>{g.fillStyle='#ecb26b';g.fillRect(0,0,128,128);g.strokeStyle='#c4823d';g.lineWidth=7;for(let i=-4;i<9;i++){g.beginPath();g.moveTo(i*32,0);g.lineTo(i*32+128,128);g.moveTo(i*32+128,0);g.lineTo(i*32,128);g.stroke();}},true);wt.repeat.set(4,2.4);
 const wm=new THREE.MeshStandardMaterial({map:wt,roughness:.65}),cone=(x,z,cs,t)=>{const g=new THREE.Group();g.position.set(x,0,z);g.scale.setScalar(.66);show.add(g);blobAt(0,0,1.7,g,.05);mesh(lathe([[0,0],[.42,0],[.46,.06],[.42,.34],[.3,.38],[0,.36]],40),clay('#8fd9c8',.35),0,.02,0,g);mesh(lathe([[.05,0],[.34,.86],[.36,.92],[.3,.92],[0,.8]],40),wm,0,.16,0,g);
  cs.forEach((c,i)=>{const m=clay(c,.55);ball(.37,m,0,1.2+i*.42,0,g,1,.92,1);for(let a=0;a<9;a++)ball(.1,m,Math.cos(a*.7)*.31,1.02+i*.42+.02*Math.sin(a*3),Math.sin(a*.7)*.31,g,1.2,.7,1.2);});const o=TK[t].make();o.position.set(.02,1.2+(cs.length-1)*.42+.42,.06);g.add(o);return g;};
 cone(-1.42,4.75,['#ff9dbd','#fff0c4'],4);cone(1.42,4.75,['#a6ecd0','#a86a45'],0);}
// ---------- 첫 화면 ----------
let trio=[],T=0,oT=0,said=false;
export function setTrio(list){for(const d of trio)if(!list.includes(d.kind))d.g.removeFromParent();const old=trio.map(d=>d.kind);trio=list.map((k,i)=>{const d=doll(k);scene.add(d.g);d.blob.visible=d.body.visible=true;d.g.scale.setScalar(i?.86:1);d.g.rotation.set(0,i===1?.28:i===2?-.28:0,0);d.wo=0;d.wt=0;d.mood=i?'idle':'wave';d.home=[0,-1.95,1.95][i];d.hz=[2.6,1.3,1.3][i];if(!old.includes(k)||old.indexOf(k)!==i){d.in=1;}return d;});}
const S={
  title:{text:'',down(x,y){let b=null,bd=90;for(const d of trio){const p=scr(tv.set(d.home,1.5,d.hz)),q=Math.hypot(p[0]-x,p[1]-y);if(q<bd){bd=q;b=d;}}if(b){b.boing(5);b.joy=1.2;SND.hello(HK.voice(b.kind));burst(new V3(b.home,2.6,b.hz+.7),4,['#ff7fae','#ff5c8f'],1.6,true);}},
    step(dt,t){trio.forEach((d,i)=>{d.in=Math.max(0,(d.in||0)-dt*1.7);const k=smooth(0,1,d.in);d.g.position.set(d.home+(i===2?1:i===1?-1:0)*k*3,(i?0:Math.sin(k*PI)*.6)+Math.abs(Math.sin(t*2.6+i*1.1))*.05,d.hz-(i?0:k*1.5));const c=G.ptr!==null?scr(tv.set(d.home,1.9,d.hz)):null;c?d.look((G.px-c[0])/innerWidth*1.6,-(G.py-c[1])/innerHeight*1.4):d.look(Math.sin(t*.7+i*2)*.28-(i===1?-.15:i===2?.15:0),Math.sin(t*.5+i)*.1);d.step(dt,t);});}},
  order:{text:'',enter(){oT=0;said=false;SV.toWorld();const D=SV.guest();D.mood='idle';D.g.position.set(4.4,0,2.6);D.g.rotation.y=-.5;$('order').classList.remove('on');},
    down(){if(said&&oT>1.6)HK.begin();else SV.guest().boing(3);},
    step(dt,t){oT+=dt;const D=SV.guest(),k=smooth(0,1,Math.min(1,oT/1.05));D.g.position.x=lerp(4.4,0,k);D.g.position.y=Math.abs(Math.sin(oT*9))*.24*(1-smooth(.85,1.05,oT));D.g.rotation.y=damp(D.g.rotation.y,oT>.95?0:-.5,8,dt);D.look(0,oT>1?.02:0);
      if(oT>1.05&&!said){said=true;D.mood='wave';D.boing(4);D.joy=1;SND.hello(HK.voice(D.kind));SND.pop();const e=$('order'),p=scr(tv.set(0,D.kind==='rabbit'?3.35:2.98,2.6));const side=innerHeight<520&&innerWidth>innerHeight;e.classList.toggle('side',side);e.style.left=(side?p[0]+225:clamp(p[0],140,innerWidth-140))+'px';e.style.top=(side?innerHeight*.72:Math.max(e.offsetHeight+58,p[1]))+'px';e.classList.add('on');}
      D.wo=said&&oT<2.6?.25+.3*Math.abs(Math.sin(oT*11)):0;if(oT>2.6)D.mood='idle';D.step(dt,t);if(said&&oT>4.6)HK.begin();}}};
const treat={B,box:{y0:0,y1:1,hw:1},ms:[],tops:[],hit(){return null;},aim(){return null;},jiggle(){},step(){},reset(){}};
const R={root,treat,S,order:['title','order'],tops:[0,1,2,3],look:[0,.6,2.6],away:false,
  cam:{title:{at:[0,1.72,2.4],w:5.3,h:7.4,el:.15,az:0},order:{at:[0,2.05,2.4],w:4.1,h:5.9,el:.13,az:0}},
  reset(){},step(){show.visible=G.st==='title';if(G.st!=='title'&&trio.length){for(const d of trio)if(d!==SV.guest())d.g.removeFromParent();trio=[];}},leave(){for(const d of trio)if(d!==SV.guest())d.g.removeFromParent();trio=[];}};
export default R;
