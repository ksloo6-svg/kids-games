/* 그리기 도구: 화면 맞추기, 그림 읽기, 반짝이, 직소 조각 자르기 */
import {W,H} from './puzzle.js?v=8';
import {BOARD} from './themes.js?v=8';
export const cv=document.getElementById('cv'),g=cv.getContext('2d');
export const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
export const v={w:1,h:1,sc:1,ox:0,oy:0,dpr:1};
const SHARP=[2,1.5,1.15];let level=0;
function size(){v.dpr=Math.min(SHARP[level],window.devicePixelRatio||1);v.w=innerWidth;v.h=innerHeight;cv.width=Math.round(v.w*v.dpr);cv.height=Math.round(v.h*v.dpr);
  v.sc=Math.min(v.w/W,v.h/H);v.ox=(v.w-W*v.sc)/2;v.oy=(v.h-H*v.sc)/2;}   // 1600×900을 가운데에 맞추고, 배경은 끝까지 채운다
addEventListener('resize',size);size();
/* 화면이 뚝뚝 끊기면 선명도를 한 단계 낮춘다. 낮춰도 빨라지지 않으면(저전력 모드처럼 폰이 스스로 1초 30번으로 묶은 때) 되돌리고 그만둔다 */
const pace={n:0,sum:0,slow:0,before:0,stop:false};
export const speed={fps:60,get level(){return level;}};
export function watch(ms){
  if(ms>250){pace.n=pace.sum=0;return;}pace.n++;pace.sum+=ms;if(pace.sum<1500)return;
  const avg=pace.sum/pace.n;pace.n=pace.sum=0;speed.fps=Math.round(1000/avg);if(pace.stop)return;
  if(pace.before){if(avg>pace.before*.88){level--;size();pace.stop=true;}pace.before=0;pace.slow=0;return;}
  pace.slow=avg>21?pace.slow+1:0;
  if(pace.slow>=2&&level<SHARP.length-1&&(window.devicePixelRatio||1)>SHARP[level+1]){pace.before=avg;level++;size();}
}
export const toGame=e=>({x:(e.clientX-v.ox)/v.sc,y:(e.clientY-v.oy)/v.sc});

const img={};
// 그림이 다 오고 풀리기까지 끝나야 ok. 그 전에도 크기(naturalWidth)가 나오고 사파리는 complete까지 참이라, 그걸 믿고 조각을 만들면 까맣거나 빈 채로 굳는다
export function need(names){return Promise.all(names.map(n=>{if(!img[n]){const i=img[n]=new Image();
  i.done=new Promise(end=>{i.onload=()=>i.decode().catch(()=>{}).then(()=>{i.ok=true;end();});i.onerror=end;});i.src=`img/${n}.webp`;}return img[n].done;}));}
export const pic=n=>img[n]&&img[n].ok?img[n]:null;
// size는 긴 쪽 길이
export function sprite(n,x,y,size,rot=0,sx=1,sy=1){const i=pic(n);if(!i)return;const k=size/Math.max(i.naturalWidth,i.naturalHeight),w=i.naturalWidth*k,h=i.naturalHeight*k;
  g.save();g.translate(x,y);g.rotate(rot);g.scale(sx,sy);g.drawImage(i,-w/2,-h/2,w,h);g.restore();}
export function shadow(c,b,y){g.shadowColor=c;g.shadowBlur=b*v.sc*v.dpr;g.shadowOffsetY=y*v.sc*v.dpr;}
// 그림자를 미리 만들어 둔다. 매 장면마다 흐리게 그리면 아이폰에서 화면이 끊긴다. draw는 가운데가 (0,0)
const casts={};let nCast=0;
export function cast(key,w,h,b,dy,a,draw){
  let c=casts[key];
  if(!c){
    if(++nCast>70){for(const k in casts){casts[k].c.width=casts[k].c.height=0;delete casts[k];}nCast=1;}
    const z=Math.min(1,170/Math.max(w,h)),m=b*1.7,k=document.createElement('canvas');k.width=Math.ceil((w+2*m)*z);k.height=Math.ceil((h+2*m)*z);const q=k.getContext('2d'),far=k.width+50;
    q.shadowColor='#06284f';q.shadowBlur=b*z;q.shadowOffsetX=far;q.translate((m+w/2)*z-far,(m+h/2)*z);q.scale(z,z);draw(q);c=casts[key]={c:k,m};
  }
  g.save();g.globalAlpha*=a;g.drawImage(c.c,-w/2-c.m,-h/2-c.m+dy,w+2*c.m,h+2*c.m);g.restore();
}
export function castSprite(n,x,y,size,rot,b,dy,a,sx=1){const i=pic(n);if(!i)return;const k=300/Math.max(i.naturalWidth,i.naturalHeight),w=i.naturalWidth*k,h=i.naturalHeight*k,s=size/300;
  g.save();g.translate(x,y);g.rotate(rot);g.scale(s*sx,s);cast(n,w,h,b/s,dy/s,a,q=>q.drawImage(i,-w/2,-h/2,w,h));g.restore();}
