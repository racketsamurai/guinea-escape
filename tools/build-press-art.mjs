// 기자회견장 픽셀 그림 만들기: node tools/build-press-art.mjs
// 기니·경비원 그림과 같은 밀도(그림 1칸 = 화면 2px)로 480×270에 그린 뒤 2배로 키워 assets/press/에 저장합니다.
// 색은 기니의 방에서 뽑은 색(tools/pixel-kit.mjs PAL) 위주, 검은 외곽선 + 3~4단계 덩어리 음영.
//   bg-press-hall.png  뒤 배경(불투명): 사무실 천장 조명·크림 벽·나무 흡음 패널·생중계 TV·시계·백드롭·간판·조명·회사 깃발·카펫 단
//   press-front.png    책상·마이크·물병·컵·이름표·객석 두 줄·방송 카메라·낮은 칸막이(투명) → 기니보다 앞
// 극장처럼 보이지 않게: 커튼·물결 가림막·금테·술 장식은 쓰지 않습니다.
//   reporter-{0,1,2}.png / -raise.png  기자 뒷모습(tools/press-people.mjs)
// 자리는 games/press/art.js의 PRESS(코드 좌표 × 1.5 = 화면, ÷ 2 = 그림 칸)에 맞춥니다. 글자(현수막·이름표)는 게임이 그립니다.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Img, OUT, PAL, rng, inEllipse, writePng, guineaFace } from './pixel-kit.mjs';
import { REPORTERS, reporter, audienceHead, phoneHand } from './press-people.mjs';

const root = path.resolve(fileURLToPath(new URL('../', import.meta.url)));
const out = (name) => path.join(root, 'assets', 'press', name);
const W = 480, H = 270;
const [WD0, WD1, WD2, WD3, WD4, WD5, WD6, WD7, WD8, WD9] = PAL.wood;
const STAGE = 186;       // 무대 앞 끝(코드 248)
const WALL_BOTTOM = 100; // 벽 → 무대 마루

// 조명: 색을 한 단계 밝은 색으로(점묘 대신 계단)
const LIGHTER = {};
for (const ramp of [PAL.wood, PAL.cream, PAL.sage, PAL.leaf]) ramp.forEach((c, i) => { if (i < ramp.length - 1) LIGHTER[c] = ramp[i + 1]; });

const bg = new Img(W, H, PAL.dark[2]);

// 3×5 픽셀 글자(로고·표지용)
const FONT3 = { G: ['111', '100', '101', '101', '111'], U: ['101', '101', '101', '101', '111'], I: ['111', '010', '010', '010', '111'], N: ['101', '111', '111', '111', '101'], E: ['111', '100', '110', '100', '111'], A: ['010', '101', '111', '101', '101'], T: ['111', '010', '010', '010', '010'], V: ['101', '101', '101', '101', '010'], P: ['110', '101', '110', '100', '100'], R: ['110', '101', '110', '101', '101'], S: ['111', '100', '111', '001', '111'], L: ['100', '100', '100', '100', '111'], W: ['101', '101', '111', '111', '101'] };
const tinyText = (img, text, x, y, color) => [...text].forEach((ch, k) => FONT3[ch]?.forEach((row, j) => [...row].forEach((v, i) => { if (v === '1') img.put(x + k * 4 + i, y + j, color); })));
const textW = (text) => text.length * 4 - 1;

// ---- 천장(사무실 천장판 + 매립 조명) y 0~14 ----
bg.rect(0, 0, W, 14, '#d8d2c4');
for (let x = 0; x < W; x += 30) bg.vline(x, 0, 13, '#b8b0a0');
bg.hline(0, W, 6, '#b8b0a0'); bg.hline(0, W, 12, '#c8c0b0');
for (const lx of [45, 165, 285, 405]) { bg.rect(lx, 1, 30, 4, '#fffbe8'); bg.hline(lx, lx + 29, 1, '#ffffff'); bg.hline(lx, lx + 29, 4, '#f1ce91'); bg.vline(lx - 1, 1, 4, '#9a9284'); bg.vline(lx + 30, 1, 4, '#9a9284'); }
bg.rect(0, 13, W, 2, '#8a8274'); bg.hline(0, W, 14, OUT);

