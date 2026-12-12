import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSchedule, followUps, judgeTyping, favorScore, dodgeScore, clampOpinion, createDodge, QUESTIONS, KINDS, OPINION, TYPE_SECONDS, ROUNDS, PASS_OPINION, DODGE, DODGE_LEVELS } from '../games/press/round.js';
import { pressPassed, finalReason } from '../games/press/game.js';
import { storySteps } from '../story/script.js';

// 0~1 사이 값을 차례로 돌려주는 가짜 랜덤
const seq = (...values) => { let i = 0; return () => values[i++ % values.length]; };

test('schedule: 2 rounds, each round has favor·neutral·attack once, each reporter asks once, no repeated question', () => {
  assert.equal(ROUNDS, 2);
  for (const random of [Math.random, seq(.1, .9, .5, .3), () => 0, () => .999]) {
    const s = buildSchedule({ random });
    assert.equal(s.length, 6);
    for (let round = 0; round < 2; round++) {
      const items = s.filter((x) => x.round === round);
      assert.deepEqual(items.map((x) => x.kind).sort(), [...KINDS].sort());
      assert.deepEqual(items.map((x) => x.reporter).sort(), [0, 1, 2]);
    }
    const asks = s.map((x) => x.question.ask);
    assert.equal(new Set(asks).size, 6, 'same question twice');
    for (const item of s.filter((x) => x.kind === 'neutral')) {
      const original = QUESTIONS.neutral.find((q) => q.ask === item.question.ask);
      assert.deepEqual([...item.question.choices].sort(), [...original.choices].sort(), 'choices are only shuffled');
    }
  }
});

test('favor answers are short enough for the 15 second timer', () => {
  assert.equal(TYPE_SECONDS, 15);
  for (const q of QUESTIONS.favor) assert.ok([...q.answer].length <= 25, q.answer);
});

test('typing: typed chars turn done (black), mistakes wrong (red), the rest todo (gray)', () => {
  const j = judgeTyping('정산은 없음', '정산를');
  assert.deepEqual(j.marks, ['done', 'done', 'wrong', 'todo', 'todo', 'todo']);
  assert.equal(j.wrong, 1);
  assert.equal(j.complete, false);
  assert.equal(judgeTyping('가나', '가나다').extra, 1);
  assert.equal(judgeTyping('가나', '가나다').complete, false);
});

test('typing: Korean composition is not judged until done, a matching last syllable completes the answer', () => {
  const j = judgeTyping('정산', '정사', true);
  assert.deepEqual(j.marks, ['done', 'composing']);
  assert.equal(j.complete, false);
  assert.equal(judgeTyping('정산', '정산', true).complete, true);
  assert.equal(judgeTyping('정산', '정산 ').complete, true, 'trailing space is fine');
});

test('opinion scores: start 50, favor +12/-4, neutral +6/+3/-3 then follow-ups +4/+2/-2, attack +8 minus 2 per hit (floor -4)', () => {
  assert.equal(OPINION.start, 50);
  assert.equal(favorScore(true), 12);
  assert.equal(favorScore(false), -4);
  for (const q of QUESTIONS.neutral) {
    assert.deepEqual(q.choices.map(([, d]) => d), [6, 3, -3]);
    for (const [, , next] of q.choices) {
      assert.equal(next.length, 2, 'two follow-up questions per answer');
      for (const f of next) { assert.ok(f.ask); assert.deepEqual(f.choices.map(([, d]) => d), [4, 2, -2]); }
    }
  }
  assert.deepEqual([0, 1, 2, 4, 5, 6, 20].map(dodgeScore), [0, 0, 0, 0, -1, -2, -16], 'four free hits, then -1 per letter');
  assert.equal(clampOpinion(130), 100);
  assert.equal(clampOpinion(-4), 0);
});

test('balance (2 rounds): a decent run passes 70, a bad run fails, a perfect run caps at 100', () => {
  assert.equal(PASS_OPINION, 70);
  // 유리 1개 성공·1개 실패, 중립은 첫 답 +3·꼬리 +2/+2, 불리는 질문마다 3번 맞음
  const decent = OPINION.start + favorScore(true) + favorScore(false) + 2 * (3 + 2 + 2) + 2 * dodgeScore(3);
  assert.ok(pressPassed(decent), `decent run = ${decent}`);
  // 유리 둘 다 실패, 중립은 나쁜 답, 불리는 많이 맞음
  const bad = OPINION.start + 2 * favorScore(false) + 2 * (-3 - 2 - 2) + 2 * dodgeScore(10);
  assert.equal(pressPassed(bad), false, `bad run = ${bad}`);
  const perfect = OPINION.start + 2 * favorScore(true) + 2 * (6 + 4 + 4) + 2 * dodgeScore(0);
  assert.equal(clampOpinion(perfect), 100);
  assert.match(finalReason(69), /70점이 안 돼서/);
  assert.match(finalReason(70), /기니 편으로/);
});

test('every question shows its answers in a shuffled order (first answers and follow-ups)', () => {
  const firsts = new Set(), follows = new Set();
  for (let i = 0; i < 60; i++) {
    for (const item of buildSchedule().filter((x) => x.kind === 'neutral')) {
      const original = QUESTIONS.neutral.find((q) => q.ask === item.question.ask);
      firsts.add(item.question.choices.indexOf(original.choices[0]));
      const f = followUps(item.question.choices[0])[0];
      follows.add(f.choices.findIndex(([, d]) => d === 4));
    }
  }
  assert.deepEqual([...firsts].sort(), [0, 1, 2], 'the best first answer is not always on top');
  assert.deepEqual([...follows].sort(), [0, 1, 2], 'the best follow-up answer is not always on top');
});

