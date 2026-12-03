// 픽셀 그림 도구(tools/build-press-art.mjs·build-hall-art.mjs가 함께 씀).
// 기니·경비원 그림과 같은 밀도로 맞추려고 "그림 1칸 = 화면 2px"로 그립니다: 480×270에 그리고 2배로 키워 저장.
// 규칙: 검은 외곽선(#17161b), 재질마다 3~4단계 색(밝음·기본·그늘·깊은 그늘), 점묘(디더링) 대신 덩어리 음영.
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';

export const OUT = '#17161b';

// 기니의 방 그림(assets/room)에서 뽑은 색. 새 그림은 되도록 이 색만 씁니다.
export const PAL = {
  wood: ['#4a3328', '#63432e', '#7c5033', '#98653b', '#a16d34', '#b47b44', '#cb7a3c', '#cb9456', '#d79a49', '#d9aa68'],
  cream: ['#deb478', '#e8be7c', '#f1c66e', '#f1ce91', '#f8dda5', '#fbe4bc', '#fff0d2', '#ffe3a2'],
  sage: ['#263b2b', '#2d554d', '#3c6b61', '#4d6657', '#4f8076', '#69968a', '#6e856c', '#8aafa2', '#aeccc0'],
  leaf: ['#263b2b', '#435f35', '#647f44', '#8d9c58', '#bac071', '#d9d393'],
  dark: ['#080a0d', '#17161b', '#262324', '#38302a'],
};

export const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const toHex = (r, g, b) => '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
// 색 섞기(t=0 → a, 1 → b). 조명 단계색을 만들 때만 씁니다.
export const mix = (a, b, t) => { const x = hex(a), y = hex(b); return toHex(...x.map((v, i) => v + (y[i] - v) * t)); };

export function rng(seed) { let s = seed % 2147483647 || 1; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }
export const inEllipse = (x, y, cx, cy, rx, ry) => ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1;

export class Img {
  constructor(width, height, fill) { this.width = width; this.height = height; this.data = new Uint8Array(width * height * 4); if (fill) this.rect(0, 0, width, height, fill); }
  in(x, y) { return x >= 0 && y >= 0 && x < this.width && y < this.height; }
  put(x, y, color, alpha = 1) {
    x = Math.round(x); y = Math.round(y);
    if (!this.in(x, y) || !color) return;
    const o = (y * this.width + x) * 4, c = typeof color === 'string' ? hex(color) : color, d = this.data, a0 = d[o + 3] / 255;
    const a = alpha + a0 * (1 - alpha);
    if (a <= 0) return;
    for (let i = 0; i < 3; i++) d[o + i] = Math.round((c[i] * alpha + d[o + i] * a0 * (1 - alpha)) / a);
    d[o + 3] = Math.round(a * 255);
  }
  get(x, y) { if (!this.in(x, y)) return null; const o = (y * this.width + x) * 4; return this.data[o + 3] ? toHex(this.data[o], this.data[o + 1], this.data[o + 2]) : null; }
  alpha(x, y) { return this.in(x, y) ? this.data[(y * this.width + x) * 4 + 3] : 0; }
  clear(x, y) { if (this.in(x, y)) this.data.fill(0, (y * this.width + x) * 4, (y * this.width + x) * 4 + 4); }
  rect(x, y, w, h, color, alpha) { for (let j = Math.round(y); j < Math.round(y + h); j++) for (let i = Math.round(x); i < Math.round(x + w); i++) this.put(i, j, color, alpha); }
  hline(x0, x1, y, color) { for (let x = Math.round(x0); x <= Math.round(x1); x++) this.put(x, y, color); }
  vline(x, y0, y1, color) { for (let y = Math.round(y0); y <= Math.round(y1); y++) this.put(x, y, color); }
  ellipse(cx, cy, rx, ry, color, alpha) { for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++) for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) if (inEllipse(x, y, cx, cy, rx, ry)) this.put(x, y, color, alpha); }
  line(x0, y0, x1, y1, color) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1; for (let i = 0; i <= n; i++) this.put(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, color); }
  // 칠해진 칸을 조건에 맞게 다른 색으로(음영 덩어리용)
  recolor(test, color) { for (let y = 0; y < this.height; y++) for (let x = 0; x < this.width; x++) if (this.alpha(x, y) > 0 && test(x, y, this.get(x, y))) this.put(x, y, color); }
  // 색 바꾸기 표(조명 웅덩이·어두운 뒷줄 등): map에 있는 색만 바꿈
  remap(map, test = () => true) { for (let y = 0; y < this.height; y++) for (let x = 0; x < this.width; x++) { const c = this.get(x, y); if (c && map[c] && test(x, y)) this.put(x, y, map[c]); } }
  blit(img, dx, dy, { flip = false, alpha = 1 } = {}) {
    for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) {
      const s = (y * img.width + (flip ? img.width - 1 - x : x)) * 4, a = img.data[s + 3] / 255;
      if (a) this.put(dx + x, dy + y, [img.data[s], img.data[s + 1], img.data[s + 2]], a * alpha);
    }
    return this;
  }
  // 바깥 둘레에 1칸 외곽선(상하좌우)
  outline(color = OUT) {
    const marks = [];
    for (let y = 0; y < this.height; y++) for (let x = 0; x < this.width; x++) {
      if (this.alpha(x, y) > 0) continue;
      if (this.alpha(x - 1, y) > 128 || this.alpha(x + 1, y) > 128 || this.alpha(x, y - 1) > 128 || this.alpha(x, y + 1) > 128) marks.push([x, y]);
    }
    for (const [x, y] of marks) this.put(x, y, color);
    return this;
  }
  copy() { const c = new Img(this.width, this.height); c.data.set(this.data); return c; }
  // n배 키우기(가장 가까운 칸)
  scale(n) {
    const out = new Img(this.width * n, this.height * n);
    for (let y = 0; y < out.height; y++) for (let x = 0; x < out.width; x++) { const s = ((y / n | 0) * this.width + (x / n | 0)) * 4, o = (y * out.width + x) * 4; out.data.set(this.data.subarray(s, s + 4), o); }
    return out;
  }
}

