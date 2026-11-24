// 기니 방 픽셀 배경 만들기: node tools/build-room-bg.mjs
// 현서님의 탑뷰 조각(assets/room/*-topview.png)을 한 장(assets/room/bg-room-pixel.png, 960×540)으로 합칩니다.
// - 빈 방 배경을 가로·세로로 조금 잘라 방을 줄이고, 나머지는 검은색(COLORS.void)으로 둡니다.
// - 배치는 처음 일러스트(assets/story/bg-guinea-room-day.png)를 따릅니다: 왼쪽 위 창문, 선반·침대·협탁, 거울·포스터, 오른쪽 문.
// - 개밥그릇·매트·러그·그림자는 여기서 픽셀로 직접 그립니다.
// 조각 위치를 바꾸면 games/room/game.js의 ROOM 좌표(화면 좌표 ÷ 1.5)도 같이 맞춰 주세요.
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(fileURLToPath(new URL('../', import.meta.url)));
const asset = (name) => path.join(root, 'assets', 'room', name);

// ---- PNG 읽기/쓰기(8비트, 인터레이스 없음) ----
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
function writePng(file, { width, height, data }) { // 불투명 RGB
  const raw = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) for (let i = 0; i < 3; i++) raw[y * (width * 3 + 1) + 1 + x * 3 + i] = data[(y * width + x) * 4 + i];
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4); ihdr[8] = 8; ihdr[9] = 2;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]));
}

// ---- 그리기 도구 ----
const W = 960, H = 540;
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const canvas = { width: W, height: H, data: new Uint8Array(W * H * 4) };
function put(x, y, color, alpha = 1) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const o = (y * W + x) * 4, c = typeof color === 'string' ? hex(color) : color;
  for (let i = 0; i < 3; i++) canvas.data[o + i] = Math.round(c[i] * alpha + canvas.data[o + i] * (1 - alpha));
  canvas.data[o + 3] = 255;
}
const rect = (x, y, w, h, color, alpha) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) put(i, j, color, alpha); };
function blit(img, dx, dy, sx = 0, sy = 0, sw = img.width, sh = img.height) {
  for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
    const s = ((sy + y) * img.width + sx + x) * 4, a = img.data[s + 3] / 255;
    if (a) put(dx + x, dy + y, [img.data[s], img.data[s + 1], img.data[s + 2]], a);
  }
}
const inEllipse = (x, y, cx, cy, rx, ry) => ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1;
// 바닥 그림자(픽셀 타원, 반투명 검정)
function shadow(cx, cy, rx, ry, alpha = 0.28) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (inEllipse(x, y, cx, cy, rx, ry)) put(x, y, '#17161b', alpha);
}

// ---- 1. 바탕(검정) + 줄인 빈 방 ----
rect(0, 0, W, H, '#080a0d');
const empty = readPng(asset('bg-guinea-room-topview-empty.png'));
// 원본 960×540에서 x 8~952, y 25~532(외곽 틀 포함)를 쓰고, 기둥 사이 벽 4곳(각 44px)과 바닥 판자 3줄(54px)을 빼서 방을 줄입니다.
const SRC = { x0: 8, x1: 953, y0: 25, y1: 533 };
const colCuts = [[160, 204], [300, 344], [560, 604], [800, 844]];
const rowCuts = [[388, 442]];
const ROOM_AT = { x: 96, y: 78 };
const keep = (from, to, cuts) => { const out = []; for (let v = from; v < to; v++) if (!cuts.some(([a, b]) => v >= a && v < b)) out.push(v); return out; };
const cols = keep(SRC.x0, SRC.x1, colCuts), rows = keep(SRC.y0, SRC.y1, rowCuts);
rows.forEach((sy, j) => cols.forEach((sx, i) => { const s = (sy * empty.width + sx) * 4; put(ROOM_AT.x + i, ROOM_AT.y + j, [empty.data[s], empty.data[s + 1], empty.data[s + 2]]); }));
// 화면 좌표: 벽 101~194, 징두리 195~252, 바닥선 253, 바닥 255~507, 방 안쪽 x 110~850

