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
export const THEMES=[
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
for(const t of THEMES)t.puzzles.forEach((p,i)=>{p.key=t.id+(i+1);p.theme=t;});
export const imagesOf=t=>[...new Set([t.bg,...t.puzzles.flatMap(p=>p.kind==='jig'?[p.pic]:p.pieces.map(q=>q.id))])];
