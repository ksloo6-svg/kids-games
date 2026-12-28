/* 씽씽 레이싱: 화면 바꾸기, 저장, 단추. 경주 한 판은 race.js, 장소는 world.js. */
import * as THREE from '../three.module.min.js';
import {createLook} from '../../common/look3d.js?v=1';
import {loadCars,carMaterial} from './car.js';
import {makeSky,buildWorld,texReady,tex,canvasTex,THEMES,ORDER} from './world.js';
import {makeLevel} from './levels.js';
import {Race,RESULT} from './race.js';
import {Sprites,Trails,SpeedLines,EdgeBlur} from './fx.js';
import {play,music,ready,engine} from './sound.js';
if(!CanvasRenderingContext2D.prototype.roundRect)CanvasRenderingContext2D.prototype.roundRect=function(x,y,w,h,r){this.moveTo(x+r,y);this.arcTo(x+w,y,x+w,y+h,r);this.arcTo(x+w,y+h,x,y+h,r);this.arcTo(x,y+h,x,y,r);this.arcTo(x,y,x+w,y,r);this.closePath();}; // 예전 아이폰
const KG=window.KG,$=q=>document.querySelector(q),TEST=new URLSearchParams(location.search).has('test');

// ---------- 자동차 정보 ----------
const CARS=[['sport','번개','#0747d2'],['police','경찰차','#1b2f6e'],['dino','공룡차','#2fb84a'],['suv','왕바퀴','#f0452f'],['muscle','머슬카','#ff8a12'],['wedge','번쩍이','#ffc400'],['round','동글이','#ff4f9a'],['formula','레이서','#e3122a']];
const COLORS=['#0747d2','#e3122a','#ffc400','#2fb84a','#ff8a12','#ff4f9a','#7a35f0','#12b5d8','#e8ecf2','#1b2030'];
const EXH={sport:[.62,.30,2.15],police:[.62,.30,2.35],dino:[.5,.34,2.0],suv:[.62,.48,2.1],muscle:[.62,.30,2.35],wedge:[.32,.42,2.2],round:[.55,.30,1.85],formula:[.16,.62,2.2]};
const UPS=[['speed','속도','<path d="M6 27a14 14 0 1 1 28 0" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/><path d="M20 27l8-12" stroke="#ff4a5e" stroke-width="4.5" stroke-linecap="round"/><circle cx="20" cy="27" r="3.4" fill="#ffd21f"/>'],['handle','핸들','<circle cx="20" cy="20" r="14" fill="none" stroke="#fff" stroke-width="5"/><path d="M7 19h26M20 21v12" stroke="#fff" stroke-width="4"/><circle cx="20" cy="20" r="4.4" fill="#ffd21f"/>'],['turbo','터보','<path d="M23 3L8 23h9l-3 14 17-21h-10z" fill="#3fe3ff" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/>']];
// ---------- 저장 ----------
const S=Object.assign({max:1,lv:1,coins:0,car:'sport',cars:['sport'],col:{},up:{speed:0,handle:0,turbo:0},prog:0,seen:0},(()=>{try{return JSON.parse(localStorage.getItem('racing-save'))||{};}catch(e){return{};}})());
const save=()=>{try{localStorage.setItem('racing-save',JSON.stringify(S));}catch(e){}};
const info=n=>CARS.find(c=>c[0]===n)||CARS[0],colorOf=n=>S.col[n]||info(n)[2],nextCar=()=>CARS.find(c=>!S.cars.includes(c[0]));
const price=k=>25+20*S.up[k];

