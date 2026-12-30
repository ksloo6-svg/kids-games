/* 퍼즐 규칙. 좌표는 1600×900 그림 기준. 그리기와 카메라를 모른다. */
export const W=1600,H=900;
export const REACH=240,PULL=300,SNAP=150;  // 잡히는 거리, 자석이 당기기 시작하는 거리, 달라붙는 거리
const EARLY=900;                            // 조각에 닿기 전에 미리 쥐었어도 이 시간 안이면 잡힌다
const D=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export class Puzzle{
  constructor(def,on){this.def=def;this.on=on||(()=>{});this.start();}
  start(){
    const h=this.def.homes.map((p,i)=>({p,k:Math.random()})).sort((a,b)=>a.k-b.k).map(o=>o.p);
    this.pieces=this.def.pieces.map((d,i)=>({...d,x:h[i].x,y:h[i].y,slot:{x:d.x,y:d.y},done:false,doneAt:0}));
    this.held=null;this.was=false;this.closedAt=-1e9;this.used=false;this.finished=0;this.idle=0;this.near=null;
  }
  // hand:{x,y,closed,active}  active=손을 들고 있음
  tick(hand,now,dt){
    const left=this.pieces.filter(p=>!p.done);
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
      else if(d<SNAP||!hand.closed){this.held=null;p.done=true;p.doneAt=now;this.on('snap',p);
        if(this.pieces.every(q=>q.done)){this.finished=now;this.on('win');}}
      else{
        const k=d<PULL?Math.pow((PULL-d)/(PULL-SNAP),1.2)*.75:0,tx=hand.x+(p.slot.x-hand.x)*k,ty=hand.y+(p.slot.y-hand.y)*k,e=1-Math.exp(-dt*18);
        p.x+=(tx-p.x)*e;p.y+=(ty-p.y)*e;p.pull=k;
      }
    }
    for(const q of this.pieces)if(q.done){const e=1-Math.exp(-dt*16);q.x+=(q.slot.x-q.x)*e;q.y+=(q.slot.y-q.y)*e;}
    this.idle+=dt;
  }
}
export const SEA={bg:'sea',pieces:[{id:'turtle',x:800,y:250,w:330},{id:'octo',x:600,y:560,w:320},{id:'fish',x:1010,y:560,w:310}],
  homes:[{x:210,y:250},{x:1390,y:250},{x:1390,y:620}]};
