/* 장소: 하늘·빛·무늬·길가 물건. buildWorld가 레벨 하나를 통째로 만든다. 트랙 순서는 levels.js. */
import * as THREE from '../three.module.min.js';
import {buildTrack,mkFrame,frameQuat,HW,ROAD,PIPE,TUBE,AIR} from './track.js';
import {carMaterial} from './car.js';
const V3=THREE.Vector3,C=h=>new THREE.Color(h);
export const rng=seed=>{let s=(seed*2654435761>>>0)||1;return(a=0,b=1)=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return a+(s/4294967296)*(b-a);};};
const smooth=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x);};

// ---------- 길 단면 (안쪽→바깥쪽 [옆, 높이]) ----------
const flat=(curbW,ap,edge,rise=0)=>({
  sides:()=>[{col:'curb',pts:U=>[[U,.0],[U+curbW*.5,.05],[U+curbW,.05]]},{col:'apron',pts:(U,a)=>[[U+curbW,.05],[U+curbW+ap*a*.5,.05+rise*a*.5],[U+curbW+ap*a,.05+rise*a]]},{col:'wall',pts:(U,a)=>[[U+curbW+ap*a,.05+rise*a],[U+curbW+ap*a+.12,-edge]]}],
  under:{w:(U,a)=>U+curbW+ap*a+.12,d:edge},edge:(U,a)=>U+curbW+ap*a});
const rail=(w,h,ap,edge)=>({ // 볼록 솟은 난간
  sides:()=>[{col:'curb',pts:U=>[[U,0],[U+.06,h],[U+w-.06,h],[U+w,0]]},{col:'apron',pts:(U,a)=>[[U+w,.0],[U+w+ap*a*.5,.05],[U+w+ap*a,.0]]},{col:'wall',pts:(U,a)=>[[U+w+ap*a,.0],[U+w+ap*a+.12,-edge]]}],
  under:{w:(U,a)=>U+w+ap*a+.12,d:edge},edge:(U,a)=>U+w+ap*a});

export const THEMES={
  sky:{name:'하늘 서킷',road:'atlas_sky',pipe:['pipe_asphalt','pipe_blue'],st:flat(1.2,3.3,.9,.0),rough:.62,
    sky:{top:'#1a45ea',mid:'#3a1fdc',low:'#2468f6',hor:'#dbe4fb',bot:'#b9c3e8',cloud:'#6f8dff',star:1,cl:.5,line:.085},fog:['#c9d6fa',170,1300],sun:['#fff0dc',2.5,[7,14,6]],hemi:['#a9c4ff','#4a5ab8',.35],env:.4,top:'rgba(0,92,230,.9)',ui:'#0d2f8f'},
  desert:{name:'사막 협곡',road:'atlas_desert',pipe:['pipe_mine'],st:rail(.75,.42,.6,.8),rough:.82,
    sky:{top:'#17549c',mid:'#3f82b4',low:'#a9bda4',hor:'#ffdf9e',bot:'#f3b46c',cloud:'#fff1d6',star:0,cl:.35,line:.14},fog:['#ffcf94',120,760],sun:['#ffe2b4',3.1,[-8,13,7]],hemi:['#ffe9c8','#c8702c',.75],env:.6,top:'rgba(22,86,150,.85)',ui:'#6b2f10'},
  neon:{name:'네온 도시',road:'atlas_neon',pipe:['pipe_neon'],st:rail(1.0,.75,2.2,.5),rough:.45,glow:1,
    sky:{top:'#0c0838',mid:'#3a128c',low:'#a01cae',hor:'#ff4fb8',bot:'#2b0a66',cloud:'#ff7ad9',star:1,cl:.25,line:.10},fog:['#a01f9e',120,820],sun:['#d9c6ff',1.5,[6,14,8]],hemi:['#a98bff','#ff2fb0',.9],env:.55,top:'rgba(40,10,120,.85)',ui:'#3a0f7a'},
  jungle:{name:'거인 나무숲',road:'atlas_jungle',pipe:['pipe_grass','pipe_mine'],st:Object.assign(rail(.8,.5,3.4,.9),{stripAll:1}),rough:.75,
    sky:{top:'#1fa9c0',mid:'#4fd0d0',low:'#a8efd6',hor:'#f6ffd2',bot:'#4fd0cf',cloud:'#ffffff',star:0,cl:.5,line:.12},fog:['#d8f6c0',70,560],sun:['#fff3c4',3.0,[7,15,4]],hemi:['#eaffd8','#7a9a3c',.85],env:.6,top:'rgba(8,120,140,.55)',ui:'#1d5a2a'},
  water:{name:'워터파크',road:'atlas_water',pipe:['pipe_slide','pipe_blue'],st:flat(1.0,3.0,.8,.0),rough:.42,
    sky:{top:'#0a6cea',mid:'#1590fb',low:'#4cc0ff',hor:'#dcf6ff',bot:'#3fb8ee',cloud:'#ffffff',star:0,cl:.85,line:.08},fog:['#bfeaff',180,1200],sun:['#fff6e2',2.9,[-7,14,6]],hemi:['#dff4ff','#4fb4e8',.8],env:.8,top:'rgba(0,110,220,.75)',ui:'#0a4fa0'}
};
export const ORDER=['sky','desert','neon','jungle','water'];

// ---------- 무늬 ----------
const cache={},wait=[];
export function tex(name,o={}){
  if(cache[name])return cache[name];let done;wait.push(new Promise(r=>done=r));
  const t=new THREE.TextureLoader().load(`img/${name}.webp?v=1`,()=>done(),undefined,()=>done());t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;t.colorSpace=THREE.SRGBColorSpace;return cache[name]=t;
}
export const texReady=()=>Promise.all(wait);
export function canvasTex(w,h,draw,srgb=true){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;}