// ---------- 장면 ----------
const canvas=$('#c'),scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(56,1,.25,2200);scene.add(cam);
const look=createLook(THREE,{canvas,scene,shadowArea:15,minFps:42,exposure:1.17,onQuality:()=>resize()}),R=look.renderer;look.sky.visible=false;scene.remove(look.sky);
R.setClearColor(0x000000,0);
const sky=makeSky();scene.add(sky);
const ctx={scene,cam,look,sky,plates:{},plate(k){return this.plates[k]||(this.plates[k]=canvasTex(256,128,(g,w,h)=>{g.setTransform(1,0,-.22,1,14,0);g.fillStyle=k===1?'#e8a400':'#10183c';g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=5;g.beginPath();g.roundRect(24,14,208,92,14);g.fill();g.stroke();g.fillStyle='#fff';g.textBaseline='middle';g.textAlign='center';g.font='italic 900 84px Num';g.fillText(k,92,66);g.font='64px Race';g.fillText('등',160,68);}));},
  goal(){return this.goalTex||(this.goalTex=canvasTex(1024,172,(g,w,h)=>{const q=h/4;for(let i=0;i<w/q;i++)for(let j=0;j<4;j++){g.fillStyle=(i+j)%2?'#10162e':'#ffffff';g.fillRect(i*q,j*q,q+1,q+1);}g.fillStyle='#e8203a';g.fillRect(w*.27,0,w*.46,h);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.font='132px Race';g.fillText('도착',w/2,h*.54);}));}};
let W=0,H=0,race=null,world=null,mode='boot',busy=false,paused=false,blur=null,sx=0,t=0,gar=null;
function resize(){const w=innerWidth,h=innerHeight;if(!w||!h)return;W=w;H=h;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();if(gar)gar.cam.aspect=w/h;}
addEventListener('resize',resize);addEventListener('orientationchange',()=>setTimeout(resize,250));

// ---------- 작은 3D 그림 (단추·결과에 쓰는 사진) ----------
const pics={};
function photo(key,obj,w,h,dir,fov=26,pad=1.06,cy=0){
  const s=new THREE.Scene();s.environment=scene.environment;const L=new THREE.DirectionalLight('#fff4e0',2.4);L.position.set(4,8,6);s.add(L,new THREE.HemisphereLight('#dfeaff','#8890c0',.7),obj);
  const bb=new THREE.Box3().setFromObject(obj),sp=bb.getBoundingSphere(new THREE.Sphere()),c=new THREE.PerspectiveCamera(fov,w/h,.1,200),d=sp.radius/Math.sin(Math.min(fov,2*Math.atan(Math.tan(fov*Math.PI/360)*w/h)*180/Math.PI)*Math.PI/360)*pad;c.position.set(...dir).normalize().multiplyScalar(d).add(sp.center);c.lookAt(sp.center.x,sp.center.y+cy,sp.center.z);
  const pr=R.getPixelRatio(),sh=R.shadowMap.enabled;R.shadowMap.enabled=false;R.setPixelRatio(1);R.setSize(w,h,false);R.setClearColor(0x000000,0);R.clear();R.render(s,c);pics[key]=canvas.toDataURL('image/png');R.shadowMap.enabled=sh;R.setPixelRatio(pr);s.remove(obj);
}
function photos(){
  const pm=(name,col)=>{const m=carMaterial(THREE);m.userData.u.uPaint.value.set(col||'#ffffff');m.userData.u.uRim.value.setRGB(0,0,0);return new THREE.Mesh(ctx.kit.get(name),m);};
  photo('coin',pm('coin'),96,96,[.35,.12,1],24,.98);{const g=new THREE.Group(),m=pm('nitro');m.rotation.x=-Math.PI/2;g.add(m);g.rotation.z=-.42;photo('nitro',g,160,160,[.2,.1,1],24,.98);}
  for(const [k,c] of[['cup1','#ffc21a'],['cup2','#cfd8e8'],['cup3','#e08a4a']])photo(k,pm('cup',c),220,250,[.35,.22,1],24,.94);
  for(const [n,,c] of CARS)photo('car-'+n,ctx.cars.make(n,colorOf(n)).root,300,176,[-1,.42,-1.25],22,.80);
  document.querySelectorAll('#coin img,#purse img,.earn img').forEach(i=>i.src=pics.coin);$('#turbo img').src=pics.nitro;
}
const shotCar=n=>{photo('car-'+n,ctx.cars.make(n,colorOf(n)).root,300,176,[-1,.42,-1.25],22,.80);resize();};

