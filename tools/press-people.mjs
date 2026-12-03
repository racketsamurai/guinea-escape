// 기자·관중 뒷모습(픽셀 1칸 = 화면 2px). 경비원 뒷모습(assets/maze/guard-flashlight-up.png)처럼
// 머리카락은 큰 덩어리 + 밝은 결 몇 줄, 옷은 왼쪽 밝음·오른쪽 그늘·검은 외곽선.
import { Img, OUT, inEllipse, rng, mix } from './pixel-kit.mjs';

const SKIN = { base: '#f0c08e', hi: '#ffd9ad', shade: '#d39a6a', deep: '#b07a52' };

// 머리카락 덩어리 음영 + 결. (cx, cy, rx, ry) = 머리 타원, H = [밝음, 기본, 그늘, 깊은 그늘]
function hairShade(g, cx, cy, rx, ry, H, seed, inside) {
  // 오른쪽·아래는 그늘, 오른쪽 끝은 깊은 그늘
  g.recolor((x, y) => inside(x, y) && (x + .5 - cx) / rx + (y + .5 - cy) / ry * .35 > .38, H[2]);
  g.recolor((x, y) => inside(x, y) && (x + .5 - cx) / rx > .72, H[3]);
  // 왼쪽 위 테두리에 얇은 빛
  g.recolor((x, y) => inside(x, y) && !inside(x - 1, y - 1) && (x + .5 - cx) / rx < .2 && y < cy, H[0]);
  // 왼쪽 위 짧은 빛결 3~4줄(경비원 머리처럼)
  const r0 = rng(seed + 5);
  for (let k = 0; k < Math.max(2, Math.round(rx / 4)); k++) {
    const sx = cx - rx * (.62 - k * .26) + (r0() - .5), sy = cy - ry * (.8 - k * .06), len = Math.max(2, Math.round(ry * (.45 + r0() * .2)));
    for (let t = 0; t < len; t++) { const x = Math.round(sx - t * .35 + (t / len) ** 2 * 1.5), y = Math.round(sy + t); if (inside(x, y)) g.put(x, y, H[0]); }
  }
  // 결: 정수리에서 아래로 휘는 가는 줄(기본색보다 밝은/어두운 줄을 번갈아)
  const r = rng(seed + 1), n = Math.max(2, Math.round(rx / 5));
  for (let k = 0; k < n; k++) {
    const sx = cx - rx * .8 + (k + .5) * (rx * 1.6 / n) + (r() - .5), bend = (sx - cx) / rx * 2.2, len = ry * (1.2 + r() * .5);
    for (let t = 0; t < len; t++) {
      const x = Math.round(sx + bend * (t / len) ** 1.5), y = Math.round(cy - ry * .75 + t);
      if (!inside(x, y) || !inside(x, y + 1) || t < len * .25) continue;
      const c = g.get(x, y);
      g.put(x, y, c === H[0] ? H[1] : c === H[2] || c === H[3] ? H[3] : H[2]);
    }
  }
}

