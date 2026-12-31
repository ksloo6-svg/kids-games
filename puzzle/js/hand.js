/* 인식 결과(카메라 좌표)를 놀이용 손(화면 0~1 위치, 쥠/폄)으로 바꾼다. 화면·카메라와 상관없는 계산만 있다. */
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const CLOSE=1.38,OPEN=1.55;            // 손가락 끝이 손목에서 얼마나 먼가 (주먹 약 1.0, 편 손 약 1.8)
const AHEAD=60;                        // 찍고 나서 이만큼(ms)까지는 앞을 내다본다
const CLOSE_MS=90,OPEN_MS=200;         // 이만큼 이어져야 바뀐다. 실수로 떨어뜨리지 않게 펼 때를 더 길게
/* 아이 손: 손가락이 짧고 힘을 덜 줘서 편 손이 1.5, 살짝 쥔 주먹이 1.4쯤 나오기도 한다(2026-12-31 아이 사진으로 잼).
   그래서 그 아이가 방금 편 만큼·쥔 만큼과 견줘, 확 줄면 쥔 것, 확 늘면 편 것으로 본다. 위 기준보다 너그러워질 뿐 엄해지지는 않는다 */
const closeAt=hi=>clamp(hi*.77,CLOSE,1.46),openAt=lo=>clamp(lo+.5,1.42,OPEN);
// 천천히 움직일 땐 떨림을 잡고 빠르게 움직일 땐 바로 따라가는 필터 (One Euro)
class Euro{
  constructor(min=1.1,beta=5){this.min=min;this.beta=beta;this.x=null;this.dx=0;}
  next(v,dt){if(this.x===null){this.x=v;return v;}
    const a=f=>{const r=2*Math.PI*f*dt;return r/(r+1);};
    const d=(v-this.x)/dt;this.dx+=(d-this.dx)*a(1);this.x+=(v-this.x)*a(this.min+this.beta*Math.abs(this.dx));return this.x;}
  reset(){this.x=null;this.dx=0;}
}
export class HandTracker{
  constructor(){this.fx=new Euro();this.fy=new Euro();this.reset();}
  reset(){this.S=0;this.cx=this.cy=null;this.x=.5;this.y=.5;this.vx=this.vy=0;this.t=0;this.closed=false;this.raised=false;this.person=false;this.seen=0;this.since=0;this.last=0;this.side=null;this.lock=0;this.open=null;this.hi=1.7;this.lo=1;this.handAt=-1e9;this.bodyAt=null;this.gap=60;this.fx.reset();this.fy.reset();}
  // r.t는 카메라가 그 장면을 찍은 때. 인식이 끝난 때가 아니라 찍은 때로 재야 빠르기가 맞는다
  update(r,now){
    if(r.lock&&r.lock!==this.lock){this.reset();this.lock=r.lock;}   // 새 사람이면 처음부터
    this.person=!!r.pose;if(!r.pose)return this;
    const p=r.pose;
    if(p.at===undefined||p.at!==this.bodyAt){   // 몸은 가끔만 새로 본다
      const mx=(p.ls.x+p.rs.x)/2,my=(p.ls.y+p.rs.y)/2,sw=Math.hypot(p.ls.x-p.rs.x,p.ls.y-p.rs.y),dt=clamp((r.t-(this.bodyT||0))/1000,.01,.4);this.bodyAt=p.at;this.bodyT=r.t;
      // 몸통 길이가 자. 멀리 서도 가까이 서도 같은 만큼 팔을 움직이면 된다
      const torso=Math.min(p.lh.v,p.rh.v)>.5?Math.hypot((p.lh.x+p.rh.x)/2-mx,(p.lh.y+p.rh.y)/2-my):0;
      const S=clamp(torso||sw*1.4,sw*1.05,sw*2.4),e=this.S?1-Math.exp(-dt/.6):1;this.S+=(S-this.S)*e;
      if(this.cx===null){this.cx=mx;this.cy=my;}const c=1-Math.exp(-dt/.25);this.cx+=(mx-this.cx)*c;this.cy+=(my-this.cy)*c;
    }
    if(r.hand)this.handAt=r.t;
    const h=r.hand||(r.t-this.handAt>160&&r.wrist&&r.wrist.v>.3?r.wrist:null);   // 몸만 본 장면에서는 손을 옮기지 않는다
    if(!h){if(r.track)this.seen=now;return this;}
    const jump=r.side!==this.side||r.t-this.t>600;if(jump){this.side=r.side;this.fx.reset();this.fy.reset();this.vx=this.vy=0;}
    const dt=clamp((r.t-this.t)/1000,.01,.25);if(!jump)this.gap+=(dt*1000-this.gap)*.1;
    const side=r.side==='L'?1:-1;          // 거울처럼 보이게 좌우를 뒤집는다
    const u=.5-(h.x-(this.cx+side*.3*this.S))/(1.7*this.S);
    const v=(h.y-(this.cy-.85*this.S))/(1.32*this.S);
    this.raised=h.y<this.cy+(this.raised?.8:.55)*this.S;   // 배 아래로 내리면 쉬는 손
    const x=clamp(this.fx.next(u,dt),0,1),y=clamp(this.fy.next(v,dt),0,1);
    if(!jump){const k=1-Math.exp(-dt/.045);this.vx+=((x-this.x)/dt-this.vx)*k;this.vy+=((y-this.y)/dt-this.vy)*k;}
    this.x=x;this.y=y;this.t=r.t;this.seen=now;
    if(r.hand){
      const o=this.open=r.hand.open;
      if(this.closed)this.lo+=(o-this.lo)*(o<this.lo?.5:.02);else this.hi+=(o-this.hi)*(o>this.hi?.35:.03);
      const w=this.closed?o<openAt(this.lo):o<closeAt(this.hi);
      if(w===this.closed)this.since=r.t;
      else if(r.t-this.since>=(w?CLOSE_MS:OPEN_MS)){this.closed=w;this.since=r.t;if(w)this.lo=o;else this.hi=Math.max(1.55,o);}
    }else if(r.t-this.handAt>250)this.since=r.t;   // 손 모양이 한동안 안 보이면 하던 대로 둔다
    return this;
  }
}
/* 화면의 손: 인식은 1초에 10~30번뿐이라 그대로 그리면 뚝뚝 끊긴다. 움직이던 빠르기로 앞을 내다보고, 용수철처럼 부드럽게 따라간다 */
export class Glide{
  constructor(){this.x=.5;this.y=.5;this.u=this.v=0;}
  jump(x,y){this.x=x;this.y=y;this.u=this.v=0;}
  step(tr,now,dt){
    const soft=clamp(tr.gap*.001,.04,.1),lead=Math.min(AHEAD+tr.gap,Math.max(0,now-tr.t))/1000*.55;   // 인식이 느린 폰일수록 더 부드럽게
    const tx=clamp(tr.x+tr.vx*lead,0,1),ty=clamp(tr.y+tr.vy*lead,0,1),w=2/soft,n=Math.max(1,Math.ceil(dt/.009)),h=dt/n;
    for(let i=0;i<n;i++){this.u+=(w*w*(tx-this.x)-2*w*this.u)*h;this.v+=(w*w*(ty-this.y)-2*w*this.v)*h;this.x+=this.u*h;this.y+=this.v*h;}
    this.x=clamp(this.x,0,1);this.y=clamp(this.y,0,1);
  }
}
