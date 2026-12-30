import {Puzzle,SEA,W,H,PULL} from './puzzle.js';
import {HandTracker} from './hand.js';
import * as cam from './camera.js';
const $=id=>document.getElementById(id),KG=window.KG,cv=$('cv'),g=cv.getContext('2d');
const img={};for(const n of ['sea','turtle','octo','fish','hand_open','hand_fist']){const i=new Image();i.src=`img/${n}.webp`;img[n]=i;}
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;

// ---------- 화면 크기: 1600×900 그림을 가운데에 맞추고, 배경은 끝까지 채운다 ----------
let vw=1,vh=1,sc=1,ox=0,oy=0,dpr=1;
function size(){dpr=Math.min(2,window.devicePixelRatio||1);vw=innerWidth;vh=innerHeight;cv.width=Math.round(vw*dpr);cv.height=Math.round(vh*dpr);
  sc=Math.min(vw/W,vh/H);ox=(vw-W*sc)/2;oy=(vh-H*sc)/2;}
addEventListener('resize',size);size();

// ---------- 놀이 상태 ----------
let mode='menu';                 // menu · camera · finger
const hand={x:W/2,y:H/2,closed:false,active:false},shown={x:W/2,y:H/2,a:0,sq:0};
const track=new HandTracker();let last=null,rate=0,rateAt=0,count=0,loadP=0,loaded=false,starting=false,handSeen=false,wake=null,again=0,grabs=0;
const bits=[];
const puzzle=new Puzzle(SEA,(e,p)=>{
  if(e==='grab'){grabs++;KG.sfx.pop(3);burst(p.x,p.y,8,'#fff');}
  if(e==='drop')KG.sfx.step(1);
  if(e==='snap'){KG.sfx.merge();burst(p.slot.x,p.slot.y,26);if(navigator.vibrate)try{navigator.vibrate(30);}catch(_){}}
  if(e==='win'){setTimeout(()=>KG.sfx.win(),350);for(let i=0;i<5;i++)setTimeout(()=>burst(200+Math.random()*1200,150+Math.random()*350,22),400+i*320);again=0;}
});
const COL=['#ffd23f','#ff6f91','#7ed957','#ffffff','#ffa13f','#b48bff'];
function burst(x,y,n,c){if(still)n=Math.min(n,6);for(let i=0;i<n;i++){const a=Math.random()*7,v=180+Math.random()*460;bits.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-140,r:7+Math.random()*13,c:c||COL[i%COL.length],t:0,l:.7+Math.random()*.6,s:Math.random()*6});}}
const bubbles=Array.from({length:16},()=>({x:Math.random()*W,y:Math.random()*H,r:6+Math.random()*20,v:22+Math.random()*46,p:Math.random()*7}));

