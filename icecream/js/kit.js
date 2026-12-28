// 3D 가게 공통 도구: 주방, 빛, 손가락, 시범, 손잡이, 시럽, 올리는 것, 손님. 메뉴는 bingsu/cup/cone/bar/shake.js
import * as SND from './sound.js';
import {createLook} from '../../common/look3d.js';
import * as THREE from '../three.module.min.js';

const $=i=>document.getElementById(i),V3=THREE.Vector3,PI=Math.PI,TAU=PI*2;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,rnd=(a,b)=>a+Math.random()*(b-a),smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);};
const damp=(a,b,k,dt)=>lerp(b,a,Math.exp(-k*dt));

const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(30,1,.5,70);
const look=createLook(THREE,{canvas:$('c'),scene,onQuality:resize,shadowArea:4.6,sun:2.35,sunDir:[-5,11,8],exposure:1.25,fog:'#ffe9ef',fogNear:60,fogFar:90,sky:{top:'#ffe3ec',horizon:'#fff1ea',bottom:'#ffe3ec'}});
const {renderer,mat,solid,rbox}=look;
look.sun.shadow.radius=5;look.follow(0,1.5,1);scene.add(new THREE.HemisphereLight('#fff3f0','#ffd3e0',.55));

// ---------- 도우미 ----------
const mesh=(g,m,x=0,y=0,z=0,p)=>{const o=solid(new THREE.Mesh(g,m));o.position.set(x,y,z);if(p)p.add(o);return o;};
const ball=(r,m,x,y,z,p,sx=1,sy=1,sz=1)=>{const o=mesh(new THREE.SphereGeometry(r,28,20),m,x,y,z,p);o.scale.set(sx,sy,sz);return o;};
const tex=(w,h,draw,rep)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;};
const lathe=(pts,seg=48)=>new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),seg);
const clay=(c,r=.42)=>mat(c,{roughness:r});
const softDisc=tex(64,64,(g)=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.4,'rgba(255,255,255,.45)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);});
// 유리: 가장자리는 진하고 가운데는 비친다. 반짝임은 그대로 남긴다.
function glass(color,a0=.1,a1=.7,o={}){
  const m=new THREE.MeshStandardMaterial(Object.assign({color,roughness:.06,metalness:0,transparent:true,depthWrite:false,envMapIntensity:1.25},o));
  m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`float fr=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.);
    float sp=dot(reflectedLight.directSpecular+reflectedLight.indirectSpecular,vec3(.3333));
    diffuseColor.a=clamp(mix(${a0.toFixed(3)},${a1.toFixed(3)},fr)+sp*.9,0.,1.);
    #include <opaque_fragment>`);};
  m.customProgramCacheKey=()=>'glass'+a0+a1;return m;
}
function glassPair(geo,color,a0,a1,p,order){ // 뒷면 먼저, 앞면 나중
  for(const [side,k] of[[THREE.BackSide,0],[THREE.FrontSide,1]]){const o=new THREE.Mesh(geo,glass(color,a0,a1,{side}));o.renderOrder=order+k*4;p.add(o);}
}

const wallM=[];
// ---------- 뒷벽: 한 번만 그려서 흐리게 만든 그림을 벽에 붙인다 (사진처럼 뒤가 흐려 보임) ----------
{
  const W=26,H=15,S=new THREE.Scene();S.environment=scene.environment;
  const wall=tex(512,512,(g)=>{g.fillStyle='#ffe9df';g.fillRect(0,0,512,512);g.fillStyle='#ffd9d3';for(let i=0;i<4;i++)for(let j=0;j<4;j++){g.beginPath();g.arc(i*128+(j%2?96:32),j*128+64,17,0,7);g.fill();}},true);wall.repeat.set(W/5,H/5);
  mesh(new THREE.PlaneGeometry(W,H),new THREE.MeshStandardMaterial({map:wall,roughness:.9}),0,H/2,0,S);
  const soft=(c,k=.42)=>'#'+new THREE.Color(c).convertLinearToSRGB().lerp(new THREE.Color('#fff0ea').convertLinearToSRGB(),k).convertSRGBToLinear().getHexString();
  const tile=clay('#ffc4d6',.4),tg=rbox(.94,.94,.24,.1,2),ti=new THREE.InstancedMesh(tg,tile,27*3),mm=new THREE.Matrix4();ti.receiveShadow=true;
  for(let i=0;i<81;i++){mm.setPosition(-13+(i%27),.45+(i/27|0),.05);ti.setMatrixAt(i,mm);ti.setColorAt(i,new THREE.Color((i+(i/27|0))%2?'#ffffff':'#fff1f4'));}S.add(ti);
  mesh(rbox(W,.22,.9,.1),clay('#fff6ee'),0,3.05,.3,S);
  // 창문
  const win=new THREE.Group();win.position.set(-4.6,6.2,.05);S.add(win);
  mesh(rbox(4.3,4.6,.3,.2),clay('#ffffff'),0,0,0,win);
  const skyT=tex(256,256,(g)=>{const r=g.createLinearGradient(0,0,0,256);r.addColorStop(0,'#7fd0ff');r.addColorStop(1,'#e2f7ff');g.fillStyle=r;g.fillRect(0,0,256,256);g.fillStyle='#fff';for(const [x,y,s] of[[70,90,26],[100,80,34],[135,94,26],[185,160,20],[210,152,26]]){g.beginPath();g.arc(x,y,s,0,7);g.fill();}});
  const pane=new THREE.Mesh(new THREE.PlaneGeometry(3.7,4),new THREE.MeshBasicMaterial({map:skyT}));pane.material.color.setScalar(1.5);pane.position.z=.17;win.add(pane);
  mesh(rbox(.16,4,.12,.05),clay('#ffffff'),0,0,.22,win);mesh(rbox(3.7,.16,.12,.05),clay('#ffffff'),0,.2,.22,win);
  // 선반과 병
  const shelf=(x,y,w,items)=>{mesh(rbox(w,.24,1.3,.1),clay('#efc09a',.6),x,y,.7,S);items.forEach(([k,c0],i)=>{const c=soft(c0);
    const px=x-w/2+.75+i*(w-1.5)/(items.length-1),b=y+.12;
    if(k==='jar'){mesh(lathe([[0,0],[.42,0],[.5,.1],[.5,.85],[.36,1.02],[.36,1.1],[0,1.1]],24),clay(c,.18),px,b,.7,S);mesh(new THREE.CylinderGeometry(.42,.42,.2,24),clay('#fff3e2'),px,b+1.18,.7,S);}
    if(k==='pot'){mesh(lathe([[0,0],[.34,0],[.45,.62],[.38,.62],[0,.5]],24),clay(c),px,b,.7,S);for(let j=0;j<9;j++)ball(.24,clay(j%2?'#a5dcab':'#bfe8bd'),px+Math.cos(j*.7)*.28,b+.85+(j%3)*.17,.7+Math.sin(j*.7)*.28,S);}
    if(k==='bowl')mesh(lathe([[0,0],[.25,0],[.28,.08],[.6,.5],[.56,.52],[0,.2]],28),clay(c,.2),px,b,.7,S);
    if(k==='fruit')for(let j=0;j<4;j++)ball(.3,clay(c,.3),px-.3+(j%3)*.3,b+.28+(j===3?.42:0),.7,S);});};
  shelf(1.7,5.35,5.6,[['jar','#ff7d9c'],['pot','#ffd166'],['jar','#ffc94d'],['fruit','#ff9a3d']]);
  shelf(1.7,8,5.6,[['bowl','#8fd9ff'],['jar','#8ee0b5'],['bowl','#ffd166'],['pot','#ff9fc0']]);
  shelf(8.6,5.35,5,[['pot','#8fd9ff'],['jar','#b99cff'],['jar','#ff7d9c']]);shelf(8.6,8,5,[['jar','#ffc94d'],['bowl','#ff9fc0'],['fruit','#ff6b6b']]);shelf(-10,6,4.6,[['jar','#8ee0b5'],['pot','#ff9fc0'],['jar','#ffc94d']]);
  S.add(new THREE.HemisphereLight('#ffffff','#ffd9e2',1.1));const L=new THREE.DirectionalLight('#fff0dc',1.5);L.position.set(-9,15,13);L.castShadow=true;L.shadow.mapSize.setScalar(1024);L.shadow.radius=4;Object.assign(L.shadow.camera,{left:-15,right:15,top:13,bottom:-13,near:1,far:45});S.add(L);
  const cam=new THREE.OrthographicCamera(-W/2,W/2,H,0,.1,40);cam.position.set(0,0,20);
  const opt={type:THREE.HalfFloatType,colorSpace:THREE.NoColorSpace},a=new THREE.WebGLRenderTarget(1664,960,opt),b=new THREE.WebGLRenderTarget(832,480,opt),c=new THREE.WebGLRenderTarget(832,480,opt);
  renderer.setRenderTarget(a);renderer.render(S,cam);
  const q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({depthTest:false,uniforms:{t:{value:null},d:{value:new THREE.Vector2()}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:'uniform sampler2D t;uniform vec2 d;varying vec2 u;void main(){vec4 s=vec4(0.);float w=0.;for(int i=-9;i<=9;i++){float k=exp(-float(i*i)/34.);s+=min(texture2D(t,u+d*float(i)),vec4(2.5))*k;w+=k;}gl_FragColor=s/w;}'}));
  const qs=new THREE.Scene();qs.add(q);q.frustumCulled=false;const pass=(src,dst,x,y)=>{q.material.uniforms.t.value=src.texture;q.material.uniforms.d.value.set(x,y);renderer.setRenderTarget(dst);renderer.render(qs,cam);};
  pass(a,b,1/832,0);pass(b,c,0,1/480);pass(c,b,.7/832,0);pass(b,c,0,.7/480);renderer.setRenderTarget(null);
  const w=new THREE.Mesh(new THREE.PlaneGeometry(W,H),new THREE.MeshBasicMaterial({map:c.texture,fog:false}));w.position.set(0,H/2-.75,-5.4);scene.add(w);wallM.push(w.material);for(const k of[-1,1]){const q=new THREE.Mesh(w.geometry,w.material.clone());q.material.side=THREE.DoubleSide;q.scale.x=-1;q.position.set(k*W,w.position.y,-5.4);scene.add(q);wallM.push(q.material);}
  a.dispose();b.dispose();L.shadow.map&&L.shadow.map.dispose();S.traverse(o=>{if(o.isMesh)o.geometry.dispose();});
}

