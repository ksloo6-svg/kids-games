// 예전 2D 앨범 그림. 2026-12-28 전에 만든 기록(그림이 아니라 모양 값으로 저장됨)을 그대로 보여 줄 때만 읽는다
function rng(seed){let a=(seed>>>0)||1;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
const PI=Math.PI;let X=null;const G=null;
function withCtx(c,fn){const o=X;X=c;try{fn();}finally{X=o;}}
function hx(c){c=c.slice(1);if(c.length===3)c=c.replace(/./g,m=>m+m);const n=parseInt(c,16);return[n>>16&255,n>>8&255,n&255];}
function mix(a,b,t){const A=hx(a),B=hx(b);return'#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('');}
const lt=(c,t)=>mix(c,'#ffffff',t),dk=(c,t)=>mix(c,'#3a1e14',t);
const OUT='#6b4030';
function lg(x0,y0,x1,y1,...cs){const g=X.createLinearGradient(x0,y0,x1,y1);cs.forEach((c,i)=>g.addColorStop(i/(cs.length-1),c));return g;}
function rgr(x,y,r,...cs){const g=X.createRadialGradient(x,y,0,x,y,Math.max(1,r));cs.forEach((c,i)=>g.addColorStop(i/(cs.length-1),c));return g;}
function rrp(x,y,w,h,r){r=Math.max(0,Math.min(r,w/2,h/2));X.beginPath();X.moveTo(x+r,y);X.arcTo(x+w,y,x+w,y+h,r);X.arcTo(x+w,y+h,x,y+h,r);X.arcTo(x,y+h,x,y,r);X.arcTo(x,y,x+w,y,r);X.closePath();}
function ell(x,y,rx,ry,rot=0){X.beginPath();X.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),rot,0,PI*2);}
function fs(fill,lw=2.6,stroke=OUT){if(fill){X.fillStyle=fill;X.fill();}if(lw){X.lineWidth=lw;X.strokeStyle=stroke;X.lineJoin='round';X.lineCap='round';X.stroke();}}
function stroke(col,lw){X.lineWidth=lw;X.strokeStyle=col;X.lineCap='round';X.lineJoin='round';X.stroke();}
function shadow(x,y,rx,ry,a=.22){X.save();X.translate(x,y);X.scale(1,ry/rx);X.fillStyle=rgr(0,0,rx,`rgba(110,40,60,${a})`,`rgba(110,40,60,${a*.45})`,'rgba(110,40,60,0)');X.beginPath();X.arc(0,0,rx,0,PI*2);X.fill();X.restore();}
function spark(x,y,r,a=1,col='#fff'){if(a<=0)return;X.save();X.globalAlpha*=a;X.translate(x,y);X.fillStyle=col;X.beginPath();for(let i=0;i<4;i++){const an=i*PI/2;X.lineTo(Math.cos(an)*r,Math.sin(an)*r);X.lineTo(Math.cos(an+PI/4)*r*.26,Math.sin(an+PI/4)*r*.26);}X.closePath();X.fill();X.restore();}
function gloss(x,y,rx,ry,rot=-.5,a=.6){X.save();X.globalAlpha*=a;X.fillStyle='#fff';ell(x,y,rx,ry,rot);X.fill();X.restore();}
function heartPath(x,y,r){X.beginPath();X.moveTo(x,y+r*.9);X.bezierCurveTo(x-r*1.4,y-r*.1,x-r*.75,y-r*1.15,x,y-r*.45);X.bezierCurveTo(x+r*.75,y-r*1.15,x+r*1.4,y-r*.1,x,y+r*.9);X.closePath();}
function starPath(x,y,r,ri=.48,n=5,rot=-PI/2){X.beginPath();for(let i=0;i<n*2;i++){const rr=i%2?r*ri:r,a=rot+i*PI/n;X.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr);}X.closePath();}
const FL={
  straw:{n:'딸기',c:'#ff92b6',bits:'#e8466a',lv:1},
  choco:{n:'초코',c:'#a0684a',bits:'#4e2a1c',lv:1},
  vanilla:{n:'바닐라',c:'#fff1c2',bits:'#a98457',lv:1},
  banana:{n:'바나나',c:'#ffe36a',bits:null,lv:2},
  mint:{n:'민트',c:'#93e6cd',bits:'#4b2b1e',lv:3},
  blue:{n:'블루베리',c:'#a88deb',bits:'#5a36a8',lv:5},
  melon:{n:'메론',c:'#b7ea80',bits:null,lv:7},
  orange:{n:'오렌지',c:'#ffb358',bits:null,lv:9},
};
const SAUCES={choco:'#6a3820',straw:'#ff4a7a',caramel:'#eb9a3a'};
const R=46;
function scoopCenters(t){const a=[];const base=t.type==='cone'?-R*.42:-R*.02;for(let i=0;i<t.scoops;i++)a.push([i===0?0:(i%2?3:-3),base-i*R*1.2]);return a;}
function treatBox(t){
  if(t.type==='cone'||t.type==='cup'){const n=Math.max(1,t.scoops);let top=(t.type==='cone'?-R*.42:-R*.02)-(n-1)*R*1.2-R*1.05;if(t.whip)top-=40;if(t.deco&&t.deco.length)top-=16;return{top,bottom:t.type==='cone'?134:86,hw:70};}
  if(t.type==='pop')return{top:-178,bottom:58,hw:60};
  return{top:t.whip?-118:-112,bottom:176,hw:62};
}
function treatTopPoint(t){
  if(t.type==='cone'||t.type==='cup'){const cs=scoopCenters(t),c=cs[cs.length-1]||[0,-R];return[c[0],c[1]-R*.92-(t.whip?40:0)];}
  if(t.type==='pop')return[0,-168];
  return[-8,t.whip?-48:-6];
}
function anchorPts(t){
  const p=[];
  if(t.type==='cone'||t.type==='cup'){
    const cs=scoopCenters(t);
    cs.forEach(([x,y],i)=>{for(let a=-165;a<=-15;a+=15){if(i<cs.length-1&&a>-150&&a<-30)continue;const r=a*PI/180;p.push([x+Math.cos(r)*R*.8,y+Math.sin(r)*R*.75]);}});
    if(t.whip){const[tx,ty]=treatTopPoint(t);p.push([tx,ty+6],[tx-18,ty+24],[tx+18,ty+24]);}
  }else if(t.type==='pop'){for(let y=-150;y<=-40;y+=22)for(let x=-24;x<=24;x+=16)p.push([x,y]);}
  else{for(let x=-36;x<=36;x+=12)p.push([x,t.whip?-26:-4]);if(t.whip)p.push([0,-48],[-14,-38],[14,-38]);}
  return p;
}