// ---------- 버튼 ----------
const home=KG.home($('left'));KG.initSound('puzzle-sound');
const back=document.createElement('button');back.textContent='✕';back.setAttribute('aria-label','첫 화면으로');back.onclick=toMenu;$('left').append(back);
$('right').append(KG.soundButton());
function say(t,ms){const s=$('say');s.textContent='';if(!t){s.hidden=true;return;}t instanceof Node?s.append(t):(s.textContent=t);s.hidden=false;clearTimeout(say.t);if(ms)say.t=setTimeout(()=>s.hidden=true,ms);}
function ui(){const m=mode==='menu';$('menu').hidden=!m;back.hidden=m;home.hidden=!m||!KG.showHome;$('info').hidden=mode!=='camera';}
function toMenu(){cam.stop();mode='menu';if(wake)wake.release().catch(()=>{});wake=null;hand.active=hand.closed=false;puzzle.start();say(null);ui();}
async function awake(){try{wake=await navigator.wakeLock.request('screen');}catch(e){}}
const kakao=/KAKAOTALK/i.test(navigator.userAgent);
function noCamera(e){
  console.warn(e);const n=e&&e.name;
  if(kakao){const a=document.createElement('a');a.href='kakaotalk://web/openExternal?url='+encodeURIComponent(location.href);a.textContent='사파리·크롬으로 열기';const f=document.createElement('span');f.append('카카오톡 안에서는 카메라가 안 켜질 수 있어요. ',a);say(f);}
  else say(n==='NotAllowedError'?'카메라를 허용해야 손을 볼 수 있어요. 지금은 손가락으로 해요.':n==='NotFoundError'?'카메라를 찾지 못했어요. 지금은 손가락으로 해요.':'이 폰에서는 손 인식을 켜지 못했어요. 지금은 손가락으로 해요.',9000);
}
function play(m){mode=m;grabs=0;puzzle.start();track.reset();last=null;handSeen=false;hand.active=hand.closed=false;shown.a=0;ui();awake();}
$('finger').onclick=()=>{KG.sfx.start();play('finger');say(null);};
$('go').onclick=async()=>{
  if(starting)return;starting=true;KG.sfx.tap();
  try{
    if(!cam.supported())throw new Error('unsupported');
    play('camera');say(null);
    await cam.start(result,()=>!!puzzle.held);
    await load();
  }catch(e){if(mode==='camera'){cam.stop();play('finger');noCamera(e);}}
  starting=false;
};
function load(){return cam.load(p=>{loadP=Math.max(loadP,p);}).then(()=>{loaded=true;});}
if(cam.supported())load().catch(e=>console.warn(e));      // 첫 화면을 보는 동안 미리 받는다
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='camera')toMenu();});
addEventListener('pagehide',()=>cam.stop());

// ---------- 카메라 손 ----------
function result(r){
  const now=performance.now();last=r;count++;if(now-rateAt>1000){rate=Math.round(count*1000/(now-rateAt));rateAt=now;count=0;
    $('info').textContent=`손 보기 1초에 ${rate}번 · ${track.person?(r.hand?(track.closed?'주먹':'편 손'):'손 찾는 중'):'사람 찾는 중'}`;}
  track.update(r,now);
}
// ---------- 손가락·마우스 ----------
const toGame=e=>({x:(e.clientX-ox)/sc,y:(e.clientY-oy)/sc});
cv.addEventListener('pointerdown',e=>{if(mode==='menu')return;if(puzzle.finished&&again>1){replay();return;}if(mode!=='finger')return;try{cv.setPointerCapture(e.pointerId);}catch(_){}Object.assign(hand,toGame(e),{closed:true,active:true});shown.x=hand.x;shown.y=hand.y;});
cv.addEventListener('pointermove',e=>{if(mode==='finger')Object.assign(hand,toGame(e));});
for(const n of ['pointerup','pointercancel'])cv.addEventListener(n,()=>{if(mode==='finger')hand.closed=false;});
function replay(){KG.sfx.start();again=0;puzzle.start();puzzle.was=true;puzzle.used=true;}

// ---------- 그리기 ----------
const sprite=(n,x,y,w,rot=0,sx=1,sy=1)=>{const i=img[n];if(!i.naturalWidth)return;const h=w*i.naturalHeight/i.naturalWidth;g.save();g.translate(x,y);g.rotate(rot);g.scale(sx,sy);g.drawImage(i,-w/2,-h/2,w,h);g.restore();};
// 조각이 들어갈 자리: 그림과 같은 모양의 진한 그림자
const holes={};
function hole(n){if(holes[n])return holes[n];const i=img[n];if(!i.naturalWidth)return null;const p=14,make=c=>{const k=document.createElement('canvas');k.width=i.naturalWidth+2*p;k.height=i.naturalHeight+2*p;const q=k.getContext('2d');q.drawImage(i,p,p);q.globalCompositeOperation='source-in';q.fillStyle=c;q.fillRect(0,0,k.width,k.height);return k;};
  const line=make('#ffffff'),dark=make('#0a4f94'),o=document.createElement('canvas');o.width=line.width;o.height=line.height;const q=o.getContext('2d');
  for(let a=0;a<24;a++)q.drawImage(line,Math.cos(a*Math.PI/12)*9,Math.sin(a*Math.PI/12)*9);q.drawImage(dark,0,0);return holes[n]={c:o,k:o.width/i.naturalWidth};}
