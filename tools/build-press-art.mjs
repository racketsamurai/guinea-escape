// 기자회견장 픽셀 그림 만들기: node tools/build-press-art.mjs
// 기니의 방(assets/room/bg-guinea-room-topview-empty.png)의 벽·징두리·창문·마루를 그대로 가져와 같은 질감으로 맞추고,
// 회견 판·현수막·조명·화분·책상·마이크·객석·기자 뒷모습은 여기서 1픽셀 단위로 음영을 넣어 그립니다.
// 만드는 그림(assets/press/, 모두 960×540 화면 기준 1배):
//   bg-press-hall.png  뒤 배경(불투명)                  → games/press/game.js가 맨 뒤에 그림
//   press-front.png    책상·마이크·물병·이름표·객석(투명) → 기니보다 앞에 그림
//   reporter-{0,1,2}.png / reporter-{0,1,2}-raise.png  기자 뒷모습 150×170(팔 내림 / 마이크 든 팔 올림)
// 자리는 games/press/art.js의 PRESS(게임 코드 좌표 = 화면 ÷ 1.5)와 맞춰 두었습니다. 글자(현수막·이름표)는 게임이 따로 그립니다.
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(fileURLToPath(new URL('../', import.meta.url)));
const outDir = path.join(root, 'assets', 'press');
fs.mkdirSync(outDir, { recursive: true });

// ---- PNG 읽기/쓰기 ----
function readPng(file) {
  const buf = fs.readFileSync(file);
  let pos = 8, width, height, type, palette, trns; const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos), name = buf.toString('ascii', pos + 4, pos + 8), data = buf.subarray(pos + 8, pos + 8 + len);
    if (name === 'IHDR') { width = data.readUInt32BE(0); height = data.readUInt32BE(4); type = data[9]; if (data[8] !== 8 || data[12]) throw new Error(`지원하지 않는 PNG: ${file}`); }
    else if (name === 'PLTE') palette = data; else if (name === 'tRNS') trns = data; else if (name === 'IDAT') idat.push(data);
    pos += 12 + len;
  }
  const bpp = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[type], stride = width * bpp;
  const raw = zlib.inflateSync(Buffer.concat(idat)), out = new Uint8Array(width * height * 4);
  let prev = new Uint8Array(stride);
  for (let y = 0; y < height; y++) {
    const f = raw[y * (stride + 1)], line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)), cur = new Uint8Array(stride);
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? cur[i - bpp] : 0, b = prev[i], c = i >= bpp ? prev[i - bpp] : 0;
      let v = line[i];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      cur[i] = v & 255;
    }
    for (let x = 0; x < width; x++) {
      const o = (y * width + x) * 4;
      if (type === 6) out.set(cur.subarray(x * 4, x * 4 + 4), o);
      else if (type === 2) out.set([cur[x * 3], cur[x * 3 + 1], cur[x * 3 + 2], 255], o);
      else if (type === 3) { const k = cur[x]; out.set([palette[k * 3], palette[k * 3 + 1], palette[k * 3 + 2], trns && k < trns.length ? trns[k] : 255], o); }
      else if (type === 0) out.set([cur[x], cur[x], cur[x], 255], o);
      else out.set([cur[x * 2], cur[x * 2], cur[x * 2], cur[x * 2 + 1]], o);
    }
    prev = cur;
  }
  return { width, height, data: out };
}
const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcTable[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (name, data) => { const head = Buffer.alloc(4), tail = Buffer.alloc(4), body = Buffer.concat([Buffer.from(name, 'ascii'), data]); head.writeUInt32BE(data.length); tail.writeUInt32BE(crc(body)); return Buffer.concat([head, body, tail]); };
function writePng(name, img) { // RGBA
  const { width, height, data } = img, raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) raw.set(data.subarray(y * width * 4, (y + 1) * width * 4), y * (width * 4 + 1) + 1);
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4); ihdr[8] = 8; ihdr[9] = 6;
  fs.writeFileSync(path.join(outDir, name), Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]));
  console.log(`만들었어요: assets/press/${name}`);
}

