/* 소리 파일 도우미. common/kids.js 다음에 읽는다. 소리 파일(mp3)을 쓰는 게임만 넣으면 된다.
   <script src="../common/kids.js?v=1"></script><script src="../common/sound.js?v=1"></script>

   KG.loadSounds({plop:'snd/plop.mp3',calm:'snd/calm.mp3',fever:'snd/fever.mp3'});  // 첫 터치 뒤에 내려받음
   KG.play('plop',{vol:.8,rate:1,or:'pop'});  // 아직 못 받았거나 실패하면 KG.sfx.pop()으로 대신
   KG.music('calm');  KG.music('fever');  KG.music(null);  // 상황별 음악. 서로 부드럽게 바뀜
   KG.music('calm',{vol:.3,loop:[.05,36.62]});  // 되풀이할 구간(초). mp3 앞뒤의 빈틈 때문에 끊겨 들리면 앞뒤를 겹쳐 담고 이것을 쓴다

   🔊/🔇 버튼(KG.setSound)과 앱 나가면 멈춤(kids.js)을 그대로 따른다. */
(function(){
  'use strict';
  const KG=window.KG;if(!KG)return;
  const files={},bufs={},busy={};
  let ac=null,fx=null,want=null,wantVol=.35,wantLoop=null,cur=null;

  function load(n){
    if(!ac||bufs[n]||busy[n]||!files[n])return;
    busy[n]=true;
    fetch(files[n]).then(r=>{if(!r.ok)throw new Error(r.status);return r.arrayBuffer();})
      .then(b=>new Promise((ok,no)=>ac.decodeAudioData(b,ok,no)))
      .then(b=>{bufs[n]=b;busy[n]=false;if(n===want)sync();})
      .catch(()=>{files[n]=null;busy[n]=false;}); // 실패한 파일은 다시 받지 않고 or 소리를 쓴다
  }
  // 아이폰은 손이 닿은 순간에만 소리를 켤 수 있다
  function unlock(){
    if(!KG.soundOn())return;
    const A=window.AudioContext||window.webkitAudioContext;if(!A)return;
    try{
      if(!ac){ac=new A();fx=ac.createGain();fx.gain.value=.8;fx.connect(ac.destination);}
      if(ac.state==='suspended'&&!document.hidden)ac.resume().then(sync,()=>{});
      Object.keys(files).forEach(load);sync();
    }catch(e){}
  }
  ['pointerdown','touchend','keydown'].forEach(ev=>document.addEventListener(ev,unlock,{passive:true,capture:true}));

  function fade(m,to,sec,end){
    const t=ac.currentTime,g=m.gain.gain;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(to,t+sec);
    if(end)try{m.src.stop(t+sec+.05);}catch(e){}
  }
  function sync(){
    if(!ac)return;
    const name=KG.soundOn()?want:null;
    if(cur&&cur.name===name){if(cur.vol!==wantVol){cur.vol=wantVol;fade(cur,wantVol,.4);}return;}
    if(name&&!bufs[name]&&files[name]){load(name);return;} // 다 받으면 다시 불린다
    if(cur){fade(cur,0,name?.9:.4,true);cur=null;}
    if(!name||!bufs[name])return;
    const src=ac.createBufferSource(),gain=ac.createGain();src.buffer=bufs[name];src.loop=true;gain.gain.value=0;
    if(wantLoop){src.loopStart=wantLoop[0];src.loopEnd=Math.min(wantLoop[1],bufs[name].duration);}
    src.connect(gain).connect(ac.destination);src.start(0,src.loopStart);cur={name,src,gain,vol:wantVol};fade(cur,wantVol,.9);
  }

  KG.loadSounds=function(map){Object.assign(files,map);if(ac)Object.keys(map).forEach(load);};
  KG.play=function(name,o){
    o=o||{};if(!KG.soundOn())return false;
    if(!ac||ac.state!=='running'||!bufs[name]){if(o.or&&KG.sfx[o.or])KG.sfx[o.or](o.arg);return false;}
    const s=ac.createBufferSource(),g=ac.createGain();s.buffer=bufs[name];s.playbackRate.value=o.rate||1;g.gain.value=o.vol===undefined?1:o.vol;
    s.connect(g).connect(fx);s.start();return true;
  };
  KG.music=function(name,o){want=name||null;wantVol=(o&&o.vol)||.35;wantLoop=(o&&o.loop)||null;sync();};
  KG.musicNow=()=>cur&&cur.name;

  const set=KG.setSound;
  KG.setSound=function(v){set(v);if(v)unlock();sync();};
})();
