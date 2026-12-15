/* 이든 게임 모음 공통 도우미. 모든 게임의 <head>에서 게임 스크립트보다 먼저 읽는다.
   - 아이폰·갤럭시: 길게 누르기 메뉴, 글자 선택, 두 손가락·두 번 탭 확대 막기
   - 앱을 나갔다 오면 소리 멈춤 (게임이 만든 AudioContext를 모두 잠깐 멈췄다가 다시 켬)
   - KG.sfx: 파일 없이 코드로 만드는 효과음, KG.soundButton: 🔊/🔇 버튼
   - KG.home: 🏠 게임 목록 버튼 (홈 화면에 게임 하나만 깔아 연 경우엔 숨김)
   localStorage 키는 각 게임이 넘겨준 이름만 쓴다. */
(function(){
  'use strict';
  const KG=window.KG={};

  // ---------- 터치: 확대·길게 누르기 막기 ----------
  const st=document.createElement('style');
  st.textContent=
    'html{touch-action:manipulation;-webkit-text-size-adjust:100%}'+
    'html,body{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;overscroll-behavior:none}'+
    'input,textarea,[contenteditable]{-webkit-user-select:text;user-select:text;-webkit-touch-callout:default}'+
    'img,canvas{-webkit-user-drag:none}'+
    '.kg-home{display:inline-grid;place-items:center;flex:none;width:44px;height:44px;padding:0;border:0;border-radius:50%;background:#fff;'+
      'box-shadow:0 4px 0 rgba(43,43,69,.18);font-size:24px;line-height:1;text-decoration:none;cursor:pointer;pointer-events:auto;'+
      '-webkit-tap-highlight-color:transparent;font-family:"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif;transition:transform .1s}'+
    '.kg-home:active{transform:translateY(3px) scale(.95)}'+
    '.kg-home[hidden]{display:none}';
  (document.head||document.documentElement).appendChild(st);

  const editable=t=>t&&t.closest&&t.closest('input,textarea,[contenteditable]');
  document.addEventListener('gesturestart',e=>e.preventDefault(),{passive:false});
  document.addEventListener('gesturechange',e=>e.preventDefault(),{passive:false});
  document.addEventListener('touchmove',e=>{if(e.touches&&e.touches.length>1)e.preventDefault();},{passive:false});
  document.addEventListener('contextmenu',e=>{if(!editable(e.target))e.preventDefault();});
  document.addEventListener('selectstart',e=>{if(!editable(e.target))e.preventDefault();});
  document.addEventListener('dragstart',e=>{if(e.target&&(e.target.tagName==='IMG'||e.target.tagName==='CANVAS'))e.preventDefault();});

  // ---------- 소리: 앱을 나가면 멈춤 ----------
  const Native=window.AudioContext||window.webkitAudioContext;
  const contexts=[];
  if(Native){
    const Tracked=function(opts){const c=opts?new Native(opts):new Native();contexts.push(c);return c;};
    Tracked.prototype=Native.prototype;
    window.AudioContext=Tracked;
    if(window.webkitAudioContext)window.webkitAudioContext=Tracked;
  }
  function pauseAll(){contexts.forEach(c=>{if(c.state==='running'){c.__kgPaused=true;c.suspend().catch(()=>{});}});}
  function resumeAll(){contexts.forEach(c=>{if(c.__kgPaused){c.__kgPaused=false;c.resume().catch(()=>{});}});}
  document.addEventListener('visibilitychange',()=>{document.hidden?pauseAll():resumeAll();});
  window.addEventListener('pagehide',pauseAll);
  window.addEventListener('pageshow',()=>{if(!document.hidden)resumeAll();});

  // ---------- 효과음 ----------
  let ac=null,master=null,soundKey=null,on=true;
  KG.initSound=function(key){
    soundKey=key;
    try{const v=localStorage.getItem(key);if(v!==null)on=v!=='0';}catch(e){}
    return on;
  };
  KG.soundOn=()=>on;
  KG.setSound=function(v){
    on=!!v;
    try{if(soundKey)localStorage.setItem(soundKey,on?'1':'0');}catch(e){}
    if(on)unlock();
    document.querySelectorAll('.kg-snd').forEach(b=>{b.textContent=on?'🔊':'🔇';b.setAttribute('aria-label',on?'소리 끄기':'소리 켜기');});
  };
  function unlock(){
    if(!on||!Native)return;
    try{
      if(!ac){ac=new window.AudioContext();master=ac.createGain();master.gain.value=.55;master.connect(ac.destination);}
      if(ac.state==='suspended'&&!document.hidden)ac.resume();
    }catch(e){}
  }
  ['pointerdown','touchstart','keydown'].forEach(ev=>document.addEventListener(ev,unlock,{passive:true,capture:true}));

  function tone(f1,f2,dur,type,vol,delay){
    if(!on||!ac||ac.state!=='running')return;
    const t=ac.currentTime+(delay||0),o=ac.createOscillator(),g=ac.createGain();
    o.type=type||'sine';o.frequency.setValueAtTime(f1,t);
    if(f2&&f2!==f1)o.frequency.exponentialRampToValueAtTime(f2,t+dur);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol||.3,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
    o.connect(g).connect(master);o.start(t);o.stop(t+dur+.03);
  }
  function noise(dur,vol,freq,delay){
    if(!on||!ac||ac.state!=='running')return;
    const t=ac.currentTime+(delay||0),n=Math.floor(ac.sampleRate*dur),b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);
    for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n);
    const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();
    s.buffer=b;f.type='bandpass';f.frequency.value=freq||1200;f.Q.value=.8;g.gain.value=vol||.2;
    s.connect(f).connect(g).connect(master);s.start(t);
  }
  let lastAt={};
  function limited(name,gap){const n=performance.now();if(lastAt[name]&&n-lastAt[name]<gap)return true;lastAt[name]=n;return false;}
  const NOTES=[523,587,659,784,880,1047,1175,1319];
  KG.sfx={
    tap(){tone(660,880,.07,'sine',.18);},
    pop(p){if(limited('pop',40))return;const f=520*Math.pow(1.06,Math.min(14,p||0));tone(f,f*1.8,.09,'sine',.28);},
    coin(){if(limited('coin',60))return;tone(988,988,.06,'square',.12);tone(1319,1319,.16,'square',.12,.06);},
    gulp(p){if(limited('gulp',50))return;const f=300+Math.min(10,p||0)*25;tone(f*1.6,f*.7,.14,'sine',.32);},
    plus(){if(limited('plus',60))return;tone(660,1320,.14,'triangle',.25);},
    minus(){if(limited('minus',80))return;tone(420,250,.18,'triangle',.22);},
    bump(){if(limited('bump',150))return;tone(180,90,.16,'sine',.35);noise(.08,.12,500);},
    step(p){if(limited('step',60))return;tone(NOTES[(p||0)%NOTES.length],null,.08,'triangle',.18);},
    whoosh(){if(limited('whoosh',120))return;noise(.22,.18,1800);},
    jump(){tone(400,900,.16,'sine',.25);},
    merge(){tone(523,523,.07,'triangle',.25);tone(784,784,.07,'triangle',.25,.07);tone(1047,1568,.16,'triangle',.25,.14);},
    split(){tone(900,500,.1,'sine',.22);tone(700,380,.1,'sine',.18,.05);},
    boom(){noise(.35,.3,600);tone(160,60,.3,'sine',.35);},
    start(){[523,659,784].forEach((f,i)=>tone(f,null,.12,'triangle',.24,i*.1));},
    win(){[523,659,784,1047].forEach((f,i)=>tone(f,null,.18,'triangle',.26,i*.12));tone(1319,1319,.4,'triangle',.22,.5);},
    lose(){[392,349,330].forEach((f,i)=>tone(f,f*.97,.22,'triangle',.2,i*.18));},
    star(){if(limited('star',90))return;tone(1568,2093,.18,'sine',.16);}
  };

  // 🔊/🔇 버튼: 이미 있는 버튼에 붙이거나 새로 만든다.
  KG.soundButton=function(el,cls){
    const b=el||document.createElement('button');
    b.type='button';b.classList.add('kg-snd');if(cls)b.className+=' '+cls;
    b.textContent=on?'🔊':'🔇';b.setAttribute('aria-label',on?'소리 끄기':'소리 켜기');
    b.addEventListener('click',e=>{e.stopPropagation();KG.setSound(!on);if(on)setTimeout(()=>KG.sfx.tap(),30);});
    return b;
  };

  // ---------- 🏠 게임 목록 ----------
  // 목록에서 열었으면 sessionStorage에 표시가 남는다. 홈 화면에 게임 하나만 깔아서 연 경우(standalone, 표시 없음)엔
  // 목록이 앱 밖 브라우저로 열리므로 버튼을 숨긴다.
  let fromList=false;
  try{fromList=sessionStorage.getItem('kg-from-list')==='1'||/\/kids-games\/(\?|$|index\.html)/.test(document.referrer);if(fromList)sessionStorage.setItem('kg-from-list','1');}catch(e){}
  const standalone=(window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true;
  KG.showHome=!standalone||fromList;
  KG.home=function(parent,before,cls){
    const a=document.createElement('a');
    a.className='kg-home'+(cls?' '+cls:'');a.href='../';a.textContent='🎮';a.setAttribute('aria-label','게임 목록');
    a.hidden=!KG.showHome;
    a.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();location.href='../?r='+Date.now();});
    if(parent){before?parent.insertBefore(a,before):parent.appendChild(a);}
    return a;
  };
  // 메뉴 화면이 보일 때만 el을 보여 준다 (게임 중에는 숨김).
  KG.follow=function(el,menuEl){
    const upd=()=>{el.hidden=(el.classList.contains('kg-home')&&!KG.showHome)||menuEl.hidden||menuEl.style.display==='none';};
    new MutationObserver(upd).observe(menuEl,{attributes:true,attributeFilter:['hidden','style','class']});upd();
  };
})();