// ---------- 레벨 열기 ----------
const cover=on=>{$('#cover').classList.toggle('off',!on);},wait=ms=>new Promise(r=>setTimeout(r,TEST?0:ms));
async function open(lv,to='menu'){
  if(busy)return;busy=true;const first=mode==='boot';if(!first){cover(true);await wait(360);}
  if(race){race.dispose();world.dispose();race=world=null;}
  S.lv=lv;save();const L=makeLevel(lv);world=buildWorld(ctx,L);await texReady();newRace(L);
  document.documentElement.style.setProperty('--top',world.T.top);document.documentElement.style.setProperty('--ui',world.T.ui);
  show('menu');resize();step(1/60);world.cull(cam.position);render();await wait(60);cover(false);busy=false;if(to==='race')start();
}
function newRace(L){const n=S.car;race=new Race(ctx,world,L,{car:{name:n,color:colorOf(n),exh:EXH[n]},up:S.up,on});}
function show(m){
  mode=m;if(m!=='race')$('#big').innerHTML='';for(const [id,k] of[['hud','race'],['menu','menu'],['garage','garage'],['result','result'],['newcar','newcar']])$('#'+id).hidden=m!==k;
  if(m==='menu'){$('#lvbox b').textContent='레벨 '+S.lv;$('#lvbox span').textContent=THEMES[ORDER[(S.lv-1)%5]].name;$('#lvl').disabled=S.lv<=1;$('#lvr').disabled=S.lv>=S.max;$('#togar img').src=pics['car-'+S.car];$('#togar').classList.toggle('dot',!!S.fresh||UPS.some(u=>S.up[u[0]]<10&&S.coins>=price(u[0])));purse();music('menu',.30);}
  if(m==='garage')music('menu',.30);
  if(m==='race'){$('#plv').textContent='레벨 '+S.lv;$('#coin b').textContent=0;hud(true);}
}
const purse=()=>{$('#purse b').textContent=S.coins;};
function start(){if(mode!=='menu'||busy)return;show('race');race.begin();music(null);ready(song());}
const song=()=>S.lv%2?'race1':'race2';
async function again(lv,to){cover(true);await wait(340);if(lv===S.lv&&race){const L=race.L;race.dispose();const L2=makeLevel(lv);race.L=L2;/* 길은 그대로 두고 물건만 다시 */newRace(L2);show('menu');step(1/60);render();cover(false);if(to==='race')start();}else open(lv,to);}