// ---- 그리기 도구 ----
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const OUT = '#17161b';
class Img {
  constructor(width, height, fill) { this.width = width; this.height = height; this.data = new Uint8Array(width * height * 4); if (fill) this.rect(0, 0, width, height, fill); }
  put(x, y, color, alpha = 1) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.width || y >= this.height || !color) return;
    const o = (y * this.width + x) * 4, c = typeof color === 'string' ? hex(color) : color, d = this.data, a0 = d[o + 3] / 255;
    const a = alpha + a0 * (1 - alpha);
    if (a <= 0) return;
    for (let i = 0; i < 3; i++) d[o + i] = Math.round((c[i] * alpha + d[o + i] * a0 * (1 - alpha)) / a);
    d[o + 3] = Math.round(a * 255);
  }
  rect(x, y, w, h, color, alpha) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.put(i, j, color, alpha); }
  alpha(x, y) { return x < 0 || y < 0 || x >= this.width || y >= this.height ? 0 : this.data[(y * this.width + x) * 4 + 3]; }
  blit(img, dx, dy, { sx = 0, sy = 0, sw = img.width, sh = img.height, flip = false, alpha = 1 } = {}) {
    for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
      const s = ((sy + y) * img.width + sx + (flip ? sw - 1 - x : x)) * 4, a = img.data[s + 3] / 255;
      if (a) this.put(dx + x, dy + y, [img.data[s], img.data[s + 1], img.data[s + 2]], a * alpha);
    }
  }
  // 그려진 픽셀 둘레(상하좌우로 비어 있는 칸)에 외곽선
  outline(color = OUT) {
    const marks = [];
    for (let y = 0; y < this.height; y++) for (let x = 0; x < this.width; x++) {
      if (this.alpha(x, y) > 0) continue;
      if (this.alpha(x - 1, y) > 128 || this.alpha(x + 1, y) > 128 || this.alpha(x, y - 1) > 128 || this.alpha(x, y + 1) > 128) marks.push([x, y]);
    }
    for (const [x, y] of marks) this.put(x, y, color);
    return this;
  }
}
const inEllipse = (x, y, cx, cy, rx, ry) => ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1;
function ellipse(img, cx, cy, rx, ry, color, alpha) { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (inEllipse(x, y, cx, cy, rx, ry)) img.put(x, y, color, alpha); }
function line(img, x0, y0, x1, y1, color, width = 1, alpha) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1;
  for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; img.rect(Math.round(x - (width - 1) / 2), Math.round(y - (width - 1) / 2), width, width, color, alpha); }
}
const dither = (x, y) => (x + y) % 2 === 0;
function rng(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }
// 3×5 픽셀 글자(로고용)
const FONT3 = { G: ['111', '100', '101', '101', '111'], U: ['101', '101', '101', '101', '111'], I: ['111', '010', '010', '010', '111'], N: ['101', '111', '111', '101', '101'], E: ['111', '100', '110', '100', '111'], A: ['010', '101', '111', '101', '101'] };
function tinyText(img, text, x, y, color) { [...text].forEach((ch, k) => FONT3[ch]?.forEach((row, j) => [...row].forEach((v, i) => { if (v === '1') img.put(x + k * 4 + i, y + j, color); }))); }

// ============ 1. 뒤 배경 ============
const room = readPng(path.join(root, 'assets', 'room', 'bg-guinea-room-topview-empty.png'));
const bg = new Img(960, 540, '#080a0d');
const STAGE_FRONT = 372; // 무대 앞 끝(화면 y) = 코드 248
bg.blit(room, 0, 0, { sh: STAGE_FRONT });                                 // 방의 들보·크림 벽·징두리·마루 그대로
bg.blit(room, 780, 55, { sx: 28, sy: 55, sw: 130, sh: 146, flip: true });  // 오른쪽에도 같은 창문(좌우 반전)
for (let k = 0; k < 3; k++) { // 오른쪽 창문 햇빛(바닥)
  for (let y = 206; y < 258; y++) { const off = (y - 206) * 0.9; bg.rect(Math.round(808 - off + k * 28), y, 18, 1, '#ffd98a', 0.14); }
}
// 무대 앞 판(세로 나무판)
for (let x = 0; x < 960; x++) for (let y = STAGE_FRONT; y < STAGE_FRONT + 18; y++) {
  const u = x % 32;
  let c = u === 0 ? '#4a3020' : u < 3 ? '#9a6a44' : (x >> 5) % 2 ? '#7c5438' : '#845a3c';
  if (y === STAGE_FRONT) c = '#e0a065'; else if (y === STAGE_FRONT + 1) c = '#c48043'; else if (y >= STAGE_FRONT + 16) c = '#3a2418';
  bg.put(x, y, c);
}
bg.rect(0, STAGE_FRONT - 3, 960, 3, '#17161b', 0.18);
// 객석 바닥(어두운 카펫 + 마름모 무늬)
for (let y = STAGE_FRONT + 18; y < 540; y++) for (let x = 0; x < 960; x++) {
  const u = (x + (y >> 4) * 8) % 16, v = y % 16, diamond = Math.abs(u - 8) + Math.abs(v - 8) === 7;
  bg.put(x, y, diamond ? '#323848' : dither(x, y) && (y % 4 === 0) ? '#252a37' : '#2a2f3d');
}
bg.rect(0, STAGE_FRONT + 18, 960, 4, '#0e0f14', 0.5);

