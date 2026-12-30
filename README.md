# 이든 게임 모음

4·5살 아이와 함께 하는 모바일 웹 게임 모음. 게임마다 폴더 하나, 폴더 안에 `index.html` 한 파일.

- 게임 목록: https://ksloo6-svg.github.io/kids-games/
- 눈굴리기 대작전: https://ksloo6-svg.github.io/kids-games/snowball/
- 숫자 대장: https://ksloo6-svg.github.io/kids-games/numbers/
- 구멍 먹보: https://ksloo6-svg.github.io/kids-games/hole/
- 동물 피하기: https://ksloo6-svg.github.io/kids-games/animals/
- 개미 픽셀: https://ksloo6-svg.github.io/kids-games/colony/
- 아이스크림 가게: https://ksloo6-svg.github.io/kids-games/icecream/
- 붕붕 몬스터트럭: https://ksloo6-svg.github.io/kids-games/monstertruck/
- 베이비 다이노 라이더: https://ksloo6-svg.github.io/kids-games/dinorider/
- 강아지 지키기: https://ksloo6-svg.github.io/kids-games/puppy/
- 씽씽 레이싱: https://ksloo6-svg.github.io/kids-games/racing/

## 모션 게임 (목록이 따로 있음)
카메라로 손을 알아보는 게임은 이든 게임 모음에 넣지 않고 `motion/index.html`에 카드를 더한다. 게임 안의 🎮 버튼도 이 목록으로 돌아온다.
- 모션 게임 목록(마법 손 놀이터): https://ksloo6-svg.github.io/kids-games/motion/
- 마법 손 퍼즐: https://ksloo6-svg.github.io/kids-games/puzzle/

## 품질 기준
새 게임을 만들거나 기존 게임을 개선할 때는 [GUIDE.md](GUIDE.md)를 먼저 읽기. 3D 화질은 `common/look3d.js`, 소리 파일과 음악은 `common/sound.js`를 쓴다.

## 새 게임 추가
1. `게임이름/` 폴더를 만들고 `index.html`(필요하면 아이콘·manifest) 넣기 — 경로는 모두 상대경로로
2. 루트 `index.html`의 `.shelf`에 카드(`<a class="game" href="게임이름/">`) 추가
3. 대표 그림: 목록에 보이는 `cover.webp`(480×480), 홈 화면용 `icon-512.png`·`icon-192.png`·`apple-touch-icon.png`(180). 네 파일 모두 같은 그림. 단색 배경에 주인공 하나, 빛을 잘 받은 3D 장난감 느낌으로 맞춘다
4. localStorage 키는 게임마다 고유 접두사 사용(예: `snowball-`). 모든 게임이 같은 출처(ksloo6-svg.github.io)를 공유함
