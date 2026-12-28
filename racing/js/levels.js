/* 레벨: 길 조각을 이어 붙이고 코인·장애물 자리를 적는다. 1~5는 직접 짠 길, 그다음은 장소별 조각을 섞는다. */
import {Path,HW,ROAD,PIPE,TUBE,AIR} from './track.js';
import {ORDER,rng} from './world.js';
export const START=16,GATE=50;

class Maker{
  constructor(lv,seed){this.lv=lv;this.P=new Path();this.r=rng(seed);this.it=[];this.arches=[];this.noWall=[];this.loops=[];this.H=0;this.hard=Math.min(1,(lv-1)/14);this.theme=ORDER[(lv-1)%ORDER.length];}
  get n(){return this.P.n;}
  road(len,o={}){this.H+=o.turn||0;return this.P.add(len,o);}
  add(t,s,u,o){this.it.push(Object.assign({t,s,u,h:0},o||{}));return this;}
  // 코인 한 줄: 옆으로 물결치거나 비스듬히
  coins(s,n,u0=0,u1=u0,o={}){for(let i=0;i<n;i++){const t=n>1?i/(n-1):0;this.add('coin',s+i*(o.gap||3.4),(u0+(u1-u0)*t)+(o.wave||0)*Math.sin(t*Math.PI*2),{h:(o.h||0)+(o.arc||0)*Math.sin(t*Math.PI)});}return this;}
  pad(s,u=0){return this.add('pad',s,u);}
  start(){this.road(118,{pitch:-1.6,cliff:.45});this.coins(78,7,-2.4,2.4);}
  finish(){
    this.road(30,{});const f=this.n+58;this.coins(this.n+4,8,0,0,{wave:2.6});this.road(118,{pitch:-.6,cliff:.5});this.end=f;this.road(150,{pitch:-1,cliff:.5});}
  sign(){if(this.H>45)return -1;if(this.H<-45)return 1;return this.r()<.5?-1:1;}
  curve(deg,len,o={}){return this.road(len,Object.assign({turn:deg,cliff:.8},o));}
  bend(){const d=this.sign()*this.r(38,72),s=this.n;this.curve(d,this.r(70,95),{pitch:this.r(-3,1.5)});this.coins(s+22,7,-d/30,d/26);return this;}
  helix(dir,deg=330,len=215){const s=this.n;this.road(len,{turn:dir*deg,pitch:-4.6});this.coins(s+46,8,dir*1.5,dir*1.5);this.coins(s+130,8,-dir*2.5,dir*2.5);this.pad(s+108,dir*1.8);}
  bowl(len=140,ball='ball',n=9){const s=this.n;this.road(len,{kind:PIPE,R:19,hw:15.5,tex:0,turn:this.sign()*22,pitch:-2.2});for(let i=0;i<n;i++)this.add(ball,s+42+i*(len-54)/n,this.r(-8,8),{v:i%3});this.coins(s+14,6,-7,-3);this.coins(s+len*.55,6,7,3);}
  tube(len,o={}){
    const s=this.n,d=o.turn===undefined?this.sign()*this.r(40,75):o.turn;this.road(len,Object.assign({kind:TUBE,tex:1,pitch:-2.6,turn:d,cliff:1},o,{turn:d}));const n=o.fans||0;
    for(let i=0;i<n;i++)this.add('fan',s+66+i*(len-86)/Math.max(1,n),0,{w:(i%2?-1:1)*(.55+.35*this.hard),a:this.r(0,6)});
    for(let i=0;i<Math.max(2,n);i++){const a=(i%2?1:-1)*this.r(4,10);this.coins(s+30+i*(len-60)/Math.max(2,n),6,a*.3,a);}return s;
  }
  jump(o={}){
    const up=o.up||13,air=o.air||44,s=this.n;this.noWall.push([s-10,s+air+60]);this.road(26,{pitch:t=>up*Math.min(1,t*1.5),ap:0,drop:o.drop||0});this.pad(this.n-13,0);
    const a=this.n;this.road(air,{kind:AIR,pitch:t=>up+5-(up*2+12)*t,ap:0,drop:o.drop||0});this.road(34,{pitch:t=>-(up-2)*(1-t)*(1-t),ap:0,drop:o.drop||0});this.coins(a+4,8,0,0,{gap:(air-8)/7,h:.7});this.add('air',a,0,{len:air});return a;
  }
  loop(){const s=this.n,d=this.r()<.5?-1:1;this.noWall.push([s-24,s+130]);this.loops.push([s-60,s+200]);this.pad(s-16,0);this.road(22,{ap:0});this.road(94,{loop:360,drift:d*17.5,ap:0,bank:0});this.road(20,{ap:0});this.coins(s+34,12,0,0,{gap:6.2});return s;}
  drums(n=3,kind='drum'){const s=this.n;this.road(40+n*30,{pitch:kind==='log'?2.2:0,cliff:.6});for(let i=0;i<n;i++){const u=[-3.9,0,3.9][this.r(0,3)|0];this.add(kind,s+40+i*30,u,{dir:-1});const o=u<=0?3.6:-3.6;this.coins(s+34+i*30,4,o,o);}}
  hammers(n=3){const s=this.n;this.road(34+n*30,{cliff:.9,turn:this.sign()*14});for(let i=0;i<n;i++){this.add('hammer',s+32+i*30,0,{a:this.r(0,6),w:1.25+.35*this.hard});this.coins(s+44+i*30,4,i%2?3.4:-3.4);}}
  cubes(n=2){const s=this.n;this.road(36+n*38,{});for(let i=0;i<n;i++){const g=[-4.2,0,4.2][this.r(0,3)|0];this.add('wall',s+36+i*38,0,{gap:g,rows:3+(this.r()<.5?1:0),c:i});this.coins(s+26+i*38,5,g,g);}}
  cones(n=5){const s=this.n;this.road(30+n*11,{});for(let i=0;i<n;i++)this.add('cone',s+18+i*11,(i%2?1:-1)*this.r(1,4.4));this.coins(s+18,n*3,0,0,{wave:-3.2});}
  bridge(len=96){const s=this.n;this.road(24,{cliff:.2,drop:.0});this.road(len,{drop:1,cliff:.1,ap:.0,pitch:t=>-4*Math.cos(t*Math.PI)});this.road(24,{cliff:.4});this.coins(s+36,9,-2.5,2.5,{gap:5});this.pad(s+30,-2.2);this.pad(s+30,2.2);}
  hill(){const s=this.n;this.road(74,{pitch:t=>9*Math.sin(t*Math.PI*2),cliff:.7});this.coins(s+16,6,-2.6,-2.6);this.coins(s+42,6,2.6,2.6);}
  drop(){const s=this.n;this.road(90,{pitch:t=>-15*Math.sin(t*Math.PI),cliff:.6});this.coins(s+20,12,0,0,{gap:4.4,wave:2.4});}
  done(){
    const P=this.P.build(0);
    for(const f of[.33,.68]){for(let s=Math.round(this.end*f);s<this.end-80;s+=6){const near=this.it.some(o=>o.t!=='coin'&&o.t!=='air'&&Math.abs(o.s-s)<20);if(P.kind[s]===ROAD&&P.kind[s+12]===ROAD&&P.kind[s-12]===ROAD&&Math.abs(P.uy[s]-1)<.25&&!near){this.add('nitro',s,this.r()<.5?-2.6:2.6);this.it=this.it.filter(o=>o.t!=='coin'||Math.abs(o.s-s)>4);break;}}}
    const L={lv:this.lv,theme:this.theme,P,items:this.it.filter(o=>o.s<this.end-6),arches:this.arches,noWall:this.noWall,loops:this.loops,gate:GATE,finish:this.end};
    return L;
  }
}
const MADE={
  1(m){ // 하늘 서킷: 큰 나선 → 공 굴러다니는 넓은 길 → 파란 터널
    m.start();m.arches.push({s:m.n+34});m.curve(-58,84,{pitch:-1});m.coins(m.n-50,7,2,-2);m.road(30);m.helix(1);m.road(30);m.bowl(140,'ball',8);m.road(24);m.cones(4);m.curve(36,60,{pitch:-1});m.tube(235,{turn:-68,fans:3});m.road(26);m.pad(m.n-10,-2);m.pad(m.n-10,2);m.jump({up:10,air:38});m.finish();},
  2(m){ // 사막: 협곡 → 출렁다리 → 광산 통로 → 망치
    m.start();m.curve(42,90,{pitch:1.5});m.coins(m.n-56,7,-2,2);m.drums(2);m.curve(-74,110,{pitch:-1,cliff:1});m.coins(m.n-70,8,2,-2);m.bridge(96);m.hammers(3);m.tube(150,{tex:0,turn:46,fans:0,ring:16});m.road(24);m.hill();m.curve(-34,64,{cliff:1});m.jump({up:11,air:42,drop:1});m.finish();},
  3(m){ // 네온: 고리 길 → 상자 벽 → 격자 터널
    m.start();m.arches.push({s:m.n+6,n:'narch'},{s:m.n+30,n:'narch'},{s:m.n+54,n:'narch'});m.road(60);m.coins(m.n-50,8,0,0,{wave:3});m.curve(50,80);m.loop();m.cubes(2);m.curve(-64,90,{pitch:-2});m.coins(m.n-60,8,2,-2);m.tube(210,{tex:0,turn:58,fans:2});m.road(20);m.helix(-1,320,215);m.cubes(1);m.jump({up:12,air:46});m.finish();},
  4(m){ // 정글: 잔디 반원 길 → 통나무 → 큰 점프 → 잔디 터널
    m.start();m.arches.push({s:m.n+10});m.curve(-46,84,{pitch:1});m.coins(m.n-56,7,2,-2);m.pipe(130);m.drums(3,'log');m.curve(58,86,{pitch:-2});m.jump({up:14,air:52});m.curve(-40,64);m.tube(180,{tex:0,turn:-52,fans:1,ring:22});m.road(24);m.drop();m.hill();m.finish();},
  5(m){ // 워터파크: 주황 미끄럼틀 → 큰 내리막 → 비치볼
    m.start();m.curve(48,84);m.coins(m.n-56,7,-2,2);m.tube(170,{tex:0,turn:-66,pitch:-6,fans:1,ring:24});m.road(26);m.drop();m.bowl(150,'ball',10);m.loop();m.curve(-50,80);m.cones(5);m.jump({up:13,air:48});m.tube(150,{tex:0,turn:60,pitch:-4,fans:1,ring:24});m.finish();}
};
Maker.prototype.pipe=function(len=130){const s=this.n;this.road(len,{kind:PIPE,R:9.5,hw:14.2,tex:0,turn:this.sign()*34,pitch:-3});this.coins(s+22,7,-8,-2);this.coins(s+60,7,2,9);this.coins(s+98,6,-3,-9);};
const PIECE={
  sky:['helix','bowl','tube','drums','jump','loop','cones','cubes'],desert:['bridge','hammers','tube','drums','hill','jump','cubes','hammers'],neon:['loop','cubes','tube','helix','jump','drums','cones','loop'],
  jungle:['pipe','log','jump','tube','hill','drop','hammers','pipe'],water:['tube','drop','bowl','loop','jump','cones','tube','drums']};
