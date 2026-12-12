import { drawGuinea, createGuineaMotion } from '../../app/draw.js';
import { COLORS, TEXT } from '../../app/game-theme.js';
import { HUD, HUD_ROW, hudRowY } from '../../app/gauge.js';
import { sound } from '../../app/sound.js';
import { PRESS, paintPressBack, paintPressFront, drawBannerText, drawNameplate, drawReporter, drawFlash, drawEmergency } from './art.js';
import { buildSchedule, followUps, judgeTyping, favorScore, dodgeScore, createDodge, DODGE, OPINION, TYPE_SECONDS, KIND_INFO, SHOUT, ROUNDS, PASS_OPINION } from './round.js';
import { createOpinionFx } from './fx.js';

// 기자회견(마지막 미니게임). 규칙·문구·점수 = round.js, 그림 = art.js, 여론 게이지 연출 = fx.js.
// 진행: ROUND n 표시 → 질문 6개(2라운드, 라운드마다 유리·중립·불리 하나씩) → 끝. 질문을 실패해도 계속 가고 여론만 바뀝니다.
// 끝났을 때 여론이 70점(PASS_OPINION) 아래면 기자회견 실패 → 결과 카드에서 다시 하기.
//  유리(파랑) = 기니 머리 위 말풍선의 회색 글자를 키보드로 그대로 타이핑(15초). 맞게 친 글자는 검정, 틀린 글자는 빨강.
//  중립(노랑) = 기니 옆 선택지를 ↑↓(←→)로 고르고 Space. 고른 답에 따라 같은 기자가 꼬리 질문 2개를 더 함.
//  불리(빨강) = 비상 사태! 기니가 책상 위로 올라오고 질문 글자가 한 글자씩 날아옴 → ←→ 이동, ↑ 점프로 피하기 → "진짜 아닙니다!!!" (Space도 점프되지만 안내는 ↑만)
export const TIMING = { round: 1.4, ask: .9, askAttack: 1.6, react: 1.5, shout: 1.4, settle: .5, end: 2.2 };
const OPINION_GAUGE = () => ({ x: HUD.x, y: hudRowY(HUD_ROW.opinion), w: HUD.w }); // 왼쪽 위 상태표 4번째 줄(app/gauge.js)
const INK = '#1d1a1c';

export const pressPassed = (opinion) => opinion >= PASS_OPINION;
export function finalReason(opinion) {
  if (pressPassed(opinion)) return `여론 ${opinion}점! 여론이 기니 편으로 확 돌아섰어요.`;
  return `여론 ${opinion}점. ${PASS_OPINION}점이 안 돼서 아직 기니를 믿어 주지 않아요.`;
}

