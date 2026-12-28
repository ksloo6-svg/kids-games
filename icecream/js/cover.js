// 장면 전환: 연한 크림색 화면이 동그랗게 모였다가 다시 열린다. 강한 무늬·깜빡임은 넣지 않는다(눈이 아프다는 의견).
// index.html의 #cur은 처음부터 화면을 덮고 있고(class="on full wait"), 준비가 끝나면 reveal()로 연다.
const $=id=>document.getElementById(id),el=$('cur'),cv=$('iris'),g=cv.getContext('2d');
const css=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim(),CREAM=css('--cover'),RIM=css('--rim'),EDGE=12; // 색은 index.html의 :root에서 고친다. 게임 화면과 밝기가 비슷해야 눈이 부시지 않다
const TEST=/[?&]test/.test(location.search),CALM=matchMedia('(prefers-reduced-motion:reduce)').matches;
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
let W=1,H=1,k=1,shownAt=0;
export function size(){W=innerWidth;H=innerHeight;k=Math.min(1.5,devicePixelRatio||1);cv.width=Math.ceil(W*k);cv.height=Math.ceil(H*k);}
// 가장자리는 뾰족한 곳 없이 부드러운 물결 열 개
function blob(r){g.beginPath();for(let i=0;i<=240;i++){const a=i/240*Math.PI*2,q=r*(1+.032*Math.cos(a*10));g.lineTo(W/2+Math.cos(a)*q,H*.48+Math.sin(a)*q);}g.closePath();}
// p: 0이면 다 덮음, 1이면 다 열림
export function draw(p){const r=p*(Math.hypot(W/2,H*.52)*1.04+EDGE);g.setTransform(k,0,0,k,0,0);g.globalCompositeOperation='source-over';g.clearRect(0,0,W,H);g.fillStyle=CREAM;g.fillRect(0,0,W,H);if(r<1)return;
  g.fillStyle=RIM;blob(r+EDGE);g.fill();g.globalCompositeOperation='destination-out';blob(r);g.fill();}
// 화면이 잠깐 멈칫해도 건너뛰지 않게 한 번에 최대 1/30초만 나아간다. 그리기가 멈추거나 아주 느리면 0.9초 뒤에 그냥 끝내서 화면이 덮인 채로 남지 않게 한다
const play=(from,to,sec)=>new Promise(done=>{let t=0,last=performance.now(),over=false;const end=()=>{if(over)return;over=true;clearTimeout(late);draw(to);done();},late=setTimeout(end,sec*1000+900);
  const f=now=>{if(over)return;t=Math.min(1,t+Math.min(1/30,Math.max(0,now-last)/1000)/sec);last=now;if(t>=1)return end();draw(from+(to-from)*ease(t));requestAnimationFrame(f);};requestAnimationFrame(f);});
export async function close(){if(TEST)return;size();el.classList.add('on');
  if(CALM){draw(0);el.style.opacity=0;void el.offsetWidth;el.style.opacity=1;await sleep(300);}else await play(1,0,.46);
  el.classList.add('full');}
// 기다리는 그림. 켜면 적어도 0.7초는 보여 줘서 번쩍 나타났다 사라지지 않게 한다
export async function waiting(on){if(TEST)return;if(on){if(shownAt)return;shownAt=performance.now();el.classList.add('wait');await sleep(260);}
  else if(shownAt){await sleep(Math.max(0,700-(performance.now()-shownAt)));shownAt=0;el.classList.remove('wait');await sleep(200);$('waitTxt').textContent='';}}
export async function reveal(){if(!TEST){size();draw(0);el.classList.remove('full');
  if(CALM){el.style.opacity=0;await sleep(300);el.style.opacity='';}else await play(0,1,.6);}
  el.classList.remove('on','full','wait');cv.width=cv.height=1;}
if(el.classList.contains('wait'))shownAt=performance.now();