function piece(m,k){
  const t=m.theme,h=m.hard,n=2+Math.round(h*2);
  if(k==='helix')m.helix(m.r()<.5?-1:1);else if(k==='bowl')m.bowl(m.r(120,155),'ball',7+Math.round(h*5));else if(k==='tube')m.tube(m.r(150,220),{tex:t==='sky'?1:t==='water'?(m.r()<.7?0:1):0,fans:t==='desert'?0:1+Math.round(m.r(0,1)+h),ring:t==='sky'?34:22});
  else if(k==='drums')m.drums(n);else if(k==='log')m.drums(n,'log');else if(k==='jump')m.jump({up:m.r(10,14),air:m.r(38,52),drop:t==='desert'?1:0});else if(k==='cones')m.cones(4+Math.round(h*3));else if(k==='cubes')m.cubes(1+Math.round(h));else if(k==='hammers')m.hammers(n);else m[k]();
}
// 길끼리 너무 가까우면(겹치면) 다시 뽑는다
function overlaps(L,theme){
  const P=L.P,wide=theme==='desert'?64:27,same=(i,j)=>L.loops.some(([a,b])=>i>a&&j<b);for(let i=0;i<P.n;i+=5)for(let j=i+90;j<P.n;j+=5){if(same(i,j))continue;const dx=P.px[i]-P.px[j],dz=P.pz[i]-P.pz[j],dy=Math.abs(P.py[i]-P.py[j]);if(dx*dx+dz*dz<wide*wide&&dy<(theme==='desert'?400:11.5))return true;}
  return false;
}
export function makeLevel(lv){
  if(MADE[lv]){const m=new Maker(lv,lv*31+7);MADE[lv](m);const L=m.done();L.overlap=overlaps(L,m.theme);return L;}
  let L;for(let k=0;k<40;k++){
    const m=new Maker(lv,lv*101+k*7+3),list=PIECE[m.theme].slice();for(let i=list.length-1;i>0;i--){const j=m.r(0,i+1)|0;[list[i],list[j]]=[list[j],list[i]];}
    m.start();const n=5+Math.min(1,m.hard*2|0);let last='';if(m.r()<.8)m.arches.push({s:m.n+12,n:m.theme==='neon'?'narch':m.theme==='desert'?'gate_wood':'arch'});m.bend();
    for(const q of list.slice(0,n)){if(q===last)continue;last=q;piece(m,q);m.road(22);if(m.r()<.6||Math.abs(m.H)>50)m.bend();}
    m.finish();L=m.done();L.tries=k+1;if(!overlaps(L,m.theme))return L;
  }
  L.overlap=true;return L;
}
