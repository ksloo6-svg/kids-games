/* 길. Path = 1m마다 위치와 방향을 적은 표. 차·카메라·장애물은 모두 (s: 달린 거리, u: 옆 위치, h: 바닥에서 높이)로 움직인다.
   길 단면은 굽은 정도 curl(=1/반지름)로 평평한 길 → 반원 통로 → 둥근 터널까지 이어진다. */
import * as THREE from '../three.module.min.js';
export const COL={road:[16,1216],curb:[1248,1376],apron:[1408,1664],wall:[1696,1760],strip:[1792,2032]},TILE=16,HW=6.5,TR=8; // HW 길 반폭, TR 터널 반지름
export const ROAD=0,PIPE=1,TUBE=2,AIR=3;
const box=(a,w,times=2)=>{ // 앞뒤를 고르게 섞어 급하게 바뀌지 않게
  const n=a.length;let src=Float64Array.from(a);
  for(let t=0;t<times;t++){const o=new Float64Array(n),h=w>>1;let sum=0;for(let i=-h;i<=h;i++)sum+=src[Math.max(0,Math.min(n-1,i))];
    for(let i=0;i<n;i++){o[i]=sum/(2*h+1);sum+=src[Math.min(n-1,i+h+1)]-src[Math.max(0,i-h)];}src=o;}
  return src;
};
export class Path{
  constructor(){this.a={yaw:[],pit:[],loop:[],curl:[],hw:[],drift:[],ap:[],bank:[],cliff:[],drop:[]};this.kind=[];this.tex=[];this.secs=[];this.items=[];this.marks=[];this.n=0;}
  /* len(m)만큼 길을 잇는다. o: turn(도, +오른쪽) pitch(도) loop(도) R(굽은 단면 반지름) kind hw ap(길가) cliff(절벽 0~1) drop(아래 골짜기 0~1) name */
  add(len,o={}){
    len=Math.round(len);const k=o.kind||ROAD,R=o.R||(k===PIPE||k===TUBE?TR:0),s0=this.n,A=this.a;
    const hw=o.hw||(k===TUBE?R*2.25:k===PIPE?R*1.62:HW);
    for(let i=0;i<len;i++){
      const pt=typeof o.pitch==='function'?o.pitch(i/len):o.pitch||0;
      A.yaw.push((o.turn||0)*Math.PI/180/len);A.pit.push(pt*Math.PI/180);A.loop.push((o.loop||0)*Math.PI/180/len);A.curl.push(R?1/R:0);A.hw.push(hw);A.drift.push((o.drift||0)/len);
      A.ap.push(o.ap===undefined?(k===ROAD&&!o.loop?1:0):o.ap);A.bank.push(o.bank===undefined?NaN:o.bank*Math.PI/180);A.cliff.push(o.cliff===undefined?.35:o.cliff);A.drop.push(o.drop||0);this.kind.push(k);this.tex.push(o.tex||0);
    }
    this.n+=len;const sec=Object.assign({},o,{s0,s1:this.n,kind:k,R});this.secs.push(sec);return sec;
  }
  item(t,s,u,o){this.items.push(Object.assign({t,s,u,h:0},o||{}));}
  build(y0=0){
    const n=this.n,A=this.a,yaw=box(A.yaw,26),pit=box(A.pit,24),loop=box(A.loop,10,1),drift=box(A.drift,14),F=k=>this[k]=new Float32Array(n);
    this.curl=box(A.curl,16);this.hw=box(A.hw,16);this.ap=box(A.ap,10,1);this.cliff=box(A.cliff,36);this.drop=box(A.drop,22);
    const auto=yaw.map((v,i)=>isNaN(A.bank[i])?-Math.max(-.34,Math.min(.34,v*15)):A.bank[i]),bank=box(auto,16);
    ['px','py','pz','rx','ry','rz','ux','uy','uz','fx','fy','fz','kap'].forEach(F);
    let h=0,lp=0,x=0,y=y0,z=0;const U=[];this.head=new Float32Array(n);
    for(let i=0;i<n;i++){
      h+=yaw[i];lp+=loop[i];const p=pit[i]+lp,sh=Math.sin(h),ch=Math.cos(h),sp=Math.sin(p),cp=Math.cos(p);
      const f=[sh*cp,sp,-ch*cp],r=[ch,0,sh],u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]];
      this.px[i]=x;this.py[i]=y;this.pz[i]=z;this.head[i]=h;this.kap[i]=yaw[i];
      x+=f[0]+r[0]*drift[i];y+=f[1];z+=f[2]+r[2]*drift[i];U.push(u);
    }
    for(let i=0;i<n;i++){ // 실제 지나간 자리에서 방향을 다시 맞춘다
      const a=Math.max(0,i-1),b=Math.min(n-1,i+1);let fx=this.px[b]-this.px[a],fy=this.py[b]-this.py[a],fz=this.pz[b]-this.pz[a],l=Math.hypot(fx,fy,fz);fx/=l;fy/=l;fz/=l;
      let [ux,uy,uz]=U[i];const d=ux*fx+uy*fy+uz*fz;ux-=fx*d;uy-=fy*d;uz-=fz*d;l=Math.hypot(ux,uy,uz);ux/=l;uy/=l;uz/=l;
      const rx=fy*uz-fz*uy,ry=fz*ux-fx*uz,rz=fx*uy-fy*ux,c=Math.cos(bank[i]),s=Math.sin(bank[i]);
      this.fx[i]=fx;this.fy[i]=fy;this.fz[i]=fz;this.rx[i]=rx*c+ux*s;this.ry[i]=ry*c+uy*s;this.rz[i]=rz*c+uz*s;this.ux[i]=ux*c-rx*s;this.uy[i]=uy*c-ry*s;this.uz[i]=uz*c-rz*s;
    }
    // 차가 갈 수 있는 옆 한계: 좁아지기 전에 미리 줄인다
    const L=new Float32Array(n);
    for(let i=0;i<n;i++){const k=this.kind[i];L[i]=k===TUBE?this.hw[i]*.90:k===PIPE?this.hw[i]*.86:this.hw[i]-1.25;}
    for(let i=n-2;i>=0;i--)L[i]=Math.min(L[i],L[i+1]+.30);for(let i=1;i<n;i++)L[i]=Math.min(L[i],L[i-1]+.42);
    this.lim=L;let mn=1e9;for(let i=0;i<n;i++)mn=Math.min(mn,this.py[i]);this.minY=mn;return this;
  }
  /* 길 한쪽 끝까지의 수평 거리와 높이 */
  side(s,edge){const c=this.at(this.curl,s),U=this.at(this.hw,s);if(c<.004)return[edge(U,this.at(this.ap,s)),0];const a=Math.min(Math.PI/2,U*c);return[Math.sin(a)/c+1.2,(1-Math.cos(a))/c];}
  at(arr,s){const i=Math.max(0,Math.min(this.n-1.001,s)),j=i|0,t=i-j;return arr[j]*(1-t)+arr[j+1]*t;}
  kindAt(s){return this.kind[Math.max(0,Math.min(this.n-1,s|0))];}
  /* (s,u,h) → 위치와 방향. o={p,r,u,f: Vector3} */
  frame(s,u,h,o){
    const i=Math.max(0,Math.min(this.n-1.001,s)),j=i|0,k=j+1,t=i-j,q=1-t,L=(a)=>a[j]*q+a[k]*t;
    const rx=L(this.rx),ry=L(this.ry),rz=L(this.rz),ux=L(this.ux),uy=L(this.uy),uz=L(this.uz),c=L(this.curl);
    let lx=u,ly=0,ca=1,sa=0;if(c>1e-4){const a=u*c;sa=Math.sin(a);ca=Math.cos(a);lx=sa/c;ly=(1-ca)/c;}
    lx-=sa*h;ly+=ca*h;const ov=s-i;
    o.f.set(L(this.fx),L(this.fy),L(this.fz)).normalize();
    o.p.set(L(this.px)+rx*lx+ux*ly+o.f.x*ov,L(this.py)+ry*lx+uy*ly+o.f.y*ov,L(this.pz)+rz*lx+uz*ly+o.f.z*ov);
    o.r.set(rx*ca+ux*sa,ry*ca+uy*sa,rz*ca+uz*sa).normalize();o.u.set(ux*ca-rx*sa,uy*ca-ry*sa,uz*ca-rz*sa).normalize();return o;
  }
}
export const mkFrame=()=>({p:new THREE.Vector3(),r:new THREE.Vector3(),u:new THREE.Vector3(),f:new THREE.Vector3()});
const M4=new THREE.Matrix4();
export function frameQuat(fr,q){M4.makeBasis(fr.r,fr.u,V0.copy(fr.f).negate());return q.setFromRotationMatrix(M4);}
const V0=new THREE.Vector3();

