// 메뉴마다 다른 꾸미기: 컵=스프링클 통 흔들기, 콘=초코에 퐁당, 아이스바=초코 펜, 셰이크=가루 톡톡. (빙수는 kit.js의 시럽)
import {THREE,SND,scene,mesh,ball,mat,lathe,clay,tex,blobAt,starG,heartG,V3,PI,TAU,clamp,lerp,rnd,smooth,damp,CREAM,YEL,G,W,scr,loc,puff,mist,burst,buzz,tv,tm,ts,wc,wn,qd,up3,okBtn,cam,near,shapeG,HK,DECO,decoMove,ARR} from './kit.js';
const COL=['#ff5c93','#ffd23e','#4fc3f7','#7ddc6a','#b98cff','#ffffff','#ff9a3d'].map(c=>new THREE.Color(c));

// ---------- 스프링클: 통에서 떨어져 음식 겉에 붙는다 ----------
const rodG=new THREE.CapsuleGeometry(.017,.062,2,7),miniS=(()=>{const s=new THREE.Shape();for(let i=0;i<10;i++){const r=i%2?.026:.055,a=PI/2+i*PI/5;i?s.lineTo(Math.cos(a)*r,Math.sin(a)*r):s.moveTo(Math.cos(a)*r,Math.sin(a)*r);}s.closePath();const g=new THREE.ExtrudeGeometry(s,{depth:.018,bevelEnabled:true,bevelThickness:.008,bevelSize:.008,bevelSegments:1});g.center();return g;})(),chipG=lathe([[0,0],[.042,.006],[.036,.034],[.012,.062],[0,.072]],10);
const KIND=[{geo:rodG,cols:COL,m:.35,flat:1},{geo:miniS,cols:[COL[1],COL[5],COL[0],COL[2]],m:.3,flat:0},{geo:chipG,cols:[new THREE.Color('#5a2c18'),new THREE.Color('#7a4326')],m:.22,flat:2}];
const CAP=190;
export function sprinkler(root,treat){
  const B=treat.B,sets=KIND.map(k=>{const m=new THREE.InstancedMesh(k.geo,new THREE.MeshStandardMaterial({roughness:k.m}),CAP);m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false;m.count=0;for(let i=0;i<CAP;i++)m.setColorAt(i,k.cols[i%k.cols.length]);B.add(m);return {m,k,L:[],n:0};});
  const X=new V3(),Y=new V3(),Z=new V3(),q=new THREE.Quaternion();
  function drop(set,hit,noz){const P=treat.P,N=treat.N;if(!P)return;let v=-1;for(let i=0;i<40;i++){const j=Math.random()*treat.n|0,dx=P[j*3]-hit.p.x,dz=P[j*3+2]-hit.p.z,dy=P[j*3+1]-hit.p.y,l=Math.hypot(P[j*3],P[j*3+2])+.05;if(dx*dx+dz*dz<.17&&dy>-.75&&dy<.3&&N[j*3+1]>.05&&(N[j*3]*P[j*3]+N[j*3+2]*P[j*3+2])/l>-.05){v=j;break;}}
    if(v<0)return;const i=set.n++%CAP,p=new V3(P[v*3],P[v*3+1],P[v*3+2]);Y.set(N[v*3],N[v*3+1],N[v*3+2]).normalize();
    const a=rnd(0,TAU);X.set(Math.cos(a),0,Math.sin(a)).addScaledVector(Y,-X.dot(Y)).normalize();Z.crossVectors(X,Y);
    const f=set.k.flat;if(f===1)tm.makeBasis(Z.clone().negate(),X,Y);else if(f===2)tm.makeBasis(X,Y,Z);else tm.makeBasis(X,Z.clone().negate(),Y);
    const o={i,p:p.addScaledVector(Y,f===2?.0:.014),q:new THREE.Quaternion().setFromRotationMatrix(tm),f:B.worldToLocal(noz.clone().add(tv.set(rnd(-.12,.12),rnd(-.1,.05),rnd(-.12,.12)))),t:0,s:rnd(.85,1.25)};
    set.L=set.L.filter(u=>u.i!==i);set.L.push(o);set.m.count=Math.min(CAP,set.n);}
  function step(dt){for(const s of sets){if(!s.L.length)continue;for(const o of s.L){o.t+=dt*3.6;const k=Math.min(1,o.t);wc.lerpVectors(o.f,o.p,k);wc.y=lerp(o.f.y,o.p.y,k*k);q.setFromAxisAngle(up3,k*7+o.i).slerp(o.q,smooth(.7,1,k));const b=o.s*(o.t>1?1+.5*Math.sin(Math.min(1,(o.t-1)*2)*PI):1);tm.compose(wc,q,ts.setScalar(b));s.m.setMatrixAt(o.i,tm);if(k>=1&&!o.l){o.l=1;if(Math.random()<.4)SND.grain(rnd(4200,8200),9,.09,.018);}}
      s.L=s.L.filter(o=>o.t<1.5);s.m.instanceMatrix.needsUpdate=true;}}
  // 먹은 자리의 스프링클 지우기
  function eat(c,r){const p=new V3(),o=new V3();for(const s of sets){for(let i=0;i<s.m.count;i++){s.m.getMatrixAt(i,tm);tm.decompose(p,q,o);if(p.distanceTo(c)<r&&o.x>.01){tm.compose(p,q,ts.setScalar(1e-5));s.m.setMatrixAt(i,tm);}}s.m.instanceMatrix.needsUpdate=true;}}
  const body=['#ff8fb8','#ffd34f','#a5e0ff'],tools=KIND.map((k,i)=>{const g=new THREE.Group(),bd=new THREE.Group();g.add(bd);
    mesh(lathe([[0,0],[.29,0],[.34,.05],[.34,.7],[.31,.77],[0,.77]],44),clay(body[i],.3),0,0,0,bd);mesh(lathe([[.36,.72],[.37,.76],[.36,.86],[.27,.99],[.12,1.05],[0,1.06]],44),CREAM,0,0,0,bd);
    for(let j=0;j<7;j++){const a=j*TAU/6,r=j<6?.14:0;ball(.026,clay('#b48a92',.6),Math.cos(a)*r,1.045-r*.2,Math.sin(a)*r,bd,1,.35,1);}
    mesh(new THREE.CircleGeometry(.235,36),clay('#fffaf4',.5),0,.38,.342,bd);for(const [x,y,a,c] of[[-.08,.44,.5,0],[.09,.42,-.7,1],[-.02,.3,1.4,2],[.1,.27,.3,3],[-.12,.31,-.3,4]]){const m=mesh(k.geo,mat('#'+k.cols[c%k.cols.length].getHexString(),{roughness:.4}),x,y-(i===2?.05:0),.365,bd);m.scale.setScalar(i===1?1.35:1.6);m.rotation.z=a;}
    const h=new V3(-1.0+i,.05,5.95);g.position.copy(h);g.visible=false;scene.add(g);const bl=blobAt(h.x,h.z,1.0,scene,.075);bl.visible=false;let owe=0,px=0,py=0;
    return {g,body:bd,home:h,s:{c:k.cols[0]},bl,tilt:0,show:0,kind:'bottle',i,tip:1.06,gap:.78,lean:PI-.32,
      emit(dt,hit,noz,t){const sp=Math.hypot(G.px-px,G.py-py)/dt;px=G.px;py=G.py;owe+=dt*(26+Math.min(60,sp*.09));let n=0;while(owe>=1&&n++<4){owe--;drop(sets[i],hit,noz);}SND.grain(rnd(5200,7400),4,.05+Math.min(.09,sp*.0001),.028);if(Math.random()<dt*9)buzz(6);G.jv+=dt*3;}};});
  return {tools,step,eat,reset(){for(const s of sets){s.L.length=0;s.n=0;s.m.count=0;}}};
}

