/* 화면 흐름: 게임 고르기(home) → 테마 고르기(theme) → 퍼즐 고르기(pick) → 놀이(play). 모두 카메라 손이나 손가락으로 고른다. */
import {Puzzle,Chooser,W,H} from './puzzle.js?v=8';
import {Balloons} from './balloon.js?v=8';
import {THEMES,OLDSET,ROOM,GAMES,BOARD,imagesOf} from './themes.js?v=8';
import {sfx,music,tryOn} from './sound.js?v=8';
import {HandTracker,Glide} from './hand.js?v=8';
import * as cam from './camera.js?v=8';
import {g,v,cv,still,toGame,need,pic,sprite,shadow,cast,castSprite,watch,speed,backdrop,drawHole,drawJig,cutPiece,drawCut,drawShade,board,card,star4,star5,burst,drawBits,air} from './view.js?v=8';
const $=id=>document.getElementById(id),KG=window.KG,Q=new URLSearchParams(location.search);

// ---------- 저장: 끝낸 퍼즐 ----------
const DONE='puzzle-done';let done=new Set();try{done=new Set(JSON.parse(localStorage.getItem(DONE)||'[]'));}catch(e){}
const save=()=>{try{localStorage.setItem(DONE,JSON.stringify([...done]));}catch(e){}};

// ---------- 상태 ----------
let mode='pick',theme=THEMES[0],puzzle=null,wins=0,grabs=0,winAt=0,buttons=false,rest=0;
const chooser=new Chooser();
const hand={x:W/2,y:H/2,closed:false,active:false},shown={x:W/2,y:H/2,a:0,sq:0};
const ptr={down:false,x:0,y:0,until:0};             // 손가락·마우스
const track=new HandTracker(),glide=new Glide();let last=null,rate=0,rateAt=0,count=0,lock=0,camOn=false,starting=false,loadP=0,loaded=false,missing=0,wake=null,lockAt=-9;
const BAL=[0,1,2,3,4,5].map(i=>'bal'+i),BALC=['#ff4d5e','#ff9a2e','#ffd42e','#4fcf5a','#3fa9ff','#a86bff'];let fun=null;   // 색풍선 터뜨리기
const faces=t=>t.puzzles[0].kind==='cut'?[t.face||t.puzzles[0].pic]:t.puzzles[0].pieces.slice(0,2).map(p=>p.id);   // 테마 카드에 나오는 그림
need(['hand_open','hand_fist',ROOM,...GAMES.map(o=>o.toy)]).then(()=>need(THEMES.flatMap(t=>[t.bg,...faces(t)]))).then(()=>need(BAL));  // 첫 화면 그림부터. 나머지는 테마를 고를 때 받는다