// ---------- 삼각형 모으기 ----------
export class Geo{
  constructor(){this.P=[];this.N=[];this.T=[];this.C=null;this.I=[];this.k=0;}
  build(){
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(this.T,2));
    if(this.C)g.setAttribute('color',new THREE.Float32BufferAttribute(this.C,3));g.setIndex(this.k>65535?new THREE.Uint32BufferAttribute(this.I,1):new THREE.Uint16BufferAttribute(this.I,1));g.computeBoundingSphere();return g;
  }
}
const fr=mkFrame(),fr2=mkFrame();
/* 단면 선 pts(i)=[[u,h]...]을 i0~i1까지 이어 붙인다. tex(j,m,i)→[tu,tv] */
export function sweep(G,P,rows,pts,tex,flip){
  const m0=pts(rows[0]).length;let base=G.k;
  rows.forEach((i,ri)=>{
    const Q=pts(i),m=Q.length;
    for(let j=0;j<m;j++){
      P.frame(i,Q[j][0],Q[j][1],fr);const a=Q[Math.max(0,j-1)],b=Q[Math.min(m-1,j+1)];let du=b[0]-a[0],dh=b[1]-a[1];const l=Math.hypot(du,dh)||1;du/=l;dh/=l;if(flip){du=-du;dh=-dh;}
      G.P.push(fr.p.x,fr.p.y,fr.p.z);G.N.push(fr.u.x*du-fr.r.x*dh,fr.u.y*du-fr.r.y*dh,fr.u.z*du-fr.r.z*dh);const t=tex(j,m,i);G.T.push(t[0],t[1]);
    }
    if(ri)for(let j=0;j<m-1;j++){const a=base+(ri-1)*m+j,b=a+1,c=a+m,d=c+1;flip?G.I.push(a,c,b,b,c,d):G.I.push(a,b,c,b,d,c);}
  });
  G.k+=rows.length*m0;
}
const cu=(k,t)=>(COL[k][0]+(COL[k][1]-COL[k][0])*t)/2048;

