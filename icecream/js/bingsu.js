// 빙수: 갈기 → 시럽 → 과일 → 손님
import {THREE,SND,look,scene,mat,solid,rbox,mesh,ball,tex,lathe,clay,glass,glassPair,blobAt,V3,PI,TAU,clamp,lerp,rnd,smooth,damp,PINK,CREAM,MINT,YEL,METAL,noiT,face,crank,spawn,puff,mist,G,BOUT,DECO,flyOut,loc,scr,rayAt,planeAt,landed,tv,tm,ts,qd,up3,wc} from './kit.js';
const root=new THREE.Group();scene.add(root);root.visible=false;

// ---------- 곰돌이 빙수 기계 ----------
const M=new THREE.Group();root.add(M);const HEAD=new THREE.Group();HEAD.position.set(0,3.5,-.35);M.add(HEAD);
let hopperCone;
{
  blobAt(0,-.3,5.2,M);
  mesh(rbox(2.9,.32,3.1,.15,3),PINK,0,.16,-.35,M);mesh(new THREE.CylinderGeometry(1.02,1.08,.1,48),CREAM,0,.35,.15,M);
  mesh(rbox(1.9,2.9,.85,.32,4),PINK,0,1.7,-1.35,M);
  for(let i=0;i<3;i++)ball(.11,[YEL,MINT,CREAM][i],-.42+i*.42,1.05,-.92,M,1,1,.5);
  mesh(rbox(2.75,1.6,2.5,.68,6),CREAM,0,0,0,HEAD);
  for(const s of[-1,1]){ball(.4,CREAM,s*.98,.78,.35,HEAD,1,1,.62);ball(.25,PINK,s*.98,.8,.55,HEAD,1,1,.45);}
  ball(.3,clay('#ffffff',.5),0,-.14,1.14,HEAD,1.25,.86,.62);
  ball(.1,mat('#3a2230',{roughness:.12}),0,-.02,1.33,HEAD,1.35,.9,.7);
  // 얼음 나오는 곳
  mesh(lathe([[.0,.02],[.34,.02],[.42,0],[.46,.05],[.5,.4],[.62,.5],[0,.5]],40),MINT,0,-1.12,.5,HEAD);
  // 얼음 통
  const H=new THREE.Group();H.position.set(0,.78,0);HEAD.add(H);
  mesh(lathe([[.6,0],[.82,0],[.86,.06],[.82,.16],[.66,.18],[.6,.14]],56),MINT,0,0,0,H);
  hopperCone=mesh(lathe([[0,.34],[.07,.28],[.14,.1],[.6,.03],[0,.02]],32),METAL,0,.05,0,H);
  for(let i=0;i<3;i++){const f=mesh(rbox(.44,.05,.1,.02),METAL,Math.cos(i*TAU/3)*.3,.06,Math.sin(i*TAU/3)*.3,hopperCone);f.rotation.y=-i*TAU/3;f.rotation.x=.4;}
  glassPair(lathe([[.66,.1],[.72,.3],[1.0,1.15],[1.05,1.25],[1.09,1.27],[1.08,1.31],[1.0,1.28]],64),'#e9fbff',.07,.55,H,20);
  const ring=mesh(new THREE.TorusGeometry(1.07,.055,12,64),MINT,0,1.3,0,H);ring.rotation.x=PI/2;
  mesh(rbox(.72,.9,1.1,.26,4),PINK,1.45,-.05,.2,HEAD);
}
const eyes=face(HEAD),wh=crank(HEAD,1.72,-.05,1.0);

