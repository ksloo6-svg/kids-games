/* 3D 게임 공통 화질 도구 (three.js r160 기준, 외부 파일 없음). 사용법과 기준은 GUIDE.md.
   느낌: 빛을 잘 받은 장난감. 주변 빛 + 부드러운 그림자 + 둥근 모서리 + 폰이 느리면 화질 자동 낮춤.

   import * as THREE from './three.module.min.js';
   import {createLook} from '../common/look3d.js?v=1';
   const look=createLook(THREE,{canvas,scene,onQuality:resize});   // renderer는 look.renderer
   const m=look.solid(new THREE.Mesh(look.toyBrick(.5,.22,.32),look.mat('#ff5a5a')));
   매 프레임: look.follow(x,y,z); look.sky.position.copy(camera.position); look.tick(now); look.renderer.render(scene,camera);

   주의: 기존 게임에 넣으면 MeshLambertMaterial도 톤이 조금 바뀐다. 재질을 look.mat으로 함께 바꾸고 전후 화면을 비교할 것. */

// 원색이 탁해지지 않는 톤 매핑 (Khronos PBR Neutral). r160에는 없어서 Custom 자리에 넣는다.
const NEUTRAL=`vec3 CustomToneMapping( vec3 color ) {
  color*=toneMappingExposure;
  float x=min(color.r,min(color.g,color.b));
  float o=x<0.08?x-6.25*x*x:0.04;color-=o;
  float p=max(color.r,max(color.g,color.b));
  if(p<0.76)return color;
  float d=1.0-0.76;float np=1.0-d*d/(p+d-0.76);color*=np/p;
  float g=1.0-1.0/(0.15*(p-np)+1.0);
  return mix(color,vec3(np),g);
}`;

export const QUALITY=[
  {name:'높음',ratio:2,shadow:2048},
  {name:'보통',ratio:1.5,shadow:1024},
  {name:'가볍게',ratio:1.1,shadow:1024}];