// 회견 판(남색 천 + 금테 + 반복 로고)
const P = { x: 225, y: 45, w: 510, h: 222 };
for (let x = P.x - 6; x < P.x + P.w + 6; x++) for (let y = P.y + P.h - 4; y < P.y + P.h + 8; y++) if (inEllipse(x, y, P.x + P.w / 2, P.y + P.h + 2, P.w / 2 + 6, 7)) bg.put(x, y, OUT, 0.3); // 바닥 그림자
for (const lx of [P.x + 26, P.x + P.w - 40]) { bg.rect(lx, P.y + P.h, 14, 6, '#4a3020'); bg.rect(lx, P.y + P.h, 14, 1, '#7c5438'); bg.rect(lx - 4, P.y + P.h + 5, 22, 2, '#2e1e14'); }
for (let y = P.y; y < P.y + P.h; y++) for (let x = P.x; x < P.x + P.w; x++) {
  const fx = x - P.x, fy = y - P.y;
  const fold = (fx + 8) % 34; // 세로 주름
  let c = '#2a3550';
  if (fold < 5) c = fold < 2 || !dither(x, y) ? '#35436a' : '#2f3c5d';
  else if (fold > 29) c = fold > 31 || dither(x, y) ? '#1f2840' : '#25304a';
  if (fy < 18 && dither(x, y) && fy % 3 === 0) c = '#222c44'; // 위쪽 그늘
  bg.put(x, y, c);
}
// 판 가운데에 조명이 비친 밝은 곳
for (let y = P.y; y < P.y + P.h; y++) for (let x = P.x; x < P.x + P.w; x++) {
  if (inEllipse(x, y, 480, 205, 170, 90)) bg.put(x, y, '#ffe7a8', inEllipse(x, y, 480, 210, 110, 60) ? 0.07 : 0.04);
}
// 반복 로고: 금색 기니 얼굴 + GUINEA, 사이사이 별
const FACE = ['..XX...XX..', '.XooX.XooX.', '.XXXXXXXXX.', 'XXwwXXXwwXX', 'XXwkXXXkwXX', 'XXXXXnXXXXX', '.XXXXXXXXX.', '..XXXXXXX..'];
for (let row = 0, y = P.y + 74; y < P.y + P.h - 20; y += 44, row++) {
  for (let x = P.x + 20 + (row % 2) * 48; x < P.x + P.w - 30; x += 96) {
    FACE.forEach((r, j) => [...r].forEach((ch, i) => { const col = { X: '#c9a96e', o: '#e8bc6c', w: '#e8bc6c', k: '#2a3550', n: '#9b7a3e' }[ch]; if (col) bg.put(x + i, y + j, col); }));
    bg.put(x + 3, y + 3, '#fff3c4');
    tinyText(bg, 'GUINEA', x - 6, y + 11, '#9b7a3e');
    const sx = x + 48, sy = y + 6; // 별
    for (const [dx, dy, col] of [[0, -2, '#c9a96e'], [0, -1, '#e8bc6c'], [-2, 0, '#c9a96e'], [-1, 0, '#e8bc6c'], [0, 0, '#fff3c4'], [1, 0, '#e8bc6c'], [2, 0, '#c9a96e'], [0, 1, '#e8bc6c'], [0, 2, '#c9a96e']]) if (sx + dx < P.x + P.w - 8) bg.put(sx + dx, sy + dy, col);
  }
}
// 금테(위·왼쪽 밝게, 아래·오른쪽 어둡게)
for (let k = 0; k < 6; k++) {
  const c = k === 0 || k === 5 ? OUT : k === 1 ? '#f2cf7e' : k === 4 ? '#8a6a3e' : '#c9a96e';
  bg.rect(P.x - 6 + k, P.y - 6 + k, P.w + 12 - k * 2, 1, k === 4 ? '#9b7a3e' : c); // 위
  bg.rect(P.x - 6 + k, P.y + P.h + 5 - k, P.w + 12 - k * 2, 1, k === 1 ? '#c9a96e' : k === 2 || k === 3 ? '#9b7a3e' : c); // 아래
  bg.rect(P.x - 6 + k, P.y - 6 + k, 1, P.h + 12 - k * 2, c); // 왼
  bg.rect(P.x + P.w + 5 - k, P.y - 6 + k, 1, P.h + 12 - k * 2, k === 1 ? '#c9a96e' : k === 2 || k === 3 ? '#9b7a3e' : c); // 오른
}
for (let x = P.x - 2; x < P.x + P.w + 2; x += 24) { bg.put(x, P.y - 3, '#fff3c4'); bg.put(x, P.y + P.h + 2, '#e8bc6c'); } // 금테 장식점

