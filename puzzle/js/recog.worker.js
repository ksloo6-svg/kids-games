/* 카메라 그림에서 몸과 손을 찾는 일꾼(Web Worker).
   1) 몸(pose)에서 손목을 찾고 2) 든 손의 손목 둘레만 원본 화질로 잘라 확대해 손 모양을 본다.
   그래서 2m 떨어져 손이 작게 찍혀도 주먹과 편 손을 구분한다. 그림은 이 안에서만 쓰고 버린다. */
// 인식 도구가 바깥 서버와 통신하지 못하게 막는다
const realFetch=self.fetch.bind(self);
self.fetch=(u,o)=>{const url=new URL(typeof u==='string'?u:(u.url||String(u)),self.location.href);
  return url.origin===self.location.origin?realFetch(u,o):Promise.reject(new Error('blocked'));};
if(self.XMLHttpRequest)self.XMLHttpRequest=undefined;

let finder=null,pose=null,hand=null,rot=0,upright=false,startAt=0,lastFound=0,lastPose=null,skip=0,cost=0,ts=0,holding=false;
/* 한 사람만 따라가기: 처음 손을 든 사람(player)을 기억하고, 그 사람 둘레만 보면서 따라간다.
   잠깐 안 보이면 옷 색·몸 크기·있던 자리로 다시 찾고, GONE 동안 안 보이면 놓아 준다. */
const RAISE_MS=350,GONE=10000,LIKE=.6;
let player=null,lockId=0,waiting=[];
const small=new OffscreenCanvas(640,360),sx=small.getContext('2d',{willReadFrequently:true});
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
  hand=await HandLandmarker.createFromOptions(files(),{...opt(m.hand),runningMode:'IMAGE',numHands:1,minHandDetectionConfidence:.35,minHandPresenceConfidence:.35});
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
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,(a.z||0)-(b.z||0));
function openness(l){let s=0;for(const [t,m] of [[8,5],[12,9],[16,13],[20,17]])s+=dist(l[t],l[0])/dist(l[m],l[0]);return s/4;}