// ---------- 얼음 조각 (통 안에서 진짜로 부딪힌다) ----------
const NI=22,ICE=[];
const iceG=rbox(1,1,1,.17,3),iceM=glass('#bfe8ff',.66,.97,{depthWrite:true,roughness:.09,emissive:'#6cc0ee',emissiveIntensity:.2}),iceI=new THREE.InstancedMesh(iceG,iceM,NI);iceI.castShadow=true;iceI.renderOrder=12;iceI.frustumCulled=false;
{const H=new THREE.Group();H.position.set(0,.78,0);HEAD.add(H);H.add(iceI);}
function fillIce(){ICE.length=0;for(let i=0;i<NI;i++)ICE.push({p:new V3(rnd(-.35,.35),1.9+i*.34,rnd(-.35,.35)),v:new V3(0,-1,0),q:new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(0,6),rnd(0,6),rnd(0,6))),w:new V3(rnd(-4,4),rnd(-4,4),rnd(-4,4)),s:rnd(.36,.42),s0:0});ICE.forEach(b=>b.s0=b.s);}
let clinkT=0;
function iceStep(dt,spin){
  clinkT-=dt;const n=3,h=dt/n;let hit=0;
  for(let k=0;k<n;k++){
    for(const b of ICE){if(b.s<=0)continue;b.v.y-=11*h;
      if(spin>0&&b.p.y<.75){const r=Math.hypot(b.p.x,b.p.z)+.05,f=spin*9*h*(1-b.p.y/.75);b.v.x+=-b.p.z/r*f+rnd(-1,1)*f;b.v.z+=b.p.x/r*f+rnd(-1,1)*f;b.v.y+=rnd(0,1.6)*f;b.w.x+=rnd(-3,3)*f;b.w.y+=rnd(-3,3)*f;b.w.z+=rnd(-3,3)*f;}
      b.p.addScaledVector(b.v,h);const R=b.s*.56,wr=.66+Math.max(0,b.p.y-.1)*.31-R,r=Math.hypot(b.p.x,b.p.z);
      if(r>wr&&b.p.y<1.7){const nx=b.p.x/r,nz=b.p.z/r;b.p.x=nx*wr;b.p.z=nz*wr;const d=b.v.x*nx+b.v.z*nz;if(d>0){b.v.x-=nx*d*1.25;b.v.z-=nz*d*1.25;b.v.y+=d*.1;hit=Math.max(hit,d);}}
      const fl=.13+Math.max(0,.22-r)*.9+R;if(b.p.y<fl){b.p.y=fl;if(b.v.y<0){hit=Math.max(hit,-b.v.y);b.v.y*=-.18;}b.v.x*=.86;b.v.z*=.86;b.w.multiplyScalar(.86);}
    }
    for(let i=0;i<ICE.length;i++){const a=ICE[i];if(a.s<=0)continue;for(let j=i+1;j<ICE.length;j++){const b=ICE[j];if(b.s<=0)continue;tv.subVectors(b.p,a.p);const D=(a.s+b.s)*.6,l=tv.length();if(l<D&&l>1e-4){tv.multiplyScalar(1/l);const o=(D-l)*.5;a.p.addScaledVector(tv,-o);b.p.addScaledVector(tv,o);const vr=(b.v.x-a.v.x)*tv.x+(b.v.y-a.v.y)*tv.y+(b.v.z-a.v.z)*tv.z;if(vr<0){a.v.addScaledVector(tv,vr*.56);b.v.addScaledVector(tv,-vr*.56);hit=Math.max(hit,-vr);a.w.multiplyScalar(.93);b.w.multiplyScalar(.93);}}}}
  }
  if(hit>1.5&&clinkT<=0){SND.clink(clamp(hit/6,.15,1));clinkT=.05;}
  ICE.forEach((b,i)=>{const l=b.w.length();if(l>.01)b.q.premultiply(qd.setFromAxisAngle(tv.copy(b.w).multiplyScalar(1/l),l*dt));b.w.multiplyScalar(Math.exp(-dt*2.2));b.v.multiplyScalar(Math.exp(-dt*.7));
    tm.compose(b.p,b.q,ts.setScalar(Math.max(b.s,.0001)));iceI.setMatrixAt(i,tm);});
  iceI.instanceMatrix.needsUpdate=true;
}
function eatIce(q){ // q = 얼음 조각 수
  while(q>0){let b=null;for(const c of ICE)if(c.s>0&&(!b||c.p.y<b.p.y))b=c;if(!b)return;const vol=Math.pow(b.s/b.s0,3),t=Math.min(q,vol);q-=t;const nv=vol-t;b.s=nv<.03?0:b.s0*Math.cbrt(nv);}
}


