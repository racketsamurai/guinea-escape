import { drawGuinea, createGuineaMotion } from '../../app/draw.js';
import { COLORS, TEXT } from '../../app/game-theme.js';
import { sound } from '../../app/sound.js';
import { PRESS, paintPressBack, paintPressFront, drawBannerText, drawNameplate, drawReporter, drawEmergency } from '../press/art.js';
import { DODGE, DODGE_LEVELS, KIND_INFO } from '../press/round.js';

// 글자 피하기 하드 모드(엔딩 뒤 '게임 즐기기'). 기자회견(games/press)의 불리 질문과 같은 무대·조작:
//  ← → 로 책상 위를 움직여 위에서 떨어지는 글자를 피하고, ↑(Space)로 점프해 옆에서 오는 글자를 넘습니다.
// 다른 점: 글자는 "기", "니"가 번갈아 끝없이 날아오고, 기자회견 2라운드 속도에서 시작해 점점 빨라집니다.
// 3번 맞으면 끝. 기록 = 버틴 시간(ms).
export const DODGE_HARD = {
  lives: 3,
  letters: ['기', '니'],
  speedUp: 1 / 40,  // 1초마다 빨라지는 정도(40초 뒤 2배)
  maxSpeed: 2.6,    // 이보다 빨라지지는 않음
  originY: 262,     // 글자가 튀어나오는 높이(기자 머리 위)
  ready: 1.2,       // 시작 전 "준비" 시간(초)
  over: 1.3,        // 끝난 뒤 "끝!"을 보여 주는 시간(초)
};
const BASE = { ...DODGE, ...DODGE_LEVELS[DODGE_LEVELS.length - 1] }; // 기자회견 2라운드(지금 속도)

// t초 버텼을 때 빠르기 배수(1 → maxSpeed)
export const dodgeSpeed = (t) => Math.min(DODGE_HARD.maxSpeed, 1 + Math.max(0, t) * DODGE_HARD.speedUp);

