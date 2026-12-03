// 기자회견 게임 규칙(그림 없음). 그리기는 game.js·art.js가 합니다. 문구·점수는 여기서 바꿉니다.
// 3라운드 × 기자 3명. 한 라운드에 유리(파랑)·중립(노랑)·불리(빨강) 질문이 하나씩 나오고, 누가 어떤 순서로 묻는지는 랜덤.
// 실패해도 처음으로 돌아가지 않고 여론(0~100)만 오르내립니다.

export const ROUNDS = 3;
export const KINDS = ['favor', 'neutral', 'attack']; // 유리 · 중립 · 불리
export const KIND_INFO = {
  favor: { name: '유리', color: '#3f6fb0', light: '#d9e6f7' },   // 파랑: 답을 타이핑
  neutral: { name: '중립', color: '#e0a526', light: '#fbeec4' }, // 노랑: 답을 골라요
  attack: { name: '불리', color: '#c23b3b', light: '#f8d6d2' },  // 빨강: 날아오는 글자 피하기
};

// 여론 점수
export const OPINION = {
  start: 30,
  favorWin: 12, favorLose: -8,  // 유리: 제한시간 안에 다 치면 +12, 못 치면 -8
  dodgeHit: -3, dodgeMaxLoss: 15, dodgeClean: 6, // 불리: 글자에 맞을 때마다 -3(한 질문에 최대 -15), 한 번도 안 맞으면 +6
};
export const TYPE_SECONDS = 15; // 유리 질문 타이핑 제한시간

// 질문 목록. 유리 answer = 기니가 타이핑할 답(15초 안에 칠 수 있게 짧게). 중립 choices = [답, 여론 변화].
export const QUESTIONS = {
  favor: [
    { ask: '회사에서 아직 정산을 진행하지 않았다는데 정말입니까?', answer: '정산은 한 번도 없었고 통장엔 3만원뿐입니다' },
    { ask: '회사에서 기본적인 수면시간을 보장해주지 않는 스케쥴을 제공했다는데 정말인가요?', answer: '네 하루 세 시간도 못 잔 날이 많았습니다' },
    { ask: '회사에서 부당한 계약을 진행했다는데 사실인가요?', answer: '네 증거로 계약서 원본을 가져왔습니다' },
  ],
  neutral: [
    { ask: '현재 연애중이라는데 사실인가요?', choices: [['지금은 일에만 집중하고 있어요', 8], ['사생활은 말씀드리기 어려워요', 3], ['그게 지금 중요한가요?', -5]] },
    { ask: '현재 심경이 어떠신가요?', choices: [['떨리지만 사실을 알리고 싶어요', 8], ['솔직히 잘 모르겠어요', 3], ['일단 배가 고프네요', -5]] },
    { ask: '식사는 하고 오셨나요?', choices: [['오늘 처음 제대로 먹고 왔어요', 8], ['네 먹고 왔습니다', 3], ['그건 왜 물어보시죠?', -5]] },
    { ask: '팬들에게 하고 싶은 말이 있나요?', choices: [['걱정 끼쳐 죄송하고 고마워요', 8], ['늘 감사합니다', 3], ['지금은 할 말 없습니다', -5]] },
    { ask: '앞으로도 활동을 계속하실 건가요?', choices: [['문제를 바로잡고 다시 올게요', 8], ['아직 정하지 못했어요', 3], ['이 회사랑은 절대 안 해요!', -5]] },
  ],
  attack: [
    { ask: '지금 문서를 위조했다는 제보가 있습니다 사실입니까?' },
    { ask: '어제 빠칭코에서 전재산을 탕진했다는 목격담이 있습니다 사실입니까?' },
    { ask: '이틀전 햄스터에 대한 악플을 작성했다는 제보가 있습니다. 사실입니까?' },
  ],
};
export const SHOUT = '진짜 아닙니다!!!'; // 불리 질문을 다 피한 뒤 기니가 외치는 말

export const clampOpinion = (value) => Math.max(0, Math.min(100, Math.round(Number(value) || 0)));

export function shuffle(list, random = Math.random) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

// 질문 순서 9개: [{ round, reporter(0~2), kind, question }]. 라운드마다 세 종류가 하나씩, 같은 질문은 다시 안 나옴.
export function buildSchedule({ random = Math.random, rounds = ROUNDS, questions = QUESTIONS } = {}) {
  const pools = Object.fromEntries(KINDS.map((kind) => [kind, shuffle(questions[kind], random)]));
  const out = [];
  for (let round = 0; round < rounds; round++) {
    const reporters = shuffle([0, 1, 2], random);
    shuffle(KINDS, random).forEach((kind, i) => {
      const pool = pools[kind];
      const question = pool.length ? pool.shift() : questions[kind][Math.floor(random() * questions[kind].length)];
      out.push({ round, reporter: reporters[i], kind, question: kind === 'neutral' ? { ...question, choices: shuffle(question.choices, random) } : question });
    });
  }
  return out;
}

// 타이핑 채점: 목표 글자마다 'done'(맞음·검정) | 'wrong'(틀림·빨강) | 'composing'(한글 조합 중) | 'todo'(아직·회색 음각).
// composing = 지금 한글을 조합 중(마지막 글자는 아직 판정하지 않음). 목표보다 길게 친 글자 수는 extra.
export function judgeTyping(target, typed = '', composing = false) {
  const chars = [...target], got = [...typed];
  const marks = chars.map((c, i) => {
    if (i >= got.length) return 'todo';
    if (composing && i === got.length - 1) return 'composing';
    return got[i] === c ? 'done' : 'wrong';
  });
  const extra = Math.max(0, got.length - chars.length);
  const wrong = marks.filter((m) => m === 'wrong').length + extra;
  const complete = typed.replace(/\s+$/, '') === target; // 마지막 글자가 아직 조합 중이어도 목표와 같으면 끝
  return { marks, extra, wrong, complete, typed: Math.min(got.length, chars.length) };
}

