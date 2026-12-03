// 숙소 복도 픽셀 그림 만들기: node tools/build-hall-art.mjs
// games/hall/game.js의 예전 코드 그림(줄무늬 벽지·나무 징두리·마루·빨간 카펫·방문·포스터·벽등·화분·정수기·끝 문)과
// 같은 디자인·같은 자리를, 기니 그림과 같은 밀도(그림 1칸 = 화면 2px)로 외곽선·음영을 넣어 다시 그립니다.
//   assets/hall/bg-hall.png      복도 배경 960×540(끝 문의 문짝은 빼고 문틀·안쪽 어둠까지)
//   assets/hall/door-leaf-l.png  끝 문 왼쪽 문짝 36×88 / door-leaf-r.png 오른쪽(열릴 때 게임이 잘라서 그림)
// 자리는 HALL(코드 좌표) × 0.75 = 그림 칸. HALL 값을 바꾸면 여기 숫자도 맞춰 주세요.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Img, OUT, PAL, rng, inEllipse, writePng, guineaFace } from './pixel-kit.mjs';

const root = path.resolve(fileURLToPath(new URL('../', import.meta.url)));
const out = (name) => path.join(root, 'assets', 'hall', name);
const W = 480, H = 270, A = (code) => Math.round(code * .75); // 코드 좌표 → 그림 칸
const CEIL = 30, WAIN = 87, FLOOR = 112, FRONT = 225;
const OFFICES = [190, 450].map(A), POSTERS = [70, 300, 510].map(A), LAMPS = [130, 240, 392].map(A), PLANT = A(250), COOLER = A(350);
const DOOR = { x: A(556), y: A(92), w: 36, h: 44 };

const PAPER = ['#2f3445', '#3a4055', '#454b63', '#535a75', '#646c8a', '#7a82a0']; // 벽지(어두움 → 밝음)
const FLOORW = ['#3e2c1f', '#4e3826', '#5a412d', '#6a4c35', '#6e5038', '#76563c', '#80603f', '#8f6c48', '#9c7a52'];
const PANEL = ['#3a281c', '#4e3626', '#5a3e2b', '#6b4a34', '#7d5a40', '#8a6446', '#9c7452'];
const CARPET = ['#4a1f26', '#5a252d', '#6b2f36', '#7d3a42', '#8f4650', '#a5545c'];
const LIGHTER = {};
for (const ramp of [PAPER, FLOORW, PANEL, CARPET]) ramp.forEach((c, i) => { if (i < ramp.length - 1) LIGHTER[c] = ramp[i + 1]; });

const bg = new Img(W, H, '#151821');
const r = rng(7);

// ---- 천장·몰딩 ----
bg.rect(0, 0, W, CEIL, '#151821');
for (let x = 0; x < W; x += 24) { bg.rect(x, 0, 1, CEIL - 4, '#1b1f2a'); } // 천장 판 이음
bg.rect(0, CEIL - 4, W, 4, '#2a2e3a'); bg.hline(0, W, CEIL - 4, '#3a3f50'); bg.hline(0, W, CEIL - 1, OUT);

// ---- 벽지(세로 줄무늬 + 작은 무늬) ----
for (let y = CEIL; y < WAIN; y++) for (let x = 0; x < W; x++) {
  const u = x % 9;
  bg.put(x, y, u < 3 ? PAPER[1] : PAPER[2]);
  if (u === 6 && (y - CEIL) % 10 === 4) bg.put(x, y, PAPER[3]);          // 줄 사이 점무늬
  if (u === 6 && (y - CEIL) % 10 === 5) { bg.put(x - 1, y, PAPER[3]); bg.put(x + 1, y, PAPER[3]); }
  if (u === 6 && (y - CEIL) % 10 === 6) bg.put(x, y, PAPER[3]);
}
bg.rect(0, CEIL, W, 2, PAPER[4]); bg.hline(0, W, CEIL + 2, PAPER[0]); // 위 띠
bg.rect(0, CEIL, W, 1, PAPER[5]);

