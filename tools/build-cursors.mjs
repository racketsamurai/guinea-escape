// 마우스 커서 그림(픽셀, 16×16 → 2배 32×32 PNG)을 만듭니다: node tools/build-cursors.mjs
//  assets/ui/cursor-point.png = 평소(흰 장갑, 검지만 편 손) · 끝점(hotspot) 11 1
//  assets/ui/cursor-pet.png   = 기니 위(쓰다듬는 주먹 손)       · 끝점 16 16
// 쓰는 곳: app/ui.css (커서 자리), app/main.js (기니 위에서 data-pet-hover)
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const INK = { K: [23, 22, 27, 255], W: [255, 250, 240, 255], G: [217, 212, 199, 255], S: [222, 214, 196, 255] };
export const CURSORS = {
  'cursor-point': [
    '.....KK.........', '....KWWK........', '....KWWK........', '....KWWK........',
    '....KWWKKK......', '....KWWKWWKKK...', '.KK.KWWKWWKWWK..', 'KWWKKWWWWWWWWWK.',
    'KWWWKWWWWWWWWSK.', '.KWWWWWWWWWWWSK.', '..KWWWWWWWWWWSK.', '..KWWWWWWWWWSK..',
    '...KWWWWWWWWSK..', '....KWWWWWWWK...', '....KGGGGGGGK...', '....KKKKKKKKK...',
  ],
  'cursor-pet': [ // 쓰다듬기: 손가락을 오므린 주먹(흰 손 + 검은 외곽선, 왼쪽 엄지)
    '................', '....KK.KK.KK.KK.', '...KWWKWWKWWKWWK', '...KWWKWWKWWKWWK',
    '.KKKWWKWWKWWKWWK', 'KWWKWWKWWKWWKWWK', 'KWWKWWKWWKWWKWWK', 'KWWWKWWWWWWWWWWK',
    '.KWWWKWWWWWWWWSK', '.KWWWWWWWWWWWWSK', '..KWWWWWWWWWWSK.', '...KWWWWWWWWSK..',
    '...KWWWWWWWWSK..', '...KKKKKKKKKKK..', '................', '................',
  ],
};

const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]), crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
export function cursorPng(rows, scale = 2) {
  const w = rows[0].length * scale, h = rows.length * scale, raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    for (let x = 0; x < w; x++) {
      const c = INK[rows[Math.floor(y / scale)][Math.floor(x / scale)]] ?? [0, 0, 0, 0];
      c.forEach((v, i) => { raw[y * (w * 4 + 1) + 1 + x * 4 + i] = v; });
    }
  }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  for (const [name, rows] of Object.entries(CURSORS)) {
    fs.writeFileSync(path.join(root, 'assets/ui', `${name}.png`), cursorPng(rows));
    console.log(`assets/ui/${name}.png`);
  }
}
