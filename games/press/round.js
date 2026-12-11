// 기자회견 게임 규칙(그림 없음). 그리기는 game.js·art.js가 합니다. 문구·점수는 여기서 바꿉니다.
// 2라운드 × 기자 3명(12/12: 3 → 2). 한 라운드에 유리(파랑)·중립(노랑)·불리(빨강) 질문이 하나씩 나오고, 누가 어떤 순서로 묻는지는 랜덤.
// 중립 질문은 고른 답에 따라 꼬리 질문 2개가 더 이어집니다(5개 × 답 3개 × 꼬리 2개 = 꼬리 질문 30개).
// 질문 하나를 실패해도 계속 가고 여론(0~100)만 오르내립니다. 다 끝났을 때 여론이 PASS_OPINION(70) 아래면 기자회견 실패(다시 하기).

export const ROUNDS = 2;
export const PASS_OPINION = 70;
export const KINDS = ['favor', 'neutral', 'attack']; // 유리 · 중립 · 불리
export const KIND_INFO = {
  favor: { name: '유리', color: '#3f6fb0', light: '#d9e6f7' },   // 파랑: 답을 타이핑
  neutral: { name: '중립', color: '#e0a526', light: '#fbeec4' }, // 노랑: 답을 골라요
  attack: { name: '불리', color: '#c23b3b', light: '#f8d6d2' },  // 빨강: 날아오는 글자 피하기
};

// 여론 점수(밸런스 12/03, 12/12 2라운드로 줄이며 시작 40 → 50: 웬만큼 하면 70점을 넘게)
//  · 시작 50
//  · 유리: 다 치면 +12, 못 치면 -4
//  · 중립: 첫 질문 답 +6 / +3 / -3, 꼬리 질문 답 +4 / +2 / -2 (중립 하나 = 질문 3개)
//  · 불리: 0번 맞으면 +8, 한 번 맞을 때마다 -2, 아무리 많이 맞아도 -4까지
// 예) 유리 1개 성공·1개 실패, 중립은 무난한 답, 불리는 질문마다 2~3번 맞음 → 약 75점 / 대부분 실패하면 20~40점
export const OPINION = {
  start: 50,
  favorWin: 12, favorLose: -4,
  dodgeClean: 8, dodgeHit: -2, dodgeFloor: -4,
};
export const TYPE_SECONDS = 15; // 유리 질문 타이핑 제한시간

// 중립 질문의 답 하나 = [답, 여론 변화, 꼬리 질문 2개]. 꼬리 질문의 답 = [답, 여론 변화].
const follow = (ask, good, ok, bad) => ({ ask, choices: [[good, 4], [ok, 2], [bad, -2]] });