// ---- 나무 징두리 판 ----
bg.rect(0, WAIN, W, FLOOR - WAIN, PANEL[3]);
bg.rect(0, WAIN, W, 3, PANEL[5]); bg.hline(0, W, WAIN, PANEL[6]); bg.hline(0, W, WAIN + 3, PANEL[1]); bg.hline(0, W, WAIN - 1, OUT); // 위 몰딩
for (let x = 4; x < W; x += 48) { // 판넬(빛: 위·왼, 그늘: 아래·오른)
  bg.rect(x, WAIN + 7, 40, 13, PANEL[3]);
  bg.hline(x, x + 39, WAIN + 6, PANEL[5]); bg.vline(x - 1, WAIN + 6, WAIN + 20, PANEL[5]);
  bg.hline(x, x + 39, WAIN + 20, PANEL[1]); bg.vline(x + 40, WAIN + 6, WAIN + 20, PANEL[1]);
  bg.rect(x + 2, WAIN + 9, 36, 9, PANEL[4]); bg.hline(x + 2, x + 37, WAIN + 9, PANEL[5]);
  for (let k = 0; k < 3; k++) bg.rect(x + 5 + ((x * 3 + k * 11) % 26), WAIN + 11 + k * 2, 4 + k * 2, 1, PANEL[3]); // 결
}
bg.rect(0, FLOOR - 3, W, 3, '#2a2028'); bg.hline(0, W, FLOOR - 3, '#3a2c30'); bg.hline(0, W, FLOOR - 1, OUT); // 걸레받이

// ---- 마루(가로 널빤지 6칸) ----
for (let y = FLOOR, row = 0; y < FRONT; y += 6, row++) {
  for (let x = -(row % 2) * 24 - (row % 3) * 7, k = 0; x < W; k++) {
    const len = 40 + ((row * 13 + k * 7) % 4) * 8, base = [FLOORW[4], FLOORW[5], FLOORW[3], FLOORW[4]][(row * 3 + k) % 4];
    bg.rect(x, y, len, 6, base);
    bg.hline(x, x + len - 1, y, FLOORW[6]); bg.hline(x, x + len - 1, y + 5, FLOORW[2]); bg.vline(x, y, y + 5, FLOORW[1]);
    for (let g = 0; g < 2; g++) { const gx = x + 3 + ((k * 11 + g * 17 + row * 5) % Math.max(4, len - 9)); bg.rect(gx, y + 2 + g, 3 + (k + g * 3) % 5, 1, g ? FLOORW[3] : FLOORW[6]); }
    if ((row * 7 + k * 3) % 11 === 0) { bg.put(x + len - 4, y + 3, FLOORW[1]); bg.put(x + len - 5, y + 3, FLOORW[2]); } // 옹이
    x += len;
  }
}
bg.rect(0, FLOOR, W, 3, FLOORW[1]); bg.hline(0, W, FLOOR + 3, FLOORW[2]); // 벽 밑 그늘

// ---- 가운데 긴 카펫(코드 198~254) ----
const CY = A(198), CH = A(254) - A(198);
bg.hline(0, W, CY - 1, OUT); bg.hline(0, W, CY + CH, OUT);
bg.rect(0, CY + CH + 1, W, 1, FLOORW[1]); // 카펫 밑 그늘
for (let y = CY; y < CY + CH; y++) for (let x = 0; x < W; x++) bg.put(x, y, CARPET[2]);
bg.hline(0, W, CY, CARPET[4]); bg.hline(0, W, CY + CH - 1, CARPET[0]);
for (const by of [CY + 3, CY + CH - 5]) { bg.rect(0, by, W, 2, '#c9a96e'); bg.hline(0, W, by, '#e8c88a'); bg.hline(0, W, by + 2, CARPET[1]); }
for (let x = 12; x < W; x += 24) { // 마름모 무늬
  const mx = x, my = CY + Math.floor(CH / 2);
  for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) {
    const d = Math.abs(i) + Math.abs(j);
    if (d === 6) bg.put(mx + i, my + j, CARPET[3]);
    else if (d < 4 && d > 1) bg.put(mx + i, my + j, CARPET[3]);
    else if (d <= 1) bg.put(mx + i, my + j, d === 0 ? '#e8c88a' : '#c9a96e');
  }
  bg.put(mx - 2, my - 2, CARPET[5]); bg.put(mx - 1, my - 3, CARPET[5]);
}

