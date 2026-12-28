// 소리: 파일 없이 만든다. 얼음 가는 소리는 짧은 알갱이 소리를 손 속도만큼 촘촘히 뿌린다.
let ac=null,out=null,wet=null,noise=null,on=true,bgT=0,bgI=0;
const loops={};
export const isOn=()=>on;
export function unlock(){
  if(!on)return;
  try{
    if(!ac){
      ac=new (window.AudioContext||window.webkitAudioContext)();
      out=ac.createDynamicsCompressor();out.threshold.value=-14;out.ratio.value=4;
      const m=ac.createGain();m.gain.value=.9;out.connect(m).connect(ac.destination);
      const n=ac.sampleRate*2;noise=ac.createBuffer(1,n,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
      const L=ac.sampleRate*1.3|0,ir=ac.createBuffer(2,L,ac.sampleRate);
      for(let c=0;c<2;c++){const b=ir.getChannelData(c);for(let i=0;i<L;i++)b[i]=(Math.random()*2-1)*Math.pow(1-i/L,3.2);}
      const cv=ac.createConvolver();cv.buffer=ir;wet=ac.createGain();wet.gain.value=.22;wet.connect(cv).connect(out);
      for(const [k,type,f,q] of[['motor','lowpass',170,3],['snow','highpass',5200,.6],['pour','bandpass',760,2.2],['cream','lowpass',420,1.2],['wind','bandpass',900,1.4],['scrape','bandpass',2300,1.1]]){
        const s=ac.createBufferSource();s.buffer=noise;s.loop=true;const fl=ac.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=ac.createGain();g.gain.value=0;
        s.connect(fl).connect(g).connect(out);s.start(0,Math.random());loops[k]={g,fl};
      }
      {const s=ac.createOscillator(),fl=ac.createBiquadFilter(),g=ac.createGain();s.type='sawtooth';s.frequency.value=70;fl.type='lowpass';fl.frequency.value=520;g.gain.value=0;s.connect(fl).connect(g).connect(out);s.start();loops.whirr={g,fl:s};}
    }
    if(ac.state!=='running')ac.resume();
  }catch(e){ac=null;}
}
export function toggle(){on=!on;if(ac){if(on)ac.resume();else ac.suspend();}else unlock();return on;}
document.addEventListener('visibilitychange',()=>{if(ac&&on){if(document.hidden)ac.suspend();else ac.resume();}});
const live=()=>ac&&on&&ac.state==='running';
const R=(a,b)=>a+Math.random()*(b-a);
export function loop(k,v,f){if(!live())return;const l=loops[k],t=ac.currentTime;l.g.gain.setTargetAtTime(v,t,.05);if(f)l.fl.frequency.setTargetAtTime(f,t,.05);}
function env(g,t,a,p,d){g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(p,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d);}
export function grain(f,q,p,d,dly=0,rev=0){
  if(!live())return;const t=ac.currentTime+dly,s=ac.createBufferSource(),fl=ac.createBiquadFilter(),g=ac.createGain();
  s.buffer=noise;fl.type='bandpass';fl.frequency.value=f;fl.Q.value=q;env(g,t,.0015,p,d);s.connect(fl).connect(g);g.connect(out);if(rev)g.connect(wet);s.start(t,R(0,1.8),d+.05);
}
export function tone(f,p,d,o={}){
  if(!live())return;const t=ac.currentTime+(o.at||0),s=ac.createOscillator(),g=ac.createGain();s.type=o.type||'sine';s.frequency.setValueAtTime(f,t);if(o.to)s.frequency.exponentialRampToValueAtTime(o.to,t+(o.sl||d));
  env(g,t,o.a||.002,p,d);s.connect(g);g.connect(out);if(o.rev!==0)g.connect(wet);s.start(t);s.stop(t+d+.1);
}
let owe=0;
export function crunch(speed,dt){ // speed 0~1
  loop('motor',speed*.5,120+speed*150);loop('snow',speed*.045);
  owe+=dt*speed*62;while(owe>1){owe--;grain(R(1500,6800),R(3,11),R(.18,.7)*(.45+speed*.55),R(.012,.05),R(0,.02));if(Math.random()<.14)grain(R(500,1100),4,.5*speed,.06);}
}
export function clink(p=1){const f=R(1900,3100);for(const [m,a,d] of[[1,.07,.22],[1.62,.045,.16],[2.41,.03,.1],[3.7,.018,.06]])tone(f*m,a*p,d);grain(R(4000,7000),2,.12*p,.02);}
export function plop(){tone(330,.32,.16,{to:130,sl:.12});grain(900,1.2,.3,.07);grain(5200,1,.1,.09,.02);}
export function pick(){tone(560,.12,.09,{to:900,sl:.07});}
export function chime(up=0){[0,4,7,12,16].forEach((s,i)=>tone(784*Math.pow(2,(s+up)/12),.13,.9,{at:i*.085}));}
export function yay(){chime(5);[0,.12,.24].forEach(t=>grain(6500,1,.12,.12,t+.3,1));}
export function squeeze(){tone(210,.1,.12,{to:150,type:'triangle'});}
// 오르골 배경음악
const MEL=[7,4,9,7,4,2,0,-1,2,4,7,4,2,-1,0,-1, 9,7,4,7,9,12,7,-1,4,2,4,7,2,0,0,-1],BASS=[0,-3,-5,-5];
export function music(){
  if(!live())return;const st=.34;if(bgT<ac.currentTime)bgT=ac.currentTime+.1;
  while(bgT<ac.currentTime+.6){const at=bgT-ac.currentTime,n=MEL[bgI%MEL.length];
    if(n>=0||bgI%8===6)if(n!==-1)for(const [m,a] of[[1,.032],[3,.008],[5.4,.003]])tone(1046*Math.pow(2,n/12)*m/1,a,1.1/Math.sqrt(m),{at});
    if(bgI%4===0)tone(131*Math.pow(2,(BASS[(bgI/8|0)%4]+(bgI%8?7:0))/12)*2,.03,1.2,{at,a:.02,type:'triangle'});
    bgT+=st;bgI++;}
}
export function meter(){const a=ac.createAnalyser();a.fftSize=2048;out.connect(a);return a;}
export function quiet(){for(const k in loops)if(ac)loops[k].g.gain.setTargetAtTime(0,ac.currentTime,.04);}
export function pop(){tone(260,.4,.14,{to:780,sl:.09});grain(1500,1,.35,.05);tone(1180,.12,.25,{at:.07});}
export function ding(){for(const [m,a] of[[1,.16],[2.76,.06],[5.4,.03]])tone(1320*m,a,1.2/Math.sqrt(m));}
export function squish(p=1){tone(190,.16*p,.13,{to:95,sl:.1});grain(700,1.3,.22*p,.09);}
export function thud(){tone(120,.35,.16,{to:60,sl:.12});grain(300,1,.4,.08);grain(1800,2,.12,.03,.02);}

export function setOn(v){if(on===v)return;on=v;if(ac){if(on)ac.resume();else ac.suspend();}}
export function chomp(){for(const [d,f] of[[0,2300],[.045,1500],[.09,3100]])grain(f*R(.85,1.15),1.6,.42,.05,d);tone(210,.16,.09,{to:120,type:'triangle'});}
export function crack(){for(let i=0;i<9;i++)grain(R(1800,5200),R(2,6),R(.2,.55),R(.015,.05),i*.022+R(0,.02));}
export function gulp(){tone(240,.3,.12,{to:420,sl:.1});tone(200,.25,.12,{to:360,sl:.1,at:.16});grain(500,2,.2,.1,.05);}
export function burp(){for(let i=0;i<9;i++)tone(120+R(-14,14)-i*3,.2,.05,{type:'sawtooth',at:i*.034,rev:0});grain(300,1.2,.3,.3);}
export function brr(){for(let i=0;i<14;i++)tone(R(1500,2100),.025,.05,{at:i*.07});for(let i=0;i<10;i++)tone(330,.08,.03,{type:'triangle',at:i*.07,rev:0});}
export function camera(){grain(5200,1.5,.5,.03);grain(2600,1.2,.45,.05,.07);tone(1900,.05,.04,{at:.01});}
export function hello(k){const f=[523,660,784,587,494,698,440,392][k%8];tone(f,.16,.13,{to:f*1.25,sl:.1});tone(f*1.35,.15,.16,{to:f*1.1,sl:.14,at:.15});}
export function curtain(){grain(520,.5,.1,.42);}