// ---- 벽: 가운데 크림 벽, 양옆 나무 흡음 패널 y 15~100 ----
const r = rng(41);
bg.rect(0, 15, W, WALL_BOTTOM - 15, '#f1ce91');
for (let i = 0; i < 14; i++) { // 옅은 얼룩
  const cx = 110 + r() * 260, cy = 24 + r() * 60, rx = 8 + r() * 20, ry = 3 + r() * 6;
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (inEllipse(x, y, cx, cy, rx, ry) && y < 94) bg.put(x, y, '#e8be7c');
}
function slats(x0, x1) {
  for (let x = x0; x < x1; x++) { const u = (x - x0) % 6; for (let y = 15; y < 95; y++) bg.put(x, y, u === 0 ? WD1 : u === 1 ? WD7 : u < 4 ? WD5 : WD4); }
  for (let k = 0; k < 18; k++) { const x = x0 + 2 + (k * 13) % (x1 - x0 - 4), y = 20 + (k * 29) % 66; if ((x - x0) % 6 > 1) bg.vline(x, y, y + 4 + k % 5, WD3); } // 나뭇결
  bg.rect(x0, 15, x1 - x0, 3, WD3); bg.hline(x0, x1 - 1, 15, WD6); bg.hline(x0, x1 - 1, 18, OUT);
  bg.vline(x0 - 1, 15, 99, OUT); bg.vline(x1, 15, 99, OUT);
}
slats(0, 104); slats(376, 480);
bg.rect(0, 95, W, 5, '#3c6b61'); bg.hline(0, W, 95, '#69968a'); bg.hline(0, W, 94, OUT); bg.hline(0, W, 99, OUT); // 걸레받이
// 오른쪽 벽 TV(생중계 화면) — 왼쪽 위는 게이지 자리라 비워 둠
(function tv(x, y) {
  const g = new Img(60, 38);
  g.rect(0, 0, 60, 36, '#2a2e3a'); g.hline(0, 59, 0, '#4a5268'); g.rect(2, 2, 56, 31, '#1f2840');
  g.rect(3, 3, 54, 29, '#46598a'); g.rect(3, 22, 54, 10, '#35436a'); // 방송 화면(뉴스 스튜디오 느낌)
  g.blit(guineaFace(15, 'color'), 21, 6);
  g.rect(3, 25, 54, 6, '#b8424f'); g.hline(3, 56, 25, '#cf5a68'); tinyText(g, 'GUINEA', 14, 26, '#fff0d2'); // 자막 띠
  g.rect(4, 4, 16, 7, '#c23b3b'); g.put(6, 7, '#ffffff'); g.put(6, 6, '#ffffff'); g.put(7, 7, '#ffffff'); g.put(7, 6, '#ffffff'); tinyText(g, 'LIVE', 9, 5, '#ffffff'); // LIVE
  g.rect(26, 36, 8, 2, '#2a2e3a');
  g.outline(); bg.blit(g, x, y);
})(414, 32);
// 왼쪽 벽시계(게이지 아래)
(function clock(cx, cy) {
  const g = new Img(22, 22), c = 11;
  g.ellipse(c, c, 10, 10, '#3a3f50'); g.ellipse(c, c, 8.5, 8.5, '#fff0d2'); g.ellipse(c + 1, c + 1, 7, 7, '#fff0d2');
  for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; g.put(Math.round(c - .5 + Math.cos(a) * 7), Math.round(c - .5 + Math.sin(a) * 7), k % 3 ? '#b8b0a0' : '#3a3f50'); }
  g.line(c, c, c, c - 6, '#17161b'); g.line(c, c, c + 4, c + 2, '#17161b'); g.put(c, c, '#c23b3b');
  g.outline(); bg.blit(g, cx - 11, cy - 11);
})(30, 64);

// ---- 무대(낮은 단, 회색빛 카펫) y 100~186 ----
const CARP = ['#2f3445', '#3a4055', '#454b63', '#535a75', '#646c8a'];
for (let y = WALL_BOTTOM; y < STAGE; y++) for (let x = 0; x < W; x++) {
  const u = (x + (y >> 2) * 2) % 12, v = y % 4;
  bg.put(x, y, u === 0 && v === 0 ? CARP[1] : CARP[2]);
}
bg.rect(0, WALL_BOTTOM, W, 2, CARP[0]);
const LIT = { [CARP[1]]: CARP[2], [CARP[2]]: CARP[3], [CARP[3]]: CARP[4] };
bg.remap(LIT, (x, y) => y >= WALL_BOTTOM + 2 && y < STAGE && inEllipse(x, y, 240, 160, 130, 24) && (x + y) % 2 === 0);
bg.remap(LIT, (x, y) => y >= WALL_BOTTOM + 2 && y < STAGE && inEllipse(x, y, 240, 160, 100, 17));