// ---------- 경주 중 일어난 일 ----------
const big=(h,c='')=>{$('#big').innerHTML=`<b class="${c}">${h}</b>`;};
let handT=0,turboHint=false,lastUp=0;
function on(e,a,b){
  if(e==='count'){big(a);play('beep',{rate:1+(3-a)*.06});}
  else if(e==='go'){big('출발!','ko');play('go');music(song(),.30);handT=0;$('#hand').hidden=false;$('#hand').style.opacity=1;}
  else if(e==='rank'){const r=$('#rank');r.querySelector('b').textContent=a;r.className=a===1?'r1':a>=5?'low':'';if(b&&race.phase==='run'){void r.offsetWidth;r.classList.add('pop');if(t-lastUp>.4){lastUp=t;play('up',{vol:.55,rate:1.3-a*.06});}if(a===1&&race.first&&race.go>4)big('1등!','yel');}}
  else if(e==='coin'){$('#coin b').textContent=a;const c=$('#coin');c.classList.remove('pop');void c.offsetWidth;c.classList.add('pop');play('coin',{vol:.5,rate:1+(a%8)*.045});}
  else if(e==='turbo'){play('boost');if((S.tn=(S.tn||0)+1)<=3)big('터보!','yel');$('#hand2').hidden=true;S.seen|=2;}
  else if(e==='pad')play('boost',{vol:.7,rate:1.25});
  else if(e==='nitro')play('unlock',{vol:.6,rate:1.35});
  else if(e==='crash'){play('crash');}else if(e==='jump')play('jump');else if(e==='land')play('land');else if(e==='ball')play('ball');else if(e==='smash')play('smash');else if(e==='knock')play('knock');else if(e==='bump')play('knock',{vol:.5,rate:.8});else if(e==='ram')play('ram');
  else if(e==='finish'){big(a+'등!',a===1?'fin yel':'fin');play('win',a===1?{}:{vol:.7});music(null);$('#hand').hidden=true;$('#hand2').hidden=true;setTimeout2(()=>finish(a),RESULT);}
}
let timers=[];const setTimeout2=(f,s)=>timers.push([t+s,f]);
function hud(force){
  const r=race,k=r.me.v/r.base,km=Math.round(k*158+(r.me.boost>0?18:0));if(force){$('#rank b').textContent=6;$('#rank').className='low';}
  $('#spd b').textContent=km;$('#sp1').setAttribute('stroke-dasharray',`${Math.min(168,km/245*168)} 400`);$('#bar i').style.width=(r.prog*(100-11))+'%';
  const T=$('#turbo'),full=r.gauge>=1&&r.phase==='run';T.style.setProperty('--g',r.me.big?Math.max(0,r.me.boost/3):r.gauge);if(T.classList.contains('full')!==full)T.classList.toggle('full',full);$('#hand2').hidden=!(full&&!(S.seen&2)&&r.go>1);
}
function finish(rank){
  if(!race||race.phase!=='done')return;const bonus=[50,40,30,20,15,10][rank-1],got=race.coins+bonus;S.coins+=got;S.max=Math.max(S.max,S.lv+1);const nc=nextCar(),p0=S.prog;if(nc)S.prog=Math.min(1,S.prog+(rank===1?.5:rank<=3?.4:.34));save();
  const rs=$('#rs');rs.className=rank===1?'r1':'';$('#rs .cup').src=pics['cup'+Math.min(3,rank)];$('#rs h1 b').textContent=rank;
  $('#newbox').hidden=!nc;if(nc){$('#newbox').querySelectorAll('img').forEach(i=>i.src=pics['car-'+nc[0]]);const nb=$('#newbox');nb.style.setProperty('--p',p0*100+'%');setTimeout(()=>nb.style.setProperty('--p',S.prog*100+'%'),80);}
  show('result');const E=$('.earn b');E.textContent=TEST?got:0;if(!TEST){let k=0;const tm=setInterval(()=>{k++;E.textContent=Math.round(got*Math.min(1,k/16));if(k%3===0)play('coin',{vol:.35,rate:1+k*.03});if(k>=16)clearInterval(tm);},45);}
}
function goNext(){
  const nc=nextCar();if(nc&&S.prog>=.999){S.prog=0;S.cars.push(nc[0]);S.fresh=nc[0];save();show('newcar');openShow(nc[0]);$('#newcar p').textContent=nc[1];play('unlock');return;}
  open(S.lv+1);
}