export function backdrop(n,color){
  g.setTransform(v.dpr,0,0,v.dpr,0,0);const b=pic(n);
  if(b){const k=Math.max(v.w/b.naturalWidth,v.h/b.naturalHeight),w=b.naturalWidth*k,h=b.naturalHeight*k;g.drawImage(b,(v.w-w)/2,v.h-h,w,h);}else{g.fillStyle=color;g.fillRect(0,0,v.w,v.h);}
  g.translate(v.ox,v.oy);g.scale(v.sc,v.sc);
}
// 조각이 들어갈 자리: 그림과 같은 모양의 진한 그림자에 흰 테두리
const holes={};
export function hole(n,shade){
  const key=n+shade;if(holes[key])return holes[key];const i=pic(n);if(!i)return null;const p=14;
  const make=c=>{const k=document.createElement('canvas');k.width=i.naturalWidth+2*p;k.height=i.naturalHeight+2*p;const q=k.getContext('2d');q.drawImage(i,p,p);q.globalCompositeOperation='source-in';q.fillStyle=c;q.fillRect(0,0,k.width,k.height);return k;};
  const line=make('#ffffff'),dark=make(shade),o=document.createElement('canvas');o.width=line.width;o.height=line.height;const q=o.getContext('2d');
  for(let a=0;a<24;a++)q.drawImage(line,Math.cos(a*Math.PI/12)*9,Math.sin(a*Math.PI/12)*9);q.drawImage(dark,0,0);
  return holes[key]={c:o,long:Math.max(i.naturalWidth,i.naturalHeight)};
}
export function drawHole(n,shade,x,y,size){const h=hole(n,shade);if(!h)return;const k=size/h.long,w=h.c.width*k,t=h.c.height*k;g.drawImage(h.c,x-w/2,y-t/2,w,t);}