// ---------- 화면 바꾸기 ----------
const HOME={id:'back',x:98,y:98,w:140,h:140,hold:1.5,strict:true};
// 하나뿐이면 가운데에 크게, 여럿이면 줄 맞춰
const cardAt=(i,n)=>n===1?{x:W/2,y:440,w:680,h:450}:n<4?{x:W/2+(i-(n-1)/2)*490,y:440,w:460,h:305,tall:130}:n===4?{x:512+i%2*576,y:270+(i/2|0)*340,w:460,h:305}:{x:455+i%3*440,y:300+(i/3|0)*320,w:400,h:265};
const themeAt=(i,n)=>n===1?{x:W/2,y:430,w:760,h:470}:n===3?{x:W/2+(i-1)*490,y:440,w:460,h:330,tall:130}:n===4?{x:505+i%2*590,y:270+(i/2|0)*350,w:520,h:310}:{x:(i>2&&n===5?675:455)+i%3*440,y:300+(i/3|0)*320,w:400,h:265};
// 게임이 하나뿐이면 장난감 옆에서 쥐어도 골라지게 넓게 본다(w 860)
// 방 그림은 화면을 꽉 채우며 커지므로, 받침대 위 자리를 그때그때 잰다(그림 안 받침대 윗면: 800,722)
function toyAt(o){const k=Math.max(v.w/W,v.h/H);o.x=W/2;o.y=(v.h-(H-705)*k-v.oy)/v.sc-o.h/2;return o;}
let born=-9,plain=true;                             // 화면이 열린 때, 뒤로 와서 등장 움직임이 필요 없는지
let since=0;                                        // 이 화면에서 고르지 않고 있은 시간(초). 오래되면 시범을 보여 준다
function show(m){
  mode=m;buttons=false;rest=0;since=0;born=performance.now()/1000;
  fun=null;if(m!=='play')puzzle=null;
  if(m==='home')chooser.set(GAMES.map(o=>toyAt({id:o,w:GAMES.length>1?440:860,h:440,hold:.6})));
  if(m==='theme')chooser.set([...THEMES.map((t,i)=>({id:t,...themeAt(i,THEMES.length),hold:.6})),...(OLDSET?[]:[HOME])]);
  if(m==='pick')chooser.set([...theme.puzzles.map((p,i)=>({id:p,...cardAt(i,theme.puzzles.length),hold:.6})),HOME]);
  if(m==='play')chooser.set([HOME]);
  music(m==='play'?'play':'pick');
  document.querySelector('meta[name=theme-color]').content=m==='home'||m==='theme'&&!OLDSET?'#86d3f2':theme.color;
}
function play(def){
  grabs=0;winAt=0;
  puzzle=new Puzzle(def,(e,p)=>{
    if(e==='grab'){grabs++;sfx('grab',{rate:.94+Math.random()*.14});burst(p.x,p.y,8,'#fff');}
    if(e==='drop')sfx('drop');
    if(e==='bring')sfx('bring',{vol:.8});
    if(e==='snap'){sfx('snap',{rate:2**([0,2,4,5,7,9][Math.min(5,puzzle.pieces.filter(q=>q.done).length-1)]/12)});burst(p.slot.x,p.slot.y,26);if(navigator.vibrate)try{navigator.vibrate(30);}catch(_){}}
    if(e==='win'){winAt=performance.now();wins++;done.add(def.key);save();music('play',.1);setTimeout(()=>sfx('win'),350);if(def.sound)setTimeout(()=>sfx(def.sound),900);for(let i=0;i<5;i++)setTimeout(()=>burst(200+Math.random()*1200,150+Math.random()*350,22),400+i*320);}
  });
  show('play');
}
// 고르면: 톡 튀고(POP) → 고른 그림 안으로 빨려 들어가며 다음 화면이 열린다(MOVE). 뒤로 가면 거꾸로, 온 화면이 작아지며 그 그림 속으로 들어간다
const POP=190,MOVE=620;let go=null;const snap=document.createElement('canvas');
function chosen(t){
  if(go)return;sfx('choose');burst(t.x,t.y,16);ripples.push({x:t.x,y:t.y,r:(t.id==='back'?64:Math.min(t.w,t.h)/2),t:0});
  const back=t.id==='back'||t.id==='grid',from=mode==='play'?puzzle.def:mode==='pick'?theme:GAMES[0];
  const act=t.id==='back'?()=>show(mode==='play'?'pick':mode==='pick'?'theme':'home')
    :t.id==='grid'?()=>show('pick')
    :t.id==='next'?()=>{const i=theme.puzzles.indexOf(puzzle.def);play(theme.puzzles[(i+1)%theme.puzzles.length]);}
    :mode==='home'?()=>show('theme')
    :mode==='theme'?()=>{theme=t.id;need(imagesOf(theme));show('pick');}
    :()=>play(t.id);
  go={t,back,from,act,x:t.x,y:t.y,at:performance.now(),moved:0};
}
function swap(now){                                        // 지금 화면을 찍어 두고 다음 화면으로 바꾼다
  snap.width=cv.width;snap.height=cv.height;snap.getContext('2d').drawImage(cv,0,0);
  go.act();go.moved=now;plain=go.back;KG.sfx.whoosh();
  if(go.back){const c=chooser.targets.find(q=>q.id===go.from);if(c){go.x=c.x;go.y=c.y;}}
}
const smooth=u=>u*u*(3-2*u);
function moving(now){                                      // 찍어 둔 화면을 새 화면 위에 겹쳐 움직인다
  const u=Math.min(1,(now-go.moved)/MOVE),cx=v.ox+go.x*v.sc,cy=v.oy+go.y*v.sc,far=Math.hypot(Math.max(cx,v.w-cx),Math.max(cy,v.h-cy))*1.04;
  g.save();g.setTransform(v.dpr,0,0,v.dpr,0,0);
  if(still)g.globalAlpha=1-u;                              // 움직임 줄이기를 켠 기기에서는 스르르 바뀌기만 한다
  else{
    const r=go.back?far*(1-smooth(u)):far*smooth(Math.max(0,(u-.12)/.88)),z=go.back?Math.min(1,Math.max(.3,r/Math.min(cx,cy,v.w-cx,v.h-cy))):1+1.1*u*u;   // 돌아갈 때는 동그라미가 화면보다 작아진 뒤부터 같이 줄인다
    g.save();g.beginPath();if(!go.back)g.rect(0,0,v.w,v.h);g.arc(cx,cy,Math.max(.01,r),0,7);g.clip('evenodd');
    g.translate(cx,cy);g.scale(z,z);g.translate(-cx,-cy);g.drawImage(snap,0,0,v.w,v.h);g.restore();
    if(r>1){g.lineWidth=12*v.sc;g.strokeStyle='rgba(255,255,255,.95)';g.beginPath();g.arc(cx,cy,r,0,7);g.stroke();}
  }
  if(still)g.drawImage(snap,0,0,v.w,v.h);
  g.restore();if(u>=1)go=null;
}
// 누르는 느낌: 손이 오면 살짝 커지고, 주먹을 쥐거나 손가락으로 누르면 쏙 눌려 떨리다가, 골라지면 톡 튄다. 새 화면에서는 차례로 뿅 나온다
const ripples=[];
function feel(o,t,dt,i=0){
  const down=ptr.down?tapOn===o:chooser.cur===o&&chooser.p>0,over=ptr.down?down:chooser.cur===o,e=(a,b,k)=>a+(b-a)*(1-Math.exp(-dt*k));
  if(down&&!o.was)sfx('grab',{rate:.8,vol:.6});o.was=down;
  o.over=e(o.over||0,over?1:0,14);o.down=e(o.down||0,down?1:0,24);
  let s=1+o.over*.08-o.down*.16,y=o.down*12,rot=still?0:Math.sin(t*46)*.022*o.down*(chooser.p>0?chooser.p:.3);
  if(go&&go.t===o){const u=Math.min(1,(performance.now()-go.at)/POP);s=.92+(still?.08:.3)*Math.sin(u*Math.PI*.62);y=0;rot=0;}
  if(!plain&&!still){const u=Math.min(1,Math.max(0,(t-born-.22-i*.09)/.42)),c=1.9;s*=u<=0?0:1+(c+1)*(u-1)**3+c*(u-1)**2;}
  return {s:Math.max(.001,s),y,rot,flat:1-o.down*.75};
}
function drawRipples(dt){
  for(const q of [...ripples]){q.t+=dt/.5;if(q.t>=1){ripples.splice(ripples.indexOf(q),1);continue;}
    g.save();g.globalAlpha=(1-q.t)*.9;g.lineWidth=26*(1-q.t)+3;g.strokeStyle='#fff';g.beginPath();g.arc(q.x,q.y,q.r*(.8+q.t*.75),0,7);g.stroke();g.restore();}
}

