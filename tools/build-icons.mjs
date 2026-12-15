// 버튼·제목 앞 작은 아이콘(픽셀 12×12, 1배 PNG)을 만듭니다: node tools/build-icons.mjs
//  assets/ui/icon-skull.png  = 엔딩 '미니게임' 버튼(하드 모드)
//  assets/ui/icon-letter.png = 글자 피하기 HARD(기자회견에서 날아오는 빨간 글자 상자, 안에 '기')
// 먹이 게임 HARD는 먹이 게임의 해바라기씨 그림(assets/food/icon-seed.png)을 그대로 씁니다.
// 화면에서는 2배(24×24)로 키우고 image-rendering: pixelated로 그립니다(app/ui.css .px-icon).
// 규칙: 외곽선 1px #17161B, 빛은 왼쪽 위(그림자 칸은 오른쪽·아래), 투명 배경(docs/design/화면_디자인_규칙.md 7장)
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const INK = {
  K: [23, 22, 27, 255],     // 외곽선
  W: [255, 250, 240, 255],  // 뼈(밝은 면)
  G: [205, 196, 178, 255],  // 뼈(그림자 면)
  R: [194, 59, 59, 255],    // 글자 상자 빨강(games/press/round.js KIND_INFO.attack.color)
  C: [255, 240, 210, 255],  // 글자 상자 안쪽 종이색
};
export const ICONS = {
  'icon-skull': [
    '............',
    '...KKKKKK...',
    '..KWWWWWWK..',
    '.KWWWWWWWWK.',
    '.KWWWWWWWGK.',
    '.KWKKWWKKGK.',
    '.KWKKWWKKGK.',
    '.KWWWKKWWGK.',
    '..KWWWWWGK..',
    '...KWGWGK...',
    '...KKKKKK...',
    '............',
  ],
  'icon-letter': [
    'KKKKKKKKKKKK',
    'KRRRRRRRRRRK',
    'KRCCCCCCCCRK',
    'KRCRRRCCRCRK',
    'KRCCCRCCRCRK',
    'KRCCCRCCRCRK',
    'KRCCRCCCRCRK',
    'KRCRCCCCRCRK',
    'KRCCCCCCRCRK',
    'KRCCCCCCCCRK',
    'KRRRRRRRRRRK',
    'KKKKKKKKKKKK',
  ],
};

const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]), crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
export function iconPng(rows) {
  const w = rows[0].length, h = rows.length, raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    for (let x = 0; x < w; x++) (INK[rows[y][x]] ?? [0, 0, 0, 0]).forEach((v, i) => { raw[y * (w * 4 + 1) + 1 + x * 4 + i] = v; });
  }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  for (const [name, rows] of Object.entries(ICONS)) {
    fs.writeFileSync(path.join(root, 'assets/ui', `${name}.png`), iconPng(rows));
    console.log(`assets/ui/${name}.png`);
  }
}