// 상체(어깨·옷). w = 어깨 폭, top = 목 아래 y. J = [밝음, 기본, 그늘, 깊은 그늘]
function torso(g, cx, top, w, J, { seam = true, collar = '#fff0d2', lanyard } = {}) {
  const half = w / 2, sh = top + Math.round(w * .2);
  for (let y = top; y < g.height; y++) for (let x = 0; x < g.width; x++) {
    const inside = inEllipse(x, y, cx, sh, half, sh - top + 1) || (y >= sh && Math.abs(x + .5 - cx) <= half);
    if (inside) g.put(x, y, J[1]);
  }
  // 빛: 왼쪽 어깨 위, 그늘: 오른쪽
  g.recolor((x, y) => g.get(x, y) === J[1] && (x + .5 - cx) / half > .5, J[2]);
  g.recolor((x, y) => g.get(x, y) === J[2] && (x + .5 - cx) / half > .82, J[3]);
  g.recolor((x, y) => g.get(x, y) === J[1] && (!g.alpha(x, y - 1) || !g.alpha(x - 1, y) || !g.alpha(x, y - 2)) && x < cx, J[0]);
  if (seam) { // 등 가운데 솔기·소매 솔기
    for (let y = sh + 3; y < g.height; y++) g.put(Math.round(cx), y, J[2]);
    for (const s of [-1, 1]) for (let y = sh + 2; y < g.height; y++) { const x = Math.round(cx + s * (half - 5 - Math.max(0, 3 - (y - sh) / 2))); g.put(x, y, s < 0 ? J[2] : J[3]); }
  }
  // 깃
  if (collar) { const cw = Math.round(w * .22); g.rect(Math.round(cx - cw), top, cw * 2, 2, collar); g.rect(Math.round(cx - cw), top + 2, cw * 2, 1, mix(collar, J[3], .45)); }
  if (lanyard) for (const s of [-1, 1]) { const x = Math.round(cx + s * w * .2); g.rect(s < 0 ? x - 1 : x, top - 1, 1, 4, lanyard); }
  return sh;
}

// 머리(뒤통수 + 귀 + 목)와 머리 모양
function head(g, cx, cy, rx, ry, hair, style, seed) {
  const H = hair, neckTop = Math.round(cy + ry * .55), neckW = Math.max(2, Math.round(rx * .55));
  g.rect(Math.round(cx - neckW), neckTop, neckW * 2, Math.round(ry * .75), SKIN.base);
  g.rect(Math.round(cx + neckW * .3), neckTop, Math.ceil(neckW * .7), Math.round(ry * .75), SKIN.shade);
  g.rect(Math.round(cx - neckW), neckTop, neckW * 2, 1, SKIN.deep);
  // 귀(머리보다 먼저)
  for (const s of [-1, 1]) { const ex = cx + s * (rx - .5), ey = cy + ry * .08; g.ellipse(ex, ey, Math.max(1.2, rx * .2), Math.max(1.6, ry * .24), s < 0 ? SKIN.base : SKIN.shade); g.put(Math.round(ex), Math.round(ey), SKIN.deep); }
  const inHead = (x, y) => inEllipse(x, y, cx, cy, rx, ry);
  if (style === 'bald') { // 정수리는 살색, 옆·뒤만 머리
    g.ellipse(cx, cy, rx, ry, SKIN.base);
    g.recolor((x, y) => inHead(x, y) && (x + .5 - cx) / rx > .3, SKIN.shade);
    g.ellipse(cx - rx * .3, cy - ry * .45, rx * .25, ry * .16, SKIN.hi);
    g.recolor((x, y) => inHead(x, y) && y > cy + ry * .05, H[1]);
    g.recolor((x, y) => inHead(x, y) && y > cy + ry * .05 && (x + .5 - cx) / rx > .35, H[2]);
    return;
  }
  g.ellipse(cx, cy, rx, ry, H[1]);
  if (style === 'long' || style === 'bob') { // 어깨까지 내려오는 머리
    const bottom = style === 'long' ? cy + ry * 2.1 : cy + ry * 1.15;
    for (let y = Math.round(cy); y < bottom; y++) { const half = rx * (1.02 + (y - cy) / ry * .12); for (let x = Math.round(cx - half); x < cx + half; x++) if (!(y > bottom - 2 && (x + Math.round(cx)) % 3 === 0)) g.put(x, y, H[1]); }
  }
  if (style === 'curly') for (let k = 0; k < 9; k++) { const a = -Math.PI + k * Math.PI / 8 - .1; g.ellipse(cx + Math.cos(a) * rx * .95, cy + Math.sin(a) * ry * .9, rx * .32, ry * .28, H[1]); }
  const hairMask = new Set(); for (let y = 0; y < g.height; y++) for (let x = 0; x < g.width; x++) if (g.get(x, y) === H[1]) hairMask.add(y * g.width + x);
  const inHair = (x, y) => hairMask.has(y * g.width + x);
  hairShade(g, cx, cy, rx, ry * (style === 'long' ? 1.5 : 1), H, seed, inHair);
  // 짧은 머리: 목덜미 쪽 끝을 들쭉날쭉
  if (style === 'short' || style === 'curly' || style === 'bun' || style === 'cap' || style === 'beanie') for (let x = Math.round(cx - rx * .6); x <= cx + rx * .6; x++) { const y = Math.round(cy + ry - 1); if ((x * 7) % 3 === 0 && inHair(x, y)) { g.put(x, y, SKIN.shade); g.put(x, y + 1, SKIN.base); } }
  if (style === 'bun') { const by = cy - ry * .85; g.ellipse(cx, by, rx * .42, ry * .32, H[1]); g.recolor((x, y) => inEllipse(x, y, cx, by, rx * .42, ry * .32) && x > cx, H[2]); g.put(Math.round(cx - rx * .15), Math.round(by - ry * .1), H[0]); g.rect(Math.round(cx - rx * .3), Math.round(by + ry * .25), Math.round(rx * .6), 1, '#c23b3b'); }
}