// 메뉴마다 벽 색을 아주 살짝 바꾸고, 창밖 구름과 햇살 먼지가 천천히 흐른다
const wallC=new THREE.Color('#ffffff'),air=[];function setWall(c){wallC.set(c);}
{const cT=tex(128,64,g=>{for(const [x,y,s] of[[40,38,20],[62,28,24],[86,38,20]]){const r=g.createRadialGradient(x,y,0,x,y,s);r.addColorStop(0,'rgba(255,255,255,.95)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,128,64);}});
  for(let i=0;i<2;i++){const m=new THREE.Mesh(new THREE.PlaneGeometry(1.7,.85),new THREE.MeshBasicMaterial({map:cT,transparent:true,depthWrite:false,fog:false}));m.position.set(-5,4.7+i*1.3,-5.35);scene.add(m);air.push(m);}
  const n=16,p=new Float32Array(n*3),q=[];for(let i=0;i<n;i++)q.push([rnd(-4,4),rnd(1.5,6),rnd(-4,-1.5),rnd(0,7)]);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));
  const dT=tex(32,32,g=>{const r=g.createRadialGradient(16,16,0,16,16,16);r.addColorStop(0,'rgba(255,255,255,.9)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,32,32);}),d=new THREE.Points(g,new THREE.PointsMaterial({map:dT,size:.17,transparent:true,opacity:.5,depthWrite:false,fog:false}));d.frustumCulled=false;scene.add(d);
  air.step=(dt,t)=>{for(const m of wallM)m.color.lerp(wallC,Math.min(1,dt*2));for(let i=0;i<2;i++){const k=(t*(.022+i*.009)+i*.55)%1,m=air[i];m.position.x=lerp(-6.3,-2.9,k);m.material.opacity=.75*smooth(0,.25,k)*(1-smooth(.75,1,k));}
    for(let i=0;i<n;i++){const o=q[i];p[i*3]=o[0]+Math.sin(t*.16+o[3])*.8;p[i*3+1]=1.5+(o[1]-1.5+t*.05)%4.5;p[i*3+2]=o[2];}g.attributes.position.needsUpdate=true;};}

// ---------- 조리대 ----------
{
  const wood=tex(1024,1024,(g)=>{for(let i=0;i<4;i++){const x=i*256,c=['#f3c391','#efbb86','#f6ca9b','#edb780'][i];g.fillStyle=c;g.fillRect(x,0,256,1024);
      for(let k=0;k<46;k++){g.strokeStyle=`rgba(${k%3?'176,108,52':'255,232,200'},${rnd(.05,.17)})`;g.lineWidth=rnd(1,5);const y0=x+rnd(4,252),a=rnd(2,9),f=rnd(.002,.008),ph=rnd(0,6);g.beginPath();for(let y=0;y<=1024;y+=16){const xx=clamp(y0+Math.sin(y*f*TAU+ph)*a,x+3,x+253);y?g.lineTo(xx,y):g.moveTo(xx,y);}g.stroke();}
      g.fillStyle='rgba(120,66,30,.45)';g.fillRect(x,0,4,1024);g.fillStyle='rgba(255,240,215,.5)';g.fillRect(x+4,0,4,1024);}},true);wood.repeat.set(5,3);
  const c=new THREE.Mesh(new THREE.PlaneGeometry(30,18),new THREE.MeshStandardMaterial({map:wood,roughness:.48,envMapIntensity:.8}));c.rotation.x=-PI/2;c.position.set(0,0,3.6);c.receiveShadow=true;scene.add(c);
  const check=tex(512,512,(g)=>{g.fillStyle='#fff8f6';g.fillRect(0,0,512,512);g.fillStyle='rgba(255,132,172,.3)';for(let i=0;i<8;i+=2){g.fillRect(i*64,0,64,512);g.fillRect(0,i*64,512,64);}
    for(let i=0;i<512;i+=4){g.fillStyle=i%8?'rgba(255,255,255,.1)':'rgba(170,60,100,.025)';g.fillRect(i,0,2,512);g.fillRect(0,i,512,2);}},true);check.repeat.set(1.5,1.95);
  const cg=new THREE.PlaneGeometry(4.3,5.6,40,50),p=cg.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),e=Math.max(Math.abs(x)/2.15,Math.abs(y)/2.8);p.setZ(i,.03+Math.pow(e,6)*(.05*Math.sin(x*5+y*3)+.03));}cg.computeVertexNormals();
  const cl=solid(new THREE.Mesh(cg,new THREE.MeshStandardMaterial({map:check,roughness:.95,side:THREE.DoubleSide})));cl.rotation.set(-PI/2,0,.06);cl.position.set(0,0,4.35);scene.add(cl);
}
const blobAt=(x,z,s,p=scene,y=.03)=>{const b=look.blob(s);b.position.set(x,y,z);p.add(b);return b;};

// ---------- 색과 공통 재질 ----------
const PINK=clay('#ff8fb8',.34),CREAM=clay('#fffaf6',.42),MINT=clay('#7fdcc6',.34),YEL=clay('#ffcf4a',.25),METAL=mat('#f3f7fb',{metalness:.45,roughness:.25}),DARK=mat('#3a2230',{roughness:.12});
const qd=new THREE.Quaternion(),tv=new V3(),tm=new THREE.Matrix4(),ts=new V3(),up3=new V3(0,1,0),wc=new V3(),wn=new V3();
const col=new THREE.Color();

const noiT=tex(256,256,(g,w)=>{const d=g.createImageData(w,w),f=new Float32Array(w*w);for(let o=1;o<=4;o++){const s=[8,20,48,110][o-1],G=Array.from({length:s*s},()=>Math.random());for(let y=0;y<w;y++)for(let x=0;x<w;x++){const u=x/w*s,v=y/w*s,a=u|0,b=v|0,p=u-a,q=v-b,P=p*p*(3-2*p),Q=q*q*(3-2*q),h=(i,j)=>G[(j%s)*s+i%s];f[y*w+x]+=(lerp(lerp(h(a,b),h(a+1,b),P),lerp(h(a,b+1),h(a+1,b+1),P),Q)-.5)/Math.pow(o,.55);}}
  for(let y=0;y<w;y++)for(let x=0;x<w;x++){const k=y*w+x,dx=f[y*w+(x+1)%w]-f[y*w+(x+w-1)%w],dy=f[((y+1)%w)*w+x]-f[((y+w-1)%w)*w+x];d.data[k*4]=clamp(128+dx*230,0,255);d.data[k*4+1]=clamp(128+dy*230,0,255);d.data[k*4+2]=clamp(128+f[k]*110,0,255);d.data[k*4+3]=255;}g.putImageData(d,0,0);},true);
noiT.colorSpace=THREE.NoColorSpace;

// 눈 두 개, 볼, 입. 도구마다 얼굴을 달아 준다
const eyeSets=[];
function face(p,o={}){const {x=.52,y=.16,z=1.2,r=.145,cheek=.88,cy=-.16,cz=z-.13,cheekC='#ffadc4',mouth=true,my=-.16,mz=z+.12,mr=.1}=o,E=[];
  for(const s of[-1,1]){const e=new THREE.Group();e.position.set(s*x,y,z);p.add(e);ball(r,DARK,0,0,0,e,1,1.18,.6);const h=ball(r*.34,new THREE.MeshBasicMaterial({color:'#fff'}),r*.31,r*.48,r*.58,e);h.castShadow=false;E.push(e);
    if(cheek)ball(r*1.38,clay(cheekC,.6),s*cheek,cy,cz,p,1,.68,.32);}
  if(mouth){const sm=mesh(new THREE.TorusGeometry(mr,mr*.22,10,20,PI),DARK,0,my,mz,p);sm.rotation.z=PI;}
  E.x=x;eyeSets.push(E);return E;}

// ---------- 사탕 손잡이: 원을 못 그려도 아무 데나 문지르거나 꾹 누르면 돌아간다 ----------
const swirl=tex(512,512,(g)=>{g.translate(256,256);const C=['#ff6fa3','#fff7f2'];for(let k=0;k<12;k++){g.fillStyle=C[k%2];g.beginPath();for(let r=0;r<=262;r+=8){const a=k*TAU/12+r*.0052;g.lineTo(Math.cos(a)*r,Math.sin(a)*r);}for(let r=262;r>=0;r-=8){const a=(k+1)*TAU/12+r*.0052;g.lineTo(Math.cos(a)*r,Math.sin(a)*r);}g.fill();}});
function crank(HEAD,x,y,z){
  const wheel=new THREE.Group();wheel.position.set(x,y,z);HEAD.add(wheel);
  const fm=new THREE.MeshStandardMaterial({map:swirl,roughness:.16}),disc=mesh(new THREE.CylinderGeometry(.74,.74,.2,64),[PINK,fm,fm],0,0,0,wheel);disc.rotation.x=PI/2;
  mesh(new THREE.TorusGeometry(.76,.115,16,64),YEL,0,0,0,wheel);
  const ax=mesh(new THREE.CylinderGeometry(.13,.13,.7,24),METAL,0,0,-.35,wheel);ax.rotation.x=PI/2;ball(.17,YEL,0,0,.1,wheel,1,1,.6);
  const st=mesh(new THREE.CylinderGeometry(.075,.075,.45,20),METAL,.52,0,.3,wheel);st.rotation.x=PI/2;ball(.245,clay('#ff5c8f',.14),.52,0,.6,wheel);
  const arrow=new THREE.Group(),am=new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.95,depthWrite:false});arrow.add(new THREE.Mesh(new THREE.TorusGeometry(1.24,.05,10,60,PI*.8),am));const cn=new THREE.Mesh(new THREE.ConeGeometry(.17,.32,20),am);cn.position.set(1.24,-.1,0);cn.rotation.z=PI;arrow.add(cn);arrow.position.set(x,y,z+.3);HEAD.add(arrow);
  const beads=beadRow(14,i=>{const a=PI/2-i*TAU/14;return [x+Math.cos(a)*1.01,y+Math.sin(a)*1.01,z+.02];},HEAD),k=new V3();
  const C={wheel,ang:0,vel:0,dir:1,spin:0,
    reset(){C.vel=C.spin=0;G.turnIn=0;beads.set(0,true);},
    turn(d){G.turnIn=(G.turnIn||0)+clamp(d,-.7,.7);G.idle=0;},
    down(){C.vel=clamp(C.vel+6*C.dir,-14,14);},
    move(x,y,dx,dy,len){if(!len)return;wheel.getWorldPosition(wc);const [cx0,cy0]=scr(wc),rx=x-cx0,ry=y-cy0,l=Math.max(28,Math.hypot(rx,ry)),tg=(rx*dy-ry*dx)/l;if(Math.abs(tg)>len*.5)C.dir=tg>0?1:-1;
      C.turn(C.dir*Math.max(Math.abs(tg),len*.75)/clamp(l,28,Math.min(W*.16,90)));},
    demo(a,k0,dt){const w=smooth(.12,.3,k0)*(1-smooth(.85,.97,k0));if(w>0)C.turn(5.2*w*dt);wheel.localToWorld(k.set(.52,0,.75));[a.x,a.y]=scr(k);a.on=k0>.1&&k0<.93;},
    step(dt,live,p){ // 돌린 각도(라디안)를 돌려준다
      if(live&&G.ptr!==null&&G.still>.18)C.turn(3.4*dt*C.dir);
      const want=G.turnIn||0;G.turnIn=0;let d=0;
      if(want){C.vel=damp(C.vel,clamp(want/dt,-22,22),18,dt);C.ang+=want;d=Math.abs(want);}
      else{C.vel=damp(C.vel,0,G.ptr!==null?9:2.6,dt);const e=C.vel*dt;C.ang+=e;if(Math.abs(C.vel)>.3)d=Math.abs(e)*.8;}
      C.spin=damp(C.spin,live?clamp(Math.abs(C.vel)/9,0,1):0,12,dt);wheel.rotation.z=-C.ang;
      arrow.visible=live;arrow.rotation.z=-G.t*2.2;am.opacity=damp(am.opacity,G.ptr===null?.95:0,6,dt);beads.set(p);
      return live?d*(G.auto?.35:1):0;}};
  return C;
}
// 진행한 만큼 켜지는 구슬
function beadRow(n,at,p,r=.068){const m=new THREE.InstancedMesh(new THREE.SphereGeometry(r,16,12),new THREE.MeshStandardMaterial({roughness:.18}),n);m.castShadow=true;p.add(m);for(let i=0;i<n;i++){m.setMatrixAt(i,new THREE.Matrix4().makeTranslation(...at(i)));m.setColorAt(i,new THREE.Color('#fff4f7'));}
  let last=-1;return {m,set(q,quiet){const k=Math.floor(q*n+.02);if(k===last)return;if(k>last&&last>=0&&!quiet)SND.tone(620*Math.pow(2,k/12),.06,.25);last=k;for(let i=0;i<n;i++)m.setColorAt(i,new THREE.Color(i<k?'#2fd6a6':'#fff4f7'));m.instanceColor.needsUpdate=true;}};}

// 돌림판: 그릇을 올려 두고 어느 쪽에서든 밀어 돌린다. 둘레 구슬 덕분에 도는 게 잘 보인다
const TT=new THREE.Group();TT.position.set(0,0,3.5);TT.visible=false;scene.add(TT);const ttBlob=blobAt(0,0,3.7,TT,.03);
{ mesh(lathe([[0,.02],[.8,.02],[.8,.08],[1.36,.09],[1.43,.12],[1.44,.16],[1.4,.2],[0,.2]],80),clay('#6fd3bd',.35),0,0,0,TT);
  mesh(lathe([[1.23,.198],[1.22,.206],[0,.206]],80),clay('#fff6ee',.5),0,0,0,TT);
  const n=16,g=new THREE.InstancedMesh(new THREE.SphereGeometry(.062,16,12),clay('#ffffff',.2),n);g.castShadow=true;TT.add(g);for(let i=0;i<n;i++){const a=i/n*TAU;g.setMatrixAt(i,new THREE.Matrix4().makeTranslation(Math.cos(a)*1.33,.215,Math.sin(a)*1.33));g.setColorAt(i,new THREE.Color(i%2?'#ff7fae':'#ffffff'));}
}

// ---------- 날리는 가루와 방울, 찬 김, 반짝이 ----------
const NP=400,PT=[],flakes=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.6,flatShading:true,emissive:'#3b5068',emissiveIntensity:.7}),NP);flakes.frustumCulled=false;scene.add(flakes);for(let i=0;i<NP;i++){PT.push({t:0});flakes.setColorAt(i,new THREE.Color('#ffffff'));}let pi=0;
const mists=[],mistM=()=>new THREE.SpriteMaterial({map:softDisc,transparent:true,opacity:0,depthWrite:false,color:'#eaf8ff'});for(let i=0;i<12;i++){const s=new THREE.Sprite(mistM());s.renderOrder=50;s.t=9;scene.add(s);mists.push(s);}
const starT=tex(64,64,(g)=>{g.translate(32,32);g.fillStyle='#fff';g.beginPath();for(let i=0;i<8;i++){const r=i%2?5:30,a=i*PI/4;g.lineTo(Math.cos(a)*r,Math.sin(a)*r);}g.fill();});
const heartT=tex(64,64,(g)=>{g.fillStyle='#fff';g.beginPath();g.moveTo(32,56);g.bezierCurveTo(-8,28,10,2,32,18);g.bezierCurveTo(54,2,72,28,32,56);g.fill();});
const stars=[];for(let i=0;i<46;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:starT,transparent:true,depthWrite:false}));s.visible=false;s.renderOrder=60;s.v=new V3();s.t=0;scene.add(s);stars.push(s);}let si=0;
function burst(p,n,cols,sp=2.4,heart=false){for(let i=0;i<n;i++){const s=stars[si++%stars.length];s.material.map=heart?heartT:starT;s.material.color.set(cols[i%cols.length]).multiplyScalar(1.25);s.position.copy(p);s.v.set(rnd(-1,1),rnd(.1,1.5),rnd(-.4,1)).multiplyScalar(sp);s.t=s.T=rnd(.6,1.15);s.k=rnd(.16,.36)*(heart?1.25:1);s.visible=true;}}


