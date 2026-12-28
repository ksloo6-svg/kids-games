// 아이스크림 가게 진행: 첫 화면 → 손님 주문 → 만들기 → 먹이기 → 앨범. 저장 키는 예전 그대로(icecream-*)
import * as K from './kit.js';
import * as SV from './serve.js';
import front,{setTrio} from './front.js';
import {FLV,FK,unlocked,offer} from './flavors.js';
import {KIND} from './guests.js';
import * as CV from './cover.js';
const {$,SND,G,HK,THREE,renderer,scene,camera,TK,clamp}=K;
const TEST=/[?&]test/.test(location.search);
const ld=(k,d)=>{try{const v=localStorage.getItem('icecream-'+k);return v===null?d:JSON.parse(v);}catch(e){return d;}};
const sv=(k,v)=>{try{localStorage.setItem('icecream-'+k,JSON.stringify(v));return true;}catch(e){return false;}};
const rng=seed=>{let a=(seed>>>0)||1;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};};
const shuffle=(a,r)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};

// ---------- 손님과 주문 ----------
const ANIMALS=['bear','rabbit','cat','puppy','panda','penguin','pig','frog'];
const MENU=['cone','cup','bar','shake','bingsu'],MN={cone:'콘',cup:'컵',bar:'아이스바',shake:'셰이크',bingsu:'빙수'},FN={cone:3,cup:5,bar:4,shake:5};
const TOPS={cone:[6,7,0,3],cup:[4,5,15,2],bar:[8,11,9,10],shake:[12,13,4,14],bingsu:[0,1,2,3]},SYR=[['s0','딸기','straw'],['s1','망고','mango'],['s2','초코','choco']];
const animalOf=lv=>lv<=8?ANIMALS[lv-1]:shuffle(ANIMALS,rng(Math.floor((lv-1)/8)*31+5))[(lv-1)%8];
function menuOf(lv){let last='',a=MENU;for(let b=0;b<=Math.floor((lv-1)/5);b++){if(b){a=shuffle(MENU,rng(b*97+3));if(a[0]===last)a.push(a.shift());}last=a[4];}return a[(lv-1)%5];} // 다섯 손님마다 다섯 메뉴가 한 번씩
function makeOrder(lv){const r=rng(lv*7919+13),type=menuOf(lv),fl=unlocked(lv),fresh=lv>1&&fl.find(k=>FLV[k].lv===lv);
  const o={lv,type,animal:animalOf(lv),top:TOPS[type][Math.floor(r()*4)]};if(lv===1)o.top=3;
  if(type==='bingsu')o.fl=SYR[Math.floor(r()*3)][0];else{o.fl=lv===1?'straw':fresh||fl[Math.floor(r()*fl.length)];o.flavors=offer(FN[type],o.fl,lv,r);}
  if(o.fl==='straw'&&o.top===0)o.top=TOPS[type][3]; // 맛과 장식 그림이 똑같으면 헷갈린다
  return o;}
const flName=o=>o.type==='bingsu'?SYR.find(s=>s[0]===o.fl)[1]:FLV[o.fl].name;

// ---------- 그림 단추: 3D 물건을 작게 찍어 쓴다 ----------
const icons={},IS=new THREE.Scene(),IC=new THREE.PerspectiveCamera(22,1,.1,20);IS.environment=scene.environment;IS.background=new THREE.Color('#ffffff');IS.add(new THREE.HemisphereLight('#ffffff','#ffd9e4',1.2));{const l=new THREE.DirectionalLight('#fff4e6',2.2);l.position.set(-3,5,6);IS.add(l);}
const mango=()=>{const g=new THREE.Group(),b=K.ball(.17,K.mat('#ffab2e',{roughness:.3}),0,0,0,g,1.2,.95,1);b.rotation.z=-.5;K.ball(.06,K.clay('#4fbf67',.45),.12,.17,0,g,1.5,.4,.8);return g;};
function shot(w,h,S,C,draw){ // 큰 화면의 한쪽에 작게 그려서 옮겨 담는다
  const pr=renderer.getPixelRatio(),k=Math.min(1,innerWidth/w,innerHeight/h),vw=w*k,vh=h*k,bg=S.background;renderer.setViewport(0,innerHeight-vh,vw,vh);renderer.setScissorTest(true);renderer.setScissor(0,innerHeight-vh,vw,vh);renderer.render(S,C);
  const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(renderer.domElement,0,0,vw*pr,vh*pr,0,0,w,h);renderer.setScissorTest(false);renderer.setViewport(0,0,innerWidth,innerHeight);renderer.setScissor(0,0,innerWidth,innerHeight);S.background=bg;return c;}