// 끝없는 글자 피하기 규칙(그림 없음). ground = { y, minX, maxX }, origins = 글자가 나오는 x 목록
export function createEndlessDodge({ ground, origins, width = 640, height = 360, random = Math.random, lives = DODGE_HARD.lives }) {
  const g = { x: (ground.minX + ground.maxX) / 2, y: ground.y, vy: 0, air: false, facing: 'down', invuln: 0 };
  const letters = [], busy = []; // busy = 옆 글자가 기니 자리를 지나가는 때 ± PASS초(그때는 떨어지는 글자가 닿지 않게: 점프하면서 동시에 피할 일 없음)
  const PASS = .35;
  let clock = 0, nextAt = BASE.lead, count = 0, lastSweep = -Infinity, lastDropHit = -Infinity, hits = 0, over = false;
  const overlap = (l) => Math.abs(l.x - g.x) < BASE.guinea.hw + BASE.letter && Math.abs(l.y - g.y) < BASE.guinea.hh + BASE.letter;

  function spawn() {
    const k = dodgeSpeed(clock), rise = BASE.rise / Math.sqrt(k), dropSpeed = BASE.dropSpeed * k, sweepSpeed = BASE.sweepSpeed * k;
    const ox = origins[Math.floor(random() * origins.length) % origins.length];
    const side = ox < width / 2 - 40 ? -1 : ox > width / 2 + 40 ? 1 : random() < .5 ? -1 : 1;
    const pass = clock + rise + (side < 0 ? g.x + 12 : width + 12 - g.x) / sweepSpeed; // 옆 글자가 지금 기니 자리를 지나갈 때
    const span = [pass - PASS / k, pass + PASS / k]; // 빨라질수록 지나가는 시간도 짧음
    const dropHit = clock + rise + (ground.y - BASE.dropTop) / dropSpeed;
    let kind = count > 0 && clock - lastSweep >= BASE.sweepGap / k && random() < BASE.sweepChance ? 'sweep' : 'drop';
    if (kind === 'sweep' && span[0] < lastDropHit) kind = 'drop'; // 앞서 떨어진 글자가 아직 안 닿았으면 위에서 떨어뜨림
    if (kind === 'drop') {
      const block = busy.find(([a, b]) => dropHit > a && dropHit < b);
      if (block) { nextAt = clock + (block[1] - dropHit) + .01; return; } // 옆 글자가 지나간 뒤에 닿게 잠깐 미룸
      lastDropHit = dropHit;
    } else { lastSweep = clock; busy.push(span); }
    const ch = DODGE_HARD.letters[count % DODGE_HARD.letters.length];
    count++;
    const from = { x: ox + (random() - .5) * 40, y: DODGE_HARD.originY };
    const to = kind === 'drop'
      ? { x: Math.max(ground.minX, Math.min(ground.maxX, g.x + (random() - .5) * 2 * BASE.dropSpread)), y: BASE.dropTop }
      : { x: side < 0 ? -12 : width + 12, y: ground.y + 2 };
    letters.push({ ch, kind, side, from, to, rise, dropSpeed, sweepSpeed, phase: 'rise', t: 0, at: clock, x: from.x, y: from.y, hit: false });
    nextAt = clock + BASE.gap / k;
  }

  return {
    tick(dt, { x = 0, jump = false } = {}) {
      if (over || !(dt > 0)) return;
      clock += dt;
      if (x) { g.x = Math.max(ground.minX, Math.min(ground.maxX, g.x + Math.sign(x) * BASE.move * dt)); g.facing = x < 0 ? 'left' : 'right'; }
      if (jump && !g.air) { g.vy = -BASE.jumpSpeed; g.air = true; }
      if (g.air) { g.vy += BASE.gravity * dt; g.y += g.vy * dt; if (g.y >= ground.y) { g.y = ground.y; g.vy = 0; g.air = false; } }
      g.invuln = Math.max(0, g.invuln - dt);
      let guard = 0;
      while (clock >= nextAt && guard++ < 8) spawn();
      for (const l of letters) {
        if (l.phase === 'gone') continue;
        if (l.phase === 'rise') {
          l.t += dt;
          const k = Math.min(1, l.t / l.rise), u = 1 - k;
          const cx = l.kind === 'drop' ? (l.from.x + l.to.x) / 2 + (l.from.x < l.to.x ? -60 : 60) : l.to.x - l.side * 40, cy = l.kind === 'drop' ? 20 : 40;
          l.x = u * u * l.from.x + 2 * u * k * cx + k * k * l.to.x;
          l.y = u * u * l.from.y + 2 * u * k * cy + k * k * l.to.y;
          if (k >= 1) l.phase = 'fly';
          continue;
        }
        l.t += dt;
        if (l.kind === 'drop') l.y += l.dropSpeed * dt; else l.x -= l.side * l.sweepSpeed * dt;
        if (!l.hit && g.invuln <= 0 && overlap(l)) {
          l.hit = true; l.phase = 'gone'; hits++; g.invuln = BASE.invuln;
          if (hits >= lives) { over = true; break; }
          continue;
        }
        if (l.y > height + 16 || l.x < -24 || l.x > width + 24) l.phase = 'gone';
      }
      for (let i = letters.length - 1; i >= 0; i--) if (letters[i].phase === 'gone' && !letters[i].hit) letters.splice(i, 1);
      while (busy.length && busy[0][1] < clock) busy.shift();
    },
    get clock() { return clock; },
    get hits() { return hits; },
    get lives() { return Math.max(0, lives - hits); },
    get over() { return over; },
    get speed() { return dodgeSpeed(clock); },
    get guinea() { return { ...g }; },
    get letters() { return letters; },
    get launched() { return count; },
  };
}

// 화면용 시간 표시: 12345ms → '12.3초'
export const dodgeSeconds = (ms) => `${(Math.floor((Number(ms) || 0) / 100) / 10).toFixed(1)}초`;