// ---------- 유리그릇과 눈 ----------
const B=new THREE.Group();root.add(B);const BIN=new V3(0,.4,.15);
const RY=.98,RI=.955; // 그릇 안쪽 높이 함수
const inner=r=>.36+.6*Math.pow(r/RI,2.3);
{
  const g=lathe([[0,0],[.5,0],[.54,.04],[.5,.08],[.2,.13],[.12,.2],[.13,.27],[.3,.31],[.55,.42],[.78,.62],[.93,.82],[1.0,1.0],[1.03,1.03],[1.01,1.06],[.97,1.02],[.9,.86],[.74,.66],[.5,.46],[.25,.37],[0,.35]],96);
  const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=smooth(.4,1,y)*.045*Math.cos(Math.atan2(z,x)*10);p.setXYZ(i,x*(1+k),y+k*.35,z*(1+k));}g.computeVertexNormals();
  glassPair(g,'#c9f3ff',.09,.8,B,30);
  const sh=new THREE.Mesh(new THREE.CylinderGeometry(.95,.4,.7,32,1,true),new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false}));sh.position.y=.65;sh.castShadow=true;B.add(sh);
}
const bowlBlob=blobAt(0,0,2.1,B,.012);
const N=112,HW=1.04,DX=HW*2/(N-1),hh=new Float32Array(N*N),bb=new Float32Array(N*N),inR=new Uint8Array(N*N),rough=new Float32Array(N*N),low=new Float32Array(N*N);
const sa=new Float32Array(N*N),sr=new Float32Array(N*N),sg=new Float32Array(N*N),sb=new Float32Array(N*N),na=new Float32Array(N*N),nr=new Float32Array(N*N),ng=new Float32Array(N*N),nb=new Float32Array(N*N);
const cx=i=>(i%N)*DX-HW,cz=i=>(i/N|0)*DX-HW;
{const wob=(x,z)=>Math.sin(x*7.1+z*3.3)*Math.sin(z*8.7-x*2.1);for(let i=0;i<N*N;i++){const x=cx(i),z=cz(i),r=Math.hypot(x,z);inR[i]=r<RI?1:0;bb[i]=inner(Math.min(r,RI));low[i]=wob(x*1.3+.4,z*1.3)*.5*(1-r)+rnd(-.12,.12)*.4;rough[i]=1+.35*wob(x,z)+rnd(-.25,.25);}}
let dirtyH=2,dirtyS=2;
const samp=(A,x,z)=>{const u=clamp((x+HW)/DX,0,N-1.001),v=clamp((z+HW)/DX,0,N-1.001),i=u|0,j=v|0,a=u-i,b=v-j,k=j*N+i;return (A[k]*(1-a)+A[k+1]*a)*(1-b)+(A[k+N]*(1-a)+A[k+N+1]*a)*b;};
function addSnow(x,z,amp,sg2){const R=sg2*2.4,i0=Math.max(0,(x-R+HW)/DX|0),i1=Math.min(N-1,(x+R+HW)/DX|0),j0=Math.max(0,(z-R+HW)/DX|0),j1=Math.min(N-1,(z+R+HW)/DX|0);
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const k=j*N+i;if(!inR[k])continue;const dx=i*DX-HW-x,dz=j*DX-HW-z;hh[k]=Math.max(bb[k],hh[k]+amp*Math.exp(-(dx*dx+dz*dz)/(2*sg2*sg2)));}dirtyH=2;}