function icon(key,k){if(icons[key])return icons[key];const o=k.make();IS.add(o);const b=new THREE.Box3().setFromObject(o),c=b.getCenter(new THREE.Vector3()),s=b.getSize(new THREE.Vector3()),d=Math.max(s.x,s.y,.2)*(k.stick?1.02:1.3)/2/Math.tan(11*Math.PI/180);IC.position.set(c.x,c.y+d*.35,c.z+d);IC.lookAt(c);IC.updateMatrixWorld();const u=shot(112,112,IS,IC).toDataURL('image/jpeg',.9);IS.remove(o);return icons[key]=u;}
const flIcon=o=>o.type==='bingsu'?(o.fl==='s1'?icon('mango',{make:mango}):icon(SYR.find(s=>s[0]===o.fl)[2],FLV[SYR.find(s=>s[0]===o.fl)[2]])):icon(o.fl,FLV[o.fl]);

// ---------- 화면 바꾸기 ----------
let mode='',O=null,curLv=1,maxLv=1,busy=false,free=false,photo=null;
maxLv=Math.max(1,ld('max',1)|0);curLv=clamp(ld('level',1)|0||1,1,maxLv);SND.setOn(ld('sound',true)!==false);
const show=(id,on)=>{$(id).hidden=!on;};
const cache={},load=n=>cache[n]||(cache[n]=import('./'+n+'.js').then(m=>m.default,e=>{delete cache[n];throw e;}));
const wait=ms=>TEST?Promise.resolve():new Promise(r=>setTimeout(r,ms));
// 화면을 덮고 다음 장면을 준비한 뒤 연다. 오래 걸리면(처음 여는 메뉴이거나 0.3초 넘게 기다리면) 흔들리는 아이스크림을 보여 준다
async function curtain(fn,slow){if(busy)return;busy=true;SND.curtain();await CV.close();let t=0;if(slow)await CV.waiting(true);else if(!TEST)t=setTimeout(()=>CV.waiting(true),300);
  try{await fn();}catch(e){console.error(e);say2('잠시 뒤에 다시 눌러 주세요');title();}
  K.render();clearTimeout(t);if(!TEST)await Promise.race([new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))),wait(400)]);await CV.waiting(false);await CV.reveal();busy=false;}
const say2=t=>K.say(t),opened={};
// 바라는 것 칸은 세로 화면에서 음식을 가리지 않게 얼굴 아래로 간다
function layout(){const l=innerWidth>innerHeight*1.15;SV.WIN.s=clamp(Math.min(innerWidth*.31,innerHeight*.17),84,132);SV.WIN.x=6;SV.WIN.y=l?58:100;const w=$('want');w.classList.toggle('col',!l);w.style.left=l?SV.WIN.x+SV.WIN.s-6+'px':SV.WIN.x+SV.WIN.s/2-28+'px';w.style.top=SV.WIN.y+SV.WIN.s*(l?.46:.97)+'px';}
addEventListener('resize',()=>{layout();if(mode==='title')K.camStep(.016,true);});
const WALL={cone:'#fffaf2',cup:'#fff3f6',bar:'#eef8ff',shake:'#f1fbf4',bingsu:'#f0f7ff'};
function title(){mode='title';K.setWall('#ffffff');O=null;G.want=null;SV.WIN.on=false;SV.resetServe();SV.hide();for(const i of['hud','result','board','want'])show(i,false);show('menu',true);$('order').classList.remove('on');K.openRecipe(front);refresh();$('say').textContent='';$('ok').classList.remove('on');document.body.className='t';}
function refresh(){$('lvText').textContent='손님 '+curLv;$('lvPrev').disabled=curLv<=1;$('lvNext').disabled=curLv>=maxLv;$('soundBtn').textContent=SND.isOn()?'🔊':'🔇';
  const a=animalOf(curLv),b=ANIMALS.filter(k=>k!==a),i=curLv%7;setTrio([a,b[i],b[(i+3)%7]]);}