// ---- 백드롭(남색 판 + 반복 로고) (112,22) 256×112 ----
const P = { x: 112, y: 22, w: 256, h: 112 };
const NAVY = ['#46598a', '#35436a', '#2a3550', '#1f2840', '#161d30'];
for (const lx of [P.x + 14, P.x + P.w - 22]) { bg.rect(lx, P.y + P.h, 8, 5, '#5b6475'); bg.rect(lx - 6, P.y + P.h + 4, 20, 2, '#3a3f50'); bg.hline(lx - 6, lx + 13, P.y + P.h + 6, OUT); } // 받침 다리
for (let y = P.y; y < P.y + P.h; y++) for (let x = P.x; x < P.x + P.w; x++) bg.put(x, y, x < P.x + 3 ? NAVY[1] : x > P.x + P.w - 4 ? NAVY[3] : NAVY[2]);
bg.remap({ [NAVY[2]]: NAVY[1] }, (x, y) => inEllipse(x, y, 240, 96, 90, 42) && ((x + y) % 2 === 0 || inEllipse(x, y, 240, 98, 70, 32))); // 조명 받은 가운데
const logo = guineaFace(11, 'gold');
for (let row = 0, y = P.y + 34; y < P.y + P.h - 12; y += 25, row++) for (let x = P.x + 14 + (row % 2) * 40; x < P.x + P.w - 30; x += 80) {
  bg.blit(logo, x, y);
  tinyText(bg, 'GUINEA', x + 16, y + 2, '#f1c66e'); tinyText(bg, 'TV', x + 22, y + 8, '#d79a49');
}
(function frame(x, y, w, h) { // 얇은 은색 테
  bg.rect(x - 2, y - 2, w + 4, 2, '#aab4c4'); bg.rect(x - 2, y + h, w + 4, 2, '#5b6475'); bg.rect(x - 2, y, 2, h, '#8a94a8'); bg.rect(x + w, y, 2, h, '#5b6475');
  bg.hline(x - 3, x + w + 2, y - 3, OUT); bg.hline(x - 3, x + w + 2, y + h + 2, OUT); bg.vline(x - 3, y - 3, y + h + 2, OUT); bg.vline(x + w + 2, y - 3, y + h + 2, OUT);
})(P.x, P.y, P.w, P.h);

// ---- 간판(빨간 판) (166,29) 148×22 — 글자는 게임이 그림 ----
const B = { x: 166, y: 29, w: 148, h: 22 };
bg.rect(B.x, B.y, B.w, B.h, '#b8424f'); bg.hline(B.x, B.x + B.w - 1, B.y, '#cf5a68'); bg.rect(B.x, B.y + B.h - 2, B.w, 2, '#8f2f3a');
bg.rect(B.x + 2, B.y + 2, B.w - 4, 1, '#e8a0a8'); bg.rect(B.x + 2, B.y + B.h - 4, B.w - 4, 1, '#e8a0a8'); // 안쪽 줄
bg.hline(B.x - 1, B.x + B.w, B.y - 1, OUT); bg.hline(B.x - 1, B.x + B.w, B.y + B.h, OUT); bg.vline(B.x - 1, B.y - 1, B.y + B.h, OUT); bg.vline(B.x + B.w, B.y - 1, B.y + B.h, OUT);
bg.rect(B.x + 1, B.y + B.h + 1, B.w, 1, NAVY[4]); // 그림자