// ---------- 초코 펜: 손가락이 지나간 길을 그대로 그린다 ----------
export function pens(treat){
  const cs=[['#4a1e0c','#7a3b20'],['#fff4e2','#fff3e0'],['#ff4f8d','#ff7fae']];
  const paths=[q=>{const a=q*TAU;return [.62*Math.pow(Math.sin(a),3),.6+.034*(6.5*Math.cos(a)-2.5*Math.cos(2*a)-Math.cos(3*a))*1.05];},q=>[-.72+1.44*Math.abs((q*3.5%2)-1),.86-.62*q],q=>[-.72+1.44*q,.52+.13*Math.sin(q*TAU*2.5)]];
  return cs.map(([c,b],i)=>{const g=new THREE.Group(),bd=new THREE.Group();g.add(bd);
    const sm=mat(b,{roughness:.22});mesh(lathe([[0,0],[.17,0],[.2,.04],[.215,.2],[.2,.7],[.15,.86],[.07,1.0],[.045,1.16],[.03,1.17],[0,1.15]],36),sm,0,0,0,bd);mesh(lathe([[.152,.85],[.165,.87],[.16,.92],[.075,1.03],[.07,1.0]],36),clay('#fffaf4',.35),0,0,0,bd);mesh(lathe([[.2,.02],[.222,.03],[.23,.12],[.225,.2],[.21,.2]],36),clay('#ffb1cb',.35),0,0,0,bd);
    const h=mesh(i===0?heartG:i===1?starG:heartG,clay(i===1?'#ff9fc0':'#fffaf4',.35),0,.48,.21,bd);h.scale.setScalar(i===1?.62:.5);
    const p=new V3(-1.0+i,.05,5.95);g.position.copy(p);g.visible=false;scene.add(g);const bl=blobAt(p.x,p.z,.8,scene,.075);bl.visible=false;const C=new THREE.Color(c);let sq=0;
    return {g,body:bd,home:p,s:{c:C},bl,tilt:0,show:0,kind:'bottle',i,pen:true,tip:1.18,gap:.03,lean:PI-.75,path:paths[i],lp:null,
      emit(dt,hit){const l=this.lp,q=hit.p.clone();let d=0;if(l){d=l.distanceTo(q);if(d<.012)return true;if(d<.8)treat.line(l,q,C,.056);else treat.line(q,q,C,.056);}else treat.line(q,q,C,.056);this.lp=q;sq+=d;if(sq>.12){sq=0;SND.tone(rnd(300,420),.03,.06,{to:rnd(420,560)});buzz(5);}return true;}};});
}

