/* 효과: 알갱이(불꽃·연기·별·색종이), 후미등 빛줄기, 부스터 불꽃, 스치는 선, 가장자리 흐림. */
import * as THREE from '../three.module.min.js';
import {mkFrame} from './track.js';
const V3=THREE.Vector3;
export const DOT=0,FLARE=1,PUFF=2,STAR=3,PAPER=4,RING=5,STREAK=6,DROP=7;

function atlas(){
  const c=document.createElement('canvas');c.width=512;c.height=256;const g=c.getContext('2d'),at=(i,f)=>{g.save();g.translate((i%4)*128+64,(i>>2)*128+64);f();g.restore();};
  const rad=(r,st)=>{const q=g.createRadialGradient(0,0,0,0,0,r);st.forEach(([a,b])=>q.addColorStop(a,`rgba(255,255,255,${b})`));g.fillStyle=q;g.fillRect(-64,-64,128,128);};
  at(0,()=>rad(62,[[0,1],[.18,.85],[.45,.32],[.75,.08],[1,0]]));
  at(1,()=>{rad(60,[[0,1],[.10,.7],[.3,.16],[1,0]]);for(let i=0;i<2;i++){g.rotate(Math.PI/2);const q=g.createLinearGradient(-60,0,60,0);q.addColorStop(0,'rgba(255,255,255,0)');q.addColorStop(.5,'rgba(255,255,255,1)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.beginPath();g.moveTo(-60,0);g.lineTo(0,-5);g.lineTo(60,0);g.lineTo(0,5);g.fill();}});
  at(2,()=>{for(const [x,y,r] of[[-16,6,34],[18,8,32],[0,-14,36],[2,14,34]]){const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'rgba(255,255,255,.75)');q.addColorStop(.6,'rgba(255,255,255,.35)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.beginPath();g.arc(x,y,r,0,7);g.fill();}});
  at(3,()=>{g.fillStyle='#fff';g.lineJoin='round';g.strokeStyle='#fff';g.lineWidth=12;g.beginPath();for(let i=0;i<10;i++){const r=i%2?22:48,a=i/10*Math.PI*2-Math.PI/2;g[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r);}g.closePath();g.fill();g.stroke();});
  at(4,()=>{g.fillStyle='#fff';g.fillRect(-46,-28,92,56);});
  at(5,()=>{g.strokeStyle='#fff';g.lineWidth=9;g.beginPath();g.arc(0,0,48,0,7);g.stroke();});
  at(6,()=>{const q=g.createLinearGradient(0,-60,0,60);q.addColorStop(0,'rgba(255,255,255,0)');q.addColorStop(.35,'rgba(255,255,255,1)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.beginPath();g.ellipse(0,0,9,60,0,0,7);g.fill();});
  at(7,()=>{g.fillStyle='rgba(255,255,255,.55)';g.beginPath();g.arc(0,0,40,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(-12,-14,12,0,7);g.fill();});
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.NoColorSpace;t.generateMipmaps=true;return t;
}

/* 알갱이: 한 번에 그리는 네모판 묶음. add=1이면 빛처럼 더해지고 0이면 불투명 */
export class Sprites{
  constructor(scene,max=520){
    this.max=max;this.list=[];const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);
    const mk=(n,k)=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(max*n),n);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(k,a);return a;};
    this.aP=mk(4,'iP');this.aC=mk(4,'iC');this.aX=mk(4,'iX');g.instanceCount=0;this.g=g;
    this.m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendEquation:THREE.AddEquation,uniforms:{t:{value:atlas()}},
      vertexShader:`attribute vec4 iP,iC,iX;varying vec2 vU;varying vec4 vC;varying float vA;
        void main(){vec4 mv=viewMatrix*vec4(iP.xyz,1.);float c=cos(iX.x),s=sin(iX.x);vec2 q=position.xy*vec2(1.,iX.w);mv.xy+=vec2(q.x*c-q.y*s,q.x*s+q.y*c)*iP.w;gl_Position=projectionMatrix*mv;
          float i=iX.y;vec2 cell=vec2(mod(i,4.),1.-floor(i/4.));vU=(cell+position.xy*.49+.5)*vec2(.25,.5);vC=iC;vA=iX.z;}`,
      fragmentShader:`uniform sampler2D t;varying vec2 vU;varying vec4 vC;varying float vA;void main(){float a=texture2D(t,vU).a*vC.a;if(a<.004)discard;gl_FragColor=vec4(vC.rgb*a,a*(1.-vA));}`}));
    this.m.frustumCulled=false;this.m.renderOrder=20;scene.add(this.m);this.n=0;
  }
  // o:{p,v,life,s0,s1,c:[r,g,b],a,tex,add,g(중력),drag,rot,vr,st(세로 늘임)}
  add(o){if(this.list.length>this.max-90)this.list.shift();o.t=0;this.list.push(o);}
  // 이번 프레임만 보이는 빛
  now(x,y,z,s,r,g,b,a,tex=0,add=1,rot=0,st=1){const i=this.n;if(i>=this.max)return;this.aP.setXYZW(i,x,y,z,s);this.aC.setXYZW(i,r,g,b,a);this.aX.setXYZW(i,rot,tex,add,st);this.n++;}
  begin(){this.n=0;}
  end(dt){
    const L=this.list;let k=0;
    for(let i=0;i<L.length;i++){const o=L[i];o.t+=dt;if(o.t>=o.life)continue;L[k++]=o;const v=o.v,p=o.p;if(v){if(o.g)v.y-=o.g*dt;if(o.drag){const d=Math.exp(-o.drag*dt);v.multiplyScalar(d);}p.addScaledVector(v,dt);}if(o.vr)o.rot=(o.rot||0)+o.vr*dt;
      const q=o.t/o.life,a=(o.a===undefined?1:o.a)*(o.fade===0?1:q<.12?q/.12:1-Math.pow((q-.12)/.88,o.fade||1.4));this.now(p.x,p.y,p.z,o.s0+(o.s1-o.s0)*q,o.c[0],o.c[1],o.c[2],a,o.tex||0,o.add===undefined?1:o.add,o.rot||0,o.st?o.st*(o.flip?Math.abs(Math.cos(o.t*o.flip+(o.ph||0))):1):o.flip?Math.abs(Math.cos(o.t*o.flip+(o.ph||0))):1);}
    L.length=k;this.g.instanceCount=this.n;for(const a of[this.aP,this.aC,this.aX]){a.updateRange.offset=0;a.updateRange.count=this.n*4;a.needsUpdate=true;}
  }
  clear(){this.list.length=0;}
}

/* 후미등 빛줄기: 차마다 두 줄 */
export class Trails{
  constructor(scene,n,seg=13){
    this.seg=seg;this.n=n;const vN=n*2*seg*2,g=new THREE.BufferGeometry();this.p=new THREE.BufferAttribute(new Float32Array(vN*3),3);this.c=new THREE.BufferAttribute(new Float32Array(vN*4),4);this.p.setUsage(THREE.DynamicDrawUsage);this.c.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position',this.p);g.setAttribute('col',this.c);const I=[];for(let k=0;k<n*2;k++)for(let j=0;j<seg-1;j++){const a=k*seg*2+j*2;I.push(a,a+1,a+2,a+1,a+3,a+2);}g.setIndex(I);
    this.m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,vertexShader:'attribute vec4 col;varying vec4 c;varying float e;void main(){c=col;e=mod(float(gl_VertexID),2.)*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec4 c;varying float e;void main(){float a=c.a*(1.-e*e*.75);gl_FragColor=vec4(c.rgb*a,a*.45);}'}));
    this.m.frustumCulled=false;this.m.renderOrder=12;scene.add(this.m);this.fr=mkFrame();
  }
  /* i번째 차. hist(k)→[s,u,h] 뒤로 k번째 자리. x=후미등 옆 거리, w=굵기 */
  set(i,P,hist,x,w,col,alpha){
    const {seg,fr}=this;for(let q=0;q<2;q++)for(let j=0;j<seg;j++){const [s,u,h]=hist(j),b=(i*2+q)*seg*2+j*2,f=j/(seg-1),a=alpha*(1-f)*(1-f);P.frame(s,u+(q?x:-x),h+.10,fr);const ww=w*(1-.35*f);
      this.p.setXYZ(b,fr.p.x-fr.r.x*ww,fr.p.y-fr.r.y*ww,fr.p.z-fr.r.z*ww);this.p.setXYZ(b+1,fr.p.x+fr.r.x*ww,fr.p.y+fr.r.y*ww,fr.p.z+fr.r.z*ww);this.c.setXYZW(b,col[0],col[1],col[2],a);this.c.setXYZW(b+1,col[0],col[1],col[2],a);}
  }
  flush(){this.p.needsUpdate=this.c.needsUpdate=true;}
}

/* 부스터 불꽃: 배기구에서 나오는 두 줄기 */
export function makeFlame(){
  const g=new THREE.CylinderGeometry(.05,.17,1,12,6,true);g.translate(0,-.5,0);g.rotateX(-Math.PI/2);// 뿌리는 z=0, 끝은 z=+1
  const u={uT:{value:0},uA:{value:0}};
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,toneMapped:false,blending:THREE.AdditiveBlending,uniforms:u,vertexShader:'uniform float uT,uA;varying float k;varying float r;void main(){vec3 p=position;k=p.z;float w=.75+.25*sin(uT*47.+k*9.)+.12*sin(uT*83.);p.xy*=mix(1.15,.10,k*k)*(1.+.5*sin(min(k*3.2,3.1)))*.95;p.z*=(1.5+1.7*uA)*w;vec4 v=modelViewMatrix*vec4(p,1.);vec3 n=normalize(normalMatrix*vec3(normal.xy,0.));r=abs(dot(n,normalize(-v.xyz)));gl_Position=projectionMatrix*v;}',
    fragmentShader:'uniform float uA;varying float k,r;void main(){vec3 c=mix(vec3(.85,1.,1.),vec3(.05,.55,1.),smoothstep(0.,.45,k));c=mix(c,vec3(.25,.15,1.),smoothstep(.5,1.,k));float a=(1.-smoothstep(.25,1.,k))*(.35+.65*r)*uA;gl_FragColor=vec4(c*a*1.5,1.);}'});
  const grp=new THREE.Group();grp.userData.u=u;grp.add(new THREE.Mesh(g,m),new THREE.Mesh(g,m));grp.children.forEach(c=>{c.renderOrder=14;c.frustumCulled=false;});grp.visible=false;return grp;
}