const cWhite=new THREE.Color('#ffffff');
function spawn(o){const i=pi++%NP,p=PT[i];p.land=null;p.k=0;Object.assign(p,o);p.r=rnd(0,6);flakes.setColorAt(i,o.c||cWhite);flakes.instanceColor.needsUpdate=true;return p;}
function puff(x,y,z,sp,c,s=1){spawn({x,y,z,vx:rnd(-1,1)*sp,vy:rnd(.3,1.3)*sp,vz:rnd(-1,1)*sp,s:rnd(.012,.028)*s,t:rnd(.3,.6),c});}
const mW=new THREE.Color('#eaf8ff');function mist(x,y,z,vx=0,k=rnd(.7,1.3),c){const m=mists.find(m=>m.t>=1);if(!m)return;m.t=0;m.material.color.copy(c||mW);m.position.set(x,y,z);m.vx=vx;m.k=k;}
function fxStep(dt,t){
  for(let i=0;i<NP;i++){const p=PT[i];if(p.t>0){p.t-=dt;p.vy-=(p.k?6.5:5)*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;if(p.land&&p.land(p))p.t=0;
      const s=p.t>0?p.s*(p.k?1:Math.min(1,p.t*4)):0;tm.compose(tv.set(p.x,p.y,p.z),qd.setFromAxisAngle(up3,p.r+t*5),ts.setScalar(Math.max(s,1e-5)));}else tm.makeScale(1e-5,1e-5,1e-5);flakes.setMatrixAt(i,tm);}
  flakes.instanceMatrix.needsUpdate=true;
  for(const m of mists){if(m.t<1){m.t+=dt*.5;m.position.x+=m.vx*dt;m.position.y+=(.12-m.t*.3)*dt;m.scale.setScalar(m.k*(.7+m.t*.9));m.material.opacity=Math.sin(Math.min(1,m.t)*PI)*.26;m.visible=true;}else m.visible=false;}
  for(const s of stars)if(s.visible){s.t-=dt;if(s.t<=0){s.visible=false;continue;}s.v.y-=2.6*dt;s.position.addScaledVector(s.v,dt);s.material.rotation=s.material.map===heartT?0:t*2;s.material.opacity=Math.min(1,s.t*3);s.scale.setScalar(s.k*(1-Math.pow(1-s.t/s.T,6)));}
}

// ---------- 시럽 병 ----------
const SY=[['#e3123f','#ff4468'],['#ff9a00','#ffb92e'],['#4a1e0c','#7a3b20']].map(([c,b])=>({c:new THREE.Color(c),b}));
const bottles=SY.map((s,i)=>{
  const g=new THREE.Group(),body=new THREE.Group();g.add(body);
  mesh(lathe([[0,0],[.3,0],[.36,.06],[.36,.3],[.31,.42],[.36,.55],[.36,.8],[.24,.96],[.2,.98],[0,.98]],40),mat(s.b,{roughness:.13}),0,0,0,body);
  mesh(lathe([[.23,.96],[.24,1.08],[.13,1.14],[.055,1.42],[.035,1.42],[0,1.4]],32),clay('#fff8f2',.3),0,0,0,body);
  const lab=new THREE.Mesh(new THREE.CircleGeometry(.2,32),new THREE.MeshStandardMaterial({roughness:.5,map:tex(128,128,(c)=>{c.fillStyle='#fffaf5';c.fillRect(0,0,128,128);c.translate(64,64);c.fillStyle=s.b;
    if(i===0){c.beginPath();c.moveTo(0,42);c.bezierCurveTo(-54,-2,-34,-34,0,-22);c.bezierCurveTo(34,-34,54,-2,0,42);c.fill();c.fillStyle='#4fbf67';c.beginPath();c.ellipse(0,-27,20,8,0,0,7);c.fill();c.fillStyle='#ffe08a';for(const [x,y] of[[-14,-6],[12,-8],[0,8],[-10,16],[12,14]]){c.beginPath();c.ellipse(x,y,2.6,4,0,0,7);c.fill();}}
    if(i===1){c.beginPath();c.ellipse(0,4,36,29,-.6,0,7);c.fill();c.fillStyle='#4fbf67';c.beginPath();c.ellipse(20,-28,15,7,-.5,0,7);c.fill();}
    if(i===2){c.beginPath();c.roundRect?c.roundRect(-34,-30,68,60,8):c.rect(-34,-30,68,60);c.fill();c.strokeStyle='#fffaf5';c.lineWidth=5;c.beginPath();c.moveTo(0,-30);c.lineTo(0,30);c.moveTo(-34,0);c.lineTo(34,0);c.stroke();}})}));
  lab.position.set(0,.6,.375);body.add(lab);body.position.y=0;
  const h=new V3(-1.0+i*1.0,.05,5.95);g.position.copy(h);g.visible=false;scene.add(g);const bl=blobAt(h.x,h.z,1.0,scene,.075);bl.visible=false;return {g,body,home:h,s,bl,tilt:0,show:0,kind:'bottle',i};});
const stream=new THREE.Mesh(new THREE.CylinderGeometry(.034,.052,1,18,8,true),new THREE.MeshStandardMaterial({roughness:.1}));stream.visible=false;stream.castShadow=true;scene.add(stream);


// ---------- 올리는 것 ----------
const berryT=tex(256,256,(g)=>{const r=g.createLinearGradient(0,0,0,256);r.addColorStop(0,'#ff8a7a');r.addColorStop(.16,'#f5324a');r.addColorStop(1,'#d90f33');g.fillStyle=r;g.fillRect(0,0,256,256);for(let j=0;j<8;j++)for(let i=0;i<11;i++){const x=(i+(j%2)*.5)*23.3,y=30+j*27;g.fillStyle='rgba(130,0,25,.5)';g.beginPath();g.ellipse(x,y+1,5,7.5,0,0,7);g.fill();g.fillStyle='#ffd873';g.beginPath();g.ellipse(x,y,2.8,5,0,0,7);g.fill();}},true);
const berryB=tex(256,256,(g)=>{g.fillStyle='#fff';g.fillRect(0,0,256,256);for(let j=0;j<8;j++)for(let i=0;i<11;i++){const x=(i+(j%2)*.5)*23.3,y=30+j*27,r=g.createRadialGradient(x,y,1,x,y,10);r.addColorStop(0,'#555');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(x-10,y-10,20,20);}},true);berryB.colorSpace=THREE.NoColorSpace;
const berryM=new THREE.MeshStandardMaterial({map:berryT,bumpMap:berryB,bumpScale:1.6,roughness:.2}),leafM=clay('#58c266',.5),blueM=mat('#4657c9',{roughness:.34}),blueD=mat('#2b3488',{roughness:.6}),cookM=mat('#e6a55c',{roughness:.72}),chipM=mat('#5a2c18',{roughness:.3}),jelM=new THREE.MeshStandardMaterial({color:'#ff2f74',roughness:.06,transparent:true,opacity:.93,emissive:'#e0124f',emissiveIntensity:.18});
const berryG=lathe([[0,-.2],[.045,-.192],[.1,-.145],[.15,-.07],[.178,.02],[.172,.09],[.13,.142],[.06,.158],[0,.15]],36);
const leafG=(()=>{const L=[];for(let i=0;i<7;i++){const c=new THREE.ConeGeometry(.035,.15,8);c.scale(1,1,.35);c.translate(0,.075,0);c.rotateX(1.25);c.translate(0,.152,0);c.rotateY(i*TAU/7);L.push(c);}const s=new THREE.CylinderGeometry(.014,.02,.08,8);s.translate(0,.19,0);L.push(s);return look.merge(L);})();
const shapeG=(sh,d,b)=>{const g=new THREE.ExtrudeGeometry(sh,{depth:d,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:5,curveSegments:16});g.center();return g;};
const heartG=(()=>{const s=new THREE.Shape(),k=.0052;s.moveTo(0,-24*k);s.bezierCurveTo(-40*k,4*k,-22*k,30*k,0,14*k);s.bezierCurveTo(22*k,30*k,40*k,4*k,0,-24*k);return shapeG(s,.05,.045);})();
const starG=(()=>{const s=new THREE.Shape();for(let i=0;i<10;i++){const r=i%2?.1:.185,a=PI/2+i*PI/5;i?s.lineTo(Math.cos(a)*r,Math.sin(a)*r):s.moveTo(Math.cos(a)*r,Math.sin(a)*r);}s.closePath();return shapeG(s,.045,.03);})();
const TK=[
  {r:.17,sit:.13,make(){const g=new THREE.Group();mesh(berryG,berryM,0,0,0,g);mesh(leafG,leafM,0,0,0,g);return g;},tilt:.55},
  {r:.13,sit:.1,make(){const g=new THREE.Group();mesh(new THREE.SphereGeometry(.13,24,18),blueM,0,0,0,g);const t=mesh(new THREE.TorusGeometry(.042,.016,8,10),blueD,0,.122,0,g);t.rotation.x=PI/2;return g;},tilt:.6},
  {r:.16,sit:.12,make(){const g=new THREE.Group();mesh(heartG,jelM,0,0,0,g).rotation.x=-.25;return g;},tilt:.25},
  {r:.17,sit:.13,make(){const g=new THREE.Group();const s=mesh(starG,cookM,0,0,0,g);for(const [x,y] of[[0,.03],[-.06,-.04],[.065,-.03],[.01,-.075],[0,.11]])ball(.018,chipM,x,y,.055,s,1,1,.6);s.rotation.x=-.25;return g;},tilt:.25}];