// ---------- 위쪽 버튼과 안내 글 ----------
const snd=KG.soundButton(),camB=document.createElement('button');
camB.textContent='📷';camB.setAttribute('aria-label','카메라로 하기');camB.hidden=true;camB.onclick=()=>startCamera();$('right').append(camB,snd);
function say(t,ms){const s=$('say');clearTimeout(say.t);s.textContent='';s.hidden=!t;if(!t)return;s.append(t);if(ms)say.t=setTimeout(()=>s.hidden=true,ms);}
const touched=()=>navigator.userActivation?navigator.userActivation.hasBeenActive:touched.v;
// 폰·태블릿 크롬: 처음 누를 때 주소창 없이 꽉 차게. 아이폰 사파리는 이 기능이 없어서 홈 화면 아이콘으로 열어야 한다
addEventListener('pointerup',()=>{const d=document.documentElement;if(document.fullscreenElement||!d.requestFullscreen||!matchMedia('(pointer:coarse)').matches||matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches)return;
  d.requestFullscreen({navigationUI:'hide'}).then(()=>screen.orientation.lock('landscape')).catch(()=>{});},{once:true});
addEventListener('pointerdown',()=>{touched.v=true;snd.classList.remove('wait');},{capture:true});

// ---------- 카메라 ----------
async function awake(){try{wake=await navigator.wakeLock.request('screen');}catch(e){}}
const load=()=>cam.load(p=>{loadP=Math.max(loadP,p);}).then(()=>{loaded=true;});
async function startCamera(){
  if(starting)return;starting=true;camB.hidden=true;
  try{
    if(!cam.supported())throw new Error('unsupported');
    say('카메라를 허용하면 손을 들어서 할 수 있어요. 영상은 저장하지 않아요.');
    track.reset();last=null;lock=0;load().catch(()=>{});
    await cam.start(result,()=>!!(puzzle&&puzzle.held));
    camOn=true;missing=0;say(null);awake();
    if(KG.soundOn()){KG.setSound(true);tryOn();if(!touched()){snd.classList.add('wait');say('화면을 한 번 누르면 소리가 나요 🔊',7000);}}
    await load();
  }catch(e){stopCamera();noCamera(e);}
  starting=false;
}
function stopCamera(){cam.stop();camOn=false;hand.active=hand.closed=false;shown.a=0;if(wake)wake.release().catch(()=>{});wake=null;}
function noCamera(e){
  console.warn(e);const n=e&&e.name;camB.hidden=!cam.supported();
  if(/KAKAOTALK/i.test(navigator.userAgent)){const a=document.createElement('a');a.href='kakaotalk://web/openExternal?url='+encodeURIComponent(location.href);a.textContent='사파리·크롬으로 열기';const f=document.createElement('span');f.append('카카오톡 안에서는 카메라가 안 켜질 수 있어요. ',a);say(f);}
  else say(n==='NotAllowedError'?'카메라를 허용해야 손을 볼 수 있어요. 지금은 손가락으로 끌어서 해요.':n==='NotFoundError'?'카메라를 찾지 못했어요. 지금은 손가락으로 끌어서 해요.':'손 인식을 켜지 못했어요. 지금은 손가락으로 끌어서 해요.',9000);
}
function result(r){
  const now=performance.now();last=r;count++;if(now-rateAt>1000){rate=Math.round(count*1000/(now-rateAt));rateAt=now;count=0;
    // 2026-12-31 아이폰에서 얼마나 빠른지 보려고 잠시 켜 둔 숫자: 1초에 손 인식·화면 몇 번, 몸/손/사진 한 장에 몇 ms, 선명도 단계
    if(!Q.has('info'))$('info').textContent=`손 ${rate} · 화면 ${speed.fps} · ${Math.round(r.cost.pose)}/${Math.round(r.cost.hand)}/${Math.round(cam.took.grab)} · ${speed.level}`;
    else $('info').textContent=`손 보기 1초에 ${rate}번 · ${r.lock?(track.person?(r.hand?(track.closed?'주먹':'편 손'):'손 찾는 중'):'그 사람 찾는 중'):'손 든 사람 찾는 중'}`;}
  track.update(r,now);
  if(r.lock!==lock){lock=r.lock;if(lock){lockAt=now/1000;sfx('hello');}}
}
$('info').classList.toggle('mini',!Q.has('info'));$('info').hidden=false;
// 다른 앱으로 나가면 카메라를 끄고, 돌아오면 다시 켠다
let paused=false;
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(camOn){paused=true;stopCamera();}}else if(paused){paused=false;startCamera();}});
addEventListener('pagehide',()=>{stopCamera();});addEventListener('pageshow',e=>{if(e.persisted)startCamera();});

// ---------- 손가락·마우스 ----------
cv.addEventListener('pointerdown',e=>{try{cv.setPointerCapture(e.pointerId);}catch(_){}Object.assign(ptr,toGame(e),{down:true});tapped(true);});
cv.addEventListener('pointermove',e=>{if(ptr.down)Object.assign(ptr,toGame(e));});
for(const n of ['pointerup','pointercancel'])cv.addEventListener(n,()=>{if(!ptr.down)return;ptr.down=false;ptr.until=performance.now()+120;if(n==='pointerup')tapped(false);});
let tapOn=null;
function tapped(down){                                     // 손가락은 쥐고 기다릴 필요 없이 눌렀다 떼면 바로 고른다
  if(go){tapOn=null;return;}
  const t=chooser.targets.find(t=>Math.abs(ptr.x-t.x)<t.w/2+8&&Math.abs(ptr.y-t.y)<t.h/2+8);
  if(down)tapOn=t;else if(t&&t===tapOn&&!(puzzle&&puzzle.held))chosen(t);
}