export const favorScore = (success) => (success ? OPINION.favorWin : OPINION.favorLose);
export const dodgeScore = (hits) => (hits > 0 ? -Math.min(OPINION.dodgeMaxLoss, hits * -OPINION.dodgeHit) : OPINION.dodgeClean);

// ── 불리 질문: 글자 피하기 ──
// 질문 글자(띄어쓰기 빼고)가 하나씩 말풍선에서 떨어져 나와 위로 솟았다가(rise, 판정 없음) 기니에게 날아옵니다.
//  drop  = 위에서 그때 기니 자리로 떨어짐 → 좌우로 피함
//  sweep = 옆에서 책상 높이로 가로질러 옴 → 점프로 넘음
export const DODGE = {
  lead: .5, gap: .3, rise: .45, sweepChance: .4, sweepGap: .8,
  dropTop: 58, dropSpeed: 165, dropSpread: 14, sweepSpeed: 200,
  move: 160, jumpSpeed: 270, gravity: 900,
  guinea: { hw: 15, hh: 17 }, letter: 6, invuln: .55,
};

// origin = 말풍선 자리, ground = { y(서 있을 때 기니 가운데 y), minX, maxX }, startX = 시작 x
export function createDodge({ text, origin, ground, startX = (ground.minX + ground.maxX) / 2, width = 640, height = 360, random = Math.random }) {
  const D = DODGE, chars = [...text].filter((c) => c.trim());
  let lastSweep = -Infinity;
  const letters = chars.map((ch, i) => {
    const at = D.lead + i * D.gap;
    const sweep = i > 0 && at - lastSweep >= D.sweepGap && random() < D.sweepChance;
    if (sweep) lastSweep = at;
    const side = origin.x < width / 2 - 40 ? -1 : origin.x > width / 2 + 40 ? 1 : random() < .5 ? -1 : 1; // 기자 쪽에서
    return { ch, at, kind: sweep ? 'sweep' : 'drop', side, spread: (random() - .5) * 2 * D.dropSpread, phase: 'wait', x: origin.x, y: origin.y, t: 0, hit: false };
  });
  const g = { x: startX, y: ground.y, vy: 0, air: false, facing: 'down', invuln: 0 };
  let hits = 0, clock = 0, done = false;

  const overlap = (l) => Math.abs(l.x - g.x) < D.guinea.hw + D.letter && Math.abs(l.y - g.y) < D.guinea.hh + D.letter;

  return {
    tick(dt, { x = 0, jump = false } = {}) {
      if (done || !(dt > 0)) return;
      clock += dt;
      // 기니: 책상 위 좌우 이동 + 점프
      if (x) { g.x = Math.max(ground.minX, Math.min(ground.maxX, g.x + Math.sign(x) * D.move * dt)); g.facing = x < 0 ? 'left' : 'right'; }
      if (jump && !g.air) { g.vy = -D.jumpSpeed; g.air = true; }
      if (g.air) {
        g.vy += D.gravity * dt; g.y += g.vy * dt;
        if (g.y >= ground.y) { g.y = ground.y; g.vy = 0; g.air = false; }
      }
      g.invuln = Math.max(0, g.invuln - dt);
      for (const l of letters) {
        if (l.phase === 'gone') continue;
        if (l.phase === 'wait') {
          if (clock < l.at) continue;
          l.phase = 'rise'; l.t = 0;
          l.from = { x: origin.x + (random() - .5) * 40, y: origin.y };
          l.to = l.kind === 'drop'
            ? { x: Math.max(ground.minX, Math.min(ground.maxX, g.x + l.spread)), y: D.dropTop }
            : { x: l.side < 0 ? -12 : width + 12, y: ground.y + 2 };
        }
        if (l.phase === 'rise') {
          l.t += dt;
          const k = Math.min(1, l.t / D.rise), u = 1 - k;
          const cx = l.kind === 'drop' ? (l.from.x + l.to.x) / 2 + (l.from.x < l.to.x ? -60 : 60) : l.to.x - l.side * 40, cy = l.kind === 'drop' ? 20 : 40; // 위로 크게 휘어 올라감
          l.x = u * u * l.from.x + 2 * u * k * cx + k * k * l.to.x;
          l.y = u * u * l.from.y + 2 * u * k * cy + k * k * l.to.y;
          if (k >= 1) l.phase = 'fly';
          continue;
        }
        if (l.kind === 'drop') l.y += D.dropSpeed * dt; else l.x -= l.side * D.sweepSpeed * dt;
        if (!l.hit && g.invuln <= 0 && overlap(l)) { l.hit = true; l.phase = 'gone'; l.hitAt = clock; hits++; g.invuln = D.invuln; continue; }
        if (l.y > height + 16 || l.x < -24 || l.x > width + 24) l.phase = 'gone';
      }
      if (letters.every((l) => l.phase === 'gone')) done = true;
    },
    // 말풍선에서 아직 안 떨어져 나간 글자 수(띄어쓰기 제외)
    get launched() { return letters.filter((l) => l.phase !== 'wait').length; },
    get hits() { return hits; },
    get done() { return done; },
    get guinea() { return { ...g }; },
    get letters() { return letters; },
    get clock() { return clock; },
    get total() { return letters.length; },
  };
}