// ---- 2. 바닥 소품(가구 아래에 깔리는 것부터) ----
// 체크무늬 러그(협탁 앞)
function rug(x, y, w, h) {
  rect(x + 2, y + h, w - 2, 2, '#17161b', 0.25); // 그림자
  rect(x, y, w, h, '#8b6a4e');
  for (let j = y + 1; j < y + h - 1; j++) for (let i = x + 1; i < x + w - 1; i++) {
    const u = (i - x) % 24, v = (j - y) % 20;
    const band = v >= 8 && v <= 11, stripe = u >= 10 && u <= 13;
    let c = (u + v) % 2 ? '#f5dfb3' : '#fff0cc';                    // 크림 바탕(잔무늬)
    if (band || stripe) c = (u + v) % 2 ? '#7c8b78' : '#85a276';     // 세이지 굵은 줄
    if (band && stripe) c = '#526659';                                // 겹치는 칸
    if (u === 3 || v === 3) c = '#c48043';                            // 황토 가는 줄
    put(i, j, c);
  }
  rect(x + 1, y + h - 2, w - 2, 1, '#c2a882');
  for (let j = y + 1; j < y + h - 1; j += 2) { rect(x - 4, j, 4, 1, '#e7c58d'); rect(x + w, j, 4, 1, '#e7c58d'); put(x - 4, j, '#c2a882'); put(x + w + 3, j, '#c2a882'); } // 술
}
rug(340, 296, 118, 56);

// 개밥그릇 매트 + 뼈다귀
function mat(x, y, w, h) {
  rect(x + 2, y + h, w - 2, 2, '#17161b', 0.25);
  rect(x + 2, y, w - 4, h, '#2e482d'); rect(x, y + 2, w, h - 4, '#2e482d'); rect(x + 1, y + 1, w - 2, h - 2, '#2e482d');
  rect(x + 2, y + 1, w - 4, h - 2, '#667365'); rect(x + 1, y + 2, w - 2, h - 4, '#667365');
  for (let i = x + 4; i < x + w - 4; i += 2) { put(i, y + 3, '#7c8b78'); put(i + 1, y + h - 4, '#526659'); } // 바느질 선
  for (let j = y + 4; j < y + h - 4; j += 2) { put(x + 3, j, '#7c8b78'); put(x + w - 4, j + 1, '#526659'); }
}
function bone(x, y) { // 17×9 크림색 뼈다귀
  const shape = ['.###.......###.', '#www#.....#www#', '#wwww#####wwww#', '.#wwwwwwwwwwww#', '.#ssssssssssss#', '#wwss#####sssw#', '#wss#.....#ssw#', '.###.......###.'];
  shape.forEach((row, j) => [...row].forEach((c, i) => { const col = { '#': '#6c3e35', w: '#fff0d2', s: '#e3ccaa' }[c]; if (col) put(x + i, y + j, col); }));
}
// 낮고 넓은 개밥그릇(3/4 시점): 세이지색 옆면 + 크림 테두리 + 텅 빈 안쪽
function dogBowl(cx, top) {
  const rx = 27, ry = 10, side = 12, cy = top + ry;
  const halfAt = (y) => rx - (y - cy) * 0.2;                 // 아래로 갈수록 살짝 좁아지는 옆면
  const inBody = (x, y, grow = 0) => (y >= cy && y <= cy + side && Math.abs(x + 0.5 - cx) <= halfAt(y) + grow) ||
    inEllipse(x, y, cx, cy + side, halfAt(cy + side) + grow, ry * 0.75 + grow) || inEllipse(x, y, cx, cy, rx + grow, ry + grow);
  shadow(cx + 3, cy + side + 5, rx + 3, 5, 0.35);
  for (let y = top - 2; y <= cy + side + ry + 2; y++) for (let x = cx - rx - 2; x <= cx + rx + 2; x++) {
    if (inBody(x, y, 1)) put(x, y, '#17161b');
    if (inBody(x, y)) { const t = (x + 0.5 - cx) / rx; put(x, y, t < -0.55 ? '#85a276' : t > 0.6 ? '#526659' : '#738878'); }
  }
  // 옆면 잎 무늬(크림)
  const leaf = [[0, 0], [1, -1], [2, -1], [1, 0], [-1, 0], [-2, -1], [-1, -1]];
  for (const lx of [-16, 0, 16]) { for (const [dx, dy] of leaf) put(cx + lx + dx, cy + ry + 3 + dy, '#f5dfb3'); put(cx + lx, cy + ry + 4, '#e3ccaa'); }
  for (let i = -20; i <= 20; i += 2) put(cx + i, cy + ry + 6 - Math.round(Math.abs(i) / 10), '#94a491');
  // 크림 테두리 + 안쪽
  for (let y = top; y <= cy + ry; y++) for (let x = cx - rx; x <= cx + rx; x++) {
    if (!inEllipse(x, y, cx, cy, rx, ry)) continue;
    put(x, y, y < cy - 4 ? '#fff0d2' : '#f5dfb3');                             // 테두리 윗면
    if (inEllipse(x, y, cx, cy, rx - 3, ry - 2.5)) put(x, y, '#c2a882');      // 안쪽 벽(그늘)
    if (inEllipse(x, y, cx, cy + 2, rx - 6, ry - 4.5)) put(x, y, '#e3ccaa');  // 빈 바닥
    if (inEllipse(x, y, cx + 2, cy + 3, rx - 11, ry - 6.5)) put(x, y, '#f5dfb3');
  }
  for (let x = cx - rx + 4; x <= cx + rx - 4; x++) for (let y = top + 1; y < cy; y++) // 안쪽 테두리 선(위쪽 호)
    if (inEllipse(x, y, cx, cy, rx - 3, ry - 2.5) && !inEllipse(x, y - 1, cx, cy, rx - 3, ry - 2.5)) { put(x, y, '#9b8060'); break; }
  put(cx + 5, cy + 3, '#c48043'); put(cx - 7, cy + 4, '#ac794c');               // 부스러기 두 톨
  rect(cx - 18, top + 2, 6, 1, '#ffffff'); rect(cx - 21, top + 3, 3, 1, '#ffffff'); // 반짝임
}

