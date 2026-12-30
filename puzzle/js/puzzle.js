/* 퍼즐 규칙. 좌표는 1600×900 그림 기준. 그리기와 카메라를 모른다. */
export const W=1600,H=900;
export const REACH=240,PULL=300,SNAP=150;  // 잡히는 거리, 자석이 당기기 시작하는 거리, 달라붙는 거리 (2026-12-30 견본에서 확인받은 값)
const EARLY=900;                            // 조각에 닿기 전에 미리 쥐었어도 이 시간 안이면 잡힌다
const D=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export class Puzzle{
  // pieces:[{id,x,y,size}] x,y는 맞는 자리. homes: 조각이 나와서 기다리는 자리(이 수만큼만 한꺼번에 나온다)
  constructor(def,on){this.def=def;this.on=on||(()=>{});this.start();}
  start(){
    const mix=a=>a.map(v=>[Math.random(),v]).sort((p,q)=>p[0]-q[0]).map(p=>p[1]);
    this.pieces=mix(this.def.pieces).map(d=>({...d,slot:{x:d.x,y:d.y},out:false,outAt:0,done:false,doneAt:0}));
    this.held=null;this.was=true;this.used=true;this.closedAt=-1e9;   // 앞 화면에서 쥐고 온 주먹으로는 잡지 않는다
    this.finished=0;this.idle=0;this.near=null;
    this.pieces.slice(0,this.def.homes.length).forEach((p,i)=>this.bring(p,this.def.homes[i],0));
  }
  bring(p,home,now){p.x=home.x;p.y=home.y;p.out=true;p.outAt=now;}
  next(now){                                // 하나 맞추면 다음 조각이 가장 빈 자리에 나온다
    const p=this.pieces.find(q=>!q.out);if(!p)return;
    const rest=this.pieces.filter(q=>q.out&&!q.done),room=h=>Math.min(1e4,...rest.map(q=>D(q,h)));
    this.bring(p,this.def.homes.reduce((a,b)=>room(b)>room(a)?b:a),now);this.on('bring',p);
  }
  // hand:{x,y,closed,active}  active=손을 들고 있음
  tick(hand,now,dt){
    const left=this.pieces.filter(p=>p.out&&!p.done);
    const close=hand.closed&&!this.was;if(close){this.closedAt=now;this.used=false;}this.was=hand.closed;
    this.near=null;
    if(!this.held&&hand.active&&left.length){
      const n=left.reduce((a,b)=>D(a,hand)<D(b,hand)?a:b);
      if(D(n,hand)<REACH){this.near=n;
        if(hand.closed&&!this.used&&now-this.closedAt<EARLY){this.held=n;this.used=true;this.near=null;this.idle=0;
          this.pieces.push(...this.pieces.splice(this.pieces.indexOf(n),1));this.on('grab',n);}}
    }
    const p=this.held;
    if(p){
      const d=D(hand,p.slot);
      if(!hand.closed&&d>=PULL){this.held=null;p.x=Math.min(W-130,Math.max(130,p.x));p.y=Math.min(H-120,Math.max(120,p.y));this.on('drop',p);}
      else if(d<SNAP||!hand.closed){this.held=null;p.done=true;p.doneAt=now;this.idle=0;this.on('snap',p);
        if(this.pieces.every(q=>q.done)){this.finished=now;this.on('win');}else this.next(now);}
      else{
        const k=d<PULL?Math.pow((PULL-d)/(PULL-SNAP),1.2)*.75:0,tx=hand.x+(p.slot.x-hand.x)*k,ty=hand.y+(p.slot.y-hand.y)*k,e=1-Math.exp(-dt*18);
        p.x+=(tx-p.x)*e;p.y+=(ty-p.y)*e;
      }
    }
    for(const q of this.pieces)if(q.done){const e=1-Math.exp(-dt*16);q.x+=(q.slot.x-q.x)*e;q.y+=(q.slot.y-q.y)*e;}
    this.idle+=dt;
  }
}
/* 손으로 고르기: 그림 위에서 주먹을 hold초 쥐고 있으면 골라진다. 펴면 취소. */
export class Chooser{
  constructor(){this.set([]);}
  set(targets){this.targets=targets;this.cur=null;this.p=0;this.ready=false;this.was=false;}
  tick(hand,dt){                            // 골라지면 그 대상을 돌려준다
    const inside=(t,pad)=>Math.abs(hand.x-t.x)<t.w/2+pad&&Math.abs(hand.y-t.y)<t.h/2+pad+(t.tall||0);   // tall: 한 줄일 때 위아래로 더 넓게 본다
    const start=hand.closed&&!this.was;this.was=hand.closed;
    if(!hand.active){this.cur=null;this.p=0;return null;}
    if(!hand.closed)this.ready=true;        // 앞 화면에서 쥐고 있던 주먹으로는 고르지 않는다
    if(!(this.cur&&inside(this.cur,this.p>0?100:20))){
      const n=this.targets.filter(t=>inside(t,20)).sort((a,b)=>Math.hypot(a.x-hand.x,a.y-hand.y)-Math.hypot(b.x-hand.x,b.y-hand.y))[0]||null;
      if(n!==this.cur){this.cur=n;this.p=0;this.armed=false;}
    }
    const c=this.cur;if(!c){this.p=0;return null;}
    if(start||!c.strict)this.armed=true;    // strict: 그 위에서 새로 쥔 주먹만 (놀이 중 나가기 버튼)
    if(hand.closed&&this.ready&&this.armed){this.p+=dt/c.hold;if(this.p>=1){this.p=0;this.ready=false;return c;}}
    else{this.p=Math.max(0,this.p-dt*4);if(!hand.closed)this.armed=false;}
    return null;
  }
}
