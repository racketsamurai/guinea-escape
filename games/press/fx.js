import { GAUGE } from '../../app/gauge.js';
import { TEXT } from '../../app/game-theme.js';
import { sound } from '../../app/sound.js';

// 여론 게이지 연출(포만도 채우기 연출 games/hall/rush.js와 같은 느낌).
// 오를 때: 기니 쪽에서 픽셀 하트가 "슉" 날아 왼쪽 위 여론 게이지로 들어가고, 하나 들어갈 때마다 게이지가 반짝이며 조금씩 참.
// 내릴 때: 게이지가 빨갛게 번쩍이며 흔들리고, 깨진 하트 조각이 떨어지며 값이 줄어듦.
// 게이지 자체는 공통 화면(app/main.js → app/gauge.js drawHud)이 report({ opinion, opinionGlow, opinionTint })로 그립니다.
export const OPINION_FX = { gap: .1, flight: .5, drop: .5 };
export const HEART = ['.XX.XX.', 'XWXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'];
const HEART_COLORS = { X: '#e8789a', W: '#ffe0ea' };
export const GLOW_UP = '#fff3c4', GLOW_DOWN = '#ff8f80';

export function drawHeart(p, x, y, cell = 2, color = HEART_COLORS.X) {
  p.noStroke();
  HEART.forEach((row, j) => [...row].forEach((c, i) => {
    if (c === '.') return;
    p.fill(c === 'W' ? HEART_COLORS.W : color); p.rect(Math.round(x - 7 * cell / 2 + i * cell), Math.round(y - 6 * cell / 2 + j * cell), cell, cell);
  }));
}

// target = 여론 게이지 자리 { x, y, w } (게임 코드 좌표)
export function createOpinionFx({ value, target, random = Math.random }) {
  let real = value, shown = value, glow = 0, tint = GLOW_UP, shake = 0;
  let flyers = [], bits = [], pops = [], drop = null, t = 0;
  const fillEnd = (v) => { const bw = target.w - GAUGE.labelW - GAUGE.valueW; return { x: target.x + GAUGE.labelW + bw * v / 100, y: target.y + GAUGE.h / 2 }; };
  const popAt = (text, color) => pops.push({ x: target.x + target.w - 44, y: target.y + GAUGE.h + 9, life: 1.1, text, color }); // 여론 게이지 바로 아래(현수막과 안 겹치게)

  return {
    get value() { return Math.round(shown); },
    get target() { return real; },
    get glow() { return glow; },
    get tint() { return tint; },
    get shake() { return shake; },
    get busy() { return flyers.length > 0 || !!drop; },
    // delta만큼 여론을 바꿉니다. from = 하트가 출발할 자리(기니 머리 위)
    change(delta, from) {
      const before = real;
      real = Math.max(0, Math.min(100, real + delta));
      const step = real - before;
      if (step > 0) {
        const n = Math.max(3, Math.min(6, Math.round(step / 2)));
        for (let i = 0; i < n; i++) flyers.push({ launch: t + i * OPINION_FX.gap, from: { x: from.x + (random() - .5) * 24, y: from.y }, cx: from.x - 80 - random() * 120, cy: 40 + random() * 60, share: step / n, spin: (random() - .5) * 6 });
        popAt(`+${step}`, '#fff3c4');
      } else if (step < 0) {
        drop = { from: shown, to: real, t: 0 };
        tint = GLOW_DOWN; glow = 1; shake = .45;
        sound.play('opinion-down');
        popAt(`${step}`, '#ff9a8f');
        const end = fillEnd(shown);
        for (let i = 0; i < 8; i++) bits.push({ x: end.x - random() * 20, y: end.y, vx: (random() - .5) * 60, vy: -20 - random() * 50, life: .7, red: true });
      } else popAt('±0', '#f5e6c8');
      return step;
    },
    update(dt) {
      t += dt; glow = Math.max(0, glow - dt * 2.2); shake = Math.max(0, shake - dt);
      for (const f of flyers) {
        if (f.arrived || t < f.launch + OPINION_FX.flight) continue;
        f.arrived = true; shown = Math.min(100, shown + f.share); tint = GLOW_UP; glow = 1;
        sound.play('opinion-up', { pitch: 1 + flyers.filter((x) => x.arrived).length * .08 });
        const e = fillEnd(shown);
        for (let i = 0; i < 6; i++) bits.push({ x: e.x, y: e.y, vx: (random() - .5) * 120, vy: -30 - random() * 70, life: .4 });
      }
      if (flyers.length && flyers.every((f) => f.arrived)) { flyers = []; shown = real; }
      if (drop) {
        drop.t += dt;
        const k = Math.min(1, drop.t / OPINION_FX.drop);
        shown = drop.from + (drop.to - drop.from) * k;
        if (k >= 1) drop = null;
      }
      for (const b of bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 300 * dt; b.life -= dt; }
      bits = bits.filter((b) => b.life > 0);
      for (const q of pops) { q.y += 10 * dt; q.life -= dt; }
      pops = pops.filter((q) => q.life > 0);
    },
    draw(p) {
      const ctx = p.drawingContext;
      for (const f of flyers) {
        const k = (t - f.launch) / OPINION_FX.flight;
        if (k < 0 || f.arrived) continue;
        const at = (kk) => { const e = Math.min(1, kk * kk * (2 - kk * .9)), u = 1 - e, g = fillEnd(shown); return { x: u * u * f.from.x + 2 * u * e * f.cx + e * e * g.x, y: u * u * f.from.y + 2 * u * e * f.cy + e * e * g.y }; };
        for (let j = 3; j >= 1; j--) { // 잔상
          const back = k - j * .06; if (back < 0) continue;
          const q = at(back); ctx.save(); ctx.globalAlpha = .18 * (4 - j); drawHeart(p, q.x, q.y, 2); ctx.restore();
        }
        const q = at(k), prev = at(Math.max(0, k - .12));
        p.stroke(255, 224, 234, 150); p.strokeWeight(2); p.line(prev.x, prev.y, q.x, q.y); p.noStroke();
        drawHeart(p, q.x, q.y, k > .6 ? 1.5 : 2);
      }
      p.noStroke();
      for (const b of bits) { p.fill(b.red ? 'rgba(232,120,154,' + Math.min(1, b.life * 2) + ')' : `rgba(255,226,150,${Math.min(1, b.life * 3)})`); p.rect(Math.round(b.x), Math.round(b.y), 3, 3); }
      p.textAlign(p.LEFT, p.CENTER); p.textSize(TEXT.body);
      for (const q of pops) {
        const a = Math.min(1, q.life * 2);
        p.fill(`rgba(23,22,27,${a * .8})`); p.text(q.text, q.x + 1, q.y + 1);
        const c = p.color(q.color); c.setAlpha?.(a * 255); p.fill(c); p.text(q.text, q.x, q.y);
      }
    },
  };
}