function cap(g, cx, cy, rx, ry, C) { // 야구모자(뒤에서): 돔 + 조절 구멍 + 스트랩
  const top = (x, y) => inEllipse(x, y, cx, cy - ry * .12, rx * 1.04, ry * .98) && y < cy + ry * .2;
  for (let y = 0; y < g.height; y++) for (let x = 0; x < g.width; x++) if (top(x, y)) g.put(x, y, C[1]);
  g.recolor((x, y) => top(x, y) && (x + .5 - cx) / rx > .45, C[2]);
  g.recolor((x, y) => top(x, y) && inEllipse(x, y, cx - rx * .4, cy - ry * .6, rx * .35, ry * .25), C[0]);
  for (const s of [-.45, 0, .45]) for (let y = Math.round(cy - ry * 1.05); y < cy + ry * .1; y++) if (top(Math.round(cx + s * rx), y)) g.put(Math.round(cx + s * rx), y, C[2]); // 박음질
  g.ellipse(cx, cy - ry * 1.08, Math.max(1, rx * .14), Math.max(1, ry * .08), C[0]); // 꼭지 단추
  const hw = rx * .34, hy = cy + ry * .2; // 조절 구멍(머리카락 보임) + 띠
  for (let y = Math.round(hy - ry * .3); y < hy; y++) for (let x = Math.round(cx - hw); x < cx + hw; x++) if (inEllipse(x, y, cx, hy, hw, ry * .3)) g.put(x, y, C.hairIn ?? '#6b4938');
  g.rect(Math.round(cx - hw), Math.round(hy), Math.round(hw * 2), 1, C[3]); g.put(Math.round(cx), Math.round(hy), '#e8bc6c');
}
function beanie(g, cx, cy, rx, ry, C) {
  const inB = (x, y) => inEllipse(x, y, cx, cy - ry * .1, rx * 1.05, ry * .98) && y < cy + ry * .15;
  for (let y = 0; y < g.height; y++) for (let x = 0; x < g.width; x++) if (inB(x, y)) g.put(x, y, (x % 2) ? C[1] : C[2]);
  g.recolor((x, y) => inB(x, y) && (x + .5 - cx) / rx > .5, C[3]);
  g.rect(Math.round(cx - rx * 1.02), Math.round(cy - ry * .05), Math.round(rx * 2.04), Math.max(2, Math.round(ry * .22)), C[0]); // 접은 단
  g.ellipse(cx, cy - ry * 1.08, rx * .3, ry * .22, C[0]); // 방울
}