// ---------- drawing: treats ----------
function scoopPath(x,y,r){
  X.beginPath();X.moveTo(x-r*1.04,y+r*.26);
  X.bezierCurveTo(x-r*1.16,y-r*.92,x-r*.5,y-r*1.06,x,y-r*1.03);
  X.bezierCurveTo(x+r*.5,y-r*1.06,x+r*1.16,y-r*.92,x+r*1.04,y+r*.26);
  const n=6,w=r*2.08/n;
  for(let i=0;i<n;i++){const x1=x+r*1.04-(i+1)*w;X.quadraticCurveTo(x1+w/2,y+r*(i%2?.58:.66),x1,y+r*.26);}
  X.closePath();
}
function wave(px,py,s){X.beginPath();X.moveTo(px-s,py);X.quadraticCurveTo(px-s/2,py-s*.5,px,py);X.quadraticCurveTo(px+s/2,py+s*.5,px+s,py);}
function drawScoop(x,y,r,flavor,seed,sauce){
  const f=FL[flavor]||FL.vanilla,c=f.c;
  X.save();X.shadowColor='rgba(110,40,60,.18)';X.shadowBlur=8;X.shadowOffsetY=4;
  scoopPath(x,y,r);X.fillStyle=c;X.fill();X.restore();
  scoopPath(x,y,r);
  X.fillStyle=(()=>{const g=X.createRadialGradient(x-r*.35,y-r*.5,r*.05,x,y,r*1.35);g.addColorStop(0,lt(c,.55));g.addColorStop(.5,c);g.addColorStop(1,dk(c,.22));return g;})();X.fill();
  X.save();scoopPath(x,y,r);X.clip();
  const rr=rng(seed*97+3);
  for(let i=0;i<5;i++){const px=x+(rr()-.5)*r*1.3,py=y+(rr()-.6)*r*1.1;X.globalAlpha=.5;wave(px,py+2,r*.2);stroke(dk(c,.15),2);X.globalAlpha=.7;wave(px,py,r*.2);stroke(lt(c,.55),2.2);}
  X.globalAlpha=1;
  if(f.bits){for(let i=0;i<9;i++){const a=rr()*PI*2,d=Math.sqrt(rr())*r*.8,px=x+Math.cos(a)*d,py=y+Math.sin(a)*d*.8;X.fillStyle=f.bits;ell(px,py,r*.06,r*.045,rr()*3);X.fill();}}
  // bottom skirt shade
  X.fillStyle=dk(c,.12);X.globalAlpha=.35;ell(x,y+r*.52,r*1.1,r*.18);X.fill();X.globalAlpha=1;
  if(sauce){dripBand(x-r*1.3,x+r*1.3,y-r*1.2,y-r*.28,SAUCES[sauce],seed+11,r*.55);}
  X.restore();
  scoopPath(x,y,r);fs(null,2.6);
  gloss(x-r*.42,y-r*.6,r*.24,r*.12,-.6,.7);
  X.fillStyle='#fff';X.globalAlpha=.8;ell(x-r*.12,y-r*.78,r*.06,r*.05);X.fill();X.globalAlpha=1;
}
function dripBand(x0,x1,yt,yb,col,seed,maxL){
  const r=rng(seed);const n=7,step=(x1-x0)/n;
  X.beginPath();X.moveTo(x0,yt);X.lineTo(x1,yt);X.lineTo(x1,yb);
  for(let i=0;i<n;i++){const xm=x1-step*(i+.5),dw=step*.62;const Lh=r()<.6?maxL*(.35+r()*.65):maxL*.08;
    X.lineTo(xm+dw/2,yb);X.lineTo(xm+dw/2,yb+Lh);X.arc(xm,yb+Lh,dw/2,0,PI,false);X.lineTo(xm-dw/2,yb);}
  X.lineTo(x0,yb);X.closePath();
  X.fillStyle=lg(0,yt,0,yb+maxL,lt(col,.25),col,dk(col,.15));X.fill();
  X.lineWidth=1.6;X.strokeStyle=dk(col,.35);X.stroke();
  X.fillStyle='rgba(255,255,255,.5)';for(let i=0;i<3;i++){const xm=x0+step*(1.3+i*2.1);ell(xm,yt+(yb-yt)*.75,step*.25,2.4,-.2);X.fill();}
}
function drawCone(x,y){
  const w=44,h=134;
  const path=()=>{X.beginPath();X.moveTo(x-w,y);X.lineTo(x-5,y+h-5);X.quadraticCurveTo(x,y+h+4,x+5,y+h-5);X.lineTo(x+w,y);X.closePath();};
  path();X.fillStyle=lg(x-w,0,x+w,0,'#d5843a','#f8c983','#f2b464','#c8772e');X.fill();
  X.save();path();X.clip();X.strokeStyle='rgba(170,96,34,.7)';X.lineWidth=2.4;
  for(let i=-10;i<10;i++){X.beginPath();X.moveTo(x+i*17-70,y);X.lineTo(x+i*17+70,y+h+10);X.stroke();X.beginPath();X.moveTo(x+i*17+70,y);X.lineTo(x+i*17-70,y+h+10);X.stroke();}
  X.fillStyle='rgba(255,255,255,.22)';X.beginPath();X.moveTo(x-w*.55,y);X.lineTo(x-w*.35,y);X.lineTo(x-4,y+h*.8);X.closePath();X.fill();
  X.fillStyle='rgba(120,60,20,.18)';X.beginPath();X.moveTo(x+w*.4,y);X.lineTo(x+w,y);X.lineTo(x+3,y+h);X.closePath();X.fill();
  X.restore();path();fs(null,2.6);
  rrp(x-w-6,y-8,2*w+12,19,9.5);fs(lg(0,y-8,0,y+11,'#fcd79c','#efae5c','#d98e3e'),2.6);
  X.strokeStyle='rgba(170,96,34,.55)';X.lineWidth=1.6;for(let i=-4;i<=4;i++){X.beginPath();X.moveTo(x+i*11-4,y-6);X.lineTo(x+i*11+4,y+9);X.stroke();}
}
function cupPath(x,y){X.beginPath();X.moveTo(x-64,y);X.lineTo(x-48,y+80);X.quadraticCurveTo(x-46,y+86,x-40,y+86);X.lineTo(x+40,y+86);X.quadraticCurveTo(x+46,y+86,x+48,y+80);X.lineTo(x+64,y);X.closePath();}
function drawCupBack(x,y){ell(x,y+2,62,13);fs(lg(0,y-10,0,y+14,'#c9708f','#f0a6bf'),2.2);}
function drawCupFront(x,y){
  cupPath(x,y);X.fillStyle=lg(x-64,0,x+64,0,'#ff8fb4','#ffc0d4','#ffadc7','#f17ba3');X.fill();
  X.save();cupPath(x,y);X.clip();X.fillStyle='rgba(255,255,255,.55)';for(let i=-3;i<=3;i++){X.beginPath();X.moveTo(x+i*20-7,y);X.lineTo(x+i*15-5,y+90);X.lineTo(x+i*15+5,y+90);X.lineTo(x+i*20+7,y);X.closePath();X.fill();}
  X.fillStyle='rgba(120,30,60,.12)';X.fillRect(x+30,y,40,90);X.restore();cupPath(x,y);fs(null,2.6);
  rrp(x-68,y-6,136,16,8);fs(lg(0,y-6,0,y+10,'#ffffff','#ffd7e4','#f5aac3'),2.6);
}
function popPath(x,y,w=86,h=160){const r=w/2;X.beginPath();X.moveTo(x-r,y-10);X.lineTo(x-r,y-h+r);X.arc(x,y-h+r,r,PI,0,false);X.lineTo(x+r,y-10);X.quadraticCurveTo(x+r,y,x+r-10,y);X.lineTo(x-r+10,y);X.quadraticCurveTo(x-r,y,x-r,y-10);X.closePath();}
function drawStick(x,y){rrp(x-9,y-14,18,72,9);fs(lg(x-9,0,x+9,0,'#f6dcab','#e9c086','#d1a061'),2.4);X.strokeStyle='rgba(150,100,50,.3)';X.lineWidth=1.2;X.beginPath();X.moveTo(x-2,y+10);X.lineTo(x-2,y+46);X.stroke();}
function drawPopBody(x,y,t){
  const c=FL[t.flavor].c;
  X.save();X.shadowColor='rgba(110,40,60,.2)';X.shadowBlur=10;X.shadowOffsetY=5;popPath(x,y);X.fillStyle=c;X.fill();X.restore();
  popPath(x,y);X.fillStyle=lg(x-43,0,x+43,0,lt(c,.45),c,c,dk(c,.18));X.fill();
  X.save();popPath(x,y);X.clip();
  const rr=rng(77);if(FL[t.flavor].bits)for(let i=0;i<12;i++){X.fillStyle=FL[t.flavor].bits;ell(x+(rr()-.5)*64,y-14-rr()*130,3,2.2,rr()*3);X.fill();}
  if(t.sauce)dripBand(x-50,x+50,y-175,y-108,SAUCES[t.sauce],19,32);
  X.fillStyle='rgba(255,255,255,.35)';rrp(x-30,y-140,10,110,5);X.fill();
  X.restore();popPath(x,y);fs(null,2.6);
  gloss(x-22,y-140,7,14,.2,.55);
}
function drawGlass(x,y,t){
  const fill=t.fill==null?1:t.fill;
  const gp=()=>{X.beginPath();X.moveTo(x-50,y);X.lineTo(x-38,y+166);X.quadraticCurveTo(x-37,y+174,x-28,y+174);X.lineTo(x+28,y+174);X.quadraticCurveTo(x+37,y+174,x+38,y+166);X.lineTo(x+50,y);X.closePath();};
  shadow(x,y+176,52,10);
  // straw behind
  if(fill>=1&&t.straw!==false){X.save();X.translate(x+14,y+40);X.rotate(.28);rrp(-6,-150,12,170,6);X.fillStyle='#fff';X.fill();X.save();rrp(-6,-150,12,170,6);X.clip();X.fillStyle='#ff5d8f';for(let i=0;i<12;i++){X.beginPath();X.moveTo(-8,-150+i*16);X.lineTo(8,-142+i*16);X.lineTo(8,-134+i*16);X.lineTo(-8,-142+i*16);X.closePath();X.fill();}X.restore();rrp(-6,-150,12,170,6);fs(null,2.2);X.restore();}
  gp();X.fillStyle='rgba(230,248,255,.55)';X.fill();
  if(fill>0){const c=FL[t.flavor].c;X.save();gp();X.clip();const top=y+172-158*fill;X.fillStyle=lg(x-50,0,x+50,0,lt(c,.35),c,dk(c,.12));liqPath(x-60,x+60,top,y+200,0);X.fill();
    X.fillStyle=lt(c,.4);ell(x,top,50,7);X.fill();
    if(t.sauce&&fill>=1)dripBand(x-56,x+56,y-4,y+16,SAUCES[t.sauce],23,40);
    const rr=rng(5);if(FL[t.flavor].bits)for(let i=0;i<10;i++){X.fillStyle=FL[t.flavor].bits;X.globalAlpha=.6;ell(x+(rr()-.5)*60,top+10+rr()*(172-(top-y)-20),2.4,2,0);X.fill();}X.globalAlpha=1;X.restore();}
  gp();X.fillStyle='rgba(255,255,255,.12)';X.fill();fs(null,3,'#8fb9cc');
  X.fillStyle='rgba(255,255,255,.65)';X.beginPath();X.moveTo(x-40,y+10);X.lineTo(x-33,y+10);X.lineTo(x-24,y+160);X.lineTo(x-29,y+160);X.closePath();X.fill();
  ell(x,y,50,6);fs(null,2.6,'#8fb9cc');
}
function drawWhip(x,y,s=1){
  X.save();X.translate(x,y);X.scale(s,s);
  const layers=[[0,0,36,15],[0,-15,28,13],[0,-28,19,10]];
  layers.forEach(([lx,ly,rx,ry])=>{ell(lx,ly,rx,ry);fs(rgr(lx-rx*.35,ly-ry*.5,rx*1.3,'#ffffff','#fbf6f8','#e3d6dd'),2,'#b99aa8');});
  X.beginPath();X.moveTo(-10,-34);X.quadraticCurveTo(-2,-40,2,-52);X.quadraticCurveTo(6,-40,12,-34);X.closePath();fs(rgr(0,-42,14,'#fff','#ece2e7'),2,'#b99aa8');
  gloss(-14,-4,8,3,-.2,.9);gloss(-10,-19,6,2.6,-.2,.9);
  X.restore();
}
const SPR=['#ff5d8f','#ffd23f','#58b8e8','#7fd38a','#b78be0','#ff9a3d','#ffffff'];
function drawSprinkles(t){
  const pts=anchorPts(t);if(!pts.length)return;
  for(let k=0;k<t.spr;k++){const r=rng(101+k*17);
    for(let i=0;i<16;i++){const p=pts[Math.floor(r()*pts.length)];const x=p[0]+(r()-.5)*22,y=p[1]+(r()-.2)*16;
      X.save();X.translate(x,y);X.rotate(r()*PI);rrp(-4.5,-1.7,9,3.4,1.7);X.fillStyle=SPR[Math.floor(r()*SPR.length)];X.fill();X.lineWidth=.8;X.strokeStyle='rgba(90,40,40,.35)';X.stroke();X.restore();}}
}
function drawTreat(t,x,y,s){
  X.save();X.translate(x,y);X.scale(s,s);
  if(t.type==='cone'||t.type==='cup'){
    if(t.type==='cone'){shadow(0,138,30,8);drawCone(0,0);}else{shadow(0,90,62,10);drawCupBack(0,0);}
    const cs=scoopCenters(t);
    const f2=t.fl2||[];const J=t.jig,wp=t.whipP==null?1:t.whipP;
    X.save();if(J)X.transform(1+J.y*.6,0,-J.x,1-J.y,0,0);
    cs.forEach(([sx,sy],i)=>drawScoop(sx,sy,R,f2[i]||t.flavor,i+1,i===cs.length-1?t.sauce:null));
    drawSauces(t,false);drawSp(t,false);
    X.restore();if(t.type==='cup')drawCupFront(0,0);
    X.save();if(J)X.transform(1+J.y*.6,0,-J.x,1-J.y,0,0);
    if(t.whip&&cs.length){const c=cs[cs.length-1];drawWhip(c[0],c[1]-R*.78,wp);}
  }else if(t.type==='pop'){if(!t.noSh)shadow(0,62,34,8);X.save();if(t.jig)X.transform(1+t.jig.y*.4,0,-t.jig.x*.4,1-t.jig.y*.5,0,0);drawStick(0,0);drawPopBody(0,0,t);drawSauces(t,false);drawSp(t,false);}
  else{X.save();if(t.jig)X.transform(1+t.jig.y*.3,0,0,1-t.jig.y*.3,0,0);drawGlass(0,0,t);drawSauces(t,false);drawSp(t,false);if(t.whip)drawWhip(-2,-2,1.25*(t.whipP==null?1:t.whipP));}
  if(t.whip){drawSauces(t,true);drawSp(t,true);}
  if(t.spr)drawSprinkles(t);
  (t.deco||[]).forEach(d=>{const z=d.z?Math.sin(d.z*9)*d.z*.45:0;drawSticker(d.k,d.x,d.y,(d.s||1)*(1+z),d.r||0);});
  X.restore();X.restore();
}
function treatRef(t,cx,cy,s){const b=treatBox(t);return[cx,cy-s*(b.top+b.bottom)/2];}
function drawTreatC(t,cx,cy,s){const[x,y]=treatRef(t,cx,cy,s);drawTreat(t,x,y,s);}
function fitScale(t,h,maxS=1.2){const b=treatBox(t);return Math.min(maxS,h/(b.bottom-b.top));}