// ---------- 하늘 ----------
export function makeSky(){
  const u={cT:{value:C()},cM:{value:C()},cL:{value:C()},cH:{value:C()},cB:{value:C()},cC:{value:C()},uStar:{value:0},uCl:{value:0},uT:{value:0},uLine:{value:.1},uC:{value:null},uS:{value:new V3(0,1,0)},uSun:{value:C()},uRetro:{value:0}};
  const m=new THREE.Mesh(new THREE.SphereGeometry(900,32,24),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,depthTest:false,fog:false,toneMapped:false,uniforms:u,
    vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 d;uniform vec3 cT,cM,cL,cH,cB,cC,uS,uSun;uniform float uStar,uCl,uT,uLine,uRetro;uniform sampler2D uC;
      float hh(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      void main(){vec3 n=normalize(d);float h=n.y;
        vec3 c=h>0.?mix(cH,mix(cL,mix(cM,cT,smoothstep(.40,.9,h)),smoothstep(uLine*1.5,uLine*3.6,h)),smoothstep(uLine*.05,uLine*1.6,h)):mix(cH,cB,smoothstep(0.,.5,-h));
        float k=max(h,0.)+.10;vec2 uv=n.xz/k*.085+vec2(uT*.0016,uT*.0006);float q=texture2D(uC,uv).r;c=mix(c,cC,smoothstep(.52,.95,q)*uCl*smoothstep(.015,.16,h)*(1.-smoothstep(.45,.9,h)*.6));
        if(uStar>.5&&h>.06){vec2 g=vec2(atan(n.x,n.z)*46.,h*70.),i=floor(g),f=fract(g)-.5;float r=hh(i);float st=step(.90,r)*smoothstep(.16*fract(r*91.)+.03,.0,length(f-vec2(fract(r*17.)-.5,fract(r*37.)-.5)*.6));c+=vec3(.8,.9,1.)*st*smoothstep(.06,.25,h)*(.55+.45*sin(uT*2.+r*90.));}
        if(uRetro>.5){float a=length(vec2(atan(n.x,-n.z),h-.16));float b=step(.0,sin(h*150.-uT*1.2)+smoothstep(.02,.3,h)*1.7);c=mix(c,mix(vec3(1.,.25,.62),vec3(1.,.84,.30),smoothstep(.0,.32,h)),smoothstep(.205,.20,a)*b);c+=vec3(1.,.25,.6)*exp(-max(a-.2,0.)*7.)*.35;}
        float g=max(dot(n,uS),0.);c+=uSun*(pow(g,6.)*.16+pow(g,60.)*.35);
        gl_FragColor=vec4(c,1.);}`}));
  m.renderOrder=-10;m.frustumCulled=false;
  m.set=T=>{const s=T.sky,raw=(k,h)=>{const n=parseInt(h.slice(1),16);u[k].value.setRGB((n>>16)/255,(n>>8&255)/255,(n&255)/255,THREE.LinearSRGBColorSpace);};raw('cT',s.top);raw('cM',s.mid);raw('cL',s.low);raw('cH',s.hor);raw('cB',s.bot);raw('cC',s.cloud);
    u.uStar.value=s.star;u.uCl.value=s.cl;u.uLine.value=s.line;u.uC.value=tex('sky_cloud');u.uS.value.set(...T.sun[2]).normalize();raw('uSun',T.sun[0]);u.uRetro.value=T.glow?1:0;};
  m.tick=t=>{u.uT.value=t;};return m;
}

// ---------- 물건 놓기: 같은 물건은 구간별로 묶어 한 번에 그린다 ----------
export class Placer{
  constructor(kit,mat,SEG=170){this.kit=kit;this.mat=mat;this.SEG=SEG;this.m=new Map();}
  put(name,s,m,color,o){const k=name+'|'+(s/this.SEG|0);let e=this.m.get(k);if(!e)this.m.set(k,e={name,s,L:[],c:[],o:o||{}});e.L.push(m.clone());e.c.push(color||null);}
  build(g){
    for(const e of this.m.values()){
      const geo=e.o.geo||this.kit.get(e.name),im=new THREE.InstancedMesh(geo,e.o.mat||this.mat,e.L.length);e.L.forEach((m,i)=>{im.setMatrixAt(i,m);if(e.c.some(Boolean))im.setColorAt(i,C(e.c[i]||'#ffffff'));});
      im.castShadow=e.o.cast!==false;im.receiveShadow=e.o.receive!==false;im.computeBoundingSphere();im.name=e.name;geo.boundingSphere||geo.computeBoundingSphere();const s0=Math.max(...e.L.slice(0,4).map(m=>m.getMaxScaleOnAxis()));im.userData.far=Math.max(210,Math.min(950,geo.boundingSphere.radius*s0*(e.o.farK||38)));g.add(im);
    }
    this.m.clear();
  }
}
const fr=mkFrame(),Q=new THREE.Quaternion(),Q2=new THREE.Quaternion(),E=new THREE.Euler(),M=new THREE.Matrix4(),SV=new V3(),PV=new V3();
/* 길 위 (s,u,h)에 놓는 행렬. yaw 추가 회전, up이면 똑바로 세운다 */
export function matAt(P,s,u,h,o={}){
  P.frame(s,u,h,fr);
  if(o.up){Q.setFromEuler(E.set(0,-Math.atan2(fr.f.x,-fr.f.z)+(o.yaw||0),0));}else{frameQuat(fr,Q);if(o.yaw||o.pitch||o.roll)Q.multiply(Q2.setFromEuler(E.set(o.pitch||0,o.yaw||0,o.roll||0)));}
  const k=o.scale||1;Array.isArray(k)?SV.set(...k):SV.setScalar(k);return M.compose(fr.p,Q,SV);
}
/* 길 옆 멀리(수평으로) 놓기: x는 길 가운데에서의 거리, y는 길보다 높이 */
export function farAt(P,s,x,y,o={}){
  const h=P.at(P.head,s);PV.set(P.at(P.px,s)+Math.cos(h)*x,P.at(P.py,s)+y,P.at(P.pz,s)+Math.sin(h)*x);Q.setFromEuler(E.set(o.pitch||0,-h+(o.yaw||0),o.roll||0));const k=o.scale||1;Array.isArray(k)?SV.set(...k):SV.setScalar(k);return M.compose(PV,Q,SV);
}
// 그 자리 가까이에 다른 길이 지나가면 놓지 않는다
export function clear(P,x,y,z,r,ry=8){for(let i=0;i<P.n;i+=6){const dx=P.px[i]-x,dz=P.pz[i]-z,dy=P.py[i]-y;if(dx*dx+dz*dz<r*r&&dy>-ry&&dy<ry)return false;}return true;}

// ---------- 땅 (사막): 길을 따라가는 모래와 절벽 ----------
function terrain(P,st,R,o){
  const D=[0,1.6,4.5,9,14,19,26,36,52,80],G=[],N=P.n,step=4,rows=Math.ceil((N-1)/step)+1,grp=new THREE.Group(),n1=(a,b)=>Math.sin(a*.071+b*1.3)*.5+Math.sin(a*.163+b*2.1+1.7)*.3+Math.sin(a*.031+b*.7+4)*.5;
  const sand=C(o.sand),sand2=C(o.sand2),rock=C(o.rock),rock2=C(o.rock2),c=new THREE.Color(),hi=Array.from({length:rows},(_,i)=>P.head[Math.min(N-1,i*step)]);
  for(const sg of[-1,1]){
    const pos=[],col=[],uv=[],m=D.length;
    for(let q=0;q<rows;q++){
      const i=Math.min(N-1,q*step),h=hi[q],sd=P.side(i,st.edge),e=sd[0]+.05,cl=P.cliff[i],dr=P.drop[i],k=P.kap[i]*sg; // k>0이면 안쪽
      const y0=P.py[i]+(sd[1]?sd[1]*.35:sg*e*P.ry[i]);
      for(let j=0;j<m;j++){
        let d=D[j];const L=k>.001?.72/k-e:1e9;d=d>0&&L<D[m-1]?Math.max(0,L)*(1-Math.exp(-d/Math.max(4,L))):d;
        const far=D[j],nz=n1(i+j*13*sg,j+sg*3),w=n1(i*2.3+40,j*2+sg);let y=-.30+.35*Math.sin(far*.5)*(far<9?1:0)+nz*Math.min(1.2,far*.10);
        const cs=smooth(9+w*2,19+nz*3,far);y+=cs*cl*(17+nz*7)+smooth(24,52,far)*cl*(12+w*8)+smooth(19,80,far)*(1-cl)*(4+nz*3);
        y-=dr*(smooth(-.5,5,far)*24+(far===0?2.2:0));
        pos.push(P.px[i]+Math.cos(h)*sg*(e+d),y0+y,P.pz[i]+Math.sin(h)*sg*(e+d));uv.push((e+d)*sg/9,i/9);
        const t=cs*cl;c.copy(sand).lerp(sand2,.5+nz*.5).lerp(rock,Math.min(1,t*1.4)*(j<m-3?1:.6)).lerp(rock2,t*(.5+.5*Math.sin(y*1.1+nz*2))*.65);if(dr>.3&&far>1)c.lerp(rock,dr*.8);col.push(c.r,c.g,c.b);
      }
    }
    const I=[];for(let q=0;q<rows-1;q++)for(let j=0;j<m-1;j++){const a=q*m+j,b=a+1,d=a+m,f=d+1;sg>0?I.push(a,b,d,b,f,d):I.push(a,d,b,b,d,f);}
    G.push({pos,col,uv,I,m});
  }
  const mat=new THREE.MeshStandardMaterial({map:tex(o.tex),vertexColors:true,roughness:.95,envMapIntensity:.5});
  for(const g of G){
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(g.pos,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(g.col,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(g.uv,2));geo.setIndex(g.I);geo.computeVertexNormals();
    // 60줄씩 나눠서 안 보이는 곳은 그리지 않는다
    const per=(g.m-1)*6*40;for(let a=0;a<g.I.length;a+=per){const sub=new THREE.BufferGeometry();for(const k of['position','normal','color','uv'])sub.setAttribute(k,geo.attributes[k]);sub.setIndex(g.I.slice(a,a+per));
      const bb=new THREE.Box3(),v=new V3();for(const i of g.I.slice(a,a+per))bb.expandByPoint(v.set(g.pos[i*3],g.pos[i*3+1],g.pos[i*3+2]));sub.boundingSphere=bb.getBoundingSphere(new THREE.Sphere());const ms=new THREE.Mesh(sub,mat);ms.receiveShadow=true;ms.matrixAutoUpdate=false;grp.add(ms);}
  }
  return grp;
}

// ---------- 물 ----------
function sea(T,y,o){
  const u={uT:{value:0},uC:{value:tex('fx_caustic')},a:{value:C(o.a)},b:{value:C(o.b)},f:{value:C(T.fog[0])},uF:{value:new THREE.Vector2(o.near||200,o.far||1100)}};for(const k of['a','b','f'])u[k].value.convertLinearToSRGB();
  const m=new THREE.Mesh(new THREE.PlaneGeometry(2600,2600),new THREE.ShaderMaterial({uniforms:u,toneMapped:false,vertexShader:'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader:`varying vec3 w;uniform float uT;uniform sampler2D uC;uniform vec3 a,b,f;uniform vec2 uF;void main(){float d=length(w-cameraPosition);vec2 p=w.xz*.024;float q=texture2D(uC,p+vec2(uT*.018,uT*.011)).r,r=texture2D(uC,p*1.7-vec2(uT*.014,-uT*.02)).r;
      float k=min(q,r)*1.9+q*.25;vec3 v=normalize(cameraPosition-w);float fs=pow(1.-max(v.y,0.),3.);vec3 c=mix(a,b,fs*.8+.12*sin(w.x*.013+w.z*.009));c+=vec3(.75,.95,1.)*k*.55*exp(-d*.0045);c=mix(c,f,smoothstep(uF.x,uF.y,d));gl_FragColor=vec4(c,1.);}`}));
  m.rotation.x=-Math.PI/2;m.position.y=y;m.renderOrder=-5;m.userData.tick=(t,cam)=>{u.uT.value=t;m.position.x=cam.x;m.position.z=cam.z;};return m;
}
// 네온 바닥: 끝없는 격자
function gridFloor(T,y){
  const u={uT:{value:0},f:{value:C(T.fog[0]).convertLinearToSRGB()}};
  const m=new THREE.Mesh(new THREE.PlaneGeometry(2600,2600),new THREE.ShaderMaterial({uniforms:u,toneMapped:false,vertexShader:'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader:`varying vec3 w;uniform float uT;uniform vec3 f;float g(vec2 p){vec2 a=abs(fract(p-.5)-.5)/fwidth(p);return 1.-min(min(a.x,a.y)*.55,1.);}void main(){float d=length(w-cameraPosition);vec3 c=mix(vec3(.10,.03,.30),vec3(.20,.03,.42),.5+.5*sin(w.x*.01));c+=vec3(1.,.18,.85)*g(w.xz/14.)*.9*exp(-d*.003);c+=vec3(.1,.7,1.)*g(w.xz/70.)*.6*exp(-d*.002);c=mix(c,f,smoothstep(150.,900.,d));gl_FragColor=vec4(c,1.);}`}));
  m.rotation.x=-Math.PI/2;m.position.y=y;m.renderOrder=-5;m.userData.tick=(t,cam)=>{m.position.x=cam.x;m.position.z=cam.z;};return m;
}
// 잎사귀 판 (투명 무늬)
// 잎 뭉치(크기 k)가 길 위로 늘어져 앞을 가리지 않는지: 길 쪽으로 뻗었으면 카메라보다 충분히 높거나 길보다 아래여야 한다
function leafOK(P,v,k){const R=(3.7*k+6)**2,hi=1.9*k+8,lo=-1.9*k-3;for(let i=0;i<P.n;i+=4){const dx=P.px[i]-v.x,dz=P.pz[i]-v.z;if(dx*dx+dz*dz<R){const h=v.y-P.py[i];if(h<hi&&h>lo)return false;}}return true;}
let leafGeo=null;
function leafCluster(){
  if(leafGeo)return leafGeo;const r=rng(4),P=[],N=[],U=[],I=[],q=new THREE.Quaternion(),e=new THREE.Euler(),v=new V3(),n=new V3();let k=0;
  for(let i=0;i<7;i++){q.setFromEuler(e.set(-1.57+r(-.75,.75),r(-.5,.5),r(0,6.28)));const ox=r(-1.5,1.5),oy=r(-.7,.7),oz=r(-1.5,1.5),s=r(1.5,2.3);n.set(0,0,1).applyQuaternion(q);if(n.y<0)n.negate();n.lerp(v.set(ox*.3,1,oz*.3).normalize(),.6).normalize();
    for(const [x,y,a,b] of[[-1,-1,.005,0],[1,-1,.495,0],[1,1,.495,1],[-1,1,.005,1]]){v.set(x*s,y*s,0).applyQuaternion(q);P.push(v.x+ox,v.y+oy,v.z+oz);N.push(n.x,n.y,n.z);U.push(a,b);}I.push(k,k+1,k+2,k,k+2,k+3);k+=4;}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);return leafGeo=g;
}
let frondGeo=null;
function palmTop(){ // 야자잎 9장
  if(frondGeo)return frondGeo;const P=[],N=[],U=[],I=[];let k=0;for(let i=0;i<9;i++){const a=i/9*6.283+(i%2)*.2,c=Math.cos(a),s=Math.sin(a),L=4.6+(i%3)*.5,W=1.5,n=5;for(let j=0;j<=n;j++){const t=j/n,x=t*L,y=.9*Math.sin(t*2.1)-t*t*2.3;for(const w of[-1,1]){const ww=w*W*(1-.2*t);P.push(c*x-s*ww,y-Math.abs(w)*.25*t,s*x+c*ww);N.push(c*t*.4,1,s*t*.4);U.push(.508+.48*t,.5+w*.42);}if(j)I.push(k-2,k-1,k,k-1,k+1,k);k+=2;}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);return frondGeo=g;
}

// ---------- 장소별 꾸미기 ----------
const DECO={
  common(W){
    const {P,pl,T,r}=W,st=T.st,flag=(s,c1,c2)=>{for(const sg of[-1,1])pl.put('flag',s,matAt(P,s,sg*(st.edge(P.at(P.hw,s),P.at(P.ap,s))-.7),.05,{yaw:sg<0?Math.PI:0}),sg<0?c1:c2);};
    // 출발·결승 문
    const gate=W.key==='desert'||W.key==='jungle'?'gate_wood':W.key==='water'?'gate_water':'gantry';W.gate=gate;
    for(const s of[W.L.gate,W.L.finish]){pl.put(gate,s,matAt(P,s,0,0));}
    const c=W.key==='sky'?['#1c84f5','#28bdff']:W.key==='desert'?['#e8412c','#ffb21f']:W.key==='neon'?['#19f08a','#ff35d2']:W.key==='jungle'?['#ff7a1c','#ffd21f']:['#ff8a1f','#ffffff'];
    for(let s=W.L.gate+10;s<W.L.gate+80;s+=14)flag(s,c[0],c[1]);for(let s=W.L.finish-70;s<W.L.finish+90;s+=16)flag(s,c[0],c[1]);
    if(W.key==='sky'||W.key==='water'){ // 빨간 안전벽
      const wall=(s,sg)=>{const e=st.edge(P.at(P.hw,s),P.at(P.ap,s));pl.put('barrier',s,matAt(P,s,sg*(e-.25),.05,{yaw:-sg*Math.PI/2}));};
      for(let s=2;s<P.n-6;s+=8){const k=P.at(P.kap,s),near=(s<56)||(s>W.L.finish-46);if(P.kindAt(s)!==ROAD||P.kindAt(s+6)!==ROAD||P.at(P.ap,s)<.8||W.noWall(s))continue;if(near){wall(s,-1);wall(s,1);}else if(Math.abs(k)>.0135)wall(s,k>0?-1:1);}
    }
    // 둥근 문: 급한 굽이 앞과 통로 입구
    for(const a of W.L.arches)pl.put(a.n||'arch',a.s,matAt(P,a.s,0,0,{scale:a.k||1}),a.c||'#12e884');
    for(const q of P.secs)if(q.kind===TUBE){const c2=W.key==='neon'?'#28f0ff':W.key==='jungle'?'#c25a08':W.key==='desert'?'#5a2408':W.key==='water'?'#ffffff':'#0f5fd8';for(let s=q.s0+10;s<q.s1-4;s+=q.ring||34){P.frame(s,0,0,fr);frameQuat(fr,Q);PV.copy(fr.p).addScaledVector(fr.u,8);M.compose(PV,Q,SV.setScalar(7.92/8.6));pl.put('ring',s,M,c2,{cast:false});}}
  },
  sky(W){
    const {P,pl,r}=W;W.floaters=[];
    for(let i=0;i<9;i++){const s=P.n*(i+.6)/9.5,x=(i%2?1:-1)*r(45,120),y=r(2,34);farAt(P,s,x,y,{scale:r(.9,1.5),yaw:r(0,6)});M.decompose(PV,Q,SV);if(clear(P,PV.x,PV.y,PV.z,24,26))W.floaters.push({p:PV.clone(),q:Q.clone(),k:SV.x,a:r(0,6)});}
  },
  desert(W){
    const {P,pl,r,g,T}=W;g.add(terrain(P,T.st,r,{tex:'g_sand',sand:'#f6c679',sand2:'#ffe2a6',rock:'#dd742c',rock2:'#f7a052'}));
    const put=(n,s,x,y,o)=>{farAt(P,s,x,y,o);const px=M.elements[12],py=M.elements[13],pz=M.elements[14];if(clear(P,px,py,pz,o.free||14,90))pl.put(n,s,M,null,o.o);};
    for(let s=20;s<P.n;s+=r(26,40))for(const sg of[-1,1]){const cl=P.at(P.cliff,s),dr=P.at(P.drop,s);if(r()<.5+.4*cl)put(['mesa1','mesa2','mesa3','mesa1'][r(0,4)|0],s+r(-9,9),sg*r(38,62),-4-dr*26,{scale:r(.8,1.5),yaw:r(0,6),free:32,o:{cast:false}});if(r()<.55)put('mesa2',s,sg*r(88,130),-6,{scale:r(1.4,2.4),yaw:r(0,6),free:50,o:{cast:false}});}
    for(let s=26;s<P.n;s+=r(9,17)){const sg=r()<.5?-1:1,dr=P.at(P.drop,s);if(dr>.1)continue;const x=sg*r(12.5,17),q=r();if(q<.45)put(r()<.6?'cactus1':'cactus2',s,x,-.4,{scale:r(1.0,1.75),yaw:r(-.5,.5),free:11});else if(q<.75)put('boulder',s,x+sg*2,-.7,{scale:r(.7,1.7),yaw:r(0,6),free:12});else if(q<.86)put('pillar',s,x+sg*7,-1.5,{scale:r(.7,1.1),yaw:r(0,6),free:16});}
    W.mills=[];for(const f of[.10,.33,.58,.84]){const s=P.n*f,sg=r()<.5?-1:1;if(P.at(P.drop,s)>.1)continue;farAt(P,s,sg*19,-.3,{scale:1.25,yaw:0});if(!clear(P,M.elements[12],M.elements[13],M.elements[14],15,40))continue;pl.put('tower',s,M);M.decompose(PV,Q,SV);W.mills.push({p:new V3(0,11.6*1.25,1.25).applyQuaternion(Q).add(PV),q:Q.clone(),k:1.35});}
    for(let s=6;s<P.n;s+=6)if(P.kindAt(s)===ROAD&&P.at(P.drop,s)<.5&&P.at(P.ap,s)>.8&&(s<70||Math.abs(P.at(P.kap,s))>.010))for(const sg of[-1,1])pl.put('post',s,matAt(P,s,sg*(P.at(P.hw,s)+1.1),0,{up:1}));
    // 출렁다리 기둥
    for(let s=4;s<P.n;s+=5)if(P.at(P.drop,s)>.5&&P.kindAt(s)===ROAD)for(const sg of[-1,1])pl.put('post',s,matAt(P,s,sg*(P.at(P.hw,s)+.5),.9,{up:1,scale:[1,1.5,1]}));
    W.sea=sea(T,P.minY-21,{a:'#1f9fb8',b:'#7fe0dc',near:120,far:700});g.add(W.sea);
  },
  neon(W){
    const {P,pl,r,g,T}=W;W.sea=gridFloor(T,P.minY-26);g.add(W.sea);
    const map=canvasTex(256,256,(x,w)=>{x.fillStyle='#12083a';x.fillRect(0,0,w,w);const R=rng(8);for(let i=0;i<8;i++)for(let j=0;j<8;j++){const v=R();x.fillStyle=v<.09?'#2fe6ff':v<.17?'#ff3fd0':v<.20?'#ffd23f':v<.6?'#24125f':'#1a0c48';x.globalAlpha=v<.20?.5+R()*.5:1;x.fillRect(i*32+5,j*32+5,22,22);}x.globalAlpha=1;x.strokeStyle='#9a22c8';x.lineWidth=2.5;for(let i=0;i<=8;i++){x.beginPath();x.moveTo(i*32,0);x.lineTo(i*32,w);x.moveTo(0,i*32);x.lineTo(w,i*32);x.stroke();}});map.wrapS=map.wrapT=THREE.RepeatWrapping;
    const mat=new THREE.MeshStandardMaterial({color:'#8a7ad0',roughness:.35,map,emissiveMap:map,emissive:'#ffffff',emissiveIntensity:.8});
    const box=(w,h,d,sx,sy)=>{const b=new THREE.BoxGeometry(w,h,d),uv=b.attributes.uv,n=b.attributes.normal;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*sx,uv.getY(i)*(Math.abs(n.getY(i))>.5?sx:sy));return b;};
    const B=[box(16,34,16,1,2),box(13,62,13,1,4),box(22,22,22,1.5,1.5)];W.own.push(map,mat,...B);
    for(let s=-10;s<P.n;s+=r(15,25))for(const sg of[-1,1]){const k=r(0,3)|0,x=sg*r(27,60),y=r(-26,-4),sc=r(.8,1.5);farAt(P,Math.max(0,s),x,y,{scale:sc});if(clear(P,M.elements[12],M.elements[13],M.elements[14],19*sc+6,70))pl.put('b'+k,Math.max(0,s),M,null,{geo:B[k],mat,cast:false,receive:false});
      if(r()<.6){farAt(P,Math.max(0,s),sg*r(90,170),r(-10,25),{scale:sc*2});if(clear(P,M.elements[12],M.elements[13],M.elements[14],40,90))pl.put('b1',Math.max(0,s),M,null,{geo:B[1],mat,cast:false,receive:false});}}
    // 떠 있는 상자
    for(let s=30;s<P.n;s+=r(16,30)){const sg=r()<.5?-1:1,k=r(2,6);farAt(P,s,sg*r(15,30),r(8,26),{scale:k,yaw:r(0,1.5),roll:r(0,.6)});if(clear(P,M.elements[12],M.elements[13],M.elements[14],k+9,12))pl.put('cube',s,M,['#28f0ff','#ff35d2','#19f08a','#ffb21f'][r(0,4)|0],{cast:false});}
    for(let i=0;i<4;i++){const s=P.n*(i+.5)/4,sg=i%2?1:-1;farAt(P,s,sg*150,-26,{scale:[60,64,60],yaw:.78});if(clear(P,M.elements[12],M.elements[13],M.elements[14],66,80))pl.put('pyramid',s,M,null,{cast:false});}
  },
  jungle(W){
    const {P,pl,r,g,T}=W;W.sea=sea(T,P.minY-34,{a:'#18b7c8',b:'#9ff0dc',near:90,far:620});g.add(W.sea);
    const bark=new THREE.MeshStandardMaterial({map:tex('g_bark'),roughness:.95,envMapIntensity:.45,color:'#fff0dc'});W.own.push(bark);
    const LM=new THREE.MeshStandardMaterial({map:tex('leaves'),alphaTest:.45,side:THREE.DoubleSide,roughness:.8,envMapIntensity:.5,emissive:'#3c6a10',emissiveIntensity:.35,emissiveMap:tex('leaves')});W.own.push(LM);W.leafMat=LM;
    const LG=leafCluster(),lf=(s,m,c)=>pl.put('leaf',s,m,c,{geo:LG,mat:LM,cast:false,receive:false}),gc=['#ffffff','#e6ffb0','#c8f08a','#fff7a8'];
    for(let s=6;s<P.n;s+=r(20,31))for(const sg of[-1,1]){
      const sc=r(.8,1.35),x=sg*r(17,30),y=r(-26,-16);farAt(P,s,x,y+4*sc,{scale:sc,yaw:sg>0?Math.PI+r(-.6,.6):r(-.6,.6)});const X=M.elements[12],Y=M.elements[13],Z=M.elements[14],m=M.clone();if(!clear(P,X,Y+14,Z,9+5*sc,30))continue;
      const t2=r()<.5;pl.put(t2?'tree2':'tree1',s,m,null,{mat:W.barkMat,cast:false,farK:15});
      for(const [a,b,c,k] of t2?[[-19,21,4,3.0],[-12,22,3,2.4],[12,21,-9,2.6],[13,33,3,3.1],[7,29,3,2.3],[0,35,0,3.4],[-3,33,4,2.6]]:[[16,20,-1,2.9],[10,19,1,2.2],[-14,27,-2,3.0],[-8,24,-3,2.2],[5,31,13,2.9],[0,31,1,3.4],[3,29,5,2.4]])for(let z=0;z<2;z++){PV.set(a+r(-1.6,1.6),b+r(-.6,1.8)+z*1.2,c+r(-1.6,1.6)).applyMatrix4(m);let ls=k*sc*r(.75,1.05),q=0;while(q<5&&!leafOK(P,PV,ls)){q++;PV.y+=2.6;ls*=.84;}if(q>4)continue;Q.setFromEuler(E.set(r(-.25,.25),r(0,6),r(-.25,.25)));lf(s,M.compose(PV,Q,SV.setScalar(ls)),gc[r(0,4)|0]);}
    }
    for(let s=4;s<P.n;s+=r(6,11)){const sg=r()<.5?-1:1;if(P.kindAt(s)!==ROAD)continue;const e=T.st.edge(P.at(P.hw,s),P.at(P.ap,s)),q=r();if(q<.5)lf(s,matAt(P,s,sg*(e+r(.2,1.6)),r(-.6,.1),{scale:r(.35,.7),yaw:r(0,6)}),gc[r(0,4)|0]);else if(q<.72&&P.at(P.ap,s)>.9)pl.put('mush',s,matAt(P,s,sg*(e-r(.7,1.6)),0,{scale:r(.35,.75),up:1}));}
  },
  water(W){
    const {P,pl,r,g,T}=W;W.sea=sea(T,P.minY-9,{a:'#0a86e8',b:'#5cd0ff',near:240,far:1100});g.add(W.sea);const y0=P.minY-9;
    const PM=new THREE.MeshStandardMaterial({map:tex('leaves'),alphaTest:.4,side:THREE.DoubleSide,roughness:.7,envMapIntensity:.5,emissive:'#2f6a10',emissiveIntensity:.3});W.own.push(PM);const PG=palmTop();
    for(let s=10;s<P.n;s+=r(34,56))for(const sg of[-1,1]){farAt(P,s,sg*r(34,90),0,{scale:r(1,2.2),yaw:r(0,6)});M.elements[13]=y0+.2;if(!clear(P,M.elements[12],M.elements[13],M.elements[14],26,60))continue;const m=M.clone();pl.put('island',s,m,null,{cast:false});m.decompose(PV,Q,SV);
      for(let k=0;k<3;k++){const a=r(0,6),d=r(0,4)*SV.x,sc=r(1.0,1.6);M.compose(new V3(PV.x+Math.cos(a)*d,y0+.9*SV.x,PV.z+Math.sin(a)*d),Q2.setFromEuler(E.set(0,r(0,6),0)),new V3(sc,sc,sc));pl.put('palm',s,M,null,{cast:false});const t=M.clone().multiply(new THREE.Matrix4().makeTranslation(2.85,7.9,0));pl.put('palmtop',s,t,null,{geo:PG,mat:PM,cast:false,receive:false});}
      if(r()<.6){M.compose(new V3(PV.x+r(-5,5),y0+1.2*SV.x,PV.z+r(-5,5)),Q2.setFromEuler(E.set(.12,0,.1)),new V3(1.6,1.6,1.6));pl.put('umbrella',s,M,null,{cast:false});}}
    W.boats=[];for(let s=20;s<P.n;s+=r(40,70)){const sg=r()<.5?-1:1;farAt(P,s,sg*r(18,34),0,{yaw:r(0,6)});M.elements[13]=y0;if(clear(P,M.elements[12],y0,M.elements[14],15,6))W.boats.push({p:new V3(M.elements[12],y0,M.elements[14]),y:r(0,6),n:r()<.5?'duck':'float',k:r(2.2,3.6),a:r(0,6)});}
  }
};

/* 레벨 하나 만들기. ctx={scene,look,kit(props),sky} , L=levels.js가 만든 레벨 */
export function buildWorld(ctx,L){
  const T=THEMES[L.theme],P=L.P,g=new THREE.Group(),own=[],r=rng(L.lv*77+5),propMat=ctx.propMat||(ctx.propMat=carMaterial(THREE));
  propMat.userData.u.uPaint.value.set('#ffffff');propMat.userData.u.uRim.value.setRGB(0,0,0);propMat.envMapIntensity=T.env;
  const road=new THREE.MeshStandardMaterial({map:tex(T.road),roughness:T.rough,envMapIntensity:T.env*.8});if(T.glow){road.emissiveMap=road.map;road.emissive=C('#ffffff');road.emissiveIntensity=.75;}
  const pipe=T.pipe.map(n=>{const m=new THREE.MeshStandardMaterial({map:tex(n),roughness:T.glow?.4:n==='pipe_blue'||n==='pipe_slide'?.35:.85,envMapIntensity:T.env*.8,side:THREE.DoubleSide});if(T.glow||n==='pipe_blue'){m.emissiveMap=m.map;m.emissive=C('#ffffff');m.emissiveIntensity=T.glow?.75:.55;}if(n==='pipe_slide'){m.emissiveMap=m.map;m.emissive=C('#ffffff');m.emissiveIntensity=.35;}if(n==='pipe_grass'){m.envMapIntensity=.3;m.color.setRGB(1.35,1.3,1.1);}deepGlow(m,n==='pipe_blue'?'#1fb4ff':T.glow?'#ff5ae8':n==='pipe_slide'?'#ffd24a':n==='pipe_grass'?'#e8ff8a':n==='pipe_mine'?'#ffb45a':'#000000',n==='pipe_blue'?1:n==='pipe_asphalt'?0:.45);return m;});
  if(L.theme==='water')road.color.setRGB(.86,.88,.92);own.push(road,...pipe);road.side=THREE.DoubleSide;
  const track=buildTrack(P,T.st,{road,pipe});g.add(track);
  const W={key:L.theme,T,P,L,g,r,own,ctx,pl:new Placer(ctx.kit,propMat),noWall:s=>L.noWall&&L.noWall.some(([a,b])=>s>=a&&s<=b),barkMat:null};
  if(L.theme==='jungle')W.barkMat=barkMaterial(own);
  DECO.common(W);DECO[L.theme](W);W.pl.build(g);
  // 움직이는 배경
  const dyn=[];const inst=(name,list,cast)=>{if(!list||!list.length)return null;const m=new THREE.InstancedMesh(ctx.kit.get(name),propMat,list.length);m.frustumCulled=false;m.castShadow=!!cast;g.add(m);return m;};
  const bal=inst('balloon',W.floaters),mill=inst('tower_fan',W.mills),du=inst('duck',(W.boats||[]).filter(b=>b.n==='duck')),fl=inst('float',(W.boats||[]).filter(b=>b.n==='float')),q=new THREE.Quaternion(),e=new THREE.Euler(),m=new THREE.Matrix4(),v=new V3(),sc=new V3();
  const far=[];g.traverse(o=>{if(o.isInstancedMesh&&o.userData.far)far.push(o);});let fi=0;
  W.cull=cam=>{for(const o of far){const b=o.boundingSphere;o.visible=b.center.distanceTo(cam)-b.radius*.6<o.userData.far;}};
  W.tick=(t,cam)=>{
    for(let k=0,n=Math.ceil(far.length/6);k<n&&far.length;k++){const o=far[fi=(fi+1)%far.length],b=o.boundingSphere;o.visible=b.center.distanceTo(cam)-b.radius*.6<o.userData.far;}
    if(W.sea)W.sea.userData.tick(t,cam);
    if(bal){W.floaters.forEach((b,i)=>{m.compose(v.copy(b.p).setY(b.p.y+Math.sin(t*.5+b.a)*2.2),b.q,sc.setScalar(b.k));bal.setMatrixAt(i,m);});bal.instanceMatrix.needsUpdate=true;}
    if(mill){W.mills.forEach((b,i)=>{m.compose(b.p,q.copy(b.q).multiply(Q2.setFromEuler(e.set(0,0,t*1.6+i))),sc.setScalar(b.k));mill.setMatrixAt(i,m);});mill.instanceMatrix.needsUpdate=true;}
    for(const [im,n] of[[du,'duck'],[fl,'float']])if(im){W.boats.filter(b=>b.n===n).forEach((b,i)=>{m.compose(v.copy(b.p).setY(b.p.y+Math.sin(t*1.3+b.a)*.35),q.setFromEuler(e.set(Math.sin(t*1.1+b.a)*.08,b.y+t*.12,Math.cos(t+b.a)*.08)),sc.setScalar(b.k));im.setMatrixAt(i,m);});im.instanceMatrix.needsUpdate=true;}
  };
  W.track=track;ctx.scene.add(g);applyLight(ctx,T);
  W.dispose=()=>{ctx.scene.remove(g);g.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.isMesh&&!o.isInstancedMesh)o.geometry.dispose();});own.forEach(o=>o.dispose());};
  return W;
}
// 나무껍질: 위치로 무늬를 입힌다 (모델에 uv가 없어서)
function barkMaterial(own){
  const m=carMaterial(THREE);const base=m.onBeforeCompile;m.userData.u.uRim.value.setRGB(0,0,0);m.userData.uB={value:tex('g_bark')};
  m.onBeforeCompile=s=>{base(s);s.uniforms.uB=m.userData.uB;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vO;uniform sampler2D uB;').replace('diffuseColor.rgb*=base;','float an=atan(vO.z,vO.x);vec3 bk=texture2D(uB,vec2(an*.955,vO.y*.09)).rgb;vec3 bk2=texture2D(uB,vec2(vO.y*.16,vO.x*.07)).rgb;bk=mix(bk,bk2,smoothstep(4.5,8.,length(vO.xz)));vec3 nw=inverseTransformDirection(normalize(vNormal),viewMatrix);bk=mix(bk*vec3(.92,.98,.86),vec3(.20,.30,.05)*(.6+bk.r*1.6),smoothstep(.25,.8,nw.y)*.75);diffuseColor.rgb*=sqrt(base)*bk*1.75;');};
  m.customProgramCacheKey=()=>'bark1';m.envMapIntensity=.4;own.push(m);return m;
}
export function applyLight(ctx,T){
  const {look,scene}=ctx;scene.fog.color.set(T.fog[0]);scene.fog.near=T.fog[1];scene.fog.far=T.fog[2];
  look.sun.color.set(T.sun[0]);look.sun.intensity=T.sun[1];ctx.sunDir=new V3(...T.sun[2]).normalize();
  if(!ctx.hemi){ctx.hemi=new THREE.HemisphereLight();scene.add(ctx.hemi);}ctx.hemi.color.set(T.hemi[0]);ctx.hemi.groundColor.set(T.hemi[1]);ctx.hemi.intensity=T.hemi[2];ctx.sky.set(T);
}

// 통로 재질: 멀리 있는 안쪽 벽이 은은하게 빛나서 깊어 보인다
function deepGlow(m,hex,k){
  if(!k)return;const u={uDG:{value:C(hex).multiplyScalar(k)}};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 uDG;').replace('#include <opaque_fragment>','if(!gl_FrontFacing==false){float dz=length(vViewPosition);outgoingLight=mix(outgoingLight*mix(.62,1.,smoothstep(4.,34.,dz)),outgoingLight+uDG,smoothstep(26.,120.,dz)*.85);}\n#include <opaque_fragment>');};
  m.customProgramCacheKey=()=>'deep1';
}
