/* 소리: 효과음과 음악은 snd/*.mp3 (tools/sounds.py로 만든 것). 파일을 못 받으면 KG.sfx로 대신한다. */
const KG=window.KG;KG.initSound('puzzle-sound');
const F=n=>`snd/${n}.mp3?v=2`,OR={grab:'pop',drop:'step',snap:'merge',bring:'plus',choose:'start',hello:'start',tick:'step',win:'win',roar:'whoosh',brachio:'whoosh',tricera:'whoosh',balloon:'pop',
  ...Object.fromEntries('spino stego pterry siren police horn digger pumpkin ghost meow bat zombie dracula rocket astro ufo alien robot twinkle lion elephant giraffe croc monkey panda'.split(' ').map(n=>[n,'whoosh']))};
KG.loadSounds(Object.fromEntries(['pick',...Object.keys(OR)].map(n=>[n,F(n)])));
export const sfx=(n,o)=>KG.play(n,{or:OR[n],...o});
const LOOP={pick:41.737868,play:34.284263},got={pick:1};          // 되풀이 길이(초). 파일은 앞뒤로 .1초씩 더 길다
export function music(n,vol=.26){if(n&&!got[n]){got[n]=1;KG.loadSounds({[n]:F(n)});}KG.music(n,{vol,loop:n?[.05,.05+LOOP[n]]:null});}
// 카메라를 허용하면 화면을 누르지 않아도 소리가 켜지는 브라우저가 있어서 한 번 시도한다 (안 되면 첫 터치에 켜진다)
export const tryOn=()=>document.dispatchEvent(new Event('keydown'));