// ---------- drawing: toppings ----------
function drawSticker(k,x,y,s=1,rot=0){
  X.save();X.translate(x,y);X.rotate(rot);X.scale(s,s);
  if(drawItem(k,k==='wafer'?56:k==='pocky'?66:k==='cherry'?40:36,k==='wafer'?-18:k==='pocky'?-22:k==='cherry'?-8:0)){X.restore();return;}
  switch(k){
    case'cherry':
      X.beginPath();X.moveTo(0,-8);X.quadraticCurveTo(2,-26,12,-32);stroke('#5a8a2a',3.4);stroke('#7cbc3c',1.6);
      ell(14,-30,6,3,-.5);fs('#7cd04a',1.6);
      X.beginPath();X.arc(0,2,13,0,PI*2);fs(rgr(-4,-3,17,'#ff8a9c','#e8264a','#a8102e'),2.4);gloss(-5,-3,4,2.6,-.6,.85);break;
    case'berry':
      X.beginPath();X.moveTo(0,18);X.bezierCurveTo(-20,6,-18,-14,-8,-14);X.quadraticCurveTo(0,-17,8,-14);X.bezierCurveTo(18,-14,20,6,0,18);X.closePath();fs(rgr(-5,-6,24,'#ff8a8a','#f0304a','#b81a32'),2.4);
      X.fillStyle='#ffe58a';[[-7,-6],[1,-8],[8,-5],[-4,2],[5,3],[0,10],[-9,4],[9,-1]].forEach(([a,b])=>{ell(a,b,1.3,2);X.fill();});
      X.beginPath();for(let i=0;i<5;i++){const a=-PI/2+(i-2)*.5;X.moveTo(0,-14);X.quadraticCurveTo(Math.cos(a)*6,-14+Math.sin(a)*4-2,Math.cos(a)*11,-14+Math.sin(a)*6);}stroke('#3f8f2a',5);stroke('#6fcb4a',3);
      gloss(-7,-4,3,5,.3,.6);break;
    case'wafer':
      X.translate(0,-18);rrp(-7,-24,14,48,7);fs(lg(-7,0,7,0,'#fbe0ae','#efc27a','#d79d55'),2.4);
      X.save();rrp(-7,-24,14,48,7);X.clip();X.strokeStyle='rgba(160,96,40,.6)';X.lineWidth=2;for(let i=-4;i<6;i++){X.beginPath();X.moveTo(-8,i*9-10);X.lineTo(8,i*9-2);X.stroke();}X.restore();
      ell(0,-24,6,2.6);fs('#7a4a2a',1.4);break;
    case'pocky':
      X.translate(0,-22);rrp(-4.5,-30,9,60,4.5);fs('#f3cd8a',2);rrp(-4.5,-30+18,9,42,4.5);fs(lg(-5,0,5,0,'#8a5232','#5b3220','#3d2014'),2);
      X.fillStyle='rgba(255,255,255,.35)';X.fillRect(-2.5,-8,1.6,34);break;
    case'star':
      starPath(0,0,16,.5);fs(rgr(-4,-5,20,'#fff6b0','#ffd23f','#f0a400'),2.4);gloss(-5,-5,3,2,-.5,.8);break;
    case'heart':
      heartPath(0,0,14);fs(rgr(-4,-5,20,'#ffc1d6','#ff5d8f','#d23468'),2.4);gloss(-5,-4,3.4,2,-.6,.8);break;
    case'gummy':{
      const c='#ff9f3d';X.globalAlpha=.95;
      ell(-7,-14,4.5,4.5);fs(c,1.8);ell(7,-14,4.5,4.5);fs(c,1.8);
      ell(-9,10,5,5);fs(c,1.8);ell(9,10,5,5);fs(c,1.8);ell(-11,0,4,5);fs(c,1.8);ell(11,0,4,5);fs(c,1.8);
      ell(0,3,10,11);fs(lg(0,-8,0,14,'#ffd08a',c,'#e0701a'),1.8);ell(0,-9,9,8);fs(lg(0,-17,0,0,'#ffd08a',c),1.8);
      X.globalAlpha=1;X.fillStyle=OUT;ell(-3,-10,1.2,1.4);X.fill();ell(3,-10,1.2,1.4);X.fill();gloss(-3,0,2.4,4,0,.7);break;}
    case'cookie':
      ell(0,0,16,14);fs(rgr(-4,-4,20,'#f6d39a','#e0a85e','#bf8240'),2.4);
      X.fillStyle='#5b3220';[[-6,-4],[5,-6],[0,4],[8,3],[-8,5]].forEach(([a,b])=>{ell(a,b,2.4,2);X.fill();});break;
  }
  X.restore();
}
const ITEM={"milk":[1,1,119,160],"sugar":[163,1,110,160],"ice":[325,1,160,144],"straw":[487,1,133,160],"choco":[649,1,141,160],"vanilla":[811,1,160,149],"banana":[1,163,144,160],"mint":[163,163,160,149],"blue":[325,163,160,138],"melon":[487,163,160,139],"orange":[649,163,159,160],"cherry":[811,163,123,160],"berry":[1,325,120,160],"wafer":[163,325,65,160],"pocky":[325,325,54,160],"star":[487,325,160,155],"heart":[649,325,160,140],"gummy":[811,325,105,160],"cookie":[1,487,160,158],"s_choco":[163,487,88,160],"s_straw":[325,487,88,160],"s_caramel":[487,487,89,160],"spr":[649,487,90,160]};
let itemsImg=null;const ready=new Promise(r=>{const i=new Image();i.onload=()=>{itemsImg=i;r();};i.onerror=r;i.src='img/items.webp';});
function drawItem(k,box,cy=0){const r=ITEM[k];if(!itemsImg||!r)return false;const sc=box/Math.max(r[2],r[3]);X.drawImage(itemsImg,r[0],r[1],r[2],r[3],-r[2]*sc/2,cy-r[3]*sc/2,r[2]*sc,r[3]*sc);return true;}
function liqPath(x0,x1,top,bot,amp,ph=0){X.beginPath();X.moveTo(x0,bot);for(let i=0;i<=14;i++){const x=x0+(x1-x0)*i/14;X.lineTo(x,top+Math.sin(i*.75+ph)*amp+Math.sin(i*1.7-ph*1.3)*amp*.4);}X.lineTo(x1,bot);X.closePath();}
function treatRegion(t,whip){
  const p=new Path2D();p.beginPath=()=>{};
  withCtx(p,()=>{
    if(t.type==='cone'||t.type==='cup'){const cs=scoopCenters(t);cs.forEach(([x,y])=>scoopPath(x,y,R-.8));if(whip&&cs.length){const c=cs[cs.length-1],y=c[1]-R*.78;[[0,36,15],[-15,28,13],[-28,19,10]].forEach(([a,b,h])=>{X.moveTo(c[0]+b,y+a);X.ellipse(c[0],y+a,b,h,0,0,PI*2);});}}
    else if(t.type==='pop')popPath(0,0,85,159);
    else{X.moveTo(-49,1);X.lineTo(49,1);X.lineTo(38,168);X.lineTo(-38,168);X.closePath();if(whip)[[0,45,19],[-19,35,16],[-35,24,13]].forEach(([a,b,h])=>{X.moveTo(-2+b,-2+a);X.ellipse(-2,-2+a,b,h,0,0,PI*2);});}
  });return p;
}
function drawSauces(t,w){
  const L=(t.sa||[]).filter(s=>!!s.w===w);if(!L.length)return;
  X.save();X.clip(treatRegion(t,w));if(t.type==='cup'){X.beginPath();X.rect(-90,-400,180,394);X.clip();}
  const line=s=>{X.beginPath();const p=s.p;X.moveTo(p[0],p[1]);if(p.length<4)X.lineTo(p[0]+.1,p[1]);for(let i=2;i<p.length-2;i+=2)X.quadraticCurveTo(p[i],p[i+1],(p[i]+p[i+2])/2,(p[i+1]+p[i+3])/2);if(p.length>=4)X.lineTo(p[p.length-2],p[p.length-1]);};
  let i=0;while(i<L.length){let j=i;while(j<L.length&&L[j].c===L[i].c)j++;const g=L.slice(i,j),c=SAUCES[L[i].c];
    [[3.4,dk(c,.32)],[0,c]].forEach(([e,col])=>g.forEach(s=>{line(s);stroke(col,11+e);for(const d of s.d){X.beginPath();X.moveTo(d[0],d[1]);X.lineTo(d[0],d[1]+d[3]);stroke(col,6.4+e);if(d[3]>3){ell(d[0],d[1]+d[3],4.4+e/2,5.4+e/2);X.fillStyle=col;X.fill();}}}));
    X.save();X.translate(-1,-1.8);g.forEach(s=>{line(s);stroke(lt(c,.2),5);});X.restore();
    g.forEach(s=>s.d.forEach(d=>{if(d[3]>6){ell(d[0]-1.6,d[1]+d[3]-1.5,1.2,2);X.fillStyle='rgba(255,255,255,.7)';X.fill();}}));
    i=j;}
  X.restore();
}
function drawSp(t,w){for(const q of t.sp||[]){if(!!q[4]!==w)continue;X.save();X.translate(q[0],q[1]);X.rotate(q[2]/10);rrp(-4.8,-1.8,9.6,3.6,1.8);X.fillStyle=SPR[q[3]];X.fill();X.lineWidth=.9;X.strokeStyle='rgba(90,40,40,.4)';X.stroke();rrp(-3,-1.1,4.5,1,.5);X.fillStyle='rgba(255,255,255,.55)';X.fill();X.restore();}}
function renderTo(c,w,h,fn){const d=Math.min(window.devicePixelRatio||1,3);c.width=Math.round(w*d);c.height=Math.round(h*d);const g=c.getContext('2d');g.setTransform(d,0,0,d,0,0);withCtx(g,fn);}
export async function draw(c,rec){await ready;const w=c.clientWidth||100,h=Math.round(w/.9);renderTo(c,w,h,()=>drawTreatC(rec,w/2,h/2,fitScale(rec,h-12,1)));}