function order(o){O=o;mode='order';free=!o.lv;document.body.className='';show('menu',false);show('board',false);show('result',false);show('hud',true);show('want',false);SV.resetServe();SV.setGuest(o.animal);SV.WIN.on=false;layout();
  $('lvPill').textContent=free?'내 맘대로':'손님 '+o.lv;$('steps').innerHTML='';
  if(!free){$('oPic').src='img/m-'+o.type+'.webp';$('oTxt').textContent=`${flName(o)} ${MN[o.type]} 주세요!`;const a=flIcon(o),b=icon('t'+o.top,TK[o.top]);$('oF').src=$('wF').src=a;$('oT').src=$('wT').src=b;}
  else{$('oPic').src='img/m-'+o.type+'.webp';$('oTxt').textContent=`맛있는 ${MN[o.type]} 주세요!`;}
  $('order').classList.toggle('free',free);K.openRecipe(front);K.go('order');K.camStep(.016,true);load(o.type).catch(()=>{});}
HK.begin=()=>{if(mode!=='order'||busy)return;mode='open';curtain(async()=>{const r=await load(O.type);$('order').classList.remove('on');play(r);},!opened[O.type]);};
function play(r){mode='play';opened[O.type]=1;K.setWall(WALL[O.type]);HK.menu=O.type;G.want=free?null:{fl:O.fl,top:O.top,flOk:false,topOk:false};SV.toWindow();SV.WIN.on=true;for(const i of['wF','wT'])$(i).parentNode.classList.remove('ok');show('want',!free);layout();K.openRecipe(r,O);}
HK.steps=st=>{if(mode!=='play')return;const o=K.__R().order,i=o.indexOf(st);$('steps').innerHTML=o.map((_,j)=>`<i class="${j<i?'done':j===i?'on':''}"></i>`).join('');if(st==='done')show('want',false);else if(i>0)SV.cheer(true);};
HK.wish=(k,id)=>{if(mode!=='play')return;const w=G.want;if(w&&w[k]===id&&!w[k+'Ok']){w[k+'Ok']=true;$(k==='fl'?'wF':'wT').parentNode.classList.add('ok');SND.chime(7);SV.cheer(true);}else if(k==='top')SV.cheer(false);};
HK.voice=k=>ANIMALS.indexOf(k);
// 다 만든 순간 사진 한 장
const PC=new THREE.PerspectiveCamera(24,.9,.1,60);
function takePhoto(w=270,h=300){const B=K.__R().treat.B,b=K.__R().treat.box,hh=b.y1+.45,t=new THREE.Vector3(B.position.x,B.position.y+hh/2-.02,B.position.z),d=Math.max(hh*1.18,(b.hw*2+.9)/.9)/2/Math.tan(12*Math.PI/180);PC.position.set(t.x,t.y+d*.24,t.z+d);PC.lookAt(t);PC.updateMatrixWorld();return shot(w,h,scene,PC);}
HK.photo=()=>{SND.camera();const f=$('flash');f.classList.remove('on');void f.offsetWidth;f.classList.add('on');photo=takePhoto().toDataURL('image/jpeg',.84);};
HK.finish=()=>{if(mode!=='play')return;mode='result';$('say').textContent='';const al=ld('album',[]);al.unshift({img:photo,m:O.type,lv:O.lv||0});let k=30;while(!sv('album',al.slice(0,k))&&k>1)k=k>6?k-6:k-1;
  let nf=null;if(!free){const pm=maxLv;if(O.lv>=maxLv){maxLv=O.lv+1;sv('max',maxLv);}curLv=Math.min(O.lv+1,maxLv);sv('level',curLv);nf=O.lv+1>pm&&FK.find(k=>FLV[k].lv===O.lv+1);}
  $('newFl').hidden=!nf;if(nf)$('newFl').innerHTML=`<img src="${icon(nf,FLV[nf])}" alt="">새 맛이 생겼어요: ${FLV[nf].name}!`;
  $('resPic').src=photo;$('nextBtn').textContent=free?'또 만들기 ▶':'다음 손님 ▶';show('result',true);SND.chime(5);};