// ---- 조명 스탠드(양옆) ----
function standLight(x, dir) {
  const g = new Img(40, 112), cx = 20;
  for (const [fx, fy] of [[4, 110], [36, 110], [cx, 108]]) g.line(cx, 86, fx, fy, '#3a3f50');
  g.rect(cx - 1, 26, 2, 62, '#5b6475'); g.vline(cx - 1, 26, 87, '#8a94a8'); g.rect(cx - 2, 66, 4, 3, '#2a2e3a'); // 기둥·조임쇠
  g.rect(cx - 7, 24, 14, 2, '#2a2e3a'); g.rect(cx - 7, 14, 2, 10, '#2a2e3a'); g.rect(cx + 5, 14, 2, 10, '#2a2e3a'); // 요크
  const bx = dir > 0 ? 8 : 12; g.rect(bx, 6, 20, 14, '#3a3f50'); g.hline(bx, bx + 19, 6, '#5b6475'); g.hline(bx, bx + 19, 19, '#2a2e3a'); for (let i = bx + 2; i < bx + 18; i += 3) g.vline(i, 9, 15, '#2a2e3a'); // 몸통·통풍구
  const lx = dir > 0 ? 28 : 4; g.rect(lx, 4, 8, 18, '#2a2e3a'); g.rect(lx + 2, 7, 4, 12, '#fff0d2'); g.rect(lx + 2, 8, 2, 4, '#ffffff'); // 렌즈
  g.rect(dir > 0 ? lx + 6 : lx - 2, 1, 4, 3, '#2a2e3a'); g.rect(dir > 0 ? lx + 6 : lx - 2, 22, 4, 3, '#2a2e3a'); // 날개
  g.outline();
  bg.blit(g, x - 20, STAGE - 112);
  bg.rect(x - 16, STAGE - 2, 32, 1, OUT, .35);
}
standLight(60, 1); standLight(420, -1);

// ---- 회사 깃발(백드롭 양옆) ----
function flag(cx, base, F, mark) {
  const g = new Img(34, 104), px = 6;
  g.rect(px - 1, 6, 3, 92, '#c9a96e'); g.vline(px - 1, 6, 97, '#e8c88a'); g.vline(px + 1, 6, 97, '#9b7a3e'); // 깃대
  g.ellipse(px, 4, 3, 3, '#f1c66e'); g.put(px - 1, 3, '#fff0d2'); // 금 꼭지
  for (const [fx, fy] of [[px - 7, 102], [px + 7, 102], [px, 100]]) g.line(px, 94, fx, fy, '#5b6475'); // 받침
  for (let y = 10; y < 70; y++) { // 늘어진 깃발: 깃대에 붙고 아래로 갈수록 좁아짐, 세로 주름
    const t = (y - 10) / 60, w = Math.round(24 - t * 14 - Math.max(0, t - .8) * 30);
    for (let x = px + 2; x < px + 2 + w; x++) { const u = (x - px + Math.round(t * 3)) % 7; g.put(x, y, u === 0 ? F[0] : u < 4 ? F[1] : u < 6 ? F[2] : F[3]); }
  }
  if (mark) g.blit(mark, px + 6, 18);
  g.outline();
  bg.blit(g, cx - px, base - 102);
  bg.rect(cx - 8, base - 1, 18, 2, OUT, .3);
}
flag(90, 134, ['#fff0d2', '#fbe4bc', '#e6cca1', '#c9b48e'], guineaFace(12, 'color'));
flag(386, 134, ['#7fa6d8', '#3f6fb0', '#2f5590', '#213e6a'], (() => { const s = new Img(13, 13); for (const [dx, dy] of [[6, 1], [6, 2], [5, 3], [6, 3], [7, 3], [1, 5], [2, 5], [3, 5], [4, 5], [5, 5], [6, 5], [7, 5], [8, 5], [9, 5], [10, 5], [11, 5], [3, 6], [4, 6], [5, 6], [6, 6], [7, 6], [8, 6], [9, 6], [4, 7], [5, 7], [6, 7], [7, 7], [8, 7], [4, 8], [5, 8], [7, 8], [8, 8], [3, 9], [4, 9], [8, 9], [9, 9]]) s.put(dx, dy, '#f1c66e'); return s; })());

// ---- 단 앞면(남색 천) + 객석 바닥(회색 카펫) ----
bg.rect(0, STAGE, W, 8, NAVY[3]); bg.hline(0, W, STAGE, '#aab4c4'); bg.hline(0, W, STAGE + 1, NAVY[1]);
for (let x = 0; x < W; x += 8) bg.vline(x, STAGE + 2, STAGE + 7, NAVY[4]);
bg.hline(0, W, STAGE - 1, OUT); bg.hline(0, W, STAGE + 8, OUT);
for (let y = STAGE + 9; y < H; y++) for (let x = 0; x < W; x++) bg.put(x, y, (x + y * 3) % 10 === 0 ? '#2f3445' : '#38302a');
bg.rect(0, STAGE + 9, W, 2, PAL.dark[2]);