// ---- 벽등 + 불빛(벽·바닥을 한 단계씩 밝게) ----
for (const lx of LAMPS) {
  bg.remap(LIGHTER, (x, y) => y > CEIL + 2 && y < WAIN && inEllipse(x, y, lx, 44, 26, 40) && ((x + y) % 2 === 0 || inEllipse(x, y, lx, 44, 16, 30)));
  bg.remap(LIGHTER, (x, y) => y > FLOOR + 3 && y < FRONT && inEllipse(x, y, lx, 157, 52, 22) && ((x + y) % 2 === 0 || inEllipse(x, y, lx, 157, 34, 14)));
}
function lamp(x) {
  const g = new Img(16, 14);
  g.rect(6, 0, 4, 2, '#8a6a3e'); g.rect(7, 2, 2, 2, '#c9a96e'); // 받침
  g.rect(2, 4, 12, 7, '#fff3c4'); g.rect(2, 4, 12, 1, '#ffffff'); g.rect(11, 5, 3, 6, '#f1c66e'); g.rect(2, 10, 12, 1, '#e8bc6c'); // 갓(빛남)
  g.rect(4, 11, 8, 2, '#c9a96e'); g.hline(4, 11, 12, '#8a6a3e');
  g.outline('#3a2c20');
  bg.blit(g, x - 8, CEIL + 3);
}
LAMPS.forEach(lamp);

// ---- 방문(닫힘) ----
function office(cx) {
  const g = new Img(44, 62), x0 = 3;
  g.rect(x0, 6, 38, 56, '#2e2420'); g.vline(x0, 6, 61, '#4a3a30'); // 문틀
  g.rect(x0 + 3, 9, 32, 53, PANEL[2]); g.rect(x0 + 3, 9, 2, 53, PANEL[4]); g.rect(x0 + 32, 9, 3, 53, PANEL[1]); g.hline(x0 + 3, x0 + 34, 9, PANEL[4]); // 문짝
  g.rect(x0 + 7, 13, 24, 13, '#1f2840'); g.rect(x0 + 8, 14, 22, 11, '#2a3550'); // 창(어두운 방)
  g.line(x0 + 10, 23, x0 + 17, 16, '#4a5a7a'); g.line(x0 + 13, 23, x0 + 19, 17, '#3a4868'); g.vline(x0 + 19, 14, 24, '#1f2840'); // 반사·창살
  for (const py of [30, 44]) { g.rect(x0 + 7, py, 24, 11, PANEL[3]); g.hline(x0 + 7, x0 + 30, py, PANEL[5]); g.vline(x0 + 7, py, py + 10, PANEL[5]); g.hline(x0 + 7, x0 + 30, py + 10, PANEL[1]); g.vline(x0 + 30, py, py + 10, PANEL[1]); }
  g.rect(x0 + 28, 36, 3, 3, '#e8bc6c'); g.put(x0 + 28, 36, '#fff3c4'); g.put(x0 + 30, 38, '#9b7a3e'); // 손잡이
  g.rect(x0 + 11, 0, 16, 5, '#c9a96e'); g.hline(x0 + 11, x0 + 26, 0, '#e8c88a'); g.rect(x0 + 13, 2, 12, 1, '#8a6a3e'); // 이름판
  g.outline();
  bg.blit(g, cx - 22, FLOOR - 62);
  bg.rect(cx - 19, FLOOR, 38, 2, OUT, .3);
}
OFFICES.forEach(office);