function relax(){ // 눈이 너무 가파르면 흘러내린다
  let moved=0;const lim=DX*lerp(.62,1.3,smooth(.1,.9,G.p));
  for(let j=1;j<N-1;j++)for(let i=1;i<N-1;i++){const k=j*N+i;if(!inR[k])continue;const th=hh[k]-bb[k];if(th<=0)continue;
    for(let d=0;d<4;d++){const m=k+(d===0?1:d===1?-1:d===2?N:-N);if(!inR[m])continue;const e=hh[k]-hh[m]-lim*rough[k];if(e>0){const t=Math.min(e*.23,hh[k]-bb[k]);hh[k]-=t;hh[m]+=t;moved+=t;}}
    const r=Math.hypot(i*DX-HW,j*DX-HW),cap=RY+.07+.86*(1-Math.pow(r/RI,1.9))+.16*(low[k]);if(hh[k]>cap)hh[k]+=(cap-hh[k])*.3;}
  return moved;
}
const synT=new THREE.DataTexture(new Uint8Array(N*N*4),N,N,THREE.RGBAFormat);synT.magFilter=synT.minFilter=THREE.LinearFilter;synT.colorSpace=THREE.SRGBColorSpace;
function snowMat(under){
  const m=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.9,side:under?THREE.DoubleSide:THREE.FrontSide,envMapIntensity:.8});
  m.onBeforeCompile=s=>{s.uniforms.tS={value:synT};s.uniforms.tN={value:noiT};
    s.vertexShader='attribute float th;varying float vTh;varying vec2 vXZ;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvTh=th;vXZ=position.xz;');
    s.fragmentShader='varying float vTh;varying vec2 vXZ;uniform sampler2D tS;uniform sampler2D tN;uniform mat3 normalMatrix;\n'+s.fragmentShader
     .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
      vec3 n1=texture2D(tN,vXZ*.55).rgb,n2=texture2D(tN,vXZ*1.7+.3).rgb;if(vTh<.012+n2.b*.02)discard;`)
     .replace('#include <color_fragment>',`vec2 su=(vXZ+${HW.toFixed(3)})/${(HW*2).toFixed(3)};vec4 sy=texture2D(tS,su);
      float wet=${under?'0.':'smoothstep(.09,.16,sy.a+(n2.b-.5)*.03)'};float soak=${under?'0.':'smoothstep(.004,.1,sy.a)*(1.-wet)'};
      vec3 sc=sy.rgb/max(sy.a,.02);sc=mix(sc,sc*sc,.35*smoothstep(.3,1.,sy.a));
      diffuseColor.rgb=mix(vec3(.86,.915,.97)*(.80+.26*n1.b),mix(vec3(1.),sc,.55),soak*.75);diffuseColor.rgb=mix(diffuseColor.rgb,sc,wet);`)
     .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.1,wet);')
     .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      {float e=.012;float ax=texture2D(tS,su+vec2(e,0.)).a-texture2D(tS,su-vec2(e,0.)).a,az=texture2D(tS,su+vec2(0.,e)).a-texture2D(tS,su-vec2(0.,e)).a;
      vec2 b=((n1.rg-.5)*1.5+(n2.rg-.5)*2.1)*(1.-wet*.93)+vec2(ax,az)*wet*1.1;normal=normalize(normal-normalize(normalMatrix*vec3(1.,0.,0.))*b.x-normalize(normalMatrix*vec3(0.,0.,1.))*b.y);}`)
     .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      totalEmissiveRadiance+=(1.-wet)*mix(vec3(.05,.085,.14),sc*.2,soak)+wet*sc*.1;totalEmissiveRadiance+=(1.-wet)*vec3(1.)*smoothstep(.80,.9,n2.b)*.25;`);};
  m.customProgramCacheKey=()=>'snow'+under;return m;
}
const PR=46,PA=120,pv=(PR+1)*(PA+1),snowG=new THREE.BufferGeometry(),underG=new THREE.BufferGeometry();
{const idx=[];for(let i=0;i<PR;i++)for(let j=0;j<PA;j++){const a=i*(PA+1)+j,b=a+PA+1;idx.push(a,a+1,b,b,a+1,b+1);}
  for(const g of[snowG,underG]){g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(pv*3),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(pv*3),3));g.setAttribute('th',new THREE.BufferAttribute(new Float32Array(pv),1));g.setIndex(idx);}}
const snow=solid(new THREE.Mesh(snowG,snowMat(false))),under=new THREE.Mesh(underG,snowMat(true));snow.frustumCulled=under.frustumCulled=false;B.add(snow,under);
const NF=2600,FL=[],fluff=new THREE.InstancedMesh(new THREE.OctahedronGeometry(1,0),new THREE.MeshStandardMaterial({roughness:.75,flatShading:true,emissive:'#22303f',emissiveIntensity:.7}),NF);fluff.frustumCulled=false;fluff.receiveShadow=true;B.add(fluff);
for(let i=0;i<NF;i++){const r=RI*.985*Math.sqrt(Math.random()),a=rnd(0,TAU);FL.push({x:Math.cos(a)*r,z:Math.sin(a)*r,s:rnd(.006,.017)*(Math.random()<.08?1.8:1),q:new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(0,6),rnd(0,6),rnd(0,6))),o:rnd(-.005,.012)});}
const WHITE=new THREE.Color('#f7fbff');
const hs=new Float32Array(N*N);
function rebuild(){
  // 살짝 부드럽게 한 높이로 면을 만든다
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=j*N+i;if(!inR[k]){hs[k]=0;continue;}let s=hh[k]*2,w=2;if(i>0&&inR[k-1]){s+=hh[k-1];w++;}if(i<N-1&&inR[k+1]){s+=hh[k+1];w++;}if(j>0&&inR[k-N]){s+=hh[k-N];w++;}if(j<N-1&&inR[k+N]){s+=hh[k+N];w++;}hs[k]=s/w;}
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=j*N+i;if(inR[k])continue;let s=0,w=0;for(let b=-2;b<=2;b++)for(let a=-2;a<=2;a++){const x=i+a,y=j+b;if(x<0||y<0||x>=N||y>=N)continue;const m=y*N+x;if(inR[m]){s+=hs[m];w++;}}hs[k]=w?s/w:RY;}
  const p=snowG.attributes.position,n=snowG.attributes.normal,t=snowG.attributes.th,q=underG.attributes.position,un=underG.attributes.normal,ut=underG.attributes.th;let k=0;
  for(let i=0;i<=PR;i++){const r=RI*i/PR,edge=smooth(.93,1,i/PR);for(let j=0;j<=PA;j++,k++){const a=j/PA*TAU,x=Math.cos(a)*r,z=Math.sin(a)*r,b=inner(r),w=samp(sa,x,z);let y=Math.max(b,samp(hs,x,z));const th=y-b;y=y-edge*Math.min(th,.05)+smooth(.06,.8,w)*.04;
    p.setXYZ(k,x,y,z);t.setX(k,th);const e=DX*1.2,gx=(samp(hs,x+e,z)-samp(hs,x-e,z))/(2*e),gz=(samp(hs,x,z+e)-samp(hs,x,z-e))/(2*e);const l=1/Math.hypot(gx,1,gz);n.setXYZ(k,-gx*l,l,-gz*l);
    q.setXYZ(k,x*1.0,b-.004,z);const s=.6*2.3*Math.pow(Math.max(r,.001)/RI,1.3)/RI,m=1/Math.hypot(s,1);un.setXYZ(k,Math.cos(a)*s*m,-m,Math.sin(a)*s*m);ut.setX(k,th);}}
  p.needsUpdate=n.needsUpdate=t.needsUpdate=q.needsUpdate=un.needsUpdate=ut.needsUpdate=true;
  const m=look.level?NF*.55|0:NF;for(let i=0;i<m;i++){const f=FL[i],y=samp(hs,f.x,f.z),th=y-inner(Math.hypot(f.x,f.z)),w=samp(sa,f.x,f.z);const s=th>.04?f.s*(1-smooth(.02,.09,w)):0;tm.compose(tv.set(f.x,y+f.o*.6,f.z),f.q,ts.set(Math.max(s*1.7,1e-5),Math.max(s*.55,1e-5),Math.max(s*1.2,1e-5)));fluff.setMatrixAt(i,tm);}
  fluff.count=m;fluff.instanceMatrix.needsUpdate=true;
}
for(let i=0;i<NF;i++)fluff.setColorAt(i,WHITE);
synT.colorSpace=THREE.NoColorSpace; // 색은 셰이더에서 곱셈 형태로 풀어 쓴다
function upSyrupLin(){const d=synT.image.data;for(let i=0;i<N*N;i++){const a=Math.min(1,sa[i]),k=a/Math.max(sa[i],1e-5);d[i*4]=sr[i]*k*255;d[i*4+1]=sg[i]*k*255;d[i*4+2]=sb[i]*k*255;d[i*4+3]=a*255;}synT.needsUpdate=true;}
function addSyrup(x,z,c,amt){const R=.21;for(let i=0;i<N*N;i++){if(!inR[i])continue;const d=Math.hypot(cx(i)-x,cz(i)-z);if(d>R)continue;const a=amt*(1-d/R);const room=Math.max(0,1.5-sa[i]);const t=Math.min(a,room);sa[i]+=t;sr[i]+=c.r*t;sg[i]+=c.g*t;sb[i]+=c.b*t;}flowT=2;dirtyS=2;}
let flowT=0;
function flow(){ // 진한 시럽이 아래로 흐른다
  na.fill(0);nr.fill(0);ng.fill(0);nb.fill(0);
  for(let j=1;j<N-1;j++)for(let i=1;i<N-1;i++){const k=j*N+i,a=sa[k];if(a<.004){na[k]+=a;nr[k]+=sr[k];ng[k]+=sg[k];nb[k]+=sb[k];continue;}
    const gx=hs[k+1]-hs[k-1],gz=hs[k+N]-hs[k-N],s=Math.abs(gx)+Math.abs(gz)+1e-5,st=Math.min(1,s/(DX*1.6)),hold=.3+.22*(rough[k]-1),mv=Math.max(0,a-hold)*.42*st,f=mv/a;
    let kx=k+(gx>0?-1:1),kz=k+(gz>0?-N:N);if(!inR[kx])kx=k;if(!inR[kz])kz=k;const px=Math.abs(gx)/s,pz=1-px;
    const put=(m,q)=>{na[m]+=a*q;nr[m]+=sr[k]*q;ng[m]+=sg[k]*q;nb[m]+=sb[k]*q;};put(k,1-f);put(kx,f*px);put(kz,f*pz);}
  sa.set(na);sr.set(nr);sg.set(ng);sb.set(nb);dirtyS=2;dirtyH=Math.max(dirtyH,1);
}



// ---------- 손가락이 닿은 눈 ----------
const lo=new V3(),ld=new V3(),hp=new V3();
function hitSnow(x,y){ // 손가락이 닿은 눈 위의 자리 (그릇 기준 좌표)
  const r=rayAt(x,y);B.updateMatrixWorld();lo.copy(r.origin);B.worldToLocal(lo);ld.copy(r.origin).add(r.direction);B.worldToLocal(ld);ld.sub(lo).normalize();
  let t=(2.4-lo.y)/ld.y;for(let i=0;i<150;i++,t+=.022){hp.copy(lo).addScaledVector(ld,t);const R=Math.hypot(hp.x,hp.z);if(R<RI*.97&&hp.y<=samp(hs,hp.x,hp.z)+.01)return {p:hp.clone(),n:up3};if(hp.y<.3)break;}return null;
}
function aim(x,y,m=.72){const h=hitSnow(x,y);if(h)return h;planeAt(x,y,B.position.z,hp);const dx=hp.x-B.position.x,hy=hp.y-B.position.y;if(Math.abs(dx)>2.1||hy<.35||hy>3.6)return null;
  const X=clamp(dx,-m,m),top=samp(hs,0,0)*(1-Math.abs(X)*.35),Z=hy>top?0:Math.min(.6,Math.sqrt(Math.max(0,.66-X*X)));hp.set(B.position.x+X,B.position.y,B.position.z+Z);B.worldToLocal(hp);hp.y=samp(hs,hp.x,hp.z);return {p:hp.clone(),n:up3};}
const tops=[];
function dropTop(h,p){let {x,z}=p;
  for(let n=0;n<8;n++){const y=samp(hs,x,z);for(const u of tops){const dx=x-u.x,dz=z-u.z,dy=y-samp(hs,u.x,u.z),d=Math.hypot(dx,dy,dz),R=(u.k.r+h.k.r)*.9;if(d<R){const l=Math.hypot(dx,dz)+1e-3,m=(R-d)*.55;x+=dx/l*m;z+=dz/l*m;}}const q=Math.hypot(x,z);if(q>.84){x*=.84/q;z*=.84/q;}}
  const o=h.o,w=new V3();o.getWorldPosition(w);o.removeFromParent();B.add(o);B.worldToLocal(w);o.position.set(x,Math.max(w.y,samp(hs,x,z)+.35),z);tops.push({o,k:h.k,x,z,v:0,fall:true,sq:0,sv:0,rot:h.spin});}
function topStep(dt){for(const t of tops){
    if(t.fall){t.v-=9*dt;t.o.position.y+=t.v*dt;let y=samp(hs,t.x,t.z)+t.k.sit;for(const u of tops)if(u!==t&&!u.fall){const d=Math.hypot(u.x-t.x,u.z-t.z),R=(u.k.r+t.k.r)*.86;if(d<R*.6)y=Math.max(y,Math.min(y+.16,u.o.position.y+Math.sqrt(R*R-d*d)*.6));}
      if(t.o.position.y<=y){t.o.position.y=y;t.fall=false;t.sv=-7;
        const e=.05,gx=(samp(hs,t.x+e,t.z)-samp(hs,t.x-e,t.z))/(2*e),gz=(samp(hs,t.x,t.z+e)-samp(hs,t.x,t.z-e))/(2*e);const n=new V3(-gx,1/t.k.tilt,-gz).normalize();t.o.quaternion.setFromUnitVectors(up3,n);if(t.k.tilt>.4)t.o.rotateY(t.rot);else t.o.rotateZ(Math.sin(t.rot)*.35);
        addSnow(t.x,t.z,-.05,t.k.r*.7);landed(loc(t.o.position,wc));if(tops.length>34){const u=tops.shift();B.remove(u.o);}}}
    else if(t.sq||t.sv){t.sv+=(-t.sq*420-t.sv*15)*dt;t.sq+=t.sv*dt;const s=clamp(t.sq,-.35,.35);t.o.scale.set(1-s*.5,1+s,1-s*.5);if(Math.abs(t.sq)<.002&&Math.abs(t.sv)<.02){t.sq=t.sv=0;t.o.scale.set(1,1,1);}}}}
const treat={B,tops,box:{y0:.6,y1:1.85,hw:.9},hit:hitSnow,aim,drop:dropTop,
  random(){const a=rnd(0,TAU),r=rnd(.05,.55),q=new V3(Math.cos(a)*r,0,Math.abs(Math.sin(a)*r)).applyAxisAngle(up3,-B.rotation.y);q.y=samp(hs,q.x,q.z);return {p:q,n:up3};},
  pour(noz){wc.copy(noz);B.worldToLocal(wc);return Math.hypot(wc.x,wc.z)<RI*.95?{p:new V3(wc.x,samp(hs,wc.x,wc.z),wc.z),n:up3}:null;},
  syrup:(p,n,c,amt)=>addSyrup(p.x,p.z,c,amt),jiggle(q){snow.scale.set(1+q*.12,1-q*.5,1+q*.12);},
  step(dt){if(flowT>0){flowT-=dt;flow();flow();}topStep(dt);if(dirtyH>0){dirtyH--;rebuild();}if(dirtyS>0){dirtyS--;upSyrupLin();}},
  reset(){for(const t of tops)B.remove(t.o);tops.length=0;flowT=0;hh.set(bb);sa.fill(0);sr.fill(0);sg.fill(0);sb.fill(0);upSyrupLin();hs.set(hh);dirtyH=2;}};
const TOTAL=20; // 손잡이를 약 3바퀴. 꾹 누르기만 해도 저절로 돈다
const land=p=>{const lx=p.x-B.position.x,lz=p.z-B.position.z,R=Math.hypot(lx,lz);if(R<RI*.95&&p.y<=samp(hs,lx,lz)+B.position.y){addSnow(lx,lz,rnd(.05,.085),rnd(.07,.13));if(Math.random()<.12)puff(p.x,p.y,p.z,.7);return true;}return p.y<.4;};
const S={grind:{text:'손잡이를 빙글빙글 돌려요',demoText:'이렇게 빙글빙글!',wait:1.9,demos:99,demoT:2.7,ready:()=>!G.fly&&G.p<1,down(){wh.down();},move(x,y,dx,dy,l){if(!G.fly)wh.move(x,y,dx,dy,l);},demo:(a,k,dt)=>wh.demo(a,k,dt),
  step(dt,t){
    const d=wh.step(dt,G.p<1,G.p);if(d&&G.p<1){const q=Math.min(d/TOTAL,1-G.p);G.p+=q;eatIce(q*NI);G.owe+=q*840;}
    G.shake=wh.spin*.008;HEAD.rotation.z=Math.sin(t*31)*.006*wh.spin;HEAD.position.y=3.5+Math.sin(t*47)*.012*wh.spin;hopperCone.rotation.y=wh.ang*1.4;eyes.shut=G.fly>0;eyes.dx=wh.spin*.03*Math.cos(wh.ang);
    iceStep(Math.min(dt,.033),wh.spin);
    for(let n=0;n<8&&G.owe>=1;n++){G.owe--;const a=rnd(0,TAU),r=.27*Math.sqrt(Math.random()),dr=t*1.3;spawn({x:Math.cos(a)*r,z:.15+Math.sin(a)*r,y:2.36,vx:Math.cos(a)*r*1.3+Math.cos(dr)*.75*G.p+Math.cos(a+2)*rnd(0,1.5),vz:Math.sin(a)*r*1.3+Math.sin(dr)*.75*G.p+Math.sin(a+2)*rnd(0,1.5),vy:-rnd(.5,1.4),s:rnd(.018,.05),t:3,k:1,land});}
    SND.crunch(G.p<1?wh.spin:0,dt);for(let k=0;k<5;k++)relax();
    if(G.p>=1){if(G.owe<1)G.settle+=dt;if(G.settle>.7)flyOut(dt,BIN);}}},...DECO};
export default {root,M:[M],treat,S,order:['grind','syrup','top','done'],tops:[0,1,2,3],nb:()=>5,
  bite(i){const q=[[.3,.35],[-.35,.3],[.35,-.2],[-.3,-.25],[0,0]][i],s=new V3(q[0],0,q[1]).applyAxisAngle(up3,-B.rotation.y),e=(i+1)/5;for(let k=0;k<N*N;k++)if(inR[k]){const d=Math.hypot(cx(k)-s.x,cz(k)-s.z);hh[k]=lerp(hh[k],bb[k],i===4?1:Math.min(1,.16+.95*Math.exp(-d*d/.16)));}dirtyH=3;s.y=1.5-e*.6;return {tops:[s,i?9:.5],puff:'#ffffff',y:1.5};},look:[0,2,0],
  cam:{grind:{at:[.68,2.62,0],w:5.2,h:6.9,el:.17,az:-.05,sh:.2}},
  reset(){G.p=0;G.owe=0;G.settle=0;B.position.copy(BIN);fillIce();wh.reset();eyes.shut=false;},
  step(dt){if(G.st!=='grind')eyes.shut=false;if(G.st==='grind'?G.p<.05:0)return;G.mv=(G.mv||0)-dt;if(G.mv<0){G.mv=wh.spin>.2&&G.st==='grind'?.16:.7;if(hh[(N*N/2+N/2)|0]>.5){const a=rnd(0,TAU);mist(B.position.x+Math.cos(a)*.8,B.position.y+rnd(.9,1.3),B.position.z+Math.sin(a)*.8,Math.cos(a)*.25);}}}};
window.__bs={hh,hs,sa,tops,ICE};
