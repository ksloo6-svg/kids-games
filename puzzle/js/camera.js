/* 카메라를 켜고, 인식 일꾼에게 그림을 한 장씩 넘긴다. */
const FILES={wasm:'vision.wasm.gz',pose:'pose.task.gz',hand:'hand.task.gz'},TOTAL=14065072;
let worker=null,awake=false,ready=null,busy=false,fresh=true,stream=null,running=false,onResult=()=>{},holding=()=>false;
export const video=document.createElement('video');video.playsInline=true;video.muted=true;video.setAttribute('playsinline','');
export const supported=()=>!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia&&window.Worker&&window.OffscreenCanvas&&window.DecompressionStream&&window.createImageBitmap);

async function get(name,add){
  const r=await fetch('vendor/'+name);if(!r.ok)throw new Error(name+' '+r.status);
  // 파일은 압축된 채로 두고 여기서 푼다. 받은 만큼 진행 그림을 채운다
  const count=new TransformStream({transform(c,k){add(c.byteLength);k.enqueue(c);}});
  return new Response(r.body.pipeThrough(count).pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
export function load(progress){
  if(ready)return ready;
  let n=0;const add=b=>{n+=b;progress(Math.min(1,n/TOTAL));};
  ready=(async()=>{
    const [wasm,pose,hand]=await Promise.all(Object.values(FILES).map(f=>get(f,add)));
    worker=new Worker(new URL('./recog.worker.js?v=8',import.meta.url),{type:'module'});
    await new Promise((ok,no)=>{
      const t=setTimeout(()=>no(new Error('worker timeout')),45000);
      worker.onerror=e=>{clearTimeout(t);no(new Error('worker '+(e.message||'')));};
      worker.onmessage=e=>{clearTimeout(t);e.data.type==='ready'?ok():no(new Error(e.data.message));};
      worker.postMessage({type:'init',wasm,pose,hand,gpu:/[?&]gpu/.test(location.search)},[wasm,pose,hand]);
    });
    awake=true;worker.onerror=null;worker.onmessage=e=>{busy=false;if(waiting)pump();if(e.data.type==='result'){if(running)onResult(e.data);}else console.warn(e.data.message);};
  })();
  ready.catch(()=>{ready=null;if(worker)worker.terminate();worker=null;awake=false;});
  return ready;
}
export async function start(cb,isHolding){
  onResult=cb;holding=isHolding;
  const s=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'user',width:{ideal:1280},height:{ideal:720},frameRate:{ideal:30}}});
  stop();stream=s;video.srcObject=stream;await video.play();running=true;fresh=true;next();
}
export function stop(){running=false;if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;}
let waiting=false,shotAt=0;              // 인식하는 동안 새 장면이 와 있으면, 끝나자마자 바로 넘긴다
export const took={grab:0};
function next(){
  if(!running)return;
  const go=()=>{waiting=true;shotAt=performance.now();pump();next();};
  video.requestVideoFrameCallback?video.requestVideoFrameCallback(go):setTimeout(go,33);
}
async function pump(){
  if(busy||!awake||!running||video.readyState<2)return;
  busy=true;waiting=false;const at=shotAt,b=performance.now();
  try{const bmp=await createImageBitmap(video);took.grab+=(performance.now()-b-took.grab)*.1;worker.postMessage({type:'frame',bmp,t:at,holding:holding(),fresh},[bmp]);fresh=false;}
  catch(e){busy=false;}
}