// 현수막(빨간 천, 주름·금테·술) — 게임 코드 (222,36) 196×34 → 화면 (333,54) 294×51
const B = { x: 333, y: 56, w: 294, h: 44 };
const hook = [[372, 40], [588, 40]];
for (const [hx, hy] of hook) { bg.rect(hx - 3, hy - 2, 6, 4, '#5a3822'); bg.put(hx - 2, hy - 2, '#8a6446'); }
line(bg, hook[0][0], hook[0][1] + 2, B.x + 4, B.y - 3, '#5a3822', 2); line(bg, hook[1][0], hook[1][1] + 2, B.x + B.w - 4, B.y - 3, '#5a3822', 2);
for (let y = B.y; y < B.y + B.h; y++) for (let x = B.x; x < B.x + B.w; x++) {
  const fx = x - B.x, fy = y - B.y, fold = fx % 42, sag = Math.round(Math.sin((fx / B.w) * Math.PI) * 2);
  if (fy > B.h - 3 + sag) continue;
  let c = '#b8424f';
  if (fold < 4) c = fold < 2 || dither(x, y) ? '#cf5a68' : '#c24d5b';
  else if (fold > 37) c = fold > 39 || dither(x, y) ? '#9a3442' : '#a83a49';
  if (fy < 3) c = '#8f2f3a';
  if (fy === 5 || fy === B.h - 7 + sag) c = '#e8bc6c'; else if (fy === 6 || fy === B.h - 6 + sag) c = '#9b7a3e';
  bg.put(x, y, c);
}
for (let x = B.x; x < B.x + B.w; x++) { // 아래 금술
  const fx = x - B.x, sag = Math.round(Math.sin((fx / B.w) * Math.PI) * 2), len = 5 + ((fx * 7) % 3);
  if (fx % 2 === 0) for (let k = 0; k < len; k++) bg.put(x, B.y + B.h - 3 + sag + k, k === len - 1 ? '#9b7a3e' : fx % 4 ? '#e8bc6c' : '#c9a96e');
}
for (let x = B.x; x < B.x + B.w; x++) { bg.put(x, B.y + B.h - 3 + Math.round(Math.sin(((x - B.x) / B.w) * Math.PI) * 2), OUT); bg.put(x, B.y - 1, OUT); }
for (let y = B.y; y < B.y + B.h - 2; y++) { bg.put(B.x - 1, y, OUT); bg.put(B.x + B.w, y, OUT); }
// 위 막대(나무, 둥근 끝)
bg.rect(B.x - 8, B.y - 5, B.w + 16, 5, '#c48043'); bg.rect(B.x - 8, B.y - 5, B.w + 16, 1, '#e0a065'); bg.rect(B.x - 8, B.y - 1, B.w + 16, 1, '#7c5438');
for (const ex of [B.x - 12, B.x + B.w + 6]) { ellipse(bg, ex + 3, B.y - 3, 4, 4, '#7c5438'); ellipse(bg, ex + 2, B.y - 4, 2, 2, '#c48043'); }
bg.rect(B.x - 8, B.y - 6, B.w + 16, 1, OUT);