// ---- 기자(75×85, 무대 앞에 선 뒷모습) ----
export const REPORTERS = [
  { hair: ['#5b4a52', '#2a2024', '#1d171b', '#120e11'], jacket: ['#6f8fb3', '#3d5a78', '#2c4560', '#1f3247'], style: 'short', item: 'mic', foam: ['#e86a6a', '#c23b3b', '#8f2f3a'] },
  { hair: ['#a87650', '#7a5034', '#5a3a26', '#3b2618'], jacket: ['#c4a27e', '#a07c5a', '#7f5f44', '#5e4532'], style: 'pony', item: 'recorder' },
  { hair: ['#f3dca0', '#d9b96f', '#b0904e', '#8a6c36'], jacket: ['#8aa58f', '#5f7c69', '#4a6253', '#364a3e'], style: 'cap', item: 'mic', foam: ['#ffd36a', '#e0a526', '#a8761a'], cap: ['#e86a6a', '#c23b3b', '#8f2f3a', '#6e2230'] },
];

export function reporter(R, raise) {
  const g = new Img(75, 85), cx = 37, cy = 25, rx = 16, ry = 17;
  torso(g, cx, 43, 58, R.jacket, { lanyard: '#3f6fb0' });
  if (R.style === 'pony') { // 묶은 머리는 등 위로(머리보다 먼저)
    const H = R.hair;
    for (let y = 26; y < 64; y++) { const t = (y - 26) / 38, half = Math.max(1.5, 4.5 * Math.sin(Math.PI * (.25 + t * .75))), x0 = cx + Math.sin(t * 2.2) * 2; for (let x = Math.round(x0 - half); x <= x0 + half; x++) g.put(x, y, x > x0 + half * .3 ? H[2] : x < x0 - half * .4 ? H[0] : H[1]); }
    for (let y = 30; y < 62; y += 4) g.put(cx + Math.round(Math.sin((y - 26) / 38 * 2.2) * 2), y, H[3]);
  }
  const hairStyle = R.style === 'pony' ? 'short' : R.style;
  head(g, cx, cy, rx, ry, R.hair, hairStyle, R.style.length * 7);
  if (R.style === 'pony') { g.rect(cx - 3, 8, 7, 3, '#c23b3b'); g.rect(cx - 3, 8, 7, 1, '#e86a6a'); g.ellipse(cx, 5, 5, 3.5, R.hair[1]); g.put(cx - 2, 4, R.hair[0]); g.put(cx - 1, 4, R.hair[0]); }
  if (R.style === 'cap') cap(g, cx, cy, rx, ry, R.cap);
  if (raise) { // 오른팔을 들어 마이크/녹음기
    const J = R.jacket, sleeve = (x0, y0, x1, y1, w) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; for (let k = -w / 2; k < w / 2; k++) g.put(Math.round(x + k), Math.round(y), k < -w / 2 + 2 ? J[0] : k > w / 2 - 3 ? J[2] : J[1]); } };
    sleeve(60, 56, 66, 37, 13); sleeve(66, 37, 63, 19, 12);
    g.rect(58, 17, 11, 3, '#fff0d2'); // 셔츠 소매
    g.ellipse(63, 13, 5, 4.5, SKIN.base); g.rect(60, 11, 7, 1, SKIN.shade); g.rect(60, 14, 7, 1, SKIN.shade); g.put(67, 13, SKIN.deep); g.put(67, 14, SKIN.deep); // 쥔 손
    if (R.item === 'mic') {
      g.rect(61, 6, 4, 6, '#2a2e3a'); g.rect(61, 6, 1, 6, '#4a5268'); g.rect(60, 7, 6, 3, R.foam[1]); g.rect(60, 7, 6, 1, R.foam[0]); g.rect(61, 8, 4, 1, '#fff0d2'); // 방송사 깃발
      const F = R.foam; g.ellipse(63, 3.5, 4.5, 4, F[1]); g.ellipse(62, 2.5, 1.8, 1.6, F[0]); g.recolor((x, y) => y < 7 && x > 64 && g.get(x, y) === F[1], F[2]);
    } else {
      g.rect(58, 1, 10, 10, '#2a2e3a'); g.rect(58, 1, 10, 1, '#4a5268'); g.rect(59, 3, 8, 3, '#5b6475'); for (let i = 60; i < 66; i += 2) g.put(i, 4, '#2a2e3a'); g.put(65, 8, '#ff5a5a'); g.put(66, 8, '#ff5a5a');
    }
  }
  return g.outline();
}