export function createLook(THREE,o){
  const scene=o.scene;
  // 게임의 Math.random 순서를 건드리지 않게 따로 쓰는 난수
  let seed=7;const rnd=(a,b)=>{seed=(seed*16807)%2147483647;return a+seed/2147483647*(b-a);};

  const chunk=THREE.ShaderChunk.tonemapping_pars_fragment;
  THREE.ShaderChunk.tonemapping_pars_fragment=chunk.replace('vec3 CustomToneMapping( vec3 color ) { return color; }',NEUTRAL);
  const renderer=o.renderer||new THREE.WebGLRenderer({canvas:o.canvas,antialias:true,stencil:!!o.stencil});
  renderer.toneMapping=THREE.CustomToneMapping;
  renderer.toneMappingExposure=o.exposure||1.17;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;

  // ---------- 하늘과 안개 ----------
  const S=Object.assign({top:'#4da8ff',horizon:'#ccf0ff',bottom:'#6bc2fa'},o.sky||{});
  const rgb=h=>{const n=parseInt(h.slice(1),16);return `vec3(${[n>>16,n>>8&255,n&255].map(v=>(v/255).toFixed(4)).join(',')})`;};
  scene.fog=new THREE.Fog(o.fog||'#c8eeff',o.fogNear||28,o.fogFar||78);
  const sky=new THREE.Mesh(new THREE.SphereGeometry(o.skyRadius||90,24,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,
    vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 d;void main(){float h=normalize(d).y;vec3 mid=${rgb(S.horizon)};
      gl_FragColor=vec4(h>0.?mix(mid,${rgb(S.top)},smoothstep(0.,.7,h)):mix(mid,${rgb(S.bottom)},smoothstep(0.,.75,-h)),1.);}`}));
  sky.renderOrder=-1;scene.add(sky);

  // ---------- 주변 빛: 하늘과 큰 조명판이 물체에 비친다 ----------
  {
    const es=new THREE.Scene(),geo=new THREE.SphereGeometry(20,24,16),pos=geo.attributes.position,col=[];
    const up=new THREE.Color('#cfe6ff'),mid=new THREE.Color('#ffffff'),down=new THREE.Color('#ffdcb0'),t=new THREE.Color();
    for(let i=0;i<pos.count;i++){const h=pos.getY(i)/20;t.copy(mid).lerp(h>0?up:down,Math.min(1,Math.abs(h)*1.3)).multiplyScalar(h>0?.5:.34);col.push(t.r,t.g,t.b);}
    geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
    es.add(new THREE.Mesh(geo,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide})));
    for(const [x,y,z,w,h,p] of[[6,12,3,8,5,6.5],[-11,6,5,4,7,3],[2,7,-13,12,3,2.2]]){
      const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(1,.97,.9).multiplyScalar(p),side:THREE.DoubleSide}));
      m.position.set(x,y,z);m.lookAt(0,0,0);es.add(m);
    }
    const pm=new THREE.PMREMGenerator(renderer);scene.environment=pm.fromScene(es,.03).texture;pm.dispose();
    es.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.dispose();}});
  }

  // ---------- 해와 그림자: 주인공 둘레만 그린다 ----------
  const area=o.shadowArea||11;
  const sun=new THREE.DirectionalLight(o.sunColor||'#fff1d8',o.sun||2.75);scene.add(sun,sun.target);
  sun.castShadow=true;sun.shadow.bias=-.0004;sun.shadow.normalBias=.03;sun.shadow.radius=3.5;
  Object.assign(sun.shadow.camera,{left:-area,right:area,top:area,bottom:-area,near:1,far:46});
  const dir=new THREE.Vector3(...(o.sunDir||[8.5,14,4.5])).normalize();
  function follow(x,y,z){ // 반 칸 단위로만 옮겨서 그림자가 떨리지 않게
    const q=v=>Math.round(v*2)/2;sun.target.position.set(q(x),q(y),q(z));sun.position.copy(dir).multiplyScalar(24).add(sun.target.position);
  }
  follow(0,0,0);

  // ---------- 재질과 모양 ----------
  const mats={};
  function mat(hex,opts){const k=hex+(opts?JSON.stringify(opts):'');return mats[k]||(mats[k]=new THREE.MeshStandardMaterial(Object.assign({color:hex,roughness:.38,metalness:0},opts||{})));}
  const solid=m=>{m.castShadow=true;m.receiveShadow=true;return m;};
  // 모서리가 둥근 상자. uv는 놓인 자리(x,z)라서 matTexture를 바로 입힐 수 있다.
  function rbox(w,h,d,r,n=2){
    r=Math.min(r,w/2,h/2,d/2);
    const seg=n*2+1,g=new THREE.BoxGeometry(1,1,1,seg,seg,seg),p=g.attributes.position,nm=g.attributes.normal,uv=g.attributes.uv,v=new THREE.Vector3(),s1=.5/seg;
    const f=a=>Math.max(0,Math.abs(a)-s1)/(.5-s1)*Math.sign(a);
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i);const sx=Math.sign(v.x),sy=Math.sign(v.y),sz=Math.sign(v.z);
      v.set(f(v.x),f(v.y),f(v.z)).normalize();
      p.setXYZ(i,sx*(w/2-r)+v.x*r,sy*(h/2-r)+v.y*r,sz*(d/2-r)+v.z*r);nm.setXYZ(i,v.x,v.y,v.z);uv.setXY(i,p.getX(i),p.getZ(i));
    }
    return g;
  }
  // 여러 모양을 하나로 합쳐 그리는 횟수를 줄인다 (같은 재질끼리만)
  function merge(list){
    const P=[],N=[],I=[];let k=0;
    for(const g of list){const p=g.attributes.position,n=g.attributes.normal;for(const v of p.array)P.push(v);for(const v of n.array)N.push(v);
      if(g.index)for(const i of g.index.array)I.push(i+k);else for(let i=0;i<p.count;i++)I.push(i+k);k+=p.count;g.dispose();}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setIndex(I);return g;
  }
  // 위에 동그란 돌기가 두 개 있는 장난감 블록
  function toyBrick(w,h,d,r=.05,n=2){
    const L=[rbox(w,h,d,r,n)];
    for(const s of[-1,1]){const c=new THREE.CylinderGeometry(w*.14,w*.15,h*.27,14);c.translate(s*w*.24,h/2+h*.11,0);L.push(c);}
    return merge(L);
  }
  const canvasTex=(w,draw)=>{const c=document.createElement('canvas');c.width=c.height=w;draw(c.getContext('2d'),w);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;};
  // 발밑에 까는 부드러운 그림자 (PlaneGeometry에 입혀 바닥 바로 위에)
  let blobM=null;
  function blob(size){
    blobM=blobM||new THREE.MeshBasicMaterial({transparent:true,opacity:.75,depthWrite:false,map:canvasTex(64,g=>{
      const r=g.createRadialGradient(32,32,2,32,32,32);r.addColorStop(0,'rgba(60,40,70,.6)');r.addColorStop(.5,'rgba(60,40,70,.28)');r.addColorStop(1,'rgba(60,40,70,0)');g.fillStyle=r;g.fillRect(0,0,64,64);})});
    const m=new THREE.Mesh(new THREE.PlaneGeometry(size,size),blobM);m.rotation.x=-Math.PI/2;m.position.y=.02;return m;
  }
  // 놀이방 매트 무늬. 회색조라서 바닥 색(material.color)과 곱해진다. tile = 무늬 한 장의 크기(가로, 세로)
  function matTexture(tileX=2.5,tileZ=tileX){
    const t=canvasTex(512,g=>{
      const rr=(x,y,w,r)=>{g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+w,r);g.arcTo(x+w,y+w,x,y+w,r);g.arcTo(x,y+w,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();g.fill();};
      g.fillStyle='#d2d2d2';g.fillRect(0,0,512,512);
      for(let i=0;i<2;i++)for(let j=0;j<2;j++){g.fillStyle=(i+j)%2?'#ffffff':'#ececec';rr(i*256+4,j*256+4,248,34);}
      for(let i=0;i<2600;i++){g.fillStyle=rnd(0,1)>.5?'rgba(255,255,255,.35)':'rgba(120,100,90,.05)';g.fillRect(rnd(0,512),rnd(0,512),2,2);}});
    t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1/tileX,1/tileZ);t.anisotropy=8;return t;
  }

  // ---------- 화질 자동 조절: 3초 내리 느리면 한 단계 낮춘다 ----------
  let level=0,frames=0,t0=0,slow=0,fps=0;
  function setQuality(q){
    level=Math.max(0,Math.min(QUALITY.length-1,q));const Q=QUALITY[level];
    renderer.setPixelRatio(Math.min(Q.ratio,window.devicePixelRatio||1));
    if(sun.shadow.mapSize.x!==Q.shadow){sun.shadow.mapSize.setScalar(Q.shadow);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}}
    if(o.onQuality)o.onQuality(level,Q);
  }
  function tick(now){
    if(!t0){t0=now;return;}
    frames++;const d=now-t0;if(d<1000)return;
    const f=frames*1000/d;frames=0;t0=now;
    if(d>1600||document.hidden){slow=0;return;} // 앱을 나갔다 온 경우는 세지 않음
    fps=Math.round(f);slow=f<(o.minFps||40)?slow+1:0;
    if(slow>=3&&level<QUALITY.length-1){slow=0;setQuality(level+1);}
  }
  { // 시작할 때는 onQuality를 부르지 않는다 (게임의 resize가 아직 준비되기 전일 수 있음)
    level=o.quality||0;const Q=QUALITY[level];renderer.setPixelRatio(Math.min(Q.ratio,window.devicePixelRatio||1));sun.shadow.mapSize.setScalar(Q.shadow);
  }
  return {renderer,scene,sky,sun,follow,mat,solid,rbox,merge,toyBrick,blob,matTexture,tick,setQuality,
    get level(){return level;},get fps(){return fps;}};
}
