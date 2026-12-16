import { drawGuinea, drawBang, drawKeyCap, KEYCAP, createGuineaMotion, guineaFacing, guineaHit } from '../../app/draw.js';
import { createAside, drawAside } from '../../app/aside-bubble.js';
import { HUD, HUD_ROW, GAUGE, hudRowY } from '../../app/gauge.js';
import { talkKey } from '../../app/talk-keys.js';
import { COLORS, TEXT } from '../../app/game-theme.js';
import { lookAt } from '../../story/looks.js';
import { sound } from '../../app/sound.js';
import { LAYOUT as SEED } from '../seed/layout.js';
import { createSatietyRush } from '../hall/rush.js';
import { SATIETY } from '../../app/satiety.js';

const SPOT_SOUND = { phone: 'phone-open', bowl: 'bowl-empty' }; // 살펴보기 소리 뒤에 이어서(문은 Space 딸깍만)

// 기니 방: 현재 목표를 하나씩 따라 거울 → 휴대폰 → 밥그릇 순서로 확인하고, 밥그릇(step.exit)에서 먹이 게임으로 넘어갑니다.
// 먹이 게임 뒤 다시 들어오는 밤의 방(step 'room-night')도 같은 장면: 밥그릇 앞에서 시작(step.start) → 포만도 채우기(step.satietyRush)
// → 대사 → 문(exit 기본값 'door')으로 나가면 복도. step.night면 방을 노을빛으로 물들입니다(drawSunset).
// 코드 좌표 640×360(화면 960×540), 위쪽 48(화면 72)px는 공통 HUD 자리입니다.
// 배경 그림 assets/room/bg-room-pixel.png는 tools/build-room-bg.mjs로 만듭니다(가구 위치 = 화면 좌표 ÷ 1.5).
// 방: x 64~576, 벽 67~168, 바닥 170~338. 왼쪽 위 창문, 선반·침대·협탁, 벽에 붙은 거울·포스터, 오른쪽 벽의 문.
export const ROOM = {
  walk: { x: 74, y: 174, w: 492, h: 164 },
  start: { x: 240, y: 214 },
  reach: 42,
  solids: [
    { x: 146, y: 146, w: 70, h: 122 }, // 침대
    { x: 226, y: 150, w: 36, h: 36 },  // 협탁
    { x: 107, y: 252, w: 20, h: 26 },  // 휴대폰(바닥) — 위로 지나가지 않게
    { x: 398, y: 280, w: 36, h: 16 },  // 밥그릇(매트는 밟아도 됨)
  ],
  // mark = 느낌표 아래끝(물건 바로 위)
  spots: {
    mirror: { x: 356, y: 194, mark: { x: 356, y: 78 } },
    phone:  { x: 114, y: 268, mark: { x: 114, y: 252 } },
    bowl:   { x: 416, y: 290, mark: { x: 416, y: 274 } },
    door:   { x: 511, y: 194, mark: { x: 511, y: 76 } },
  },
  // 거울 유리(아치): 기니가 거울 앞 range 안에 오면 유리 안에 기니가 비칩니다.
  mirror: { left: 341.33, right: 370, bottom: 159.33, arch: { x: 355.67, y: 101.67, r: 14.33 }, base: 172, range: { dx: 30, dy: 62 } },
};

// 기니 발밑 상자가 방 밖이거나 가구(침대·협탁·휴대폰·밥그릇)와 겹치면 못 감
export function roomBlocked(nx, ny) {
  const box = { x: nx - 13, y: ny - 2, w: 26, h: 12 }, w = ROOM.walk;
  if (box.x < w.x || box.y < w.y || box.x + box.w > w.x + w.w || box.y + box.h > w.y + w.h) return true;
  return ROOM.solids.some((s) => box.x < s.x + s.w && box.x + box.w > s.x && box.y < s.y + s.h && box.y + box.h > s.y);
}

// 픽셀 느낌표(1칸 = 코드 2px = 화면 3px). K 외곽선, Y 노랑, W 밝은 곳, O 그늘
// 느낌표 옆에 Space 키를 같이 띄우는 물건(처음 살펴보는 곳)
export const SPACE_HINT = ['mirror', 'phone'];
const MIRRORED = { up: 'down', down: 'up', left: 'left', right: 'right' };

