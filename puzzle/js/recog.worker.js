/* 카메라 그림에서 몸과 손을 찾는 일꾼(Web Worker).
   1) 몸(pose)에서 손목을 찾고 2) 든 손의 손목 둘레만 원본 화질로 잘라 확대해 손 모양을 본다.
   그래서 2m 떨어져 손이 작게 찍혀도 주먹과 편 손을 구분한다. 그림은 이 안에서만 쓰고 버린다.
   3) 손을 한 번 찾으면 그 손을 따라가고(찾기보다 두 배 빠름), 몸은 가끔만 다시 본다. 한 장에 오래 걸리는 일을 몰아 하지 않는다. */
// 인식 도구가 바깥 서버와 통신하지 못하게 막는다
const realFetch=self.fetch.bind(self);
self.fetch=(u,o)=>{const url=new URL(typeof u==='string'?u:(u.url||String(u)),self.location.href);
  return url.origin===self.location.origin?realFetch(u,o):Promise.reject(new Error('blocked'));};
if(self.XMLHttpRequest)self.XMLHttpRequest=undefined;

let finder=null,pose=null,hand=null,rot=0,upright=false,startAt=0,lastFound=0,lastPose=null,ts=0,hts=0,holding=false;
const cost={pose:40,hand:40};             // 요즘 걸리는 시간(ms). 몸과 손을 한 장에 같이 볼지 정한다
/* 한 사람만 따라가기: 처음 손을 든 사람(player)을 기억하고, 그 사람 둘레만 보면서 따라간다.
   잠깐 안 보이면 옷 색·몸 크기·있던 자리로 다시 찾고, GONE 동안 안 보이면 놓아 준다. */
const RAISE_MS=300,GONE=10000,LIKE=.6;
const REST_MS=3000,AWAY_MS=4500,TAKE_MS=700;   // 고른 사람이 두 손을 내리고 있거나(REST) 안 보일 때(AWAY), 다른 사람이 손을 TAKE만큼 들면 차례를 넘긴다
let player=null,lockId=0,waiting=[];
const small=new OffscreenCanvas(640,360),sx=small.getContext('2d',{willReadFrequently:true});
let view={x:0,y:0,w:1,h:1};                // small에 지금 그려져 있는 곳 (카메라 그림 좌표)
const crop=new OffscreenCanvas(256,256),cx=crop.getContext('2d',{willReadFrequently:true});
sx.imageSmoothingQuality=cx.imageSmoothingQuality='high';

async function init(m){
  const {PoseLandmarker,HandLandmarker}=await import('../vendor/vision_bundle.mjs');
  // 도구를 두 번 켜는데, 첫 번째가 끝나면 부품(ModuleFactory)을 치워 버려서 매번 다시 건네준다
  const factory=(await import('../vendor/vision_wasm_module_internal.js')).default;
  const files=()=>(self.ModuleFactory=factory,{wasmLoaderPath:new URL('../vendor/vision_wasm_module_internal.js',import.meta.url).href,wasmBinaryPath:URL.createObjectURL(new Blob([m.wasm],{type:'application/wasm'}))});
  const opt=buf=>({baseOptions:{modelAssetBuffer:new Uint8Array(buf),delegate:m.gpu?'GPU':'CPU'}});
  finder=await PoseLandmarker.createFromOptions(files(),{...opt(m.pose.slice(0)),runningMode:'IMAGE',numPoses:2,minPoseDetectionConfidence:.3});
  pose=await PoseLandmarker.createFromOptions(files(),{...opt(m.pose),runningMode:'VIDEO',numPoses:1,minPoseDetectionConfidence:.4,minTrackingConfidence:.4});
  hand=await HandLandmarker.createFromOptions(files(),{...opt(m.hand),runningMode:'VIDEO',numHands:1,minHandDetectionConfidence:.25,minHandPresenceConfidence:.3,minTrackingConfidence:.3});
  postMessage({type:'ready'});
}
// 원본 그림의 (x,y,크기) 둘레를 회전까지 바로잡아 캔버스에 그린다. W,H는 바로잡은 뒤의 크기. only가 있으면 그 네모 밖은 회색으로 가린다
function draw(ctx,cw,ch,bmp,W,H,x,y,w,h,only){
  ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#888';ctx.fillRect(0,0,cw,ch);ctx.save();
  ctx.setTransform(cw/w,0,0,ch/h,-x*cw/w,-y*ch/h);
  if(only){ctx.beginPath();ctx.rect(only.x,only.y,only.w,only.h);ctx.clip();}
  if(rot===90){ctx.translate(W,0);ctx.rotate(Math.PI/2);}
  else if(rot===270){ctx.translate(0,H);ctx.rotate(-Math.PI/2);}
  ctx.drawImage(bmp,0,0);ctx.restore();
}
// 카메라 그림에서 (x,y,w,h)만 small에 그린다. 멀리 선 아이는 전체 그림에서는 너무 작아 몸을 못 찾으므로, 좁게 잘라 크게 본다
function look(bmp,W,H,x,y,w,h,only){
  const k=480/Math.sqrt(w*h),cw=Math.round(w*k),ch=Math.round(h*k);if(small.width!==cw)small.width=cw;if(small.height!==ch)small.height=ch;
  view={x,y,w,h};draw(sx,cw,ch,bmp,W,H,x,y,w,h,only);
}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,(a.z||0)-(b.z||0));
function openness(l){let s=0;for(const [t,m] of [[8,5],[12,9],[16,13],[20,17]])s+=dist(l[t],l[0])/dist(l[m],l[0]);return s/4;}