// ---------- 차고 ----------
function makeGarage(){
  const s=new THREE.Scene();s.environment=scene.environment;s.background=new THREE.Color('#2a57e0');s.fog=new THREE.Fog('#2a57e0',9,26);const c=new THREE.PerspectiveCamera(34,1,.1,60);
  const g=new THREE.Mesh(new THREE.CircleGeometry(26,48).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:'#2f5ff0',roughness:.55}));g.receiveShadow=true;s.add(g);
  const st=new THREE.Mesh(new THREE.CylinderGeometry(3.15,3.35,.34,56),new THREE.MeshStandardMaterial({color:'#e9f0ff',roughness:.35}));st.position.y=.17;st.receiveShadow=true;s.add(st);const rg=new THREE.Mesh(new THREE.TorusGeometry(3.24,.085,10,72).rotateX(Math.PI/2),new THREE.MeshBasicMaterial({color:'#ffd21f'}));rg.position.y=.33;s.add(rg);
  const L=new THREE.DirectionalLight('#fff3dd',2.7);L.position.set(4,9,5);L.castShadow=true;L.shadow.mapSize.set(1024,1024);Object.assign(L.shadow.camera,{left:-4,right:4,top:4,bottom:-4,near:1,far:20});L.shadow.bias=-.0005;L.shadow.normalBias=.02;L.shadow.radius=4;s.add(L,new THREE.HemisphereLight('#dbe8ff','#3050c0',.75));
  // 뒤에서 도는 빛살
  const ray=new THREE.Mesh(new THREE.CircleGeometry(16,64),new THREE.ShaderMaterial({transparent:true,depthWrite:false,fog:false,uniforms:{t:{value:0}},vertexShader:'varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform float t;void main(){float a=atan(v.y,v.x),r=length(v)/16.;float k=smoothstep(-.15,.15,sin(a*9.+t*.35));gl_FragColor=vec4(.55,.75,1.,k*.20*(1.-r));}'}));ray.position.set(0,2.5,-9);s.add(ray);
  gar={s,cam:c,turn:new THREE.Group(),ray,i:0,car:null,a:.6};gar.turn.position.y=.34;s.add(gar.turn);
}
function setCar(n){if(gar.car){gar.turn.remove(gar.car.root);gar.car.mat.dispose();gar.car.w.dispose();}gar.car=ctx.cars.make(n,colorOf(n));gar.car.mat.userData.u.uSkyR.value.set('#a9ccff').multiplyScalar(.6);gar.turn.add(gar.car.root);gar.pop=0;gar.n=n;}
function openShow(n){if(!gar)makeGarage();setCar(n);gar.a=-2.5;resize();}
function garage(){show('garage');if(!gar)makeGarage();gar.i=CARS.findIndex(c=>c[0]===S.car);S.fresh=0;setCar(S.car);gar.a=-2.5;resize();garUI();}
function garUI(){
  const n=CARS[gar.i][0],own=S.cars.includes(n);$('#gname').textContent=CARS[gar.i][1];$('#cpl').disabled=gar.i<=0;$('#cpr').disabled=gar.i>=CARS.length-1;$('#cols').hidden=$('#ups').hidden=$('#pick').hidden=!own;$('#lock').hidden=own;
  if(gar.car){gar.car.mat.userData.u.uPaint.value.set(own?colorOf(n):'#0a1236');gar.dark=!own;gar.car.mat.envMapIntensity=own?1:.15;gar.car.mat.color.set(own?'#ffffff':'#0b1024');}
  if(!own){const nc=nextCar();$('#lock .pb i').style.width=(nc&&nc[0]===n?S.prog*100:0)+'%';return;}
  $('#cols').innerHTML='';for(const c of COLORS.slice(0,8)){const b=document.createElement('button');b.className='cl'+(colorOf(n)===c?' on':'');b.style.background=`radial-gradient(circle at 35% 28%,#fff8,transparent 45%),${c}`;b.setAttribute('aria-label','색');b.onclick=()=>{S.col[n]=c;save();play('click');gar.car.mat.userData.u.uPaint.value.set(c);gar.pop=0;garUI();};$('#cols').append(b);}
  $('#ups').innerHTML='';for(const [k,name,svg] of UPS){const lv=S.up[k],b=document.createElement('button');b.className='btn up'+(lv<10&&S.coins>=price(k)?'':' no');b.innerHTML=`<svg viewBox="0 0 40 40">${svg}</svg><span>${name}</span><div class="pips">${Array.from({length:5},(_,i)=>`<i class="${lv>=(i+1)*2?'on':''}" ${lv===i*2+1?'style="background:#2f9f3a"':''}></i>`).join('')}</div><div class="pr">${lv<10?`<img src="${pics.coin}" alt=""><b>${price(k)}</b>`:'<b>&nbsp;최고!</b>'}</div>`;
    b.onclick=()=>{if(S.up[k]>=10||S.coins<price(k)){play('knock',{vol:.4,rate:.7});return;}S.coins-=price(k);S.up[k]++;save();play('up');gar.pop=0;gar.glow=1;garUI();};$('#ups').append(b);}
  gname2();
}
const gname2=()=>{$('#gname').innerHTML=`${CARS[gar.i][1]} <span style="display:inline-flex;vertical-align:.12em;align-items:center;gap:.2em;background:rgba(12,22,58,.55);border-radius:1em;padding:.05em .5em .05em .15em;font-size:.62em"><img src="${pics.coin}" style="width:1.3em" alt=""><b class="num">${S.coins}</b></span>`;};
function garStep(dt){
  gar.a+=dt*.55;gar.pop=Math.min(1,gar.pop+dt*2.6);const q=gar.pop,k=q<1?1+Math.sin(q*Math.PI*2.2)*.12*(1-q):1;gar.turn.rotation.y=gar.a;gar.turn.scale.setScalar(k);gar.car.wheels(0,Math.sin(gar.a)*.3);gar.ray.material.uniforms.t.value+=dt;gar.glow=Math.max(0,(gar.glow||0)-dt*2);gar.car.mat.userData.u.uFlash.value=gar.glow*.35;
  const por=cam.aspect<1,c=gar.cam;c.aspect=cam.aspect;c.fov=por?44:34;const d=por?Math.max(9.6,2.75/(Math.tan(22*Math.PI/180)*c.aspect)):9.4;c.position.set(0,por?d*.34:2.9,d);c.lookAt(0,por?(mode==='newcar'?.7:-.55):(mode==='newcar'?.5:.35),0);c.updateProjectionMatrix();
}