// ---- 기니 포스터 ----
function poster(cx, i) {
  const g = new Img(36, 42);
  g.rect(1, 3, 34, 38, '#9b7a3e'); g.rect(2, 4, 32, 36, '#c9a96e'); g.hline(2, 33, 4, '#e8c88a'); g.vline(2, 4, 39, '#e8c88a'); g.hline(2, 33, 39, '#8a6a3e'); g.vline(33, 4, 39, '#8a6a3e'); // 액자
  g.rect(4, 6, 28, 26, ['#e8bc6c', '#aeccc0', '#f1ce91'][i % 3]); // 배경
  for (let k = 0; k < 4; k++) g.rect(5 + k * 7, 7 + (k % 2) * 3, 1, 1, '#fff3c4'); // 반짝이
  g.blit(guineaFace(20, 'color'), 7, 10);
  g.rect(4, 32, 28, 6, '#b8424f'); g.hline(4, 31, 32, '#cf5a68'); g.rect(9, 34, 18, 2, '#fff0d2'); // 이름 띠
  g.rect(16, 0, 4, 3, '#8a8a90'); g.put(17, 0, '#c8c8d0'); // 못
  g.outline();
  bg.blit(g, cx - 18, A(52));
}
POSTERS.forEach(poster);

// ---- 화분 ----
(function plant(cx) {
  const g = new Img(30, 46), L = PAL.leaf;
  const leaves = [[-1.9, 16], [-1.55, 22], [-1.25, 17], [-2.25, 14], [-.95, 13]];
  for (const [a, len] of leaves) {
    const lx = 15 + Math.cos(a) * len * .8, ly = 30 + Math.sin(a) * len;
    g.line(15, 30, Math.round(lx), Math.round(ly), L[1]);
    const rx = 3.5, ry = 7, tilt = Math.cos(a) * .7;
    for (let y = -ry; y <= ry; y++) for (let x = -6; x <= 6; x++) { const xx = x - y * tilt; if (inEllipse(xx, y, 0, 0, rx, ry)) g.put(Math.round(lx + x), Math.round(ly + y), Math.abs(xx) < .6 ? L[1] : xx < -1 ? L[3] : xx > 1.5 ? L[1] : L[2]); }
    g.put(Math.round(lx - 1), Math.round(ly - 4), L[4]);
  }
  for (let y = 31; y < 45; y++) { const half = 7 - (y - 31) * .15; g.rect(Math.round(15 - half), y, Math.round(half * 2), 1, '#8a5a3c'); g.rect(Math.round(15 - half), y, 2, 1, '#a56d48'); g.rect(Math.round(15 + half) - 3, y, 3, 1, '#6a4430'); }
  g.rect(7, 29, 16, 3, '#a56d48'); g.hline(7, 22, 29, '#c48a5e');
  g.outline();
  bg.blit(g, cx - 15, FLOOR - 44);
  bg.rect(cx - 8, FLOOR, 18, 2, OUT, .3);
})(PLANT);

// ---- 정수기 ----
(function cooler(cx) {
  const g = new Img(22, 52);
  g.rect(5, 1, 12, 15, '#7fb8e6'); g.rect(6, 2, 3, 12, '#b9dcf5'); g.rect(14, 2, 2, 13, '#5a9ad0'); g.rect(5, 6, 12, 1, '#5a9ad0'); g.rect(8, 16, 6, 2, '#5a9ad0'); // 물통
  g.rect(2, 18, 18, 34, '#cfd6de'); g.vline(2, 18, 51, '#eef2f6'); g.vline(3, 18, 51, '#e2e8ee'); g.rect(17, 18, 3, 34, '#a8b2be'); g.hline(2, 19, 18, '#eef2f6'); // 몸통
  g.rect(5, 23, 12, 7, '#5a6470'); g.rect(6, 24, 10, 5, '#3a4250'); g.rect(7, 26, 2, 3, '#d9534f'); g.rect(13, 26, 2, 3, '#6fa8dc'); // 꼭지 자리
  g.rect(5, 33, 12, 2, '#a8b2be'); g.rect(5, 38, 12, 1, '#a8b2be'); g.rect(6, 44, 10, 2, '#5a6470'); // 받침·통풍구
  g.outline();
  bg.blit(g, cx - 11, FLOOR - 52);
  bg.rect(cx - 10, FLOOR, 22, 2, OUT, .3);
})(COOLER);

