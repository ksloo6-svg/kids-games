/* 카메라 그림에서 몸과 손을 찾는 일꾼(Web Worker).
   1) 몸(pose)에서 두 손목을 찾고 2) 든 손의 손목 둘레만 원본 화질로 잘라 확대해 손 모양을 본다.
   그래서 2m 떨어져 손이 작게 찍혀도 주먹과 편 손을 구분한다. 그림은 이 안에서만 쓰고 버린다. */
// 인식 도구가 바깥 서버와 통신하지 못하게 막는다
const realFetch=self.fetch.bind(self);
self.fetch=(u,o)=>{const url=new URL(typeof u==='string'?u:(u.url||String(u)),self.location.href);
  return url.origin===self.location.origin?realFetch(u,o):Promise.reject(new Error('blocked'));};
if(self.XMLHttpRequest)self.XMLHttpRequest=undefined;

let pose=null,hand=null,rot=0,locked=false,startAt=0,lastFound=0,side=null,lastPose=null,skip=0,cost=0,ts=0,holding=false;
const small=new OffscreenCanvas(640,360),sx=small.getContext('2d',{willReadFrequently:true});
const crop=new OffscreenCanvas(256,256),cx=crop.getContext('2d',{willReadFrequently:true});
sx.imageSmoothingQuality=cx.imageSmoothingQuality='high';

async function init(m){
  const {PoseLandmarker,HandLandmarker}=await import('../vendor/vision_bundle.mjs');
  // 도구를 두 번 켜는데, 첫 번째가 끝나면 부품(ModuleFactory)을 치워 버려서 매번 다시 건네준다
  const factory=(await import('../vendor/vision_wasm_module_internal.js')).default;
  const files=()=>(self.ModuleFactory=factory,{wasmLoaderPath:new URL('../vendor/vision_wasm_module_internal.js',import.meta.url).href,wasmBinaryPath:URL.createObjectURL(new Blob([m.wasm],{type:'application/wasm'}))});
  const opt=buf=>({baseOptions:{modelAssetBuffer:new Uint8Array(buf),delegate:m.gpu?'GPU':'CPU'}});
  pose=await PoseLandmarker.createFromOptions(files(),{...opt(m.pose),runningMode:'VIDEO',numPoses:1,minPoseDetectionConfidence:.4,minTrackingConfidence:.4});
  hand=await HandLandmarker.createFromOptions(files(),{...opt(m.hand),runningMode:'IMAGE',numHands:1,minHandDetectionConfidence:.35,minHandPresenceConfidence:.35});
  postMessage({type:'ready'});
}
// 원본 그림의 (x,y,크기) 둘레를 회전까지 바로잡아 캔버스에 그린다. W,H는 바로잡은 뒤의 크기
function draw(ctx,cw,ch,bmp,W,H,x,y,w,h){
  ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#888';ctx.fillRect(0,0,cw,ch);
  ctx.setTransform(cw/w,0,0,ch/h,-x*cw/w,-y*ch/h);
  if(rot===90){ctx.translate(W,0);ctx.rotate(Math.PI/2);}
  else if(rot===270){ctx.translate(0,H);ctx.rotate(-Math.PI/2);}
  ctx.drawImage(bmp,0,0);
}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,(a.z||0)-(b.z||0));
function openness(l){let s=0;for(const [t,m] of [[8,5],[12,9],[16,13],[20,17]])s+=dist(l[t],l[0])/dist(l[m],l[0]);return s/4;}

function frame(bmp,t){
  const t0=performance.now();if(!startAt)startAt=lastFound=t0;
  const turned=rot===90||rot===270,W=turned?bmp.height:bmp.width,H=turned?bmp.width:bmp.height;
  // 폰이 느리면 몸 찾기는 몇 번에 한 번만 한다 (몸은 천천히 움직인다)
  const every=cost>70?3:cost>40?2:1;let poseMs=0;
  if(!lastPose||++skip>=every){
    skip=0;const k=640/Math.max(W,H);small.width=Math.round(W*k);small.height=Math.round(H*k);
    draw(sx,small.width,small.height,bmp,W,H,0,0,W,H);ts=Math.max(ts+1,Math.round(t));
    const l=pose.detectForVideo(small,ts).landmarks[0];lastPose=null;
    if(l){const p=i=>({x:l[i].x*W,y:l[i].y*H,v:l[i].visibility});
      const q={ls:p(11),rs:p(12),le:p(13),re:p(14),lw:p(15),rw:p(16),lh:p(23),rh:p(24),nose:p(0),lk:p(19),rk:p(20)};
      const shy=(q.ls.y+q.rs.y)/2;
      const down=(q.lh.y+q.rh.y)/2-shy,lean=Math.abs((q.lh.x+q.rh.x-q.ls.x-q.rs.x)/2);
      if(q.nose.y<shy&&down>lean*1.2&&Math.min(q.ls.v,q.rs.v)>.4){lastPose=q;lastFound=t0;locked=true;}}
    poseMs=performance.now()-t0;
    // 홈 화면 앱에서 카메라가 옆으로 누워 오는 아이폰이 있어, 사람이 안 보이면 돌려 가며 찾는다
    if(!lastPose&&!locked&&t0-lastFound>2500){rot={0:90,90:270,270:0}[rot];lastFound=t0;}
  }
  const out={type:'result',t,W,H,rot,pose:lastPose,hand:null,side};
  if(lastPose){
    const q=lastPose,sw=Math.hypot(q.ls.x-q.rs.x,q.ls.y-q.rs.y);
    // 더 높이 든 손을 쓴다. 조각을 든 동안에는 손을 바꾸지 않는다
    const up=q.lw.y<q.rw.y?'L':'R';
    if(!side||(!holding&&up!==side&&Math.abs(q.lw.y-q.rw.y)>sw*.35))side=up;
    out.side=side;
    const w=side==='L'?q.lw:q.rw,e=side==='L'?q.le:q.re,k=side==='L'?q.lk:q.rk;
    out.wrist={x:(w.x+k.x)/2,y:(w.y+k.y)/2,v:w.v};
    const R=Math.max(Math.hypot(w.x-e.x,w.y-e.y),sw*.7)*1.35;
    const ax=w.x+(w.x-e.x)*.35,ay=w.y+(w.y-e.y)*.35;
    draw(cx,256,256,bmp,W,H,ax-R/2,ay-R/2,R,R);
    const r=hand.detect(crop);
    if(r.landmarks.length){const l=r.landmarks[0],P=i=>({x:ax-R/2+l[i].x*R,y:ay-R/2+l[i].y*R});
      const a=P(0),b=P(5),c=P(17);out.hand={x:(a.x+b.x+c.x)/3,y:(a.y+b.y+c.y)/3,open:openness(r.worldLandmarks[0])};}
  }
  bmp.close();out.ms=performance.now()-t0;out.poseMs=poseMs;cost=cost?cost*.9+out.ms*.1:out.ms;postMessage(out);
}
self.onmessage=async e=>{const m=e.data;
  try{
    if(m.type==='init')await init(m);
    else if(m.type==='frame'){holding=m.holding;if(m.fresh){lastPose=null;side=null;}frame(m.bmp,m.t);}
  }catch(err){postMessage({type:'error',where:m.type,message:String(err&&err.message||err)});}
};