export function createRoomScene({ p, onFinish, report, step, assets = {}, satiety = SATIETY.start, satietyFrom = satiety }) {
  const R = ROOM, data = step ?? {};
  const exit = data.exit ?? 'door';
  let rush = null;
  const spotLines = data.spots ?? {};
  const sequence = data.sequence ?? data.required ?? ['mirror', 'phone', 'bowl'];
  const objectives = data.objectives ?? {};
  let x, y, direction, seen, talk, near, done, disposed, card, clock = 0; // card = 처음 움직이기 전 안내 오버레이(Space·클릭으로 닫음)
  const motion = createGuineaMotion();
  const aside = createAside(); // 이스터에그 혼잣말(거울)

  const say = (group, then) => {
    const lines = Array.isArray(group) ? group : group?.lines;
    talk = lines?.length
      ? { lines, i: 0, then, mode: group?.closeup ? 'closeup' : 'talk', look: group?.look, at: clock }
      : null;
    if (!talk) then?.();
  };

  const currentTarget = () => sequence.find((id) => !seen.has(id)) ?? exit;

  const blocked = roomBlocked;

  const nearest = () => {
    const id = currentTarget();
    const spot = R.spots[id];
    return Math.hypot(spot.x - x, spot.y - y) < R.reach ? id : null;
  };

  function interact(id) {
    if (id !== currentTarget()) return;
    motion.interact();
    sound.play('interact');
    if (SPOT_SOUND[id]) sound.play(SPOT_SOUND[id], { delay: .12 });
    if (id === exit && id === 'door') sound.play('door-open', { delay: .12 }); // 밤의 방: 문으로 나감
    if (id === exit) { // 마지막 물건: 그 물건 대사 → 떠나는 대사(leave) → 다음 장면
      return say(spotLines[id], () => say(spotLines.leave, () => {
        done = true;
        onFinish({ success: true, score: sequence.length, reason: '' });
      }));
    }
    say(spotLines[id], () => { seen.add(id); aside.queue(data.asides?.[id]); });
  }

  function publish() {
    const target = currentTarget();
    const line = talk?.lines[talk.i];
    const complete = sequence.filter((id) => seen.has(id)).length;
    const fallback = {
      mirror: '거울을 확인해보자',
      phone: '휴대폰을 확인해보자',
      bowl: '방을 조금 더 살펴보자',
      door: '문으로 나가자',
    };
    report({
      guide: !!card, // 안내 오버레이가 떠 있는지(테스트용)
      label: '할 일',
      value: objectives[target] ?? fallback[target] ?? '방을 둘러보자',
      seconds: 0,
      progress: rush && !rush.done ? 0 : sequence.length ? complete / sequence.length : 1,
      ...(rush ? { satiety: rush.satiety, satietyGlow: rush.glow, still: !rush.done } : {}), // 포만도 채우기 연출(app/main.js 상태표)
      talk: line ? {
        speaker: line.speaker,
        text: line.text,
        aside: line.aside,
        index: talk.i,
        total: talk.lines.length,
        mode: talk.mode,
        look: lookAt(talk.lines, talk.i, talk.look),
      } : null,
    });
  }

  function rect(a, b, w, h, c) { p.fill(c); p.rect(a, b, w, h); }

  // 배경 그림을 못 불러왔을 때의 임시 그림(같은 배치를 네모로)
  // 노을: 방 전체를 장밋빛으로 곱해 어둡게 → 위쪽은 보랏빛, 창 쪽(왼쪽 위)에서 주황 햇살이 비스듬히
  function drawSunset() {
    p.push(); p.noStroke();
    const multiply = p.blendMode && p.MULTIPLY != null;
    if (multiply) { p.blendMode(p.MULTIPLY); p.fill(214, 146, 140); p.rect(0, 0, 640, 360); p.blendMode(p.BLEND); }
    else { p.fill(120, 50, 30, 90); p.rect(0, 0, 640, 360); }
    for (let i = 0; i < 8; i++) { p.fill(60, 26, 76, 28 - i * 3); p.rect(0, i * 14, 640, 14); } // 천장 쪽 보랏빛
    p.fill(255, 150, 70, 34); // 창에서 들어오는 햇살 줄기
    for (const [x0, w] of [[86, 18], [110, 12], [128, 8]]) p.quad(x0, 104, x0 + w, 104, x0 + w + 130, 300, x0 + 130, 300);
    p.pop();
  }

  function drawFallbackBackground() {
    p.background(COLORS.void); p.noStroke();
    rect(64, 52, 512, 302, '#7c5438');                                     // 방 틀
    rect(73, 67, 494, 64, '#e8bc6c'); rect(73, 130, 494, 38, '#738878');   // 벽·징두리
    rect(73, 170, 494, 168, '#ac794c');                                    // 바닥
    for (let yy = 182; yy < 338; yy += 12) rect(73, yy, 494, 1, '#94643f');
    rect(84, 76, 56, 54, '#9fc3d6');                                       // 창문
    rect(176, 80, 70, 40, '#94643f');                                      // 선반
    rect(146, 146, 70, 122, '#c48043'); rect(150, 150, 62, 24, '#fff0cc'); rect(150, 176, 62, 88, '#738878'); // 침대
    rect(226, 126, 36, 60, '#94643f');                                     // 협탁
    rect(336, 80, 38, 92, '#c48043'); rect(341, 88, 29, 71, '#91adab');   // 거울
    rect(390, 84, 42, 60, '#2e482d');                                      // 포스터
    rect(484, 80, 54, 90, '#c48043'); rect(530, 126, 3, 3, '#e8bc6c');    // 문
    rect(109, 256, 11, 21, '#17161b'); rect(111, 258, 7, 16, '#7fd0e6');  // 휴대폰
    rect(398, 277, 36, 20, '#738878'); rect(401, 278, 30, 8, '#fff0cc');  // 밥그릇
  }

  // 거울 앞(range 안)에 서면 유리 아치 안쪽에만 기니를 그립니다. 거울 쪽을 보면 얼굴이 비칩니다.
  function drawReflection() {
    const M = R.mirror, cx = M.arch.x, d = y - M.base;
    if (Math.abs(x - cx) > M.range.dx || d > M.range.dy) return;
    const ctx = p.drawingContext;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, M.arch.y, M.arch.r, Math.PI, 0);
    ctx.lineTo(M.right, M.bottom); ctx.lineTo(M.left, M.bottom); ctx.closePath();
    ctx.clip();
    p.push();
    p.tint(255, 215);
    drawGuinea(p, cx + (x - cx) * 0.9, M.bottom - 16 - d * 0.45, MIRRORED[direction], 32, motion.pose);
    p.pop();
    p.noStroke(); p.fill(145, 173, 171, 55); p.rect(M.left, M.arch.y - M.arch.r, M.right - M.left, M.bottom - M.arch.y + M.arch.r);
    ctx.restore();
  }

  // 처음 안내: 게임 화면에 반투명 어둠을 씌우고 기니·거울만 밝게 남긴 뒤 설명을 붙입니다.
  // 왼쪽 위 상태표는 app/main.js가 이 위에 그리므로 그대로 밝게 보이고, 그 오른쪽에 줄마다 설명이 붙습니다.
  function drawGuide() {
    const G = data.guideOverlay, M = R.mirror, ctx = p.drawingContext;
    const glass = { x: M.left - 6, y: M.arch.y - M.arch.r - 6, w: M.right - M.left + 12, h: M.base - (M.arch.y - M.arch.r) + 10 };
    ctx.save(); ctx.fillStyle = 'rgba(12,10,18,.76)'; ctx.beginPath(); ctx.rect(0, 0, 640, 360);
    ctx.moveTo(x + 30, y - 6); ctx.arc(x, y - 6, 30, 0, Math.PI * 2, true); // 기니 둘레
    ctx.rect(glass.x + glass.w, glass.y, -glass.w, glass.h);                // 거울
    ctx.fill('evenodd'); ctx.restore();
    const ink = '#fff3d6', soft = '#e8bc6c';
    const label = (t, tx, ty, align = p.LEFT, color = ink) => { p.noStroke(); p.textSize(TEXT.small); p.textAlign(align, p.CENTER); p.fill(20, 16, 24); p.text(t, tx + 1, ty + 1); p.fill(color); p.text(t, tx, ty); };
    // 상태표 설명: 줄마다 짧은 선 + 글
    (G.hud ?? []).forEach((t, i) => {
      const ry = hudRowY(i) + GAUGE.h / 2, lx = HUD.x + HUD.w + 4;
      p.noStroke(); p.fill(soft); p.rect(lx, ry - .5, 10, 1.5); p.rect(lx, ry - 2, 1.5, 4.5);
      label(t, lx + 15, ry + 1);
    });
    // 기니 둘레 방향키(공통 키 아이콘)와 '방향키로 이동'
    const k = KEYCAP.h, gy = y - 6;
    drawKeyCap(p, '↑', x, gy - 30 - k / 2); drawKeyCap(p, '↓', x, gy + 30 - k / 2);
    drawKeyCap(p, '←', x - 38, gy - k / 2); drawKeyCap(p, '→', x + 38, gy - k / 2);
    label(G.move, x, gy + 52, p.CENTER);
    if (G.pet) label(`♥ ${G.pet}`, x, gy + 66, p.CENTER, '#ffb3c1'); // 쓰다듬기 안내(분홍)
    // 거울 오른쪽: 느낌표(살펴볼 곳 표시) + Space 키 + 설명. 거울 위 느낌표는 상태표 설명과 겹쳐서 여기 작게 그림
    const sx = glass.x + glass.w + 8, sy = glass.y + glass.h / 2 - k / 2;
    drawBang(p, sx + 4, sy + k + 1, 0, 1.5);
    const w = drawKeyCap(p, 'Space', sx + 32, sy);
    label(G.look, sx + 32 + w / 2 + 6, sy + k / 2 - 1);
    // 아래: Space 눌러서 시작(깜빡임)
    if (Math.floor(clock * 2) % 2 === 0) {
      const cw = drawKeyCap(p, 'Space', 300, 316);
      label(G.start, 300 + cw / 2 + 6, 316 + k / 2 - 1);
    }
  }

  // 지금 확인할 물건 위에 통통 튀는 픽셀 느낌표. 처음 살펴보는 거울·휴대폰은 오른쪽에 Space 키도(느낌표 세로 가운데, 키는 안 튐)
  function drawMarker(id) {
    const m = R.spots[id].mark;
    drawBang(p, m.x, m.y, clock);
    if (!SPACE_HINT.includes(id)) return;
    p.push(); p.textSize(10);
    const w = Math.max(KEYCAP.minW, Math.ceil(p.textWidth('Space')) + KEYCAP.pad * 2);
    p.pop();
    drawKeyCap(p, 'Space', m.x + 10 + w / 2, m.y - 13 - KEYCAP.h / 2);
  }

  return {
    start() {
      ({ x, y } = data.start ?? R.start);
      direction = data.start?.direction ?? 'up'; aside.reset(); seen = new Set(); near = null; done = false; disposed = false; motion.reset();
      card = false;
      const begin = () => say(data.opening, () => { if (data.guideOverlay) card = true; else say(data.guide); });
      const m = SEED.gauge; // 먹이 게임의 세로 게이지 자리 그대로
      rush = data.satietyRush && satietyFrom < satiety
        ? createSatietyRush({ from: satietyFrom, to: satiety, carry: { x: m.x, y: m.y, w: m.w, h: m.h }, target: { x: HUD.x, y: hudRowY(HUD_ROW.satiety), w: HUD.w } })
        : null;
      rush = rush ? Object.assign(rush, { begin }) : null;
      if (!rush) begin();
      publish();
    },
    update(dt, input) {
      if (disposed || done) return;
      clock += dt;
      if (rush && !rush.done) { // 채우기 연출 중에는 움직이지 않음 → 끝나면 대사
        rush.update(dt); motion.update(dt, false);
        if (rush.done) rush.begin();
        publish(); return;
      }
      for (const command of input.commands ?? []) {
        if (card) { if (command === 'act') { card = false; sound.play('ui-button'); } continue; }
        const key = talkKey(command, talk, clock);
        if (talk && key === 'prev') { talk.i = Math.max(0, talk.i - 1); continue; }
        if (talk ? key !== 'next' : command !== 'act') continue;
        if (talk) {
          talk.i++;
          if (talk.i >= talk.lines.length) {
            const then = talk.then; talk = null; then?.();
            if (done) return;
          }
        } else if (near) interact(near);
      }
      let moved = false;
      if (!talk && !card) {
        const length = Math.hypot(input.x, input.y) || 1;
        const nx = x + input.x / length * 120 * dt, ny = y + input.y / length * 120 * dt;
        const [ox, oy] = [x, y];
        if (!blocked(nx, y)) x = nx;
        if (!blocked(x, ny)) y = ny;
        moved = x !== ox || y !== oy;
        direction = guineaFacing(input.x, input.y, direction);
      }
      motion.update(dt, moved);
      aside.update(dt, !talk && !card);
      near = talk || card ? null : nearest();
      publish();
    },
    draw() {
      if (assets.room) p.image(assets.room, 0, 0, 640, 360);
      else drawFallbackBackground();
      if (data.night) drawSunset(); // 먹이 게임 뒤: 노을 진 방(story 그림 bg-guinea-room-sunset과 같은 톤)
      drawReflection();
      drawGuinea(p, x, y, direction, 32, motion.pose);
      if (rush && !rush.done) { rush.draw(p); return; }
      if (!talk && !card && !done) { drawMarker(currentTarget()); drawAside(p, x, y, aside.text); }
      if (card) drawGuide();
    },
    // 기니를 누르면 움찔(살펴보기 동작). 소리는 app/main.js가 냄
    // 안내 오버레이가 떠 있으면 화면을 눌러 닫기
    pointer() { if (disposed || !card) return false; card = false; sound.play('ui-button'); publish(); return true; },
    guineaAt(px, py) { return !disposed && !done && !card && !(rush && !rush.done) && guineaHit(x, y, px, py); }, // 마우스가 기니 위인지(커서·하트)
    pet(px, py) {
      if (!this.guineaAt(px, py)) return false;
      motion.interact(); return true;
    },
    dispose() { disposed = true; talk = null; },
  };
}