/* 옆으로 스쳐 가는 하얀 선 */
export class SpeedLines{
  constructor(cam,n=34){
    const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,0,0,1,0,0,1,0,1,-1,0,1],3));g.setIndex([0,1,2,0,2,3]);const a=new Float32Array(n*4);let s=3;const r=()=>(s=s*16807%2147483647)/2147483647;for(let i=0;i<n;i++){const t=r()*Math.PI*2;a[i*4]=t;a[i*4+1]=2.6+r()*5;a[i*4+2]=r();a[i*4+3]=.6+r()*.8;}
    g.setAttribute('q',new THREE.InstancedBufferAttribute(a,4));g.instanceCount=n;this.u={uT:{value:0},uA:{value:0}};
    this.m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,toneMapped:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:this.u,vertexShader:'attribute vec4 q;uniform float uT;varying float a;void main(){float z=-70.+fract(q.z+uT*q.w*.55)*68.;vec3 c=vec3(cos(q.x)*q.y,sin(q.x)*q.y*.8+.4,z-position.z*7.*q.w);vec2 t=vec2(-sin(q.x),cos(q.x))*.016;c.xy+=t*position.x;a=smoothstep(-70.,-40.,z)*(1.-smoothstep(-9.,-3.,z))*(1.-position.z);gl_Position=projectionMatrix*vec4(c,1.);}',fragmentShader:'uniform float uA;varying float a;void main(){gl_FragColor=vec4(vec3(.85,.93,1.)*a*uA,1.);}'}));
    this.m.frustumCulled=false;this.m.renderOrder=30;cam.add(this.m);
  }
  tick(dt,k){this.u.uT.value+=dt*(.6+k);this.u.uA.value=Math.max(0,k-.45)*.75;this.m.visible=this.u.uA.value>.01;}
}

