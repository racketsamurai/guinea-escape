import { drawFood } from '../seed/art.js';
import { GAUGE, progressColor } from '../../app/gauge.js';
import { COLORS, TEXT } from '../../app/game-theme.js';
import { sound } from '../../app/sound.js';

// 포만도 채우기 연출: 먹이 게임의 꽉 찬 세로 게이지(carry)에서 음식이 하나씩 "슉" 날아
// 왼쪽 위 포만도 게이지(target)로 들어갑니다. 세로 게이지는 줄어들고 포만도는 from → to(%)로 찹니다.
// 왼쪽 위 게이지 자체는 공통 화면(app/main.js)이 report({ satiety, satietyGlow })로 받아 그립니다.
export const RUSH = { wait: .5, gap: .14, flight: .5, fade: .3, hold: .9, count: 8 };
const FOODS = ['hay', 'pepper', 'cucumber', 'vitamin', 'bokchoy', 'pepper', 'hay', 'cucumber'];

export function createSatietyRush({ from, to, carry, target, random = Math.random }) {
  const R = RUSH, n = R.count;
  const flyers = FOODS.slice(0, n).map((id, i) => ({
    id, launch: R.wait + i * R.gap, spin: (random() - .5) * 10, arrived: false,
    cx: carry.x + 60 + random() * 120, cy: 60 + random() * 80, // 오른쪽 위로 크게 휘었다가 들어감
  }));
  const end = R.wait + (n - 1) * R.gap + R.flight;
  let t = 0, hits = 0, glow = 0, pop = null, bits = [];
  const value = () => from + (to - from) * hits / n;
  const launched = () => flyers.filter((f) => t >= f.launch).length;
  const goal = () => { const bw = target.w - GAUGE.labelW - GAUGE.valueW; return { x: target.x + GAUGE.labelW + bw * value() / 100, y: target.y + GAUGE.h / 2 }; };
  const ease = (k) => k * k * (2 - k * .9);
  function at(f, k) {
    const e = Math.min(1, ease(k)), g = goal(), u = 1 - e, sx = carry.x + carry.w / 2, sy = carry.y + 8;
    return { x: u * u * sx + 2 * u * e * f.cx + e * e * g.x, y: u * u * sy + 2 * u * e * f.cy + e * e * g.y };
  }
  const shade = (p, a) => { const ctx = p.drawingContext; ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = COLORS.void; ctx.fillRect(0, 0, 640, 360); ctx.restore(); };
  return {
    get satiety() { return Math.round(value()); },
    get glow() { return glow; },
    get done() { return t >= end + R.hold; },
    update(dt) {
      const before = launched(), wasEnd = t >= end;
      t += dt; glow = Math.max(0, glow - dt * 3);
      if (launched() > before) sound.play('satiety-whoosh'); // 음식이 슉
      for (const f of flyers) if (!f.arrived && t >= f.launch + R.flight) {
        f.arrived = true; hits++; glow = 1;
        sound.play('satiety-fill', { pitch: 1 + hits * .07 }); // 포만도에 톡(점점 높게)
        const g = goal();
        pop = { x: target.x + target.w + 6, y: g.y, life: .5, text: `+${Math.round((to - from) / n)}%` };
        for (let i = 0; i < 6; i++) bits.push({ x: g.x, y: g.y, vx: (random() - .5) * 120, vy: -30 - random() * 70, life: .4 });
      }
      for (const b of bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 300 * dt; b.life -= dt; }
      bits = bits.filter((b) => b.life > 0);
      if (!wasEnd && t >= end) sound.play('satiety-full', { delay: .1 }); // '포만도 100%!' 글자가 뜰 때
      if (pop) { pop.x += 24 * dt; pop.life -= dt; if (pop.life <= 0) pop = null; }
    },
    // 복도 그림 위에 덮어 그립니다(왼쪽 위 게이지는 이 위에 공통 화면이 그림).
    draw(p) {
      const lift = Math.max(0, Math.min(1, (t - end - R.hold + R.fade) / R.fade));
      shade(p, .6 * (1 - lift));
      // 세로 게이지: 꽉 찬 상태에서 음식이 떠날 때마다 줄어듦
      const fadeCarry = Math.max(0, Math.min(1, (t - end) / R.fade)), m = carry, inner = m.h - 8;
      if (fadeCarry < 1) {
        const ctx = p.drawingContext; ctx.save(); ctx.globalAlpha = 1 - fadeCarry;
        const left = 1 - launched() / n, filled = Math.round(inner * left);
        p.noStroke(); p.fill('#b6b5a9'); p.rect(m.x, m.y, m.w, m.h); p.fill('#262a30'); p.rect(m.x + 2, m.y + 2, m.w - 4, m.h - 4);
        p.fill(progressColor(p, Math.max(left, .5))); p.rect(m.x + 4, m.y + 4 + inner - filled, m.w - 8, filled);
        p.noFill(); p.stroke(255, 243, 196, (.5 + .5 * Math.sin(t * 18)) * 255); p.strokeWeight(2); p.rect(m.x - 2, m.y - 2, m.w + 4, m.h + 4); p.noStroke();
        ctx.restore();
      }
      const ctx = p.drawingContext;
      for (const f of flyers) {
        const k = (t - f.launch) / R.flight;
        if (k < 0 || f.arrived) continue;
        const size = 24 - 12 * Math.min(1, k);
        for (let j = 3; j >= 1; j--) { // 잔상
          const back = k - j * .06; if (back < 0) continue;
          const q = at(f, back); ctx.save(); ctx.globalAlpha = .18 * (4 - j); drawFood(p, f.id, q.x, q.y, size * (1 - j * .08)); ctx.restore();
        }
        const q = at(f, k), prev = at(f, Math.max(0, k - .12));
        p.stroke(255, 243, 196, 140); p.strokeWeight(2); p.line(prev.x, prev.y, q.x, q.y); p.noStroke();
        p.push(); p.translate(Math.round(q.x), Math.round(q.y)); p.rotate(f.spin * k); drawFood(p, f.id, 0, 0, size); p.pop();
      }
      for (const b of bits) { p.fill(255, 226, 150, Math.min(1, b.life * 3) * 255); p.rect(Math.round(b.x), Math.round(b.y), 3, 3); }
      if (pop) { p.fill(255, 243, 196, Math.min(1, pop.life * 2) * 255); p.textAlign(p.LEFT, p.CENTER); p.textSize(TEXT.small); p.text(pop.text, pop.x, pop.y); }
      if (t >= end) {
        const a = Math.min(1, (t - end) / .2) * (1 - lift);
        p.textAlign(p.CENTER, p.CENTER); p.textSize(20); p.fill(255, 240, 210, a * 255); p.text(`포만도 ${to}%!`, 320, 160);
        p.textSize(TEXT.body); p.fill(240, 169, 90, a * 255); p.text('배가 든든해졌어요.', 320, 186);
      }
    },
  };
}
