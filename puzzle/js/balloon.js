/* 퍼즐을 다 맞춘 뒤의 색풍선 터뜨리기(2026-12-30 강산님 요청). 규칙만 있고 그리기는 모른다. 좌표는 1600×900 그림 기준.
   쥐지 않아도 손이 닿기만 하면 터진다. 실패는 없고, 놓친 풍선은 그냥 날아간다. */
const N=18,EVERY=.6,TOUCH=62,LANES=[250,430,610,790,970,1150,1330];   // 모두 몇 개, 몇 초마다, 손이 풍선 가장자리에서 이만큼 떨어져도 터짐
export class Balloons{
  constructor(top,bottom,on){this.top=top;this.bottom=bottom;this.on=on;this.list=[];this.left=N;this.wait=0;this.popped=0;this.over=false;this.last=null;this.lane=-1;this.color=-1;this.t=0;}
  add(){
    const pick=(n,old)=>{let i;do i=Math.random()*n|0;while(i===old);return i;};
    this.lane=pick(LANES.length,this.lane);this.color=pick(6,this.color);const r=92+Math.random()*24;
    this.list.push({c:this.color,r,x0:LANES[this.lane]+Math.random()*60-30,x:0,y:this.bottom+r*1.3,v:165+Math.random()*75,p:Math.random()*7,rot:0});this.left--;
  }
  tick(hand,dt){
    if(this.over)return;this.t+=dt;this.wait-=dt;
    if(this.left&&this.wait<=0){this.add();this.wait=EVERY;}
    const a=hand.active?{x:hand.x,y:hand.y}:null,b=this.last||a;this.last=a;
    for(const o of [...this.list]){
      o.y-=o.v*dt;o.x=o.x0+Math.sin(this.t*1.1+o.p)*34;o.rot=Math.sin(this.t*1.1+o.p+1.2)*.09;
      let hit=false;
      if(a&&o.y<this.bottom+20){            // 손이 빨리 지나가도 놓치지 않게, 지나온 길 전체로 본다
        const dx=a.x-b.x,dy=a.y-b.y,l=dx*dx+dy*dy,u=l?Math.min(1,Math.max(0,((o.x-b.x)*dx+(o.y-b.y)*dy)/l)):0;
        hit=Math.hypot(b.x+dx*u-o.x,b.y+dy*u-o.y)<o.r+TOUCH;
      }
      if(hit||o.y<this.top-o.r*2){this.list.splice(this.list.indexOf(o),1);if(hit){this.popped++;this.on(o,this.popped);}}
    }
    if(!this.left&&!this.list.length)this.over=true;
  }
}