// 조명 스탠드 + 빛(무대 양쪽에서 책상을 비춤)
function spotlight(x, dir) {
  const lens = { x: x + dir * 16, y: 124 }, aim = { x: 480 - dir * 40, y: 300 };
  const ang = Math.atan2(aim.y - lens.y, aim.x - lens.x);
  for (let y = 60; y < STAGE_FRONT; y++) for (let px = 0; px < 960; px++) { // 빛 기둥(계단식으로 옅어짐)
    const dx = px - lens.x, dy = y - lens.y, d = Math.hypot(dx, dy); if (d < 8 || d > 460) continue;
    const off = Math.abs(((Math.atan2(dy, dx) - ang + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    if (off < 0.13) bg.put(px, y, '#ffe7a8', (off < 0.07 ? 0.09 : 0.05) * (1 - d / 520) * (dither(px, y) ? 1.15 : 0.85));
  }
  // 삼각대
  for (const [fx, fy] of [[x - 24, 366], [x + 24, 366], [x, 370]]) line(bg, x, 326, fx, fy, '#2a2e3a', 2);
  bg.rect(x - 2, 140, 4, 190, '#3a3f50'); bg.rect(x - 2, 140, 1, 190, '#5b6475'); bg.rect(x + 1, 140, 1, 190, '#23262f');
  bg.rect(x - 4, 236, 8, 4, '#2a2e3a'); // 조임 나사
  // 조명 몸통(요크 + 상자 + 날개 + 렌즈)
  line(bg, x - 12, 142, x - 12, 128, '#2a2e3a', 2); line(bg, x + 12, 142, x + 12, 128, '#2a2e3a', 2); bg.rect(x - 12, 141, 25, 2, '#2a2e3a');
  const lamp = new Img(44, 36);
  lamp.rect(6, 8, 28, 20, '#2f343f'); lamp.rect(6, 8, 28, 2, '#4a5268'); lamp.rect(6, 26, 28, 2, '#1d2028');
  for (let i = 9; i < 31; i += 3) lamp.rect(i, 12, 1, 8, '#1d2028'); // 통풍구
  const lx = dir > 0 ? 34 : 0;
  lamp.rect(lx, 6, 10, 24, '#3a3f50'); lamp.rect(lx + (dir > 0 ? 2 : 1), 9, 7, 18, '#fff3c4'); lamp.rect(lx + (dir > 0 ? 3 : 2), 11, 4, 8, '#ffffff'); // 렌즈
  lamp.rect(lx + (dir > 0 ? 8 : -2), 2, 3, 6, '#2a2e3a'); lamp.rect(lx + (dir > 0 ? 8 : -2), 28, 3, 6, '#2a2e3a'); // 날개
  lamp.outline();
  bg.blit(lamp, x - 22, 106);
  ellipse(bg, lens.x + dir * 4, 124, 16, 14, '#fff3c4', 0.12);
  ellipse(bg, x, 368, 30, 3, OUT, 0.3);
}
spotlight(81, 1); spotlight(879, -1);

// 화분(무대 위, 회견 판 양옆)
function plant(cx, base, seed) {
  const r = rng(seed), g = new Img(80, 110);
  const greens = ['#3f7a44', '#4f8f4f', '#5ea35a', '#2e5e36'];
  for (let i = 0; i < 16; i++) { // 잎
    const a = -Math.PI / 2 + (r() - .5) * 2.4, len = 26 + r() * 30, lx = 40 + Math.cos(a) * len * .7, ly = 74 + Math.sin(a) * len;
    line(g, 40, 76, lx, ly, '#2e5e36', 1);
    const rx = 5 + r() * 4, ry = 9 + r() * 5, col = greens[Math.floor(r() * 3)];
    ellipse(g, lx, ly, rx, ry, col);
    ellipse(g, lx - 1, ly - 2, rx * .5, ry * .55, '#7fbf6e', 0.55);
    line(g, lx, ly - ry + 2, lx, ly + ry - 2, '#2e5e36', 1, 0.6);
  }
  g.rect(28, 74, 24, 4, '#c0643e'); g.rect(26, 72, 28, 4, '#d9784a'); g.rect(26, 72, 28, 1, '#ef9a6a'); // 화분 테
  for (let y = 78; y < 100; y++) { const half = 12 - (y - 78) * 0.18; g.rect(Math.round(40 - half), y, Math.round(half * 2), 1, '#b85a36'); g.rect(Math.round(40 - half), y, 3, 1, '#d9784a'); g.rect(Math.round(40 + half - 3), y, 3, 1, '#8f4228'); }
  g.outline();
  ellipse(bg, cx + 2, base + 1, 16, 3, OUT, 0.32);
  bg.blit(g, cx - 40, base - 100);
}
plant(186, 270, 7); plant(774, 270, 19);

// ============ 2. 앞(책상·마이크·객석) ============
const front = new Img(960, 540);
const D = { x: 279, y: 276, w: 402, h: 87 };
front.rect(D.x - 4, D.y + D.h - 2, D.w + 8, 6, OUT, 0.32); // 바닥 그림자
// 윗판(마루 나뭇결 색)
const slab = new Img(D.w + 4, 16), sr = rng(3);
slab.rect(0, 0, D.w + 4, 14, '#c48043');
for (let i = 0; i < 70; i++) { const y = 2 + Math.floor(sr() * 9), x = Math.floor(sr() * (D.w - 20)), len = 10 + Math.floor(sr() * 40); slab.rect(x, y, len, 1, sr() < .5 ? '#b0703a' : '#d08a50'); }
slab.rect(0, 0, D.w + 4, 1, '#efb06e'); slab.rect(0, 1, D.w + 4, 1, '#dc9a5c');
slab.rect(0, 10, D.w + 4, 3, '#9a5f32'); slab.rect(0, 13, D.w + 4, 1, '#5a3822');
slab.outline(); front.blit(slab, D.x - 2, D.y - 1);
// 천(세이지, 주름, 금술)
const cloth = new Img(D.w, D.h - 12);
for (let y = 0; y < D.h - 22; y++) for (let x = 0; x < D.w; x++) {
  const u = x % 22; let c = '#738878';
  if (u < 4) c = u < 2 || dither(x, y) ? '#85a276' : '#7c9578';
  else if (u > 17) c = u > 19 || dither(x, y) ? '#526659' : '#667365';
  if (y < 3) c = '#3c4c42';
  if (y === D.h - 25) c = '#e8bc6c'; else if (y === D.h - 24) c = '#9b7a3e';
  cloth.put(x, y, c);
}
for (let x = 1; x < D.w - 1; x += 2) { const len = 7 + ((x * 5) % 4); for (let k = 0; k < len; k++) cloth.put(x, D.h - 23 + k, k === len - 1 ? '#9b7a3e' : x % 4 === 1 ? '#e8bc6c' : '#c9a96e'); }
cloth.outline(); front.blit(cloth, D.x, D.y + 14);
// 이름표(종이 삼각대) — 글자는 게임이 그림
const plate = new Img(90, 30);
plate.rect(2, 2, 86, 24, '#fff0d2'); plate.rect(2, 2, 86, 1, '#ffffff'); plate.rect(2, 22, 86, 4, '#e3ccaa'); plate.rect(2, 25, 86, 1, '#c2a882');
plate.rect(0, 8, 2, 18, '#e3ccaa'); plate.rect(88, 8, 2, 18, '#c2a882');
plate.outline(); front.blit(plate, 435, 296);
// 마이크 3개(기니 얼굴을 가리지 않게 양옆) — 코드 x 262·286·358 → 화면 393·429·537
function mic(x, foam, lean) {
  const g = new Img(40, 60), bx = 20;
  ellipse(g, bx, 54, 9, 3, '#2a2e3a'); g.rect(bx - 8, 53, 16, 1, '#4a5268');
  for (let k = 0; k <= 24; k++) { const t = k / 24, px = bx + lean * t * t, py = 52 - k; g.rect(Math.round(px) - 1, Math.round(py), 2, 1, k % 3 ? '#3a3f50' : '#5b6475'); }
  const hx = bx + lean, hy = 22;
  g.rect(hx - 4, hy - 2, 8, 8, '#2a2e3a'); for (let j = 0; j < 8; j += 2) for (let i = 0; i < 8; i += 2) g.put(hx - 4 + i, hy - 2 + j, '#5b6475');
  ellipse(g, hx, hy - 6, 7, 6, foam); ellipse(g, hx - 2, hy - 8, 3, 2, '#ffffff', 0.35);
  g.rect(hx - 6, hy + 4, 12, 8, foam); g.rect(hx - 6, hy + 4, 12, 1, '#ffffff', 0.4); g.rect(hx - 3, hy + 7, 6, 2, '#fff0d2'); // 방송사 깃발
  g.outline();
  front.blit(g, x - 20, D.y - 54);
}
mic(393, '#c23b3b', 4); mic(429, '#3f6fb0', 5); mic(537, '#e0a526', -5);
// 물병·종이컵
const bottle = new Img(20, 46);
bottle.rect(5, 0, 10, 5, '#3f6fb0'); bottle.rect(5, 0, 10, 1, '#7fa6d8');
bottle.rect(3, 5, 14, 40, '#9fc3d6'); bottle.rect(4, 7, 2, 36, '#d9edf5'); bottle.rect(14, 7, 2, 36, '#7fa6bb');
bottle.rect(3, 18, 14, 9, '#fff0d2'); bottle.rect(3, 21, 14, 2, '#3f6fb0'); bottle.rect(3, 26, 14, 1, '#c2a882');
bottle.rect(3, 30, 14, 15, '#8ab4ca', 0.6);
bottle.outline(); front.blit(bottle, 609, D.y - 44);
const cup = new Img(20, 20);
for (let y = 0; y < 18; y++) { const half = 8 - y * 0.12; cup.rect(Math.round(10 - half), y, Math.round(half * 2), 1, y < 2 ? '#ffffff' : y > 6 && y < 10 ? '#3f6fb0' : '#fff0d2'); }
cup.rect(4, 2, 2, 14, '#e3ccaa', 0.7); cup.outline(); front.blit(cup, 318, D.y - 18);

// 객석 뒤통수 두 줄(뒷줄 → 앞줄 순서로), 몇 명은 휴대폰을 들어 찍음
const HAIRS = [['#2a2024', '#3d3036', '#15121a'], ['#5a3a26', '#77513a', '#3b2618'], ['#3b2a22', '#54402f', '#241812'], ['#7c5438', '#9a6e4c', '#5a3822'], ['#1d1a1c', '#33303a', '#0e0d10'], ['#c9a96e', '#e3c88e', '#9b7a3e'], ['#8f4a3a', '#b0644f', '#6a3226']];
const COATS = [['#3a3f50', '#4a5268', '#2a2e3a'], ['#4a3a48', '#5f4c5c', '#33283a'], ['#2f4a44', '#3f6058', '#203430'], ['#5a4632', '#735b42', '#3f3022'], ['#30364a', '#424a62', '#22273a'], ['#6c3e35', '#86503f', '#492a26']];
function person(img, cx, top, s, r) {
  const hair = HAIRS[Math.floor(r() * HAIRS.length)], coat = COATS[Math.floor(r() * COATS.length)], g = new Img(s * 3, 140);
  const hx = s * 1.5, hy = 4 + s / 2;
  // 어깨·외투
  for (let y = Math.round(hy + s * .55); y < 140; y++) { const half = Math.min(s * 1.05, s * .55 + (y - hy - s * .55) * 1.4); for (let x = Math.round(hx - half); x < hx + half; x++) g.put(x, y, x < hx - half + 3 ? coat[1] : x > hx + half - 4 ? coat[2] : coat[0]); }
  g.rect(Math.round(hx - s * .25), Math.round(hy + s * .45), Math.round(s * .5), 4, '#e0b48c'); // 목
  // 귀 → 머리
  ellipse(g, hx - s / 2 + 1, hy + 2, 2.5, 4, '#e8bc96'); ellipse(g, hx + s / 2 - 1, hy + 2, 2.5, 4, '#d9a87e');
  for (let y = 0; y < g.height; y++) for (let x = 0; x < g.width; x++) {
    if (!inEllipse(x, y, hx, hy, s / 2, s / 2 + 1)) continue;
    const t = (x + .5 - hx) / (s / 2), top2 = (y + .5 - hy) / (s / 2);
    g.put(x, y, t > .45 ? hair[2] : (t < -.2 && top2 < -.3) ? hair[1] : hair[0]);
  }
  const style = r();
  if (style < .14) { ellipse(g, hx, hy - s / 2 + 1, s * .22, s * .18, hair[0]); ellipse(g, hx - 1, hy - s / 2, s * .1, s * .08, hair[1]); } // 올림머리
  else if (style < .26) { for (let y = Math.round(hy - s / 2 - 1); y < hy - 1; y++) for (let x = Math.round(hx - s / 2 - 1); x <= hx + s / 2; x++) if (inEllipse(x, y, hx, hy, s / 2 + 1, s / 2 + 2)) g.put(x, y, y < hy - s / 2 + 2 ? '#e8bc6c' : '#c23b3b'); } // 털모자
  g.put(Math.round(hx - s / 4), Math.round(hy - s / 3), '#ffffff', 0.25);
  g.outline('#0e0f14');
  img.blit(g, Math.round(cx - hx), top - 4);
  return { hx: cx, top };
}
const phones = [];
for (const [row, y0, s, seed] of [[0, 393, 24, 11], [1, 420, 27, 23]]) {
  const r = rng(seed);
  for (let x = 9 + row * 21; x < 960; x += 45) {
    const cx = x + Math.round(r() * 9);
    person(front, cx, y0, s, r);
    if (r() < .22) phones.push([cx + (r() < .5 ? -16 : 14), y0, r]);
  }
}
for (const [px, y0] of phones) { // 휴대폰 든 손
  const g = new Img(24, 40);
  g.rect(9, 18, 6, 20, '#7c5438'); g.rect(9, 18, 2, 20, '#9a6e4c');
  ellipse(g, 12, 17, 4, 4, '#e8bc96');
  g.rect(6, 0, 12, 18, '#1d1a1c'); g.rect(8, 2, 8, 13, '#9fd3e6'); g.rect(8, 2, 3, 13, '#c8ecf5'); g.put(12, 16, '#5b6475');
  g.outline('#0e0f14');
  front.blit(g, px - 12, y0 - 30);
  ellipse(front, px, y0 - 22, 10, 9, '#9fd3e6', 0.12); // 화면 빛
}

// ============ 3. 기자 뒷모습(150×170, 팔 내림 / 팔 올림) ============
const REPORTERS = [
  { jacket: ['#3d5a78', '#56769a', '#263a50'], hair: ['#2a2024', '#45383f', '#15121a'], style: 'short', item: 'mic', foam: '#c23b3b' },
  { jacket: ['#8b6a4e', '#a8876a', '#6c4e38'], hair: ['#5a3a26', '#7d5638', '#3b2618'], style: 'pony', item: 'recorder', foam: '#3f6fb0' },
  { jacket: ['#526659', '#6c8474', '#3c4c42'], hair: ['#c9a96e', '#e3c88e', '#9b7a3e'], style: 'cap', item: 'mic', foam: '#e0a526' },
];
const SKIN = ['#f0c8a0', '#ffdcb8', '#d9a87e'];
function reporter(R, raise) {
  const g = new Img(150, 170), cx = 75, J = R.jacket, H = R.hair;
  // 몸통·어깨(무대 조명이 위쪽 가장자리를 비춤)
  for (let y = 100; y < 170; y++) for (let x = 0; x < 150; x++) {
    const body = inEllipse(x, y, cx, 128, 60, 26) || (y >= 128 && x >= 15 && x < 135);
    if (!body) continue;
    const rim = !(inEllipse(x, y - 2, cx, 128, 60, 26) || (y - 2 >= 128 && x >= 15 && x < 135));
    let c = J[0];
    if (x < 26) c = J[1]; else if (x > 124) c = J[2];
    else if (x > 110 && dither(x, y)) c = J[2];
    if (rim) c = J[1];
    if (x === cx && y > 112) c = J[2]; // 등 솔기
    if ((x === 32 || x === 118) && y > 126) c = J[2]; // 소매 솔기
    g.put(x, y, c);
  }
  for (const [x0, y0] of [[48, 122], [96, 120]]) for (let k = 0; k < 10; k++) g.put(x0 + k, y0 + Math.round(k * .5), J[2]); // 주름
  g.rect(cx - 3, 160, 6, 10, J[2]); // 뒤트임
  // 셔츠 깃·목·출입증 줄
  g.rect(cx - 13, 98, 26, 8, '#f5f0e6'); g.rect(cx - 13, 104, 26, 2, '#d8d2c4');
  g.rect(cx - 9, 86, 18, 13, SKIN[0]); g.rect(cx + 4, 86, 5, 13, SKIN[2]); g.rect(cx - 9, 86, 18, 3, SKIN[2]);
  g.rect(cx - 12, 98, 2, 12, '#3f6fb0'); g.rect(cx + 10, 98, 2, 12, '#3f6fb0');
  // 귀 → 머리(뒤통수)
  ellipse(g, cx - 21, 70, 4, 7, SKIN[0]); ellipse(g, cx - 21, 70, 2, 4, SKIN[2]); ellipse(g, cx + 21, 70, 4, 7, SKIN[2]);
  const hy = 64;
  for (let y = 36; y < 100; y++) for (let x = 40; x < 110; x++) {
    if (!inEllipse(x, y, cx, hy, 21, 25)) continue;
    const t = (x + .5 - cx) / 21, v = (y + .5 - hy) / 25;
    let c = H[0];
    if (t > .5 || (t > .3 && dither(x, y))) c = H[2];
    else if (t < -.35 && v < -.2) c = H[1];
    if (!inEllipse(x, y - 2, cx, hy, 21, 25)) c = H[1]; // 위 테두리 빛
    if ((x - cx + 40) % 9 === 0 && v > -.6 && v < .7 && !dither(x, y)) c = H[2]; // 머리결
    g.put(x, y, c);
  }
  if (R.style === 'short') for (let x = cx - 16; x <= cx + 16; x++) for (let y = 84; y < 90; y++) if (inEllipse(x, y, cx, hy, 21, 25)) g.put(x, y, dither(x, y) ? H[2] : SKIN[2]); // 짧게 친 뒷머리
  if (R.style === 'pony') {
    ellipse(g, cx, 44, 9, 7, H[0]); ellipse(g, cx - 2, 42, 4, 3, H[1]);
    for (let y = 48; y < 116; y++) { const half = Math.max(2, 7 - (y - 48) * 0.07); for (let x = Math.round(cx - half); x <= cx + half; x++) g.put(x, y, x > cx + half - 2 ? H[2] : x < cx - half + 2 ? H[1] : H[0]); }
    g.rect(cx - 7, 48, 14, 5, '#c23b3b'); g.rect(cx - 7, 48, 14, 1, '#e86a6a');
  }
  if (R.style === 'cap') {
    for (let y = 36; y < 66; y++) for (let x = 50; x < 102; x++) if (inEllipse(x, y, cx, hy, 22, 26) && y < 64) g.put(x, y, x > 88 ? '#8f2f3a' : y < 40 ? '#e05a5a' : '#c23b3b');
    for (let x = cx - 8; x <= cx + 8; x++) for (let y = 56; y < 64; y++) if (inEllipse(x, y, cx, 64, 8, 7)) g.put(x, y, H[0]); // 뒤 구멍으로 보이는 머리
    g.rect(cx - 8, 55, 17, 2, '#6e2230'); g.rect(cx - 2, 54, 4, 3, '#e8bc6c'); // 조절 끈
    g.rect(cx - 3, 36, 6, 3, '#e05a5a'); // 꼭지
    for (const s of [cx - 12, cx, cx + 12]) for (let y = 40; y < 62; y += 2) g.put(s, y, '#8f2f3a'); // 박음질
  }
  if (raise) { // 오른쪽 팔을 들어 마이크/녹음기
    for (let k = 0; k <= 60; k++) { const t = k / 60, x = 118 + 6 * Math.sin(t * Math.PI) + t * 4, y = 118 - t * 70; g.rect(Math.round(x - 8), Math.round(y), 16, 2, J[0]); g.rect(Math.round(x + 4), Math.round(y), 4, 2, J[2]); g.rect(Math.round(x - 8), Math.round(y), 2, 2, J[1]); }
    g.rect(114, 46, 16, 5, '#f5f0e6'); // 소매 끝 셔츠
    ellipse(g, 122, 40, 8, 7, SKIN[0]); g.rect(116, 38, 12, 1, SKIN[2]); g.rect(116, 42, 12, 1, SKIN[2]); ellipse(g, 126, 41, 3, 5, SKIN[2]);
    if (R.item === 'mic') {
      g.rect(119, 12, 6, 26, '#2a2e3a'); g.rect(119, 12, 2, 26, '#4a5268');
      ellipse(g, 122, 9, 8, 8, R.foam); ellipse(g, 119, 6, 3, 3, '#ffffff', .35);
      g.rect(113, 18, 18, 10, R.foam); g.rect(113, 18, 18, 1, '#ffffff', .4); g.rect(117, 21, 10, 3, '#fff0d2');
    } else {
      g.rect(113, 14, 18, 26, '#2a2e3a'); g.rect(113, 14, 18, 2, '#4a5268');
      for (let j = 18; j < 28; j += 2) for (let i = 116; i < 128; i += 2) g.put(i, j, '#5b6475');
      ellipse(g, 122, 33, 2, 2, '#ff4a4a'); g.rect(115, 36, 14, 1, '#5b6475');
    }
  }
  g.outline();
  return g;
}
writePng('bg-press-hall.png', bg);
writePng('press-front.png', front);
REPORTERS.forEach((R, i) => { writePng(`reporter-${i}.png`, reporter(R, false)); writePng(`reporter-${i}-raise.png`, reporter(R, true)); });