// 질문 목록. 유리 answer = 기니가 타이핑할 답(15초 안에 칠 수 있게 짧게).
export const QUESTIONS = {
  favor: [
    { ask: '최근 정산금이 20,260원에 불과했다는데 사실인가요?', answer: '네 실제로 받은 금액입니다' },
    { ask: '하루에 잠을 세 시간도 못 잔 적이 많다는데 사실인가요?', answer: '네 촬영 때문에 잠도 제대로 못 잤습니다' },
    { ask: '소속사와 불공정한 계약을 맺었다는데 사실인가요?', answer: '네 계약서 원본을 가져왔습니다' },
  ],
  neutral: [
    { ask: '열애설이 있던데 사실인가요?', choices: [
      ['지금은 일에만 집중하고 있어요', 6, [
        follow('그럼 이상형은 어떻게 되시나요?', '정직한 사람이 좋아요', '글쎄요 잘 모르겠어요', '돈 많은 사람이요'),
        follow('일 때문에 연애를 포기한 건가요?', '지금은 진실이 더 중요해요', '나중에 생각해 볼게요', '기자님은 신경 끄세요')]],
      ['사생활은 말씀드리기 어려워요', 3, [
        follow('숨길 게 있다는 뜻인가요?', '아니요 오늘은 정산 얘기만요', '그렇게 들렸다면 죄송해요', '마음대로 생각하세요'),
        follow('팬들은 궁금해할 텐데요?', '팬분들께는 따로 말할게요', '이해해 주시면 좋겠어요', '궁금하면 돈 내세요')]],
      ['그게 지금 중요한가요?', -3, [
        follow('질문을 피하시는 건가요?', '아뇨 연애 안 해요 진짜로요', '말이 날카로웠네요 죄송해요', '피하는 게 아니라 귀찮아요'),
        follow('태도가 너무 날 서 있지 않나요?', '긴장해서 그랬어요 죄송해요', '오늘 좀 예민하네요', '원래 이래요')]],
    ] },
    { ask: '현재 심경이 어떠신가요?', choices: [
      ['떨리지만 사실을 알리고 싶어요', 6, [
        follow('왜 지금 공개하기로 했나요?', '더는 참을 수 없었어요', '때가 된 것 같아서요', '그냥 기분이 내켜서요'),
        follow('두렵지는 않으신가요?', '무섭지만 진실이 더 중요해요', '조금은 무서워요', '하나도 안 무서운데요?')]],
      ['솔직히 잘 모르겠어요', 3, [
        follow('후회하고 계신 건가요?', '아니요 후회는 없어요', '조금 복잡한 마음이에요', '네 괜히 했나 봐요'),
        follow('지금 가장 하고 싶은 말은요?', '도와주신 분들께 고마워요', '일단 쉬고 싶어요', '집에 가고 싶어요')]],
      ['일단 배가 고프네요', -3, [
        follow('농담하실 상황인가요?', '죄송해요 너무 긴장했어요', '웃자고 한 말이에요', '배고픈 건 진심인데요'),
        follow('회사에서 밥도 못 먹은 건가요?', '밥도 안 주는 소속사였어요', '가끔 거를 때가 있었어요', '다이어트 중이에요')]],
    ] },
    { ask: '식사는 하고 오셨나요?', choices: [
      ['오늘 처음 제대로 먹고 왔어요', 6, [
        follow('평소엔 제대로 못 먹었나요?', '밥그릇이 늘 비어 있었어요', '바빠서 자주 걸렀어요', '원래 조금 먹어요'),
        follow('무엇을 드셨나요?', '건초랑 파프리카요', '그냥 이것저것요', '초콜릿이요')]],
      ['네 먹고 왔습니다', 3, [
        follow('메뉴는 무엇이었나요?', '건초와 신선한 오이요', '기억이 잘 안 나요', '해바라기씨 한 봉지요'),
        follow('식비는 회사가 내주나요?', '아니요 전부 제 돈이에요', '가끔은 내줘요', '그걸 왜 물어보시죠?')]],
      ['그건 왜 물어보시죠?', -3, [
        follow('걱정돼서 여쭤본 건데요?', '아 고마워요 잘 먹었어요', '괜찮아요 신경 쓰지 마세요', '걱정은 됐고요'),
        follow('예민해 보이시는데 괜찮나요?', '긴장해서 그래요 죄송해요', '괜찮아요', '안 괜찮으면요?')]],
    ] },
    { ask: '팬들에게 하고 싶은 말이 있나요?', choices: [
      ['걱정 끼쳐 죄송하고 고마워요', 6, [
        follow('팬들이 많이 놀랐을 텐데요?', '끝까지 믿어 줘서 고마워요', '저도 많이 놀랐어요', '곧 잊을 거예요'),
        follow('팬미팅은 다시 하실 건가요?', '꼭 다시 만나고 싶어요', '상황을 봐야 할 것 같아요', '글쎄요 귀찮네요')]],
      ['늘 감사합니다', 3, [
        follow('그게 전부인가요?', '곧 직접 편지를 쓸게요', '지금은 이게 최선이에요', '네 그게 다예요'),
        follow('팬들이 할 수 있는 일이 있을까요?', '진실을 함께 봐 주세요', '지금처럼만 있어 주세요', '앨범 많이 사 주세요')]],
      ['지금은 할 말 없습니다', -3, [
        follow('팬들이 서운해하지 않을까요?', '미안해요 그리고 사랑해요', '나중에 꼭 얘기할게요', '어쩔 수 없죠'),
        follow('한마디만 부탁드려도 될까요?', '고마워요 그리고 미안해요', '음… 안녕하세요?', '안 된다니까요')]],
    ] },
    { ask: '앞으로도 활동을 계속하실 건가요?', choices: [
      ['문제를 바로잡고 다시 올게요', 6, [
        follow('언제쯤 복귀할 계획인가요?', '정산이 정리되는 대로요', '아직은 모르겠어요', '기분 내킬 때요'),
        follow('같은 소속사로 돌아가나요?', '공정한 계약이 먼저예요', '그건 생각해 봐야죠', '돈만 주면 상관없어요')]],
      ['아직 정하지 못했어요', 3, [
        follow('은퇴도 생각하고 계신가요?', '아니요 무대가 좋아요', '모든 걸 열어 두고 있어요', '네 이제 지쳤어요'),
        follow('다른 일을 해 보고 싶나요?', '다른 기니피그를 돕고 싶어요', '조금 쉬고 싶어요', '건초 장사요')]],
      ['이 회사랑은 절대 안 해요!', -3, [
        follow('회사와 법적 다툼을 하실 건가요?', '필요하면 증거로 말할게요', '변호사와 상의 중이에요', '싹 다 고소할 거예요!'),
        follow('감정적인 발언 아닌가요?', '죄송해요 차분히 말할게요', '그만큼 힘들었어요', '제 맘인데요')]],
    ] },
  ],
  attack: [
    { ask: '공개한 정산 자료가 조작됐다는 의혹이 있는데 사실인가요?' },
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

// 질문 순서 6개(라운드 수 × 3): [{ round, reporter(0~2), kind, question }]. 라운드마다 세 종류가 하나씩, 같은 질문은 다시 안 나옴.
// 중립 질문은 답을 고르면 그 답의 꼬리 질문 2개가 같은 기자에게서 이어집니다(followUps, game.js가 진행).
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
export const dodgeScore = (hits) => Math.max(OPINION.dodgeFloor, OPINION.dodgeClean + hits * OPINION.dodgeHit);

// ── 불리 질문: 글자 피하기 ──
// 질문 글자(띄어쓰기 빼고)가 하나씩 말풍선에서 떨어져 나와 위로 솟았다가(rise, 판정 없음) 기니에게 날아옵니다.
//  drop  = 위에서 그때 기니 자리로 떨어짐 → 좌우로 피함
//  sweep = 옆에서 책상 높이로 가로질러 옴 → 점프로 넘음
// 12/03 쉽게: 기니 몸 판정 15×17→12×14, 맞은 뒤 무적 .55→.8초
// 12/12 더 쉽게: 라운드마다 DODGE_LEVELS 값을 덮어씀(1라운드가 더 쉬움), 날아오는 글자 수에 상한(max),
//   옆에서 오는 글자가 책상을 지나가는 동안에는 위에서 떨어지는 글자가 닿지 않게 간격을 벌림(점프하면서 동시에 피할 일 없음)
export const DODGE = {
  lead: .5, gap: .45, rise: .45, sweepChance: .3, sweepGap: 1.1, max: 14, clear: .3,
  dropTop: 58, dropSpeed: 150, dropSpread: 14, sweepSpeed: 200,
  move: 160, jumpSpeed: 270, gravity: 900,
  guinea: { hw: 12, hh: 14 }, letter: 6, invuln: .8,
};

// 라운드별 난이도(0 = 1라운드). 글자 간격(gap)·옆 글자 확률·글자 수 상한·떨어지는 속도
export const DODGE_LEVELS = [
  { gap: .55, sweepChance: .22, max: 10, dropSpeed: 135 },
  { gap: .45, sweepChance: .32, max: 14, dropSpeed: 150 },
];
// 글자가 많으면 고르게 max개만(첫 글자·마지막 글자는 남김)
export function pickLetters(chars, max) {
  if (chars.length <= max) return chars;
  return Array.from({ length: max }, (_, i) => chars[Math.round(i * (chars.length - 1) / (max - 1))]);
}

// origin = 말풍선 자리, ground = { y(서 있을 때 기니 가운데 y), minX, maxX }, startX = 시작 x, level = 라운드(0부터)
export function createDodge({ text, origin, ground, startX = (ground.minX + ground.maxX) / 2, width = 640, height = 360, random = Math.random, level = 0 }) {
  const D = { ...DODGE, ...(DODGE_LEVELS[Math.min(level, DODGE_LEVELS.length - 1)] ?? {}) };
  const chars = pickLetters([...text].filter((c) => c.trim()), D.max);
  const reach = DODGE.guinea.hw + DODGE.letter;
  const side = origin.x < width / 2 - 40 ? -1 : origin.x > width / 2 + 40 ? 1 : random() < .5 ? -1 : 1; // 기자 쪽에서(한 질문 안에서는 같은 쪽)
  // 떨어지는 글자가 기니 높이에 닿는 때(출발 뒤 초), 옆 글자가 책상 위를 지나가는 동안(출발 뒤 [시작, 끝] 초)
  const dropHit = D.rise + (ground.y - D.dropTop) / D.dropSpeed;
  const enter = side < 0 ? ground.minX + 12 - reach : width + 12 - ground.maxX - reach, leave = side < 0 ? ground.maxX + 12 + reach : width + 12 - ground.minX + reach;
  const sweepSpan = [D.rise + enter / D.sweepSpeed, D.rise + leave / D.sweepSpeed];
  const busy = []; // 옆 글자가 책상 위에 있는 시간들(절대 시각)
  let lastSweep = -Infinity, at = D.lead - D.gap, lastDrop = -Infinity;
  const letters = chars.map((ch, i) => {
    at += D.gap;
    const sweep = i > 0 && at - lastSweep >= D.sweepGap && random() < D.sweepChance;
    if (sweep) {
      at = Math.max(at, lastDrop + D.clear - sweepSpan[0]); // 앞서 떨어진 글자가 닿은 뒤에 책상에 들어오게
      lastSweep = at; busy.push([at + sweepSpan[0] - D.clear, at + sweepSpan[1] + D.clear]);
    } else {
      for (const [a, b] of busy) if (at + dropHit > a && at + dropHit < b) at = b - dropHit; // 옆 글자가 지나간 뒤에 닿게
      lastDrop = at + dropHit;
    }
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

// 중립 답을 고른 뒤 이어질 꼬리 질문 2개(답 순서는 섞음). 꼬리 질문의 답에는 더 이어지는 질문이 없습니다.
export function followUps(choice, random = Math.random) {
  return (choice?.[2] ?? []).map((q) => ({ ...q, choices: shuffle(q.choices, random) }));
}
