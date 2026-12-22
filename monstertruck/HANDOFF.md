# 붕붕 몬스터트럭 (monstertruck)

옆에서 보는 몬스터트럭 경주. 단일 `index.html`(canvas + HTML 버튼), 그림은 `img/*.webp`(나노바나나), 폰트만 구글.

- 흐름: 첫 화면(트럭·레벨 고르기) → 조립(트럭마다 처음 한 번, 조각 5개 끌기) → 꾸미기(문질러 색칠·바퀴 6·지붕 5·뒤 3) → 동물 친구 3명과 경주 → 결과. 게임오버 없음.
- 트럭 6종(`TRUCKS`): 그림은 모두 1152x864 좌표, 바퀴 축 (585.5±282, 661). 빨강·경찰차는 처음부터, 나머지는 코인(100/150/200/300). `cut` 조립 때 앞뒤 나누는 x, `roof`/`tail`/`eng` 장식 자리.
- 장소 5곳(`PLACES`), 3레벨마다 바뀜: 색, 부수는 물건(`smash`), 길가 물건(`side`).
- 작은 그림은 `img/items.webp` 한 장, 자리는 `AT`, 그리기는 `sp(ctx,이름,x,y,높이,ax,ay,좌우배율)`.
- 레벨(`makeLevel`): 레벨 번호 시드. 점프대·물 틈(3레벨부터)·번개 발판·물건·울퉁불퉁. 높이는 4px 간격 배열 `G`, `gy(L,p)`로 읽음.
- 물리(`stepTruck`): 가로 속도는 경사와 상관없이 일정해서 끼지 않음. 바퀴 2개가 따로 떨어지고 차체는 스프링. 기울기 ±0.42라 뒤집히지 않음. 틈에 빠지면 `t.res`(풍선 구조).
- 친구 속도는 나와의 거리로 조절. 9레벨까지는 거의 1등, 그 뒤로 1~3등이 섞임.
- 색칠: `LIGHT`(밝기만 남긴 그림) × `PAINT`(문지른 색) → `SKIN`.
- 저장 키: monstertruck-save, monstertruck-paint-<트럭>, monstertruck-sound.
- 원본 그림·자르기 스크립트: 프로젝트 파일 monstertruck/art, monstertruck/proto(pack.py, cut_trucks.py).
- 디버그: `window.__dbg` (startRace(lv), sim(n), stop(), draw(dt), S, R).