// 메뉴마다 더 쓰는 것: 체리, 웨이퍼 롤, 초코 막대, 마시멜로
const chT=mat('#e3143c',{roughness:.1}),stemM=mat('#5d8f3a',{roughness:.6}),wafT=tex(128,128,(g)=>{g.fillStyle='#e9b877';g.fillRect(0,0,128,128);g.strokeStyle='#c98a45';g.lineWidth=7;for(let i=-2;i<6;i++){g.beginPath();g.moveTo(i*32,0);g.lineTo(i*32+64,128);g.stroke();}},true),wafM=new THREE.MeshStandardMaterial({map:wafT,roughness:.7}),pocM=mat('#5b2b16',{roughness:.2}),mrsM=[clay('#ffffff',.7),clay('#ffc4da',.7)];
TK.push(
  {r:.16,sit:.12,make(){const g=new THREE.Group();ball(.155,chT,0,0,0,g,1.05,.95,1);const s=mesh(new THREE.TorusGeometry(.2,.014,8,16,1.3),stemM,.2,.13,0,g);s.rotation.z=PI*.62;return g;},tilt:.8},
  {r:.13,sit:.2,stick:true,make(){const g=new THREE.Group();mesh(new THREE.CylinderGeometry(.085,.085,.78,20,1),wafM,0,.16,0,g);for(const y of[.552])mesh(new THREE.CylinderGeometry(.055,.055,.01,16),pocM,0,y,0,g);return g;},tilt:1},
  {r:.1,sit:.2,stick:true,make(){const g=new THREE.Group();mesh(new THREE.CapsuleGeometry(.05,.62,6,14),cookM,0,.2,0,g);mesh(new THREE.CapsuleGeometry(.062,.36,6,14),pocM,0,.36,0,g);return g;},tilt:1},
  {r:.14,sit:.1,make(){const g=new THREE.Group();for(let i=0;i<2;i++)mesh(rbox(.2,.1,.2,.045,3),mrsM[i],0,-.045+i*.09,0,g);return g;},tilt:.5});
// 얼굴 재료(눈, 코, 입, 리본)와 꽂는 것(우산, 막대사탕), 도넛, 마카롱
const eyeW=mat('#ffffff',{roughness:.12}),eyeB=mat('#2a1a22',{roughness:.08}),mouM=mat('#8a2b3c',{roughness:.4}),tonM=clay('#ff7f96',.4),nosM=clay('#ff9fbe',.35),ribM=[clay('#ff5c8f',.3),clay('#ffd23e',.3)];
const umT=tex(256,32,g=>{const c=['#ff6fa3','#fff6ef','#5fd0e8','#fff6ef'];for(let i=0;i<8;i++){g.fillStyle=c[i%4];g.fillRect(i*32,0,32,32);}}),umM=new THREE.MeshStandardMaterial({map:umT,roughness:.55,side:THREE.DoubleSide}),lolM=new THREE.MeshStandardMaterial({map:swirl,roughness:.12}),doM=clay('#e8b06a',.6),icM=clay('#ff8fbb',.2),spM=['#ffffff','#ffe14d','#6fd8ff','#8be28b'].map(c=>mat(c,{roughness:.4})),maM=[clay('#c9a6ff',.6),clay('#fff6ee',.6)];
const smG=new THREE.TorusGeometry(.13,.03,10,28,PI),icG=(()=>{const g=new THREE.TorusGeometry(.125,.075,14,36),p=g.attributes.position;for(let i=0;i<p.count;i++){const z=p.getZ(i),a=Math.atan2(p.getY(i),p.getX(i));if(z<.012*Math.sin(a*7))p.setZ(i,.012*Math.sin(a*7));}g.computeVertexNormals();return g;})();
TK.push(
  {r:.12,sit:.07,flat:true,make(){const g=new THREE.Group();ball(.135,eyeW,0,0,0,g,1,1.08,.5);ball(.085,eyeB,0,-.01,.045,g,1,1.1,.45);ball(.028,eyeW,.03,.035,.085,g,1,1,.5);return g;},tilt:.25},
  {r:.16,sit:.05,flat:true,make(){const g=new THREE.Group(),m=mesh(smG,mouM,0,.05,0,g);m.rotation.z=PI;const t=ball(.075,tonM,0,-.055,-.005,g,1,.85,.4);return g;},tilt:.25},
  {r:.17,sit:.09,flat:true,make(){const g=new THREE.Group();for(const s of[-1,1]){const m=mesh(new THREE.ConeGeometry(.12,.2,22),ribM[0],s*.115,0,0,g);m.rotation.z=s*PI/2;m.scale.z=.5;}ball(.062,ribM[1],0,0,.02,g,1,1.1,.8);return g;},tilt:.25},
  {r:.14,sit:.07,flat:true,make(){const g=new THREE.Group();ball(.135,nosM,0,0,0,g,1.15,.82,.5);for(const s of[-1,1])ball(.026,mat('#d9678c'),s*.05,0,.063,g,.8,1.35,.4);return g;},tilt:.25},
  {r:.13,sit:.2,stick:true,make(){const g=new THREE.Group();mesh(new THREE.CylinderGeometry(.018,.018,.82,10),cookM,0,.2,0,g);const c=mesh(new THREE.ConeGeometry(.3,.17,8,1,true),umM,0,.54,0,g);ball(.03,ribM[1],0,.64,0,g);return g;},tilt:1},
  {r:.12,sit:.2,stick:true,flat:true,make(){const g=new THREE.Group();mesh(new THREE.CylinderGeometry(.02,.02,.6,10),eyeW,0,.1,0,g);const d=mesh(new THREE.CylinderGeometry(.19,.19,.08,36),[icM,lolM,lolM],0,.5,0,g);d.rotation.x=PI/2;return g;},tilt:1},
  {r:.18,sit:.1,make(){const g=new THREE.Group();mesh(new THREE.TorusGeometry(.125,.07,14,36),doM,0,0,-.012,g);mesh(icG,icM,0,0,.006,g);for(let i=0;i<10;i++){const a=i*.63,q=.125+.03*Math.sin(i*4),m=mesh(new THREE.CapsuleGeometry(.009,.026,3,6),spM[i%4],Math.cos(a)*q,Math.sin(a)*q,.078,g);m.rotation.z=i*1.9;}return g;},tilt:.25},
  {r:.16,sit:.11,make(){const g=new THREE.Group();for(const s of[-1,1])ball(.15,maM[0],0,s*.05,0,g,1,.42,1);mesh(new THREE.CylinderGeometry(.138,.138,.05,28),maM[1],0,0,0,g);return g;},tilt:.5});
TK.forEach((k,i)=>k.id=i);
const DC=['#ffffff','#fff1c9','#d8f5ec','#ffdbe8','#e6ddff'],dishG=lathe([[0,0],[.2,0],[.23,.04],[.36,.2],[.38,.23],[.35,.235],[.3,.16],[0,.07]],40);
function makeDish(k,i,h,pos=[[-.12,.2,.06,.4],[.13,.2,.07,2],[0,.2,-.13,4],[.01,.38,.02,1.2]],par=scene){const g=new THREE.Group();g.position.copy(h);mesh(dishG,clay(DC[i%5],.16),0,0,0,g);
  for(const [x,y,z,a] of pos){const o=k.make();o.position.set(x,y,z);if(k.stick){o.position.set(x*.9,.2,z*.6);o.rotation.set(-.5+z*2,a,x*2.4);}else o.rotation.set(.35*Math.sin(a*3),a,.45*Math.cos(a*2));o.scale.setScalar((k.ds||1)*(k.stick?.8:.92));g.add(o);}
  g.visible=false;par.add(g);const bl=blobAt(h.x,h.z,1.1,par,.075);bl.visible=false;return {g,home:h,k,i,bl,show:0,kind:'dish'};}
let dishes=[];const dishSets={};
function useDishes(ids){const key=ids.join();for(const d of dishes)d.g.visible=d.bl.visible=false;dishes=dishSets[key]||(dishSets[key]=ids.map((t,i)=>makeDish(TK[t],i,new V3(-1.14+i*.76,.05,5.8))));for(const d of dishes)d.show=0;}
// 손님이 바란 것은 살짝 통통 튄다
const wanted=k=>{const w=G.want;return !!w&&((k.key!==undefined&&k.key===w.fl&&!w.flOk)||(k.id!==undefined&&k.id===w.top&&!w.topOk));};
// 접시 줄을 보이고 숨긴다
function dishStep(list,on,dt){for(const d of list){d.show=clamp(d.show+(on?dt*2.4:-dt*3),0,1);d.g.visible=d.bl.visible=d.show>.01;if(on)d.out=false;const wb=on&&wanted(d.k)?Math.abs(Math.sin(G.t*3.2)):0;d.g.position.y=d.home.y+wb*.11;d.g.rotation.z=wb?Math.sin(G.t*6.4)*.05:0;d.g.position.z=d.home.z+(1-smooth(0,1,d.show))*3;d.jig=damp(d.jig||0,0,7,dt);d.g.scale.set(1+d.jig*.07,1-d.jig*.12,1+d.jig*.07).multiplyScalar(.95);d.bl.position.z=d.g.position.z;}}

// ---------- 다른 파일이 채우는 자리: 게임 진행(main.js), 손님(serve.js) ----------
const HK={wish(){},steps(){},finish(){},photo(){},cheer(){}};

// ---------- 상태 ----------
const G={st:'',t:0,idle:0,hold:null,ptr:null,px:0,py:0,moved:0,still:0,by:0,bv:0,auto:null,used:0,jig:0,jv:0,fly:0,shake:0};
let R=null,B=null;const fly=[],BOUT=new V3(0,.2,3.5),CUR=()=>R.S[G.st],deco=()=>G.st==='syrup'||G.st==='top'||!!(R&&CUR()&&CUR().deco);
let tools=bottles; // 꾸미기 도구 한 줄: 시럽 병, 스프링클 통, 초코 펜
const buzz=p=>{try{navigator.vibrate&&navigator.vibrate(p);}catch(e){}};
let sayT=0;function say(x){const e=$('say');clearTimeout(sayT);if(x&&!x.startsWith('이렇게'))sayT=setTimeout(()=>say(),1700);const s=CUR();e.textContent=x||(typeof s.text==='function'?s.text():s.text);e.classList.remove('pop');void e.offsetWidth;e.classList.add('pop');}
const okBtn=on=>$('ok').classList.toggle('on',on);
function dropHold(){if(G.hold&&G.hold.o)scene.remove(G.hold.o);G.hold=null;}
function go(st){G.auto=null;G.touched=G.did=false;G.demos=0;G.st=st;G.idle=0;G.used=0;G.fly=0;G.pend=null;G.shake=0;dropHold();okBtn(false);
  if(st==='syrup'||R.S[st].paint){G.by=B.rotation.y;G.bv=0;if(R.treat.build)R.treat.build();}
  if(st==='done'){SND.yay();burst(new V3(0,2,3.6),26,['#ffd84d','#ff7fae','#7fe0ff','#ffffff'],3.4);buzz([30,40,60]);}
  const s=CUR();if(s.enter)s.enter();say();HK.steps(st);}