export function createPressGame({ p, onFinish, report, random = Math.random, document: doc = globalThis.document }) {
  let schedule, qi, phase, phaseT, clock, fx, flashes, flashLeft, back, front, disposed, finished;
  let typing = null, choice = null, dodge = null, react = null, shake = 0, bursts = [], stepLeft = 0; // stepLeft: 글자 피하기 발소리 간격
  let follow = null; // 중립 꼬리 질문: { queue: 남은 꼬리 질문, step: 지금 몇 번째(0 = 첫 질문), current: 지금 꼬리 질문 }
  let guinea = { x: PRESS.seat.x, y: PRESS.seat.y, facing: 'down', front: false };
  const motion = createGuineaMotion(); // 앉아 있을 땐 숨쉬기, 책상 위에서 좌우로 걸을 땐 걷기, 외칠 땐 살펴보기 동작

  const q = () => schedule[qi];
  const asked = (item = q()) => (item?.kind === 'neutral' && follow?.current ? follow.current : item?.question); // 지금 말풍선에 나오는 질문
  const go = (name) => { phase = name; phaseT = 0; enter(name); };

  // ── 타이핑 입력창(한글 IME 조합 처리). 화면에는 안 보이고 말풍선 위에 투명하게 놓입니다. ──
  function openInput() {
    const stage = doc?.getElementById?.('stage');
    if (!stage || typeof doc.createElement !== 'function') return null;
    const el = doc.createElement('input');
    el.type = 'text'; el.className = 'press-type'; el.autocomplete = 'off'; el.spellcheck = false;
    el.setAttribute('lang', 'ko'); el.setAttribute('aria-label', `답변을 입력하세요: ${q().question.answer}`);
    const sync = (composing) => {
      if (!typing) return;
      const before = judgeTyping(typing.answer, typing.typed, typing.composing).wrong;
      typing.typed = el.value; typing.composing = composing;
      const after = judgeTyping(typing.answer, typing.typed, composing).wrong;
      sound.play(after > before ? 'key-wrong' : 'key-clack', { pitch: .9 + Math.random() * .2 }); // 기계식 키보드 '딸깍'(한 번씩 조금 다른 높이)
    };
    el.addEventListener('compositionstart', () => { if (typing) typing.composing = true; });
    el.addEventListener('compositionend', () => sync(false));
    el.addEventListener('input', (event) => sync(!!event.isComposing));
    el.addEventListener('keydown', (event) => { if (event.key === 'Enter' || event.key === 'Tab') event.preventDefault(); });
    el.addEventListener('blur', (event) => { if (!event.relatedTarget) setTimeout(() => { if (typing?.el === el) el.focus(); }, 0); }); // 화면을 눌러도 계속 입력
    stage.appendChild(el);
    el.focus();
    return el;
  }
  function closeInput() { typing?.el?.remove?.(); if (typing) typing.el = null; }

  function enter(name) {
    const item = q();
    if (name === 'ask') {
      guinea = { x: PRESS.seat.x, y: PRESS.seat.y, facing: 'down', front: false };
      flashLeft = 0; for (let i = 0; i < 3; i++) flashes.push({ x: 40 + random() * 560, y: 250 + random() * 40, life: 1 - i * .2 });
      sound.play('camera-flash');
      if (item.kind === 'attack') sound.play('press-siren');
    } else if (name === 'type') {
      typing = { answer: item.question.answer, typed: '', composing: false, left: TYPE_SECONDS, warned: Math.ceil(TYPE_SECONDS) };
      typing.el = openInput();
    } else if (name === 'choose') {
      choice = { cursor: 0, picked: null };
    } else if (name === 'dodge') {
      const box = questionBox(item);
      dodge = createDodge({ text: item.question.ask, origin: { x: box.x + box.w / 2, y: box.y + box.h / 2 }, ground: { y: PRESS.standY, minX: PRESS.desk.x + 22, maxX: PRESS.desk.x + PRESS.desk.w - 22 }, startX: guinea.x, random, level: item.round });
    } else if (name === 'react') {
      const says = (item.kind === 'neutral' && choice?.picked) || (item.kind === 'favor' && react?.good); // 기니 말풍선이 뜰 때
      if (says) sound.play('guinea-chirp', { delay: .05, pitch: .95 + Math.random() * .12 }); // 귀여운 '삐약삐약'
    } else if (name === 'shout') {
      sound.play('press-shout');
    } else if (name === 'end') {
      sound.play('camera-flash');
    }
  }

  function finishQuestion(delta, text, good) {
    react = { delta, text, good, shown: fx.change(delta, { x: guinea.x, y: guinea.y - 40 }) };
    go('react');
  }

  function nextQuestion() {
    react = null; typing = null; choice = null; dodge = null; bursts = [];
    if (q()?.kind === 'neutral' && follow?.queue.length) { follow.current = follow.queue.shift(); follow.step++; go('ask'); return; } // 같은 기자의 꼬리 질문
    follow = null;
    qi++;
    if (qi >= schedule.length) return go('end');
    go(schedule[qi].round !== schedule[qi - 1].round ? 'round' : 'ask');
  }

  function progress() {
    if (phase === 'end') return 1;
    const doneNow = phase === 'react' ? 1 : 0, part = q()?.kind === 'neutral' ? ((follow?.step ?? 0) + doneNow) / 3 : doneNow; // 중립은 질문 3개로 나눠 채움
    return Math.min(1, (qi + part) / schedule.length);
  }
  function publish() {
    const item = q();
    report({
      seconds: 0, progress: progress(),
      opinion: fx.value, opinionGlow: fx.glow, opinionTint: fx.tint,
      press: { phase, kind: item?.kind ?? '', round: String((item?.round ?? 0) + 1), question: `${qi + 1}${follow?.step ? `-${follow.step}` : ''}`, answer: phase === 'type' ? typing?.answer ?? '' : '', hits: String(dodge?.hits ?? 0), opinion: String(fx.target) },
    });
  }

  // ── 말풍선 배치 ──
  function wrap(text, maxW, size = TEXT.body) {
    p.textSize(size);
    const lines = []; let line = '';
    for (const word of text.split(' ')) {
      const next = line ? `${line} ${word}` : word;
      if (line && p.textWidth(next) > maxW) { lines.push(line); line = word; } else line = next;
    }
    if (line) lines.push(line);
    return lines;
  }
  function questionBox(item) {
    const lines = wrap(asked(item).ask, 186);
    p.textSize(TEXT.body);
    const w = Math.ceil(Math.max(...lines.map((l) => p.textWidth(l))) + 22), h = lines.length * 15 + 14;
    const rx = PRESS.reporters[item.reporter].x;
    const x = Math.round(Math.max(8, Math.min(632 - w, rx - w / 2)));
    return { x, y: PRESS.headTop - 10 - h, w, h, lines, tailX: rx };
  }

  // 글자 앞부분의 폭. p5 textWidth는 끝의 띄어쓰기를 빼고 재서, 끝에 표시 글자를 붙여 잰 뒤 뺍니다.
  const advance = (s) => (s ? p.textWidth(`${s}|`) - p.textWidth('|') : 0);
  function rect(x, y, w, h, c) { p.fill(c); p.rect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  // 픽셀 말풍선: 검은 외곽 + 색 테두리 + 종이. tail = 꼬리 끝 {x, y}
  function bubble(x, y, w, h, color, tail, fill = COLORS.paper) {
    p.noStroke();
    rect(x + 2, y, w - 4, h, COLORS.outline); rect(x, y + 2, w, h - 4, COLORS.outline);
    rect(x + 2, y + 2, w - 4, h - 4, color);
    rect(x + 4, y + 4, w - 8, h - 8, fill);
    if (!tail) return;
    if (tail.y > y && tail.y < y + h && (tail.x < x || tail.x > x + w)) { // 옆 꼬리(왼쪽/오른쪽으로 뾰족)
      const left = tail.x < x, base = left ? x + 2 : x + w - 2, n = Math.max(2, Math.round(Math.abs(tail.x - base) / 2));
      for (let i = 0; i < n; i++) {
        const k = 1 - i / n, half = Math.max(1, Math.round(5 * k)), xx = left ? base - (i + 1) * 2 : base + i * 2;
        rect(xx, tail.y - half - 2, 2, half * 2 + 4, COLORS.outline);
        rect(xx, tail.y - half, 2, half * 2, i < 1 ? fill : color);
      }
      return;
    }
    const down = tail.y > y, base = down ? y + h - 2 : y + 2, n = Math.max(2, Math.round(Math.abs(tail.y - base) / 2));
    for (let i = 0; i < n; i++) {
      const k = 1 - i / n, half = Math.max(1, Math.round(5 * k)), yy = down ? base + i * 2 : base - (i + 1) * 2;
      const cx = tail.x;
      rect(cx - half - 2, yy, half * 2 + 4, 2, COLORS.outline);
      rect(cx - half, yy, half * 2, 2, i < 1 ? fill : color);
    }
  }

  function drawQuestionBubbles() {
    const item = q(); if (!item) return;
    const inRound = schedule.filter((s) => s.round === item.round);
    const asking = ['ask', 'type', 'choose', 'dodge', 'react', 'shout', 'settle'].includes(phase);
    // 아직 질문하지 않은 기자: 작은 "…" 말풍선(자리)
    for (const s of inRound) {
      const idx = schedule.indexOf(s);
      if ((asking && idx === qi) || idx < qi) continue;
      const rx = PRESS.reporters[s.reporter].x;
      bubble(rx - 15, PRESS.headTop - 30, 30, 18, '#b6b5a9', { x: rx, y: PRESS.headTop - 6 });
      p.fill(COLORS.inkSoft); p.textAlign(p.CENTER, p.CENTER); p.textSize(TEXT.small); p.text('…', rx, PRESS.headTop - 22);
    }
    if (!asking || phase === 'react' && item.kind === 'attack' || phase === 'shout' || phase === 'settle') return;
    const box = questionBox(item), info = KIND_INFO[item.kind];
    const pop = Math.min(1, phaseT / .15);
    if (phase === 'ask' && pop < 1) { // 톡 튀어나옴
      const ctx = p.drawingContext; ctx.save(); ctx.globalAlpha = pop;
      bubble(box.x, box.y + (1 - pop) * 8, box.w, box.h, info.color, { x: box.tailX, y: PRESS.headTop - 2 });
      ctx.restore(); return;
    }
    bubble(box.x, box.y, box.w, box.h, info.color, { x: box.tailX, y: PRESS.headTop - 2 });
    rect(box.x + 4, box.y + 4, 4, box.h - 8, info.color); // 왼쪽 색 띠
    if (item.kind === 'neutral' && follow?.step) { // 꼬리 질문 표시
      const tag = `꼬리 질문 ${follow.step}/2`; p.textSize(TEXT.small); const tw = p.textWidth(tag) + 10;
      rect(box.x + 6, box.y - 9, tw + 2, 13, COLORS.outline); rect(box.x + 7, box.y - 8, tw, 11, info.color);
      p.textAlign(p.CENTER, p.CENTER); p.fill(COLORS.outline); p.text(tag, box.x + 7 + tw / 2, box.y - 2);
    }
    // 글줄 묶음을 말풍선 안쪽(테두리 4px 안) 세로 가운데에 맞춤. 줄마다 가운데 기준선(CENTER)으로 그려 글꼴 아래 여백 때문에 위로 쏠리지 않게
    p.textAlign(p.LEFT, p.CENTER); p.textSize(TEXT.body); p.fill(COLORS.ink);
    const lineY = (i) => box.y + box.h / 2 + (i - (box.lines.length - 1) / 2) * 15;
    if (item.kind !== 'attack' || !dodge) { box.lines.forEach((line, i) => p.text(line, box.x + 12, lineY(i))); return; }
    // 불리: 이미 날아간 글자는 말풍선에서 빠짐
    let used = dodge.launched;
    box.lines.forEach((line, i) => {
      [...line].forEach((ch, j) => {
        if (ch.trim()) { if (used > 0) { used--; return; } }
        p.text(ch, box.x + 12 + advance(line.slice(0, j)), lineY(i));
      });
    });
  }

  // 유리: 기니 머리 위 말풍선. 회색 음각 = 아직, 검정 = 맞음, 빨강 = 틀림(위에 원래 글자를 작게), 파란 밑줄 = 지금 조합 중인 글자(ㄱ→그→글 그대로 보임)
  function drawTypingBubble() {
    const t = typing; if (!t) return;
    p.textSize(TEXT.body);
    const tw = p.textWidth(t.answer), w = Math.ceil(tw + 28), h = 46, x = Math.round(320 - w / 2), y = 96;
    bubble(x, y, w, h, KIND_INFO.favor.color, { x: 320, y: 150 });
    const judge = judgeTyping(t.answer, t.typed, t.composing), chars = [...t.answer], got = [...t.typed];
    const at = (i) => x + 14 + advance(chars.slice(0, i).join('')), cy = y + 15;
    p.textAlign(p.LEFT, p.TOP);
    chars.forEach((ch, i) => {
      const cx = at(i), mark = judge.marks[i], mine = got[i];
      if (mark === 'todo') { p.fill('#fffaf0'); p.text(ch, cx + 1, cy + 1); p.fill('#b9ab92'); p.text(ch, cx, cy); return; } // 음각
      if (mark === 'done') { p.fill(INK); p.text(ch, cx, cy); return; }
      if (mark === 'composing') { // 조합 중: 친 그대로(ㄱ, 그, 글)
        p.fill('#1f4f8f'); p.text(mine, cx, cy);
        rect(cx, cy + 14, Math.max(6, p.textWidth(mine)), 2, KIND_INFO.favor.color);
        return;
      }
      // 틀림: 내가 친 글자를 빨갛게, 원래 글자는 위에 작게
      rect(cx - 1, cy - 1, Math.max(6, advance(ch) + 2), 15, '#fbd9d4');
      p.fill(COLORS.danger);
      if (mine.trim()) p.text(mine, cx, cy); else rect(cx + 1, cy + 11, Math.max(4, advance(ch) - 2), 2, COLORS.danger); // 띄어쓰기를 잘못 침
      p.textSize(TEXT.small); p.textAlign(p.CENTER, p.TOP); p.fill('#9b3b38');
      p.text(ch.trim() ? ch : '␣', cx + advance(ch) / 2, y + 4);
      p.textSize(TEXT.body); p.textAlign(p.LEFT, p.TOP);
    });
    if (judge.extra) { // 더 친 글자
      const more = got.slice(chars.length).join('');
      p.fill(COLORS.danger); p.text(more.length > 4 ? `${more.slice(0, 4)}…` : more, x + 14 + tw + 2, cy);
    }
    if (Math.floor(clock * 2.5) % 2 === 0 && !t.composing && judge.typed < chars.length) rect(at(judge.typed), cy - 1, 1, 14, INK); // 커서
    const k = Math.max(0, t.left / TYPE_SECONDS), bw = w - 50;
    rect(x + 12, y + 34, bw, 4, '#e6d6b8');
    rect(x + 12, y + 34, Math.round(bw * k), 4, t.left <= 5 ? COLORS.danger : KIND_INFO.favor.color);
    p.textAlign(p.RIGHT, p.CENTER); p.textSize(TEXT.small); p.fill(t.left <= 5 ? COLORS.danger : COLORS.inkSoft); p.text(`${Math.ceil(t.left)}초`, x + w - 8, y + 36);
    hint(judge.wrong ? '빨간 글자는 지우고 위의 작은 글자대로 다시' : '그대로 타이핑하세요', 84);
  }
  function hint(text, y) {
    p.textAlign(p.CENTER, p.CENTER); p.textSize(TEXT.small);
    p.fill('rgba(23,22,27,.85)'); const w = p.textWidth(text) + 12; p.rect(Math.round(320 - w / 2), y - 7, Math.round(w), 14);
    p.fill(COLORS.light); p.text(text, 320, y);
  }

  // 중립: 기니 옆 선택지
  function drawChoices() {
    const list = asked().choices;
    p.textSize(TEXT.body);
    const w = Math.ceil(Math.max(...list.map(([t]) => p.textWidth(t))) + 34), rowH = 20, h = list.length * rowH + 30, x = 370, y = 92;
    bubble(x, y, w, h, KIND_INFO.neutral.color, { x: 356, y: y + 40 });
    list.forEach(([text], i) => {
      const yy = y + 6 + i * rowH, on = choice.cursor === i;
      if (on) { rect(x + 6, yy, w - 12, rowH - 2, KIND_INFO.neutral.light); const bob = Math.round(Math.sin(clock * 8)); for (let k = 0; k < 4; k++) rect(x + 10 + bob, yy + 5 + k, 2 + (k < 2 ? k * 2 : (3 - k) * 2), 1, COLORS.ink); }
      p.textAlign(p.LEFT, p.CENTER); p.textSize(TEXT.body); p.fill(on ? INK : COLORS.inkSoft); p.text(text, x + 20, yy + rowH / 2);
    });
    p.textAlign(p.LEFT, p.CENTER); p.textSize(TEXT.small); p.fill(COLORS.inkSoft); p.text('↑↓ 고르기 · Space 답하기', x + 12, y + h - 12);
  }

  // 기니 말풍선(고른 답 / 외침)
  function drawGuineaSays(text, { color = KIND_INFO.neutral.color, size = TEXT.body, ink = INK, jitter = 0 } = {}) {
    p.textSize(size);
    const w = Math.ceil(p.textWidth(text) + 26), h = size + 18, hx = guinea.x, top = guinea.y - 30;
    const x = Math.round(Math.max(8, Math.min(632 - w, hx - w / 2))) + (jitter ? Math.round((random() - .5) * jitter) : 0), y = top - h - 10;
    bubble(x, y, w, h, color, { x: hx, y: top - 2 });
    p.textAlign(p.CENTER, p.CENTER); p.fill(ink); p.text(text, x + w / 2, y + h / 2);
  }

  function drawLetters() {
    if (!dodge) return;
    // 떨어지는 글자가 닿을 책상 위 자리에 그림자(가까워질수록 진해짐), 옆에서 올 글자는 화면 끝에 '!'
    for (const l of dodge.letters) {
      if (l.kind === 'drop' && (l.phase === 'fly' || (l.phase === 'rise' && l.t > DODGE.rise * .5))) {
        const lx = l.phase === 'fly' ? l.x : l.to.x, k = l.phase === 'fly' ? Math.min(1, (l.y - DODGE.dropTop) / (PRESS.standY - DODGE.dropTop)) : 0, half = Math.round(6 + 8 * k);
        p.noStroke(); p.fill(`rgba(23,22,27,${(.25 + .4 * k).toFixed(2)})`); p.rect(Math.round(lx - half), PRESS.desk.y - 3, half * 2, 3); p.rect(Math.round(lx - half + 2), PRESS.desk.y - 4, half * 2 - 4, 1);
      } else if (l.kind === 'sweep' && l.phase === 'rise' && Math.floor(clock * 10) % 2 === 0) {
        const ex = l.side < 0 ? 10 : 622, ey = PRESS.standY - 6;
        p.fill(COLORS.outline); p.rect(ex - 1, ey - 1, 10, 16); p.fill('#ffd23f'); p.rect(ex, ey, 8, 14); p.fill(COLORS.outline); p.rect(ex + 3, ey + 2, 2, 6); p.rect(ex + 3, ey + 10, 2, 2);
      }
    }
    p.textAlign(p.CENTER, p.CENTER); p.textSize(TEXT.body);
    for (const l of dodge.letters) {
      if (l.phase === 'wait' || l.phase === 'gone') continue;
      const ctx = p.drawingContext; ctx.save(); ctx.globalAlpha = l.phase === 'rise' ? .75 : 1;
      p.push(); p.translate(Math.round(l.x), Math.round(l.y)); p.rotate(Math.sin(l.t * 6 + l.at) * .25);
      p.noStroke(); p.fill(COLORS.outline); p.rect(-9, -9, 18, 18); p.fill(KIND_INFO.attack.color); p.rect(-8, -8, 16, 16); p.fill('#fff0d2'); p.rect(-6, -6, 12, 12);
      p.fill(KIND_INFO.attack.color); p.text(l.ch, 0, 1);
      p.pop(); ctx.restore();
    }
    for (const b of bursts) { p.fill(`rgba(255,${b.red ? 90 : 230},${b.red ? 80 : 160},${Math.min(1, b.life * 3)})`); p.rect(Math.round(b.x), Math.round(b.y), 3, 3); }
  }

  function drawBand(title, sub) {
    const k = Math.min(1, phaseT / .2), ctx = p.drawingContext;
    ctx.save(); ctx.globalAlpha = k * .8; p.fill(COLORS.void); p.rect(0, 128, 640, 64); ctx.restore();
    p.fill(COLORS.gold); p.rect(0, 128, 640 * k, 2); p.rect(640 * (1 - k), 190, 640 * k, 2);
    p.textAlign(p.CENTER, p.CENTER); p.textSize(20); p.fill(255, 240, 210, k * 255); p.text(title, 320, 152);
    p.textSize(TEXT.small); p.fill(232, 188, 108, k * 255); p.text(sub, 320, 176);
  }

  function drawCaption() {
    if (!react || phase !== 'react') return;
    const a = Math.min(1, (TIMING.react - phaseT) * 3), lift = Math.min(8, phaseT * 20);
    const text = react.text, y = (q().kind === 'favor' || q().kind === 'neutral' ? 90 : guinea.y - 56) - lift;
    p.textSize(TEXT.body); const w = p.textWidth(text) + 16;
    const ctx = p.drawingContext; ctx.save(); ctx.globalAlpha = a;
    rect(320 - w / 2 - 1, y - 9, w + 2, 18, COLORS.outline); rect(320 - w / 2, y - 8, w, 16, react.good ? '#4d7a3a' : react.good === false ? '#9b3b38' : COLORS.night);
    p.textAlign(p.CENTER, p.CENTER); p.fill('#fff0d2'); p.text(text, 320, y);
    ctx.restore();
  }

  function drawScene() {
    p.noSmooth();
    p.image(back, 0, 0, 640, 360);
    drawBannerText(p, false, clock);
    if (!guinea.front) drawGuinea(p, guinea.x, guinea.y, guinea.facing, PRESS.guineaSize, motion.pose);
    p.image(front, 0, 0, 640, 360);
    drawNameplate(p);
    if (guinea.front) drawGuinea(p, guinea.x, guinea.y, guinea.facing, PRESS.guineaSize, motion.pose);
    PRESS.reporters.forEach((_, i) => drawReporter(p, i));
  }

  // 기니 자리: 앉음(책상에 절반 가려짐) ↔ 책상 위에 섬(불리 단계)
  function placeGuinea() {
    const item = q(), attack = item?.kind === 'attack';
    if (dodge && phase === 'dodge') { const g = dodge.guinea; guinea = { x: g.x, y: g.y, facing: g.facing, front: true, invuln: g.invuln }; return; }
    if (attack && phase === 'ask') { // 책상 위로 폴짝
      const k = Math.max(0, Math.min(1, (phaseT - .5) / .5));
      guinea = { x: PRESS.seat.x, y: PRESS.seat.y + (PRESS.standY - PRESS.seat.y) * k - Math.sin(Math.PI * k) * 26, facing: 'down', front: k > .3 };
      return;
    }
    if (attack && phase === 'settle') { // 다시 자리로
      const k = Math.min(1, phaseT / TIMING.settle), from = guinea.fromX ?? guinea.x;
      guinea = { x: from + (PRESS.seat.x - from) * k, fromX: from, y: PRESS.standY + (PRESS.seat.y - PRESS.standY) * k - Math.sin(Math.PI * k) * 16, facing: 'down', front: k < .7 };
      return;
    }
    if (attack && (phase === 'shout')) { guinea = { ...guinea, facing: 'down', front: true, invuln: 0 }; return; }
    guinea = { x: PRESS.seat.x, y: PRESS.seat.y, facing: 'down', front: false };
  }

  return {
    start() {
      schedule = buildSchedule({ random });
      qi = 0; clock = 0; disposed = false; finished = false; flashes = []; flashLeft = 0; bursts = []; shake = 0;
      typing = null; choice = null; dodge = null; react = null; follow = null;
      fx = createOpinionFx({ value: OPINION.start, target: OPINION_GAUGE(), random });
      back = paintPressBack(p); front = paintPressFront(p);
      phase = 'round'; phaseT = 0; motion.reset();
      publish();
    },
    update(dt, input = {}) {
      if (disposed || finished) return;
      clock += dt; phaseT += dt; shake = Math.max(0, shake - dt);
      fx.update(dt);
      const commands = input.commands ?? [];
      // 객석 카메라 플래시
      flashLeft -= dt;
      if (flashLeft <= 0) { flashes.push({ x: 20 + random() * 600, y: 248 + random() * 50, life: 1 }); flashLeft = (q()?.kind === 'attack' && phase !== 'round' ? .25 : .7) + random() * .5; }
      for (const f of flashes) f.life -= dt * 4;
      flashes = flashes.filter((f) => f.life > 0);
      for (const b of bursts) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 300 * dt; b.life -= dt; }
      bursts = bursts.filter((b) => b.life > 0);

      const item = q();
      if (phase === 'round' && phaseT >= TIMING.round) go('ask');
      else if (phase === 'ask' && phaseT >= (item.kind === 'attack' ? TIMING.askAttack : TIMING.ask)) go({ favor: 'type', neutral: 'choose', attack: 'dodge' }[item.kind]);
      else if (phase === 'type') {
        typing.left -= dt;
        const second = Math.ceil(typing.left);
        if (second < typing.warned && second <= 5 && second > 0) sound.play('timer-warning');
        typing.warned = Math.min(typing.warned, second);
        if (judgeTyping(typing.answer, typing.typed, typing.composing).complete) { closeInput(); sound.play('progress-up'); finishQuestion(favorScore(true), '또박또박 잘 답했어요!', true); }
        else if (typing.left <= 0) { closeInput(); sound.play('food-miss'); finishQuestion(favorScore(false), '시간이 모자랐어요…', false); }
      } else if (phase === 'choose') {
        for (const c of commands) {
          if (c === 'up' || c === 'left') { choice.cursor = (choice.cursor + 2) % 3; sound.play('choice-move'); }
          else if (c === 'down' || c === 'right') { choice.cursor = (choice.cursor + 1) % 3; sound.play('choice-move'); }
          else if (c === 'act') {
            const picked = asked().choices[choice.cursor], [text, delta] = picked;
            choice.picked = text; sound.play('ui-button');
            if (!follow) follow = { queue: followUps(picked, random), step: 0, current: null }; // 첫 답 → 그 답의 꼬리 질문 2개
            finishQuestion(delta, delta >= 4 ? '좋은 대답이에요!' : delta > 0 ? '무난한 대답이에요.' : '분위기가 싸늘해졌어요…', delta >= 4 ? true : delta > 0 ? null : false);
            break;
          }
        }
      } else if (phase === 'dodge') {
        const launched = dodge.launched, hits = dodge.hits, air = dodge.guinea.air, fromX = dodge.guinea.x;
        dodge.tick(dt, { x: input.x ?? 0, jump: commands.includes('up') || commands.includes('act') });
        if (dodge.guinea.x !== fromX && !dodge.guinea.air) { // 책상 위를 걸을 때 발소리
          stepLeft -= dt;
          if (stepLeft <= 0) { sound.play('guinea-step'); stepLeft = .24; }
        } else stepLeft = 0;
        if (dodge.launched > launched) sound.play('letter-launch');
        if (!air && dodge.guinea.air) sound.play('guinea-jump');
        if (dodge.hits > hits) { sound.play('letter-hit'); shake = .25; }
        for (const l of dodge.letters) if (l.hit && !l.burst) { l.burst = true; for (let i = 0; i < 10; i++) bursts.push({ x: l.x, y: l.y, vx: (random() - .5) * 160, vy: -40 - random() * 80, life: .5, red: true }); }
        if (dodge.done) { guinea = { ...guinea, ...dodge.guinea, y: PRESS.standY, facing: 'down', front: true, invuln: 0 }; go('shout'); motion.interact(); } // 그 자리에 내려와서 외침
      } else if (phase === 'shout' && phaseT >= TIMING.shout) { guinea.fromX = guinea.x; go('settle'); }
      else if (phase === 'settle' && phaseT >= TIMING.settle) {
        const hits = dodge.hits;
        finishQuestion(dodgeScore(hits), !hits ? '하나도 안 맞았어요!' : hits <= OPINION.dodgeFree ? `글자 ${hits}개 · 이 정도는 괜찮아요!` : `글자 ${hits}개에 맞았어요`, hits <= OPINION.dodgeFree);
      } else if (phase === 'react' && phaseT >= TIMING.react && !fx.busy) nextQuestion();
      else if (phase === 'end' && phaseT >= TIMING.end && !fx.busy) {
        finished = true; closeInput();
        onFinish({ success: pressPassed(fx.target), score: fx.target, reason: finalReason(fx.target) });
        return;
      }
      const fromX = guinea.x;
      placeGuinea();
      motion.update(dt, guinea.x !== fromX && !(phase === 'dodge' && dodge?.guinea.air));
      publish();
    },
    draw() {
      const item = q(), attackOn = item?.kind === 'attack' && ['ask', 'dodge', 'shout', 'settle'].includes(phase);
      p.push();
      if (shake > 0) p.translate(Math.round((random() - .5) * 6), Math.round((random() - .5) * 6));
      p.noSmooth(); p.image(back, 0, 0, 640, 360);
      drawBannerText(p, attackOn, clock);
      const blink = guinea.invuln > 0 && Math.floor(clock * 14) % 2 === 0;
      if (!guinea.front && !blink) drawGuinea(p, guinea.x, guinea.y, guinea.facing, PRESS.guineaSize, motion.pose);
      p.image(front, 0, 0, 640, 360);
      drawNameplate(p);
      if (guinea.front && !blink) drawGuinea(p, guinea.x, guinea.y + (phase === 'shout' ? Math.round(Math.sin(clock * 40)) : 0), guinea.facing, PRESS.guineaSize, motion.pose);
      for (const f of flashes) drawFlash(p, f);
      const speaking = ['ask', 'type', 'choose', 'dodge'].includes(phase) && item;
      PRESS.reporters.forEach((_, i) => {
        const me = speaking && item.reporter === i;
        drawReporter(p, i, { raise: me ? Math.min(1, phaseT / .25 + (phase === 'ask' ? 0 : 1)) : 0, talk: me && phase === 'ask', clock });
      });
      if (attackOn) drawEmergency(p, clock, phase === 'settle' ? 1 - phaseT / TIMING.settle : Math.min(1, phase === 'ask' ? phaseT / .3 : 1));
      drawLetters();
      p.pop();
      drawQuestionBubbles();
      if (phase === 'type') drawTypingBubble();
      if (phase === 'choose') drawChoices();
      if (phase === 'react' && item.kind === 'neutral' && choice?.picked) drawGuineaSays(choice.picked);
      if (phase === 'react' && item.kind === 'favor' && react.good) drawGuineaSays(item.question.answer, { color: KIND_INFO.favor.color });
      if (phase === 'shout') drawGuineaSays(SHOUT, { color: KIND_INFO.attack.color, size: 14, ink: '#a3262e', jitter: 3 });
      if (phase === 'dodge' && dodge.clock < 3.2) { hint('위에서 떨어지는 글자 ← → 피하기 · 옆에서 오는 글자 ↑ 점프', 92); hint('글자를 조금 맞더라도 여론에 지장은 없어요!', 108); }
      if (phase === 'ask' && item.kind === 'attack') { const a = Math.floor(clock * 6) % 2; p.textAlign(p.CENTER, p.CENTER); p.textSize(20); p.fill(a ? '#ffe27a' : '#ff6a5a'); p.text('!! 비상 사태 !!', 320, 106); }
      drawCaption();
      if (phase === 'round') drawBand(`ROUND ${item.round + 1}`, `${ROUNDS}라운드 중 ${item.round + 1} · 기자 3명이 질문해요`);
      if (phase === 'end') drawBand('기자회견 끝!', `최종 여론 ${fx.target}점 · ${PASS_OPINION}점 이상이면 성공`);
      fx.draw(p);
    },
    drawScene,
    dispose() { disposed = true; closeInput(); typing = null; back?.remove?.(); front?.remove?.(); back = front = null; },
  };
}