// 관절 33개에서 쓰는 것만 골라 몸 하나로 만든다. 서 있는 사람이 아니면 null
function body(l,W,H){
  const p=i=>({x:l[i].x*W,y:l[i].y*H,v:l[i].visibility});
  const q={ls:p(11),rs:p(12),le:p(13),re:p(14),lw:p(15),rw:p(16),lh:p(23),rh:p(24),nose:p(0),lk:p(19),rk:p(20)};
  q.x=(q.ls.x+q.rs.x)/2;q.y=(q.ls.y+q.rs.y)/2;q.sw=Math.hypot(q.ls.x-q.rs.x,q.ls.y-q.rs.y);
  const hx=(q.lh.x+q.rh.x)/2,hy=(q.lh.y+q.rh.y)/2,down=hy-q.y,lean=Math.abs(hx-q.x);
  q.S=Math.max(Math.hypot(hx-q.x,down),q.sw*1.05);q.hx=hx;q.hy=hy;
  return q.nose.y<q.y&&down>lean*1.2&&Math.min(q.ls.v,q.rs.v)>.4?q:null;
}
const wristOf=(q,s)=>s==='L'?q.lw:q.rw;
const isUp=(q,s,k=.4)=>{const w=wristOf(q,s);return w.v>.3&&w.y<q.y+q.S*k;};
// 윗옷 색 분포. 같은 사람인지 볼 때 쓴다
function clothes(q,k){
  const n=new Float32Array(16),x0=Math.min(q.x,q.hx)-q.sw*.3,x1=Math.max(q.x,q.hx)+q.sw*.3,y0=q.y+q.S*.15,y1=q.y+q.S*.85;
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

function lockOn(q,side,look,now){player={x:q.x,y:q.y,S:q.S,side,look,seen:now,odd:0,restAt:0,first:true};lockId++;}
function follow(q,look,now){
  const p=player;p.x=q.x;p.y=q.y;p.S+=(q.S-p.S)*.25;p.seen=now;p.odd=0;p.first=false;
  if(look&&p.look&&alike(look,p.look)>.75)for(let i=0;i<16;i++)p.look[i]+=(look[i]-p.look[i])*.04;
}
// 보이는 몸을 차례로 찾는다. 큰 사람 옆의 작은 아이는 한 번에 안 잡혀서, 찾은 사람을 회색으로 가리고 다시 찾는다(최대 3번)
function everyone(W,H,k,enough){
  const all=[];
  for(let n=0;n<3;n++){
    const found=finder.detect(small).landmarks;if(!found.length)break;
    const seen=found.map(l=>body(l,W,H)).filter(Boolean);for(const q of seen)q.look=clothes(q,k);
    all.push(...seen);if(seen.some(enough))break;
    sx.fillStyle='#888';
    for(const l of found){const xs=l.map(p=>p.x*small.width),ys=l.map(p=>p.y*small.height),x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y;sx.fillRect(x-w*.04,y-h*.1,w*1.08,h*1.14);}
  }
  if(all.length)upright=true;return all;
}

function findBody(bmp,W,H,t,t0){
  const k=640/Math.max(W,H),w=Math.round(W*k),h=Math.round(H*k);if(small.width!==w)small.width=w;if(small.height!==h)small.height=h;
  if(player&&t0-player.seen>GONE){player=null;waiting=[];}
  if(player&&t0-player.seen<450){
    // 따라가기: 이 사람 둘레만 남기고 가려서 옆 사람에게 옮겨 가지 않게 한다
    const p=player,a=(p.first?1.35:2.2)*p.S,only={x:p.x-a,y:p.y-2.4*p.S,w:2*a,h:6*p.S};
    draw(sx,w,h,bmp,W,H,0,0,W,H,only);ts=Math.max(ts+1,Math.round(t));
    const l=pose.detectForVideo(small,ts).landmarks[0],q=l&&body(l,W,H);if(!q)return null;
    const look=clothes(q,k),like=alike(look,p.look),far=Math.hypot(q.x-p.x,q.y-p.y)/p.S,big=q.S/p.S;
    if(like<.45||big<.62||big>1.6||(far>.9&&like<.8)){p.odd++;return null;}
    follow(q,look,t0);return q;
  }
  draw(sx,w,h,bmp,W,H,0,0,W,H);
  if(player){
    // 놓쳤을 때: 옷 색이 같고 크기가 비슷한 사람 중 있던 자리에 가까운 사람
    const score=q=>{const like=alike(q.look,player.look),big=q.S/player.S,far=Math.hypot(q.x-player.x,q.y-player.y)/player.S;
      return like<LIKE||big<.6||big>1.65?-1:like-.12*Math.min(3,far);};
    const best=everyone(W,H,k,q=>score(q)>.75).filter(q=>score(q)>-1).sort((a,b)=>score(b)-score(a))[0]||null;
    if(best){follow(best,best.look,t0);player.first=true;player.S=best.S;}
    return best;
  }
  // 아직 아무도 없을 때: 손을 들고 잠깐 있는 사람을 고른다. 먼저 든 사람이 먼저
  const was=waiting;waiting=[];
  for(const q of everyone(W,H,k,q=>isUp(q,'L')||isUp(q,'R'))){const L=isUp(q,'L'),R=isUp(q,'R');if(!L&&!R)continue;
    const o=was.find(o=>Math.hypot(o.q.x-q.x,o.q.y-q.y)<q.S*.8);waiting.push({q,since:o?o.since:t0,side:L&&R?(q.lw.y<q.rw.y?'L':'R'):L?'L':'R'});}
  waiting.sort((a,b)=>a.since-b.since||b.q.S-a.q.S);
  const c=waiting[0];if(c&&t0-c.since>=RAISE_MS){lockOn(c.q,c.side,c.q.look,t0);waiting=[];return c.q;}
  return null;
}
function frame(bmp,t){
  const t0=performance.now();if(!startAt)startAt=lastFound=t0;
  const turned=rot===90||rot===270,W=turned?bmp.height:bmp.width,H=turned?bmp.width:bmp.height;
  // 폰이 느리면 몸 찾기는 몇 번에 한 번만 한다 (몸은 천천히 움직인다)
  const every=cost>70?3:cost>40?2:1;let poseMs=0;
  if(!lastPose||++skip>=every){
    skip=0;lastPose=findBody(bmp,W,H,t,t0);poseMs=performance.now()-t0;
    // 홈 화면 앱에서 카메라가 옆으로 누워 오는 아이폰이 있어, 사람이 안 보이면 돌려 가며 찾는다
    if(upright)lastFound=t0;else if(t0-lastFound>2500){rot={0:90,90:270,270:0}[rot];lastFound=t0;}
  }
  const out={type:'result',t,W,H,rot,pose:lastPose,hand:null,side:player?player.side:null,lock:player?lockId:0,raising:waiting.length>0};
  if(lastPose&&player){
    const q=lastPose,p=player,other=p.side==='L'?'R':'L';
    // 처음 든 손을 계속 쓴다. 그 손을 내리고 다른 손을 들었을 때만 바꾼다
    if(isUp(q,p.side,.6)||holding||!isUp(q,other,.35))p.restAt=0;
    else if(!p.restAt)p.restAt=t0;else if(t0-p.restAt>350){p.side=other;p.restAt=0;}
    out.side=p.side;
    const w=wristOf(q,p.side),e=p.side==='L'?q.le:q.re,k=p.side==='L'?q.lk:q.rk;
    out.wrist={x:(w.x+k.x)/2,y:(w.y+k.y)/2,v:w.v};
    const R=Math.max(Math.hypot(w.x-e.x,w.y-e.y),q.sw*.7)*1.35;
    const ax=w.x+(w.x-e.x)*.35,ay=w.y+(w.y-e.y)*.35;
    draw(cx,256,256,bmp,W,H,ax-R/2,ay-R/2,R,R);
    const r=hand.detect(crop);
    if(r.landmarks.length){const l=r.landmarks[0],P=i=>({x:ax-R/2+l[i].x*R,y:ay-R/2+l[i].y*R});
      const a=P(0),b=P(5),c=P(17);
      // 옆 사람 손이 끼어들면 손목 자리가 맞지 않으므로 쓰지 않는다
      if(Math.hypot(a.x-w.x,a.y-w.y)<R*.4)out.hand={x:(a.x+b.x+c.x)/3,y:(a.y+b.y+c.y)/3,open:openness(r.worldLandmarks[0])};}
  }
  bmp.close();out.ms=performance.now()-t0;out.poseMs=poseMs;cost=cost?cost*.9+out.ms*.1:out.ms;postMessage(out);
}
self.onmessage=async e=>{const m=e.data;
  try{
    if(m.type==='init')await init(m);
    else if(m.type==='frame'){holding=m.holding;if(m.fresh){lastPose=null;player=null;waiting=[];}frame(m.bmp,m.t);}
  }catch(err){postMessage({type:'error',where:m.type,message:String(err&&err.message||err)});}
};