// 관절 33개에서 쓰는 것만 골라 몸 하나로 만든다. 서 있는 사람이 아니면 null
function body(l){
  const p=i=>({x:view.x+l[i].x*view.w,y:view.y+l[i].y*view.h,v:l[i].visibility});
  const q={ls:p(11),rs:p(12),le:p(13),re:p(14),lw:p(15),rw:p(16),lh:p(23),rh:p(24),nose:p(0),lk:p(19),rk:p(20)};
  q.x=(q.ls.x+q.rs.x)/2;q.y=(q.ls.y+q.rs.y)/2;q.sw=Math.hypot(q.ls.x-q.rs.x,q.ls.y-q.rs.y);
  const hx=(q.lh.x+q.rh.x)/2,hy=(q.lh.y+q.rh.y)/2,down=hy-q.y,lean=Math.abs(hx-q.x);
  q.S=Math.max(Math.hypot(hx-q.x,down),q.sw*1.05);q.hx=hx;q.hy=hy;
  return q.nose.y<q.y&&down>lean*1.2&&Math.min(q.ls.v,q.rs.v)>.4?q:null;
}
const wristOf=(q,s)=>s==='L'?q.lw:q.rw;
const isUp=(q,s,k=.4)=>{const w=wristOf(q,s);return w.v>.3&&w.y<q.y+q.S*k;};
// 윗옷 색 분포. 같은 사람인지 볼 때 쓴다
function clothes(q){
  const k=small.width/view.w,n=new Float32Array(16),x0=Math.min(q.x,q.hx)-q.sw*.3-view.x,x1=Math.max(q.x,q.hx)+q.sw*.3-view.x,y0=q.y+q.S*.15-view.y,y1=q.y+q.S*.85-view.y;
  const X=Math.max(0,Math.round(x0*k)),Y=Math.max(0,Math.round(y0*k)),w=Math.min(small.width-X,Math.round((x1-x0)*k)),h=Math.min(small.height-Y,Math.round((y1-y0)*k));
  if(w<3||h<3)return null;
  const d=sx.getImageData(X,Y,w,h).data,st=Math.max(1,Math.round(Math.sqrt(w*h/240)));let c=0;
  for(let j=0;j<h;j+=st)for(let i=0;i<w;i+=st){const o=(j*w+i)*4,r=d[o],g=d[o+1],b=d[o+2],mx=Math.max(r,g,b),mn=Math.min(r,g,b),df=mx-mn;let e;
    if(df<30||df<mx*.18)e=Math.min(3,mx>>6);                               // 무채색은 밝기 4칸
    else{let hu=mx===r?(g-b)/df:mx===g?2+(b-r)/df:4+(r-g)/df;hu=((hu+6.5)%6)|0;e=4+hu*2+(mx>140?1:0);}   // 유채색은 색 6칸 × 밝기 2칸
    n[e]++;c++;}
  // 빛이 조금 달라져도 옆 칸으로 넘어가지 않게 살짝 번지게 한다
  const o=new Float32Array(16);for(let i=0;i<16;i++){const v=n[i]/c;o[i]+=v*.8;if(i<4){o[Math.max(0,i-1)]+=v*.1;o[Math.min(3,i+1)]+=v*.1;}else{o[i^1]+=v*.1;o[4+((i-4+2)%12)]+=v*.05;o[4+((i-4+10)%12)]+=v*.05;}}
  return o;
}
const alike=(a,b)=>{if(!a||!b)return .5;let s=0;for(let i=0;i<16;i++)s+=Math.sqrt(a[i]*b[i]);return s;};

