// 기자회견장 픽셀 그림 만들기: node tools/build-press-art.mjs
// 기니·경비원 그림과 같은 밀도(그림 1칸 = 화면 2px)로 480×270에 그린 뒤 2배로 키워 assets/press/에 저장합니다.
// 색은 기니의 방에서 뽑은 색(tools/pixel-kit.mjs PAL) 위주, 검은 외곽선 + 3~4단계 덩어리 음영.
//   bg-press-hall.png  뒤 배경(불투명): 커튼 가림막·크림 벽·세이지 징두리·무대 커튼·회견 판·현수막·조명·화분·무대 마루·객석 바닥
//   press-front.png    책상·마이크·물병·컵·이름표·객석 두 줄(투명) → 기니보다 앞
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

// ---- 벽 ----
const r = rng(41);
bg.rect(0, 0, W, WALL_BOTTOM, '#f1ce91');
for (let i = 0; i < 26; i++) { // 얼룩(방 벽처럼 옅은 덩어리)
  const cx = r() * W, cy = 24 + r() * 60, rx = 8 + r() * 22, ry = 3 + r() * 7, c = r() < .6 ? '#e8be7c' : '#deb478';
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (inEllipse(x, y, cx, cy, rx, ry) && ((x * 3 + y * 5) % 7 > 1 || inEllipse(x, y, cx, cy, rx * .7, ry * .7))) if (y < 76) bg.put(x, y, c);
}
// 세로 벽 기둥(나무)
for (const px of [56, 152, 328, 424]) { bg.rect(px - 4, 14, 8, 62, WD5); bg.rect(px - 4, 14, 2, 62, WD8); bg.rect(px + 2, 14, 2, 62, WD3); bg.vline(px - 5, 14, 75, OUT); bg.vline(px + 4, 14, 75, OUT); }
// 징두리(세이지 판자) y 76~100
bg.rect(0, 76, W, 24, '#6e856c');
for (let x = 0; x < W; x += 10) { bg.vline(x, 80, 97, '#4d6657'); bg.vline(x + 1, 80, 97, '#8aafa2'); }
bg.rect(0, 76, W, 4, WD5); bg.hline(0, W, 76, WD8); bg.hline(0, W, 79, WD2); bg.hline(0, W, 75, OUT); bg.hline(0, W, 80, '#4d6657'); // 위 몰딩
bg.rect(0, 97, W, 3, '#3c6b61'); bg.hline(0, W, 99, OUT); // 걸레받이
for (let i = 0; i < 12; i++) { const x = r() * W | 0; bg.rect(x, 93 + (r() * 3 | 0), 2 + (r() * 5 | 0), 1, WD8); } // 긁힌 자국

// ---- 무대 마루 y 100~186 (가로 널빤지 8칸 높이) ----
for (let y = WALL_BOTTOM, row = 0; y < STAGE; y += 8, row++) {
  for (let x = -(row % 3) * 22, k = 0; x < W; k++) {
    const len = 46 + ((row * 31 + k * 17) % 5) * 9, base = [WD5, WD4, WD5, WD3][(row + k) % 4];
    bg.rect(x, y, len, 8, base);
    bg.hline(x, x + len - 1, y, WD7); bg.hline(x, x + len - 1, y + 7, WD2); bg.vline(x, y, y + 7, WD1);
    for (let g = 0; g < 3; g++) { const gx = x + 4 + ((k * 13 + g * 19 + row * 7) % Math.max(5, len - 10)), gy = y + 2 + ((g + k + row) % 4); bg.rect(gx, gy, 3 + (g * 5 + k) % 6, 1, g % 2 ? WD3 : WD6); } // 결
    x += len;
  }
}
bg.rect(0, WALL_BOTTOM, W, 2, WD1); // 벽 밑 그늘
// 무대 가운데 조명 웅덩이(두 단계)
bg.remap(LIGHTER, (x, y) => y >= WALL_BOTTOM + 2 && y < STAGE && inEllipse(x, y, 240, 160, 120, 22) && (x + y) % 2 === 0);
bg.remap(LIGHTER, (x, y) => y >= WALL_BOTTOM + 2 && y < STAGE && inEllipse(x, y, 240, 160, 96, 16));