test('dodge throws every letter, 1.4x faster than before, and no drop lands while a side letter crosses the desk', () => {
  const long = '공개한 정산 자료가 조작됐다는 의혹이 있는데 사실인가요?';
  assert.deepEqual(DODGE_LEVELS.map((l) => Math.round(l.gap * 1.4 * 100) / 100), [.55, .45], 'gap = old gap / 1.4');
  const g = { y: 156, minX: 208, maxX: 432 };
  for (const level of [0, 1]) {
    for (const origin of [{ x: 120, y: 230 }, { x: 520, y: 230 }, { x: 320, y: 230 }]) {
      for (let k = 0; k < 40; k++) {
        const d = createDodge({ text: long, origin, ground: g, level });
        assert.equal(d.total, [...long].filter((c) => c.trim()).length, 'all non-space letters');
        const L = { ...DODGE, ...DODGE_LEVELS[level] };
        const dropHit = L.rise + (g.y - L.dropTop) / L.dropSpeed;
        const sweeps = d.letters.filter((l) => l.kind === 'sweep');
        for (const s of sweeps) {
          // 옆 글자가 책상 위에 있는 동안(넉넉히 잡아 출발 뒤 rise + 책상 양끝까지 거리 / 속도)
          const near = s.side < 0 ? [g.minX - 6, g.maxX + 30] : [640 - g.maxX - 30, 640 - g.minX + 6];
          const a = s.at + L.rise + near[0] / L.sweepSpeed, b = s.at + L.rise + near[1] / L.sweepSpeed;
          for (const l of d.letters.filter((x) => x.kind === 'drop')) {
            const t = l.at + dropHit;
            assert.ok(t <= a || t >= b, `level ${level}: drop lands at ${t.toFixed(2)} while side letter crosses ${a.toFixed(2)}~${b.toFixed(2)}`);
          }
        }
      }
    }
  }
  assert.ok(DODGE_LEVELS[0].gap > DODGE_LEVELS[1].gap, 'round 1 is easier');
});

test('followUps: two follow-ups for the picked answer, choices shuffled only', () => {
  const choice = QUESTIONS.neutral[0].choices[2];
  const list = followUps(choice, () => 0);
  assert.deepEqual(list.map((f) => f.ask), choice[2].map((f) => f.ask));
  list.forEach((f, i) => assert.deepEqual([...f.choices].sort(), [...choice[2][i].choices].sort()));
  assert.deepEqual(followUps(['답', 3]), []);
});

test('follow-up answers fit next to the guinea (short enough)', () => {
  for (const q of QUESTIONS.neutral) for (const [text, , next] of q.choices) {
    assert.ok([...text].length <= 16, text);
    for (const f of next) for (const [t] of f.choices) assert.ok([...t].length <= 16, t);
  }
});

const ground = { y: 156, minX: 208, maxX: 432 };
function run(dodge, control, seconds = 20) {
  for (let t = 0; t < seconds && !dodge.done; t += 1 / 60) dodge.tick(1 / 60, control(dodge));
  return dodge;
}

test('dodge: every non-space letter of the question flies, standing still gets hit, then it ends', () => {
  const text = '사실 입니까?';
  const d = run(createDodge({ text, origin: { x: 320, y: 230 }, ground, startX: 320, random: () => .99 }), () => ({}));
  assert.equal(d.total, 6);
  assert.equal(d.launched, 6);
  assert.ok(d.hits >= 1, 'standing still under falling letters should be hit');
  assert.ok(d.hits <= 6);
  assert.equal(d.done, true);
});

test('dodge: a sideways letter hits a guinea that stays on the ground, a jump clears it', () => {
  const make = () => createDodge({ text: '틀려', origin: { x: 320, y: 230 }, ground, startX: 320, random: () => 0 });
  const right = () => ({ x: 1 }); // 오른쪽 끝으로 피해서 떨어지는 첫 글자는 피함
  const sweep = (d) => d.letters.find((l) => l.kind === 'sweep');
  const still = run(make(), right);
  assert.equal(sweep(still).kind, 'sweep');
  assert.equal(still.hits, 1);
  const jumper = run(make(), (d) => {
    const l = sweep(d), g = d.guinea;
    return { x: 1, jump: l.phase === 'fly' && g.x - l.x < 60 && g.x > l.x };
  });
  assert.equal(jumper.hits, 0);
  assert.equal(jumper.done, true);
});

test('press is the last game in the story and comes right after the office evidence scene', () => {
  const ids = storySteps.map((s) => s.id);
  // 기자회견 뒤에는 대사 장면(에필로그)과 마지막 선택(PR #60)만 옵니다(PR #38).
  assert.equal(storySteps.filter((s) => s.kind === 'game').at(-1).id, 'press');
  assert.ok(storySteps.slice(ids.indexOf('press') + 1).every((s) => s.kind === 'story' || s.kind === 'choice'));
  assert.equal(ids.indexOf('press'), ids.indexOf('office-evidence') + 1);
  const press = storySteps.find((s) => s.id === 'press');
  assert.equal(press.kind, 'game');
  assert.ok(press.brief?.goal);
});
