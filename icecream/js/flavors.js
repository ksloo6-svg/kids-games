// 맛 아홉 가지: 색과 재료 모양. 레벨(lv)이 되면 열린다. 컵·셰이크는 접시, 콘은 통, 아이스바는 주스로 쓴다
import {THREE,G,mat,mesh,ball,tex,rbox,clay,TK,makeDish,dishStep,near,newTop,scr,flyTo,SND,V3,PI,TAU,rnd,smooth,lerp,wc,tv,Hh,shapeG} from './kit.js';
const banT=tex(64,128,(g)=>{g.fillStyle='#ffd83d';g.fillRect(0,0,64,128);g.fillStyle='#ffe88a';g.fillRect(8,0,8,128);g.fillStyle='rgba(160,96,20,.5)';for(let i=0;i<9;i++){g.beginPath();g.ellipse(rnd(0,64),rnd(20,108),rnd(1,3),rnd(1,3),0,0,7);g.fill();}g.fillStyle='#7a5a1e';g.fillRect(0,0,64,7);g.fillRect(0,121,64,7);});
const banG=(()=>{const g=new THREE.TorusGeometry(.3,.095,14,28,2.1),p=g.attributes.position,uv=g.attributes.uv,v=new V3();for(let i=0;i<p.count;i++){const u=uv.getX(i),a=u*2.1,cx=Math.cos(a)*.3,cy=Math.sin(a)*.3,k=Math.pow(Math.sin(Math.min(1,Math.max(0,u*.94+.03))*PI),.42);v.set(p.getX(i)-cx,p.getY(i)-cy,p.getZ(i)).multiplyScalar(k);p.setXYZ(i,cx+v.x-.09,cy+v.y-.22,v.z);uv.setXY(i,uv.getY(i),u);}g.computeVertexNormals();g.rotateZ(-.5);return g;})();
const banM=new THREE.MeshStandardMaterial({map:banT,roughness:.4}),melM=mat('#8fdc78',{roughness:.3}),melL=mat('#c9f2a8',{roughness:.45}),choM=mat('#6a3319',{roughness:.22}),oraM=mat('#ff9a26',{roughness:.38}),leaf=clay('#4fbf67',.45),petM=clay('#fffaf0',.5),yolk=clay('#ffc93a',.4),iceM=mat('#6fd0ff',{roughness:.06,emissive:'#2f9be0',emissiveIntensity:.18});
const choG=rbox(.3,.13,.22,.03,2),choN=rbox(.11,.05,.15,.02,2),iceG=rbox(.25,.25,.25,.05,3);
const leafG=(()=>{const s=new THREE.Shape();s.moveTo(0,-.17);s.bezierCurveTo(.15,-.08,.13,.1,0,.19);s.bezierCurveTo(-.13,.1,-.15,-.08,0,-.17);return shapeG(s,.012,.018);})();
const grp=f=>()=>{const g=new THREE.Group();f(g);return g;};
// c 크림 색, d 진한 색, j 주스 색, sp 초코 알갱이
export const FLV={
  straw:{name:'딸기',lv:1,c:'#ff9dbd',d:'#ef2f5c',j:'#ff3f74',r:.17,make:TK[0].make},
  choco:{name:'초코',lv:1,c:'#a86a45',d:'#6a3319',j:'#7a4326',r:.16,make:grp(g=>{mesh(choG,choM,0,0,0,g);for(const x of[-.07,.07])mesh(choN,choM,x,.075,0,g);})},
  vanilla:{name:'바닐라',lv:1,c:'#fff0c4',d:'#ffd76a',j:'#fff3dc',r:.17,make:grp(g=>{for(let i=0;i<5;i++){const a=i*TAU/5;ball(.1,petM,Math.cos(a)*.11,0,Math.sin(a)*.11,g,1,.5,1);}ball(.065,yolk,0,.045,0,g,1,.8,1);})},
  banana:{name:'바나나',lv:2,c:'#ffe27a',d:'#ffd23d',j:'#ffd94a',r:.19,ds:.9,make:grp(g=>mesh(banG,banM,0,0,0,g))},
  mint:{name:'민트',lv:3,c:'#a6ecd0',d:'#4fc9a0',j:'#4fd9b0',sp:.85,r:.17,make:grp(g=>{for(let i=0;i<3;i++){const q=new THREE.Group();q.rotation.y=i*TAU/3+.5;g.add(q);const m=mesh(leafG,leaf,0,.03,.1,q);m.rotation.x=PI/2-.45;}})},
  soda:{name:'소다',lv:4,c:'#9adcff',d:'#3cbcff',j:'#3cbcff',r:.15,make:grp(g=>{const m=mesh(iceG,iceM,0,0,0,g);m.rotation.set(.3,.5,.2);})},
  blue:{name:'블루베리',lv:6,c:'#a88cf0',d:'#5b4fd0',j:'#7a5be8',r:.13,ds:1.05,make:TK[1].make},
  melon:{name:'메론',lv:7,c:'#a5e690',d:'#7fd267',j:'#8fe070',r:.17,make:grp(g=>{ball(.165,melM,0,0,0,g);for(let i=0;i<4;i++){const t=mesh(new THREE.TorusGeometry(.163,.009,6,24),melL,0,0,0,g);t.rotation.y=i*PI/4;}const s=mesh(new THREE.CylinderGeometry(.012,.018,.07,8),melL,0,.19,0,g);s.rotation.z=.3;})},
  orange:{name:'오렌지',lv:9,c:'#ffb866',d:'#ff9a26',j:'#ffa01c',r:.17,make:grp(g=>{ball(.165,oraM,0,0,0,g,1,.94,1);const l=mesh(leafG,leaf,.07,.17,0,g);l.scale.setScalar(.5);l.rotation.set(PI/2,0,-1);})}};
