// 먹이 게임 배치(코드 좌표 640×360). 화면·디자인 요청서 크기는 이 값의 1.5배(960×540 기준)입니다.
export const LAYOUT = {
  backdrop:{ h:122 },                 // 음식 더미(0–64) + 벽(60–114) + 틈
  wall:{ y:60, h:54 },
  belt:{ y:122, h:38, foodY:141 },    // 가로 벨트
  chute:{ x:298, y:160, w:44, h:76 }, // 세로 벨트
  gate:{ x:277, y:158, w:86, h:54 },  // 배출구
  food:{ size:24, arriveFrom:196, restY:224 },
  guinea:{ x:288, y:236, size:64 },
  itemBar:{ x:260, y:304, w:120, h:3 },
  keys:{ y:312, size:32, gap:8 },
  feedback:{ x:360, y:268 },
  face:{ x:16, y:244, size:100, border:2, inner:96 },
  gauges:{ x:16, w:200, progressY:66, satietyY:88 }, // 왼쪽 위 벽: 진행도(위)·포만도(아래), 한 줄 높이 18(app/gauge.js)
  timer:{ right:624, y:87 },
  legend:{ x:496, keyX:520, y:176, row:24, icon:16, key:16, keyStep:20 },
};