// ---- 회견 판(남색 천 + 금테 + 반복 로고) (112,22) 256×112 ----
const P = { x: 112, y: 22, w: 256, h: 112 };
const NAVY = ['#46598a', '#35436a', '#2a3550', '#1f2840', '#161d30'];
for (const lx of [P.x + 16, P.x + P.w - 24]) { bg.rect(lx, P.y + P.h, 8, 4, WD3); bg.rect(lx - 3, P.y + P.h + 3, 14, 2, WD1); bg.hline(lx - 3, lx + 10, P.y + P.h + 5, OUT); } // 받침
for (let y = P.y; y < P.y + P.h; y++) for (let x = P.x; x < P.x + P.w; x++) {
  const u = (x - P.x) % 21; // 세로 주름
  bg.put(x, y, u === 0 || u === 1 ? NAVY[1] : u >= 17 ? (u === 20 ? NAVY[4] : NAVY[3]) : NAVY[2]);
}
bg.remap({ [NAVY[2]]: NAVY[1], [NAVY[3]]: NAVY[2], [NAVY[1]]: NAVY[0] }, (x, y) => inEllipse(x, y, 240, 92, 82, 40) && x >= P.x && x < P.x + P.w && y >= P.y && y < P.y + P.h); // 조명 받은 가운데
const logo = guineaFace(9, 'gold');
for (let row = 0, y = P.y + 36; y < P.y + P.h - 12; y += 24, row++) for (let x = P.x + 12 + (row % 2) * 28; x < P.x + P.w - 16; x += 56) {
  bg.blit(logo, x, y);
  const sx = x + 30, sy = y + 6; // 별
  if (sx < P.x + P.w - 6) for (const [dx, dy, c] of [[0, -2, '#d79a49'], [0, -1, '#f1c66e'], [-2, 0, '#d79a49'], [-1, 0, '#f1c66e'], [0, 0, '#fff0d2'], [1, 0, '#f1c66e'], [2, 0, '#d79a49'], [0, 1, '#f1c66e'], [0, 2, '#d79a49']]) bg.put(sx + dx, sy + dy, c);
}
// 금테
(function frame(x, y, w, h) {
  bg.rect(x - 4, y - 4, w + 8, 4, '#d79a49'); bg.rect(x - 4, y + h, w + 8, 4, '#a16d34'); bg.rect(x - 4, y, 4, h, '#d79a49'); bg.rect(x + w, y, 4, h, '#a16d34');
  bg.hline(x - 3, x + w + 2, y - 3, '#f1c66e'); bg.vline(x - 3, y - 3, y + h + 2, '#f1c66e'); bg.hline(x - 1, x + w, y + h + 2, WD3); bg.vline(x + w + 2, y - 1, y + h + 2, WD3);
  bg.hline(x - 5, x + w + 4, y - 5, OUT); bg.hline(x - 5, x + w + 4, y + h + 4, OUT); bg.vline(x - 5, y - 5, y + h + 4, OUT); bg.vline(x + w + 4, y - 5, y + h + 4, OUT);
  bg.hline(x - 1, x + w, y - 1, OUT); bg.vline(x - 1, y - 1, y + h, OUT); bg.hline(x - 1, x + w, y + h, WD1); bg.vline(x + w, y - 1, y + h, WD1);
  for (let k = x + 6; k < x + w - 4; k += 16) { bg.put(k, y - 2, '#fff0d2'); bg.put(k, y + h + 1, '#f1c66e'); } // 장식 점
})(P.x, P.y, P.w, P.h);