// ---- 관중(작은 뒷모습). dim = 뒷줄일수록 어둡게(0~1) ----
const CROWD_HAIR = [['#5b4a52', '#2a2024', '#1d171b', '#120e11'], ['#8a6046', '#5a3a26', '#43291a', '#2e1c12'], ['#77513a', '#4e3424', '#3a2418', '#26170f'],
  ['#c9a274', '#9a7650', '#77583a', '#584028'], ['#4b4650', '#2c2a30', '#1f1d22', '#141318'], ['#b0644f', '#8f4a3a', '#6a3226', '#4a2219'], ['#d7d2c8', '#aaa59c', '#86827a', '#5f5c56']];
const CROWD_COAT = [['#5b6475', '#3a3f50', '#2a2e3a', '#1d2028'], ['#6f5a6c', '#4a3a48', '#3a2d3a', '#2a2029'], ['#4f7068', '#2f4a44', '#22362f', '#172520'], ['#8a6c4e', '#5a4632', '#463626', '#33271b'],
  ['#5a6588', '#30364a', '#242a3a', '#191d29'], ['#9a5a48', '#6c3e35', '#542f28', '#3c201b'], ['#c9b48e', '#a08c6a', '#7f6e52', '#5e513c'], ['#6e856c', '#4d6657', '#3c4f44', '#2c3a31']];
const STYLES = ['short', 'short', 'short', 'long', 'bob', 'bun', 'curly', 'bald', 'cap', 'beanie'];
const BEANIES = [['#e8bc6c', '#c23b3b', '#a3262e', '#7a1c22'], ['#fff0d2', '#3f6fb0', '#2f5590', '#213e6a'], ['#fbe4bc', '#4f8076', '#3c6b61', '#2d554d']];
export function audienceHead(seed, dim = 0) {
  const r = rng(seed * 7919 + 104729); for (let i = 0; i < 5; i++) r();
  const g = new Img(28, 64), cx = 14, cy = 9, rx = 7, ry = 7.5;
  const darken = (P) => P.map((c) => mix(c, '#1d1a22', dim));
  const hair = darken(CROWD_HAIR[Math.floor(r() * CROWD_HAIR.length)]), coat = darken(CROWD_COAT[Math.floor(r() * CROWD_COAT.length)]), style = STYLES[Math.floor(r() * STYLES.length)];
  torso(g, cx, 17, 22, coat, { seam: false, collar: r() < .5 ? mix('#fff0d2', '#1d1a22', dim) : null });
  head(g, cx, cy, rx, ry, hair, style === 'cap' || style === 'beanie' ? 'short' : style, seed);
  if (style === 'cap') cap(g, cx, cy, rx, ry, darken(BEANIES[Math.floor(r() * 3)].slice(0, 1).concat(BEANIES[Math.floor(r() * 3)].slice(1))));
  if (style === 'beanie') beanie(g, cx, cy, rx, ry, darken(BEANIES[Math.floor(r() * 3)]));
  return { img: g.outline(), style };
}
// 휴대폰 든 손(화면 빛)
export function phoneHand(dim = 0) {
  const g = new Img(10, 22);
  g.rect(3, 9, 4, 13, mix('#5a4632', '#1d1a22', dim)); g.rect(3, 9, 1, 13, mix('#8a6c4e', '#1d1a22', dim));
  g.ellipse(5, 9, 2.5, 2.5, SKIN.base);
  g.rect(1, 0, 8, 9, '#2a2e3a'); g.rect(2, 1, 6, 6, '#9fd3e6'); g.rect(2, 1, 2, 6, '#c8ecf5'); g.put(5, 7, '#5b6475');
  return g.outline();
}