// ---------- 매 프레임 ----------
let keys=0;
function step(dt){
  if(paused)return;t+=dt;for(let i=timers.length-1;i>=0;i--)if(t>=timers[i][0]){const f=timers[i][1];timers.splice(i,1);f();}
  if(mode==='garage'||mode==='newcar'){garStep(dt);engine(0,0);return;}
  if(!race)return;race.step(dt,cam,keys);ctx.fx.sp.end(dt);world.tick(t,cam.position);sky.tick(t);
  const me=race.me,k=me.v/race.base;ctx.fx.lines.tick(dt,race.phase==='run'?Math.min(1.3,k*.72+(me.boost>0?.5:0)):0);
  if(mode==='race'){hud();if(!$('#hand').hidden){handT+=dt;const lim=S.lv<=2?5.5:2.6;if(handT>lim||(sx>.6&&handT>1.2)){$('#hand').style.opacity=0;if(handT>lim+.6||sx>.6)$('#hand').hidden=true;}}}
  engine(mode==='race'?(race.phase==='done'?.5:1):mode==='result'?0:.35,race.phase==='menu'?0:k,me.boost>0,me.air>0);
}
function render(){
  if(mode==='garage'||mode==='newcar'){R.render(gar.s,gar.cam);return;}
  const p=race?race.me.car.root.position:cam.position,q=v=>Math.round(v*2)/2;look.sun.target.position.set(q(p.x),q(p.y),q(p.z));look.sun.position.copy(ctx.sunDir).multiplyScalar(24).add(look.sun.target.position);sky.position.copy(cam.position);
  R.render(scene,cam);if(blur&&race&&look.level<2)blur.draw(race.blur);
}
let last=0;function frame(now){requestAnimationFrame(frame);const dt=Math.min(.05,(now-last)/1000||0);last=now;if(document.hidden)return;step(dt);render();look.tick(now);}