function reset(){
  for(const f of fly)scene.remove(f.o);fly.length=0;dropHold();for(const p of PT)p.t=0;
  Object.assign(G,{turned:false,turnDemos:0,lastB:null,lastD:null,by:0,bv:0,jig:0,jv:0,rot:false,arr:0,rotIn:0,turnIn:0});
  B.rotation.y=0;TT.visible=false;G.tt=0;for(const b of[...tools,...dishes]){b.g.visible=b.bl.visible=false;b.show=0;b.g.position.copy(b.home);}stream.visible=false;EAT.n.value=0;for(const m of R.treat.ms||[])m.visible=true;
  R.treat.reset();R.reset();go(R.order[0]);}
function openRecipe(r,o){if(R){R.root.visible=false;R.leave&&R.leave();}R=r;B=r.treat.B;r.root.visible=true;for(const b of tools)b.g.visible=b.bl.visible=false;tools=r.tools||bottles;useDishes(r.tops);if(r.setup)r.setup(o||{});reset();camStep(.016,true);SND.quiet();}
// 먹은 자국: 그릇 기준 공 모양으로 파낸다 (creamMat이 읽는다)
const EAT={n:{value:0},b:{value:Array.from({length:8},()=>new THREE.Vector4())},m:{value:new THREE.Matrix4()}};
$('ok').onclick=()=>{SND.unlock();SND.chime(2);const s=CUR();if(s.leave)s.leave();else go(R.order[R.order.indexOf(G.st)+1]);};

// ---------- 화면 크기와 카메라 ----------
const CP={syrup:{at:[0,1.12,4.1],w:3.3,h:5.2,el:.44,az:0,sh:-.13},top:{at:[0,1.12,4.1],w:3.4,h:5.2,el:.44,az:0,sh:-.13},done:{at:[.3,1.5,3.2],w:3.75,h:4.4,el:.2,az:.06}};
const cam={at:new V3(.42,2.62,0),d:20,el:.17,az:-.05,kick:0};let W=1,Hh=1;
function camGoal(){const c=(R.cam&&R.cam[G.st])||CP[G.st],t=Math.tan(camera.fov*PI/360),sh=(c.sh||0)*(camera.aspect<.8?smooth(.47,.6,camera.aspect):0);return {at:[c.at[0],c.at[1]+sh,c.at[2]],d:Math.max(c.h/2/t,c.w/2/t/camera.aspect),el:c.el,az:c.az||0};}
function resize(){W=innerWidth;Hh=innerHeight;renderer.setSize(W,Hh,false);camera.aspect=W/Hh;camera.updateProjectionMatrix();}
addEventListener('resize',resize);
function camStep(dt,snap){const g=camGoal(),k=snap?1:1-Math.exp(-dt*2.6);cam.at.lerp(tv.set(...g.at),k);cam.d=lerp(cam.d,g.d*(1-cam.kick*.05),k);cam.el=lerp(cam.el,g.el,k);cam.az=lerp(cam.az,g.az+Math.sin(G.t*.35)*.02,k);cam.kick=damp(cam.kick,0,2.5,dt);
  const sh=G.shake;camera.position.set(cam.at.x+Math.sin(cam.az)*Math.cos(cam.el)*cam.d+rnd(-sh,sh),cam.at.y+Math.sin(cam.el)*cam.d+rnd(-sh,sh),cam.at.z+Math.cos(cam.az)*Math.cos(cam.el)*cam.d);camera.lookAt(cam.at);camera.updateMatrixWorld();}

// ---------- 손가락 ----------
const ray=new THREE.Raycaster(),nd=new THREE.Vector2(),sv=new V3();
const scr=v=>{const p=sv.copy(v).project(camera);return [(p.x+1)/2*W,(1-p.y)/2*Hh];};
function rayAt(x,y){nd.set(x/W*2-1,1-y/Hh*2);ray.setFromCamera(nd,camera);return ray.ray;}
function planeAt(x,y,z,out){const r=rayAt(x,y),t=(z-r.origin.z)/r.direction.z;return out.copy(r.origin).addScaledVector(r.direction,t);}
function floorAt(x,y,h,out){const r=rayAt(x,y),t=(h-r.origin.y)/r.direction.y;return out.copy(r.origin).addScaledVector(r.direction,t);}
const cv=$('c');
cv.addEventListener('pointerdown',e=>{
  SND.unlock();if(G.ptr!==null||!R)return;stopAuto();G.touched=true;G.ptr=e.pointerId;try{cv.setPointerCapture(e.pointerId);}catch(_){ }
  const x=G.px=G.sx=e.clientX,y=G.py=G.sy=e.clientY;G.idle=0;G.moved=0;G.still=0;G.pend=null;G.arr=0;G.rot=false;const s=CUR();if(s.down)s.down(x,y);});
cv.addEventListener('pointermove',e=>{if(e.pointerId!==G.ptr||!R)return;const x=e.clientX,y=e.clientY,dx=x-G.px,dy=y-G.py,len=Math.hypot(dx,dy);G.px=x;G.py=y;G.moved+=len;if(len>.5)G.still=0;const s=CUR();if(s.move)s.move(x,y,dx,dy,len);});
function up(e){if(e.pointerId!==G.ptr)return;G.ptr=null;G.idle=0;if(!R)return;const s=CUR();if(s.up)s.up(G.px,G.py);}
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);addEventListener('contextmenu',e=>e.preventDefault());

// 병과 접시는 그림이 있는 자리에서만 잡힌다. 그 밖은 모두 그릇 돌리기
function near(list,x,y,most=.2,pad=46){let best=null,bd=Math.max(70,Math.min(W*most,115));for(const b of list){if(b.show<.6)continue;const p=b.g.position,top=scr(wc.copy(p).setY(p.y+(b.kind==='bottle'?1.45:.65)))[1]-12,[sx,bot]=scr(wc.copy(p)),d=Math.abs(sx-x);if(y>top&&y<bot+pad&&d<bd){bd=d;best=b;}}return best;}
const ARR=[{el:$('tl'),d:-1,x:0,y:0},{el:$('tr'),d:1,x:0,y:0}];
const newTop=d=>{const o=d.k.make();o.position.copy(d.g.position).add(tv.set(0,.45,0));scene.add(o);d.jig=1;return {kind:'topping',o,k:d.k,dish:d,spin:d.k.flat?0:rnd(0,6)};};
function grab(b,x,y,on){G.onBowl=on;if(b.kind==='bottle')G.hold=G.lastB=b;else{G.lastD=b;G.hold=newTop(b);}SND.pick();}
const dropIt=(h,p,n)=>{R.treat.drop(h,p,n);HK.wish('top',h.k.id);};
const loc=(p,o)=>{o.copy(p);return B.localToWorld(o);};
function flyTo(o,to,end,arc=.4,sp=3.4){fly.push({o,to,t:0,from:o.position.clone(),end,arc,sp});}
function tossTo(h,q){const to=loc(q.p,new V3()).add(tv.copy(q.n).applyQuaternion(B.quaternion).multiplyScalar(.5));flyTo(h.o,to,()=>dropIt(h,q.p,q.n));}
function release(){const h=G.hold;G.hold=null;if(!h||h.kind!=='topping')return;const t=R.treat.aim(G.px,G.py,.5);if(t){if(!G.auto)G.did=true;dropIt(h,t.p,t.n);}else if(G.moved<24){G.did=true;tossTo(h,R.treat.random());}else flyTo(h.o,h.dish.home.clone().add(new V3(0,.35,0)));}
function flyStep(dt){for(let i=fly.length-1;i>=0;i--){const f=fly[i];if(f.wait>0){f.wait-=dt;continue;}f.t+=dt*f.sp;f.o.position.lerpVectors(f.from,f.to,smooth(0,1,f.t));f.o.position.y+=Math.sin(Math.min(1,f.t)*PI)*f.arc;if(f.t>=1){fly.splice(i,1);f.end?f.end():scene.remove(f.o);}}}
// 올린 것이 닿았을 때 (메뉴 공통)
function landed(w){G.jv+=1.2;SND.plop();buzz(12);for(let i=0;i<9;i++)puff(w.x,w.y-.05,w.z,1.3);G.used++;if(G.used>=2)okBtn(true);cam.kick=.5;}

// ---------- 꾸미기 단계 (시럽, 올리기) ----------
// 작은 음식도 둘레까지 넉넉하게 누를 수 있다
function onFood(x,y){if(R.treat.hit(x,y))return true;const b=R.treat.box;if(!b)return false;const q=planeAt(x,y,B.position.z,sv),dx=Math.abs(q.x-B.position.x),dy=q.y-B.position.y;return dx<b.hw+.4&&dy>b.y0-1.05&&dy<b.y1+.4;}
function decoDown(x,y){const a=ARR.find(a=>Math.hypot(a.x-x,a.y-y)<48),b=!a&&near(G.st==='syrup'?tools:dishes,x,y);if(b)grab(b,x,y,false);else if(!a&&G.st==='syrup'&&tools[0].pen&&R.treat.hit(x,y))grab(G.lastB||tools[0],x,y,true);else{G.rot=true;G.arr=a?a.d:0;if(!a&&!(G.st==='syrup'&&tools[0].pen)&&onFood(x,y))G.pend={x,y,t:0};}} // 음식 위: 밀면 돌리기, 가만히 누르면 뿌리기
function decoMove(x,y,dx){if(G.rot){G.rotIn=(G.rotIn||0)+dx/Math.min(W,560)*5;if(G.moved>10)G.pend=null;if(G.moved>40)G.turned=true;}}
function decoUp(){const b=G.hold,q=G.pend;G.pend=null;
  if(G.arr&&G.moved<14){G.bv=G.arr*(R.flip?8.4:4.2);G.turned=true;SND.pick();}G.arr=0;G.rot=false;
  if(q){if(G.st==='syrup')startAuto(false,'syrup',{b:G.lastB||tools[0],at:[q.x,q.y],T:1.7});else{const h=R.treat.hit(q.x,q.y)||R.treat.aim(q.x,q.y);if(h){G.did=true;tossTo(newTop(G.lastD||dishes[0]),h);}}return;} // 톡 누르면 그 자리에
  if(b&&b.kind==='bottle'&&G.moved<24&&!G.onBowl){startAuto(false,'syrup',{b,T:2.3});return;} // 병을 톡 누르면 알아서 뿌린다
  release();}
const DEMO={syrup:'이렇게 끌어와요!',top:'이렇게 콕 올려요!',turn:'이렇게 밀면 돌아가요!'};
// 음식 앞면의 한 자리(가로 -1~1, 세로 0~1)를 화면 자리로
const foodScr=(u,v)=>{const b=R.treat.box;return scr(sv.set(B.position.x+u*b.hw,B.position.y+lerp(b.y0,b.y1,v),B.position.z+.35));};
function decoDemo(a,k,dt){
  if(a.st==='turn'){const q=smooth(.2,.78,k),c=scr(sv.set(B.position.x+lerp(-.95,.95,q),B.position.y+.5,B.position.z+.35));a.x=c[0];a.y=c[1];a.on=k>.14&&k<.82;G.by+=(q-(a.q||0))*2.6;a.q=q;return;}
  const syr=a.st==='syrup',src=syr?(a.b||tools[0]):dishes[0],h=scr(wc.copy(src.home).setY(syr?.75:.35)),hx=h[0],hy=h[1];
  if(k>.13&&!a.got){a.got=true;SND.pick();G.hold=syr?src:newTop(src);}
  let m=smooth(.15,.36,k),to;
  if(syr){const q=clamp((k-.36)/.5,0,1),z=Math.sin(q*TAU*1.25);to=a.at||(src.path?foodScr(...src.path(a.demo?q*.6:q)):a.demo?foodScr(lerp(-.33,.05,q),.68):foodScr(z*.38,lerp(.75,.45,q)));m*=1-smooth(.88,1,k);}else to=foodScr(-.13,.86);
  a.x=lerp(hx,to[0],m);a.y=lerp(hy,to[1],m)-Math.sin(m*PI)*Hh*.03;G.px=a.x;G.py=a.y;a.on=k>.1&&k<(syr?.97:.72);
  a.draw=k>.37&&k<.87;if(syr&&k>(a.demo&&!src.path?.72:.88))G.hold=null;if(!syr&&k>.7&&G.hold){G.moved=99;release();}
}
const DECO={
  syrup:{text:'시럽을 끌어다 뿌려요',down:decoDown,move:decoMove,up:decoUp,demoT:3.1,demo:decoDemo},
  top:{text:()=>R.topText||'맛있는 걸 콕콕 올려요',down:decoDown,move:decoMove,up:decoUp,demoT:2.1,demo:decoDemo},
  done:{text:'맛있게 먹어요!'}}; // serve.js가 채운다