// ---------- 단추 ----------
const tap=(id,f)=>{$(id).onclick=()=>{SND.unlock();SND.pick();f();};};
const start=lv=>curtain(()=>order(makeOrder(lv)));
tap('playBtn',()=>start(curLv));tap('nextBtn',()=>free?curtain(()=>{title();show('board',true);}):start(curLv));
tap('lvPrev',()=>{curLv=Math.max(1,curLv-1);sv('level',curLv);refresh();});tap('lvNext',()=>{curLv=Math.min(maxLv,curLv+1);sv('level',curLv);refresh();});
tap('homeBtn',()=>curtain(title));tap('resHome',()=>curtain(title));
tap('helpBtn',()=>show('helpBox',true));tap('helpOk',()=>show('helpBox',false));
$('soundBtn').onclick=()=>{SND.setOn(!SND.isOn());sv('sound',SND.isOn());SND.unlock();refresh();if(SND.isOn())SND.pick();};
$('reloadBtn').onclick=()=>{location.replace(location.pathname+'?r='+Date.now());};
tap('boardBtn',()=>show('board',true));tap('boardOk',()=>show('board',false));
document.querySelectorAll('#board [data-m]').forEach(b=>b.onclick=()=>{SND.unlock();SND.pick();const m=b.dataset.m,al=unlocked(Math.max(maxLv,4)),r=Math.random;curtain(()=>order({lv:0,type:m,animal:ANIMALS[r()*8|0],fl:null,top:null,flavors:FN[m]?shuffle(al,r).slice(0,FN[m]):null}));});
tap('albumBtn',async()=>{const al=ld('album',[]),g=$('albumGrid');g.innerHTML='';if(!al.length)g.innerHTML='<div class="empty">아직 없어요. 손님에게 만들어 주세요!</div>';show('album',true);
  const old=al.some(r=>!r.img)?await import('./album2d.js').catch(()=>null):null;for(const r of al){if(r.img){const i=new Image();i.src=r.img;i.alt='';g.appendChild(i);}else if(old){const c=document.createElement('canvas');g.appendChild(c);old.draw(c,r);}}});
tap('albumOk',()=>show('album',false));

// ---------- 시작 ----------
K.setTick(dt=>{if(SV.WIN.on)SV.windowStep(dt);});
layout();title();K.render();CV.waiting(false).then(CV.reveal);
if(!TEST){K.run(true);setTimeout(async()=>{for(const m of MENU)try{await load(m);await wait(500);}catch(e){}},1500);}
window.__g={CV,start,order,makeOrder,load,play,takePhoto,icon,title,HK,SV,get O(){return O;},get mode(){return mode;},open:async(m,o)=>{const r=await load(m);order(Object.assign({lv:3,type:m,animal:'bear',top:TOPS[m][1],fl:m==='bingsu'?'s1':'straw'},m==='bingsu'?{}:{flavors:offer(FN[m],'straw',9,rng(3))},o||{}));mode='open';play(r);return m;}};
window.__ready=1;
