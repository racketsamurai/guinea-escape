// 먹이 게임 배치(코드 좌표 640×360). 화면·디자인 요청서 크기는 이 값의 1.5배(960×540 기준)입니다.
export const LAYOUT = {
  backdrop:{ h:360 },                 // 화면 전체: 음식 더미(0–64) + 벽(60–114) + 틈 + 나무 바닥(160–)
  wall:{ y:60, h:54 },
  belt:{ y:122, h:38, foodY:139, spacing:64 }, // 다음 실제 음식이 왼쪽에서 중앙 해치로 이동
  hatch:{ x:296, y:127, w:48, h:23 },        // 가로 벨트 바닥에 열린 낙하 구멍
  chute:{ x:294, y:207, w:52, h:31 },       // 커튼 아래에서 기니 앞으로 이어지는 짧은 벨트
  gate:{ x:222, y:146, w:196, h:70 },       // 낮고 넓은 배식대. 위 해치와 아래 출구는 같은 본체
  curtain:{ x:256, y:180, w:128, h:27 },    // 입구 전체 폭. 양쪽 천 끝은 검은 틈 없이 기둥 안쪽에 닿음
  floor:{ y:114, belt:160 },          // 돌담 아래부터 고동색 나무 바닥, belt = 벨트 아래 끝
  food:{ size:24, arriveFrom:203, restY:224 },
  guinea:{ x:288, y:236, size:64 },
  itemBar:{ x:260, y:304, w:120, h:3 },
  keys:{ y:312, size:32, gap:8 },
  feedback:{ x:360, y:268 },
  face:{ x:16, y:244, size:100, border:2, inner:96 },
  gauge:{ x:124, y:244, w:16, h:100 },
  timer:{ right:626, y:88, size:24, iconX:566, iconR:10 }, // 돌담 오른쪽 매끈한 판(코드 548–632, 72–103)을 꽉 채움
  legend:{ x:496, keyX:520, y:176, row:24, icon:16, key:16, keyStep:20 },
};
