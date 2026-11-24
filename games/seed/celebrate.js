import { drawFood } from './art.js';
import { GAUGE } from '../../app/gauge.js';
import { TEXT } from '../../app/game-theme.js';

// 성공 연출(결과 팝업 대신): 화면이 어두워지고 배출구에서 음식이 하나씩 "슉" 날아 포만도 게이지로 들어가며
// 포만도가 from → to(%)로 찹니다. 끝나면 화면이 까맣게 닫히고 done이 true가 됩니다(그때 onFinish).
export const RUSH = { veil: .4, gap: .14, flight: .5, hold: .9, close: .4, count: 8 };
const FOODS = ['hay', 'pepper', 'cucumber', 'vitamin', 'bokchoy', 'pepper', 'hay', 'cucumber'];

// 화면 전체를 어둡게(캔버스에 바로 칠함)
function shade(p, alpha) { const ctx = p.drawingContext; ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = '#080a0d'; ctx.fillRect(0, 0, 640, 360); ctx.restore(); }

export function createSatietyRush({ from, to, gauge, origin = { x: 320, y: 196 }, random = Math.random, reduced = false }) {
  const R = RUSH, n = R.count;
  const flyers = FOODS.slice(0, n).map((id, i) => ({
    id, launch: R.veil + i * R.gap, spin: (random() - .5) * 10,
    sx: origin.x + (random() - .5) * 30, sy: origin.y + (random() - .5) * 10,
    cx: origin.x - 60 - random() * 120, cy: -20 + random() * 50, // 위로 휘는 곡선
    arrived: false,
  }));
  const end = R.veil + (n - 1) * R.gap + R.flight;
  let t = 0, hits = 0, glow = 0, pops = [], bits = [];
  const target = () => { // 게이지 막대에서 지금 찬 끝 부분
    const bw = gauge.w - GAUGE.labelW - GAUGE.valueW;
    return { x: gauge.x + GAUGE.labelW + bw * value() / 100, y: gauge.y + GAUGE.h / 2 };
  };
  const value = () => from + (to - from) * hits / n;
  const ease = (k) => k * k * (2 - k * .9); // 처음엔 천천히, 끝에서 빠르게 "슉"
  function at(f, k) {
    const e = Math.min(1, ease(k)), g = target(), u = 1 - e;
    return { x: u * u * f.sx + 2 * u * e * f.cx + e * e * g.x, y: u * u * f.sy + 2 * u * e * f.cy + e * e * g.y };
  }
  return {
    get satiety() { return Math.round(value()); },
    get glow() { return glow; },
    get pulse() { return reduced ? 1 : 1 + glow * .08; },
    get done() { return t >= end + R.hold + R.close; },
    update(dt) {
      t += dt; glow = Math.max(0, glow - dt * 3);
      for (const f of flyers) if (!f.arrived && t >= f.launch + R.flight) {
        f.arrived = true; hits++; glow = 1;
        const g = target();
        pops = [{ x: gauge.x + gauge.w + 4, y: g.y, life: .6, text: `+${Math.round((to - from) / n)}%` }]; // 가장 최근 것만
        if (!reduced) for (let i = 0; i < 6; i++) bits.push({ x: g.x, y: g.y, vx: (random() - .5) * 120, vy: -40 - random() * 80, life: .4 });
      }
      for (const b of bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 300 * dt; b.life -= dt; }
      for (const q of pops) { q.x += 30 * dt; q.life -= dt; }
      bits = bits.filter((b) => b.life > 0); pops = pops.filter((q) => q.life > 0);
    },
    // 게임 화면 위에 덮어 그립니다. drawGauges(): 어두운 막 위로 게이지를 다시 그리는 함수.
    draw(p, drawGauges) {
      const veil = Math.min(1, t / R.veil) * .8;
      shade(p, veil);
      drawGauges();
      const ctx = p.drawingContext;
      for (const f of flyers) {
        const k = (t - f.launch) / R.flight;
        if (k < 0 || f.arrived) continue;
        const size = 24 - 12 * Math.min(1, k);
        for (let j = 3; j >= 1; j--) { // 잔상(슉)
          const back = k - j * .06; if (back < 0) continue;
          const q = at(f, back); ctx.save(); ctx.globalAlpha = .18 * (4 - j); drawFood(p, f.id, q.x, q.y, size * (1 - j * .08)); ctx.restore();
        }
        const q = at(f, k), prev = at(f, Math.max(0, k - .12));
        p.stroke('rgba(255,243,196,.55)'); p.strokeWeight(2); p.line(prev.x, prev.y, q.x, q.y); p.noStroke();
        p.push(); p.translate(Math.round(q.x), Math.round(q.y)); if (!reduced) p.rotate(f.spin * k); drawFood(p, f.id, 0, 0, size); p.pop();
      }
      for (const b of bits) { p.fill(`rgba(255,226,150,${Math.min(1, b.life * 3).toFixed(3)})`); p.rect(Math.round(b.x), Math.round(b.y), 3, 3); }
      p.textAlign(p.LEFT, p.CENTER); p.textSize(TEXT.small);
      for (const q of pops) { p.fill(`rgba(255,243,196,${Math.min(1, q.life * 2).toFixed(3)})`); p.text(q.text, q.x + 4, q.y); }
      p.textAlign(p.CENTER, p.CENTER);
      if (t < R.veil + n * R.gap) { p.fill(`rgba(186,221,148,${Math.min(1, t / R.veil).toFixed(3)})`); p.textSize(20); p.text('성공!', 320, 150); }
      if (t >= end) {
        const a = Math.min(1, (t - end) / .2);
        p.fill(`rgba(255,240,210,${a.toFixed(3)})`); p.textSize(20); p.text(`포만도 ${to}%!`, 320, 150);
        p.textSize(TEXT.body); p.fill(`rgba(240,169,90,${a.toFixed(3)})`); p.text('배가 든든해졌어요. 이제 출발해요!', 320, 176);
      }
      const close = Math.max(0, Math.min(1, (t - end - R.hold) / R.close));
      if (close > 0) shade(p, close);
    },
  };
}