// ---------- 시범: 화면 속 손가락이 진짜로 한 번 해 보인다. 아이가 만지면 바로 멈춘다 ----------
function startAuto(demo,kind=G.st,o={}){const s=CUR();G.auto=Object.assign({demo,t:0,st:kind,T:kind==='turn'?2.4:s.demoT},o);if(demo)say(kind==='turn'?DEMO.turn:s.demoText||DEMO[kind]);G.moved=99;}
function stopAuto(){const a=G.auto;if(!a)return;G.auto=null;dropHold();const s=CUR();if(s.demoStop)s.demoStop(a);if(a.demo)say();}
function autoStep(dt){
  const a=G.auto,s=CUR();
  if(!a){if(!s.demo||G.ptr!==null)return;const can=(s.ready?s.ready():!G.did)&&G.demos<(s.demos||3);
    if(can){if(G.idle>(G.touched?6:s.wait||1.2)){G.demos++;startAuto(true);}}
    else if(deco()&&G.did&&!G.turned&&G.turnDemos<2&&G.idle>2.6){G.turnDemos++;startAuto(true,'turn');}return;}
  a.t+=dt;G.idle=0;const k=a.t/a.T,st=G.st;s.demo(a,k,dt);if(G.st!==st)return;
  if(k>=1){G.auto=null;G.idle=0;if(s.demoStop)s.demoStop(a);if(a.demo){G.touched=true;say('이제 해 볼까요?');}}
}
// 꾹 눌러야 하는 단계에서는 손가락이 그 자리에서 계속 "꾸욱" 눌러 보인다. 누르는 동안에는 손가락 둘레 고리가 차오른다
function hand(){const a=G.auto,e=$('hand'),t=$('tap'),l=$('kk'),g=$('ring'),s=CUR(),demo=!!(a&&a.demo&&a.x!==undefined),pr=s.press?s.press():null,wait=!demo&&!a&&G.ptr===null&&pr;let x=0,y=0,q=0;
  if(demo){x=a.x;y=a.y;q=a.on?1:0;}else if(wait){const k=(G.t*.6)%1;q=smooth(.1,.2,k)*(1-smooth(.74,.84,k));[x,y]=pr;}
  const vis=demo||wait;e.style.opacity=vis?1:0;t.style.opacity=vis&&q>.5?1:0;
  if(vis){e.style.transform=`translate(${x-44}px,${y-15+(wait?(1-q)*16:0)}px) scale(${1.08-.16*q})`;t.style.transform=`translate(${x-34}px,${y-34}px) scale(${wait?1+.35*Math.sin(G.t*7)*.4:1})`;}
  const lb=vis&&s.press&&(pr||demo);l.style.opacity=lb?1:0;if(lb){const w=(pr&&pr[2])||s.pressText||'꾸욱';if(l.textContent!==w)l.textContent=w;l.style.transform=`translate(${clamp(x,72,W-72)}px,${Math.max(150,y-70)}px) translate(-50%,-50%) scale(${.94+.14*q})`;}
  const p=G.ptr!==null&&!a&&s.prog?s.prog():null;g.style.opacity=p===null?0:1;if(p!==null){g.style.transform=`translate(${G.px-66}px,${G.py-66}px)`;$('rg').style.strokeDashoffset=(360*(1-clamp(p,0,1))).toFixed(1);}}