function lockOn(q,side,look,now){trk=null;miss=0;tries=0;restFrom=0;near=null;spot=0;player={x:q.x,y:q.y,S:q.S,side,look,seen:now,odd:0,restAt:0,first:true};lockId++;}
function follow(q,look,now){
  const p=player;p.x=q.x;p.y=q.y;p.S+=(q.S-p.S)*.25;p.seen=now;p.odd=0;p.first=false;
  if(look&&p.look&&alike(look,p.look)>.75)for(let i=0;i<16;i++)p.look[i]+=(look[i]-p.look[i])*.04;
}
let near=null,spot=0;                       // near: 따라가는 사람 둘레 네모, spot: 찾을 때 지금 보는 곳
// 지금 그려진 곳에서 보이는 몸을 찾는다. 큰 사람 옆의 작은 아이는 한 번에 안 잡혀서, 찾은 사람을 회색으로 가리고 한 번 더 찾는다
function everyone(enough){
  const all=[];
  for(let n=0;n<2;n++){
    const found=finder.detect(small).landmarks;if(!found.length)break;
    const seen=found.map(l=>body(l)).filter(Boolean);for(const q of seen)q.look=clothes(q);
    all.push(...seen);if(seen.some(enough))break;
    sx.fillStyle='#888';
    for(const l of found){const xs=l.map(p=>p.x*small.width),ys=l.map(p=>p.y*small.height),x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y;sx.fillRect(x-w*.04,y-h*.1,w*1.08,h*1.14);}
  }
  if(all.length)upright=true;return all;
}
// 전체를 보고, 못 찾으면 가운데·왼쪽·오른쪽을 차례로 크게 본다 (한 장에 한 곳씩). 놓친 사람이 있으면 있던 자리도 본다
function lookAt(bmp,W,H,p){
  const m=Math.min(W,H),L=Math.max(W,H)-m;
  if(p&&spot%2){const a=5.2*p.S;look(bmp,W,H,p.x-a/2,p.y-a*.4,a,a);}
  else if(spot%4===0||L<m*.2)look(bmp,W,H,0,0,W,H);
  else{const o=[0,.5,0,1][spot%4]*L;W>H?look(bmp,W,H,o,0,m,m):look(bmp,W,H,0,o,m,m);}
}
function findBody(bmp,W,H,t,t0){
  if(player&&t0-player.seen>GONE){player=null;waiting=[];}
  if(player&&t0-player.seen<1000){
    // 따라가기: 이 사람 둘레만 크게 보고 나머지는 가려서 옆 사람에게 옮겨 가지 않게 한다
    const p=player,a=(p.first?1.35:2.2)*p.S,only={x:p.x-a,y:p.y-2.4*p.S,w:2*a,h:6*p.S},A=5*p.S,n=near;
    if(!n||Math.abs(p.x-n.x)>A*.1||Math.abs(p.y-n.y)>A*.1||n.a>A*1.25||n.a<A*.8)near={x:p.x,y:p.y,a:A};
    look(bmp,W,H,near.x-near.a/2,near.y-near.a*.4,near.a,near.a,only);ts=Math.max(ts+1,Math.round(t));
    const l=pose.detectForVideo(small,ts).landmarks[0],q=l&&body(l);if(!q)return null;
    const c=clothes(q),like=alike(c,p.look),far=Math.hypot(q.x-p.x,q.y-p.y)/p.S,big=q.S/p.S;
    if(like<.45||big<.62||big>1.6||(far>.9&&like<.8)){p.odd++;return null;}
    follow(q,c,t0);return q;
  }
  near=null;lookAt(bmp,W,H,player);
  if(player){
    // 놓쳤을 때: 옷 색이 같고 크기가 비슷한 사람 중 있던 자리에 가까운 사람
    const score=q=>{const like=alike(q.look,player.look),big=q.S/player.S,far=Math.hypot(q.x-player.x,q.y-player.y)/player.S;
      return like<LIKE||big<.6||big>1.65?-1:like-.12*Math.min(3,far);};
    const all=everyone(q=>score(q)>.75),best=all.filter(q=>score(q)>-1).sort((a,b)=>score(b)-score(a))[0]||null;
    if(best){follow(best,best.look,t0);player.first=true;player.S=best.S;rival=null;}
    else if(t0-player.seen>AWAY_MS){const c=all.find(o=>isUp(o,'L',.3)||isUp(o,'R',.3));if(!c)spot++;challenge(c,t0);if(player.seen===t0)return c;}
    else spot++;
    return best;
  }
  // 아직 아무도 없을 때: 손을 들고 잠깐 있는 사람을 고른다. 먼저 든 사람이 먼저
  const was=waiting;waiting=[];
  for(const q of everyone(q=>isUp(q,'L')||isUp(q,'R'))){const L=isUp(q,'L'),R=isUp(q,'R');if(!L&&!R)continue;
    const o=was.find(o=>Math.hypot(o.q.x-q.x,o.q.y-q.y)<q.S*.8);waiting.push({q,since:o?o.since:t0,side:L&&R?(q.lw.y<q.rw.y?'L':'R'):L?'L':'R'});}
  if(!waiting.length){spot++;for(const o of was)if(t0-o.q.at<250)waiting.push(o);}   // 한 장쯤 놓쳐도 이어서 센다
  for(const o of waiting)if(!o.q.at)o.q.at=t0;
  waiting.sort((a,b)=>a.since-b.since||b.q.S-a.q.S);
  const c=waiting[0];if(c&&c.q.at===t0&&t0-c.since>=RAISE_MS){lockOn(c.q,c.side,c.q.look,t0);waiting=[];return c.q;}
  return null;
}
/* ---------- 손 ----------
   trk: 지금 따라가는 손. 자를 네모를 손이 갈 곳에 미리 맞춰 두면, 네모 안에서는 손이 늘 가운데 있어 놓치지 않는다. */