// ---------- 직소 ----------
// 조각 테두리. 가운데가 (0,0). 볼록·오목은 이웃끼리 반대
function outline(q,d,c,r){
  const w=BOARD.w/d.cols,h=BOARD.h/d.rows,k=Math.min(w,h)*.2,sign=(a,b)=>(a*7+b*5)%2?1:-1;
  const side=(x0,y0,x1,y1,s)=>{ // s: 0 곧은 변, 1 바깥으로, -1 안으로
    if(!s){q.lineTo(x1,y1);return;}
    const L=Math.hypot(x1-x0,y1-y0),ux=(x1-x0)/L,uy=(y1-y0)/L,nx=uy*s,ny=-ux*s,P=(a,b)=>[x0+ux*(L/2+a*k)+nx*b*k,y0+uy*(L/2+a*k)+ny*b*k];
    q.lineTo(...P(-.42,0));q.bezierCurveTo(...P(-.25,.25),...P(-.75,.35),...P(-.62,.85));q.bezierCurveTo(...P(-.5,1.35),...P(.5,1.35),...P(.62,.85));q.bezierCurveTo(...P(.75,.35),...P(.25,.25),...P(.42,0));q.lineTo(x1,y1);};
  const a=-w/2,b=-h/2;q.beginPath();q.moveTo(a,b);
  side(a,b,a+w,b,r?-sign(c,r+9):0);side(a+w,b,a+w,b+h,c<d.cols-1?sign(c+4,r):0);
  side(a+w,b+h,a,b+h,r<d.rows-1?sign(c,r+10):0);side(a,b+h,a,b,c?-sign(c+3,r):0);q.closePath();
}
const cuts={};
export function jigPiece(d,p){
  const key=d.key+p.id;if(cuts[key])return cuts[key];const i=pic(d.pic);if(!i)return null;
  const w=BOARD.w/d.cols,h=BOARD.h/d.rows,m=Math.min(w,h)*.3,z=1.5,c=document.createElement('canvas');c.width=(w+2*m)*z;c.height=(h+2*m)*z;const q=c.getContext('2d');
  q.scale(z,z);q.translate(m+w/2,m+h/2);q.save();outline(q,d,p.c,p.r);q.clip();
  q.drawImage(i,-(p.c+.5)*w,-(p.r+.5)*h,BOARD.w,BOARD.h);
  q.lineWidth=12;q.strokeStyle='rgba(255,255,255,.55)';q.stroke();q.restore();
  outline(q,d,p.c,p.r);q.lineWidth=4;q.strokeStyle='#fff';q.lineJoin='round';q.stroke();
  return cuts[key]={c,w:w+2*m,h:h+2*m};
}
export function drawJig(d,p,x,y,k=1,rot=0){const j=jigPiece(d,p);if(!j)return;g.save();g.translate(x,y);g.rotate(rot);g.scale(k,k);g.drawImage(j.c,-j.w/2,-j.h/2,j.w,j.h);g.restore();}
export function board(q,d,lines=true){ // 판: 흐린 완성 그림 위에 조각 자리 선
  const {x,y,w,h}=BOARD,i=pic(d.pic);q.save();q.fillStyle='#fff';q.beginPath();q.roundRect(x-18,y-18,w+36,h+36,34);q.fill();q.shadowColor='transparent';
  q.beginPath();q.roundRect(x,y,w,h,18);q.clip();if(i){q.globalAlpha=lines?.3:1;q.drawImage(i,x,y,w,h);q.globalAlpha=1;}q.restore();
  if(lines)for(const p of d.pieces){q.save();q.translate(p.x,p.y);outline(q,d,p.c,p.r);q.lineWidth=5;q.setLineDash([14,12]);q.strokeStyle='rgba(23,64,107,.35)';q.stroke();q.restore();}
}
// ---------- 큰 동물 자르기 ----------
const parts={};
// 만들어 둔 그림은 지금 것만 남긴다: 아이폰은 캔버스 메모리가 모자라면 그림이 까맣게 나온다
const owner=new Map();
function keep(store,who){if(owner.get(store)===who)return;owner.set(store,who);for(const k in store){for(const c of store[k].getContext?[store[k]]:[store[k].plain,store[k].edge,store[k].glow])c.width=c.height=0;delete store[k];}}
function layer(w,h,z,f){const c=document.createElement('canvas');c.width=Math.ceil(w*z);c.height=Math.ceil(h*z);const q=c.getContext('2d');q.scale(z,z);f(q);return c;}
const tint=(q,c,w,h)=>{q.globalCompositeOperation='source-in';q.fillStyle=c;q.fillRect(0,0,w,h);q.globalCompositeOperation='source-over';};
// 조각 하나: plain(맞춘 뒤, 이음매 없이), edge(들고 다닐 때, 흰 테두리), glow(들어갈 자리 표시)
export function cutPiece(d,p){
  keep(parts,d.key);
  const key=d.key+p.id;if(parts[key])return parts[key];const i=pic(d.pic);if(!i)return null;
  const m=14,w=p.w+2*m,h=p.h+2*m,z=1.4,B=d.box,ox=m+p.w/2-p.cx*B.w,oy=m+p.h/2-p.cy*B.h;
  const plain=layer(w,h,z,q=>{q.beginPath();p.poly.forEach(([u,t])=>q.lineTo(ox+u*B.w,oy+t*B.h));q.closePath();q.fill();q.lineWidth=2;q.stroke();q.globalCompositeOperation='source-in';q.drawImage(i,ox,oy,B.w,B.h);});
  const white=layer(w,h,z,q=>{q.drawImage(plain,0,0,w,h);tint(q,'#fff',w,h);}),glow=layer(w,h,z,q=>{q.drawImage(plain,0,0,w,h);tint(q,'#fff27a',w,h);});
  const edge=layer(w,h,z,q=>{for(let a=0;a<20;a++)q.drawImage(white,Math.cos(a*Math.PI/10)*5,Math.sin(a*Math.PI/10)*5,w,h);q.drawImage(plain,0,0,w,h);});
  return parts[key]={plain,edge,glow,w,h};
}
export function drawCut(d,p,how,x,y,k=1,rot=0){const c=cutPiece(d,p);if(!c)return;g.save();g.translate(x,y);g.rotate(rot);g.scale(k,k);g.drawImage(c[how],-c.w/2,-c.h/2,c.w,c.h);g.restore();}
// 가운데 회색 그림자와 둘레의 빛
export function drawShade(d,color){
  keep(parts,d.key);
  const key=d.key+'shade',B=d.box,m=60,w=B.w+2*m,h=B.h+2*m;
  if(!parts[key]){const i=pic(d.pic);if(!i)return;const s=layer(w,h,1.2,q=>{q.drawImage(i,m,m,B.w,B.h);tint(q,color,w,h);});
    parts[key]=layer(w,h,1.2,q=>{q.shadowColor='#fffbd0';for(const b of [46,26,10]){q.shadowBlur=b*1.2;q.drawImage(s,0,0,w,h);}q.shadowColor='transparent';q.drawImage(s,0,0,w,h);});}
  g.drawImage(parts[key],B.x-m,B.y-m,w,h);
}