// ---------- 손가락 ----------
const stage=$('#stage');let pid=null,px=0;
stage.addEventListener('pointerdown',e=>{if(pid===null){pid=e.pointerId;px=e.clientX;try{stage.setPointerCapture(pid);}catch(_){}}});
stage.addEventListener('pointermove',e=>{if(e.pointerId!==pid||mode!=='race'||!race||paused)return;const d=(e.clientX-px)/Math.min(W,560);px=e.clientX;if(race.phase==='run'||race.phase==='count'){race.drag(d);sx+=Math.abs(d);}});
const upP=e=>{if(e.pointerId===pid)pid=null;};stage.addEventListener('pointerup',upP);stage.addEventListener('pointercancel',upP);
const pressTurbo=()=>{if(mode==='race'&&race&&!paused){if(!race.turbo()&&race.phase==='run')play('knock',{vol:.3,rate:1.5});}};
$('#turbo').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();pressTurbo();});
addEventListener('keydown',e=>{if(e.key==='ArrowLeft')keys=-1;else if(e.key==='ArrowRight')keys=1;else if(e.key===' '||e.key==='ArrowUp'){if(e.repeat)return;if(mode==='menu')start();else pressTurbo();}});
addEventListener('keyup',e=>{if((e.key==='ArrowLeft'&&keys<0)||(e.key==='ArrowRight'&&keys>0))keys=0;});
// 잠깐 멈춤: 아이가 실수로 눌러도 바로 이어서 할 수 있게 두 단추를 보여 준다. 앱을 나가도 멈춘다
function setPause(v){paused=v;$('#pausebox').hidden=!v;pid=null;if(v)engine(0,0);if(race&&race.phase==='run')music(song(),v?.10:.30);}
$('#pause').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();if(mode==='race'&&race&&race.phase!=='done'){play('click');setPause(true);}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='race'&&race&&race.phase!=='done')setPause(true);});
const tap=(q,f)=>$(q).addEventListener('click',()=>{play('click');f();});
tap('#go',start);tap('#togar',garage);tap('#lvl',()=>S.lv>1&&open(S.lv-1));tap('#lvr',()=>S.lv<S.max&&open(S.lv+1));tap('#resume',()=>setPause(false));tap('#quit',()=>{setPause(false);music(null);timers=[];again(S.lv);});
tap('#again',()=>again(S.lv,'race'));tap('#next',goNext);tap('#cpl',()=>{gar.i=Math.max(0,gar.i-1);setCar(CARS[gar.i][0]);garUI();});tap('#cpr',()=>{gar.i=Math.min(CARS.length-1,gar.i+1);setCar(CARS[gar.i][0]);garUI();});
tap('#gback',()=>{shotCar(S.car);again(S.lv);});
tap('#pickb',()=>{const n=CARS[gar.i][0],ch=S.car!==n||gar.painted;S.car=n;save();shotCar(n);again(S.lv);});
tap('#takeb',()=>{S.car=S.fresh||S.car;S.fresh=0;save();S.lv++;open(S.lv);});
KG.home($('#tools'));$('#tools').append(KG.soundButton());

// ---------- 시작 ----------
(async()=>{
  R.setSize(innerWidth,innerHeight,false);const [cars,kit]=await Promise.all([loadCars(THREE,'js/cars.bin?v=1'),loadCars(THREE,'js/props.bin?v=1'),document.fonts?Promise.all([document.fonts.load('40px Race','등'),document.fonts.load('italic 900 40px Num','1')]).catch(()=>{}):0]);ctx.cars=cars;ctx.kit=kit;
  ctx.blobTex=canvasTex(64,128,(g,w,h)=>{const im=g.createImageData(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const dx=Math.max(0,Math.abs(x/w-.5)*2-.30)/.70,dy=Math.max(0,Math.abs(y/h-.5)*2-.55)/.45,d=Math.min(1,Math.hypot(dx,dy)),i=(y*w+x)*4;im.data[i]=8;im.data[i+1]=10;im.data[i+2]=26;im.data[i+3]=255*Math.pow(1-d,1.6);}g.putImageData(im,0,0);});
  ctx.fx={sp:new Sprites(scene),trails:new Trails(scene,6),lines:new SpeedLines(cam)};blur=new EdgeBlur(R);
  photos();resize();if(!S.cars.includes(S.car))S.car='sport';await open(Math.min(S.lv,S.max));
  if(!TEST)requestAnimationFrame(frame);
  window.ready=1;
})();
if(TEST)window.__dbg={step(dt=1/60,n=1){for(let i=0;i<n;i++)step(dt);},render,open,start,again,garage,finish,show,goNext,S,save,get race(){return race;},get world(){return world;},get mode(){return mode;},cam,ctx,look,R,THREE,get gar(){return gar;}};