// 외곽선 안쪽 그늘: 아래·오른쪽 가장자리 칸을 그늘색으로(빛이 왼쪽 위에서 옴)
export function edgeShade(img, shade, { right = 1, bottom = 1 } = {}) {
  const marks = [];
  for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) {
    if (!img.alpha(x, y) || img.get(x, y) === OUT) continue;
    let edge = false;
    for (let k = 1; k <= right; k++) if (!img.alpha(x + k, y) || img.get(x + k, y) === OUT) edge = true;
    for (let k = 1; k <= bottom; k++) if (!img.alpha(x, y + k) || img.get(x, y + k) === OUT) edge = true;
    if (edge) marks.push([x, y]);
  }
  for (const [x, y] of marks) img.put(x, y, shade);
  return img;
}

// ---- PNG ----
export function readPng(file) {
  const buf = fs.readFileSync(file);
  let pos = 8, width, height, type, palette, trns; const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos), name = buf.toString('ascii', pos + 4, pos + 8), data = buf.subarray(pos + 8, pos + 8 + len);
    if (name === 'IHDR') { width = data.readUInt32BE(0); height = data.readUInt32BE(4); type = data[9]; }
    else if (name === 'PLTE') palette = data; else if (name === 'tRNS') trns = data; else if (name === 'IDAT') idat.push(data);
    pos += 12 + len;
  }
  const bpp = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[type], stride = width * bpp;
  const raw = zlib.inflateSync(Buffer.concat(idat)), img = new Img(width, height), out = img.data;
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
  return img;
}
const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcTable[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (name, data) => { const head = Buffer.alloc(4), tail = Buffer.alloc(4), body = Buffer.concat([Buffer.from(name, 'ascii'), data]); head.writeUInt32BE(data.length); tail.writeUInt32BE(crc(body)); return Buffer.concat([head, body, tail]); };
// RGBA로 저장. scale배 키워서(기본 2 = 화면 크기)
export function writePng(file, img, scale = 2) {
  const big = scale === 1 ? img : img.scale(scale), { width, height, data } = big, raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) raw.set(data.subarray(y * width * 4, (y + 1) * width * 4), y * (width * 4 + 1) + 1);
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4); ihdr[8] = 8; ihdr[9] = 6;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]));
  console.log(`만들었어요: ${path.relative(process.cwd(), file)} (${width}×${height})`);
}

// ---- 자주 쓰는 소품 ----
// 정면 기니 얼굴 아이콘(포스터·로고). w = 가로 칸 수. tone: 'color'(기니 색) | 'gold'(금박)
export function guineaFace(w, tone = 'color') {
  const C = tone === 'gold'
    ? { a: '#d79a49', b: '#f1c66e', b2: '#e8be7c', a2: '#a16d34', ear: '#cb9456', eye: '#4a3328', nose: '#a16d34', hi: '#fff0d2' }
    : { a: '#cb7a3c', b: '#fbe4bc', b2: '#e6cca1', a2: '#a16d34', ear: '#fa9ea0', eye: '#17161b', nose: '#fa9ea0', hi: '#fafafa' };
  const h = Math.round(w * .78), g = new Img(w + 2, h + 2), cx = (w + 2) / 2, cy = h / 2 + 1.6, rx = w / 2, ry = h / 2 - .4;
  g.ellipse(cx, cy, rx, ry, C.b);
  g.recolor((x, y) => x < cx - 1 && !(y > cy + ry * .35 && x > cx - rx * .45), C.a); // 왼쪽 주황 털
  g.recolor((x, y) => x > cx + rx * .35 && y < cy - ry * .2, C.a);                  // 오른쪽 위 주황 무늬
  g.recolor((x, y) => y >= cy + ry * .55, C.b2); g.recolor((x, y) => x < cx - 1 && y >= cy + ry * .55, C.a2);
  for (const ex of [cx - rx * .62, cx + rx * .62]) g.ellipse(ex, cy - ry * .82, Math.max(1.2, w * .12), Math.max(1, w * .08), C.ear); // 귀
  const eyeY = Math.round(cy - ry * .1), e = Math.max(1, Math.round(w / 12));
  for (const ex of [Math.round(cx - rx * .42), Math.round(cx + rx * .42) - e]) { g.rect(ex, eyeY, e, e + (w >= 14 ? 1 : 0), C.eye); if (w >= 14) g.put(ex, eyeY, C.hi); }
  g.rect(Math.round(cx) - 1, eyeY + e + 1, 2, 1, C.nose);
  return g.outline(tone === 'gold' ? '#63432e' : OUT);
}