export const FK=Object.keys(FLV);
for(const k of FK){const f=FLV[k];f.key=k;f.C=new THREE.Color(f.c);f.D=new THREE.Color(f.d);}
export const unlocked=lv=>FK.filter(k=>FLV[k].lv<=lv);
// 주문한 맛이 꼭 들어가게 n가지를 고른다 (r은 0~1을 돌려주는 함수)
export function offer(n,fl,lv,r){const all=unlocked(Math.max(lv,n>4?3:2)),a=all.filter(k=>k!==fl);for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}const s=a.slice(0,n-1);s.splice(Math.floor(r()*n),0,fl);return s;}
// 재료 접시 다섯 개. drop(맛, 물건)이 불리면 하나 넣은 것
export function fruitRow(root,z,goal,drop,y=.05){
  const cache={};let list=[];const homes=[0,1,2,3,4].map(i=>new V3(-1.76+i*.88,y,z));
  function send(h,end){const t=goal(h.k);flyTo(h.o,t,()=>drop(h.k,h.o),.9,2.6);if(end)end();}
  return {get list(){return list;},
    use(keys){for(const k in cache){cache[k].show=0;cache[k].g.visible=cache[k].bl.visible=false;}
      list=keys.map((k,i)=>{const d=cache[k]||(cache[k]=makeDish(FLV[k],i,homes[i].clone(),[[-.13,.23,.06,.4],[.14,.23,.05,2],[0,.42,-.03,1.2]],root));d.home.copy(homes[i]);d.g.position.copy(d.home);d.bl.position.set(d.home.x,.075,d.home.z);d.show=0;return d;});},
    down(x,y){const d=near(list,x,y,.13,60);if(d){G.hold=newTop(d);SND.pick();}},
    up(x,y,ok){const h=G.hold;G.hold=null;if(!h||h.kind!=='topping')return false;const dy=scr(wc.copy(h.dish.home))[1]-y;if(ok()&&(dy>70||G.moved<24)){send(h);return true;}flyTo(h.o,h.dish.home.clone().add(new V3(0,.35,0)));return false;},
    demo(a,k){const d=list.find(d=>d.k.key===(G.want&&!G.want.flOk?G.want.fl:''))||list[a.i||0],h=scr(wc.copy(d.home).setY(d.home.y+.35)),t=scr(tv.copy(goal(d.k,true)));if(k>.13&&!a.got){a.got=true;SND.pick();G.hold=newTop(d);}
      const m=smooth(.18,.62,k);a.x=lerp(h[0],t[0],m);a.y=lerp(h[1],t[1],m)-Math.sin(m*PI)*Hh*.02;G.px=a.x;G.py=a.y;a.on=k>.1&&k<.74;if(k>.74&&G.hold){const q=G.hold;G.hold=null;send(q);}},
    step(dt,on){dishStep(list,on,dt);},
    hideAll(){for(const d of list){d.show=0;d.g.visible=d.bl.visible=false;}}};
}