// ---- 무대 커튼(양옆) + 위 가림막 ----
const RED = ['#cf5a68', '#b8424f', '#8f2f3a', '#6e2230'];
function curtain(x0, x1, tieY, side) {
  for (let y = 10; y < STAGE; y++) {
    const pinch = y > tieY - 6 && y < tieY + 6 ? 1 - Math.cos((y - tieY) / 6 * Math.PI / 2) : 1; // 묶은 자리에서 좁아짐
    const width = Math.round((x1 - x0) * (y < tieY ? 1 - (y - 10) / (tieY - 10) * .35 : .65 + (y - tieY) / (STAGE - tieY) * .35) * (.85 + .15 * pinch));
    const from = side < 0 ? x0 : x1 - width;
    for (let x = from; x < from + width; x++) {
      const u = ((x - x0 + (y < tieY ? 0 : Math.round((y - tieY) * .15 * -side))) % 9 + 9) % 9;
      bg.put(x, y, u === 0 ? RED[0] : u < 3 ? RED[1] : u < 7 ? RED[2] : RED[3]);
    }
    bg.put(side < 0 ? from + width : from - 1, y, OUT);
  }
  const tx = side < 0 ? x0 + Math.round((x1 - x0) * .4) : x1 - Math.round((x1 - x0) * .4); // 금색 끈
  bg.rect(tx - 7, tieY - 2, 14, 4, '#d79a49'); bg.hline(tx - 7, tx + 6, tieY - 2, '#f1c66e'); bg.hline(tx - 7, tx + 6, tieY + 1, WD4);
  bg.rect(tx - 1, tieY + 2, 3, 8, '#d79a49'); bg.put(tx, tieY + 9, '#a16d34'); bg.put(tx - 1, tieY + 10, '#f1c66e'); bg.put(tx + 1, tieY + 10, '#f1c66e');
  bg.hline(tx - 8, tx + 7, tieY - 3, OUT); bg.hline(tx - 8, tx + 7, tieY + 2, OUT);
}
curtain(0, 40, 118, -1); curtain(440, 480, 118, 1);
for (let x = 0; x < W; x++) { // 위 가림막(물결 + 금술)
  const sc = Math.round(Math.abs(Math.sin(x / 40 * Math.PI)) * 5), bottom = 16 + sc, u = x % 40;
  for (let y = 0; y < bottom; y++) bg.put(x, y, y < 3 ? RED[3] : u < 2 ? RED[0] : u > 34 ? RED[3] : RED[2]);
  bg.put(x, bottom - 3, '#f1c66e'); bg.put(x, bottom - 2, '#a16d34');
  if (x % 2 === 0) for (let k = 0; k < 3 + (x % 4 ? 0 : 1); k++) bg.put(x, bottom - 1 + k, k === 2 ? '#a16d34' : '#d79a49');
}
bg.rect(0, 0, W, 4, PAL.dark[2]); bg.hline(0, W, 4, OUT); // 천장

// ---- 현수막(빨간 천) (166,29) 148×22 ----
const B = { x: 166, y: 29, w: 148, h: 22 };
for (const hx of [184, 296]) bg.line(hx + (hx < 240 ? -10 : 10), 20, hx, B.y - 3, WD1); // 줄
for (let y = B.y; y < B.y + B.h; y++) for (let x = B.x; x < B.x + B.w; x++) { const u = (x - B.x) % 24; bg.put(x, y, y < B.y + 2 ? RED[3] : u === 0 ? RED[0] : u > 20 ? RED[3] : RED[1]); }
bg.hline(B.x, B.x + B.w - 1, B.y + 2, '#f1c66e'); bg.hline(B.x, B.x + B.w - 1, B.y + B.h - 3, '#f1c66e'); bg.hline(B.x, B.x + B.w - 1, B.y + B.h - 2, '#a16d34');
for (let x = B.x; x < B.x + B.w; x += 2) { bg.put(x, B.y + B.h, '#d79a49'); bg.put(x, B.y + B.h + 1, '#d79a49'); bg.put(x, B.y + B.h + 2, '#a16d34'); } // 술
bg.vline(B.x - 1, B.y, B.y + B.h, OUT); bg.vline(B.x + B.w, B.y, B.y + B.h, OUT);
bg.rect(B.x - 6, B.y - 4, B.w + 12, 3, WD6); bg.hline(B.x - 6, B.x + B.w + 5, B.y - 4, WD8); bg.hline(B.x - 6, B.x + B.w + 5, B.y - 2, WD2); // 막대
for (const ex of [B.x - 8, B.x + B.w + 6]) { bg.rect(ex, B.y - 5, 3, 5, WD3); bg.put(ex + 1, B.y - 4, WD8); }
bg.hline(B.x - 8, B.x + B.w + 8, B.y - 5, OUT); bg.hline(B.x - 6, B.x + B.w + 5, B.y - 1, OUT);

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
  for (let y = STAGE - 100; y < STAGE; y++) { // 빛 기둥: 한 단계 밝게(줄무늬 계단)
    const t = (y - (STAGE - 100)) / 100, x0 = x + dir * (18 + t * 120), half = 3 + t * 26;
    for (let px = Math.round(x0 - half); px < x0 + half; px++) { const c = bg.get(px, y); if (c && LIGHTER[c] && (px + y) % 2 === 0 && px > 44 && px < 436) bg.put(px, y, LIGHTER[c]); }
  }
  bg.blit(g, x - 20, STAGE - 112);
  bg.rect(x - 16, STAGE - 2, 32, 1, OUT, .35);
}
standLight(60, 1); standLight(420, -1);

