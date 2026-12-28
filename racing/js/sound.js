/* 소리: 엔진과 바람은 코드로 바로 만들고, 효과음·음악은 snd/*.mp3 (tools/sounds.py가 만든 것). */
const KG=window.KG;
KG.initSound('racing-sound');
const F=n=>`snd/${n}.mp3?v=1`;
KG.loadSounds(Object.fromEntries(['menu','boost','crash','coin','smash','knock','ball','land','jump','beep','go','win','up','ram','unlock','click'].map(n=>[n,F(n)])));
const OR={boost:'whoosh',crash:'bump',coin:'coin',smash:'boom',knock:'pop',ball:'pop',land:'bump',jump:'whoosh',beep:'tap',go:'start',win:'win',up:'star',ram:'boom',unlock:'win',click:'tap'};
export const play=(n,o)=>KG.play(n,Object.assign({or:OR[n]},o||{}));
const LOOP={menu:36.571429,race1:54.857143,race2:56.888889}; // 되풀이 길이(초). 파일은 앞뒤로 .1초씩 더 길다
const got={menu:1};export const ready=n=>{if(!got[n]){got[n]=1;KG.loadSounds({[n]:F(n)});}}; // 경주 음악은 처음 쓸 때 받는다
export const music=(n,v)=>{if(n)ready(n);KG.music(n,{vol:v||.32,loop:n?[.05,.05+LOOP[n]]:null});};

// ---------- 엔진 ----------
let ac=null,E=null;
function make(){
  if(E||!KG.soundOn())return;const A=window.AudioContext||window.webkitAudioContext;if(!A)return;
  try{
    ac=new A();const out=ac.createGain();out.gain.value=0;out.connect(ac.destination);const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=500;lp.Q.value=1.2;
    const sh=ac.createWaveShaper(),c=new Float32Array(257);for(let i=0;i<257;i++){const x=i/128-1;c[i]=Math.tanh(x*2.4);}sh.curve=c;const g=ac.createGain();g.gain.value=.5;g.connect(sh);sh.connect(lp);lp.connect(out);
    const os=[['sawtooth',1,.42],['square',.5,.30],['sawtooth',1.505,.13],['triangle',2.01,.18]].map(([t,m,v])=>{const o=ac.createOscillator(),q=ac.createGain();o.type=t;q.gain.value=v;o.connect(q);q.connect(g);o.start();return{o,m};});
    const n=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),d=n.getChannelData(0);let b=0;for(let i=0;i<d.length;i++){b=b*.96+(Math.random()*2-1)*.04;d[i]=(b*6+(Math.random()*2-1)*.12);}const w=ac.createBufferSource();w.buffer=n;w.loop=true;const wf=ac.createBiquadFilter();wf.type='bandpass';wf.frequency.value=700;wf.Q.value=.5;const wg=ac.createGain();wg.gain.value=0;w.connect(wf);wf.connect(wg);wg.connect(ac.destination);w.start();
    E={out,lp,os,wg,wf,f:55};
  }catch(e){E=null;}
}
['pointerdown','touchend','keydown'].forEach(ev=>document.addEventListener(ev,()=>{make();if(ac&&ac.state==='suspended'&&!document.hidden)ac.resume().catch(()=>{});},{passive:true,capture:true}));
/* on 0~1 크기, v 속도(1이 보통), boost */
export function engine(on,v,boost,air){
  if(!E||!ac)return;const t=ac.currentTime,snd=KG.soundOn()&&on>0;
  const gear=Math.min(3.99,v*3.3),k=gear%1,rev=v<.03?.12:.30+.52*k+.10*Math.floor(gear)/3+(boost?.22:0)+(air?.18:0),f=46+rev*92;E.f+=(f-E.f)*.22;
  E.os.forEach(o=>o.o.frequency.setTargetAtTime(E.f*o.m*1.0,t,.03));E.lp.frequency.setTargetAtTime(260+rev*1150+(boost?700:0),t,.05);
  E.out.gain.setTargetAtTime(snd?on*(.050+.045*rev):0,t,.06);E.wg.gain.setTargetAtTime(snd?on*Math.min(.085,v*v*.034)+(boost&&snd?.05:0):0,t,.12);E.wf.frequency.setTargetAtTime(420+v*620+(boost?700:0),t,.1);
}