// ============ 앞(책상·소품·객석) ============
const front = new Img(W, H);
const D = { x: 139, y: 138, w: 202, h: 44 };
front.rect(D.x - 2, D.y + D.h - 1, D.w + 4, 3, OUT, .35); // 바닥 그림자
const desk = new Img(D.w + 4, D.h);
desk.rect(0, 0, D.w + 4, 7, WD6); desk.hline(0, D.w + 3, 0, WD9); desk.hline(0, D.w + 3, 1, WD8); desk.hline(0, D.w + 3, 5, WD3); desk.hline(0, D.w + 3, 6, WD1); // 윗판
for (let k = 0; k < 14; k++) { const x = 6 + ((k * 37) % (D.w - 16)); desk.rect(x, 2 + (k % 3), 6 + (k * 7) % 10, 1, k % 2 ? WD5 : WD8); } // 나뭇결
for (let y = 7; y < D.h; y++) for (let x = 2; x < D.w + 2; x++) { const u = (x - 2) % 14; desk.put(x, y, y < 9 ? '#3c6b61' : u === 0 ? '#aeccc0' : u < 3 ? '#8aafa2' : u > 10 ? '#4d6657' : '#6e856c'); } // 천
desk.rect(2, 9, D.w, 1, '#fff0d2'); desk.rect(2, D.h - 3, D.w, 3, '#3c6b61'); // 윗단 흰 줄·밑단
desk.outline(); front.blit(desk, D.x - 2, D.y - 1);
const plate = new Img(46, 16); // 이름표(글자는 게임이)
plate.rect(1, 1, 44, 12, '#fff0d2'); plate.hline(1, 44, 1, '#ffffff'); plate.rect(1, 11, 44, 2, '#f1ce91'); plate.rect(1, 13, 44, 2, '#deb478'); plate.outline();
front.blit(plate, 217, 147);
function mic(x, F, lean) { // 마이크(코드 x 262·286·358 → 그림 196·214·268)
  const g = new Img(22, 32), bx = 11;
  g.ellipse(bx, 29, 6, 2, '#3a3f50'); g.hline(bx - 5, bx + 5, 28, '#5b6475');
  for (let k = 0; k <= 14; k++) { const t = k / 14, px = Math.round(bx + lean * t * t), py = 28 - k; g.put(px, py, k % 3 ? '#3a3f50' : '#8a94a8'); g.put(px + 1, py, '#2a2e3a'); }
  const hx = bx + lean, hy = 10;
  g.rect(hx - 3, hy + 2, 6, 5, F[1]); g.hline(hx - 3, hx + 2, hy + 2, F[0]); g.rect(hx - 2, hy + 4, 4, 1, '#fff0d2'); // 방송사 깃발
  g.ellipse(hx, hy - 1, 4, 4, '#3a3f50'); g.ellipse(hx - .5, hy - 1.5, 3.2, 3.2, '#5b6475'); for (let j = -3; j <= 1; j += 2) for (let i = -2; i <= 2; i += 2) g.put(hx + i, hy + j, '#2a2e3a'); g.put(hx - 2, hy - 3, '#aab4c4'); // 그물
  g.outline(); front.blit(g, x - 11, D.y - 30);
}
mic(196, ['#e86a6a', '#c23b3b'], 2); mic(214, ['#7fa6d8', '#3f6fb0'], 3); mic(268, ['#ffd36a', '#e0a526'], -3);
const bottle = new Img(10, 24);
bottle.rect(3, 0, 4, 3, '#3f6fb0'); bottle.hline(3, 6, 0, '#7fa6d8'); bottle.rect(2, 3, 6, 21, '#9fc3d6'); bottle.vline(3, 4, 22, '#d9edf5'); bottle.vline(7, 4, 22, '#6f98b0');
bottle.rect(2, 10, 6, 5, '#fff0d2'); bottle.hline(2, 7, 12, '#3f6fb0'); bottle.rect(2, 17, 6, 6, '#7fb0c8'); bottle.outline();
front.blit(bottle, 301, D.y - 23);
const cup = new Img(10, 10);
for (let y = 0; y < 9; y++) { const half = 4 - y * .1; cup.rect(Math.round(5 - half), y, Math.round(half * 2), 1, y === 0 ? '#ffffff' : y > 3 && y < 6 ? '#3f6fb0' : '#fff0d2'); } cup.vline(2, 1, 8, '#deb478'); cup.outline();
front.blit(cup, 155, D.y - 9);