// ---- 끝 문틀·비상구 표지(문짝은 따로) ----
(function endDoor() {
  const { x, y, w, h } = DOOR;
  bg.rect(x - 5, y - 5, w + 10, h + 5, '#2e2420'); bg.hline(x - 5, x + w + 4, y - 5, '#8a6a52'); bg.vline(x - 5, y - 5, y + h - 1, '#4a3a30'); bg.vline(x + w + 4, y - 5, y + h - 1, '#1f1814');
  bg.rect(x - 3, y - 3, w + 6, h + 3, '#4a3a30'); bg.hline(x - 3, x + w + 2, y - 3, '#6a5444');
  bg.rect(x, y, w, h, '#140f12');
  for (const [xx, yy, ww, hh] of [[x - 6, y - 6, w + 12, 1], [x - 6, y - 6, 1, h + 6], [x + w + 5, y - 6, 1, h + 6]]) bg.rect(xx, yy, ww, hh, OUT);
  const sx = x + 6, sy = y - 15; // 비상구 표지
  bg.rect(sx - 1, sy - 1, w - 10, 10, OUT); bg.rect(sx, sy, w - 12, 8, '#2f6b4a'); bg.rect(sx + 1, sy + 1, w - 14, 6, '#4fae7a');
  bg.rect(sx + 3, sy + 2, 2, 2, '#e8f8ee'); bg.rect(sx + 3, sy + 4, 2, 2, '#e8f8ee'); bg.rect(sx + 5, sy + 3, 2, 1, '#e8f8ee'); // 달리는 사람
  bg.rect(sx + 10, sy + 2, 2, 4, '#e8f8ee'); bg.rect(sx + 12, sy + 2, 6, 1, '#e8f8ee'); bg.put(sx + 17, sy + 1, '#e8f8ee'); bg.put(sx + 17, sy + 3, '#e8f8ee'); // 문과 화살표
  bg.remap(LIGHTER, (px, py) => py > sy + 8 && py < sy + 18 && inEllipse(px, py, sx + 12, sy + 9, 18, 8));
})();

// ---- 앞쪽 벽 윗면 ----
bg.rect(0, FRONT, W, H - FRONT, '#1b1e27'); bg.rect(0, FRONT, W, 3, '#3a3f50'); bg.hline(0, W, FRONT, '#4a5268'); bg.hline(0, W, FRONT + 3, '#272b37'); bg.hline(0, W, FRONT - 1, OUT);
for (let x = 0; x < W; x += 32) bg.vline(x, FRONT + 4, H, '#20242e');

// ---- 끝 문짝 ----
function leaf(side) {
  const g = new Img(18, 44), D = side < 0;
  g.rect(0, 0, 18, 44, '#7a4f30'); g.hline(0, 17, 0, '#94633c'); g.vline(D ? 0 : 17, 0, 43, '#94633c'); g.vline(D ? 17 : 0, 0, 43, '#4a3020'); g.hline(0, 17, 43, '#4a3020');
  for (const py of [4, 23]) { g.rect(3, py, 12, 16, '#5a3822'); g.hline(3, 14, py, '#4a3020'); g.vline(3, py, py + 15, '#4a3020'); g.hline(4, 14, py + 15, '#8a5c38'); g.vline(14, py + 1, py + 15, '#8a5c38'); g.rect(5, py + 3, 8, 10, '#6a4428'); }
  const kx = D ? 15 : 1; g.rect(kx, 20, 2, 4, '#e8bc6c'); g.put(kx, 20, '#fff3c4'); // 손잡이
  return g;
}
writePng(out('bg-hall.png'), bg);
writePng(out('door-leaf-l.png'), leaf(-1));
writePng(out('door-leaf-r.png'), leaf(1));