// ---------- 시럽이 묻고 흘러내리는 표면 (공, 소용돌이, 막대 어디에나) ----------
function creamMat(o={}){
  const m=new THREE.MeshStandardMaterial(Object.assign({color:'#ffffff',vertexColors:true,roughness:.62,envMapIntensity:.85,side:THREE.DoubleSide,shadowSide:THREE.BackSide},o.m||{})),S=(o.scale||.9).toFixed(3),BP=(o.bump===undefined?.02:o.bump).toFixed(4),GL=(o.glow===undefined?.1:o.glow).toFixed(3),SP=(o.speck||0).toFixed(3);
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{tN:{value:noiT},eN:EAT.n,eB:EAT.b,eM:EAT.m});
    s.vertexShader='attribute vec4 sy;varying vec3 vE;uniform mat4 eM;varying vec4 vSy;varying vec3 vP;varying vec3 vOn;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSy=sy;vP=position;vOn=objectNormal;transformed+=objectNormal*smoothstep(.05,.8,sy.a)*.035;vE=(eM*modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader='varying vec4 vSy;varying vec3 vP;varying vec3 vOn;uniform sampler2D tN;varying vec3 vE;uniform float eN;uniform vec4 eB[8];\n'+s.fragmentShader
     .replace('#include <clipping_planes_fragment>','for(int i=0;i<8;i++){if(float(i)<eN){vec3 d=vE-eB[i].xyz;float q=eB[i].w*(1.+.05*sin(atan(d.y,d.x)*9.));if(dot(d,d)<q*q)discard;}}')
     .replace('#include <color_fragment>',`#include <color_fragment>
      vec3 aw=pow(abs(normalize(vOn)),vec3(4.));aw/=aw.x+aw.y+aw.z;
      vec3 n1=texture2D(tN,vP.xy*${S}).rgb*aw.z+texture2D(tN,vP.zy*${S}).rgb*aw.x+texture2D(tN,vP.xz*${S}).rgb*aw.y;
      vec3 n2=texture2D(tN,vP.xy*${S}*2.7+.3).rgb*aw.z+texture2D(tN,vP.zy*${S}*2.7+.3).rgb*aw.x+texture2D(tN,vP.xz*${S}*2.7+.3).rgb*aw.y;
      float wet=smoothstep(.09,.15,vSy.a+(n2.b-.5)*.03);float soak=smoothstep(.004,.1,vSy.a)*(1.-wet);vec3 sc=vSy.rgb/max(vSy.a,.02);sc=mix(sc,sc*sc,.35*smoothstep(.3,1.,vSy.a));
      diffuseColor.rgb*=.9+.2*n1.b;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.09,.05),${SP}*smoothstep(.72,.78,n1.b+n2.b*.12));
      diffuseColor.rgb=mix(diffuseColor.rgb,sc,soak*.45);diffuseColor.rgb=mix(diffuseColor.rgb,sc,wet);`)
     .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.1,wet);')
     .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      {float h=(n1.b*.7+n2.b*.5)*${BP}*(1.-wet*.95)+wet*smoothstep(.1,1.,vSy.a)*.03;if(gl_FrontFacing){vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),r1=cross(py,normal),r2=cross(normal,px);float dt=dot(px,r1);vec3 gr=sign(dt)*(dFdx(h)*r1+dFdy(h)*r2);normal=normalize(abs(dt)*normal-gr);}else{normal=normalize((viewMatrix*vec4(.15,.75,.65,0.)).xyz);diffuseColor.rgb=vColor.rgb*(.93+.1*n2.b);}}`)
     .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*mix(${GL},.08,wet);`);};
  m.customProgramCacheKey=()=>'cream'+S+BP+GL+SP;return m;
}
// 격자 표면: fn(u 0~1 둘레, v 0~1 위아래) → [x,y,z]. wrap이면 둘레가 이어진다
function gridG(nu,nv,fn,wrap=true){const P=[],I=[],n=wrap?nu:nu+1;for(let j=0;j<=nv;j++)for(let i=0;i<n;i++)P.push(...fn(i/nu,j/nv));
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*n+i,b=j*n+(i+1)%n,c=a+n,d=b+n;I.push(a,c,b,b,c,d);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return prep(g);}
function prep(g,c){const n=g.attributes.position.count;if(!g.attributes.color){const a=new Float32Array(n*3).fill(1);g.setAttribute('color',new THREE.BufferAttribute(a,3));}g.setAttribute('sy',new THREE.BufferAttribute(new Float32Array(n*4),4));if(c)tint(g,()=>c);return g;}
function tint(g,f){const a=g.attributes.color,p=g.attributes.position;for(let i=0;i<a.count;i++){const c=f(i,p.getX(i),p.getY(i),p.getZ(i));a.setXYZ(i,c.r,c.g,c.b);}a.needsUpdate=true;}
class Paint{
  constructor(Bg,box){this.B=Bg;this.box=box;this.ms=[];this.tops=[];this.n=0;this.ft=0;this.q=new THREE.Quaternion();}
  build(){ // 지금 모양 그대로 이웃을 잇는다: 꼭짓점마다 시럽이 흘러갈 두 곳
    const Bg=this.B;Bg.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(Bg.matrixWorld).invert(),M=new THREE.Matrix4(),NM=new THREE.Matrix3(),v=new V3();
    this.seg=[];let n=0;for(const m of this.ms){this.seg.push([m,n]);n+=m.geometry.attributes.position.count;}this.n=n;
    const P=this.P=new Float32Array(n*3),Nn=this.N=new Float32Array(n*3),d1=this.d1=new Int32Array(n).fill(-1),d2=this.d2=new Int32Array(n).fill(-1),s1=this.s1=new Float32Array(n),s2=this.s2=new Float32Array(n);
    for(const k of['A','r','g','b','A2','r2','g2','b2'])this[k]=new Float32Array(n);
    for(const [m,o] of this.seg){M.multiplyMatrices(inv,m.matrixWorld);NM.getNormalMatrix(M);const p=m.geometry.attributes.position,q=m.geometry.attributes.normal,ix=m.geometry.index.array;
      for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(M);P.set([v.x,v.y,v.z],(o+i)*3);v.fromBufferAttribute(q,i).applyMatrix3(NM).normalize();Nn.set([v.x,v.y,v.z],(o+i)*3);}
      const edge=(a,b)=>{let dy=P[a*3+1]-P[b*3+1];if(dy<0){const t=a;a=b;b=t;dy=-dy;}const s=dy/(Math.hypot(P[a*3]-P[b*3],dy,P[a*3+2]-P[b*3+2])+1e-6);if(b===d1[a]||b===d2[a])return;if(s>s1[a]){s2[a]=s1[a];d2[a]=d1[a];s1[a]=s;d1[a]=b;}else if(s>s2[a]){s2[a]=s;d2[a]=b;}};
      for(let i=0;i<ix.length;i+=3){edge(ix[i]+o,ix[i+1]+o);edge(ix[i+1]+o,ix[i+2]+o);edge(ix[i+2]+o,ix[i]+o);}}
    // 아래로 갈 데가 없으면 바로 밑 겹으로 옮겨 간다
    const H=new Map(),cs=.16,key=(x,y,z)=>((x/cs+60|0)*128+(y/cs+20|0))*128+(z/cs+60|0),face=i=>{const l=Math.hypot(P[i*3],P[i*3+2])+1e-4;return (Nn[i*3]*P[i*3]+Nn[i*3+2]*P[i*3+2])/l;};
    for(let i=0;i<n;i++)if(face(i)>.2){const k=key(P[i*3],P[i*3+1],P[i*3+2]);let a=H.get(k);if(!a)H.set(k,a=[]);a.push(i);}
    for(let i=0;i<n;i++){if(s1[i]>.16||Nn[i*3+1]>.3)continue;const x=P[i*3],y=P[i*3+1],z=P[i*3+2];let bd=.3,bi=-1;for(let a=-2;a<=2;a++)for(let b=-2;b<=0;b++)for(let c=-2;c<=2;c++){const L=H.get(key(x+a*cs,y+b*cs,z+c*cs));if(L)for(const u of L){const dy=y-P[u*3+1];if(dy<.03)continue;const d=Math.hypot(P[u*3]-x,dy,P[u*3+2]-z);if(d<bd){bd=d;bi=u;}}}
      if(bi>=0){d1[i]=bi;s1[i]=.6;d2[i]=-1;s2[i]=0;}}
    this.up();}
  hit(x,y){rayAt(x,y);return this.cast();}
  cast(){const h=ray.intersectObjects(this.ms,false)[0];if(!h)return null;const p=this.B.worldToLocal(h.point.clone()),n=h.face.normal.clone().transformDirection(h.object.matrixWorld).applyQuaternion(this.q.copy(this.B.quaternion).invert());return {p,n};}
  aim(x,y,m=.8){const h=this.hit(x,y);if(h)return h;const b=this.box,q=planeAt(x,y,this.B.position.z,sv),dx=q.x-this.B.position.x,dy=q.y-this.B.position.y;if(Math.abs(dx)>b.hw+1.15||dy<b.y0-.45||dy>b.y1+1.5)return null;
    for(let i=0;i<7;i++){const k=1-i*.13,yy=lerp((b.y0+b.y1)/2,clamp(dy,b.y0,b.y1),k),g=this.hit(...scr(sv.set(this.B.position.x+clamp(dx,-m*b.hw,m*b.hw)*k,this.B.position.y+yy,this.B.position.z)));if(g)return g;}return null;}
  random(){for(let i=0;i<12;i++){const b=this.box,h=this.hit(...scr(sv.set(this.B.position.x+rnd(-.55,.55)*b.hw,this.B.position.y+lerp(b.y0,b.y1,rnd(.45,.95)),this.B.position.z)));if(h)return h;}return {p:new V3(0,this.box.y1-.1,0),n:new V3(0,1,0)};}
  pour(noz,h){return h;}
  syrup(p,n,c,amt){const {P,N:Nn,A,r,g,b}=this,Q=.2;for(let i=0;i<this.n;i++){const dx=P[i*3]-p.x;if(dx>Q||dx<-Q)continue;const dy=P[i*3+1]-p.y,dz=P[i*3+2]-p.z,d=Math.sqrt(dx*dx+dy*dy+dz*dz);if(d>Q||Nn[i*3]*n.x+Nn[i*3+1]*n.y+Nn[i*3+2]*n.z<-.2)continue;const t=Math.min(amt*(1-d/Q),Math.max(0,1.3-A[i]));A[i]+=t;r[i]+=c.r*t;g[i]+=c.g*t;b[i]+=c.b*t;}this.ft=2.4;}
  line(a,b,c,w){const {P,N:Nn,A,r,g,b:bb}=this,dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,L=dx*dx+dy*dy+dz*dz+1e-9,x0=Math.min(a.x,b.x)-w,x1=Math.max(a.x,b.x)+w,y0=Math.min(a.y,b.y)-w,y1=Math.max(a.y,b.y)+w;
    for(let i=0;i<this.n;i++){const x=P[i*3],y=P[i*3+1];if(x<x0||x>x1||y<y0||y>y1)continue;const z=P[i*3+2],k=clamp(((x-a.x)*dx+(y-a.y)*dy+(z-a.z)*dz)/L,0,1),d=Math.hypot(x-a.x-dx*k,y-a.y-dy*k,z-a.z-dz*k)/w;if(d>=1)continue;const v=.72*(1-d*d);if(v>.1||v>A[i]){const q=Math.max(v,Math.min(A[i],.5));A[i]=q;r[i]=c.r*q;g[i]=c.g*q;bb[i]=c.b*q;}}this.dirty=true;}
  coat(lim,c){const {P,A,r,g,b}=this;for(let i=0;i<this.n;i++){const x=P[i*3],y=P[i*3+1],z=P[i*3+2],e=lim+.045*Math.sin(Math.atan2(z,x)*5+1)+.03*Math.sin(Math.atan2(z,x)*11);if(y<e)continue;const q=Math.min(.62,.2+(y-e)*3);A[i]=Math.max(q,Math.min(A[i],.62));r[i]=c.r*A[i];g[i]=c.g*A[i];b[i]=c.b*A[i];}this.dirty=true;}
  flow(){const {n,A,r,g,b,A2,r2,g2,b2,d1,d2,s1,s2}=this;A2.fill(0);r2.fill(0);g2.fill(0);b2.fill(0);
    for(let i=0;i<n;i++){const a=A[i];if(!a)continue;const k=d1[i];let mv=k<0||a<.26?0:(a-.26)*.4*Math.min(1,s1[i]*1.5),f=mv/a;const put=(m,q)=>{A2[m]+=a*q;r2[m]+=r[i]*q;g2[m]+=g[i]*q;b2[m]+=b[i]*q;};put(i,1-f);if(f){const w=d2[i]<0?0:s2[i]/(s1[i]+s2[i]+1e-6);put(k,f*(1-w));if(w)put(d2[i],f*w);}}
    for(let i=0;i<n;i++)if(A2[i]>1.4){const k=1.4/A2[i];A2[i]=1.4;r2[i]*=k;g2[i]*=k;b2[i]*=k;}
    for(const k of['A','r','g','b']){const t=this[k];this[k]=this[k+'2'];this[k+'2']=t;}}
  up(){for(const [m,o] of this.seg||[]){const a=m.geometry.attributes.sy,d=a.array;for(let i=0;i<a.count;i++){const k=o+i;d[i*4]=this.r[k];d[i*4+1]=this.g[k];d[i*4+2]=this.b[k];d[i*4+3]=this.A[k];}a.needsUpdate=true;}}
  drop(h,p,n){p=p.clone();n=n.clone();const k=h.k;
    for(let i=0;i<7;i++){let moved=0;for(const u of this.tops){sv.subVectors(p,u.p);const d=sv.length(),Q=(u.k.r+k.r)*.92;if(d<Q){sv.addScaledVector(n,-sv.dot(n));if(sv.lengthSq()<1e-5)sv.set(rnd(-1,1),.2,0);sv.normalize();p.addScaledVector(sv,(Q-d)*.7);moved=1;}}if(!moved)break;
      // 밀려난 자리를 다시 표면에 붙인다
      const o=loc(tv.copy(p).addScaledVector(n,.55),new V3()),e=n.clone().applyQuaternion(this.B.quaternion).negate();ray.set(o,e);const q=this.cast();if(q&&q.p.distanceTo(p)<.5){p=q.p;n.lerp(q.n,.7).normalize();}}
    const o=h.o,w=new V3();o.getWorldPosition(w);scene.remove(o);this.B.add(o);this.B.worldToLocal(w);o.position.copy(w);
    const q=new THREE.Quaternion();if(k.stick)q.setFromUnitVectors(up3,tv.copy(n).multiplyScalar(.75).add(up3).normalize()).multiply(qd.setFromAxisAngle(up3,h.spin));
    else if(k.tilt>.4)q.setFromUnitVectors(up3,tv.copy(n).addScaledVector(up3,.3).normalize()).multiply(qd.setFromAxisAngle(up3,h.spin));
    else{const z=n.clone().addScaledVector(up3,.12).normalize(),x=new V3().crossVectors(up3,z).normalize(),y=new V3().crossVectors(z,x);q.setFromRotationMatrix(tm.makeBasis(x,y,z)).multiply(qd.setFromAxisAngle(tv.set(0,0,1),Math.sin(h.spin)*.35));}
    const t={o,k,p,n,q0:o.quaternion.clone(),q,from:w,to:p.clone().addScaledVector(n,k.stick?-.1:k.sit*(this.box.sit||.72)),t:0,sq:0,sv:0,fall:true};this.tops.push(t);if(this.tops.length>30)this.B.remove(this.tops.shift().o);}
  step(dt){
    if(this.ft>0&&this.n){this.ft-=dt;this.flow();this.up();}else if(this.dirty){this.dirty=false;this.up();}
    for(const t of this.tops){if(t.fall){t.t=Math.min(1,t.t+dt*6.5);const e=t.t*t.t;t.o.position.lerpVectors(t.from,t.to,e);t.o.quaternion.slerpQuaternions(t.q0,t.q,e);t.o.scale.setScalar(damp(t.o.scale.x,1,20,dt));if(t.t>=1){t.fall=false;t.sv=-7;landed(loc(t.p,new V3()));}}
      else if(t.sq||t.sv){t.sv+=(-t.sq*420-t.sv*15)*dt;t.sq+=t.sv*dt;const s=clamp(t.sq,-.35,.35);t.o.scale.set(1-s*.5,1+s,1-s*.5);if(Math.abs(t.sq)<.002&&Math.abs(t.sv)<.02){t.sq=t.sv=0;t.o.scale.set(1,1,1);}}}}
  jiggle(q){for(const m of this.ms)m.scale.set(1+q*.35,1-q*.5,1+q*.35);}
  reset(){for(const t of this.tops)this.B.remove(t.o);this.tops.length=0;this.ft=0;if(this.n){for(const k of['A','r','g','b'])this[k].fill(0);this.up();}this.n=0;this.seg=[];}
}

// ---------- 소프트 아이스크림: 별 모양 줄이 빙글빙글 쌓인다 ----------
function softServe({turns=4.05,R0=.46,r0=.235,y0=.5,high=1.12,M=440,K=30,mat:mt}){
  const pt=u=>{const a=u*turns*TAU,q=smooth(.9,1,u),ro=R0*Math.pow(1-u,.82);return new V3(Math.cos(a)*ro,y0+high*Math.pow(u,1.08)+q*.2,Math.sin(a)*ro);};
  const raw=[],acc=[0];for(let i=0;i<=1600;i++){raw.push(pt(i/1600));if(i)acc.push(acc[i-1]+raw[i].distanceTo(raw[i-1]));}const len=acc[1600],C=[],U=[];for(let i=0,j=0;i<=M;i++){const s=len*i/M;while(j<1599&&acc[j+1]<s)j++;const f=(s-acc[j])/(acc[j+1]-acc[j]);C.push(raw[j].clone().lerp(raw[j+1],f));U.push((j+f)/1600);}
  const T=new V3(),n1=new V3(),n2=new V3(),rad=i=>r0*(1-.42*U[i])*Math.min(1,Math.sqrt(i/9))*(1-Math.pow(smooth(.86,1,U[i]),1.4)*.96);
  const g=gridG(K,M,(u,v)=>{const i=Math.round(v*M),a=u*TAU+v*len*2.1;T.subVectors(C[Math.min(M,i+1)],C[Math.max(0,i-1)]).normalize();n1.copy(up3).addScaledVector(T,-T.y).normalize();n2.crossVectors(T,n1);const r=rad(i)*(1+.19*Math.cos(u*TAU*6)),x=Math.cos(a)*r,y=Math.sin(a)*r*.94;return [C[i].x+n2.x*x+n1.x*y,C[i].y+n2.y*x+n1.y*y,C[i].z+n2.z*x+n1.z*y];});
  const m=solid(new THREE.Mesh(g,mt)),kc=j=>j*3/K;
  // 내려오는 줄
  const rg=gridG(K,10,(u,v)=>{const a=u*TAU,r=r0*.86*(1+.19*Math.cos(a*6))*(1-.1*Math.sin(v*PI));return [Math.cos(a+v*1.4)*r,-v,Math.sin(a+v*1.4)*r];}),rope=solid(new THREE.Mesh(rg,mt));rope.visible=false;
  const cap=solid(new THREE.Mesh(prep(new THREE.SphereGeometry(1,20,14)),mt));
  const S={mesh:m,rope,cap,p:0,
    colors(cs){const f=j=>{const q=(j%K+.5)*3/K,i=q|0,w=smooth(.86,1,q-i);return col.copy(cs[i%3]).lerp(cs[(i+1)%3],w);};tint(g,f);tint(rg,f);tint(cap.geometry,(i,x,y,z)=>f(((Math.atan2(z,x)/TAU+1)%1)*K));},
    tip(p,o){const f=clamp(p,0,1)*M,i=Math.min(M-1,f|0);return o.copy(C[i]).lerp(C[i+1],f-i);},
    grow(p){S.p=p;const r=Math.floor(clamp(p,0,1)*M);g.setDrawRange(0,r*K*6);m.visible=r>1;const i=Math.max(1,r),q=rad(i)*.96;cap.visible=r>1&&p<.995;S.tip(p,cap.position);cap.scale.set(q,q*.9,q);}};
  m.frustumCulled=rope.frustumCulled=false;return S;
}