/* 길 전체를 40m 조각으로 나눠 만든다. st: 장소별 단면 모양 */
export function buildTrack(P,st,mats){
  const grp=new THREE.Group(),n=P.n,CH=40,stats={tris:0,chunks:0};
  const add=(G,mat,name)=>{if(!G.k)return;const m=new THREE.Mesh(G.build(),mat);m.receiveShadow=true;m.matrixAutoUpdate=false;m.name=name;grp.add(m);stats.tris+=G.I.length/3;stats.chunks++;return m;};
  const T=G=>(k,i)=>(j,m)=>[cu(k,j/(m-1)),0];
  // 종류가 바뀌는 자리에서도 끊는다
  const cuts=[0];for(let i=1;i<n;i++){const c=cuts[cuts.length-1];if(P.kind[i]!==P.kind[i-1]||P.tex[i]!==P.tex[i-1]||i-c>=CH)cuts.push(i);}cuts.push(n-1);
  for(let c=0;c<cuts.length-1;c++){
    const i0=cuts[c],i1=cuts[c+1],k=P.kind[i0];if(k===AIR||i1<=i0)continue;
    let curved=0;for(let i=i0;i<i1;i++)curved=Math.max(curved,Math.abs(P.kap[i]),Math.abs(P.uy[i]-P.uy[Math.max(0,i-1)])*2);
    const step=curved>.035?1:2,rows=[];for(let i=i0;i<i1;i+=step)rows.push(i);rows.push(i1);
    const G=new Geo(),v=i=>i/TILE,tx=(key,a=0,b=1)=>(j,m,i)=>[cu(key,a+(b-a)*j/(m-1)),v(i)];
    if(k===ROAD){
      const N=curved>0?10:8;
      sweep(G,P,rows,i=>{const U=P.hw[i],o=[];for(let j=0;j<=N;j++)o.push([(-1+2*j/N)*U,0]);return o;},(j,m,i)=>[cu('road',j/N),v(i)]);
      for(const S of st.sides(P))for(const sg of[-1,1])sweep(G,P,rows,i=>{const q=S.pts(P.hw[i],P.ap[i],i);const o=q.map(([a,b])=>[sg*a,b]);return sg<0?o.reverse():o;},(j,m,i)=>{const t=j/(m-1);return[cu(S.col,sg<0?1-t:t),v(i)*(S.rep||1)];});
      if(st.under){const o=st.under;sweep(G,P,rows,i=>{const w=o.w(P.hw[i],P.ap[i]),q=[];for(let j=0;j<=6;j++)q.push([w*(1-j/3),-o.d]);return q;},(j,m,i)=>[cu('wall',j/6*.9+.05),v(i)]);}
      for(const [i,sg,on] of[[i0,-1,i0===0||P.kind[i0-1]===AIR],[i1,1,i1>=n-1||P.kind[i1]===AIR]])if(on)cap(G,P,i,sg,st);
    }else{
      const N=k===TUBE?26:20,G2=new Geo(),R=TR,tw=2*Math.PI*R/6,vv=i=>i/8;
      sweep(G2,P,rows,i=>{const U=P.hw[i],o=[];for(let j=0;j<=N;j++)o.push([(-1+2*j/N)*U,0]);return o;},(j,m,i)=>[(-1+2*j/N)*P.hw[i]/tw+.5,vv(i)]);
      if(k===TUBE){ // 천장 쪽을 닫는다
        sweep(G2,P,rows,i=>{const c=P.curl[i],a0=P.hw[i]*c,o=[];for(let j=0;j<=8;j++)o.push([(a0+(2*Math.PI-2*a0)*j/8)/c,0]);return o;},(j,m,i)=>{const c=P.curl[i],a0=P.hw[i]*c;return[(a0+(2*Math.PI-2*a0)*j/8)/c/tw+.5,vv(i)];});
      }
      if(st.strip!==false&&(k===TUBE||st.stripAll))sweep(G,P,rows,()=>[[-2.3,.03],[-1.1,.03],[0,.03],[1.1,.03],[2.3,.03]],tx('strip'));
      if(k===PIPE&&st.lip)for(const sg of[-1,1])sweep(G,P,rows,i=>{const U=P.hw[i],o=[[U,-.25],[U-.05,.18],[U+.55,.22],[U+.65,-.25]].map(([a,b])=>[sg*a,b]);return sg<0?o.reverse():o;},tx('curb'));
      add(G2,mats.pipe[P.tex[i0]]||mats.pipe[0],'pipe');
    }
    add(G,mats.road,'road');
  }
  grp.userData.stats=stats;return grp;
}
// 끊긴 길의 두꺼운 끝면
function cap(G,P,i,sg,st){
  const U=P.hw[i],ap=P.ap[i],w=st.under?st.under.w(U,ap):U+1.2,d=st.under?st.under.d:1.2,b=G.k;P.frame(i,0,0,fr2);const fx=fr2.f.x*sg,fy=fr2.f.y*sg,fz=fr2.f.z*sg;
  for(const [u,h] of[[-w,.1],[w,.1],[w,-d],[-w,-d]]){P.frame(i,u,h,fr);G.P.push(fr.p.x,fr.p.y,fr.p.z);G.N.push(fx,fy,fz);G.T.push(cu('wall',h>0?.2:.8),u/6);}
  G.k+=4;sg>0?G.I.push(b,b+2,b+1,b,b+3,b+2):G.I.push(b,b+1,b+2,b,b+2,b+3);
}