/* 화면 가장자리를 가운데 쪽으로 흐린다 (빠를 때). 가운데는 그리지 않아 가볍다 */
export class EdgeBlur{
  constructor(renderer){
    this.r=renderer;this.scene=new THREE.Scene();this.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);this.size=new THREE.Vector2();this.at=new THREE.Vector2(0,0);
    this.u={t:{value:null},k:{value:0},c:{value:new THREE.Vector2(.5,.5)}};
    // 가운데가 뚫린 판
    const P=[],I=[],n=40;for(let i=0;i<=n;i++){const a=i/n*Math.PI*2,c=Math.cos(a),s=Math.sin(a),m=1/Math.max(Math.abs(c),Math.abs(s));P.push(c*.46,s*.40,0,c*m,s*m,0);if(i)I.push(i*2-2,i*2-1,i*2,i*2-1,i*2+1,i*2);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);
    this.m=new THREE.Mesh(g,new THREE.ShaderMaterial({depthTest:false,depthWrite:false,transparent:true,toneMapped:false,uniforms:this.u,vertexShader:'varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:`uniform sampler2D t;uniform float k;uniform vec2 c;varying vec2 v;void main(){vec2 u=v*.5+.5,d=c-u;float e=length(v*vec2(1.,.92)),m=smoothstep(.45,1.05,e);d*=k*m;float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5)*.12;vec3 s=vec3(0.);for(int i=0;i<8;i++)s+=texture2D(t,u+d*((float(i)+j)/7.)).rgb;gl_FragColor=vec4(s/8.,smoothstep(.45,.62,e));}`}));
    this.m.frustumCulled=false;this.scene.add(this.m);this.tex=null;
  }
  draw(k){
    if(k<.02)return;const r=this.r;r.getDrawingBufferSize(this.size);const w=this.size.x,h=this.size.y;
    if(!this.tex||this.tex.image.width!==w||this.tex.image.height!==h){if(this.tex)this.tex.dispose();this.tex=new THREE.FramebufferTexture(w,h);this.tex.minFilter=this.tex.magFilter=THREE.LinearFilter;this.tex.generateMipmaps=false;this.u.t.value=this.tex;}
    r.copyFramebufferToTexture(this.at,this.tex);this.u.k.value=k;const ac=r.autoClear;r.autoClear=false;r.render(this.scene,this.cam);r.autoClear=ac;
  }
}