// ---- 화분(무대 위, 회견 판 양옆) ----
function plant(cx, base, seed) {
  const g = new Img(44, 64), rr = rng(seed), L = PAL.leaf;
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI / 2 + (i - 4) * .32 + (rr() - .5) * .2, len = 16 + rr() * 14;
    const lx = 22 + Math.cos(a) * len * .9, ly = 44 + Math.sin(a) * len;
    g.line(22, 44, Math.round(lx), Math.round(ly), L[1]);
    const rx = 4 + rr() * 2, ry = 7 + rr() * 2, tilt = Math.cos(a) * .6;
    for (let y = -ry; y <= ry; y++) for (let x = -rx - 3; x <= rx + 3; x++) {
      const xx = x - y * tilt; if (!inEllipse(xx, y, 0, 0, rx, ry)) continue;
      g.put(Math.round(lx + x), Math.round(ly + y), Math.abs(xx) < .6 ? L[1] : xx < -rx * .25 ? L[3] : xx > rx * .4 ? L[1] : L[2]);
    }
    g.put(Math.round(lx - rx * .4), Math.round(ly - ry * .4), L[4]);
  }
  g.outline();
  const pot = new Img(24, 20);
  for (let y = 4; y < 20; y++) { const half = 9 - (y - 4) * .2; pot.rect(Math.round(12 - half), y, Math.round(half * 2), 1, '#cb7a3c'); pot.rect(Math.round(12 - half), y, 3, 1, '#d79a49'); pot.rect(Math.round(12 + half) - 4, y, 4, 1, '#a16d34'); }
  pot.rect(1, 0, 22, 5, '#d79a49'); pot.hline(1, 22, 0, '#f1c66e'); pot.hline(1, 22, 4, '#a16d34'); pot.outline();
  g.blit(pot, 10, 42);
  bg.rect(cx - 12, base - 1, 26, 2, OUT, .3);
  bg.blit(g, cx - 22, base - 62);
}
plant(92, 136, 7); plant(388, 136, 19);

// ---- 무대 앞 판 + 객석 바닥 ----
bg.rect(0, STAGE, W, 8, WD3); bg.hline(0, W, STAGE, WD8); bg.hline(0, W, STAGE + 1, WD6); bg.hline(0, W, STAGE + 7, WD1);
for (let x = 0; x < W; x += 16) { bg.vline(x, STAGE + 2, STAGE + 6, WD1); bg.vline(x + 1, STAGE + 2, STAGE + 6, WD4); }
bg.hline(0, W, STAGE - 1, OUT); bg.hline(0, W, STAGE + 8, OUT);
for (let y = STAGE + 9; y < H; y++) for (let x = 0; x < W; x++) { const u = (x + (y >> 3) * 4) % 8, v = y % 8; bg.put(x, y, Math.abs(u - 4) + Math.abs(v - 4) === 3 ? '#4a3328' : PAL.dark[3]); }
bg.rect(0, STAGE + 9, W, 2, PAL.dark[2]);

// ============ 앞(책상·소품·객석) ============
const front = new Img(W, H);
const D = { x: 139, y: 138, w: 202, h: 44 };
front.rect(D.x - 2, D.y + D.h - 1, D.w + 4, 3, OUT, .35); // 바닥 그림자
const desk = new Img(D.w + 4, D.h);
desk.rect(0, 0, D.w + 4, 7, WD6); desk.hline(0, D.w + 3, 0, WD9); desk.hline(0, D.w + 3, 1, WD8); desk.hline(0, D.w + 3, 5, WD3); desk.hline(0, D.w + 3, 6, WD1); // 윗판
for (let k = 0; k < 14; k++) { const x = 6 + ((k * 37) % (D.w - 16)); desk.rect(x, 2 + (k % 3), 6 + (k * 7) % 10, 1, k % 2 ? WD5 : WD8); } // 나뭇결
for (let y = 7; y < D.h; y++) for (let x = 2; x < D.w + 2; x++) { const u = (x - 2) % 14; desk.put(x, y, y < 9 ? '#3c6b61' : u === 0 ? '#aeccc0' : u < 3 ? '#8aafa2' : u > 10 ? '#4d6657' : '#6e856c'); } // 천
desk.rect(2, D.h - 9, D.w, 2, '#f1c66e'); desk.rect(2, D.h - 7, D.w, 1, '#a16d34'); // 금띠
for (let x = 2; x < D.w + 2; x += 2) for (let k = 0; k < 5; k++) desk.put(x, D.h - 6 + k, k === 4 ? '#a16d34' : '#d79a49'); // 술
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

writePng(out('bg-press-hall.png'), bg);
writePng(out('press-front.png'), front);
REPORTERS.forEach((R, i) => { writePng(out(`reporter-${i}.png`), reporter(R, false)); writePng(out(`reporter-${i}-raise.png`), reporter(R, true)); });