// 고르는 화면의 카드 그림
const cards={};
export function card(d,done){
  keep(cards,d.theme.id);
  const key=d.key+done;if(cards[key])return cards[key];
  if(![d.theme.bg,...(d.pic?[d.pic]:d.pieces.map(p=>p.id))].every(pic))return null;
  const z=d.kind==='cut'?2.6:1.6,w=400,h=265,c=document.createElement('canvas');c.width=w*z;c.height=h*z;const q=c.getContext('2d');q.scale(z,z);
  q.fillStyle='#fff';q.beginPath();q.roundRect(0,0,w,h,40);q.fill();q.beginPath();q.roundRect(14,14,w-28,h-28,28);q.clip();
  if(d.kind==='jig'){
    const k=(w-28)/BOARD.w;q.translate(14,(h-BOARD.h*k)/2);q.scale(k,k);q.translate(-BOARD.x,-BOARD.y);q.globalAlpha=done?1:.55;q.drawImage(pic(d.pic),BOARD.x,BOARD.y,BOARD.w,BOARD.h);q.globalAlpha=1;
    for(const p of d.pieces){q.save();q.translate(p.x,p.y);outline(q,d,p.c,p.r);q.lineWidth=done?7:12;q.strokeStyle=done?'rgba(255,255,255,.6)':'#fff';q.stroke();q.restore();}
  }else{
    const b=pic(d.theme.bg),bk=Math.max((w-28)/b.naturalWidth,(h-28)/b.naturalHeight);q.drawImage(b,(w-b.naturalWidth*bk)/2,h-14-b.naturalHeight*bk,b.naturalWidth*bk,b.naturalHeight*bk);
    if(d.kind==='cut'){                     // 큰 동물: 맞추기 전에는 회색 그림자, 맞춘 뒤에는 제 색
      const i=pic(d.pic),k=218/Math.max(i.naturalHeight,i.naturalWidth*.7),iw=i.naturalWidth*k,ih=i.naturalHeight*k,s=done?i:layer(iw,ih,z,q=>{q.drawImage(i,0,0,iw,ih);tint(q,d.theme.shade,iw,ih);});
      if(!done){q.shadowColor='#fffbd0';q.shadowBlur=26*z;q.drawImage(s,(w-iw)/2,(h-ih)/2,iw,ih);}q.drawImage(s,(w-iw)/2,(h-ih)/2,iw,ih);q.shadowColor='transparent';return cards[key]=c;
    }
    const n=d.pieces.length,s=n>3?104:142,at=n>3?[[78,82],[200,82],[322,82],[139,182],[261,182]]:[[200,82],[112,178],[288,178]];
    d.pieces.forEach((p,i)=>{const o=done?{c:pic(p.id),long:0}:hole(p.id,d.theme.shade),cw=o.c.naturalWidth||o.c.width,ch=o.c.naturalHeight||o.c.height,k=s/Math.max(cw,ch);q.globalAlpha=done?1:.8;q.drawImage(o.c,at[i][0]-cw*k/2,at[i][1]-ch*k/2,cw*k,ch*k);});
  }
  return cards[key]=c;
}