let trk=null,miss=0,tries=0,bodyAt=0,restFrom=0,rival=null,turn=0;
const TRY=[1,1.45,.75,1.15];              // 못 찾으면 자르는 크기를 바꿔 가며 다시 찾는다 (아이는 팔이 짧고 손이 작아 한 크기로는 자주 놓친다)
function forget(){                        // 엉뚱한 것을 손으로 알고 따라갈 때 그만두게 한다: 빈 그림을 한 번 보여 준다
  trk=null;cx.setTransform(1,0,0,1,0,0);cx.fillStyle='#888';cx.fillRect(0,0,256,256);hand.detectForVideo(crop,hts=Math.max(hts+1,Math.round(performance.now())));
}
function arm(q,s){                        // 몸에서 본 팔: 손목, 자를 가운데, 자를 크기
  const w=wristOf(q,s),e=s==='L'?q.le:q.re,k=s==='L'?q.lk:q.rk;
  return {w,k,R:Math.max(Math.hypot(w.x-e.x,w.y-e.y),q.sw*.75,q.S*.42)*1.35,x:w.x+(w.x-e.x)*.35,y:w.y+(w.y-e.y)*.35};
}
function findHand(bmp,W,H,q,s,t){
  const a=arm(q,s);let x,y,C;
  if(trk){const d=Math.min(.12,(t-trk.t)/1000);x=trk.x+trk.vx*d;y=trk.y+trk.vy*d;C=trk.C;}
  else{x=a.x;y=a.y;C=a.R*TRY[tries%TRY.length];}
  draw(cx,256,256,bmp,W,H,x-C/2,y-C/2,C,C);
  const b=performance.now(),r=hand.detectForVideo(crop,hts=Math.max(hts+1,Math.round(t)));cost.hand+=(performance.now()-b-cost.hand)*.15;
  if(!r.landmarks.length){if(trk){if(++miss>1){trk=null;miss=0;}}else tries++;return null;}
  const l=r.landmarks[0],P=i=>({x:x-C/2+l[i].x*C,y:y-C/2+l[i].y*C}),p0=P(0),p5=P(5),p9=P(9),p17=P(17);
  // 처음 찾은 손은 그 사람 손목 옆에 있어야 한다. 옆 사람 손이나 얼굴을 손으로 알지 않게
  if(!trk&&Math.hypot(p0.x-a.w.x,p0.y-a.w.y)>a.R*.5){tries++;forget();return null;}
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(let i=0;i<21;i++){const p=P(i);x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);y0=Math.min(y0,p.y);y1=Math.max(y1,p.y);}
  const mx=(x0+x1)/2,my=(y0+y1)/2,palm=Math.max(Math.hypot(p9.x-p0.x,p9.y-p0.y),Math.hypot(p5.x-p17.x,p5.y-p17.y)*1.3),want=Math.min(a.R*1.7,Math.max(a.R*.55,palm*4.6));
  if(trk){const d=Math.max(.012,(t-trk.t)/1000),f=Math.min(1,d/.05);trk.vx+=((mx-trk.x)/d-trk.vx)*f*.6;trk.vy+=((my-trk.y)/d-trk.vy)*f*.6;trk.x=mx;trk.y=my;trk.C+=(want-trk.C)*.15;trk.t=t;}
  else trk={x:mx,y:my,vx:0,vy:0,C:C+(want-C)*.3,t,far:0};
  trk.w=p0;miss=0;tries=0;
  return {x:(p0.x+p5.x+p17.x)/3,y:(p0.y+p5.y+p17.y)/3,open:openness(r.worldLandmarks[0])};
}
// 고른 사람이 손을 내리고 쉬는 동안 다른 사람이 손을 들고 있으면 차례를 넘긴다 (어른이 보여 주고 아이가 이어서 할 때)
function takeTurn(bmp,W,H,q,t0){
  lookAt(bmp,W,H,null);const k=small.width/view.w;
  sx.fillStyle='#888';sx.fillRect((q.x-q.S*.75-view.x)*k,(q.y-q.S*.95-view.y)*k,q.S*1.5*k,q.S*4*k);
  const c=finder.detect(small).landmarks.map(l=>body(l)).filter(o=>o&&(isUp(o,'L',.3)||isUp(o,'R',.3))&&Math.hypot(o.x-q.x,o.y-q.y)>q.S*.5).sort((a,b)=>b.S-a.S)[0];
  if(!c)spot++;
  challenge(c,t0);
}
function challenge(c,t0){                 // c: 손을 들고 있는 다른 사람. TAKE_MS 동안 이어서 들고 있으면 그 사람으로 바꾼다
  if(!c){if(rival&&t0-rival.at>900)rival=null;return;}
  if(!rival||Math.hypot(rival.x-c.x,rival.y-c.y)>c.S)rival={since:t0};
  rival.x=c.x;rival.y=c.y;rival.at=t0;
  if(t0-rival.since>=TAKE_MS){const L=isUp(c,'L',.3),R=isUp(c,'R',.3);lockOn(c,L&&R?(c.lw.y<c.rw.y?'L':'R'):L?'L':'R',clothes(c),t0);lastPose=c;rival=null;}
}
function frame(bmp,t){
  const t0=performance.now();if(!startAt)startAt=lastFound=t0;
  const turned=rot===90||rot===270,W=turned?bmp.height:bmp.width,H=turned?bmp.width:bmp.height;
  const quick=cost.pose+cost.hand<30,follow=!!(trk&&player&&lastPose);
  let sawBody=false,poseMs=0,handMs=0;
  // 손을 따라가는 동안 몸은 1초에 5번쯤이면 된다. 손을 못 찾았을 때는 몸과 손을 번갈아 본다
  const due=quick||!player||!lastPose||(follow?t0-bodyAt>Math.max(180,cost.pose*4):turn++%2===0);
  if(due){
    sawBody=true;bodyAt=t0;const q=findBody(bmp,W,H,t,t0);poseMs=performance.now()-t0;if(player)cost.pose+=(Math.min(200,poseMs)-cost.pose)*.15;
    // 몸을 잠깐 놓쳐도 손을 따라가고 있으면 그대로 이어 간다
    if(q){lastPose=q;lastPose.at=t0;}else if(!player||!lastPose||t0-lastPose.at>(trk?1500:350)){lastPose=null;trk=null;}
    // 홈 화면 앱에서 카메라가 옆으로 누워 오는 아이폰이 있어, 사람이 안 보이면 돌려 가며 찾는다
    if(upright)lastFound=t0;else if(t0-lastFound>2500){rot={0:90,90:270,270:0}[rot];lastFound=t0;}
    if(q&&trk&&player){                   // 따라가던 손이 정말 이 사람 손인지 몸으로 가끔 확인한다
      const a=arm(q,player.side),far=Math.hypot(a.w.x-trk.w.x,a.w.y-trk.w.y);
      if(a.w.v>.5&&far>a.R*(.75+Math.min(.6,Math.hypot(trk.vx,trk.vy)/a.R*.12))){if(++trk.far>=2)forget();}else trk.far=0;
    }
  }
  const out={type:'result',t,W,H,rot,pose:lastPose,hand:null,wrist:null,side:player?player.side:null,lock:player?lockId:0,raising:waiting.length>0,cost};
  if(lastPose&&player){
    const q=lastPose,p=player,other=p.side==='L'?'R':'L',up=!!trk||isUp(q,p.side,.6);
    // 처음 든 손을 계속 쓴다. 그 손을 내리고 다른 손을 들었을 때만 바꾼다
    if(up||holding||!isUp(q,other,.35))p.restAt=0;
    else if(!p.restAt)p.restAt=t0;else if(t0-p.restAt>300){p.side=other;p.restAt=0;trk=null;tries=0;}
    out.side=p.side;
    if(sawBody&&t0===q.at){const a=arm(q,p.side);out.wrist={x:(a.w.x+a.k.x)/2,y:(a.w.y+a.k.y)/2,v:a.w.v};}
    // 손을 내리고 쉬는 동안에는 손 모양을 보지 않는다 (폰이 덜 뜨거워지고, 그 사이 차례를 넘길 사람을 본다)
    const high=isUp(q,p.side,1.0);
    if(high||trk){
      restFrom=0;rival=null;
      if(quick||!sawBody||!follow&&cost.pose+cost.hand<55){const b=performance.now();out.hand=findHand(bmp,W,H,q,p.side,t);handMs=performance.now()-b;}
      if(trk&&trk.y>q.y+q.S*1.1)trk=null;
    }else if(!holding){
      if(!restFrom)restFrom=t0;else if(t0-restFrom>REST_MS&&!sawBody)takeTurn(bmp,W,H,q,t0);
    }
  }
  bmp.close();out.ms=performance.now()-t0;out.poseMs=poseMs;out.handMs=handMs;out.track=!!trk;postMessage(out);
}
self.onmessage=async e=>{const m=e.data;
  try{
    if(m.type==='init')await init(m);
    else if(m.type==='frame'){holding=m.holding;if(m.fresh){lastPose=null;player=null;waiting=[];trk=null;rival=null;restFrom=0;}frame(m.bmp,m.t);}
  }catch(err){postMessage({type:'error',where:m.type,message:String(err&&err.message||err)});}
};
