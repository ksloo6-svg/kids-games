/* 인식 결과(카메라 좌표)를 놀이용 손(화면 0~1 위치, 쥠/폄)으로 바꾼다. 화면·카메라와 상관없는 계산만 있다. */
const CLOSE=1.38,OPEN=1.55;            // 손가락 끝이 손목에서 얼마나 먼가 (주먹 약 1.0, 편 손 약 1.8)
const CLOSE_MS=90,OPEN_MS=200;         // 이만큼 이어져야 바뀐다. 실수로 떨어뜨리지 않게 펼 때를 더 길게
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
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
  reset(){this.S=0;this.cx=this.cy=null;this.x=.5;this.y=.5;this.closed=false;this.raised=false;this.person=false;this.seen=0;this.since=0;this.want=false;this.last=0;this.side=null;this.lock=0;this.open=null;this.fx.reset();this.fy.reset();}
  update(r,now){
    const dt=clamp((now-this.last)/1000,.01,.25);this.last=now;
    if(r.lock&&r.lock!==this.lock){this.reset();this.lock=r.lock;this.last=now;}   // 새 사람이면 처음부터
    this.person=!!r.pose;if(!r.pose)return this;
    const p=r.pose,mx=(p.ls.x+p.rs.x)/2,my=(p.ls.y+p.rs.y)/2,sw=Math.hypot(p.ls.x-p.rs.x,p.ls.y-p.rs.y);
    // 몸통 길이가 자. 멀리 서도 가까이 서도 같은 만큼 팔을 움직이면 된다
    const torso=Math.min(p.lh.v,p.rh.v)>.5?Math.hypot((p.lh.x+p.rh.x)/2-mx,(p.lh.y+p.rh.y)/2-my):0;
    const S=clamp(torso||sw*1.4,sw*1.05,sw*2.4);
    const e=this.S?1-Math.exp(-dt/.6):1;this.S+=(S-this.S)*e;
    if(this.cx===null){this.cx=mx;this.cy=my;}const c=1-Math.exp(-dt/.25);this.cx+=(mx-this.cx)*c;this.cy+=(my-this.cy)*c;
    const h=r.hand||(r.wrist&&r.wrist.v>.3?r.wrist:null);
    if(!h){return this;}
    if(r.side!==this.side){this.side=r.side;this.fx.reset();this.fy.reset();}
    const side=r.side==='L'?1:-1;          // 거울처럼 보이게 좌우를 뒤집는다
    const u=.5-(h.x-(this.cx+side*.3*this.S))/(1.9*this.S);
    const v=(h.y-(this.cy-.95*this.S))/(1.45*this.S);
    this.raised=h.y<this.cy+(this.raised?.65:.5)*this.S;   // 가슴 아래로 내리면 쉬는 손
    this.x=clamp(this.fx.next(u,dt),0,1);this.y=clamp(this.fy.next(v,dt),0,1);this.seen=now;
    if(r.hand){
      this.open=r.hand.open;
      const w=this.closed?r.hand.open<OPEN:r.hand.open<CLOSE;
      if(w===this.closed)this.since=now;
      else if(now-this.since>=(w?CLOSE_MS:OPEN_MS)){this.closed=w;this.since=now;}
    }else this.since=now;                  // 손 모양이 안 보이면 하던 대로 둔다
    return this;
  }
}