// ---------- 반짝이와 떠다니는 것 ----------
export function star4(x,y,r,a){g.save();g.translate(x,y);g.rotate(a);g.beginPath();for(let i=0;i<8;i++){const q=i%2?r*.34:r;g.lineTo(Math.cos(i*Math.PI/4)*q,Math.sin(i*Math.PI/4)*q);}g.fill();g.restore();}
export function star5(x,y,r,a=0){g.save();g.translate(x,y);g.rotate(a);g.beginPath();for(let i=0;i<10;i++){const q=i%2?r*.52:r,b=-Math.PI/2+i*Math.PI/5;g.lineTo(Math.cos(b)*q,Math.sin(b)*q);}g.closePath();g.lineJoin='round';g.fillStyle='#ffd23f';g.strokeStyle='#fff';g.lineWidth=r*.3;g.stroke();g.fill();g.restore();}
const COL=['#ffd23f','#ff6f91','#7ed957','#ffffff','#ffa13f','#b48bff'],bits=[];
export function burst(x,y,n,c){if(still)n=Math.min(n,6);for(let i=0;i<n;i++){const a=Math.random()*7,s=180+Math.random()*460;bits.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-140,r:7+Math.random()*13,c:c||COL[i%COL.length],t:0,l:.7+Math.random()*.6,s:Math.random()*6});}}
export function drawBits(dt){for(let i=bits.length-1;i>=0;i--){const p=bits[i];p.t+=dt;if(p.t>p.l){bits.splice(i,1);continue;}p.vy+=520*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;g.globalAlpha=1-p.t/p.l;g.fillStyle=p.c;star4(p.x,p.y,p.r*1.6,p.s+p.t*5);}g.globalAlpha=1;}
const motes=Array.from({length:18},()=>({x:Math.random()*W,y:Math.random()*H,r:6+Math.random()*20,v:22+Math.random()*46,p:Math.random()*7}));
export function air(kind,t,dt){
  if(kind==='bubble'){
    g.save();g.globalAlpha=.1;g.fillStyle='#fff';for(let i=0;i<4;i++){const x=180+i*420+Math.sin(t*.25+i)*60;g.beginPath();g.moveTo(x,-300);g.lineTo(x+110,-300);g.lineTo(x-90,H);g.lineTo(x-330,H);g.fill();}g.restore();
    for(const u of motes){u.y-=u.v*dt;if(u.y<-40){u.y=H+40;u.x=Math.random()*W;}const x=u.x+Math.sin(t+u.p)*14;g.globalAlpha=.5;g.lineWidth=3;g.strokeStyle='#fff';g.beginPath();g.arc(x,u.y,u.r,0,7);g.stroke();g.globalAlpha=.7;g.fillStyle='#fff';g.beginPath();g.arc(x-u.r*.35,u.y-u.r*.35,u.r*.2,0,7);g.fill();}
  }else if(kind==='star'){  // 별: 제자리에서 반짝이며 아주 천천히 흐른다
    for(const u of motes){u.x+=u.v*.12*dt;if(u.x>W+20)u.x=-20;g.globalAlpha=.25+.6*Math.abs(Math.sin(t*.9+u.p));g.fillStyle=['#fff6c8','#ffffff','#bfe6ff'][u.r%3|0];star4(u.x,u.y*.62,u.r*.62,u.p*.2);}
  }else for(const u of motes){  // 눈, 나뭇잎, 꽃가루: 위에서 아래로
    u.y+=u.v*(kind==='snow'?1.5:.9)*dt;if(u.y>H+40){u.y=-40;u.x=Math.random()*W;}const x=u.x+Math.sin(t*.8+u.p)*40;
    g.globalAlpha=.8;g.fillStyle=kind==='snow'?'#fff':kind==='leaf'?['#7ed957','#ffd23f','#4cb86a'][u.r%3|0]:['#ffb36b','#ffe08a','#ff8f6b'][u.r%3|0];
    g.save();g.translate(x,u.y);g.rotate(t*.9+u.p);g.beginPath();kind==='snow'?g.arc(0,0,u.r*.45,0,7):g.ellipse(0,0,u.r*.75,u.r*.36,0,0,7);g.fill();g.restore();
  }
  g.globalAlpha=1;
}
