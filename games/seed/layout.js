// 먹이 게임 배치(코드 좌표 640×360). 화면·디자인 요청서 크기는 이 값의 1.5배(960×540 기준)입니다.
export const LAYOUT = {
  backdrop:{ h:360 },                 // 화면 전체: 음식 더미(0–64) + 벽(60–114) + 틈 + 나무 바닥(160–)
  wall:{ y:60, h:54 },
  belt:{ y:122, h:38, foodY:141 },    // 가로 벨트
  chute:{ x:298, y:160, w:44, h:76 }, // 세로 벨트
  gate:{ x:234, y:92, w:172, h:108 }, // 배출구 천막(현서 그림 129×81을 화면에서 2배) — 벨트 갈림길을 통째로 가림
  curtain:{ x:262, y:130, w:116, h:66 }, // 천막 안쪽 커튼(어두운 통로 위)
  floor:{ y:114, belt:160 },          // 돌담 아래부터 고동색 나무 바닥, belt = 벨트 아래 끝
  food:{ size:24, arriveFrom:196, restY:224 },
  guinea:{ x:288, y:236, size:64 },
  itemBar:{ x:260, y:304, w:120, h:3 },
  keys:{ y:312, size:32, gap:8 },
  feedback:{ x:360, y:268 },
  face:{ x:16, y:244, size:100, border:2, inner:96 },
  gauge:{ x:124, y:244, w:16, h:100 },
  timer:{ right:626, y:88, size:24, iconX:566, iconR:10 }, // 돌담 오른쪽 매끈한 판(코드 548–632, 72–103)을 꽉 채움
  legend:{ x:496, keyX:520, y:176, row:24, icon:16, key:16, keyStep:20 },
};