// ---------- 그리기 ----------
const ring=(x,y,r,p,w)=>{g.lineCap='round';g.lineWidth=w;g.strokeStyle='rgba(255,255,255,.55)';g.beginPath();g.arc(x,y,r,0,7);g.stroke();if(p>0){g.strokeStyle='#ff7a2e';g.beginPath();g.arc(x,y,r,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.min(1,p));g.stroke();}};
let clock=0,step=.016;
function disc(t,r,icon){                                   // 동그란 큰 버튼 (집·다음·그림 고르기)
  const on=chooser.cur===t,f=feel(t,clock,step);g.save();g.translate(t.x,t.y+f.y*.6);g.rotate(f.rot);g.scale(f.s,f.s);
  const dot=q=>{q.beginPath();q.arc(0,0,r,0,7);q.fill();};cast('disc'+r,r*2,r*2,20,8*f.flat,.35,dot);g.fillStyle='#fff';dot(g);
  g.fillStyle=g.strokeStyle='#ff8a2e';g.lineJoin=g.lineCap='round';const k=r/70;g.scale(k,k);
  if(icon==='back'){g.lineWidth=15;g.beginPath();g.moveTo(10,-28);g.lineTo(-20,0);g.lineTo(10,28);g.moveTo(-18,0);g.lineTo(30,0);g.stroke();}
  if(icon==='next'){g.lineWidth=14;g.beginPath();g.moveTo(-16,-28);g.lineTo(30,0);g.lineTo(-16,28);g.closePath();g.stroke();g.fill();}
  if(icon==='again'){g.lineWidth=14;g.beginPath();g.arc(0,2,27,-.9,4.1);g.stroke();g.beginPath();g.moveTo(2,-40);g.lineTo(27,-22);g.lineTo(1,-8);g.closePath();g.lineWidth=8;g.stroke();g.fill();}
  if(icon==='grid')for(const [x,y] of [[-32,-26],[4,-26],[-32,6],[4,6]]){g.beginPath();g.roundRect(x,y,28,24,6);g.fill();}
  g.restore();if(on&&chooser.p>0)ring(t.x,t.y,r*1.18,chooser.p,16);
}
const tiny=document.createElement('canvas'),tg=tiny.getContext('2d');let tinyAt=0;   // 거울 그림은 작게 줄여 1초에 15번만 새로 담는다 (큰 영상을 매 장면 그리면 느려진다)
function mirror(t){
  // 구석의 거울: 화면 안에 있는지, 누구의 어느 손을 보고 있는지
  const small=mode!=='play'||puzzle.def.kind==='cut',w=small?200:270,h=small?134:180,x=puzzle&&puzzle.def.mirror==='right'?W-w-24:24,y=H-h-24,m=cam.video;g.save();
  g.beginPath();g.roundRect(x,y,w,h,26);g.fillStyle='rgba(10,60,110,.55)';g.fill();g.save();g.clip();
  if(m.videoWidth){const rot=last?last.rot:0,rw=rot%180?m.videoHeight:m.videoWidth,rh=rot%180?m.videoWidth:m.videoHeight,k=Math.max(w/rw,h/rh);
    g.translate(x+w/2,y+h/2);g.scale(-k,k);
    const tw=Math.round(m.videoWidth/4),th=Math.round(m.videoHeight/4);if(tiny.width!==tw||tiny.height!==th){tiny.width=tw;tiny.height=th;tinyAt=0;}if(t-tinyAt>.062){tinyAt=t;tg.drawImage(m,0,0,tw,th);}
    g.save();g.rotate(rot*Math.PI/180);g.drawImage(tiny,-m.videoWidth/2,-m.videoHeight/2,m.videoWidth,m.videoHeight);g.restore();
    if(last&&last.lock&&last.pose){const q=last.pose,p=last.hand||last.wrist;
      if(p){g.beginPath();g.arc(p.x-rw/2,p.y-rh/2,14/k,0,7);g.lineWidth=6/k;g.strokeStyle=track.closed?'#ff7a2e':'#7ed957';g.stroke();}
      star5(q.nose.x-rw/2,q.nose.y-rh/2-q.S*.75-Math.abs(Math.sin(t*3))*4/k,11/k);}}   // 따라가는 사람 머리 위의 별
  g.restore();g.lineWidth=7;g.strokeStyle=last&&last.lock&&track.person?(track.raised?'#7ed957':'#ffd23f'):'#fff';g.beginPath();g.roundRect(x,y,w,h,26);g.stroke();g.restore();
}
function figure(t,up,x=W/2){                                     // 글 없이 알려 주는 사람 그림: 손 들기 / 팔 내리고 쉬기
  const b=Math.sin(t*(up?4:1.6))*.5+.5;g.save();g.globalAlpha=.93;g.fillStyle='#fff';g.beginPath();g.roundRect(x-190,H/2-215,380,430,60);g.fill();g.globalAlpha=1;
  g.lineCap=g.lineJoin='round';g.strokeStyle=g.fillStyle='#ffb21f';
  const cx=x-(up?25:0),cy=H/2+(up?0:b*8);g.beginPath();g.arc(cx,cy-70,52,0,7);g.fill();g.beginPath();g.roundRect(cx-65,cy-5,130,H/2+180-cy,48);g.fill();g.lineWidth=34;g.strokeStyle='#ff9a1f';
  g.beginPath();g.moveTo(cx-66,cy+26);g.lineTo(cx-96,cy+122);g.stroke();
  if(up){const ay=H/2+20-120*b;g.beginPath();g.moveTo(cx+64,H/2+26);g.lineTo(cx+113,ay+45);g.stroke();sprite('hand_open',cx+130,ay-20,125);}
  else{g.beginPath();g.moveTo(cx+66,cy+26);g.lineTo(cx+96,cy+122);g.stroke();
    g.strokeStyle='#7a4a00';g.lineWidth=7;for(const s of [-1,1]){g.beginPath();g.arc(cx+s*20,cy-76,9,.2,Math.PI-.2);g.stroke();}g.beginPath();g.arc(cx,cy-58,11,.3,Math.PI-.3);g.stroke();}
  g.restore();
}
function demo(t){                                          // 첫 조각을 잡기 전까지 보여 주는 시범: 편 손 → 주먹으로 잡기 → 자리로 가기
  const p=puzzle.pieces.find(q=>q.out&&!q.done);if(!p)return;const c=(t%4.2)/4.2,s=x=>x*x*(3-2*x),k=Math.min(1,Math.max(0,(c-.32)/.42)),e=s(k);
  const fx=p.x+110,fy=p.y+150,x=c<.2?fx+(p.x-fx)*s(c/.2):p.x+(p.slot.x-p.x)*e,y=c<.2?fy+(p.y-fy)*s(c/.2):p.y+(p.slot.y-p.y)*e,fist=c>.25&&c<.82;
  g.save();g.globalAlpha=(c<.08?c/.08:c>.9?(1-c)/.1:1)*.62;if(fist)piece(p,x,y,.9);sprite(fist?'hand_fist':'hand_open',x,y+20,fist?140:170);g.restore();
}
function loading(t){
  const x=W/2,y=H/2;ring(x,y,130,0,30);g.save();g.lineCap='round';g.lineWidth=30;g.strokeStyle='#ffd23f';g.beginPath();g.arc(x,y,130,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.max(.03,loadP*.96));g.stroke();g.restore();
  sprite('hand_open',x,y+Math.sin(t*3)*8,150,Math.sin(t*3)*.12);
}
const piece=(p,x,y,k=1,rot=0,sx=1,sy=1)=>puzzle.def.kind==='cut'?drawCut(puzzle.def,p,p.done?'plain':'edge',x,y,k,rot):puzzle.def.kind==='jig'?drawJig(puzzle.def,p,x,y,k*sx,rot):sprite(p.id,x,y,p.size*k,rot,sx,sy);
const WAIT={jig:.74,shape:1,cut:.84};                     // 직소와 큰 동물 조각은 기다릴 때 조금 작게(머리는 화면 밖으로 안 나가게 더 작게)
// 배경 친구들: 평소에는 살살 움직이고, 다 맞추면 같이 뛴다
function friends(def,t,win){
  def.friends.forEach((f,i)=>{let x=f.x,y=f.y,r=Math.sin(t*1.6+i*2)*.04,flip=1;
    if(f.fly){const c=(t*f.fly+i*700)%2500;x=c-450;y=f.y+Math.sin(t*1.3)*22;r=Math.sin(t*2.2)*.09;}
    else if(win>.4)y-=Math.abs(Math.sin((win-.4)*4.4+i))*60;
    sprite(f.id,x,y,f.size,r,flip,1+(f.fly?0:Math.sin(t*2.4+i)*.02));});
}
function launch(def,i,u){const B=def.box;                                             // 부르르 떨다가 → 위로 쓩 → 위에서 살살 내려와 둥실
  const up=B.y+B.h+260,a=Math.max(0,Math.min(1,(u-.45)/1.05)),b=Math.max(0,Math.min(1,(u-1.65)/1.5)),off=u<1.65?a*a*a*up:(1-b)*(1-b)*up+Math.sin((u-1.65)*2.4)*14*b;
  const shake=u<1.1?Math.sin(u*70)*5:0,x=B.x+B.w/2+shake,y=B.y+B.h-off;
  if(u<1.5||b>0&&b<1){g.fillStyle='rgba(255,255,255,.55)';for(let k=0;k<9;k++){const q=(u*1.6+k/9)%1,s=k%2?1:-1;g.globalAlpha=(1-q)*(u<1.5?.8:.35);g.beginPath();g.arc(B.x+B.w/2+s*(30+q*(120+k*14)),B.y+B.h-8-q*26,16+q*34,0,7);g.fill();}g.globalAlpha=1;}
  g.save();g.translate(x,y);g.rotate(u>1.65?Math.sin(u*1.7)*.04*b:0);g.translate(0,-B.h/2);bigCast(def,i);g.drawImage(i,-B.w/2,-B.h/2,B.w,B.h);g.restore();
}
const bigCast=(def,i)=>cast(def.key+'big',def.box.w,def.box.h,22,12,.3,q=>q.drawImage(i,-def.box.w/2,-def.box.h/2,def.box.w,def.box.h));
// 다 맞춘 큰 그림: 통통 뛰거나(기본), 자동차는 부릉부릉 좌우로 달리고(drive), 날개 달린 친구는 둥실 떠오르고(fly), 로켓은 하늘로 날아갔다가 내려온다(launch)
function whole(def,t,win){
  const B=def.box,i=pic(def.pic);if(!i)return;let u=win-.35;
  if(def.move==='launch'){launch(def,i,u);return;}
  const j=Math.max(0,1-u/3.2)*.7+.3,m=def.move,go=Math.min(1,u/.6);
  const h=m==='drive'?Math.abs(Math.sin(u*17))*.07:m==='fly'?(.75+Math.sin(u*2.6)*.35)*go:Math.abs(Math.sin(u*3.6)),sq=m?Math.sin(u*(m==='fly'?7:17))*.012:(h<.25?(.25-h)*.35:-.02)*j;
  const dx=m==='drive'?Math.sin(u*2.1)*130*j:m==='fly'?Math.sin(u*1.7)*70*j:0,tilt=m==='drive'?-Math.cos(u*2.1)*.03*j:Math.sin(u*(m==='fly'?1.7:3.6))*.05*j;
  g.save();g.translate(B.x+B.w*.55+dx,B.y+B.h);g.fillStyle='rgba(20,60,40,.22)';g.beginPath();g.ellipse(0,-14,B.w*(.34-h*.06),24,0,0,7);g.fill();
  g.translate(0,-h*70*(m==='fly'?1:j));g.rotate(tilt);g.scale(1+sq,1-sq);g.translate(-B.w*.05,-B.h/2);bigCast(def,i);g.drawImage(i,-B.w/2,-B.h/2,B.w,B.h);g.restore();
}
function drawPlay(t,now,dt){
  const def=puzzle.def,jig=def.kind==='jig',cut=def.kind==='cut',win=puzzle.finished?(now-puzzle.finished)/1000:0;
  if(cut){friends(def,t,win);if(win>.35){whole(def,t,win);}else drawShade(def,def.theme.shade);}
  if(jig){g.save();shadow('rgba(6,40,80,.35)',30,12);board(g,def,true);g.restore();}
  for(const p of puzzle.pieces){if(p.done&&now-p.doneAt>250)continue;
    const glow=puzzle.held===p||(puzzle.idle>9&&!puzzle.held&&p.out);
    if(jig){if(glow){g.save();g.globalAlpha=.25+Math.sin(t*6)*.12;g.fillStyle='#fff27a';g.fillRect(p.slot.x-BOARD.w/def.cols/2,p.slot.y-BOARD.h/def.rows/2,BOARD.w/def.cols,BOARD.h/def.rows);g.restore();}}
    else if(cut){if(glow){g.globalAlpha=.5+Math.sin(t*6)*.22;drawCut(def,p,'glow',p.slot.x,p.slot.y);g.globalAlpha=1;}}
    else{g.globalAlpha=glow?.85:.6;drawHole(p.id,def.theme.shade,p.slot.x,p.slot.y,p.size*(1+(glow?Math.sin(t*6)*.03+.02:0)));g.globalAlpha=1;}
    if(glow&&!cut){g.fillStyle='#fff6b0';for(let i=0;i<4;i++){const a=t*1.4+i*Math.PI/2;star4(p.slot.x+Math.cos(a)*p.size*.56,p.slot.y+Math.sin(a)*p.size*.46,17+Math.sin(t*7+i)*6,t);}}
  }
  if(jig&&win>.5){g.save();const s=1+Math.sin(Math.min(1,(win-.5)*2)*Math.PI)*.05,cx=BOARD.x+BOARD.w/2,cy=BOARD.y+BOARD.h/2;g.translate(cx,cy);g.scale(s,s);g.translate(-cx,-cy);g.globalAlpha=Math.min(1,(win-.5)*2);board(g,def,false);g.restore();}
  const order=[...puzzle.pieces].sort((a,b)=>(a.done?0:1)-(b.done?0:1));
  for(const p of order){if(!p.out)continue;if(jig&&win>1||cut&&win>.35)continue;
    const held=puzzle.held===p,near=puzzle.near===p,since=(now-p.doneAt)/1000,target=p.done?1:held?1.05:(cut?Math.min(WAIT.cut,370/p.w,240/p.h):WAIT[def.kind])*(near?1.09:1);
    p.k=(p.k===undefined?.2:p.k)+(target-(p.k===undefined?.2:p.k))*(1-Math.exp(-dt*12));let y=p.y,r=0,sx=1,sy=1;
    if(p.done&&cut){p.k=1;if(since<.3)p.k=1+Math.sin(since/.3*Math.PI)*.07;}
    else if(p.done){const q=since<.5?Math.sin(since*Math.PI*4)*(jig?.04:.12)*(1-since*2):0;sx=1+q;sy=1-q;if(!jig&&win>.4){const i=def.pieces.findIndex(d=>d.id===p.id);y+=-Math.abs(Math.sin((win-.4)*4+i*.7))*46;r=Math.sin((win-.4)*4+i)*.12;}}
    else if(held)r=Math.sin(t*8)*.03;else y+=Math.sin(t*1.8+p.slot.x)*9;
    g.save();if(!p.done){const c=cut&&cutPiece(def,p);if(c){g.save();g.translate(p.x,y);g.rotate(r);g.scale(p.k,p.k);cast(def.key+p.id+(held?'h':''),c.w,c.h,held?34:14,held?26:12,.4,q=>q.drawImage(c.edge,-c.w/2,-c.h/2,c.w,c.h));g.restore();}else if(!cut)shadow('rgba(6,40,80,.4)',held?34:14,held?26:12);}piece(p,p.x,y,p.k,r,sx,sy);g.restore();
  }
  if(!grabs&&!puzzle.held&&(!camOn||hand.active))demo(t);
  if(win>2.8&&!buttons){
    if(!fun)party();
    if(fun.over){buttons=true;rest=wins%3===0?8:0;}else drawParty(t);
  }
  if(buttons&&rest>0){rest-=dt;figure(t,false,300);ring(430,H/2-160,34,1-rest/8,12);if(rest<=0)chooser.set([]);}
  if(buttons&&rest<=0){
    if(chooser.targets.length!==2)chooser.set(jig?[{id:'grid',x:300,y:690,w:220,h:220,hold:.6},{id:'next',x:300,y:360,w:290,h:290,hold:.6}]:[{id:'grid',x:225,y:430,w:220,h:220,hold:.6},{id:'next',x:1375,y:430,w:290,h:290,hold:.6}]);
    disc(chooser.targets[0],100,'grid');disc(chooser.targets[1],135,theme.puzzles.length>1?'next':'again');
  }else if(!win&&chooser.targets[0])disc(chooser.targets[0],64,'back');
}
// 다 맞춘 뒤: 아래에서 색풍선이 떠오르고, 손이 닿으면 터진다
function party(){
  music('play',.24);
  fun=new Balloons(-v.oy/v.sc,(v.h-v.oy)/v.sc,(o,n)=>{
    sfx('balloon',{rate:2**([0,2,4,7,9,12][n%6]/12)});burst(o.x,o.y,20,BALC[o.c]);burst(o.x,o.y,6,'#fff');ripples.push({x:o.x,y:o.y,r:o.r,t:0});
    if(navigator.vibrate)try{navigator.vibrate(18);}catch(_){}
  });
}
function drawParty(t){
  for(const o of fun.list){
    g.save();g.translate(o.x,o.y);g.rotate(o.rot);
    g.lineWidth=5;g.lineCap='round';g.strokeStyle='rgba(255,255,255,.85)';g.beginPath();g.moveTo(0,o.r*1.25);const w=Math.sin(t*2.4+o.p)*16;g.bezierCurveTo(w,o.r*1.7,-w,o.r*2.1,w*.6,o.r*2.6);g.stroke();
    const i=pic('bal'+o.c),h=o.r*2.62,q=1+Math.sin(t*3+o.p)*.015;
    if(i){const iw=h*i.naturalWidth/i.naturalHeight;g.drawImage(i,-iw*q/2,-h/2,iw*q,h/q);}else{g.fillStyle=BALC[o.c];g.beginPath();g.ellipse(0,0,o.r,o.r*1.2,0,0,7);g.fill();}
    g.restore();
  }
  // 아직 하나도 못 터뜨렸으면 편 손이 풍선으로 가는 시범을 보여 준다
  const o=!fun.popped&&fun.t>1.2&&fun.list.find(q=>q.y<H-120&&q.y>150);
  if(o){const c=(t%1.6)/1.6,e=smooth(Math.min(1,c/.7));g.save();g.globalAlpha=(c>.85?(1-c)/.15:Math.min(1,c/.12))*.75;sprite('hand_open',o.x+230*(1-e),o.y+190*(1-e),180);g.restore();}
}
function drawHome(t){                                      // 놀이방 받침대 위의 장난감이 게임이다
  chooser.targets.forEach((o,i)=>{toyAt(o);const on=chooser.cur===o,f=feel(o,t,step),b=Math.abs(Math.sin(t*1.8+i))*(1-(o.down||0)),k=plain||still?1:Math.min(1,Math.max(0,(t-born-.15-i*.12)/.7)),n=7.5625,
      fall=k<1/2.75?n*k*k:k<2/2.75?n*(k-1.5/2.75)**2+.75:k<2.5/2.75?n*(k-2.25/2.75)**2+.9375:n*(k-2.625/2.75)**2+.984375,s=go&&go.t===o||plain||still?f.s:1+(o.over||0)*.08-(o.down||0)*.16;   // 처음에는 위에서 통 떨어진다
    g.fillStyle=`rgba(120,70,20,${.24-b*.08})`;g.beginPath();g.ellipse(o.x,o.y+o.h/2+4,150-b*20,20,0,0,7);g.fill();
    const ty=o.y-b*22-(1-fall)*620+o.h*.49*(1-s)*(s<1?1:0),tr=Math.sin(t*1.8+i)*.05+f.rot;castSprite(o.id.toy,o.x,ty,o.h*.98*s,tr,18,10,.3);sprite(o.id.toy,o.x,ty,o.h*.98*s,tr);
    if(on&&chooser.p>0)ring(o.x,o.y,o.h*.56,chooser.p,24);});
}
function pickDemo(t){                                      // 고르는 시범: 편 손이 그림 위로 와서 주먹을 쥔다
  const o=chooser.targets.find(q=>q.id!=='back');if(!o)return;const c=(t%3.4)/3.4,k=Math.min(1,c/.35),e=k*k*(3-2*k),u=Math.min(o.w,480),x=o.x+u*.62-u*.42*e,y=o.y+o.h*.55-o.h*.4*e,fist=c>.42&&c<.86;
  g.save();g.globalAlpha=(c<.08?c/.08:c>.92?(1-c)/.08:1)*.8;hands(fist,x,y,fist?150:185,1,.35);g.restore();if(fist)ring(x,y,118,(c-.42)/.4,16);
}
function drawCards(t){
  chooser.targets.forEach((o,i)=>{
    if(o.id==='back'){disc(o,64,'back');return;}
    const on=chooser.cur===o,isTheme=mode==='theme',f=feel(o,t,step,i),s=f.s,c=isTheme?null:card(o.id,done.has(o.id.key));
    g.save();g.translate(o.x,o.y+f.y);g.rotate(f.rot);g.scale(s,s);const box=q=>{q.beginPath();q.roundRect(-o.w/2,-o.h/2,o.w,o.h,44);q.fill();};cast('card'+o.w+'x'+o.h,o.w,o.h,22,14*f.flat,.35,box);
    if(c)g.drawImage(c,-o.w/2,-o.h/2,o.w,o.h);else{g.fillStyle='#fff';box(g);}
    if(isTheme){const T=o.id,b=pic(T.bg);g.save();g.beginPath();g.roundRect(-o.w/2+14,-o.h/2+14,o.w-28,o.h-28,32);g.clip();g.fillStyle=T.color;g.fill();
      if(b){const k=Math.max((o.w-28)/b.naturalWidth,(o.h-28)/b.naturalHeight);g.drawImage(b,-b.naturalWidth*k/2,o.h/2-14-b.naturalHeight*k,b.naturalWidth*k,b.naturalHeight*k);}
      const a=faces(T);if(a.length===1)sprite(a[0],0,12+Math.sin(t*2+i)*7,o.h*.82,Math.sin(t*1.6)*.03);else{sprite(a[0],-105,25,215);sprite(a[1],110,10+Math.sin(t*2+i)*6,215);}g.restore();
      const n=T.puzzles.filter(p=>done.has(p.key)).length;for(let j=0;j<n;j++)star5(-o.w/2+48+j*42,-o.h/2+46,17);}
    else if(done.has(o.id.key))star5(o.w/2-46,-o.h/2+46,o.w>500?44:30);
    g.restore();if(on&&chooser.p>0)ring(o.x,o.y,o.h*.43,chooser.p,24);
  });
}
function glove(dt){
  const e=ptr.down||!camOn?1-Math.exp(-dt*28):1;shown.x+=(hand.x-shown.x)*e;shown.y+=(hand.y-shown.y)*e;shown.a+=((hand.active&&!ptr.down?1:0)-shown.a)*(1-Math.exp(-dt*10));shown.sq+=((hand.closed?1:0)-shown.sq)*(1-Math.exp(-dt*22));
  if(shown.a<.02)return;const f=hand.closed,q=puzzle&&puzzle.held,x=q?q.x:shown.x,y=q?q.y+30:shown.y,flip=track.side==='R'?-1:1;
  g.save();g.globalAlpha=shown.a;hands(f,x,y,(f?172:215)*(f?1.12-.12*shown.sq:.9+.1*(1-shown.sq)),flip,.45);g.restore();
}
function hands(fist,x,y,size,flip,a){const n=fist?'hand_fist':'hand_open';castSprite(n,x,y,size,0,18,12,a,flip);sprite(n,x,y,size,0,flip,1);}
let prev=performance.now(),tick=0;
function draw(now){
  requestAnimationFrame(draw);watch(now-prev);const dt=Math.min(.05,(now-prev)/1000),t=now/1000;prev=now;clock=t;step=dt;
  // 손: 손가락이 닿아 있으면 손가락, 아니면 카메라
  const finger=ptr.down||now<ptr.until,was=hand.active;
  if(finger)Object.assign(hand,{x:ptr.x,y:ptr.y,closed:ptr.down,active:true});
  else if(camOn){const ok=loaded&&track.lock&&track.person&&now-track.seen<700;hand.active=!!ok&&track.raised;hand.closed=track.closed;
    if(ok){if(!was)glide.jump(track.x,track.y);glide.step(track,now,dt);hand.x=60+glide.x*(W-120);hand.y=60+glide.y*(H-120);}}
  else hand.active=hand.closed=false;
  missing=camOn&&loaded&&!hand.active?missing+dt:0;

  const resting=buttons&&rest>0,busy=puzzle&&(puzzle.held||(!puzzle.finished&&puzzle.near&&hand.closed));
  if(puzzle&&!go)puzzle.tick(hand,now,dt);if(fun&&!go)fun.tick(hand,dt);
  if(!go&&!finger&&!resting&&!(puzzle&&puzzle.finished&&!buttons)){const c=busy?(chooser.p=0,null):chooser.tick(hand,dt);if(c)chosen(c);
    if(chooser.p>0){tick+=dt;if(tick>.14){tick=0;sfx('tick',{rate:2**(Math.floor(chooser.p*7)*2/12),vol:.7});}}}

  const room=mode==='home'||mode==='theme'&&!OLDSET;     // 게임과 테마는 놀이방에서 고르고, 테마를 고르면 그 나라로 들어간다
  backdrop(room?ROOM:theme.bg,room?'#86d3f2':theme.color);if(!room)air(theme.air,t,dt);
  if(mode==='play')drawPlay(t,now,dt);else{if(mode==='home')drawHome(t);else drawCards(t);
    since=chooser.p>0||hand.closed?0:since+dt;if(since>2.5&&!go&&(!camOn||hand.active))pickDemo(t);}
  drawRipples(dt);if(go){if(go.moved)moving(now);else if(now-go.at>=POP)swap(now);}
  if(camOn){mirror(t);glove(dt);if(!loaded)loading(t);else if(!resting&&!(puzzle&&puzzle.held)&&missing>(lock?1.5:.4)&&!(puzzle&&puzzle.finished&&!buttons))figure(t,true);}
  drawBits(dt);
}
show(OLDSET?'theme':'home');plain=false;requestAnimationFrame(draw);
if(Q.has('finger')){camB.hidden=false;}else startCamera();
if(Q.has('test'))window.__p={get puzzle(){return puzzle;},get mode(){return mode;},get fun(){return fun;},hand,track,chooser,done,THEMES,play,last:()=>last,rate:()=>rate,loaded:()=>loaded};