// 객석 두 줄(뒷줄 → 앞줄)
const phones = [];
for (const [row, top, dim, seed0] of [[0, 196, .28, 100], [1, 209, .1, 300]]) {
  const rr = rng(seed0);
  for (let x = 4 + row * 11, k = 0; x < W; x += 22 + (rr() * 3 | 0), k++) {
    front.blit(audienceHead(seed0 + k, dim).img, x - 14, top - 2, { flip: rr() < .5 });
    if (rr() < .07) phones.push([x + (rr() < .5 ? -9 : 9), top, dim]);
  }
}
for (const [px, top, dim] of phones) front.blit(phoneHand(dim), px - 5, top - 12);
function tvCamera(x, dir) { // 삼각대 위 방송 카메라(옆모습, 렌즈가 무대 쪽)
  const g = new Img(40, 44), m = (v) => (dir > 0 ? v : 39 - v);
  for (const [fx, fy] of [[6, 43], [34, 43], [20, 42]]) g.line(20, 26, fx, fy, '#3a3f50');
  g.rect(18, 22, 4, 6, '#2a2e3a');
  for (let y = 8; y < 22; y++) for (let x = 6; x < 30; x++) g.put(m(x), y, y < 10 ? '#5b6475' : y > 19 ? '#2a2e3a' : '#3a3f50'); // 몸통
  for (let y = 10; y < 20; y++) for (let x = 30; x < 38; x++) g.put(m(x), y, x === 37 ? '#9fd3e6' : '#2a2e3a'); // 렌즈 통
  g.put(m(37), 12, '#ffffff');
  for (let y = 3; y < 8; y++) for (let x = 10; x < 20; x++) g.put(m(x), y, '#3a3f50'); g.rect(Math.min(m(12), m(17)), 5, 6, 1, '#5b6475'); // 손잡이
  g.put(m(8), 11, '#ff4a4a'); g.put(m(9), 11, '#ff4a4a'); // 촬영 중 불
  for (let y = 12; y < 18; y++) for (let x = 2; x < 6; x++) g.put(m(x), y, '#2a2e3a'); // 뷰파인더
  g.outline();
  front.blit(g, x - 20, 191);
}
tvCamera(30, 1); tvCamera(450, -1);
// 낮은 칸막이(관중은 상반신만): 나무 윗단 + 남색 천 판, 'PRESS' 표지
const WALL_Y = 234;
for (let y = WALL_Y; y < H; y++) for (let x = 0; x < W; x++) { const u = x % 60; front.put(x, y, u === 0 ? '#161d30' : u === 1 ? '#35436a' : '#2a3550'); }
front.rect(0, WALL_Y, W, 4, WD6); front.hline(0, W, WALL_Y, WD9); front.hline(0, W, WALL_Y + 1, WD8); front.hline(0, W, WALL_Y + 3, WD2);
front.hline(0, W, WALL_Y - 1, OUT); front.hline(0, W, WALL_Y + 4, OUT);
front.rect(0, WALL_Y + 5, W, 2, '#1f2840');
for (const px of [30, 150, 330, 450]) { const w = textW('PRESS') + 6; front.rect(px - w / 2, WALL_Y + 10, w, 9, '#fff0d2'); front.hline(px - w / 2, px + w / 2 - 1, WALL_Y + 18, '#deb478'); tinyText(front, 'PRESS', px - w / 2 + 3, WALL_Y + 12, '#2a3550'); }

writePng(out('bg-press-hall.png'), bg);
writePng(out('press-front.png'), front);
REPORTERS.forEach((R, i) => { writePng(out(`reporter-${i}.png`), reporter(R, false)); writePng(out(`reporter-${i}-raise.png`), reporter(R, true)); });
