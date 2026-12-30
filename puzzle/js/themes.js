/* 퍼즐 목록. 한 퍼즐에는 그림자가 비슷한 친구(호랑이와 하마처럼)를 같이 넣지 않는다. 테마마다 6개: 1·2 모양 3조각, 3·4 모양 5조각, 5 직소 4조각, 6 직소 6조각 */
const three=(...ids)=>({kind:'shape',mirror:'left',homes:[{x:225,y:370},{x:1385,y:250},{x:1385,y:600}],
  pieces:ids.map((id,i)=>({id,size:330,...[{x:800,y:235},{x:595,y:570},{x:1010,y:570}][i]}))});
const five=(...ids)=>({kind:'shape',mirror:'left',homes:[{x:225,y:380},{x:1410,y:260},{x:1410,y:610}],
  pieces:ids.map((id,i)=>({id,size:268,...[{x:530,y:215},{x:825,y:215},{x:1120,y:215},{x:675,y:535},{x:975,y:535}][i]}))});
// 직소: 판은 900×600. 조각 두 개씩 왼쪽에 나온다
export const BOARD={x:600,y:120,w:900,h:600};
const jig=(pic,cols,rows)=>{const w=BOARD.w/cols,h=BOARD.h/rows,pieces=[];
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)pieces.push({id:`${c},${r}`,c,r,x:BOARD.x+(c+.5)*w,y:BOARD.y+(r+.5)*h,size:Math.max(w,h)});
  return {kind:'jig',mirror:'right',pic,cols,rows,pieces,homes:[{x:300,y:300},{x:300,y:640}]};};
// 큰 동물 한 마리: 곧은 선으로 자른 조각을 가운데 회색 그림자에 맞춘다 (닌텐도 '퍼즐 & 색깔'의 구성, 2026-12-30 강산님 요청)
// homes의 첫 자리는 뒤로 가기 버튼에서 240(잡히는 거리)보다 멀어야 버튼을 주먹으로 누를 수 있다
// box: 그림이 놓이는 자리. pieces의 poly(자르는 선)와 at(조각 가운데와 크기)는 그림 안 0~1 비율이고, 프로젝트 파일 puzzle/art/cut.py가 계산한다
const cut=(pic,box,friends,sound,pieces)=>({kind:'cut',mirror:'left',pic,box,friends,sound,all:true,
  homes:[{x:360,y:165},{x:1395,y:180},{x:205,y:395},{x:1395,y:440},{x:205,y:625},{x:1395,y:705}],
  pieces:pieces.map(([id,poly,[cx,cy,w,h]])=>({id,poly,x:box.x+cx*box.w,y:box.y+cy*box.h,w:w*box.w,h:h*box.h,cx,cy,size:Math.max(w*box.w,h*box.h)}))});
const ONE=[
  {id:'bigdino',bg:'dinobig',color:'#7fd0ff',shade:'#6c7772',air:'leaf',puzzles:[
    cut('rex',{x:421,y:134,w:757,h:700},[{id:'ptera',x:0,y:120,size:150,fly:46},{id:'babydino',x:1130,y:800,size:140},{id:'egg',x:470,y:838,size:92}],'roar',[
      ['head',[[-0.1000,-0.1000],[1.1000,-0.1000],[1.1000,0.5050],[-0.1000,0.2830]],[0.6496,0.2185,0.7009,0.4369]],
      ['back',[[-0.1000,0.2830],[0.5000,0.3940],[0.5550,0.6473],[-0.1000,0.5420]],[0.3931,0.5041,0.3240,0.2886]],
      ['tummy',[[0.5000,0.3940],[1.1000,0.5050],[1.1000,0.7350],[0.5550,0.6473]],[0.6820,0.5350,0.3639,0.2827]],
      ['tail',[[-0.1000,0.5420],[0.3350,0.6120],[0.3150,1.1000],[-0.1000,1.1000]],[0.1679,0.7547,0.3359,0.3178]],
      ['leg1',[[0.3350,0.6120],[0.5550,0.6473],[0.6320,1.1000],[0.3150,1.1000]],[0.4676,0.8055,0.2894,0.3890]],
      ['leg2',[[0.5550,0.6473],[1.1000,0.7350],[1.1000,1.1000],[0.6320,1.1000]],[0.6739,0.8201,0.2397,0.3458]],
    ]),
  ]},
];
// 작은 친구 여러 마리를 넣는 예전 24개. 지금은 꺼 두었고 주소에 ?old를 붙이면 나온다
const OLD=[
  {id:'sea',bg:'sea',color:'#1f9ff0',shade:'#0a4f94',air:'bubble',puzzles:[
    three('turtle','octo','fish'),three('whale','crab','starfish'),
    five('dolphin','seahorse','fish','crab','turtle'),five('starfish','whale','seahorse','octo','dolphin'),
    jig('sea_a',2,2),jig('sea_b',3,2)]},
  {id:'dino',bg:'dino',color:'#f2803a',shade:'#5e2610',air:'ember',puzzles:[
    three('trex','brachio','tricera'),three('egg','stego','babydino'),
    five('ptera','trex','egg','ankylo','stego'),five('babydino','tricera','ptera','brachio','ankylo'),
    jig('dino_a',2,2),jig('dino_b',3,2)]},
  {id:'jungle',bg:'jungle',color:'#2fae5c',shade:'#12602f',air:'leaf',puzzles:[
    three('lion','elephant','giraffe'),three('parrot','croc','monkey'),
    five('tiger','giraffe','croc','parrot','elephant'),five('hippo','lion','parrot','monkey','giraffe'),
    jig('jungle_a',2,2),jig('jungle_b',3,2)]},
  {id:'snow',bg:'snow',color:'#5b8cf0',shade:'#23448f',air:'snow',puzzles:[
    three('penguin','polar','seal'),three('snowman','fox','rabbit'),
    five('reindeer','penguin','owl','seal','rabbit'),five('polar','owl','snowman','fox','reindeer'),
    jig('snow_a',2,2),jig('snow_b',3,2)]},
];
export const OLDSET=new URLSearchParams(location.search).has('old'),THEMES=OLDSET?OLD:ONE;
// 첫 화면에서 고르는 게임. 다 만든 게임만 넣는다. 게임이 늘면 방 그림도 받침대가 많은 것으로 바꾼다(프로젝트 파일 puzzle/home-spec/room.webp는 4개)
export const ROOM='room1',GAMES=[{id:'puzzle',toy:'toy_puzzle'}];
for(const t of THEMES)t.puzzles.forEach((p,i)=>{p.key=t.id+(i+1);p.theme=t;});
export const imagesOf=t=>[...new Set([t.bg,...t.puzzles.flatMap(p=>p.kind==='jig'?[p.pic]:p.kind==='cut'?[p.pic,...p.friends.map(f=>f.id)]:p.pieces.map(q=>q.id))])];