// ---------- 매 프레임 ----------
const noz=new V3(),tgt=new V3();
function decoStep(dt,t){
  const D=R.treat,free=deco()||G.st==='done';
  if(G.pend&&(G.pend.t+=dt)>.24){const q=G.pend;G.pend=null;G.rot=false;grab(G.st==='syrup'?G.lastB||tools[0]:G.lastD||dishes[0],q.x,q.y,true);}
  if(free){const d=G.rotIn||0;G.rotIn=0;
    if(G.arr&&G.ptr!==null&&G.moved<14){G.bv=damp(G.bv,G.arr*2.6,8,dt);G.by+=G.bv*dt;G.turned=true;G.idle=0;}
    else if(G.rot&&G.ptr!==null){G.by+=d;G.bv=damp(G.bv,clamp(d/dt,-4,4),16,dt);}
    else{G.bv=damp(G.bv,0,2.6,dt);G.by+=G.bv*dt;if(R.flip&&Math.abs(G.bv)<2.4)G.by=damp(G.by,PI*Math.round((G.by+G.bv*.38)/PI),5*(1-Math.abs(G.bv)/2.4),dt);}
    B.rotation.y=damp(B.rotation.y,G.by,16,dt);const n=Math.round(B.rotation.y/(PI/8));if(n!==G.det&&G.st!=='done'){G.det=n;SND.grain(2600,7,.16,.022);SND.tone(880,.018,.05);}}
  {const on=free||G.fly>.25;G.tt=damp(G.tt||0,on?(G.st==='done'?.76:1):0,on?9:20,dt);TT.visible=G.tt>.02;TT.scale.set(G.tt,1,G.tt);TT.position.x=free?B.position.x:0;TT.rotation.y=B.rotation.y;
    const show=deco()&&!G.hold&&!G.auto;for(const a of ARR){[a.x,a.y]=scr(wc.set(a.d*1.42,.5,3.35));a.x=clamp(a.x,40,W-40);a.el.style.opacity=show?1:0;a.el.classList.toggle('go',deco()&&G.rot&&(G.arr===a.d||(!G.arr&&G.bv*a.d>.5)));a.el.style.transform=`translate(${a.x-32}px,${a.y-32}px)`;}}
  G.jv+=(-G.jig*260-G.jv*13)*dt;G.jig+=G.jv*dt;D.jiggle(clamp(G.jig,-.08,.08));
  // 병
  let pouring=false;
  for(const b of tools){b.show=clamp(b.show+(G.st==='syrup'?dt*2.2:-dt*3),0,1);b.g.visible=b.show>.01;b.bl.visible=b.g.visible&&G.hold!==b;if(!b.g.visible)continue;
    const held=G.hold===b;let gx=b.home.x,gy=b.home.y,gz=b.home.z+(1-smooth(0,1,b.show))*3,tl=0,hit=null;
    const tip=b.tip||1.42;if(held){hit=b.pen?D.hit(G.px,G.py):D.aim(G.px,G.py);if(hit){loc(hit.p,wc);wn.copy(hit.n).applyQuaternion(B.quaternion);tl=1;gx=wc.x+wn.x*.07;gy=wc.y+(b.gap||.46);gz=wc.z+wn.z*.07;}
      else{planeAt(G.px,G.py,b.home.z-.7,wc);gx=wc.x;gy=Math.max(.05,wc.y-.7);gz=b.home.z-.7;}}
    b.tilt=damp(b.tilt,tl,held?10:8,dt);const ti=smooth(0,1,b.tilt),th=ti*(b.lean||PI-.5),fol=b.pen?34:18;b.g.rotation.z=-th;b.g.position.set(damp(b.g.position.x,gx-Math.sin(th)*tip*ti,fol,dt),damp(b.g.position.y,gy-(tl?Math.cos(th)*tip*ti:0),fol,dt),damp(b.g.position.z,gz,fol,dt));
    if(b.pen){if(held&&hit&&(!G.auto||G.auto.draw)){if(b.emit(dt,hit,null,t)){G.used+=dt;if(!G.auto||!G.auto.demo){G.did=true;G.idle=0;}if(G.did)okBtn(true);}}else b.lp=null;}
    else if(held&&hit&&b.tilt>.86){noz.set(0,tip,0).applyEuler(b.g.rotation).add(b.g.position);const q=Math.hypot(noz.x-gx,noz.z-gz)<.35&&D.pour(noz,hit);
      if(q&&b.emit){b.emit(dt,hit,noz,t);G.used+=dt;if(!G.auto||!G.auto.demo){G.did=true;G.idle=0;}if(G.did)okBtn(true);b.g.position.y+=Math.sin(t*38)*.035;b.g.rotation.z+=Math.sin(t*31)*.05;}
      else if(q){pouring=true;loc(q.p,wc);b.ty=wc.y;const w=t*9;tgt.copy(q.p);tgt.x+=Math.sin(w)*.07;tgt.z+=Math.cos(w*1.3)*.07;D.syrup(tgt,q.n,b.s.c,dt*(G.auto&&G.auto.demo?1.7:3.4));G.used+=dt;if(!G.auto||!G.auto.demo){G.did=true;G.idle=0;}if(G.did)okBtn(true);stream.material.color.copy(b.s.c);if(!G.auto||!G.auto.demo)HK.wish('fl','s'+b.i);}}
    b.bl.position.z=b.g.position.z;b.body.scale.set(1+(held&&pouring?Math.sin(t*22)*.025+.03:0),1,1+(held&&pouring?-.05:0));}
  stream.visible=pouring;if(pouring){const b=G.hold,L=Math.max(.04,noz.y-b.ty+.02);stream.position.set(noz.x,b.ty+L/2-.01,noz.z);stream.scale.set(1+Math.sin(t*30)*.12,L,1+Math.cos(t*27)*.12);}
  if(deco())SND.loop('pour',pouring?.16:0,pouring?620+Math.sin(t*17)*180:null);if(pouring&&Math.random()<dt*7)SND.squeeze();
  dishStep(dishes,G.st==='top',dt);
  if(G.hold&&G.hold.kind==='topping'){const h=G.hold,hit=D.aim(G.px,G.py);let to;if(hit){to=loc(hit.p,wc).add(wn.copy(hit.n).applyQuaternion(B.quaternion).multiplyScalar(.36));}else{to=planeAt(G.px,G.py,5.1,wc);to.y=Math.max(to.y+.12,.3);}h.o.position.set(damp(h.o.position.x,to.x,20,dt),damp(h.o.position.y,to.y,20,dt),damp(h.o.position.z,to.z,20,dt));h.o.rotation.set(Math.sin(t*4)*.12,h.k.tilt>.4?h.spin:0,Math.cos(t*3.4)*.16);h.o.scale.setScalar(damp(h.o.scale.x,1.18,12,dt));}
  D.step(dt);
}
// 다 만든 음식이 앞 돌림판으로 날아온다
function flyOut(dt,from,next='syrup',arc=.28){if(!G.fly){G.fly=.0001;SND.chime();buzz([20,30,40]);burst(from.clone().add(tv.set(0,1.8,.45)),20,['#ffd84d','#ffffff','#9be7ff'],2.6);}
  G.fly=Math.min(1,G.fly+dt*.95);const k=smooth(0,1,smooth(.18,1,G.fly));B.position.lerpVectors(from,BOUT,k);B.position.y+=Math.sin(k*PI)*arc;if(G.fly>=1){SND.grain(500,1.5,.3,.09);G.jv+=1.5;go(next);}}
function step(dt){
  G.t+=dt;G.idle+=dt;G.still+=dt;const t=G.t;autoStep(dt);
  const s=CUR();if(R.step)R.step(dt,t);if(s.step&&R.S[G.st]===s)s.step(dt,t);
  if(R.M)for(const m of R.M){const off=deco()||s.off||G.st==='done';m.position.x=damp(m.position.x,off?-6.5:0,3,dt);m.visible=m.position.x>-6;}
  const bl=(t%3.7)<.13?.12:1;for(const E of eyeSets)E.forEach((e,i)=>{e.scale.y=damp(e.scale.y,E.shut?.2:bl,30,dt);e.position.x=(i?1:-1)*E.x+(E.dx||0);});
  flyStep(dt);decoStep(dt,t);fxStep(dt,t);
  const mk=deco()||s.off||G.st==='done'||G.fly?1:0,sf=mk?[0,1,3]:(R.look||[0,2,0]);look.follow(...sf);camStep(dt);SND.music();hand();air.step(dt,G.t);if(tick)tick(dt);
}
let last=0,running=false;
function frame(now){if(!running)return;requestAnimationFrame(frame);const dt=Math.max(.001,Math.min(.05,(now-last)/1000||.016));last=now;step(dt);look.tick(now);render();}
let tick=null;const setTick=f=>{tick=f;};
let after=null;const onRender=f=>{after=f;};
function run(on){if(on===running)return;running=on;if(on){last=performance.now();requestAnimationFrame(frame);}else SND.quiet();}
document.addEventListener('visibilitychange',()=>{last=performance.now();});
resize();
function render(){renderer.render(scene,camera);if(after)after();}
window.__dbg={G,SND,look,step,render,THREE,scene,camera,bottles,get tools(){return tools;},get dishes(){return dishes;},get R(){return R;},get B(){return B;},get fly(){return fly;},scr,go,info:()=>renderer.info.render};
const __R=()=>R;
export {__R,decoDown,decoMove,decoUp,onFood,foodScr,ARR,SY,THREE,SND,look,renderer,scene,camera,mat,solid,rbox,mesh,ball,tex,lathe,clay,glass,glassPair,blobAt,V3,PI,TAU,clamp,lerp,rnd,smooth,damp,PINK,CREAM,MINT,YEL,METAL,DARK,noiT,face,crank,beadRow,TT,spawn,puff,mist,burst,bottles,stream,TK,makeDish,dishStep,heartG,starG,berryM,G,W,Hh,fly,flyTo,BOUT,DECO,CP,cam,say,okBtn,go,openRecipe,reset,onRender,setTick,run,render,step,HK,EAT,setWall,wanted,wn,CUR,deco,camStep,resize,useDishes,scr,rayAt,ray,planeAt,floorAt,near,newTop,dropHold,landed,startAuto,buzz,flyOut,Paint,creamMat,gridG,prep,tint,softServe,loc,tv,tm,ts,qd,up3,wc,col,$,shapeG};