// ---------- 가루: 톡톡 두드리면 뿌려진다 ----------
export function duster(root,treat){
  const DS=[['#7a4326','#8a5230'],['#ff6f9f','#ff9cc0'],['#7fbf4a','#a9d877']].map(([c,b])=>({c:new THREE.Color(c),b})),tins=DS.map((d,i)=>{const g=new THREE.Group();
    mesh(lathe([[0,0],[.3,0],[.33,.04],[.33,.56],[.3,.6],[0,.6]],44),clay(d.b,.34),0,0,0,g);mesh(lathe([[.33,.55],[.355,.57],[.355,.68],[.3,.73],[0,.74]],44),clay('#fff6ee',.35),0,0,0,g);for(let j=0;j<12;j++){const a=j*2.4,r=.055*Math.sqrt(j*1.6);ball(.02,clay('#c9a2a8',.6),Math.cos(a)*r*1.1,.742,Math.sin(a)*r*1.1,g,1,.4,1);}
    const h=mesh(i===0?heartG:i===1?starG:heartG,clay('#fffaf4',.35),0,.3,.33,g);h.scale.setScalar(.72);
    const p=new V3(-1.0+i,.05,5.95);g.position.copy(p);root.add(g);const bl=blobAt(p.x,p.z,.95,root,.075);return {g,home:p,d,i,bl,show:0,k:0,kind:'dish'};});
  let sel=null,shk=0,n=0,held=0,rn=null;const top=()=>treat.B.position.y+treat.box.y1;
  function tapTin(){shk=1;n++;G.did=true;G.used++;SND.thud();SND.grain(1400,1,.22,.13);buzz(14);G.jv+=.7;const c=sel.d.c,x=sel.g.position.x-.2,y=sel.g.position.y-.35,z=sel.g.position.z;
    for(let i=0;i<20;i++)puff(x+rnd(-.22,.22),y+rnd(-.1,.1),z+rnd(-.15,.15),.55,c,1.15);for(let i=0;i<2;i++)mist(x+rnd(-.2,.2),y-.25,z+.2,rnd(-.2,.2),rnd(.7,1.1),c);
    if(!rn||rn.length!==treat.n){rn=new Float32Array(treat.n);for(let i=0;i<treat.n;i++)rn[i]=Math.random();}
    let o=0;for(const m of treat.ms){const a=m.geometry.attributes.color,N=treat.N;for(let i=0;i<a.count;i++){const u=N[(o+i)*3+1];if(u<.02)continue;const w=clamp((u+.1)*.46*(rn[o+i]*1.5-.12),0,.6);if(w<=0)continue;a.setXYZ(i,lerp(a.getX(i),c.r,w),lerp(a.getY(i),c.g,w),lerp(a.getZ(i),c.b,w));}a.needsUpdate=true;o+=a.count;}
    if(n>=2)okBtn(true);}
  const S={text:'톡톡 두드려 가루를 뿌려요',deco:true,paint:true,
    enter(){sel=null;n=0;shk=0;held=0;},
    press(){if(G.arr||(G.did&&G.idle<3.5))return null;const b=treat.B.position,q=scr(sel?tv.copy(sel.g.position).add(wc.set(.02,.15,.2)):tv.copy(tins[0].home).setY(.4));return [q[0],q[1],'톡톡'];},
    down(x,y){const a=ARR.find(a=>Math.hypot(a.x-x,a.y-y)<48);if(a){G.rot=true;G.arr=a.d;return;}const b=near(tins.filter(t=>t!==sel),x,y);held=0;
      if(b&&!(sel&&Math.abs(scr(tv.copy(sel.g.position))[1]-y)<70)){sel=b;SND.pick();G.did=true;S.wait=.42;return;}if(!sel){sel=tins[0];SND.pick();S.wait=.42;return;}G.rot=true;if(!(S.wait>0))tapTin();},
    move:decoMove,up(){if(G.arr&&G.moved<14){G.bv=G.arr*4.2;G.turned=true;SND.pick();}G.arr=0;G.rot=false;},
    step(dt,t){if(S.wait>0){S.wait-=dt;if(S.wait<=0&&sel)tapTin();}else if(G.ptr!==null&&sel&&!G.arr&&G.moved<30&&(held+=dt)>.38){held=0;tapTin();}}};
  function step(dt){const on=G.st==='dust';shk=damp(shk,0,9,dt);for(const t of tins){t.show=clamp(t.show+(on?dt*2.4:-dt*3),0,1);t.g.visible=t.show>.01;t.k=damp(t.k,on&&t===sel?1:0,8,dt);t.bl.visible=t.g.visible&&t.k<.4;const k=smooth(0,1,t.k),z=t.home.z+(1-smooth(0,1,t.show))*3,y1=treat.box?top()+.95:3;
      t.g.position.set(lerp(t.home.x,treat.B.position.x+.42,k),lerp(t.home.y,y1,k)+Math.sin(k*PI)*.4-(t===sel?Math.sin(shk*PI)*.16:0),lerp(z,treat.B.position.z+.1,k));t.g.rotation.z=k*(2.25+(t===sel?shk*.3:0));t.bl.position.z=z;}}
  return {S,step,reset(){sel=null;n=0;shk=0;for(const t of tins){t.show=0;t.k=0;t.g.visible=t.bl.visible=false;t.g.position.copy(t.home);t.g.rotation.z=0;}}};
}
