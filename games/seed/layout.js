// 먹이 게임 배치(코드 좌표 640×360). 화면·디자인 요청서 크기는 이 값의 1.5배(960×540 기준)입니다.
export const LAYOUT = {
  // 픽셀 아트 창고(art.js). 그림 1칸 = 코드 2 = 화면 3픽셀이라 값은 모두 짝수입니다.
  backdrop:{ h:360 },                 // 창고 배경 전체: 나무 벽(0–128) + 나무 바닥
  wall:{ h:128 },                     // 벽 아래 끝 = 바닥 시작
  exit:{ x:284, y:44, w:72, h:80 },   // 커튼 출구 안쪽(천막은 위로 28 더). 아래 끝에서 레일이 시작
  rail:{ x:296, y:124, w:48, endY:248 }, // 출구 → 기니 바로 앞까지 이어지는 세로 레일
  food:{ size:24, arriveFrom:114, restY:224 }, // 커튼 틈(114)에서 나와 레일 끝(224)에 멈춤
  guinea:{ x:288, y:236, size:64 },
  itemBar:{ x:260, y:304, w:120, h:3 },
  keys:{ y:312, size:32, gap:8 },
  feedback:{ x:360, y:268 },
  face:{ x:16, y:244, size:100, border:2, inner:96 },
  gauge:{ x:124, y:244, w:16, h:100 },
  timer:{ right:624, y:87 },
  legend:{ x:496, keyX:520, y:176, row:24, icon:16, key:16, keyStep:20 },
};