export function createDodgeHardGame({ p, onFinish, report = () => {}, random = Math.random }) {
  let rules, back, front, clock = 0, phase = 'ready', phaseT = 0, finished = false, disposed = false, shake = 0, bursts = [], stepLeft = 0;
  const motion = createGuineaMotion();
  const ground = { y: PRESS.standY, minX: PRESS.desk.x + 22, maxX: PRESS.desk.x + PRESS.desk.w - 22 };
  const rect = (x, y, w, h, c) => { p.noStroke(); p.fill(c); p.rect(x, y, w, h); };
  const survivedMs = () => Math.round((rules?.clock ?? 0) * 1000);

  function drawLetters() {
    for (const l of rules.letters) {
      if (l.kind === 'drop' && (l.phase === 'fly' || (l.phase === 'rise' && l.t > l.rise * .5))) {
        const lx = l.phase === 'fly' ? l.x : l.to.x, k = l.phase === 'fly' ? Math.min(1, (l.y - DODGE.dropTop) / (PRESS.standY - DODGE.dropTop)) : 0, half = Math.round(6 + 8 * k);
        p.noStroke(); p.fill(`rgba(23,22,27,${(.25 + .4 * k).toFixed(2)})`); p.rect(Math.round(lx - half), PRESS.desk.y - 3, half * 2, 3);
      } else if (l.kind === 'sweep' && l.phase === 'rise' && Math.floor(clock * 10) % 2 === 0) {
        const ex = l.side < 0 ? 10 : 622, ey = PRESS.standY - 6;
        p.fill(COLORS.outline); p.rect(ex - 1, ey - 1, 10, 16); p.fill('#ffd23f'); p.rect(ex, ey, 8, 14); p.fill(COLORS.outline); p.rect(ex + 3, ey + 2, 2, 6); p.rect(ex + 3, ey + 10, 2, 2);
      }
    }
    p.textAlign(p.CENTER, p.CENTER); p.textSize(TEXT.body);
    for (const l of rules.letters) {
      if (l.phase === 'gone') continue;
      const ctx = p.drawingContext; ctx.save(); ctx.globalAlpha = l.phase === 'rise' ? .75 : 1;
      p.push(); p.translate(Math.round(l.x), Math.round(l.y)); p.rotate(Math.sin(l.t * 6 + l.at) * .25);
      p.noStroke(); p.fill(COLORS.outline); p.rect(-9, -9, 18, 18); p.fill(KIND_INFO.attack.color); p.rect(-8, -8, 16, 16); p.fill('#fff0d2'); p.rect(-6, -6, 12, 12);
      p.fill(KIND_INFO.attack.color); p.text(l.ch, 0, 1);
      p.pop(); ctx.restore();
    }
    for (const b of bursts) { p.fill(`rgba(255,90,80,${Math.min(1, b.life * 3)})`); p.rect(Math.round(b.x), Math.round(b.y), 3, 3); }
  }
  // 왼쪽 위 기록판: 남은 목숨(하트)·버틴 시간·빠르기
  function panel() {
    rect(8, 8, 150, 50, '#17161b'); rect(10, 10, 146, 46, '#2b2430'); rect(10, 10, 146, 2, '#e8bc6c');
    p.noStroke(); p.textAlign(p.LEFT, p.CENTER); p.textSize(TEXT.small); p.fill('#e8bc6c'); p.text('글자 피하기 HARD', 16, 20);
    p.textSize(TEXT.body); p.fill('#fff0d2'); p.text(dodgeSeconds(survivedMs()), 16, 36);
    p.textSize(TEXT.small); p.fill('#c8b8a6'); p.text(`속도 ×${rules.speed.toFixed(1)}`, 16, 49);
    for (let i = 0; i < DODGE_HARD.lives; i++) {
      const on = i < rules.lives, x = 96 + i * 18, y = 30;
      p.fill(on ? '#e8546e' : '#4a3e48'); p.rect(x, y, 5, 4); p.rect(x + 7, y, 5, 4); p.rect(x - 1, y + 2, 14, 5); p.rect(x + 1, y + 7, 10, 3); p.rect(x + 3, y + 10, 6, 2); p.rect(x + 5, y + 12, 2, 1);
    }
  }
  function band(title, sub) {
    const k = Math.min(1, phaseT / .2), ctx = p.drawingContext;
    ctx.save(); ctx.globalAlpha = k * .8; p.fill(COLORS.void); p.rect(0, 128, 640, 64); ctx.restore();
    p.fill(COLORS.gold); p.rect(0, 128, 640 * k, 2); p.rect(640 * (1 - k), 190, 640 * k, 2);
    p.textAlign(p.CENTER, p.CENTER); p.textSize(20); p.fill(255, 240, 210, k * 255); p.text(title, 320, 152);
    p.textSize(TEXT.small); p.fill(232, 188, 108, k * 255); p.text(sub, 320, 176);
  }

  return {
    start() {
      rules = createEndlessDodge({ ground, origins: PRESS.reporters.map((r) => r.x), random });
      back = paintPressBack(p); front = paintPressFront(p);
      clock = 0; phase = 'ready'; phaseT = 0; finished = false; disposed = false; shake = 0; bursts = []; motion.reset();
      sound.play('press-siren');
    },
    update(dt, input = {}) {
      if (disposed || finished) return;
      clock += dt; phaseT += dt; shake = Math.max(0, shake - dt);
      for (const b of bursts) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 300 * dt; b.life -= dt; }
      bursts = bursts.filter((b) => b.life > 0);
      const commands = input.commands ?? [];
      const before = rules.guinea;
      if (phase === 'ready') { if (phaseT >= DODGE_HARD.ready) { phase = 'play'; phaseT = 0; } }
      else if (phase === 'play') {
        const launched = rules.launched, hits = rules.hits;
        rules.tick(dt, { x: input.x ?? 0, jump: commands.includes('up') || commands.includes('act') });
        const g = rules.guinea;
        if (g.x !== before.x && !g.air) { stepLeft -= dt; if (stepLeft <= 0) { sound.play('guinea-step'); stepLeft = .24; } } else stepLeft = 0;
        if (rules.launched > launched) sound.play('letter-launch');
        if (!before.air && g.air) sound.play('guinea-jump');
        if (rules.hits > hits) {
          sound.play('letter-hit'); shake = .25;
          for (let i = 0; i < 10; i++) bursts.push({ x: g.x, y: g.y - 6, vx: (random() - .5) * 160, vy: -40 - random() * 80, life: .5 });
        }
        if (rules.over) { phase = 'over'; phaseT = 0; sound.play('game-fail', { delay: .2 }); }
      } else if (phase === 'over' && phaseT >= DODGE_HARD.over) {
        finished = true;
        const ms = survivedMs();
        onFinish({ success: true, score: ms, hard: true, reason: `${dodgeSeconds(ms)} 버텼어요!` });
        return;
      }
      const g = rules.guinea;
      motion.update(dt, g.x !== before.x && !g.air);
      report({ seconds: rules.clock, lives: rules.lives, speed: rules.speed, phase });
    },
    draw() {
      const g = rules.guinea;
      p.push();
      if (shake > 0) p.translate(Math.round((random() - .5) * 6), Math.round((random() - .5) * 6));
      p.noSmooth(); p.image(back, 0, 0, 640, 360);
      drawBannerText(p, true, clock);
      p.image(front, 0, 0, 640, 360);
      drawNameplate(p);
      const blink = g.invuln > 0 && Math.floor(clock * 14) % 2 === 0;
      if (!blink) drawGuinea(p, g.x, g.y, g.facing, PRESS.guineaSize, motion.pose);
      PRESS.reporters.forEach((_, i) => drawReporter(p, i, { raise: phase === 'play' ? 1 : 0, clock }));
      drawEmergency(p, clock, 1);
      drawLetters();
      p.pop();
      panel();
      if (phase === 'play' && rules.clock < 3) {
        p.textAlign(p.CENTER, p.CENTER); p.textSize(TEXT.small);
        const text = '← → 피하기 · ↑ 점프 · 3번 맞으면 끝', w = p.textWidth(text) + 16;
        rect(320 - w / 2, 84, w, 16, 'rgba(23,22,27,.8)'); p.fill('#fff0d2'); p.text(text, 320, 92);
      }
      if (phase === 'ready') band('글자 피하기 HARD', '"기" "니"가 끝없이 날아와요 · 점점 빨라져요');
      if (phase === 'over') band('끝!', `${dodgeSeconds(survivedMs())} 버텼어요`);
    },
    // 확인용(콘솔 guineaArcade.view): 지금 단계·기니 자리·날아오는 글자 수·남은 목숨
    get view() { return { phase, guinea: rules?.guinea, letters: rules?.letters.filter((l) => l.phase !== 'gone').length ?? 0, lives: rules?.lives, seconds: rules?.clock }; },
    dispose() { disposed = true; back = front = null; },
  };
}