// ---- 3. 벽 소품 + 가구 ----
const piece = (name) => readPng(asset(`${name}-topview.png`));
const at = {
  shelf:   { x: 262, y: 116 }, // 벽 선반(침대 위)
  bed:     { x: 200, y: 216 }, // 침대(머리맡이 벽 쪽)
  bedside: { x: 330, y: 186 }, // 협탁(침대 오른쪽)
  mirror:  { x: 486, y: 118 }, // 전신거울(벽에 붙임)
  poster:  { x: 580, y: 124 }, // 슈퍼스타 포스터
  door:    { x: 720, y: 116 }, // 문(오른쪽 벽)
  phone:   { x: 160, y: 372 }, // 휴대폰(침대 왼쪽 아래 바닥)
};
blit(piece('wall-shelf'), at.shelf.x, at.shelf.y);
blit(piece('poster-superstar'), at.poster.x, at.poster.y);
// 문: 벽에 끼워 넣은 느낌으로 문 아래 바닥선 쪽에 문지방 그림자
blit(piece('door'), at.door.x, at.door.y);
rect(at.door.x + 9, at.door.y + 141, 77, 2, '#17161b', 0.45);
// 거울: 다리 아래 그림자 후 거울
shadow(at.mirror.x + 47, at.mirror.y + 140, 30, 3, 0.35);
blit(piece('mirror'), at.mirror.x, at.mirror.y);
// 협탁·침대: 바닥 그림자 후 가구
shadow(at.bedside.x + 37, at.bedside.y + 92, 30, 4);
blit(piece('bedside-set'), at.bedside.x, at.bedside.y);
rect(at.bed.x + 24, at.bed.y + 186, 104, 5, '#17161b', 0.28); rect(at.bed.x + 125, at.bed.y + 60, 5, 130, '#17161b', 0.22);
blit(piece('bed'), at.bed.x, at.bed.y);
// 휴대폰(바닥에 놓임)
rect(at.phone.x + 5, at.phone.y + 44, 17, 2, '#17161b', 0.3);
blit(piece('phone'), at.phone.x, at.phone.y);
// 개밥그릇(오른쪽 아래 가운데쯤)
mat(588, 410, 104, 52);
dogBowl(624, 416);
bone(658, 444);

const out = asset('bg-room-pixel.png');
writePng(out, canvas);
console.log(`만들었어요: ${path.relative(root, out)}`);