function star4(x,y,r,a){g.save();g.translate(x,y);g.rotate(a);g.beginPath();for(let i=0;i<8;i++){const q=i%2?r*.34:r;g.lineTo(Math.cos(i*Math.PI/4)*q,Math.sin(i*Math.PI/4)*q);}g.fill();g.restore();}

function preview(t){
  // 구석의 거울: 아이가 화면 안에 있는지, 어느 손이 잡혔는지
  const w=300,h=200,x=24,y=H-h-24,v=cam.video;g.save();
  g.beginPath();g.roundRect(x,y,w,h,26);g.fillStyle='rgba(10,60,110,.55)';g.fill();g.save();g.clip();
  if(v.videoWidth){const rot=last?last.rot:0,rw=rot%180?v.videoHeight:v.videoWidth,rh=rot%180?v.videoWidth:v.videoHeight,k=Math.max(w/rw,h/rh);
    g.translate(x+w/2,y+h/2);g.scale(-k,k);
    g.save();g.rotate(rot*Math.PI/180);g.drawImage(v,-v.videoWidth/2,-v.videoHeight/2);g.restore();
    if(last&&last.pose&&(last.hand||last.wrist)){const p=last.hand||last.wrist;g.beginPath();g.arc(p.x-rw/2,p.y-rh/2,15/k,0,7);g.lineWidth=6/k;g.strokeStyle=track.closed?'#ff7a2e':'#7ed957';g.stroke();}}
  g.restore();
  g.lineWidth=7;g.strokeStyle=track.person?(track.raised?'#7ed957':'#ffd23f'):'#fff';g.beginPath();g.roundRect(x,y,w,h,26);g.stroke();
  g.restore();
}
function guide(t){
  // 글 없이 알려 주기: 사람이 안 보이면 몸 그림, 손을 내리고 있으면 손 드는 그림
  const b=Math.sin(t*4)*.5+.5;
  g.save();g.globalAlpha=.93;g.fillStyle='#fff';g.beginPath();g.roundRect(W/2-190,H/2-215,380,430,60);g.fill();g.globalAlpha=1;
  g.lineCap=g.lineJoin='round';g.strokeStyle='#ffb21f';g.fillStyle='#ffb21f';
  g.beginPath();g.arc(W/2-25,H/2-70,52,0,7);g.fill();g.beginPath();g.roundRect(W/2-90,H/2-5,130,175,48);g.fill();
  g.lineWidth=36;g.beginPath();g.moveTo(W/2-75,H/2+30);g.lineTo(W/2-105,H/2+125);g.stroke();
  const ay=H/2+20-120*b;g.beginPath();g.moveTo(W/2+25,H/2+30);g.lineTo(W/2+88,ay+45);g.stroke();
  sprite('hand_open',W/2+105,ay-20,120);g.restore();
}
function demo(t){
  // 처음 한 번 보여 주는 시범: 편 손 → 주먹으로 잡기 → 자리로 가기
  const p=puzzle.pieces.find(q=>!q.done);if(!p)return;const c=(t%4.2)/4.2,s=x=>x*x*(3-2*x),k=Math.min(1,Math.max(0,(c-.32)/.42)),e=s(k);
  const fx=p.x+110,fy=p.y+150,x=c<.2?fx+(p.x-fx)*s(c/.2):p.x+(p.slot.x-p.x)*e,y=c<.2?fy+(p.y-fy)*s(c/.2):p.y+(p.slot.y-p.y)*e;
  const fist=c>.25&&c<.82;g.save();g.globalAlpha=(c<.08?c/.08:c>.9?(1-c)/.1:1)*.62;if(fist)sprite(p.id,x,y,p.w*.9);sprite(fist?'hand_fist':'hand_open',x,y+20,fist?135:165);g.restore();
}
function loading(t){
  const x=W/2,y=H/2;g.save();g.lineCap='round';g.lineWidth=30;g.strokeStyle='rgba(255,255,255,.4)';g.beginPath();g.arc(x,y,130,0,7);g.stroke();
  g.strokeStyle='#ffd23f';g.beginPath();g.arc(x,y,130,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.max(.03,loadP*.96));g.stroke();
  sprite('fish',x,y+Math.sin(t*3)*8,170);g.restore();
}
let prev=performance.now();
function draw(now){
  requestAnimationFrame(draw);const dt=Math.min(.05,(now-prev)/1000),t=now/1000;prev=now;
  if(mode==='camera'){
    const ok=loaded&&track.person&&now-track.seen<700;
    hand.active=ok&&track.raised;hand.closed=track.closed;
    if(track.person&&track.seen){hand.x=60+track.x*(W-120);hand.y=60+track.y*(H-120);}
    if(hand.active&&!handSeen){handSeen=true;KG.sfx.start();}
  }
  if(mode!=='menu'){puzzle.tick(hand,now,dt);if(puzzle.finished&&now-puzzle.finished>3200)again+=dt;
    if(again>1&&mode==='camera'&&hand.active&&hand.closed&&!puzzle.was2&&Math.hypot(hand.x-W/2,hand.y-H/2)<260)replay();puzzle.was2=hand.closed;}

  // 배경
  g.setTransform(dpr,0,0,dpr,0,0);const b=img.sea;if(b.naturalWidth){const k=Math.max(vw/b.naturalWidth,vh/b.naturalHeight),w=b.naturalWidth*k,h=b.naturalHeight*k;g.drawImage(b,(vw-w)/2,vh-h,w,h);}else{g.fillStyle='#1f9ff0';g.fillRect(0,0,vw,vh);}
  g.translate(ox,oy);g.scale(sc,sc);
  g.save();g.globalAlpha=.1;g.fillStyle='#fff';for(let i=0;i<4;i++){const x=180+i*420+Math.sin(t*.25+i)*60;g.beginPath();g.moveTo(x,-300);g.lineTo(x+110,-300);g.lineTo(x-90,H);g.lineTo(x-330,H);g.fill();}g.restore();
  for(const u of bubbles){u.y-=u.v*dt;if(u.y<-40){u.y=H+40;u.x=Math.random()*W;}const x=u.x+Math.sin(t+u.p)*14;g.globalAlpha=.5;g.lineWidth=3;g.strokeStyle='#fff';g.beginPath();g.arc(x,u.y,u.r,0,7);g.stroke();g.globalAlpha=.7;g.fillStyle='#fff';g.beginPath();g.arc(x-u.r*.35,u.y-u.r*.35,u.r*.2,0,7);g.fill();g.globalAlpha=1;}

  if(mode==='menu'){
    sprite('turtle',330,330+Math.sin(t*1.3)*16,350,Math.sin(t)*.05);sprite('octo',1270,560+Math.sin(t*1.5+1)*18,330,Math.sin(t*1.2)*.05);sprite('fish',1240,220+Math.sin(t*1.7+2)*14,280);sprite('hand_open',360,650,210,Math.sin(t*3)*.12);
  }else{
    const win=puzzle.finished?(now-puzzle.finished)/1000:0;
    for(const p of puzzle.pieces){if(p.done&&now-p.doneAt>250)continue;const h=hole(p.id);if(!h)continue;
      const glow=puzzle.held===p||(puzzle.idle>9&&!puzzle.held),s=1+(glow?Math.sin(t*6)*.03+.02:0),w=p.w*h.k*s;g.globalAlpha=glow?.85:.6;g.drawImage(h.c,p.slot.x-w/2,p.slot.y-w*h.c.height/h.c.width/2,w,w*h.c.height/h.c.width);g.globalAlpha=1;
      if(glow){g.fillStyle='#fff6b0';for(let i=0;i<4;i++){const a=t*1.4+i*Math.PI/2;star4(p.slot.x+Math.cos(a)*p.w*.56,p.slot.y+Math.sin(a)*p.w*.46,17+Math.sin(t*7+i)*6,t);}}}
    for(const p of puzzle.pieces){
      const held=puzzle.held===p,near=puzzle.near===p,since=(now-p.doneAt)/1000;let x=p.x,y=p.y,w=p.w,r=0,sx=1,sy=1;
      if(p.done){const q=since<.5?Math.sin(since*Math.PI*4)*.12*(1-since*2):0;sx=1+q;sy=1-q;if(win>.4){const i=puzzle.pieces.indexOf(p);y+=-Math.abs(Math.sin((win-.4)*4+i*.7))*46;r=Math.sin((win-.4)*4+i)*.12;}}
      else if(held){w*=1.08;r=Math.sin(t*8)*.03;}
      else{y+=Math.sin(t*1.8+p.slot.x)*9;if(near){w*=1.1+Math.sin(t*10)*.015;}}
      if(!p.done){g.save();g.shadowColor='rgba(6,40,80,.4)';g.shadowBlur=held?34*sc*dpr:14*sc*dpr;g.shadowOffsetY=(held?26:12)*sc*dpr;sprite(p.id,x,y,w,r,sx,sy);g.restore();}
      else sprite(p.id,x,y,w,r,sx,sy);
    }
    if(!grabs&&!puzzle.held&&(mode==='finger'||hand.active))demo(t);
    if(mode==='camera'){
      preview(t);
      const e=1-Math.exp(-dt*28);shown.x+=(hand.x-shown.x)*e;shown.y+=(hand.y-shown.y)*e;shown.a+=((hand.active?1:0)-shown.a)*(1-Math.exp(-dt*10));shown.sq+=((hand.closed?1:0)-shown.sq)*(1-Math.exp(-dt*22));
      if(shown.a>.02){const f=hand.closed,q=puzzle.held,x=q?q.x:shown.x,y=q?q.y+30:shown.y,flip=track.side==='R'?-1:1;g.save();g.globalAlpha=shown.a;g.shadowColor='rgba(6,40,80,.45)';g.shadowBlur=20*sc*dpr;g.shadowOffsetY=14*sc*dpr;sprite(f?'hand_fist':'hand_open',x,y,(f?165:205)*(f?1.12-.12*shown.sq:.9+.1*(1-shown.sq)),0,flip,1);g.restore();}
      if(!loaded)loading(t);else if(!puzzle.finished&&!puzzle.held&&!hand.active)guide(t);
    }
    if(again>0){const s=Math.min(1,again*2.2),q=s*(1+Math.sin(t*4)*.04);g.save();g.translate(W/2,H/2);g.scale(q,q);g.fillStyle='#fff';g.shadowColor='rgba(6,40,80,.4)';g.shadowBlur=30*sc*dpr;g.beginPath();g.arc(0,0,135,0,7);g.fill();g.shadowColor='transparent';g.strokeStyle='#ff7a2e';g.lineWidth=26;g.lineCap='round';g.beginPath();g.arc(0,0,64,-.5,4.6);g.stroke();g.fillStyle='#ff7a2e';g.beginPath();g.moveTo(-10,-104);g.lineTo(-10,-26);g.lineTo(46,-65);g.closePath();g.fill();g.restore();}
  }
  for(let i=bits.length-1;i>=0;i--){const p=bits[i];p.t+=dt;if(p.t>p.l){bits.splice(i,1);continue;}p.vy+=520*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;g.globalAlpha=1-p.t/p.l;g.fillStyle=p.c;star4(p.x,p.y,p.r*1.6,p.s+p.t*5);}g.globalAlpha=1;
}
ui();requestAnimationFrame(draw);
if(/[?&]test/.test(location.search))window.__p={puzzle,hand,track,mode:()=>mode,last:()=>last,rate:()=>rate,loaded:()=>loaded};
